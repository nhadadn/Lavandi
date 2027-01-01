<?php

use App\Http\Controllers\Api\AsignacionDeLaLavanderiaController;
use App\Http\Controllers\Api\AsuetosDeLaLavanderiaController;
use App\Http\Controllers\Api\AvisosDeLaPasarelaController;
use App\Http\Controllers\Api\BorradoDeCuentaController;
use App\Http\Controllers\Api\CalificacionesController;
use App\Http\Controllers\Api\CancelacionesController;
use App\Http\Controllers\Api\CatalogoDelTerritorioController;
use App\Http\Controllers\Api\CatalogoDePrendasController;
use App\Http\Controllers\Api\CuentaController;
use App\Http\Controllers\Api\DireccionesController;
use App\Http\Controllers\Api\DispositivosController;
use App\Http\Controllers\Api\HistorialDeLaLavanderiaController;
use App\Http\Controllers\Api\HistorialDelRepartidorController;
use App\Http\Controllers\Api\LavanderiaDelSocioController;
use App\Http\Controllers\Api\LavanderiasCercanasController;
use App\Http\Controllers\Api\MetodosDePagoController;
use App\Http\Controllers\Api\PagosController;
use App\Http\Controllers\Api\PedidosController;
use App\Http\Controllers\Api\PedidosDeLaLavanderiaController;
use App\Http\Controllers\Api\PedidosDelRepartidorController;
use App\Http\Controllers\Api\PerfilController;
use App\Http\Controllers\Api\PerfilDeLavanderiaController;
use App\Http\Controllers\Api\RecuperacionController;
use App\Http\Controllers\Api\RegistroController;
use App\Http\Controllers\Api\RegistroDeSocioController;
use App\Http\Controllers\Api\RepartidorController;
use App\Http\Controllers\Api\RepartidoresDeLaLavanderiaController;
use App\Http\Controllers\Api\RepeticionesController;
use App\Http\Controllers\Api\ReportesDeSoporteController;
use App\Http\Controllers\Api\SesionConGoogleController;
use App\Http\Controllers\Api\SesionController;
use App\Http\Controllers\Api\SoporteController;
use App\Http\Controllers\Api\SugerenciasDeDireccionController;
use App\Http\Controllers\Api\VentanasDeLavanderiaController;
use Illuminate\Support\Facades\Route;

/*
 * Rutas de la API para la app, con tokens de Sanctum (ADR-0003 y ADR-0005), bajo el prefijo /api.
 * Cada ruta llega con su cambio de OpenSpec; la de salud es /up (base-E01).
 */

// Públicas: las que abren una sesión (registro-e-inicio-de-sesion).
// Todas con su límite de intentos, como el inicio de sesión (B8 de la auditoría del 2026-12-07; C-263).
Route::post('registro', RegistroController::class)
    ->middleware(['throttle:registro', 'throttle:registros-por-direccion'])
    ->name('registro');
Route::post('sesion', [SesionController::class, 'iniciar'])
    ->middleware('throttle:inicio-de-sesion')
    ->name('sesion.iniciar');
Route::post('sesion/google', SesionConGoogleController::class)
    ->middleware('throttle:sesion-con-google')
    ->name('sesion.google');
// Pública: el registro del repartidor, que crea su cuenta pendiente de alta (repartidor-E01). El contrato está en el
// controlador. Con su límite de intentos, como el registro.
Route::post('repartidor/registro', [RepartidorController::class, 'registrar'])
    ->middleware(['throttle:registro-de-repartidor', 'throttle:registros-por-direccion'])
    ->name('repartidor.registro');
// Pública: la cuenta del socio lavandería, que después registra su lavandería con su sesión (alta-lavanderias-E40).
Route::post('socio/registro', RegistroDeSocioController::class)
    ->middleware(['throttle:registro-de-socio', 'throttle:registros-por-direccion'])
    ->name('socio.registro');

// Pública: la petición del enlace de recuperación, con su límite por correo y por dirección (registro-E31).
Route::post('contrasena/olvido', RecuperacionController::class)
    ->middleware('throttle:recuperacion')
    ->name('contrasena.olvido');

// Pública: el aviso (webhook) de la pasarela de pago, que no lleva sesión porque lo manda la pasarela (pago). El contrato
// está en el controlador; todo aviso pasa por App\Cobro\RecepcionDeAvisos.
Route::post('pasarela/avisos', AvisosDeLaPasarelaController::class)->name('pasarela.avisos');

// Con sesión, y por el componente único de autorización (registro-E14). Una ruta nueva sin las dos no pasa la prueba
// tests/Feature/Registro/AutorizacionTest.php.
// La cuenta y el cierre de la sesión, de toda cuenta con un rol de la app, también la de administración con su token de
// administración: con el rol, la app sabe a qué módulo entra (registro-E33; administracion-app-E01 y E04; ADR-0022,
// decisión 6). Un token de administración sin su habilidad no las abre (administracion-app-E06).
Route::middleware(['auth:sanctum', 'autorizar:usuario,lavanderia,repartidor,administracion'])->group(function () {
    Route::get('cuenta', CuentaController::class)->name('cuenta');
    Route::delete('sesion', [SesionController::class, 'cerrar'])->name('sesion.cerrar');
});

// El catálogo del territorio para la dirección asistida (direcciones, C-238): la del usuario y la de la lavandería que se
// registra (alta-lavanderias-E01). El contrato está en el controlador.
// - Los municipios, también para la administración, que cambia el de una lavandería al editarla (administracion-app-E14;
//   adenda del 2026-11-26 de ADR-0022, decisión 6). Es un catálogo sin datos personales.
// - Las colonias de un código postal, con los tres roles de siempre, sin la administración (ADR-0022, decisión 6).
Route::middleware(['auth:sanctum', 'autorizar:usuario,lavanderia,repartidor,administracion'])->group(function () {
    Route::get('catalogos/municipios', [CatalogoDelTerritorioController::class, 'municipios'])
        ->name('catalogos.municipios');
});

Route::middleware(['auth:sanctum', 'autorizar:usuario,lavanderia,repartidor'])->group(function () {
    // Sin where en el código postal a propósito: uno que no son cinco números responde 422, no 404 (direcciones-E20).
    Route::get('codigos-postales/{codigo_postal}/colonias', [CatalogoDelTerritorioController::class, 'colonias'])
        ->name('codigos-postales.colonias');
});

// Las sugerencias mientras se escribe la calle, y la elegida (C-292), con su límite por cuenta: en la dirección del pedido
// y en la del negocio que registra o edita la lavandería (C-358; alta-lavanderias-E42). El contrato está en el controlador.
Route::middleware(['auth:sanctum', 'autorizar:usuario,lavanderia', 'throttle:sugerencias-de-direccion'])->group(function () {
    Route::get('direcciones/sugerencias', [SugerenciasDeDireccionController::class, 'paraElTexto'])
        ->name('direcciones.sugerencias');
    Route::get('direcciones/sugerencias/elegida', [SugerenciasDeDireccionController::class, 'elegida'])
        ->name('direcciones.sugerencias.elegida');
});

// El token de Firebase del teléfono que recibe los avisos de la cuenta (avisos). El contrato está en el controlador; se
// borra al cerrar la sesión, con DELETE sesion. El usuario recibe los avisos de sus pedidos; el repartidor, el de un
// pedido que se le asigna (repartidor-E14; lectura provisional de DD-054). La lavandería todavía no (avisos-E19).
Route::middleware(['auth:sanctum', 'autorizar:usuario,repartidor'])->group(function () {
    Route::post('dispositivos', [DispositivosController::class, 'registrar'])->name('dispositivos.registrar');
});

Route::middleware(['auth:sanctum', 'autorizar:usuario'])->group(function () {

    // El catálogo de prendas de la libreta, para decir qué lleva el pedido (C-298 y C-299). Sin datos personales.
    Route::get('catalogos/prendas', CatalogoDePrendasController::class)->name('catalogos.prendas');

    // Las lavanderías cercanas a un punto (lavanderias-cercanas).
    Route::get('lavanderias/cercanas', LavanderiasCercanasController::class)->name('lavanderias.cercanas');

    // El perfil de una lavandería, por su ULID (perfil-de-lavanderia). Un valor que no es ULID responde 404.
    Route::get('lavanderias/{lavanderia}', PerfilDeLavanderiaController::class)
        ->whereUlid('lavanderia')
        ->name('lavanderias.perfil');

    // Las ventanas de una hora de una lavandería para una fecha (agenda-de-recoleccion).
    Route::get('lavanderias/{lavanderia}/ventanas', VentanasDeLavanderiaController::class)
        ->whereUlid('lavanderia')
        ->name('lavanderias.ventanas');

    // Las direcciones de recogida y de entrega de la cuenta (direcciones). El contrato está en el controlador.
    Route::post('direcciones', [DireccionesController::class, 'guardar'])->name('direcciones.guardar');
    Route::get('direcciones/favoritas', [DireccionesController::class, 'favoritas'])->name('direcciones.favoritas');
    // Las que la cuenta guardó o usó y no son favoritas, para elegirlas otra vez (C-297; direcciones-E30 y E31).
    Route::get('direcciones/usadas-antes', [DireccionesController::class, 'usadasAntes'])
        ->name('direcciones.usadas-antes');
    Route::post('direcciones/recogida-y-entrega', [DireccionesController::class, 'recogidaYEntrega'])
        ->name('direcciones.recogida-y-entrega');
    // Las señas sugeridas para llenar la dirección nueva (C-291). El contrato está en el controlador. Con su límite por
    // cuenta: cada consulta puede ir a un servicio de mapas.
    Route::get('direcciones/sugerencia-del-punto', [SugerenciasDeDireccionController::class, 'delPunto'])
        ->middleware('throttle:sugerencia-del-punto')
        ->name('direcciones.sugerencia-del-punto');
    // Una dirección de la cuenta, por su ULID. La de otra cuenta responde igual que una que no existe (direcciones-E14).
    Route::get('direcciones/{direccion}', [DireccionesController::class, 'mostrar'])
        ->whereUlid('direccion')
        ->name('direcciones.mostrar');

    // Los pedidos de la cuenta (resumen-y-confirmacion). El contrato está en el controlador. Ninguna ruta confirma un
    // pedido: lo confirma el cobro cuando la pasarela confirma el pago (C-188; confirmacion-E07).
    Route::post('pedidos', [PedidosController::class, 'crear'])->name('pedidos.crear');
    // El historial de la cuenta, con el filtro por fecha (historial-y-calificacion): solo sus pedidos confirmados.
    Route::get('pedidos', [PedidosController::class, 'lista'])->name('pedidos.lista');
    // Un pedido de la cuenta, por su ULID. Sin whereUlid a propósito: un valor que no es ULID, como un folio, responde
    // el mismo 404 que un pedido ajeno o que no existe (confirmacion-E12).
    Route::get('pedidos/{pedido}', [PedidosController::class, 'mostrar'])->name('pedidos.mostrar');
    // La calificación del servicio de un pedido de la cuenta, y la del repartidor que lo entregó (historial-y-calificacion;
    // C-200). El contrato está en el controlador. Sin whereUlid por lo mismo: uno ajeno, uno que no existe y un folio
    // responden el mismo 404.
    Route::post('pedidos/{pedido}/calificacion', [CalificacionesController::class, 'servicio'])->name('pedidos.calificacion');
    Route::post('pedidos/{pedido}/calificacion-del-repartidor', [CalificacionesController::class, 'repartidor'])
        ->name('pedidos.calificacion-del-repartidor');
    // Su dueño cancela el pedido pagado hasta 30 minutos antes de su ventana, con el reembolso (C-259 y C-289; estados-E28
    // a E30). El contrato está en el controlador. Sin whereUlid por lo mismo: uno ajeno y un folio responden el mismo 404.
    Route::post('pedidos/{pedido}/cancelar', CancelacionesController::class)->name('pedidos.cancelar');
    // Lo que se copia de un pedido que terminó para repetirlo (historial-y-calificacion, historial-E05; Módulo A #13). El
    // contrato está en el controlador. No crea nada: el pedido nuevo nace en POST pedidos. Sin whereUlid por lo mismo.
    Route::get('pedidos/{pedido}/repeticion', RepeticionesController::class)->name('pedidos.repeticion');

    // El perfil de la cuenta de la sesión, y ninguna otra (perfil-y-soporte). El contrato está en el controlador.
    Route::get('perfil', [PerfilController::class, 'mostrar'])->name('perfil.mostrar');
    Route::patch('perfil', [PerfilController::class, 'cambiar'])->name('perfil.cambiar');
    // La foto de perfil va en multipart, así que es POST: PHP solo lee los archivos de un POST.
    Route::post('perfil/foto', [PerfilController::class, 'subirFoto'])->name('perfil.foto');
    // Los métodos de pago del perfil: las tarjetas que la cuenta guardó en la pasarela, leídas de ella (perfil-y-soporte;
    // adenda del 2026-12-15 de ADR-0024). El contrato está en el controlador. Una tarjeta ajena responde 404.
    Route::get('perfil/tarjetas', [MetodosDePagoController::class, 'lista'])->name('perfil.tarjetas');
    Route::post('perfil/tarjetas', [MetodosDePagoController::class, 'agregar'])->name('perfil.tarjetas.agregar');
    Route::delete('perfil/tarjetas/{tarjeta}', [MetodosDePagoController::class, 'quitar'])->name('perfil.tarjetas.quitar');

    // Soporte: el número de WhatsApp de la configuración y el formulario de reporte (perfil-y-soporte). El contrato está
    // en cada controlador.
    Route::get('soporte', SoporteController::class)->name('soporte');
    Route::post('soporte/reportes', ReportesDeSoporteController::class)->name('soporte.reportes');

    // Borrar la cuenta de la sesión desde el perfil (perfil-y-soporte; ADR-0005). El contrato está en el controlador.
    Route::delete('cuenta', BorradoDeCuentaController::class)->name('cuenta.borrar');

    // El cobro del pedido (pago). El contrato está en el controlador y en openspec/changes/pago/design.md. Ninguna de
    // estas rutas da un cobro por pagado: solo el aviso auténtico de la pasarela (pago-E07).
    Route::post('pagos/checkout', [PagosController::class, 'checkout'])->name('pagos.checkout');
    // El cobro que consulta "Procesando pago". Sin whereUlid a propósito: un valor que no es ULID responde el mismo 404
    // que un cobro ajeno.
    Route::get('pagos/{pago}', [PagosController::class, 'mostrar'])->name('pagos.mostrar');
});

// El Módulo B del socio lavandería: su lavandería (alta-de-lavanderias). Con sesión y por el componente único de
// autorización con el rol de socio lavandería; la tenencia la decide Autorizacion::lavanderiasDeLaCuenta(). El contrato
// está en el controlador.
Route::middleware(['auth:sanctum', 'autorizar:lavanderia'])->prefix('socio')->group(function () {
    Route::post('lavanderias', [LavanderiaDelSocioController::class, 'registrar'])->name('socio.lavanderias.registrar');
    Route::get('lavanderias', [LavanderiaDelSocioController::class, 'lista'])->name('socio.lavanderias.lista');
    // Su lavandería, por su ULID. Una ajena responde igual que una que no existe (alta-lavanderias-E20).
    Route::get('lavanderias/{lavanderia}', [LavanderiaDelSocioController::class, 'mostrar'])
        ->whereUlid('lavanderia')
        ->name('socio.lavanderias.mostrar');
    // Con foto, la app la manda en multipart por POST con _method=PATCH.
    Route::patch('lavanderias/{lavanderia}', [LavanderiaDelSocioController::class, 'editar'])
        ->whereUlid('lavanderia')
        ->name('socio.lavanderias.editar');
    // Sus días de asueto y si abre cada uno (C-310; agenda-E14 a agenda-E17). El contrato está en el controlador. La fecha
    // no lleva restricción en la ruta: una mal escrita responde 422 y no 404, y otro rol recibe 403 antes de leerla.
    Route::get('lavanderias/{lavanderia}/asuetos', [AsuetosDeLaLavanderiaController::class, 'lista'])
        ->whereUlid('lavanderia')
        ->name('socio.lavanderias.asuetos.lista');
    Route::put('lavanderias/{lavanderia}/asuetos/{fecha}', [AsuetosDeLaLavanderiaController::class, 'decidir'])
        ->whereUlid('lavanderia')
        ->name('socio.lavanderias.asuetos.decidir');
    // Sus repartidores: verlos y registrar uno, que espera el alta de la administración (repartidor-E50 a E52; C-320).
    Route::get('lavanderias/{lavanderia}/repartidores', [RepartidoresDeLaLavanderiaController::class, 'lista'])
        ->whereUlid('lavanderia')
        ->name('socio.lavanderias.repartidores.lista');
    Route::post('lavanderias/{lavanderia}/repartidores', [RepartidoresDeLaLavanderiaController::class, 'registrar'])
        ->whereUlid('lavanderia')
        ->middleware(['throttle:repartidores-de-la-lavanderia', 'throttle:registros-por-direccion'])
        ->name('socio.lavanderias.repartidores.registrar');
});

// Con sesión de socio lavandería, el Módulo B (pedidos-de-la-lavanderia y estados-del-pedido). El contrato está en el
// controlador. Sin whereUlid a propósito: un valor que no es ULID responde el mismo 404 que un pedido ajeno.
Route::middleware(['auth:sanctum', 'autorizar:lavanderia'])->prefix('lavanderia')->group(function () {
    // La lista en tiempo real de sus pedidos activos; la app la consulta cada 30 s (ADR-0007).
    Route::get('pedidos', [PedidosDeLaLavanderiaController::class, 'lista'])->name('lavanderia.pedidos.lista');
    // Los rechazados y los cancelados, para sus filtros (pedidos-lavanderia-E22).
    Route::get('pedidos/cerrados', [PedidosDeLaLavanderiaController::class, 'cerrados'])->name('lavanderia.pedidos.cerrados');
    Route::get('pedidos/{pedido}', [PedidosDeLaLavanderiaController::class, 'mostrar'])->name('lavanderia.pedidos.mostrar');
    Route::post('pedidos/{pedido}/aceptar', [PedidosDeLaLavanderiaController::class, 'aceptar'])
        ->name('lavanderia.pedidos.aceptar');
    Route::post('pedidos/{pedido}/rechazar', [PedidosDeLaLavanderiaController::class, 'rechazar'])
        ->name('lavanderia.pedidos.rechazar');
    // Los botones Recolectado, En proceso, Listo y En proceso de entrega (estados-del-pedido).
    Route::post('pedidos/{pedido}/estado', [PedidosDeLaLavanderiaController::class, 'marcar'])
        ->name('lavanderia.pedidos.estado');
    // La asignación del pedido a uno de sus repartidores (C-260; repartidor-E38 a E41). El contrato está en el
    // controlador.
    Route::get('pedidos/{pedido}/repartidores', [AsignacionDeLaLavanderiaController::class, 'repartidores'])
        ->name('lavanderia.pedidos.repartidores');
    Route::post('pedidos/{pedido}/asignacion', [AsignacionDeLaLavanderiaController::class, 'asignar'])
        ->name('lavanderia.pedidos.asignacion');
    // Sus pedidos completados (historial-de-la-lavanderia). El contrato está en el controlador.
    Route::get('historial', [HistorialDeLaLavanderiaController::class, 'historial'])->name('lavanderia.historial');
    // Sus pedidos completados del día y de la semana, en la hora de la plaza (historial-de-la-lavanderia).
    Route::get('estadisticas', [HistorialDeLaLavanderiaController::class, 'estadisticas'])
        ->name('lavanderia.estadisticas');
});

// El Módulo C del socio repartidor (repartidor). El contrato está en openspec/changes/repartidor/design.md, "Contrato de
// la API", y en cada controlador. Con sesión y por el componente único de autorización con el rol de repartidor.
Route::middleware(['auth:sanctum', 'autorizar:repartidor'])->prefix('repartidor')->group(function () {
    // Su perfil y su estado, también mientras espera su alta o está suspendido (repartidor-E01 y E08).
    Route::get('perfil', [RepartidorController::class, 'perfil'])->name('repartidor.perfil');

    // Lo demás, solo si el repartidor opera: activo y con su plaza (repartidor-E03 y E06). Sin whereUlid a propósito:
    // un valor que no es ULID responde el mismo 404 que un pedido ajeno.
    Route::middleware('repartidor-opera')->group(function () {
        Route::get('pedidos', [PedidosDelRepartidorController::class, 'lista'])->name('repartidor.pedidos.lista');
        // Los que rechazó y los cancelados, para sus filtros (repartidor-E56).
        Route::get('pedidos/cerrados', [PedidosDelRepartidorController::class, 'cerrados'])->name('repartidor.pedidos.cerrados');
        Route::get('pedidos/{pedido}', [PedidosDelRepartidorController::class, 'mostrar'])
            ->name('repartidor.pedidos.mostrar');
        Route::post('pedidos/{pedido}/aceptar', [PedidosDelRepartidorController::class, 'aceptar'])
            ->name('repartidor.pedidos.aceptar');
        Route::post('pedidos/{pedido}/rechazar', [PedidosDelRepartidorController::class, 'rechazar'])
            ->name('repartidor.pedidos.rechazar');
        // Los botones Recolectado, En tránsito y Entregado.
        Route::post('pedidos/{pedido}/estado', [PedidosDelRepartidorController::class, 'marcar'])
            ->name('repartidor.pedidos.estado');
        // Sus entregas completadas (repartidor-E25).
        Route::get('historial', [HistorialDelRepartidorController::class, 'historial'])->name('repartidor.historial');
        // Sus entregas del día y de la semana, en la hora de su plaza (repartidor-E28).
        Route::get('estadisticas', [HistorialDelRepartidorController::class, 'estadisticas'])
            ->name('repartidor.estadisticas');
    });
});

// El Módulo D de la administración y los indicadores del A.5, en la app (NSV-2026-001-v8.pdf:3:Cláusula I;
// :19:ANEXO A, Sección A.3, Módulo D; :22:ANEXO A, Sección A.5; C-247; ADR-0022, decisión 7). Con sesión y por el
// componente único de autorización con el rol de administración, que además pide la habilidad de administración del
// token (ADR-0022, decisión 8). Cada ruta llama a la misma clase de dominio que usa el panel (decisión 9); su contrato
// está en openspec/changes/administracion-en-la-app/design.md, sección 4.
// Cada función tiene su archivo en routes/administracion/, en el orden del Módulo D y del A.5: una ruta nueva va en el
// de su función, sin tocar este grupo. Sus nombres empiezan con administracion.
Route::middleware(['auth:sanctum', 'autorizar:administracion'])
    ->prefix('administracion')
    ->name('administracion.')
    ->group(function () {
        require __DIR__.'/administracion/lavanderias.php';
        require __DIR__.'/administracion/repartidores.php';
        require __DIR__.'/administracion/usuarios.php';
        require __DIR__.'/administracion/monitoreo.php';
        require __DIR__.'/administracion/comisiones.php';
        require __DIR__.'/administracion/reportes-financieros.php';
        require __DIR__.'/administracion/reembolsos.php';
        require __DIR__.'/administracion/avisos-masivos.php';
        require __DIR__.'/administracion/reportes-de-soporte.php';
        require __DIR__.'/administracion/indicadores.php';
        require __DIR__.'/administracion/descargas.php';
    });
