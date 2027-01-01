<?php

use App\Models\Rol;

/*
|--------------------------------------------------------------------------
| Acceso: la contraseña, el límite de intentos y cuándo se cierra una sesión de la app
|--------------------------------------------------------------------------
|
| Los valores que decidió Arthur en ADR-0018 (C-223), el vencimiento del token de la administración de ADR-0022 y los
| minutos sin uso que cierran la sesión de cada papel (ADR-0018, adenda del 2026-12-29; C-368).
| Viven en configuración para ajustarse sin código nuevo si una revisión de seguridad lo pide.
|
*/

return [

    /*
     * El mínimo de caracteres de una contraseña (ADR-0018, decisión 2). Lo aplica App\Validacion\Contrasena, la regla
     * del registro y de la contraseña nueva, que además rechaza las fáciles (App\Validacion\ContrasenaFacil).
     */
    'contrasena_minima' => (int) env('ACCESO_CONTRASENA_MINIMA', 8),

    /*
     * Los intentos por minuto, por correo y por dirección (ADR-0018, decisión 3). Lo aplican el limitador
     * inicio-de-sesion de App\Providers\AppServiceProvider en POST /api/sesion (registro-E30) y el limitador
     * recuperacion de App\Providers\RecuperacionServiceProvider en POST /api/contrasena/olvido (registro-E31), y los
     * limitadores registro, registro-de-repartidor y sesion-con-google en POST /api/registro, POST
     * /api/repartidor/registro y POST /api/sesion/google (B8 de la auditoría del 2026-12-07), cada uno con su contador.
     */
    'intentos_por_minuto' => (int) env('ACCESO_INTENTOS_POR_MINUTO', 5),

    /*
     * Los límites por dirección de internet, lleve el correo que lleve cada intento (registro-E39; ADR-0018, adenda del
     * 2026-12-28): los intentos por minuto del inicio de sesión, de la recuperación y de los registros, y las cuentas
     * nuevas por hora entre todos los registros, también el de los repartidores que registra una lavandería. En IPv6
     * cuenta la red /64 de la conexión. Son holgados a propósito: muchas personas pueden salir por una misma dirección,
     * como en un Wi-Fi compartido. Si el servidor queda detrás de un proxy, ese proxy se declara de confianza
     * (trustProxies) al desplegar; si no, todas las personas cuentan como una sola dirección
     * (openspec/changes/publicacion/design.md).
     */
    'intentos_por_direccion_por_minuto' => (int) (env('ACCESO_INTENTOS_POR_DIRECCION_POR_MINUTO') ?: 30),
    'cuentas_nuevas_por_direccion_por_hora' => (int) (env('ACCESO_CUENTAS_NUEVAS_POR_DIRECCION_POR_HORA') ?: 20),

    /*
     * Los días que dura el token de la app de una cuenta de administración, contados desde que abre la sesión; los de los
     * demás roles no tienen fecha: se cierran por falta de uso (minutos_sin_uso). Lo aplica App\Identidad\TokensDeLaApp, con el expires_at que Sanctum ya revisa
     * (administracion-app-E01 y E05). La cifra es técnica, de ADR-0022 (decisión 2): no viene del contrato ni del
     * negocio. La variable vacía, como en .env.example, o en cero, también son 30: un token que nace vencido no abre
     * ninguna sesión.
     */
    'dias_del_token_de_administracion' => (int) (env('ACCESO_DIAS_DEL_TOKEN_DE_ADMINISTRACION') ?: 30),

    /*
     * Los minutos sin uso que cierran la sesión de la app de cada papel, contados desde su última petición (registro-E42;
     * C-368). Mientras se use, sigue abierta sin pedir la contraseña, como pide el contrato
     * (NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Control de acceso). Lo aplica
     * App\Autorizacion\Autorizacion::sesionSinUso(), también en las sesiones que ya estaban abiertas. Las cifras son
     * técnicas, de la adenda del 2026-12-29 de ADR-0018: más cortas para quien ve datos de otras personas. Vacía o en cero,
     * queda la de fábrica: con cero ninguna sesión duraría.
     */
    'minutos_sin_uso' => [
        Rol::USUARIO => (int) (env('ACCESO_MINUTOS_SIN_USO_DE_USUARIO') ?: 30 * 24 * 60),
        Rol::LAVANDERIA => (int) (env('ACCESO_MINUTOS_SIN_USO_DE_LAVANDERIA') ?: 24 * 60),
        Rol::REPARTIDOR => (int) (env('ACCESO_MINUTOS_SIN_USO_DE_REPARTIDOR') ?: 24 * 60),
        Rol::ADMINISTRACION => (int) (env('ACCESO_MINUTOS_SIN_USO_DE_ADMINISTRACION') ?: 24 * 60),
    ],

];
