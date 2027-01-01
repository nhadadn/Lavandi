<?php

namespace App\Autorizacion;

use App\Avisos\SegmentoDelAviso;
use App\Exportacion\Exportacion;
use App\Models\AvisoMasivo;
use App\Models\Direccion;
use App\Models\Dispositivo;
use App\Models\EnvioFormulario;
use App\Models\EstadoPedido;
use App\Models\Lavanderia;
use App\Models\LogoPrensa;
use App\Models\Pago;
use App\Models\Pedido;
use App\Models\PedidoAsignacion;
use App\Models\Plaza;
use App\Models\Reembolso;
use App\Models\Repartidor;
use App\Models\ReporteSoporte;
use App\Models\Rol;
use App\Models\Testimonio;
use App\Models\Usuario;
use App\Repartidores\RepartidorSinAcceso;
use Carbon\CarbonInterface;
use Filament\Pages\Dashboard;
use Filament\Widgets\AccountWidget;
use Filament\Widgets\FilamentInfoWidget;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Laravel\Sanctum\Contracts\HasAbilities;
use Laravel\Sanctum\PersonalAccessToken;
use Livewire\Livewire;

/**
 * El componente único de autorización: decide si una cuenta puede ver o tocar algo (vault/arquitectura/c3-api.md;
 * CLAUDE.md §9.5; NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Separación por tipo de usuario).
 *
 * Toda ruta protegida de la API pasa por él con el middleware autorizar:<rol> (App\Http\Middleware\Autorizar), y el
 * panel de Filament le pregunta a través de Usuario::canAccessPanel(). Ninguna otra clase decide accesos. Las rutas que
 * no piden sesión y las piezas del panel que no muestran datos también se declaran aquí (autorizacion-E01).
 *
 * De la sesión de la administración en la app (ADR-0022, decisiones 2, 5 y 8), conoce qué habilidad y qué vencimiento
 * lleva el token de cada cuenta, que pide App\Identidad\TokensDeLaApp; que las rutas de la administración exigen
 * además la habilidad literal del token (permiteEnLaApi()); y que la administración no entra con un proveedor externo.
 *
 * Conoce el rol (registro-E14 y registro-E15), la tenencia de las direcciones (direcciones-E14), de los pedidos del
 * usuario (confirmacion-E12) y de los de la lavandería, con su plaza (pedidos-lavanderia-E02 y E09), qué teléfonos
 * reciben los avisos de un pedido (avisos-E04 y avisos-E12), qué ve la administración en el panel (las plazas, las
 * lavanderías, los usuarios y los pedidos de todas las plazas: autorizacion-E03, administracion-E01, E06 y E11) y quién
 * abre sesión o bloquea (administracion-E03), quién fija la comisión global (administracion-E11), quién ve los
 * reportes de Soporte, también los que no tienen plaza (perfil-usuario-E17), quién edita los testimonios y los logos
 * de prensa de la portada (landing-E19) y quién ve y atiende los envíos guardados de sus formularios (landing-E34). Del
 * repartidor
 * (hito H8; ADR-0019, decisión 1), conoce su rol en la app, qué repartidor opera (repartidor-E03 y E06) y, con su tarea,
 * sus pedidos, de su plaza y con el pago acreditado.
 *
 * Del cobro (openspec/changes/pago/), conoce qué pedidos paga la cuenta y qué cobros consulta: solo los suyos, con
 * pedidosVisibles() y pagosVisibles(). La ruta del aviso de la pasarela, POST api/pasarela/avisos, no pide sesión y lo
 * declara rutasSinSesion(): no hay cuenta detrás, y solo un aviso que la pasarela configurada reconoce como suyo cambia
 * algo (App\Cobro\RecepcionDeAvisos; openspec/changes/pago/design.md, decisión 5).
 */
final class Autorizacion
{
    /**
     * La habilidad del token de la administración, y la única que lleva (ADR-0022, decisión 2). Se revisa literal: el "*"
     * de los tokens de los demás roles no cuenta como ella (decisión 8).
     */
    public const HABILIDAD_DE_ADMINISTRACION = 'administracion';

    /**
     * Las rutas que no piden sesión, por "MÉTODO uri" y sin HEAD, cada una con la razón por la que no la pide
     * (autorizacion-E01). Toda otra ruta de la API pide la sesión de Sanctum y pasa por autorizar:<rol>, y toda otra
     * ruta del panel pasa por su puerta, que pregunta a puedeEntrarAlPanel(). Una ruta que no hace nada de eso hace
     * fallar tests/Feature/Autorizacion/CoberturaDeReglasTest.php, que la nombra. La misma uri con otro método no
     * hereda el permiso.
     *
     * @return array<string, string>
     */
    public function rutasSinSesion(): array
    {
        // Livewire arma su prefijo con la llave de la aplicación, así que cambia en cada instalación.
        $livewire = ltrim(Livewire::getUriPrefix(), '/');

        $firmada = 'Solo con una URL firmada que vence, que el servidor arma después de autorizar.';
        $deLivewire = 'Un archivo de Livewire, sin datos.';

        return [...$this->rutasSinSesionDeDesarrollo(),
            // Las de la app que abren una sesión o recuperan la contraseña (registro-E14; ADR-0005 y ADR-0018).
            'POST api/registro' => 'Crea la cuenta de usuario y abre su sesión (registro-e-inicio-de-sesion).',
            'POST api/sesion' => 'Abre la sesión con correo y contraseña (registro-e-inicio-de-sesion).',
            'POST api/sesion/google' => 'Abre la sesión con Google (registro-e-inicio-de-sesion).',
            'POST api/contrasena/olvido' => 'Pide el enlace para recuperar la contraseña, con su límite (registro-E31).',
            'POST api/repartidor/registro' => 'Crea la cuenta del repartidor, pendiente de alta, y abre su sesión (repartidor-E01).',
            'POST api/socio/registro' => 'Crea la cuenta del socio lavandería y abre su sesión; su lavandería nace pendiente de alta (alta-lavanderias-E40).',

            // El aviso (webhook) de la pasarela de pago: lo manda la pasarela, no una cuenta (pago; ADR-0024).
            'POST api/pasarela/avisos' => 'El aviso de la pasarela de pago: sin cuenta detrás; solo uno que la pasarela autentica cambia algo (pago-E07).',
            // La página a la que regresa el checkout de la pasarela: la abre el navegador del checkout (pago; ADR-0024).
            'GET pasarela/regreso' => 'La página a la que regresa el checkout de la pasarela: solo redirige a la app con el resultado y el cobro, o la tarjeta nueva, sin leer ni cambiar nada (pago-E07; perfil-usuario-E19).',

            // La portada y sus formularios, que son públicos (ADR-0011; openspec/changes/landing/).
            'GET /' => 'La portada pública de la landing.',
            'POST formularios/interes' => 'El formulario de interés de lavanderías de la portada.',
            'POST formularios/contacto' => 'El formulario de contacto de la portada.',
            'GET prensa/{archivo}' => 'La imagen de un logo de prensa activo de la portada, por el nombre de su archivo: sin datos de ninguna cuenta ni la llave interna, y 404 si el logo no existe o no está activo (landing-E17; adenda del 2026-11-24 de ADR-0006).',
            // Los textos legales, públicos como la portada (textos-legales-E01).
            'GET aviso-de-privacidad' => 'El aviso de privacidad, sin datos de ninguna cuenta (textos-legales-E01).',
            'GET terminos' => 'Los términos y condiciones, sin datos de ninguna cuenta (textos-legales-E01).',
            'GET borrado-de-cuenta' => 'Cómo pedir el borrado de la cuenta, sin datos de ninguna cuenta: solo informa, sin formulario y sin borrar nada (textos-legales-E06; adenda del 2026-11-24 de ADR-0005).',
            // Lo que leen los buscadores: las direcciones de las páginas públicas, sin datos (medicion-E08).
            'GET sitemap.xml' => 'El mapa del sitio, con las direcciones de las páginas públicas (medicion-E08).',
            'GET robots.txt' => 'El archivo de robots: en producción declara el mapa del sitio; fuera de ella cierra el sitio (medicion-E08, medicion-E15).',

            // La página para crear la contraseña nueva: la llave es el token del enlace del correo (ADR-0018, decisión 4).
            'GET contrasena/restablecer/{token}' => 'Muestra el formulario; la llave es el token del enlace del correo.',
            'POST contrasena/restablecer' => 'Guarda la contraseña nueva solo con el token válido del enlace del correo.',

            // La entrada al panel: después, toda ruta del panel pasa por su puerta (registro-E15 y autorizacion-E03).
            'GET admin/login' => 'La página de inicio de sesión del panel; lo que sigue pasa por la puerta del panel.',

            // La infraestructura de Laravel, de Sanctum y de Filament.
            'GET up' => 'La salud del servidor, sin datos (base-E01).',
            'GET sanctum/csrf-cookie' => 'Solo pone la cookie CSRF de Sanctum, sin datos.',
            'GET storage/{path}' => $firmada,
            'PUT storage/{path}' => $firmada,
            // Las fotos privadas en local y en las pruebas; en producción viven en el bucket privado (ADR-0006).
            'GET archivos/fotos/{path}' => $firmada,
            'PUT archivos/fotos/{path}' => $firmada,
            'GET filament/exports/{export}/download' => 'De Filament: la descarga de un reporte del panel. Su controlador exige sesión (401 sin ella) y PoliticaDeExportacion le pregunta a puedeDescargarLaExportacion(): solo la baja la cuenta que la pidió; a otra le responde 404 (exportacion-E11).',
            'GET filament/imports/{import}/failed-rows/download' => 'De Filament: el panel no importa; su controlador exige sesión y que el archivo sea de la cuenta.',

            // Livewire, con el que corre el panel.
            "POST {$livewire}/update" => 'Las acciones de los componentes de Livewire: las del panel vuelven a pasar por su puerta, que Filament hace persistente.',
            "POST {$livewire}/upload-file" => $firmada,
            "GET {$livewire}/preview-file/{filename}" => $firmada,
            "GET {$livewire}/livewire.js" => $deLivewire,
            "GET {$livewire}/livewire.min.js.map" => $deLivewire,
            "GET {$livewire}/livewire.csp.min.js.map" => $deLivewire,
            "GET {$livewire}/js/{component}.js" => $deLivewire,
            "GET {$livewire}/css/{component}.css" => $deLivewire,
            "GET {$livewire}/css/{component}.global.css" => $deLivewire,
        ];
    }

    /**
     * Las rutas de las herramientas de desarrollo que no piden sesión: solo existen en local y en las pruebas, así que solo
     * se declaran ahí (routes/web.php).
     *
     * @return array<string, string>
     */
    private function rutasSinSesionDeDesarrollo(): array
    {
        if (! app()->environment(['local', 'testing'])) {
            return [];
        }

        $simulada = 'La página de checkout de la pasarela simulada, solo en local y en las pruebas: la llave es la orden de la pasarela simulada, que el servidor da al dueño del pedido (openspec/changes/pago/design.md).';

        $tarjeta = 'La página para guardar una tarjeta de prueba en la pasarela simulada, solo en local y en las pruebas: la llave es el cliente de la pasarela simulada, que el servidor da a la cuenta de la sesión (perfil-usuario-E19).';

        return [
            'GET desarrollo/pasarela/checkout/{orden}' => $simulada,
            'POST desarrollo/pasarela/checkout/{orden}' => $simulada,
            'GET desarrollo/pasarela/tarjeta/{cliente}' => $tarjeta,
            'POST desarrollo/pasarela/tarjeta/{cliente}' => $tarjeta,
        ];
    }

    /**
     * Las piezas del panel que no muestran datos de la operación y por eso no piden otra regla que la puerta del panel,
     * cada una con su razón (autorizacion-E01). Todo otro recurso, página o widget del panel le niega la entrada a una
     * cuenta que no es de administración aunque pasara la puerta: lo comprueba
     * tests/Feature/Autorizacion/CoberturaDeReglasTest.php.
     *
     * @return array<class-string, string>
     */
    public function panelSinDatos(): array
    {
        return [
            Dashboard::class => 'La página de inicio de Filament: solo muestra los widgets que cada uno deja ver.',
            AccountWidget::class => 'El nombre de la propia cuenta y el botón de salir.',
            FilamentInfoWidget::class => 'La versión de Filament y sus enlaces.',
        ];
    }

    /**
     * Si la cuenta tiene el rol que pide la ruta. Una cuenta que no puede iniciar sesión, bloqueada o de un socio
     * suspendido o dado de baja, no pasa ninguna (administracion-E03; DD-104): al quitarle el acceso se revocan sus tokens
     * (App\Identidad\SesionesDeLaCuenta), y si le quedara uno, tampoco serviría.
     */
    public function permite(Usuario $usuario, string $rol): bool
    {
        return $usuario->roles->contains('codigo', $rol) && $this->puedeIniciarSesion($usuario);
    }

    /**
     * Si la cuenta, con el token con el que llegó la petición, pasa una ruta de la API que pide ese rol. Solo la llama el
     * middleware Autorizar, con el token de la petición (ADR-0022, decisión 8):
     *
     * - para el rol de administración, permite() y además un token de Sanctum que lleva la habilidad de administración
     *   en su lista, literal (esTokenDeAdministracion()). Un token con "*", como los que salieron por Google antes de
     *   ADR-0022, un TransientToken de la sesión web o ninguno no pasan (administracion-app-E06);
     * - para los otros roles, permite(), igual que siempre.
     *
     * permite() no cambia ni recibe el token: la usan también el panel, la cola y usaLaApp(), donde no hay token de la
     * app.
     */
    public function permiteEnLaApi(Usuario $usuario, string $rol, ?HasAbilities $token): bool
    {
        if ($rol !== Rol::ADMINISTRACION) {
            return $this->permite($usuario, $rol);
        }

        return $this->permite($usuario, $rol) && $this->esTokenDeAdministracion($token);
    }

    /**
     * Si el token es de administración: un token de Sanctum guardado, con la habilidad de administración en su lista. Se
     * revisa la lista misma, sin can() ni tokenCan(), que dan por buena cualquier habilidad a un token con "*" (ADR-0022,
     * decisión 8).
     */
    public function esTokenDeAdministracion(?HasAbilities $token): bool
    {
        return $token instanceof PersonalAccessToken
            && is_array($token->abilities)
            && in_array(self::HABILIDAD_DE_ADMINISTRACION, $token->abilities, true);
    }

    /**
     * Las habilidades del token de la app que se crea para la cuenta (App\Identidad\TokensDeLaApp): la cuenta de
     * administración, solo la de administración (ADR-0022, decisión 2; administracion-app-E01); las demás, "*", como
     * siempre.
     *
     * @return list<string>
     */
    public function habilidadesDelTokenDeLaApp(Usuario $usuario): array
    {
        return $this->esDeAdministracion($usuario) ? [self::HABILIDAD_DE_ADMINISTRACION] : ['*'];
    }

    /**
     * Cuándo vence el token de la app que se crea para la cuenta (App\Identidad\TokensDeLaApp): el de la administración, a
     * los días de acceso.dias_del_token_de_administracion desde que se abre la sesión (ADR-0022, decisión 2;
     * administracion-app-E01 y E05); los de los demás roles no tienen fecha: se cierran por falta de uso (sesionSinUso()).
     */
    public function vencimientoDelTokenDeLaApp(Usuario $usuario): ?CarbonInterface
    {
        if (! $this->esDeAdministracion($usuario)) {
            return null;
        }

        return now()->addDays((int) config('acceso.dias_del_token_de_administracion'));
    }

    /**
     * Si la sesión de la app lleva sin usarse más de los minutos de su papel (acceso.minutos_sin_uso; registro-E42; C-368).
     * Cuenta desde la última petición con ese token, que Sanctum guarda, o desde que se abrió si no ha tenido ninguna. Una
     * cuenta con más de un papel toma el tope más corto. Sanctum lo pregunta en cada petición, antes de darla por buena
     * (App\Providers\AppServiceProvider).
     */
    public function sesionSinUso(PersonalAccessToken $token): bool
    {
        $cuenta = $token->tokenable;
        $minutos = $cuenta instanceof Usuario
            ? $cuenta->roles->map(fn (Rol $rol): ?int => config("acceso.minutos_sin_uso.{$rol->codigo}"))->filter()->min()
            : null;

        return $minutos !== null && ($token->last_used_at ?? $token->created_at)->lt(now()->subMinutes($minutos));
    }

    /**
     * Si la cuenta tiene el rol de administración, esté o no bloqueada: el token que reciba es siempre el de
     * administración.
     */
    private function esDeAdministracion(Usuario $usuario): bool
    {
        return $usuario->roles->contains('codigo', Rol::ADMINISTRACION);
    }

    /**
     * Si la cuenta puede abrir una sesión, por cualquier vía: con correo y contraseña, con Google y, cuando exista, con
     * Apple (DD-069). Toda entrada pregunta aquí; por qué no puede lo dice motivoSinAcceso().
     */
    public function puedeIniciarSesion(Usuario $usuario): bool
    {
        return $this->motivoSinAcceso($usuario) === null;
    }

    /**
     * Por qué la cuenta no puede abrir una sesión ni pasar ninguna ruta, o null si puede. Es la única regla de la entrada
     * (U1 de la auditoría del 2026-12-09), la misma para los dos socios:
     *
     * - la cuenta bloqueada desde el panel, hasta que se levante el bloqueo (administracion-E03 y E04;
     *   NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #3);
     * - la de un repartidor suspendido o dado de baja (repartidor-E06 y E07; Módulo D #2), hasta que se le quite la
     *   suspensión; de la baja no se sale;
     * - la de un socio lavandería cuyas lavanderías están todas suspendidas o dadas de baja (Módulo D #1), hasta que se le
     *   levante la suspensión a una. Si otra de sus lavanderías está activa o pendiente, sigue entrando, y la suspendida
     *   no le da pedidos (pedidosDeLaLavanderia()). Una cuenta de socio sin lavanderías, recién invitada, entra a
     *   registrar la suya.
     *
     * Que el socio suspendido no entre es la lectura provisional de DD-104, recomendación de Claude; la DD sigue
     * abierta. Los estados que quitan el acceso son Lavanderia::ESTADOS_SIN_ACCESO y Repartidor::ESTADOS_SIN_ACCESO.
     * Solo pregunta a la base por el socio si la cuenta tiene su rol.
     */
    public function motivoSinAcceso(Usuario $usuario): ?SinAcceso
    {
        if ($usuario->estado === Usuario::BLOQUEADO) {
            return SinAcceso::Bloqueada;
        }

        return $this->motivoDelRepartidor($usuario) ?? $this->motivoDeLaLavanderia($usuario);
    }

    /**
     * El repartidor de la cuenta, suspendido o de baja; también en borrado suave, como queda la baja.
     */
    private function motivoDelRepartidor(Usuario $usuario): ?SinAcceso
    {
        if (! $usuario->roles->contains('codigo', Rol::REPARTIDOR)) {
            return null;
        }

        $estado = Repartidor::withTrashed()->where('id_usuarios', $usuario->getKey())->value('estado');

        return match ($estado) {
            Repartidor::SUSPENDIDO => SinAcceso::RepartidorSuspendido,
            Repartidor::BAJA => SinAcceso::RepartidorDeBaja,
            default => null,
        };
    }

    /**
     * Las lavanderías de la cuenta, todas suspendidas o de baja: con una suspendida, el motivo es la suspensión, que se
     * puede levantar. Las borradas en suave no cuentan.
     */
    private function motivoDeLaLavanderia(Usuario $usuario): ?SinAcceso
    {
        if (! $usuario->roles->contains('codigo', Rol::LAVANDERIA)) {
            return null;
        }

        $estados = Lavanderia::query()->where('id_usuarios', $usuario->getKey())->distinct()->pluck('estado');

        if ($estados->isEmpty() || $estados->diff(Lavanderia::ESTADOS_SIN_ACCESO)->isNotEmpty()) {
            return null;
        }

        return $estados->contains(Lavanderia::SUSPENDIDA) ? SinAcceso::LavanderiaSuspendida : SinAcceso::LavanderiaDeBaja;
    }

    /**
     * Si la cuenta puede entrar con un proveedor externo: con Google y, cuando exista, con Apple (DD-069), que pregunta
     * aquí igual. La administración no: entra con su correo y su contraseña, la cuenta nace con contraseña por el comando
     * (administracion-E26) y el panel de respaldo solo entra con ella (ADR-0022, decisión 5; administracion-app-E08). Se
     * pregunta antes de ligar nada, tenga o no Google ligado.
     */
    public function puedeEntrarConProveedorExterno(Usuario $usuario): bool
    {
        return ! $this->esDeAdministracion($usuario);
    }

    /**
     * Si la cuenta puede bloquear a otra o levantar su bloqueo desde el panel: solo la administración, y solo a una
     * cuenta de usuario, de las que ve en la gestión de usuarios (administracion-E03 y E04). Las cuentas de los socios se
     * suspenden con su lavandería y su repartidor (Módulo D #1 y #2).
     */
    public function puedeBloquear(Usuario $quien, Usuario $cuenta): bool
    {
        return $this->usuariosDelPanel($quien)->whereKey($cuenta->getKey())->exists();
    }

    /**
     * Si la cuenta puede darse de baja ella misma desde la app, con la eliminación completa de sus datos
     * (perfil-usuario-E16 y E23; C-313): solo la que tiene únicamente el rol de usuario. La que además es de una
     * lavandería, de un repartidor o de la administración no: su baja la hace la administración, porque detrás hay una
     * lavandería, entregas o cuentas que dependen de ella.
     */
    public function puedeDarseDeBajaDesdeLaApp(Usuario $usuario): bool
    {
        return $usuario->roles->isNotEmpty() && $usuario->roles->every('codigo', Rol::USUARIO);
    }

    /**
     * Si la cuenta usa la app: la de un rol con módulo en ella, usuario, socio lavandería, socio repartidor o
     * administración, que hace el Módulo D en la app (NSV-2026-001-v8.pdf:3:Cláusula I; C-247; ADR-0022, decisión 1;
     * registro-E33). Una cuenta sin ninguno de esos roles no recibe token (administracion-app-E09).
     */
    public function usaLaApp(Usuario $usuario): bool
    {
        return $this->permite($usuario, Rol::USUARIO)
            || $this->permite($usuario, Rol::LAVANDERIA)
            || $this->permite($usuario, Rol::REPARTIDOR)
            || $this->permite($usuario, Rol::ADMINISTRACION);
    }

    /**
     * El repartidor de la cuenta, en cualquier estado salvo de baja: el que consulta su perfil, también mientras espera
     * su alta (repartidor-E01 y E08). Ninguno si la cuenta no es de un repartidor. El suspendido ya no llega aquí desde la
     * API: su cuenta no pasa ninguna ruta mientras siga así (motivoSinAcceso(); DD-104).
     */
    public function repartidorDeLaCuenta(Usuario $usuario): ?Repartidor
    {
        return Repartidor::query()->where('id_usuarios', $usuario->getKey())->first();
    }

    /**
     * El repartidor de la cuenta, si opera: solo uno activo, con su plaza, ve y mueve pedidos, y su historial y sus
     * estadísticas (repartidor-E03, E05 y E06). Toda ruta de pedidos del Módulo C pasa por aquí, con el middleware
     * repartidor-opera (App\Http\Middleware\RepartidorQueOpera).
     *
     * @throws RepartidorSinAcceso con el estado del repartidor: pendiente, suspendido, o ninguno
     */
    public function repartidorQueOpera(Usuario $usuario): Repartidor
    {
        $repartidor = $this->permite($usuario, Rol::REPARTIDOR) ? $this->repartidorDeLaCuenta($usuario) : null;

        if ($repartidor === null || ! $this->repartidorOpera($repartidor)) {
            throw new RepartidorSinAcceso($repartidor?->estado);
        }

        return $repartidor;
    }

    /**
     * Si el repartidor opera: activo, dado de alta en una plaza y no dado de baja (repartidor-E05 y E06).
     */
    public function repartidorOpera(Repartidor $repartidor): bool
    {
        return $repartidor->estado === Repartidor::ACTIVO
            && $repartidor->id_plazas !== null
            && ! $repartidor->trashed();
    }

    /**
     * Si la cuenta entra al panel de administración: solo con el rol de administración (ADR-0005; base-tecnica,
     * "Panel de administración cerrado"). Una cuenta de usuario nunca entra (registro-E15).
     */
    public function puedeEntrarAlPanel(Usuario $usuario): bool
    {
        return $this->permite($usuario, Rol::ADMINISTRACION);
    }

    /**
     * Si la cuenta ve el panel de indicadores: solo la administración, porque vive dentro del panel de administración
     * (NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5; indicadores-E01). La página y cada uno de sus widgets preguntan
     * aquí. Los indicadores cuentan los datos de todas las plazas: filtrarlos por plaza está fuera del contrato
     * (openspec/changes/indicadores/proposal.md).
     */
    public function puedeVerLosIndicadores(Usuario $usuario): bool
    {
        return $this->puedeEntrarAlPanel($usuario);
    }

    /**
     * Si la cuenta ve los reportes financieros del panel, los ingresos por periodo y la conciliación con la pasarela:
     * solo la administración (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #6; administracion-E17, E20 y
     * E21). Sus páginas, sus widgets y la acción de conciliar preguntan aquí. Cuentan los pagos de todas las plazas, como
     * el resto del panel: la administración las ve todas.
     */
    public function puedeVerLosReportesFinancieros(Usuario $usuario): bool
    {
        return $this->puedeEntrarAlPanel($usuario);
    }

    /**
     * Las direcciones que la cuenta ve y usa: solo las suyas (direcciones-E14). Toda consulta de direcciones de la API
     * parte de aquí.
     *
     * @return Builder<Direccion>
     */
    public function direccionesVisibles(Usuario $usuario): Builder
    {
        return Direccion::query()->where('id_usuarios', $usuario->getKey());
    }

    /**
     * Los pedidos que la cuenta ve: solo los que hizo (confirmacion-E12 e historial-E02; NSV-2026-001-v8.pdf:20:ANEXO A,
     * Sección A.3). Toda consulta de pedidos de la API para el usuario parte de aquí, también su historial y la
     * calificación del servicio, que solo se hace sobre un pedido propio (historial-E09). Los de la lavandería y el
     * repartidor, con su tenencia y su plaza, llegan con autorizacion-por-rol (H5).
     *
     * @return Builder<Pedido>
     */
    public function pedidosVisibles(Usuario $usuario): Builder
    {
        return Pedido::query()->where('id_usuarios', $usuario->getKey());
    }

    /**
     * Los pagos que la cuenta consulta: solo los de los pedidos que hizo (pago-E08; NSV-2026-001-v8.pdf:20:ANEXO A,
     * Sección A.3). Parte de pedidosVisibles(): el de un pedido de otra cuenta responde igual que uno que no existe
     * (ADR-0019, decisión 3).
     *
     * @return Builder<Pago>
     */
    public function pagosVisibles(Usuario $usuario): Builder
    {
        return Pago::query()->whereIn('id_pedidos', $this->pedidosVisibles($usuario)->select('id_pedidos'));
    }

    /**
     * Los pedidos que ve y responde la cuenta de un socio lavandería: los hechos a una lavandería que esa cuenta
     * administra, de la misma plaza que la lavandería, y solo con el pago acreditado (NSV-2026-001-v8.pdf:20:ANEXO A,
     * Sección A.3; C-188). Toda consulta y toda acción de la lavandería sobre sus pedidos parte de aquí: uno de otra
     * lavandería, de otra plaza o sin pago responde igual que uno que no existe (ADR-0019, decisión 3).
     *
     * Una lavandería borrada en suave, suspendida o dada de baja ya no tiene pedidos que atender: los suyos en curso
     * quedan para reasignar (Pedido::paraReasignar(); lectura provisional de DD-104, la DD sigue abierta). Se mira su
     * estado, no solo el borrado suave, porque la baja de la lavandería es su estado (D6 de la auditoría del 2026-12-09).
     * Al levantarle la suspensión, los vuelve a ver.
     *
     * @return Builder<Pedido>
     */
    public function pedidosDeLaLavanderia(Usuario $usuario): Builder
    {
        return Pedido::query()
            ->confirmados()
            ->whereExists(fn ($lavanderias) => $lavanderias->selectRaw('1')
                ->from('lavanderias')
                ->whereColumn('lavanderias.id_lavanderias', 'pedidos.id_lavanderias')
                ->whereColumn('lavanderias.id_plazas', 'pedidos.id_plazas')
                ->where('lavanderias.id_usuarios', $usuario->getKey())
                ->whereNotIn('lavanderias.estado', Lavanderia::ESTADOS_SIN_ACCESO)
                ->whereNull('lavanderias.deleted_at'));
    }

    /**
     * Los pedidos que ve y responde el repartidor que opera: los que se le ofrecieron y todavía no rechazó, o que aceptó,
     * de su misma plaza, con el pago acreditado y que no tomó otro repartidor (NSV-2026-001-v8.pdf:18:ANEXO A, Sección
     * A.3, Módulo C #2; :20, Separación por tipo de usuario; C-188). Toda consulta y toda acción del repartidor sobre sus
     * pedidos parte de aquí: uno de otro repartidor, de otra plaza, que rechazó o sin pago responde igual que uno que no
     * existe (repartidor-E12, E16 y E30; ADR-0019, decisión 3).
     *
     * Recibe el repartidor que ya dio repartidorQueOpera(); uno que no opera no ve ninguno (repartidor-E03 y E06).
     *
     * @return Builder<Pedido>
     */
    public function pedidosDelRepartidor(Repartidor $repartidor): Builder
    {
        $consulta = Pedido::query()->confirmados();

        if (! $this->repartidorOpera($repartidor)) {
            return $consulta->whereRaw('false');
        }

        return $consulta
            ->where('pedidos.id_plazas', $repartidor->id_plazas)
            ->where(fn (Builder $suyo) => $suyo
                ->whereNull('pedidos.id_repartidores')
                ->orWhere('pedidos.id_repartidores', $repartidor->getKey()))
            ->whereExists(fn ($asignaciones) => $asignaciones->selectRaw('1')
                ->from('pedido_asignaciones')
                ->whereColumn('pedido_asignaciones.id_pedidos', 'pedidos.id_pedidos')
                ->whereColumn('pedido_asignaciones.id_plazas', 'pedidos.id_plazas')
                ->where('pedido_asignaciones.id_repartidores', $repartidor->getKey())
                ->whereIn('pedido_asignaciones.estado', [PedidoAsignacion::OFRECIDO, PedidoAsignacion::ACEPTADO]));
    }

    /**
     * Las ofertas que el repartidor que opera rechazó, en su plaza (repartidor-E56). El pedido deja de ser visible para él
     * al rechazarlo (repartidor-E16): de aquí solo sale su propia respuesta. Si después se le volvió a asignar, esa
     * respuesta ya no cuenta: vale la última. Una oferta que quien asigna retiró sin que él respondiera no es rechazo.
     *
     * @return Builder<PedidoAsignacion>
     */
    public function ofertasQueRechazo(Repartidor $repartidor): Builder
    {
        $ofertas = PedidoAsignacion::query();

        if (! $this->repartidorOpera($repartidor)) {
            return $ofertas->whereRaw('false');
        }

        return $ofertas
            ->where('pedido_asignaciones.id_plazas', $repartidor->id_plazas)
            ->where('pedido_asignaciones.id_repartidores', $repartidor->getKey())
            ->where('pedido_asignaciones.estado', PedidoAsignacion::RECHAZADO)
            ->whereNotExists(fn ($posteriores) => $posteriores->selectRaw('1')
                ->from('pedido_asignaciones as posterior')
                ->whereColumn('posterior.id_pedidos', 'pedido_asignaciones.id_pedidos')
                ->whereColumn('posterior.id_repartidores', 'pedido_asignaciones.id_repartidores')
                ->whereColumn('posterior.id_pedido_asignaciones', '>', 'pedido_asignaciones.id_pedido_asignaciones'));
    }

    /**
     * Las entregas completadas del repartidor que opera: sus pedidos (pedidosDelRepartidor()) cuyo paso a Entregado marcó
     * él (openspec/changes/repartidor/design.md, lectura 5: "una entrega es completada cuando el repartidor marca
     * Entregado"). Su historial y sus estadísticas parten de aquí (repartidor-E25 y E28); la entrega de otro repartidor no
     * aparece (NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Separación por tipo de usuario).
     *
     * @return Builder<Pedido>
     */
    public function entregasDelRepartidor(Repartidor $repartidor): Builder
    {
        return $this->pedidosDelRepartidor($repartidor)
            ->where('pedidos.id_repartidores', $repartidor->getKey())
            ->whereExists(fn ($eventos) => $eventos->selectRaw('1')
                ->from('pedido_eventos')
                ->join('estados_pedido', 'estados_pedido.id_estados_pedido', '=', 'pedido_eventos.id_estados_pedido')
                ->whereColumn('pedido_eventos.id_pedidos', 'pedidos.id_pedidos')
                ->where('estados_pedido.codigo', EstadoPedido::ENTREGADO)
                ->where('pedido_eventos.id_usuarios', $repartidor->id_usuarios));
    }

    /**
     * Los repartidores a los que la cuenta puede asignar ese pedido (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo
     * C #2, "Pedidos asignados", sin asignación automática; C-260; repartidor-E38 y E41): los que operan, activos y
     * dados de alta en la plaza del pedido, y nunca uno suspendido, pendiente o de baja.
     *
     * - La administración, a cualquiera de la plaza: también a los que no son de ninguna lavandería.
     * - La cuenta de un socio lavandería que administra la lavandería del pedido, solo a los suyos: los ligados a esa
     *   lavandería (repartidores.id_lavanderias). C-260: "lavanderia asigna" a sus repartidores directos.
     * - Cualquier otra cuenta, a ninguno: el usuario y el repartidor no asignan.
     *
     * Quién ve el pedido lo decide antes pedidosDelPanel() o pedidosDeLaLavanderia(); aquí solo a quién se le da.
     *
     * @return Builder<Repartidor>
     */
    public function repartidoresQueAsigna(Usuario $cuenta, Pedido $pedido): Builder
    {
        // Los que operan: activo y con plaza, que es la del pedido; el borrado suave ya deja fuera a los de baja.
        $consulta = Repartidor::query()
            ->where('repartidores.estado', Repartidor::ACTIVO)
            ->where('repartidores.id_plazas', $pedido->id_plazas);

        if ($this->puedeEntrarAlPanel($cuenta)) {
            return $consulta;
        }

        $administraLaLavanderia = $this->permite($cuenta, Rol::LAVANDERIA)
            && $this->lavanderiasDeLaCuenta($cuenta)->whereKey($pedido->id_lavanderias)->exists();

        return $administraLaLavanderia
            ? $consulta->where('repartidores.id_lavanderias', $pedido->id_lavanderias)
            : $consulta->whereRaw('false');
    }

    /**
     * Los teléfonos que reciben el aviso de un pedido asignado: los de la cuenta del repartidor, mientras la oferta siga
     * esperando su respuesta y él opere (repartidor-E14; avisos-E20). Todo envío del aviso parte de aquí, también al
     * correr en la cola: si la oferta ya se respondió o se retiró, o lo suspendieron, no se manda nada. Que el repartidor
     * reciba este aviso es la lectura provisional de DD-054, la recomendación de Claude; la DD sigue abierta.
     *
     * @return Builder<Dispositivo>
     */
    public function telefonosQueRecibenElAvisoDeAsignacion(PedidoAsignacion $asignacion): Builder
    {
        $repartidor = $asignacion->repartidor;
        $sigueOfrecida = PedidoAsignacion::query()
            ->whereKey($asignacion->getKey())
            ->where('estado', PedidoAsignacion::OFRECIDO)
            ->exists();

        $consulta = Dispositivo::query()->where('id_usuarios', $repartidor->id_usuarios);

        return $sigueOfrecida && $this->repartidorOpera($repartidor) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Los teléfonos que reciben los avisos de un pedido: solo los de la cuenta que lo hizo (avisos-E04 y avisos-E12;
     * NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3). Todo envío de un aviso del pedido parte de aquí, también al correr
     * en la cola. El aviso al repartidor de un pedido asignado sale de telefonosQueRecibenElAvisoDeAsignacion(); el de
     * la lavandería espera DD-054 (avisos-E19).
     *
     * @return Builder<Dispositivo>
     */
    public function telefonosQueRecibenAvisosDe(Pedido $pedido): Builder
    {
        return Dispositivo::query()->where('id_usuarios', $pedido->id_usuarios);
    }

    /**
     * Las lavanderías que la cuenta del socio administra y puede ver y editar: solo las suyas, en su plaza
     * (alta-lavanderias-E20; NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, "un socio lavandería no puede consultar datos
     * de otro socio"). Toda consulta de la lavandería desde el Módulo B parte de aquí; una ajena no aparece, y la ruta
     * responde 404 como si no existiera (ADR-0019, decisión 3).
     *
     * @return Builder<Lavanderia>
     */
    public function lavanderiasDeLaCuenta(Usuario $usuario): Builder
    {
        return Lavanderia::query()->where('id_usuarios', $usuario->getKey());
    }

    /**
     * Las lavanderías que la cuenta ve y gestiona en el panel: todas, de todas las plazas, si es de administración
     * (autorizacion-E03 y E13; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1); ninguna si no lo es. El
     * recurso de lavanderías del panel parte de aquí, además de que el panel ya no deja entrar a otra cuenta.
     *
     * @return Builder<Lavanderia>
     */
    public function lavanderiasDelPanel(Usuario $usuario): Builder
    {
        $consulta = Lavanderia::query();

        return $this->puedeEntrarAlPanel($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Los repartidores que la cuenta ve y gestiona en el panel: todos, de todas las plazas y en cualquier estado, también
     * los pendientes sin plaza y los de baja, si es de administración (repartidor-E05 a E09; NSV-2026-001-v8.pdf:19:ANEXO
     * A, Sección A.3, Módulo D #2); ninguno si no lo es. El recurso de repartidores del panel parte de aquí.
     *
     * @return Builder<Repartidor>
     */
    public function repartidoresDelPanel(Usuario $usuario): Builder
    {
        $consulta = Repartidor::query()->withTrashed();

        return $this->puedeEntrarAlPanel($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Las plazas que la cuenta ve en el panel, para dar de alta a un repartidor en una de ellas: todas, si es de
     * administración (repartidor-E05; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #2); ninguna si no lo es.
     *
     * @return Builder<Plaza>
     */
    public function plazasDelPanel(Usuario $usuario): Builder
    {
        $consulta = Plaza::query();

        return $this->puedeEntrarAlPanel($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Si la cuenta fija el porcentaje de comisión global, el que aplica a toda lavandería sin porcentaje propio, de
     * cualquier plaza (administracion-E11; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #5, "por socio o
     * global"): solo la administración, que es una para todas las plazas. El contrato no nombra una administración por
     * plaza (openspec/changes/autorizacion-por-rol/design.md, Non-Goals): si llegara, por Orden de Cambio, esta regla es
     * la que le niega el global. La página y su acción preguntan aquí.
     */
    public function puedeFijarLaComisionGlobal(Usuario $usuario): bool
    {
        return $this->puedeEntrarAlPanel($usuario);
    }

    /**
     * Si la cuenta invita por correo a un socio lavandería: solo la administración, que gestiona a los socios
     * (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1; alta-lavanderias-E35). La acción del panel pregunta
     * aquí; la ruta de la API ya va por autorizar:administracion. El socio también puede crear su cuenta desde la app
     * (C-354; alta-lavanderias-E40).
     */
    public function puedeInvitarSociosLavanderia(Usuario $usuario): bool
    {
        return $this->puedeEntrarAlPanel($usuario);
    }

    /**
     * Las cuentas de usuario que la cuenta ve en la gestión de usuarios del panel: todas las que tienen el rol de usuario,
     * si es de administración (administracion-E01; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #3); ninguna si
     * no lo es. Las de los socios se gestionan con su lavandería y su repartidor (Módulo D #1 y #2), y las de la
     * administración no se listan.
     *
     * @return Builder<Usuario>
     */
    public function usuariosDelPanel(Usuario $usuario): Builder
    {
        $consulta = Usuario::query()->whereHas('roles', fn (Builder $roles) => $roles->where('codigo', Rol::USUARIO));

        return $this->puedeEntrarAlPanel($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Los pedidos que la cuenta ve en el panel: todos los confirmados, de todas las plazas, si es de administración
     * (administracion-E01 y E06; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #3 y #4); ninguno si no lo es. Uno
     * que espera su pago no entró al flujo y no tiene folio (C-188). El historial de la ficha del usuario y el monitoreo
     * parten de aquí.
     *
     * @return Builder<Pedido>
     */
    public function pedidosDelPanel(Usuario $usuario): Builder
    {
        $consulta = Pedido::query()->confirmados();

        return $this->puedeEntrarAlPanel($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Los pedidos activos que la cuenta ve en el monitoreo del panel: los de todas las plazas, si es de administración
     * (administracion-E06; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #4); ninguno si no lo es. Cuáles están
     * activos lo dice el modelo del pedido (Pedido::activosDelMonitoreo()).
     *
     * @return Builder<Pedido>
     */
    public function pedidosActivosDelPanel(Usuario $usuario): Builder
    {
        return $this->pedidosDelPanel($usuario)->activosDelMonitoreo();
    }

    /**
     * Los reportes de Soporte que la cuenta ve: todos, de todas las plazas y también los que no tienen plaza, si es de
     * administración, que es una para todas las plazas; ninguno si no lo es, tampoco a un socio de una plaza
     * (perfil-usuario-E17; NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Separación por tipo de usuario). Los listan el
     * recurso de reportes del panel y la API de la administración (lectura provisional de DD-108, perfil-usuario-E14;
     * hallazgo M13).
     *
     * @return Builder<ReporteSoporte>
     */
    public function reportesDeSoporteDelPanel(Usuario $usuario): Builder
    {
        $consulta = ReporteSoporte::query();

        return $this->puedeEntrarAlPanel($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Si la cuenta marca atendido ese reporte de Soporte: la administración, y solo uno de los que ve
     * (reportesDeSoporteDelPanel()). Lectura provisional de DD-108: el reporte le llega a la administración.
     */
    public function puedeAtenderElReporte(Usuario $usuario, ReporteSoporte $reporte): bool
    {
        return $this->reportesDeSoporteDelPanel($usuario)->whereKey($reporte->getKey())->exists();
    }

    /**
     * Si la cuenta atiende los reembolsos que la pasarela no hizo, en el panel y en la app: los ve, los reintenta y los
     * resuelve a mano con una nota (pago-E27; tarea 6.4 de openspec/changes/pago/tasks.md). Solo la administración, como
     * los reportes financieros: es dinero de todas las plazas.
     */
    public function puedeAtenderLosReembolsos(Usuario $usuario): bool
    {
        return $this->puedeEntrarAlPanel($usuario);
    }

    /**
     * Los reembolsos que la cuenta ve para atenderlos: todos, de todas las plazas, si los puede atender; ninguno si no. La
     * lista de los que esperan (Reembolso::porAtender()), la ruta de la app y la página del panel parten de aquí.
     *
     * @return Builder<Reembolso>
     */
    public function reembolsosDelPanel(Usuario $usuario): Builder
    {
        $consulta = Reembolso::query();

        return $this->puedeAtenderLosReembolsos($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Si la cuenta edita el contenido de la portada que vive en el panel, los testimonios y los logos de prensa con su
     * interruptor de activo: solo la administración (landing-E19; NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2,
     * secciones 8 y 10; ADR-0011). Ese contenido no es de una plaza: la portada es una para todo el sitio, así que no
     * hay tenencia ni plaza que mirar.
     */
    public function puedeEditarLaPortada(Usuario $usuario): bool
    {
        return $this->puedeEntrarAlPanel($usuario);
    }

    /**
     * Los testimonios que la cuenta ve y edita en el panel: todos, si puede editar la portada (landing-E15 y E19);
     * ninguno si no. El recurso de testimonios del panel parte de aquí.
     *
     * @return Builder<Testimonio>
     */
    public function testimoniosDelPanel(Usuario $usuario): Builder
    {
        $consulta = Testimonio::query();

        return $this->puedeEditarLaPortada($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Los logos de prensa que la cuenta ve y edita en el panel: todos, si puede editar la portada (landing-E17 y E19);
     * ninguno si no. El recurso de logos de prensa del panel parte de aquí.
     *
     * @return Builder<LogoPrensa>
     */
    public function logosPrensaDelPanel(Usuario $usuario): Builder
    {
        $consulta = LogoPrensa::query();

        return $this->puedeEditarLaPortada($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Si la cuenta ve en el panel los envíos guardados de los formularios de la portada, los marca atendidos y los borra:
     * solo la administración (landing-E34; C-269; NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Separación por tipo de
     * usuario). Traen el nombre, el correo y lo que escribió quien llenó el formulario. No son de una plaza: la portada
     * es una para todo el sitio.
     */
    public function puedeAtenderLosFormulariosDeLaPortada(Usuario $usuario): bool
    {
        return $this->puedeEntrarAlPanel($usuario);
    }

    /**
     * Los envíos de los formularios que la cuenta ve en el panel: todos, si los puede atender (landing-E31 y E34); ninguno
     * si no. El recurso de envíos del panel parte de aquí.
     *
     * @return Builder<EnvioFormulario>
     */
    public function enviosFormularioDelPanel(Usuario $usuario): Builder
    {
        $consulta = EnvioFormulario::query();

        return $this->puedeAtenderLosFormulariosDeLaPortada($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Los teléfonos que la cuenta puede borrar: solo los suyos (avisos-E05). Al cerrar la sesión, el token de otra
     * cuenta no se toca aunque la app lo mande.
     *
     * @return Builder<Dispositivo>
     */
    public function telefonosDeLaCuenta(Usuario $usuario): Builder
    {
        return Dispositivo::query()->where('id_usuarios', $usuario->getKey());
    }

    /**
     * Si la cuenta descarga los reportes del panel en CSV y en Excel: solo la administración, porque son los indicadores
     * y los reportes financieros que ve en el panel (NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5; exportacion-E01). El
     * botón de descarga y el trabajo de la cola que escribe el archivo preguntan aquí.
     */
    public function puedeDescargarReportes(Usuario $usuario): bool
    {
        return $this->puedeVerLosIndicadores($usuario);
    }

    /**
     * Si la cuenta baja el archivo de una descarga: solo la que la pidió, mientras siga pudiendo bajar reportes
     * (exportacion-E11). Para cualquier otra, el archivo responde como si no existiera (ADR-0019, decisión 3). La ruta
     * de descarga de Filament pregunta aquí a través de App\Exportacion\PoliticaDeExportacion.
     */
    public function puedeDescargarLaExportacion(Usuario $usuario, Exportacion $exportacion): bool
    {
        return (int) $exportacion->id_usuarios === (int) $usuario->getKey() && $this->puedeDescargarReportes($usuario);
    }

    /**
     * Si la cuenta escribe y manda avisos masivos desde el panel: solo la administración (administracion-E23;
     * NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #7).
     */
    public function puedeMandarAvisosMasivos(Usuario $usuario): bool
    {
        return $this->puedeEntrarAlPanel($usuario);
    }

    /**
     * Los avisos masivos que la cuenta ve en el panel: todos, si los puede mandar; ninguno si no. La lista de avisos del
     * panel parte de aquí.
     *
     * @return Builder<AvisoMasivo>
     */
    public function avisosMasivosDelPanel(Usuario $usuario): Builder
    {
        $consulta = AvisoMasivo::query();

        return $this->puedeMandarAvisosMasivos($usuario) ? $consulta : $consulta->whereRaw('false');
    }

    /**
     * Los teléfonos que reciben un aviso masivo (administracion-E23; ADR-0008). Todo envío del aviso parte de aquí,
     * también al correr en la cola.
     *
     * - Va a los teléfonos registrados de las cuentas de la app que pueden usarla: no a una bloqueada desde el panel, ni a
     *   la de un repartidor suspendido o dado de baja, ni a la de un socio lavandería con todas sus lavanderías
     *   suspendidas o de baja (la regla de motivoSinAcceso(), escrita en SQL), ni a una borrada. Una cuenta sin teléfono
     *   no tiene a dónde recibirlo.
     * - De ellas, solo a las de su segmento, papel y plaza (App\Avisos\SegmentoDelAviso; administracion-E24, lectura
     *   provisional de DD-113). Sin segmento, a todas: es global. Un segmento guardado que no se reconoce no va a ningún
     *   teléfono.
     *
     * @return Builder<Dispositivo>
     */
    public function telefonosQueRecibenElAvisoMasivo(AvisoMasivo $aviso): Builder
    {
        $consulta = Dispositivo::query();
        $segmento = SegmentoDelAviso::delAviso($aviso);

        if ($segmento === null) {
            return $consulta->whereRaw('false');
        }

        return $segmento->acotar($consulta
            ->whereHas('usuario', fn (Builder $cuenta) => $cuenta->where('usuarios.estado', '<>', Usuario::BLOQUEADO))
            ->whereNotExists(fn ($sinAcceso) => $sinAcceso->selectRaw('1')
                ->from('repartidores')
                ->whereColumn('repartidores.id_usuarios', 'dispositivos.id_usuarios')
                ->whereIn('repartidores.estado', Repartidor::ESTADOS_SIN_ACCESO))
            ->whereNot(fn ($socio) => $socio
                ->whereExists(fn ($sinAcceso) => $this->lavanderiasDelDispositivo($sinAcceso)
                    ->whereIn('lavanderias.estado', Lavanderia::ESTADOS_SIN_ACCESO))
                ->whereNotExists(fn ($conAcceso) => $this->lavanderiasDelDispositivo($conAcceso)
                    ->whereNotIn('lavanderias.estado', Lavanderia::ESTADOS_SIN_ACCESO))));
    }

    /**
     * Las lavanderías no borradas de la cuenta del teléfono, para telefonosQueRecibenElAvisoMasivo().
     */
    private function lavanderiasDelDispositivo(QueryBuilder $consulta): QueryBuilder
    {
        return $consulta->selectRaw('1')
            ->from('lavanderias')
            ->whereColumn('lavanderias.id_usuarios', 'dispositivos.id_usuarios')
            ->whereNull('lavanderias.deleted_at');
    }
}
