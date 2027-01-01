<?php

namespace App\Providers;

use App\Autorizacion\Autorizacion;
use App\Avisos\AvisarAlRepartidor;
use App\Avisos\AvisarAlUsuario;
use App\Avisos\MandarCorreoDeConfirmacion;
use App\Avisos\MandarCorreoDeRechazo;
use App\Exportacion\Exportacion;
use App\Exportacion\PoliticaDeExportacion;
use App\Http\Requests\FormularioDeContactoRequest;
use App\Http\Requests\FormularioDeInteresRequest;
use App\Models\Usuario;
use App\Pedidos\EstadoDelPedidoCambiado;
use App\Pedidos\PedidoConfirmado;
use App\Repartidores\PedidoAsignado;
use App\Validacion\ContrasenaFacil;
use Closure;
use Filament\Actions\Exports\Models\Export;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\HttpFoundation\Response;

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
        // Los oyentes de estos eventos corren ya guardado el cambio (ShouldDispatchAfterCommit) y no lo pueden tumbar: si
        // uno lanza, la falla queda en la bitácora y la petición sigue (sinTumbarLaPeticion()).

        // El correo de confirmación cuelga del evento de pedido confirmado (confirmacion-E10; design.md, decisión 7).
        Event::listen(PedidoConfirmado::class, self::sinTumbarLaPeticion(MandarCorreoDeConfirmacion::class));

        // Los avisos al teléfono del usuario cuelgan de la confirmación y de cada cambio de estado (ADR-0008;
        // openspec/changes/avisos/design.md).
        Event::listen(PedidoConfirmado::class, self::sinTumbarLaPeticion(AvisarAlUsuario::class));
        Event::listen(EstadoDelPedidoCambiado::class, self::sinTumbarLaPeticion(AvisarAlUsuario::class));

        // El aviso al teléfono del repartidor cuelga de la asignación de un pedido (repartidor-E14; lectura provisional de
        // DD-054).
        Event::listen(PedidoAsignado::class, self::sinTumbarLaPeticion(AvisarAlRepartidor::class));

        // El correo del pedido que la lavandería rechaza, con su motivo y la devolución de su pago (avisos-E23; pago-E25).
        Event::listen(EstadoDelPedidoCambiado::class, self::sinTumbarLaPeticion(MandarCorreoDeRechazo::class));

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

        // La regla de la contraseña sale de la configuración cada vez que se pide (ADR-0018, decisión 2), y rechaza la
        // que es fácil de adivinar (registro-E40).
        Password::defaults(fn (): Password => Password::min((int) config('acceso.contrasena_minima'))->rules([new ContrasenaFacil]));

        // La sesión de la app que nadie usa se cierra al tope de su papel (registro-E42; C-368): el token deja de servir y
        // la app, con el 401, lleva al inicio de sesión.
        Sanctum::authenticateAccessTokensUsing(
            fn (PersonalAccessToken $token, bool $vigente): bool => $vigente && ! app(Autorizacion::class)->sesionSinUso($token),
        );

        // El límite de intentos del inicio de sesión, por correo y por dirección (ADR-0018, decisión 3;
        // registro-E30). Cuenta todo intento, abra sesión o no; al pasarlo, la contraseña ya no se revisa. Un correo
        // que no es texto cuenta como vacío: la validación, que corre después, responde con el error del campo.
        // Además, un límite más alto solo por dirección, para que cambiar de correo en cada intento no lo esquive
        // (registro-E39).
        RateLimiter::for('inicio-de-sesion', fn (Request $request): array => [
            self::limiteDeIntentos(self::correoYDireccion($request)),
            self::limitePorDireccion($request),
        ]);

        // El límite por dirección de los tres registros, con un solo contador para los tres (registro-E39): los intentos
        // por minuto y las cuentas nuevas por hora, que solo cuentan si la cuenta se creó.
        RateLimiter::for('registros-por-direccion', fn (Request $request): array => [
            self::limitePorDireccion($request),
            self::limiteDeCuentasNuevas($request),
        ]);

        // El mismo límite en las demás entradas públicas, cada una con su propio contador (B8 de la auditoría del
        // 2026-12-07; C-263): los registros de cada papel, por correo y por dirección, y la entrada con Google, que
        // no trae correo sino el idToken, por dirección.
        RateLimiter::for('registro', fn (Request $request): Limit => self::limiteDeIntentos(
            self::correoYDireccion($request),
        ));
        RateLimiter::for('registro-de-repartidor', fn (Request $request): Limit => self::limiteDeIntentos(
            self::correoYDireccion($request),
        ));
        RateLimiter::for('registro-de-socio', fn (Request $request): Limit => self::limiteDeIntentos(
            self::correoYDireccion($request),
        ));
        RateLimiter::for('sesion-con-google', fn (Request $request): Limit => self::limiteDeIntentos(
            '|direccion|'.self::direccion($request),
        ));

        // Las señas sugeridas para la dirección nueva, por cuenta (C-291; direcciones-E25): cada consulta puede ir a un
        // servicio de mapas, de pago con la llave de Google o público sin ella. La app espera a que el pin se asiente y no
        // repite un punto, así que una persona no llega al límite marcando su dirección.
        RateLimiter::for('sugerencia-del-punto', fn (Request $request): Limit => self::limiteDeConsultas(
            self::SUGERENCIAS_DEL_PUNTO_POR_MINUTO,
            $request,
        ));
        // Las sugerencias mientras se escribe la calle y la elegida, juntas y por cuenta (C-292; direcciones-E21): la app
        // espera a que la persona deje de escribir y pide desde tres letras.
        RateLimiter::for('sugerencias-de-direccion', fn (Request $request): Limit => self::limiteDeConsultas(
            self::SUGERENCIAS_AL_ESCRIBIR_POR_MINUTO,
            $request,
        ));
        // El registro de un repartidor por su lavandería, por cuenta y no por correo: así no sirve para averiguar qué
        // correos tienen cuenta probando uno tras otro (repartidor-E52).
        RateLimiter::for('repartidores-de-la-lavanderia', fn (Request $request): Limit => self::limiteDeConsultas(
            self::REPARTIDORES_POR_MINUTO,
            $request,
        ));
    }

    /**
     * El oyente de un evento que se publica ya guardado el cambio, sin que su falla tumbe la petición
     * (auditoria-ub-mode-2026-12-09.md, hallazgos I3 e I7; avisos-E02 y confirmacion-E11). Si lanza, la falla queda en la
     * bitácora (report()) y la petición sigue: el cambio ya quedó, así que no se borran sus fotos (FotosDeEvidencia), el
     * aviso de la pasarela no queda con error ni sin procesar para un reintento que ya no haría nada, y el rechazo igual
     * pide su reembolso. Lo que el oyente pone en cola, como el envío al teléfono, se reintenta en su trabajo.
     *
     * @param  class-string  $oyente  Una clase con handle(), que se resuelve del contenedor en cada evento.
     * @return Closure(object): void
     */
    private static function sinTumbarLaPeticion(string $oyente): Closure
    {
        return static function (object $evento) use ($oyente): void {
            rescue(fn () => app($oyente)->handle($evento));
        };
    }

    /** Las sugerencias del pin que una cuenta puede pedir por minuto. */
    private const SUGERENCIAS_DEL_PUNTO_POR_MINUTO = 20;

    /** Los registros de repartidores que la cuenta de una lavandería puede mandar por minuto. */
    private const REPARTIDORES_POR_MINUTO = 10;

    /** Las sugerencias al escribir, y las elegidas, que una cuenta puede pedir por minuto. */
    private const SUGERENCIAS_AL_ESCRIBIR_POR_MINUTO = 30;

    /**
     * Las consultas por minuto de la cuenta de la sesión, con la respuesta de demasiadas consultas.
     */
    private static function limiteDeConsultas(int $porMinuto, Request $request): Limit
    {
        return Limit::perMinute($porMinuto)
            ->by('cuenta:'.$request->user()?->getAuthIdentifier())
            ->response(fn (Request $request, array $encabezados) => response()->json(
                ['message' => 'Demasiadas consultas. Espera un minuto y vuelve a intentarlo.'],
                429,
                $encabezados,
            ));
    }

    /**
     * Los intentos por minuto de la configuración (acceso.intentos_por_minuto), con la respuesta de demasiados intentos.
     */
    private static function limiteDeIntentos(string $clave): Limit
    {
        return self::demasiadosIntentos(Limit::perMinute((int) config('acceso.intentos_por_minuto'))->by($clave));
    }

    /**
     * Los intentos por minuto de una dirección, lleven el correo que lleven (acceso.intentos_por_direccion_por_minuto;
     * registro-E39). También lo usa la recuperación (App\Providers\RecuperacionServiceProvider).
     */
    public static function limitePorDireccion(Request $request): Limit
    {
        return self::demasiadosIntentos(
            Limit::perMinute((int) config('acceso.intentos_por_direccion_por_minuto'))->by('|direccion|'.self::direccion($request)),
        );
    }

    /**
     * Las cuentas que una dirección puede crear por hora (acceso.cuentas_nuevas_por_direccion_por_hora; registro-E39).
     */
    private static function limiteDeCuentasNuevas(Request $request): Limit
    {
        return Limit::perHour((int) config('acceso.cuentas_nuevas_por_direccion_por_hora'))
            ->by('|cuentas|'.self::direccion($request))
            ->after(fn (Response $respuesta): bool => $respuesta->getStatusCode() === Response::HTTP_CREATED)
            ->response(fn (Request $request, array $encabezados) => response()->json(
                ['message' => 'Se crearon muchas cuentas desde esta conexión. Intenta más tarde.'],
                429,
                $encabezados,
            ));
    }

    private static function demasiadosIntentos(Limit $limite): Limit
    {
        return $limite
            ->response(fn (Request $request, array $encabezados) => response()->json(
                ['message' => 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'],
                429,
                $encabezados,
            ));
    }

    /**
     * La llave de un intento, por su correo y su dirección. Las llaves de estos límites empiezan con "|" y su nombre porque
     * Laravel las junta con el nombre del límite sin separarlos: sin eso, un correo escrito a propósito coincide con la
     * llave de otro contador y lo reinicia (registro-E39).
     */
    public static function correoYDireccion(Request $request): string
    {
        $correo = is_string($correo = $request->input('correo')) ? $correo : '';

        return '|correo|'.Usuario::normalizarCorreo($correo).'|'.self::direccion($request);
    }

    /**
     * La dirección de internet de la conexión. En IPv6 es su red /64: una sola conexión recibe la red entera y puede
     * cambiar de dirección en cada intento. Una IPv4 escrita como IPv6 (::ffff:10.0.0.1) cuenta como IPv4.
     */
    private static function direccion(Request $request): string
    {
        $binaria = inet_pton((string) $request->ip());

        if ($binaria === false || strlen($binaria) === 4) {
            return (string) $request->ip();
        }

        if (str_starts_with($binaria, str_repeat("\0", 10)."\xff\xff")) {
            return (string) inet_ntop(substr($binaria, 12));
        }

        return inet_ntop(substr($binaria, 0, 8).str_repeat("\0", 8)).'/64';
    }
}
