<?php

namespace App\Providers;

use App\Avisos\AvisarAlUsuario;
use App\Avisos\MandarCorreoDeConfirmacion;
use App\Exportacion\Exportacion;
use App\Exportacion\PoliticaDeExportacion;
use App\Http\Requests\FormularioDeContactoRequest;
use App\Http\Requests\FormularioDeInteresRequest;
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

        // El tope de envíos de los formularios de la portada, por formulario y por dirección de internet, contra los
        // envíos automáticos (config/landing.php, formularios.intentos; openspec/changes/landing/, tarea 5.2). Cada
        // límite lleva su propia llave para que no compartan la cuenta. Al pasarlo, el envío vuelve a la sección de su
        // formulario con lo que se escribió y el aviso de que espere, en vez de una página de error.
        RateLimiter::for('formularios-de-la-portada', function (Request $request): array {
            $llave = $request->path().'|'.$request->ip();
            $volver = function (Request $request, array $encabezados) {
                $formulario = $request->routeIs('portada.interes') ? FormularioDeInteresRequest::class : FormularioDeContactoRequest::class;

                return redirect()
                    ->to(route('portada').'#'.$formulario::seccion())
                    ->withInput($request->except('_token'))
                    ->with('envio_de_la_portada', ['formulario' => $formulario::formulario(), 'estado' => 'limitado'])
                    ->withHeaders($encabezados);
            };

            return [
                Limit::perMinute(max(1, (int) config('landing.formularios.intentos.por_minuto')))->by('minuto|'.$llave)->response($volver),
                Limit::perHour(max(1, (int) config('landing.formularios.intentos.por_hora')))->by('hora|'.$llave)->response($volver),
            ];
        });

        // La regla de la contraseña sale de la configuración cada vez que se pide (ADR-0018, decisión 2).
        Password::defaults(fn (): Password => Password::min((int) config('acceso.contrasena_minima')));

        // El límite de intentos del inicio de sesión, por correo y por dirección (ADR-0018, decisión 3;
        // registro-E30). Cuenta todo intento, abra sesión o no; al pasarlo, la contraseña ya no se revisa. Un correo
        // que no es texto cuenta como vacío: la validación, que corre después, responde con el error del campo.
        RateLimiter::for('inicio-de-sesion', fn (Request $request): Limit => Limit::perMinute(
            (int) config('acceso.intentos_por_minuto'),
        )->by(Usuario::normalizarCorreo(is_string($correo = $request->input('correo')) ? $correo : '').'|'.$request->ip())
            ->response(fn (Request $request, array $encabezados) => response()->json(
                ['message' => 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'],
                429,
                $encabezados,
            )));
    }
}
