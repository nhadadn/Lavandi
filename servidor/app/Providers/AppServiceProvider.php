<?php

namespace App\Providers;

use App\Avisos\AvisarAlUsuario;
use App\Avisos\MandarCorreoDeConfirmacion;
use App\Exportacion\Exportacion;
use App\Exportacion\PoliticaDeExportacion;
use App\Models\Usuario;
use App\Pedidos\EstadoDelPedidoCambiado;
use App\Pedidos\PedidoConfirmado;
use Filament\Actions\Exports\Models\Export;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // La exportación de Filament usa el modelo que liga la descarga a usuarios.id_usuarios: aquí no existe la tabla
        // users (openspec/changes/exportacion/design.md, "Tablas y migración").
        $this->app->bind(Export::class, Exportacion::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // El correo de confirmación cuelga del evento de pedido confirmado (confirmacion-E10; design.md, decisión 7).
        Event::listen(PedidoConfirmado::class, MandarCorreoDeConfirmacion::class);

        // Los avisos al teléfono del usuario cuelgan de la confirmación y de cada cambio de estado (ADR-0008;
        // openspec/changes/avisos/design.md).
        Event::listen(PedidoConfirmado::class, AvisarAlUsuario::class);
        Event::listen(EstadoDelPedidoCambiado::class, AvisarAlUsuario::class);

        // La ruta de descarga de Filament pregunta a esta Policy, que solo pasa la pregunta al componente único de
        // autorización (exportacion-E11; ADR-0019).
        Gate::policy(Exportacion::class, PoliticaDeExportacion::class);

        // La regla de la contraseña sale de la configuración cada vez que se pide (ADR-0018, decisión 2).
        Password::defaults(fn (): Password => Password::min((int) config('acceso.contrasena_minima')));

        // El límite de intentos del inicio de sesión, por correo y por dirección (ADR-0018, decisión 3;
        // registro-E30). Cuenta todo intento, abra sesión o no; al pasarlo, la contraseña ya no se revisa. Un correo
        // que no es texto cuenta como vacío: la validación, que corre después, responde con el error del campo.
        RateLimiter::for('inicio-de-sesion', fn (Request $request): Limit => self::limiteDeIntentos(
            self::correoYDireccion($request),
        ));

        // El mismo límite en las demás entradas públicas, cada una con su propio contador (B8 de la auditoría del
        // 2026-12-07; C-263): el registro y el del repartidor, por correo y por dirección, y la entrada con Google, que
        // no trae correo sino el idToken, por dirección.
        RateLimiter::for('registro', fn (Request $request): Limit => self::limiteDeIntentos(
            self::correoYDireccion($request),
        ));
        RateLimiter::for('registro-de-repartidor', fn (Request $request): Limit => self::limiteDeIntentos(
            self::correoYDireccion($request),
        ));
        RateLimiter::for('sesion-con-google', fn (Request $request): Limit => self::limiteDeIntentos(
            (string) $request->ip(),
        ));
    }

    /**
     * Los intentos por minuto de la configuración (acceso.intentos_por_minuto), con la respuesta de demasiados intentos.
     */
    private static function limiteDeIntentos(string $clave): Limit
    {
        return Limit::perMinute((int) config('acceso.intentos_por_minuto'))
            ->by($clave)
            ->response(fn (Request $request, array $encabezados) => response()->json(
                ['message' => 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'],
                429,
                $encabezados,
            ));
    }

    private static function correoYDireccion(Request $request): string
    {
        return Usuario::normalizarCorreo(is_string($correo = $request->input('correo')) ? $correo : '').'|'.$request->ip();
    }
}
