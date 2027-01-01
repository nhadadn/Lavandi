## Context

- Es el cambio grande del hito H8: el Módulo C completo y la gestión de repartidores del Módulo D.
- Se apoya en lo que ya existe para entonces:
  - la máquina de estados de `estados-del-pedido`;
  - el componente de autorización único de `autorizacion-por-rol` (`CLAUDE.md` §9.5);
  - la cámara de `perfil-y-soporte`.
- Lo sostienen ADRs vigentes: el panel en Filament (ADR-0003); el inicio de sesión con correo y contraseña para todos
  los roles (ADR-0005); fotos y evidencias en bucket privado (ADR-0006); la consulta cada 30 s (ADR-0007).
- El contrato lo acota: "versión operativa mínima" y "Su alcance es el expresamente descrito"
  (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`).
- **Cobro antes de recolectar (C-188).** Arthur: "no se va a recolectar si no ha sido pagado"
  (`vault/meta/actas/acta-2026-11-19-normativa-y-arranque.md`). El orden lo sostiene el contrato: resumen con precio
  estimado (#9), pago (#10) y confirmación con folio (#11) (`NSV-2026-001-v8.pdf:16-17:ANEXO A, Sección A.3`). Aquí
  significa que un pedido sin pago acreditado no se le ofrece al repartidor (E30).
- Las tablas siguen `vault/arquitectura/modelo-de-datos.md` y ADR-0016 (C-193).

## Goals / Non-Goals

**Goals:**

- Dejar implementables, sin respuestas pendientes:
  - repartidor-E01 a E03 y E05 a E12;
  - E15 a E17, E19 a E21, E23, E25, E28, E30 y E31.
- Para probar sin DD-014, los tests asignan el pedido directo en la base, con una fábrica.

**Non-Goals:**

- Todo lo que el Módulo C excluye (ver la propuesta).
- Ubicación del teléfono, en primer o en segundo plano: ninguna función del Módulo C la usa.
- Modelar documentos del repartidor. Si un día entran por Orden de Cambio, van en una entidad aparte, como deja
  previsto `vault/arquitectura/c3-api.md`.
- Lo que bloquean DD-014, DD-053, DD-054, DD-022, DD-140 y DD-052. BR-29 (DD-110) lo cerraron C-257 y C-263: ver "Las
  fotos de evidencia". DD-019 y DD-013 siguen abiertas, pero el monto por entrega y el ingreso acumulado (E26 y E29) se
  construyeron el 2026-12-19 como implementación provisional (C-318): ver "El monto de cada entrega".
- Liquidar, dispersar o descontar nada del pago al repartidor: el contrato lo excluye del Módulo C. El monto solo
  informa.

## Decisions

No hay decisión técnica nueva. Cinco lecturas que fijan los escenarios, confirmadas por el concilio del 2026-11-24, por
delegación de Arthur (C-245; `acta-2026-11-20-modelo-y-pasarela.md`, decisión 53):

1. **"Alta" es autorizar un registro pendiente.** El repartidor se registra en el Módulo C (#1), y "El alta, validación
   y autorización del repartidor corresponden a EL CLIENTE" (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`, Módulo
   C #1). Por eso el alta del Módulo D (#2) autoriza un registro que ya existe. Cómo llega cada rol a su registro sigue
   en DD-053, de Nadir. Alternativa: que la administración también cree repartidores desde el panel. No se descarta,
   pero no hace falta para cumplir los dos numerales.
2. **La plaza se fija al dar de alta.** Toda fila de operación lleva su plaza (`CLAUDE.md` §9.5 y
   `vault/arquitectura/modelo-multi-plaza.md`). La administración elige la plaza al autorizar. Alternativa: que el
   repartidor la elija al registrarse. **Choca con el modelo:** `repartidores.id_plazas` es no nula (plazas-E09), y un
   registro `pendiente` todavía no tiene plaza. Ver Open Questions.
3. **El tipo de vehículo se elige de una lista** (C-364, que cambia la lectura anterior, texto libre, de C-245):
   Motocicleta, Automóvil y Camioneta. Vive en `App\Models\Repartidor::TIPOS_DE_VEHICULO` y en
   `movil/src/piezas/CampoDelVehiculo.tsx`, y una prueba compara las dos (repartidor-E58). Agregar un tipo cambia los dos
   archivos y pide una versión nueva de la app. Se guarda el nombre, en la misma columna: sin migración.
4. **Los cinco datos del registro son obligatorios.** El contrato lista lo que el registro lleva y EL CLIENTE lo
   necesita completo para validar fuera de la plataforma.
5. **"Del día" y "de la semana"** se cuentan en la zona horaria de la plaza (`modelo-multi-plaza.md`). La semana va de
   lunes a domingo. Una entrega es "completada" cuando el repartidor marca Entregado.

**El tiempo real de la lista** usa la consulta cada 30 s del ADR-0007. El ADR la escribe para la pantalla del pedido
del usuario y para el panel; aquí se aplica igual a la lista del socio. No hay mecanismo nuevo.

**El pago acreditado** se lee de `pedidos.confirmado_en`: con C-188, el pedido pasa a Confirmado y lo llena solo
cuando la pasarela confirma el pago (`modelo-de-datos.md`, tabla `pedidos`). La lista, el detalle y la aceptación del
repartidor filtran por esa columna, sin depender del estado interno previo al pago (`por_pagar`, ADR-0021).

## Tablas y migración

Es una sola migración, hacia adelante (ADR-0016, regla 9), en la tarea 0.1. Pasa la prueba de esquema de
`modelo-de-datos` (modelo-E01 a modelo-E17). La tarea 0.2 le suma otra, también hacia adelante, que solo redefine
`repartidores_plaza_check` para la baja de un registro que nunca se autorizó (E31; ver "La baja de un registro que no
se autorizó"). Ninguna de las tres tablas lleva el trigger `impedir_cambio()`, que es
solo de `pedidos`, `pedido_eventos`, `pagos` y `reembolsos`. Todas las llaves foráneas llevan su índice y
`ON DELETE RESTRICT` (modelo-E09 y modelo-E10).

**Crea:**

1. `repartidores` (E01 a E09):
   - Columnas: `id_repartidores`, `id_publico`, `id_plazas`, `id_usuarios`, `tipo_vehiculo`, `estado`, `aprobado_en`,
     `deleted_at`.
   - Llave primaria `id_repartidores`. `id_publico` es un ULID único (modelo-E15) y es el que usa la API.
   - Llaves foráneas: `id_plazas` → `plazas.id_plazas`; `id_usuarios` → `usuarios.id_usuarios`.
   - Únicos: `(id_repartidores, id_plazas)`, para las llaves compuestas de sus hijas; `id_usuarios`, porque una cuenta
     es a lo más un repartidor (el diagrama del modelo).
   - `CHECK` de `estado`: `pendiente`, `activo`, `suspendido`, `baja`.
   - `aprobado_en` y `deleted_at` son `timestamptz`. La baja es borrado suave: las entregas se conservan (E07).
   - Nombre, teléfono, correo y foto viven en `usuarios` (`nombre`, `telefono`, `correo`, `foto_ruta`), no aquí.
   - **Sin columnas de documentos:** la verificación documental está excluida
     (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`, Módulo C). Si entra por Orden de Cambio, es una tabla nueva,
     `documentos_repartidor`, sin tocar esta.
2. `pedido_asignaciones` (E10 a E18 y E30):
   - Columnas: `id_pedido_asignaciones`, `id_pedidos`, `id_plazas`, `id_repartidores`, `estado`, `motivo`,
     `respondido_en`.
   - Llaves foráneas compuestas con la plaza: `(id_pedidos, id_plazas)` → `pedidos(id_pedidos, id_plazas)` y
     `(id_repartidores, id_plazas)` → `repartidores(id_repartidores, id_plazas)`. La base rechaza ofrecer un pedido de
     una plaza a un repartidor de otra (modelo-E06).
   - `CHECK` de `estado`: `ofrecido`, `aceptado`, `rechazado`. `respondido_en` es `timestamptz`.
   - Sin único: cada intento es una fila. El rechazo guarda `motivo` y `respondido_en` (E16); que el motivo no venga
     vacío lo valida la API (E17).
   - Quién crea la fila `ofrecido` es DD-014 (E13). Mientras, los tests la siembran con una fábrica.
3. `evidencias` (E23 y E24):
   - Columnas: `id_evidencias`, `id_pedidos`, `id_plazas`, `tipo`, `ruta`, `id_usuarios`, `tomada_en`.
   - Llaves foráneas: `(id_pedidos, id_plazas)` → `pedidos(id_pedidos, id_plazas)`; `id_usuarios` →
     `usuarios.id_usuarios`, quien la tomó.
   - `CHECK` de `tipo`: nació con `recoleccion` y `entrega`; la migración `2026_11_26_300000_quitar_del_esquema_lo_que_no_tiene_respaldo`, hacia adelante, deja solo
     `entrega`, porque la foto al recolectar no tenía respuesta; y `2026_12_07_100000_admitir_evidencia_de_recoleccion`,
     también hacia adelante, vuelve a admitir `recoleccion` cuando C-257 la pide (E34). `tomada_en` es `timestamptz`.
   - En la base solo va `ruta`; la foto vive en S3 (ADR-0006). Las dos son obligatorias (C-257 y C-263): ver "Las fotos
     de evidencia".

**Agrega dos llaves foráneas a tablas que nacen antes**, cuando `repartidores` todavía no existe. Las dos son
compuestas, `(id_repartidores, id_plazas)` → `repartidores(id_repartidores, id_plazas)`, con `ON DELETE RESTRICT` y su
índice. Esta migración no cambia las columnas ni sus datos:

- en `pedidos`, que crea `resumen-y-confirmacion`;
- en `calificaciones`, que crea `perfil-de-lavanderia` con `id_repartidores` opcional y sin llave foránea. Con la columna
  vacía, la llave no se revisa, así que las calificaciones de lavandería no cambian.

**El monto de la entrega (2026-12-19, tareas 3.9 y 3.10)** suma otra migración hacia adelante
(`2026_12_19_200000_agregar_el_monto_del_repartidor_a_pedidos.php`): `pedidos.monto_repartidor`, `numeric(12,2)`
opcional, con `pedidos_monto_repartidor_check` (no negativo). No crea tabla: la tarifa es una clave más de
`parametros_plaza` (ADR-0016, alternativa C). Ver "El monto de cada entrega".

**Fechas de creación.** Las tres tablas llevan `created_at` y `updated_at` en `timestamptz`, como todas las tablas del
negocio con llave propia. `pedido_asignaciones.created_at` es la hora en que se ofreció el pedido; `respondido_en`, la
hora de la respuesta.

**Los modelos de Eloquent** (`Repartidor`, `PedidoAsignacion` y `Evidencia`) heredan de `App\Models\Modelo` y declaran
su `$table` y su `$primaryKey` (modelo-E16). `Repartidor` usa el ULID público (modelo-E15).

**Solo usa** tablas que crean otros cambios:

| Tabla | Para qué | La crea |
|---|---|---|
| `usuarios`, `rol_usuario`, `roles` | El registro crea la cuenta con el rol `repartidor` y sus datos (E01, E02); la administración los edita (E08); la baja cierra la entrada (E07 y E31) | `registro-e-inicio-de-sesion` |
| `plazas` | La plaza del repartidor y la zona horaria de sus estadísticas (E05, E28) | `plazas-y-zonas` |
| `pedidos` | La lista y el detalle (E10 a E12); al aceptar se escriben `id_repartidores` (E15) y `monto_repartidor` (E26); cada botón cambia `id_estados_pedido` (E19); `confirmado_en` dice si el pago está acreditado (E30) | `resumen-y-confirmacion`; `confirmado_en` lo llena `pago`; `monto_repartidor`, este cambio |
| `parametros_plaza` | La tarifa por entrega de la plaza, `repartidor_tarifa_por_entrega`, con su vigencia (E26, E46, E47 y E49) | `plazas-y-zonas` |
| `pedido_eventos` | Cada botón agrega su evento con `id_usuarios` y `ocurrido_en` (E19); el de Entregado da la fecha del historial y de las estadísticas (E25, E28) | `resumen-y-confirmacion` (base) y `estados-del-pedido` |
| `estados_pedido` | Recolectado, En tránsito y Entregado. En tránsito es `en_entrega`, el estado interno de ADR-0021 (DD-123, cerrada) | `resumen-y-confirmacion` |
| `pedido_direcciones` | La dirección de recogida y la de entrega en la lista (E10) | `resumen-y-confirmacion` |
| `lavanderias` | El nombre de la lavandería en la lista (E10) | `perfil-de-lavanderia` |
| `calificaciones` | La calificación recibida, con `id_repartidores` (E27, bloqueado por DD-052). Esta migración le pone la llave foránea a esa columna | `perfil-de-lavanderia` (base) y `historial-y-calificacion` |
| `dispositivos` | El aviso de asignación (E14, bloqueado por DD-054) | `avisos` |

## Implementación en el servidor

Lo que se decidió al implementar las tareas 0.1, 0.2 y 1.1 a 1.9, por delegación de Arthur (C-236), con lo mínimo
que cumple cada escenario. Ninguna decisión agrega una librería ni un servicio externo, ni decide una fila abierta.

### La migración (tarea 0.1)

- **Archivo:** `servidor/database/migrations/2026_11_23_100000_crear_repartidores_asignaciones_y_evidencias.php`. Pasa
  la prueba de esquema (modelo-E01 a E17) y la prueba propia, `servidor/tests/Feature/Repartidor/MigracionTest.php`.
- **`repartidores`:** como en "Tablas y migración", con la plaza vacía en `pendiente` (`repartidores_plaza_check`), la
  salida (a) de Open Questions, y, desde la tarea 0.2, también en la baja de un registro que nunca se autorizó (E31).
  Además:
  - `id_usuarios` es única, porque una cuenta es a lo más un repartidor (el diagrama del modelo);
  - `estado` vale `pendiente` por omisión, que es como nace el registro de la app (E01);
  - `deleted_at` es la baja (E07), con `estado = 'baja'`.
- **`pedido_asignaciones`:** dos `CHECK` además del de `estado`, para que la base no guarde una respuesta a medias:
  `respondido_en` vacía solo si la asignación sigue `ofrecido`, y un `rechazado` lleva `motivo` no vacío (E16 y E17). La
  API valida el motivo antes (E17); el `CHECK` es la red de abajo.
- **Las llaves de `pedidos` y `calificaciones`:** la compuesta `(id_repartidores, id_plazas)`, con su índice y
  `ON DELETE RESTRICT`. Tres pruebas de cambios anteriores daban por hecho que la llave no existía y se ajustaron sin
  bajar lo que revisan: la lista de llaves de `pedidos` en `tests/Feature/Confirmacion/MigracionTest.php` suma la nueva,
  y las calificaciones de repartidor de `tests/Feature/PerfilLavanderia/MigracionTest.php` apuntan a un repartidor que
  existe en su plaza en lugar del número 7.
- **Los modelos:** `App\Models\Repartidor` (con su ULID, su borrado suave y sus relaciones `plaza`, `cuenta`,
  `asignaciones` y `pedidos`), `App\Models\PedidoAsignacion` y `App\Models\Evidencia`, que toman la plaza de su pedido
  (`HeredaLaPlazaDelPedido`). `Evidencia` esconde `ruta` del JSON. `Pedido` suma `repartidor`, `asignaciones` y
  `evidencias`, y `Rol` suma `REPARTIDOR`.
- **Las fábricas:** `RepartidorFactory` (activo en una plaza, con `pendiente()`, `suspendido()`, `deBaja()` y
  `deLaLavanderia()`) y `PedidoAsignacionFactory`, para las pruebas que necesitan una oferta ya hecha sin probar quién
  la hizo (ver "La asignación").

### La asignación (tareas 4.1 a 4.9, 2026-12-15)

Hasta aquí nadie asignaba: solo la siembra creaba la oferta, y ningún pedido real llegaba a Entregado (hallazgo A6 de la
auditoría del 2026-12-07; hallazgos D2 e I10 de la de ub-mode del 2026-12-09). C-260 responde en parte DD-014: "pueden
ser ambos"; la lavandería asigna a sus repartidores directos. Lo que sigue lo decidió Claude al construirlo (grado D),
con lo mínimo que cumple los escenarios E13, E14, E18 y E38 a E43:

1. **Una sola operación:** `App\Repartidores\AsignacionDeRepartidor::asignar($pedido, $repartidor, $quien)`. La llaman
   la API de la administración (`POST /api/administracion/monitoreo/{id}/asignacion`), la acción "Asignar repartidor"
   del monitoreo del panel, la API de la lavandería (`POST /api/lavanderia/pedidos/{id}/asignacion`) y la siembra de
   desarrollo. Bloquea el pedido y el repartidor; solo asigna un pedido pagado de Confirmado a En proceso de entrega
   (`Pedido::seAsigna()`, con la misma lista que la del repartidor, `ESTADOS_ACTIVOS_DEL_REPARTIDOR`) a un repartidor que
   opera en su plaza. Si no, 409 (`AsignacionNoPermitida`).
2. **Quién asigna a quién** vive en `Autorizacion::repartidoresQueAsigna()`: la administración, a cualquiera activo de la
   plaza; la lavandería, solo a los ligados a ella. Un repartidor fuera de esa lista responde 422 en `repartidor`, igual
   para uno ajeno, suspendido o que no existe (`RepartidorElegido`). El pedido se busca primero: uno ajeno responde 404.
   Que la administración también asigne es la lectura provisional para los repartidores sin lavandería; la toma por
   externos de C-260 no se construye (exclusión de la asignación automática, p. 18).
3. **Ligar al repartidor con su lavandería:** `repartidores.id_lavanderias`, opcional, con su llave compuesta con la plaza
   y un `CHECK` que pide la plaza (migración `2026_12_15_100000_asignar_pedidos_a_repartidores`). La liga la
   administración con la acción "Lavandería" del panel (`LavanderiaDelRepartidor`).
4. **Idempotente:** si el repartidor ya tiene la oferta abierta (ofrecida o aceptada), no se crea otra ni se avisa de
   nuevo (E39).
5. **Reasignar retira:** la oferta abierta de otro, aun aceptada, queda `retirado` con `retirado_en`, y
   `pedidos.id_repartidores` vuelve a vacío hasta que el nuevo acepte (E40). `respondido_en` sigue diciendo si el primero
   alcanzó a responder. Así se atiende el hallazgo M8 (el repartidor no suelta el pedido y nadie lo reasigna) y la
   suspensión de un repartidor con pedidos en curso.
6. **Una sola aceptada por pedido:** índice único parcial `pedido_asignaciones_una_aceptada_por_pedido`
   (`(id_pedidos) where estado = 'aceptado'`). Se queda sin único el resto: cada intento es una fila.
7. **Quién la hizo:** `pedido_asignaciones.id_usuarios`, vacía en las ofertas sembradas antes de la migración.
8. **El aviso al repartidor:** `PedidoAsignado`, que se entrega al confirmarse la transacción, y `AvisarAlRepartidor`,
   que pone en cola un envío por teléfono (`MandarAvisoDeAsignacion`); al correr, vuelve a preguntar si la oferta sigue
   ofrecida y si el repartidor opera. El repartidor registra su teléfono por `POST /api/dispositivos`, que ahora admite
   su rol. Lectura provisional de DD-054.
9. **Quién lleva el pedido** sale en el monitoreo (panel y app) y en los pedidos de la lavandería como `repartidor`
   (`RepartidorDelPedido`: id_publico, nombre, asignación y motivo del rechazo) y `asignable`. administracion-app-E28 ya
   no niega el nombre y el identificador de quien lleva un pedido activo: el monitoreo los necesita para reasignar; sigue
   sin la posición (DD-077), el teléfono y el correo.

### Lo mínimo para atender el pedido (tarea 4.10, 2026-12-15)

Tras la prueba en el teléfono de Arthur, el coordinador pidió que la lavandería que acepta vea a dónde ir: desde que
acepta y mientras lo atiende (Aceptado a En proceso de entrega), su pedido trae `cliente` (nombre y teléfono),
`recogida` y `entrega` completas con su punto, y `entrega_en_la_recogida`; antes, en null (pedidos-lavanderia-E04).
El repartidor que aceptó, mientras el pedido sigue en curso, trae `cliente` (E43); la dirección completa ya la traía. La
regla vive en `App\Pedidos\DatosParaAtenderElPedido`. La app los muestra con "Llamar" (`tel:`) y "Abrir en el mapa"
(el de Apple en iPhone y el de Google en Android). Lectura provisional de DD-022.

### El registro y el acceso (tarea 1.1)

- **Una ruta pública propia,** `POST /api/repartidor/registro`, aparte de `POST /api/registro` del usuario, que ignora
  cualquier rol (registro-E01). Es la recomendación de DD-053 ("lavandería y repartidor, desde su propia entrada y con
  aprobación en el Módulo D; una cuenta, un rol en la v1"); **la entrada en la app y los roles de la cuenta siguen
  esperando DD-053** (E04). Se sumó a la lista de rutas públicas de `tests/Feature/Registro/AutorizacionTest.php`.
- **El registro abre la sesión,** como el del usuario: la app necesita el token para mostrar la espera y consultar,
  con `GET /api/repartidor/perfil`, si ya tiene alta. El repartidor pendiente o suspendido también inicia sesión con su
  correo y su contraseña; lo que no puede es ver ni mover pedidos (E03 y E06). El de baja no inicia sesión (E07).
- **El código:** `App\Repartidores\RegistroDeRepartidor` crea la cuenta con el rol de repartidor, su nombre, su
  teléfono, su contraseña con hash y su foto, y la fila `pendiente`, en una transacción; si algo falla, borra la foto.
  Las reglas viven en `App\Http\Requests\RegistroDeRepartidorRequest`, y la edición del panel (E08) usa las mismas. El
  correo sin cuenta es la regla `App\Validacion\CorreoSinCuenta`, que ahora comparte con el registro del usuario.
- **El teléfono** se guarda como lo escribió la persona, con la regla técnica mínima de 10 a 15 dígitos, con espacios,
  guiones, paréntesis y un `+` al frente. El contrato no fija su formato.
- **La foto** va al almacenamiento privado de fotos, en la carpeta de la cuenta (`usuarios/<id_publico>/`), como la foto
  de perfil de cualquier cuenta (`App\Identidad\FotoDePerfil`, ADR-0006), con las reglas de `App\Fotos\ReglasDeLaFoto`.
- **Quién opera** lo decide `Autorizacion::repartidorQueOpera()`: solo un repartidor activo, con su plaza y no dado de
  baja. Las rutas de pedidos, historial y estadísticas llevan el middleware `repartidor-opera`
  (`App\Http\Middleware\RepartidorQueOpera`), que pregunta ahí y responde 403 con el estado del repartidor
  (`App\Repartidores\RepartidorSinAcceso`). El rol `repartidor` se sumó a `Autorizacion::usaLaApp()` y al grupo de la
  cuenta, la sesión y el catálogo de `routes/api.php`.

### El panel (tarea 1.2)

El recurso de repartidores de Filament vive en `servidor/app/Filament/Resources/Repartidores/`, como el de lavanderías.

- **Quién entra:** solo la administración (`Autorizacion::puedeEntrarAlPanel()`), y el recurso toma sus repartidores de
  `Autorizacion::repartidoresDelPanel()`: todos, de todas las plazas y en cualquier estado, también los pendientes sin
  plaza y los de baja; ninguno para otra cuenta (E09). No usa Policies de Filament (ADR-0019).
- **La lista** muestra nombre, correo, teléfono, tipo de vehículo, estado (Pendiente, Activo, Suspendido, Dado de baja) y
  plaza. No hay alta desde cero ni borrado.
- **Las acciones** van en la lista y en la página de cada uno, y su regla vive en `App\Repartidores\EstadoDelRepartidor`,
  con la fila bloqueada:
  - **Dar de alta** (E05): de `pendiente` a `activo`, con la plaza que elige la administración entre las plazas activas
    y la hora en `aprobado_en`.
  - **Suspender** y **levantar la suspensión** (E06): de `activo` a `suspendido` y de regreso, en su misma plaza.
  - **Dar de baja** (E07): de `activo` o `suspendido` a `baja`, con `deleted_at`, y revoca todos sus tokens. La cuenta
    no se borra. `Autorizacion::puedeIniciarSesion()` ya no le abre sesión por ninguna vía: `POST /api/sesion` responde
    el 422 de la cuenta bloqueada ("Esta cuenta está bloqueada."). Sus entregas se quedan, con el pedido ligado a él
    (`Pedido::repartidor()` lo encuentra aunque esté de baja). Ninguna acción deshace la baja.
  - **Dar de baja a un pendiente** (E31): el registro que nunca se dio de alta, con `aprobado_en` vacía, también se da
    de baja, con la misma operación: queda en `baja`, sin plaza, con `deleted_at`, y con sus tokens revocados. Ver "La
    baja de un registro que no se autorizó".
- **La edición** (E08) son los cinco datos del registro, con sus mismas reglas (`RegistroDeRepartidorRequest::
  reglasDeLosDatos()`), en `App\Repartidores\EdicionDeRepartidor`. El correo no choca con el de su propia cuenta
  (`CorreoSinCuenta` con `salvo`). La foto solo cambia si se sube una nueva, y reemplaza a la anterior con
  `App\Identidad\FotoDePerfil`. La contraseña no se edita. El repartidor ve el cambio en `GET /api/repartidor/perfil`.
- **Lo que pasa con sus pedidos en curso** al suspenderlo o darlo de baja no lo fija la spec: no se tocan.

### La baja de un registro que no se autorizó (tareas 0.2 y 1.9)

La decidió el concilio del 2026-11-24, por delegación de Arthur (C-245; `acta-2026-11-20-modelo-y-pasarela.md`,
decisión 54): el Módulo D #2 da la baja sin excepción (`NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`), y la
autorización es de EL CLIENTE, fuera de la plataforma (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`, Módulo C #1), que
puede no darla. Se hizo en el orden que piden ADR-0016 (regla 9, solo hacia adelante) y `CLAUDE.md` §9.2 (sin
escenario no hay código): la fila del modelo de datos, la migración, el escenario y su prueba, y después el código.

- **La migración:** `servidor/database/migrations/2026_11_27_100000_admitir_baja_de_repartidor_sin_alta.php`, hacia
  adelante y sin `down()`, quita `repartidores_plaza_check` y lo vuelve a crear como
  `estado = 'pendiente' or id_plazas is not null or (estado = 'baja' and aprobado_en is null)`. Activo, suspendido y la
  baja de uno que sí se dio de alta siguen exigiendo la plaza. Las filas que ya existen cumplen el anterior, que es más
  estricto.
- **La regla:** `EstadoDelRepartidor::puedeDarseDeBaja()` admite activo, suspendido, y pendiente con `aprobado_en`
  vacía. `darDeBaja()` no cambia: `baja`, `deleted_at` y los tokens revocados. El botón "Dar de baja" del panel aparece
  también en el pendiente.
- **Después de la baja** no inicia sesión, como en E07, y ninguna acción la deshace: el alta ya no aparece. Qué más
  puede hacer una cuenta dada de baja es DD-104, de EL CLIENTE; mientras tanto, la lectura provisional de «La
  suspensión y la baja del repartidor».

### Los pedidos asignados (tarea 1.3)

- **De quién son** lo decide `Autorizacion::pedidosDelRepartidor()`, en una sola consulta: los pedidos con el pago
  acreditado (`confirmado_en`, E30), de la plaza del repartidor, con una oferta suya `ofrecido` o `aceptado`, y que no
  tomó otro repartidor (`pedidos.id_repartidores` vacía o la suya). Uno de otro repartidor, de otra plaza, que él
  rechazó o sin pago responde el mismo 404 que uno que no existe (E12; ADR-0019, decisión 3). Toda acción del
  repartidor sobre un pedido parte de ahí.
- **La lista** son los que están en curso, de `confirmado` a `en_entrega` (`Pedido::activosDelRepartidor()`): también
  el que la lavandería todavía no responde, porque la oferta puede llegar antes. Nunca uno entregado, que va al
  historial (E25), ni uno que la lavandería rechazó. De la recolección más próxima a la más lejana.
- **El pedido** lleva su folio, su estado, su oferta, la ventana, la recogida y la entrega (la copia del pedido, como la
  ve el usuario) y la lavandería con su dirección (`App\Http\Resources\PedidoDelRepartidorResource`). No lleva datos de
  la cuenta que hizo el pedido: E10 no los pide, y cuáles ve el repartidor no lo fija la spec. Tampoco el monto de la
  entrega, que va en su historial (E26).
- **El tiempo real** es la consulta cada 30 s de la app (ADR-0007): el servidor responde la lista de ese momento, y un
  pedido recién ofrecido aparece en la siguiente consulta (E11).

### Aceptar o rechazar (tarea 1.4)

- **La respuesta vive en `pedido_asignaciones`**, en `App\Repartidores\RespuestaDelRepartidor`, con el pedido y la oferta
  bloqueados: aceptar deja la oferta `aceptado` con su hora y escribe `pedidos.id_repartidores` (E15); rechazar la deja
  `rechazado` con su motivo y su hora (E16). **Ninguna cambia el estado del pedido ni agrega un evento a su historial:**
  la oferta no es un estado del pedido (ADR-0021).
- **El pedido aceptado es de quien lo aceptó:** a otro repartidor con una oferta del mismo pedido deja de aparecerle, y
  aceptarlo le responde 404. Si dos aceptan a la vez, el bloqueo deja pasar al primero; el segundo recibe 409 "El pedido
  ya lo tomó otro repartidor.". Esto no decide DD-014: la regla de a quién se ofrece sigue abierta; solo impide que un
  pedido tenga dos repartidores a la vez en `pedidos.id_repartidores`.
- **Se acepta aunque la lavandería todavía no responda el pedido**, porque la oferta puede llegar antes; sus botones
  esperan a que la lavandería lo acepte (ver la adenda a ADR-0021, abajo).
- **Una oferta respondida no se vuelve a responder:** aceptar dos veces, o rechazar después de aceptar, responde 409 "La
  oferta ya fue respondida.". Deshacer una aceptación no lo pide la spec.
- **El motivo** usa la regla del rechazo de la lavandería (`App\Http\Requests\RechazarPedidoRequest`): obligatorio, texto,
  sin los espacios de las orillas y de hasta `pedidos.motivo_de_rechazo_maximo` caracteres (500), y se valida antes de
  buscar el pedido (E17).
- **Después del rechazo** el pedido sale de su lista y pedirlo le responde 404 ("deja de estar asignado a él"). Qué pasa
  con el pedido rechazado (se reasigna, se avisa o se detiene) espera DD-014 (E18): no se toca.

### Los botones del repartidor (tarea 1.5)

- **La misma operación que la lavandería:** `App\Pedidos\CambioDeEstado::marcarComoRepartidor()`, con su propia tabla
  (la adenda de abajo, asentada en ADR-0021). Cada botón cambia `pedidos.id_estados_pedido` y agrega su evento a
  `pedido_eventos`, con la cuenta del repartidor y su hora, en una transacción con el pedido bloqueado, y publica
  `EstadoDelPedidoCambiado` (E19).
- **Solo en el pedido que aceptó:** el pedido tiene que ser suyo (`pedidos.id_repartidores`) y su oferta, `aceptado`.
  Con la oferta todavía `ofrecido`, responde 409 "Primero acepta el pedido." (E20). Uno de otro repartidor ni siquiera
  se encuentra: 404 (E21).
- **Entre Recolectado y En tránsito van los botones de la lavandería,** En proceso y Listo (Módulo B #3): en esos dos el
  repartidor no tiene botón (`siguiente` en `null`). E19 lo prueba así, con la lavandería en medio.
- **Lo que no se decide aquí:** cómo ve el usuario Recolectado, En tránsito y Entregado del repartidor, y si el pedido
  lleva un viaje de repartidor o dos (E22, DD-022 y DD-140). Hoy el usuario los ve como ya lo fija ADR-0021: Recolectado,
  Listo (por `en_entrega`) y Entregado.
- **`EstadosDePrueba::entregarComoElRepartidor()`** dejó de escribir el estado a mano: ahora usa
  `marcarComoRepartidor()`, con un repartidor de la plaza del pedido que recibe la oferta (con su fábrica) y la acepta
  con `RespuestaDelRepartidor`. El evento de Entregado queda con la cuenta de ese repartidor en lugar de vacío. La suite
  completa sigue en verde con el cambio.

### La evidencia de entrega (tarea 1.6)

- **Va con el botón Entregado,** en la misma petición `POST …/estado`, en multipart: `estado=entregado` y `foto`. Un solo
  paso para la app, y el cambio a Entregado y la evidencia quedan juntos: `App\Repartidores\EvidenciaDeEntrega` guarda la
  foto, marca Entregado y crea la fila de `evidencias` en una transacción; si Entregado no es el paso siguiente (409) o
  algo falla, borra el archivo y no queda la fila.
- **Dónde queda:** en el almacenamiento privado de fotos del entorno (`config/fotos.php`, ADR-0006), en la carpeta del
  pedido, `evidencias/<id_publico>/`; en la base, solo la ruta, con `tipo = 'entrega'`, quién la tomó (`id_usuarios`, la
  cuenta del repartidor) y cuándo (`tomada_en`). Las reglas de la foto son las de toda foto (`App\Fotos\ReglasDeLaFoto`).
- **Sin URL pública:** ninguna respuesta trae la ruta ni una URL; el pedido del repartidor solo dice que tiene evidencia
  (`evidencias`, con su tipo y su hora). El disco de fotos no sirve un archivo sin URL firmada. Quién puede ver la foto, y
  desde dónde, no lo fija la spec.
- **Obligatoria desde C-263 y solo al entregar:** así nació, opcional, mientras BR-29 seguía abierta; C-263 la hizo
  obligatoria (E24). Con Recolectado o En tránsito, la foto se rechaza con 422. Cómo quedó, con la recolección: "Las
  fotos de evidencia", abajo. `App\Repartidores\EvidenciaDeEntrega` ya no existe: la reemplazó
  `App\Pedidos\FotosDeEvidencia`.

### Las fotos de evidencia (tareas 1.10, 1.11, 2.9, 2.10 y 2.11)

Arthur pidió el 2026-12-07 fotos al recolectar, solo con la cámara, guardadas antes de que el pedido pase a Recolectado
(C-257), y luego que la lavandería también las tome al marcar Recolectado y que la foto al entregar sea obligatoria
(C-263, que con C-257 cierra DD-110; hallazgos A1 y A3 de la auditoría de la app,
`vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md`, en la rama `reporte-cliente/lavandi`). El contrato guarda
"las evidencias de entrega" (`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3`) y no dice nada de la recolección: la regla
es grado C. Lo que se decidió al construirlo, por delegación de Arthur:

- **El cambio de estado las exige.** `App\Pedidos\CambioDeEstado` recibe las rutas de las fotos ya guardadas y crea sus
  filas de `evidencias` en la misma transacción que el cambio y su evento, con la misma hora. Recolectado (de la
  lavandería o del repartidor) y Entregado (del repartidor) sin fotos se rechazan con 422, venga de donde venga: la
  petición, el sembrado o una prueba. Así guardar la evidencia y cambiar el estado es una sola operación.
- **Quién guarda los archivos:** `App\Pedidos\FotosDeEvidencia` los sube al almacenamiento privado, en
  `evidencias/<id_publico>/`, y llama al cambio con sus rutas; si el cambio no pasa (409, 422 o cualquier falla), borra
  los archivos. La usan el botón del repartidor y el de la lavandería.
- **La petición:** el mismo `POST …/estado`, en multipart. Recolectado y Entregado llevan `fotos[0]`, `fotos[1]`…, de
  una al máximo de su paso (C-305: Entregado antes llevaba `foto`, una sola). Las reglas de las fotos de Recolectado
  viven en `FotosDeEvidencia::reglasAlRecolectar()` y las comparten las dos peticiones; las del repartidor, que también
  cubren Entregado, en `FotosDeEvidencia::reglasDelRepartidor()`. Todo se valida antes de buscar el pedido, como el
  estado.
- **El máximo, 5:** `FOTOS_MAXIMO_POR_RECOLECCION` (`config/fotos.php`, `maximo_por_recoleccion`). Es el mismo tope que
  el perfil de una lavandería; alcanza para las bolsas y un acercamiento, y con la compresión de la app
  (`COMPRESION_DE_FOTOS`, 1600 px y calidad 0.7, ADR-0006) cada foto sale de unos cientos de KB. El servidor lo da a la
  app en el paso siguiente, `siguiente.fotos: { minimo: 1, maximo: 5 }`, en Recolectado: cambiarlo no toca el
  código ni pide una versión nueva de la app. El mínimo es 1. El `post_max_size` de PHP en el entorno debe dejar pasar
  cinco fotos: con la compresión de la app son unos pocos MB.
- **La app:** "Marcar como recolectado" abre `/repartidor/pedidos/recoleccion/[id]` (y `/lavanderia/pedidos/recoleccion/[id]`
  en la lavandería), con la tarjeta del pedido y `src/piezas/RecoleccionConFotos.tsx`: la pieza `CampoDeFotos`, solo con
  la cámara, con miniaturas, "Quitar" y "Tomar otra foto" hasta el máximo; y "Terminar", apagado sin el mínimo y con el
  texto de lo que falta. El envío y sus errores los lleva `src/estados/useRecoleccionConFotos.ts`. Si algo falla, las
  fotos se quedan en la pantalla para intentarlo otra vez; al salir de la pantalla se pierden, y el pedido no cambió.
- **La entrega, de una a tres (C-305):** `FOTOS_MAXIMO_POR_ENTREGA` (`config/fotos.php`, `maximo_por_entrega`), 3 por
  omisión, que el servidor da en `siguiente.fotos: { minimo: 1, maximo: 3 }` cuando el paso siguiente es Entregado. La
  pantalla de la entrega usa la misma pieza que la recolección, `RecoleccionConFotos`, con sus propios textos: "Tomar
  otra foto" agrega, no reemplaza (repartidor-E45). "Marcar entregado" se apaga sin foto y dice "Toma una foto para
  entregar". Solo de la cámara.
- **Lo que no ve nadie todavía:** ninguna respuesta trae la ruta ni una URL de las fotos, y la administración no tiene
  dónde verlas: el panel y la app de la administración no muestran evidencias. Quién las ve, y desde dónde, no lo fija
  la spec.

### Los botones dicen la acción y piden confirmación (tarea 2.11)

Hallazgo M2 de la auditoría de la app: "Aceptar" y "En tránsito" cambiaban el pedido al primer toque. Arthur pidió
arreglarlo (C-263, "3. si fixea"). Los botones de paso dicen la acción, con el nombre que da el servidor ("Marcar como en
tránsito"), y Aceptar y En tránsito pasan por el diálogo del sistema (`src/piezas/confirmar.ts`, el que ya usaba la
administración) con el folio: "¿Aceptar el pedido 7KQ2M9XA?" y "¿Marcar el pedido 7KQ2M9XA como en tránsito?", con
"Este cambio no se puede deshacer.". "Marcar como recolectado" y "Marcar como entregado" no preguntan: abren la pantalla
de sus fotos, que ya es su confirmación. La lavandería tiene lo mismo (estados-E27 y pedidos-lavanderia-E19).

### El historial (tarea 1.7)

- **Qué es una entrega suya** lo decide `Autorizacion::entregasDelRepartidor()`: un pedido suyo
  (`pedidosDelRepartidor()`, con `pedidos.id_repartidores` en él) en Entregado, cuyo paso a Entregado marcó él (el
  evento de Entregado con su cuenta). Es la lectura 5: "una entrega es completada cuando el repartidor marca Entregado".
  Si DD-022 deja que la lavandería marque Entregado con su gente, esa entrega no cuenta para el repartidor.
- **Cada entrega** lleva su folio y la fecha en que la entregó, en la zona horaria de la plaza, con la misma forma que el
  historial de la lavandería (`App\Http\Resources\PedidoEntregadoResource`). De la más reciente a la más antigua.
- **El monto de la entrega** (E26) va en `monto_de_la_entrega`, y la raíz dice si es repartidor de una lavandería
  (`de_una_lavanderia`, E48): ver "El monto de cada entrega". La calificación recibida (E27) entró con C-200.

### Las estadísticas (tarea 1.8)

- **Cuentan las mismas entregas del historial** (`Autorizacion::entregasDelRepartidor()`), por el instante en que él
  marcó Entregado, en `App\Repartidores\EstadisticasDelRepartidor`, con la misma consulta que las de la lavandería
  (`App\Pedidos\EstadisticasDeLaLavanderia`).
- **"Del día" y "de la semana"** se leen en la zona horaria de la plaza (lectura 5): una entrega a las 19:30 del jueves en
  la plaza es del jueves, aunque en UTC ya sea el viernes. La semana va de lunes a domingo e incluye hoy.
- **El ingreso total acumulado** (E29), las entregas sin monto (E46) y `de_una_lavanderia` (E48) salen de la misma
  consulta: ver "El monto de cada entrega".

### El monto de cada entrega (tareas 3.9 y 3.10, 2026-12-19)

**Es provisional.** Es la recomendación de Claude que Arthur pidió dejar hecha (C-318;
`vault/meta/actas/acta-2026-12-19-asuetos-borrado-y-tableta.md`, decisión 5): el mecanismo B de
`vault/negocio/propuesta-pago-al-repartidor.md`, una tarifa fija por entrega en cada plaza. DD-019 sigue abierta: la
tarifa de producción la da EL CLIENTE, y si la plataforma le retiene algo al repartidor es DD-013. La comisión del
repartidor en el panel (administracion-E14) no cambia. La app informa: no calcula liquidaciones ni dispersa pagos, que el
contrato excluye del Módulo C (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`). Si EL CLIENTE elige otro mecanismo, cambia
de dónde sale la cifra, no cómo se guarda ni cómo se muestra.

- **La tarifa** es una fila de `parametros_plaza` con la clave `repartidor_tarifa_por_entrega` y el valor
  `{"pesos": "35.00"}`, con su vigencia (ADR-0016, alternativa C). `App\Repartidores\TarifaPorEntrega` la valida al
  guardarse, desde `ParametroPlaza::booted()`, como las claves de la agenda: un texto de pesos con dos decimales, sin
  otra llave; si no vale, no se guarda (E49). Al leerse se valida otra vez, y una fila que no vale cuenta como sin tarifa.
  Si dos filas vigentes se traslapan, rige la de `vigente_desde` más reciente. El sembrado de prueba
  (`PlazasDePruebaSeeder`) pone $35.00 en cada plaza de prueba: es un valor de prueba, no la tarifa de producción.
- **Se fija al aceptar** (`RespuestaDelRepartidor::aceptar()`), en `pedidos.monto_repartidor`, con la tarifa que rige en
  la plaza en ese momento; sin tarifa vigente, queda en `null` y no se inventa una cifra (E46). No se fija al asignar,
  porque una oferta todavía se puede rechazar o retirar: el pedido es suyo solo cuando la acepta, que es cuando se
  escribe `pedidos.id_repartidores` (E15). Tampoco al entregar: la cifra tiene que ser la del momento en que se
  comprometió con el pedido, no una que cambió mientras lo llevaba.
- **Es una copia** de la tarifa, como el porcentaje de comisión que se congela al pagarse: si la plaza cambia su tarifa
  después, los montos ya fijados no cambian, y el siguiente pedido que se acepte lleva la nueva (E47).
- **Reasignar lo vacía.** Al retirar las ofertas abiertas (`AsignacionDeRepartidor`), `monto_repartidor` se vacía junto
  con `id_repartidores`; el nuevo repartidor lo fija al aceptar, con la tarifa de ese momento (E47). Rechazar no fija
  nada.
- **En el historial** cada entrega lleva `monto_de_la_entrega`: el monto en texto, como "35.00", o `null`
  (`App\Http\Resources\PedidoEntregadoDelRepartidorResource`). No se llama `monto` porque el historial de la lavandería
  usa `monto` con otra forma (lo cobrado, la comisión y lo que le queda) y la app lee los dos con la misma función.
- **En las estadísticas,** `ingreso_acumulado` es la suma de `monto_repartidor` de todas sus entregas completadas
  (`Autorizacion::entregasDelRepartidor()`) desde su alta, sin reiniciarse; "0.00" si no suma nada. `entregas_sin_monto`
  cuenta las que quedaron en `null`, para que la app diga cuántas no incluye (E29 y E46).
- **`de_una_lavanderia`** va en la raíz del historial y de las estadísticas: es `repartidores.id_lavanderias` no vacía.
  Con él, la app dice además "Tu pago lo acuerdas con tu lavandería." (E48).
- **No lo muestra** en la lista de pedidos ni en la oferta: E26 lo pide en el historial, y lo mínimo no lo agranda.

### Adenda a ADR-0021: las transiciones del repartidor

Propuesta por Claude por delegación de Arthur (C-236), con la tarea 1.5. **Quedó asentada en ADR-0021 el 2026-11-24**
("Adenda del 2026-11-24: las transiciones del repartidor"), por el concilio del 2026-11-24, por delegación de Arthur
(C-236, C-245; `acta-2026-11-20-modelo-y-pasarela.md`, decisión 52). Completa lo que la adenda del 2026-11-22 dejó
abierto ("Desde dónde marca el repartidor su Recolectado lo fija `repartidor`"). Lo que esperan DD-022 (entregar sin
repartidor), DD-140 (uno o dos viajes), DD-014 (asignación) y DD-016 (cancelación) **no** se decide aquí.

1. **Las transiciones del repartidor,** en la tabla `DEL_REPARTIDOR` de `App\Pedidos\CambioDeEstado` (ADR-0021,
   decisión 4):

   | Desde | Botón del repartidor | Llega a |
   |---|---|---|
   | `aceptado` | Recolectado | `recolectado` |
   | `listo` | En tránsito | `en_entrega` |
   | `en_entrega` | Entregado | `entregado` |

2. **Recolectado sale de `aceptado`, no de `confirmado`** (la decisión 2 original decía `confirmado` para los dos
   socios). Si el repartidor pudiera recolectar un pedido `confirmado`, la lavandería ya no podría aceptarlo ni
   rechazarlo (Módulo B #2): su tabla no tiene esas acciones desde `recolectado`. Es la misma regla que su adenda le
   puso a la lavandería: sin aceptar no hay botones. El repartidor puede aceptar la oferta antes de que la lavandería
   responda, pero su botón aparece hasta que ella acepte.
3. **Solo mueve el pedido el repartidor que lo aceptó:** `pedidos.id_repartidores` es el suyo y su oferta en
   `pedido_asignaciones` está `aceptado`. La oferta no es un estado del pedido: aceptarla o rechazarla no agrega evento.
4. **Dos pasos los comparten la lavandería y el repartidor,** sin cambiar la tabla de ella: Recolectado (desde
   `aceptado`) y `en_entrega` ("En proceso de entrega" de ella, "En tránsito" de él), como ya decía la decisión 2. Lo
   marca quien llegue primero; si la lavandería ya marcó En proceso de entrega, el siguiente botón del repartidor es
   Entregado. Si DD-022 decide que la lavandería entrega con su gente, su Entregado es una fila nueva en su tabla, sin
   tocar esta.
5. **Lo que ve el usuario no cambia** (adenda del 2026-11-22, punto 4): Recolectado, Listo por `en_entrega` y Entregado.
   Si DD-140 decide dos viajes de repartidor (recoger y entregar), la oferta del segundo viaje es otra fila de
   `pedido_asignaciones` y `pedidos.id_repartidores` pasa al segundo; esa regla se escribe con E22.

### Cómo se prueba en local

1. `php artisan migrate --seed` (o `php artisan db:seed` si ya está migrada). En local, el sembrado agrega
   `Database\Seeders\RepartidorDeDesarrolloSeeder`, que solo corre con `APP_ENV=local` y necesita las plazas y las
   lavanderías de prueba.
2. `php artisan serve` y la app apuntando a ese servidor.
3. Las cuentas, todas con la contraseña de las cuentas de prueba, `contrasena-de-prueba` (`UsuarioFactory::CONTRASENA`),
   guardada con hash:

| Cuenta | Rol | Para qué |
|---|---|---|
| `repartidor@ejemplo.com` | Repartidor, activo en la plaza de prueba de Durango | Entra a la app del Módulo C con tres pedidos ofrecidos |
| `usuario.de.prueba@ejemplo.com` | Usuario | La cuenta que hizo los tres pedidos de prueba |
| `lavanderia.norte@ejemplo.com` | Socio lavandería, con la contraseña `lavanderia-de-prueba` | Mueve los pedidos de la lavandería de prueba Durango Norte |
| `admin@ejemplo.com` | Administración | Da de alta, suspende, da de baja y edita repartidores en `/admin/repartidores` |

Los tres pedidos son de la lavandería de prueba Durango Norte, en la primera ventana que ofrece la agenda: uno que la
lavandería todavía no responde, uno que ya aceptó y uno listo para el reparto. Nacen por el camino real (el resumen
aceptado, el pago con la pasarela simulada, cuyo cobro confirma el pedido, y los botones de la lavandería) sin mandar
avisos ni correos. El pago necesita `PASARELA=simulada` y `PASARELA_SIMULADA_LLAVE` en el `.env`
(`openspec/changes/pago/design.md`); sin ellas, se siembra el repartidor sin pedidos. La oferta
se crea directo en la base (DD-014). Sembrar dos veces no los duplica. Ninguna de estas cuentas se siembra en el
entorno de prueba ni en producción.

## Contrato de la API

El contrato con que se hará la app del Módulo C (tareas 2.1 a 2.7). Todo va bajo `/api`, en JSON salvo donde se dice
multipart. Los instantes van en UTC (`…Z`); la ventana, con el desfase de la plaza, como en el pedido del usuario.

**Sesión y acceso.** Salvo el registro, toda ruta lleva `Authorization: Bearer <token>` y pasa por el componente de
autorización (`auth:sanctum` y `autorizar:repartidor`). Las de pedidos, historial y estadísticas, además, solo con un
repartidor que opera (`repartidor-opera`). Las respuestas de error comunes:

| Código | Cuerpo | Cuándo |
|---|---|---|
| 401 | `{ "message": "Unauthenticated." }` | Sin sesión, o con un token revocado (al darlo de baja, E07 y E31) |
| 403 | `{ "message": "Esta cuenta no tiene acceso." }` | La cuenta no tiene el rol de repartidor (E09) |
| 403 | `{ "message": "Tu registro espera la autorización de la administración.", "estado": "pendiente" }` | Pendiente de alta (E03) |
| 403 | `{ "message": "Tu cuenta de repartidor está suspendida.", "estado": "suspendido" }` | Suspendido (E06) |
| 404 | `{ "message": "No existe el pedido." }` | El pedido no existe, no es un ULID, no se le ofreció a él, lo rechazó, es de otra plaza o no tiene el pago acreditado: todos igual y sin datos (ADR-0019, decisión 3; E12 y E30) |

La cuenta y la sesión son las de toda cuenta de la app: `POST /api/sesion` (inicia sesión con correo y contraseña;
`usuario.rol` es `repartidor`), `GET /api/cuenta` y `DELETE /api/sesion`. Un repartidor pendiente o suspendido inicia
sesión; uno dado de baja no: con su contraseña correcta, `POST /api/sesion` responde
`422 { "message": "Esta cuenta está bloqueada.", "errors": { "correo": ["Esta cuenta está bloqueada."] } }`, sin token
(E07).

### El repartidor

Como sale en el registro y en el perfil:

```json
{
  "id_publico": "01jd8x6m3v2c9q4w5e7r8t0y1z",
  "nombre": "Rubén Repartidor",
  "telefono": "618 123 4567",
  "correo": "ruben@ejemplo.com",
  "foto": { "url": "https://…", "vence_en": "2026-12-01T19:00:00Z" },
  "tipo_vehiculo": "Motocicleta",
  "estado": "pendiente",
  "puede_operar": false,
  "plaza": null
}
```

- `foto`: URL firmada que vence (ADR-0006), o `null` sin foto. La ruta del archivo nunca sale.
- `estado`: `pendiente`, `activo` o `suspendido`. `puede_operar` es `true` solo si está activo y con su plaza.
- `plaza`: `{ "nombre": "…" }`, la del alta; `null` mientras está pendiente.

### `POST /api/repartidor/registro` (E01 y E02)

Sin sesión, en multipart. Campos, todos obligatorios: `nombre` (texto, hasta 255), `telefono` (de 10 a 15 dígitos, con
espacios, guiones, paréntesis y `+`), `correo` (sin cuenta; se guarda en minúsculas), `password` (con el mínimo de
`config/acceso.php`, 8 por omisión), `foto` (imagen de los tipos y del peso de `config/fotos.php`, ya comprimida por la
app) y `tipo_vehiculo` (uno de la lista, lectura 3). Cualquier otro campo, como un estado, una plaza o un rol, se ignora.

- **201** `{ "token": "…", "usuario": { "id_publico": "…", "correo": "…", "rol": "repartidor" }, "repartidor": { … } }`,
  con `repartidor.estado` en `pendiente` y `puede_operar` en `false`: la app muestra que espera la autorización de EL
  CLIENTE.
- **422** `{ "message": "…", "errors": { "<campo>": ["…"] } }`. No se crea ninguna cuenta ni se guarda la foto. Los
  mensajes: "Escribe tu nombre.", "Escribe tu teléfono.", "El teléfono no es válido.", "Escribe tu correo.", "El correo
  no es válido.", "Ese correo ya tiene una cuenta.", "Escribe una contraseña.", "La contraseña debe tener al menos 8
  caracteres.", "Toma o elige tu foto de perfil.", "La foto debe ser una imagen: jpg, jpeg, png, webp.", "La foto es
  muy pesada. Toma otra." (B6 de la auditoría del 2026-12-07, C-263) "Elige tu tipo de vehículo." y "Elige un tipo
  de vehículo de la lista." (repartidor-E58).

### `GET /api/repartidor/perfil` (E01 y E08)

En cualquier estado. **200** `{ "repartidor": { … } }`. La app lo consulta para saber si ya tiene alta: con
`puede_operar` en `true`, abre sus pedidos. También trae lo que la administración le editó en el panel (E08).

### El pedido

Como sale en la lista, en el pedido y en las respuestas de aceptar, rechazar y los botones:

```json
{
  "id_publico": "01jd8x6m3v2c9q4w5e7r8t0y1z",
  "folio": "7KQ2M9XA",
  "confirmado_en": "2026-12-03T15:30:00Z",
  "estado": { "codigo": "listo", "nombre": "Listo" },
  "asignacion": { "estado": "ofrecido", "ofrecido_en": "2026-12-03T15:40:00Z", "respondido_en": null },
  "por_responder": true,
  "siguiente": null,
  "zona_horaria": "America/Mexico_City",
  "ventana": {
    "inicio": "2026-12-03T11:00:00-06:00",
    "fin": "2026-12-03T12:00:00-06:00",
    "fecha": "2026-12-03",
    "hora_inicio": "11:00",
    "hora_fin": "12:00"
  },
  "recogida": {
    "alias": "Casa", "calle": "Calle de prueba", "numero_exterior": "123", "numero_interior": "4",
    "colonia": "Colonia de prueba", "codigo_postal": "34000", "municipio": "Durango",
    "referencias": "Portón verde", "latitud": 24.042, "longitud": -104.655
  },
  "entrega": { "…": "la misma forma que recogida" },
  "entrega_en_la_recogida": false,
  "lavanderia": {
    "id_publico": "01jd…", "nombre": "Lavandería …", "calle": "…", "numero": "…", "colonia": "…", "codigo_postal": "…"
  },
  "evidencias": [ { "tipo": "entrega", "tomada_en": "2026-12-03T22:45:00Z" } ]
}
```

- `estado.codigo` es el estado operativo del pedido (ADR-0021): `confirmado`, `aceptado` (la lavandería lo aceptó),
  `recolectado`, `en_proceso`, `listo`, `en_entrega`, `entregado` o `rechazado`. `estado.nombre` es como lo nombra la
  app del repartidor: el del usuario, salvo `en_entrega`, que es **"En tránsito"**.
- `asignacion` es la oferta de este repartidor: `ofrecido` mientras no responde, `aceptado` cuando la aceptó.
  `por_responder` es `true` solo en `ofrecido`: la app ofrece Aceptar y Rechazar.
- `recogida` y `entrega` son la copia del pedido; sin entrega distinta, las dos son la misma dirección. Adenda del
  2026-12-07 (C-263, hallazgo M6 de la auditoría): mientras la oferta no está `aceptado`, de cada una solo vienen
  `colonia` y `municipio`, con las demás llaves en `null` (calle, números, código postal, referencias y coordenadas);
  la dirección completa viene en el pedido que aceptó. `entrega_en_la_recogida` dice si las dos completas son la misma,
  para que la app no lo deduzca de dos direcciones reducidas a su colonia.
- No lleva datos de la cuenta que hizo el pedido, llaves internas ni montos: el de la entrega va en el historial (E26).

### `GET /api/repartidor/pedidos` (E10 a E12 y E30)

La lista en tiempo real; la app la consulta cada 30 s con la pantalla visible (ADR-0007). **200**
`{ "pedidos": [ { …el pedido… } ] }`: los que se le ofrecieron y los que aceptó, de `confirmado` a `en_entrega`. Nunca uno
entregado (va al historial), rechazado por la lavandería, que él rechazó, que tomó otro repartidor, de otra plaza o sin
pago acreditado. De la recolección más próxima a la más lejana; con la misma, del más viejo al más nuevo. Sin paginación;
vacía si no hay.

### `GET /api/repartidor/pedidos/{id_publico}` (E12 y E30)

Un pedido suyo en cualquier estado, también uno que ya entregó. **200** `{ "pedido": { … } }` · **404** como arriba.

### `POST /api/repartidor/pedidos/{id_publico}/aceptar` (E15)

Sin cuerpo. **200** `{ "pedido": { … } }`, con `asignacion.estado` en `aceptado`, su `respondido_en` y `por_responder` en
`false`; el estado del pedido no cambia. **409** `{ "message": "…", "pedido": { …como está… } }`, sin cambiar nada, con
uno de: "La oferta ya fue respondida.", "El pedido ya no está en curso." o "El pedido ya lo tomó otro repartidor.".

### `POST /api/repartidor/pedidos/{id_publico}/rechazar` (E16 y E17)

`{ "motivo": "Mi moto está en el taller." }`: obligatorio, texto, sin los espacios de las orillas, de hasta 500
caracteres (`pedidos.motivo_de_rechazo_maximo`).

- **200** `{ "asignacion": { "pedido": "<id_publico>", "estado": "rechazado", "motivo": "…", "respondido_en": "…Z" } }`.
  El pedido deja de estar asignado a él: sale de su lista y pedirlo responde 404. Qué pasa con él espera DD-014 (E18).
- **422** `{ "message": "Escribe el motivo del rechazo.", "errors": { "motivo": ["Escribe el motivo del rechazo."] } }`
  sin motivo, vacío, de puros espacios o que no es texto; "El motivo no puede pasar de 500 caracteres." si pasa del
  máximo. Se valida antes de buscar el pedido. La oferta sigue `ofrecido`.
- **409** "La oferta ya fue respondida." si ya la aceptó.

### `POST /api/repartidor/pedidos/{id_publico}/estado` (E19 a E21)

`{ "estado": "recolectado" }`: obligatorio, el estado al que lleva el botón, uno de `recolectado` (Recolectado),
`en_entrega` (En tránsito) o `entregado` (Entregado). Solo se marca el paso siguiente, el que trae `siguiente`, en un
pedido que aceptó: Recolectado desde `aceptado` (la lavandería ya lo aceptó), En tránsito desde `listo` y Entregado
desde `en_entrega`.

**Con las fotos de la entrega (E23, E24 y E45):** obligatorias con `entregado`, en multipart, `estado=entregado` y
`fotos[0]`, `fotos[1]`…, de `siguiente.fotos.minimo` a `siguiente.fotos.maximo` (3 por omisión, C-305), cada una imagen
de los tipos y del peso de `config/fotos.php`. La respuesta trae `evidencias`, con su tipo y su hora, sin ruta ni URL.
Los 422, en `fotos` o en `fotos.N`: "Toma al menos una foto de la entrega." (sin fotos), "Puedes mandar hasta 3 fotos de
la entrega.", "Las fotos de evidencia se toman al marcar Recolectado o Entregado." (con otro botón), "La foto debe ser
una imagen: jpg, jpeg, png, webp." y "La foto es muy pesada. Toma otra." (B6 de la auditoría del 2026-12-07, C-263). Con
cualquier error no se guarda nada.

**Con las fotos de la recolección (E34 y E35):** obligatorias con `recolectado` y solo con él, en multipart,
`estado=recolectado` y `fotos[0]`, `fotos[1]`…, de `siguiente.fotos.minimo` a `siguiente.fotos.maximo`. Los 422, en
`fotos` o en `fotos.N`: "Toma al menos una foto de lo que recolectas.", "Puedes mandar hasta 5 fotos de lo que
recolectas.", "Las fotos de evidencia se toman al marcar Recolectado o Entregado." (con otro botón) y los de la foto. Con
cualquier error no se guarda nada y el pedido no cambia (E36).

- **200** `{ "pedido": { … } }`, en su estado nuevo y con su `siguiente`. Se guarda el evento con su hora y la cuenta
  del repartidor.
- **422** `{ "message": "Ese no es un botón del repartidor.", "errors": { "estado": ["Ese no es un botón del repartidor."] } }`
  sin estado o con uno que no es de los tres (`confirmado`, `aceptado`, `en_proceso`, `listo`…). Se valida antes de buscar
  el pedido.
- **409** `{ "message": "Ese no es el paso siguiente del pedido.", "pedido": { … } }` en un salto, un regreso, el mismo
  botón otra vez, o un pedido que la lavandería todavía no acepta; `"Primero acepta el pedido."` si su oferta sigue
  `ofrecido`. El pedido no cambia.

**`siguiente`** en el pedido: `{ "estado": "recolectado", "boton": "Recolectado" }`, `{ "estado": "en_entrega", "boton":
"En tránsito" }` o `{ "estado": "entregado", "boton": "Entregado" }`; `null` si no aceptó la oferta, si la lavandería
todavía no acepta el pedido, entre Recolectado y Listo (le toca a la lavandería) y después de Entregado.

### `GET /api/repartidor/historial` (E25)

**200**:

```json
{
  "pedidos": [
    {
      "id_publico": "01jd8x6m3v2c9q4w5e7r8t0y1z",
      "folio": "7KQ2M9XA",
      "entregado_en": "2026-12-04T01:30:00Z",
      "fecha": "2026-12-03",
      "calificacion": null,
      "monto_de_la_entrega": "35.00"
    }
  ],
  "de_una_lavanderia": false
}
```

Sus entregas completadas, las que él marcó Entregado: ni una en curso ni la de otro repartidor. `entregado_en` es el
instante en UTC; `fecha`, ese instante en la fecha de la plaza. De la más reciente a la más antigua; sin paginación; vacía
si no hay. El detalle de cada una es `GET /api/repartidor/pedidos/{id_publico}`. `calificacion` es la que le dio el
usuario a él (E27), o `null`. `monto_de_la_entrega` es la tarifa que regía cuando aceptó el pedido, o `null` si la plaza
no tenía (E26 y E46). `de_una_lavanderia` dice si es repartidor de una lavandería (E48). Provisional: C-318.

### `GET /api/repartidor/estadisticas` (E28)

**200**:

```json
{
  "entregas_del_dia": 1,
  "entregas_de_la_semana": 3,
  "calificacion_promedio": null,
  "numero_de_calificaciones": 0,
  "ingreso_acumulado": "70.00",
  "entregas_sin_monto": 1,
  "de_una_lavanderia": false
}
```

Las mismas entregas del historial, por el instante en que marcó Entregado. "Del día" es hoy y "de la semana", de lunes a
domingo, los dos en la zona horaria de su plaza. Sin entregas, los dos en 0. `ingreso_acumulado` es la suma de los montos
de todas sus entregas completadas desde su alta, sin reiniciarse, en texto con dos decimales; "0.00" si no suma nada
(E29). `entregas_sin_monto` cuenta las que no tienen monto (E46). `de_una_lavanderia`, como en el historial (E48).
Provisional: C-318.

### Lo que falta en el contrato, y espera su fila

| Qué | Escenario | Espera |
|---|---|---|
| Quién asigna el pedido y desde qué pantalla; qué pasa con el que se rechaza | E13, E18 | DD-014 |
| La entrada al registro en la app y los roles de la cuenta | E04 | DD-053 |
| El aviso al teléfono de un pedido asignado con la app cerrada | E14 | DD-054 |
| Cómo ve el usuario Recolectado, En tránsito y Entregado del repartidor; uno o dos viajes | E22 | DD-022, DD-140 |
| La tarifa de producción del monto por entrega y si la plataforma le retiene algo. E26 y E29 ya funcionan con la tarifa de cada plaza, provisional (C-318) | E26, E29 | DD-019, DD-013 |
| La calificación recibida por entrega | E27 | DD-052 |

## Implementación en la app

Lo que se decidió al implementar las tareas 2.1 a 2.8 en `movil/`, por delegación de Arthur (C-236), con lo mínimo que
cumple cada escenario y el "Contrato de la API" de arriba, sin tocar `servidor/`. Ninguna decisión agrega una librería,
un permiso ni un cambio en la configuración de EAS, ni decide una fila abierta. Cada pantalla se prueba en iPhone y en
Android, con la app real y el servidor simulado con este contrato (`movil/__tests__/apoyo/repartidor.ts`), en
`movil/__tests__/repartidor/`.

### Las rutas y el módulo

| Ruta | Pantalla | Escenarios |
|---|---|---|
| `/registro-de-repartidor` | El registro, sin sesión (`app/registro-de-repartidor.tsx`) | E01, E02 |
| `/repartidor/espera` | La espera del alta, o de que le quiten la suspensión | E01, E03 |
| `/repartidor/pedidos` | Los pedidos asignados, la primera del módulo, con sus datos arriba | E08, E10, E11, E15, E19, E20 |
| `/repartidor/pedidos/rechazo/[id]` | El rechazo con motivo | E16, E17 |
| `/repartidor/pedidos/entrega/[id]` | La entrega con sus fotos de evidencia, de una a tres | E23 y E45 |
| `/repartidor/historial` | El historial de entregas | E25 |
| `/repartidor/estadisticas` | Las estadísticas | E28 |

- **El rol `repartidor` tiene su módulo** (`src/sesion/modulos.ts`, registro-E33): su primera pantalla son sus pedidos, y
  sus pantallas solo se ven con una cuenta de repartidor (`app/_layout.tsx`).
- **Al entrar, el módulo pide `GET /api/repartidor/perfil`** (`src/repartidor/ProveedorDelRepartidor.tsx`). Con
  `puede_operar` abre sus pedidos; sin él, la única pantalla es la espera, y la app no pide sus pedidos (E03). Si el
  perfil no llega, sin escenario propio, el mensaje general de la app con "Intentar de nuevo" y "Cerrar sesión".
- **Si una ruta de pedidos, historial o estadísticas responde 403** (lo suspendieron con la app abierta, E06), la app
  vuelve a pedir el perfil y el módulo lo lleva a la espera; la consulta cada 30 s se detiene con la pantalla.

### El registro y la espera (tarea 2.1)

- **El registro va fuera del módulo, sin sesión,** junto al registro y el inicio de sesión del usuario: con la sesión
  abierta lleva al módulo de la cuenta. **No tiene enlace** desde la bienvenida ni desde el inicio de sesión: es DD-053,
  de Nadir (E04). "Regresar" lleva al inicio de sesión.
- **Los datos:** nombre, teléfono (teclado de teléfono; el formato lo revisa el servidor), correo, contraseña (ADR-0005),
  foto de perfil y tipo de vehículo (de su lista, lectura 3), con los títulos de la imagen c01-registro. La contraseña no
  está en el mock: la pide ADR-0005.
- **La foto** se toma con la cámara o se elige de la galería y se comprime con `COMPRESION_DE_FOTOS`, como la de la
  lavandería, con la pieza nueva `src/piezas/CampoDeFoto.tsx`. Viaja con el registro, en multipart.
- **El 201 abre la sesión** con `useEntrada`, como el registro del usuario, y el módulo muestra la espera. Cada 422 va
  junto a su campo (`useEntrada` recibe los campos de la pantalla) y no se repite arriba del botón.
- **La espera** dice "Tu registro espera la autorización de la administración." o "Tu cuenta de repartidor está
  suspendida.", los mismos mensajes del servidor. **"Revisar de nuevo"** vuelve a pedir el perfil: con el alta, abre sus
  pedidos. No se consulta sola: ADR-0007 pide la consulta periódica para la lista, no para esta pantalla.

### Los pedidos asignados (tareas 2.2 a 2.4)

- **La tarjeta es el componente 5 del design system** (`src/piezas/TarjetaDePedidoDeRepartidor.tsx`): folio, estado en
  insignia cuadrada con el nombre del servidor ("En tránsito" en `en_entrega`) y los colores del canvas, la recolección en
  la hora de la plaza, "Recoger en", "Entregar en" ("La misma de la recogida" si el servidor manda la misma) y la
  lavandería con su dirección. Del canvas no entran el pin (sin librería de íconos ni de SVG), la distancia (sin
  ubicación) ni el acumulado del día (E29).
- **La consulta cada 30 s** es la de la lavandería (`src/estados/useConsultaPeriodica.ts`), y la lista compartida entre la
  lista, el rechazo y la entrega pasó a `src/estados/listaCompartida.tsx`, que también usa la lavandería sin cambiar lo
  que hace.
- **Aceptar y Rechazar** solo en la oferta `ofrecido`, con la nota del rechazo. Al aceptar, la tarjeta dice "Aceptaste
  este pedido." y ofrece el botón de su paso siguiente; si la lavandería todavía no acepta el pedido, el botón espera.
  **El rechazo** es la pantalla del de la lavandería, con su misma regla del motivo.
- **Un solo botón, el de `siguiente`,** mandado con `POST …/estado`. El 409 ("La oferta ya fue respondida.", "Primero
  acepta el pedido." o "Ese no es el paso siguiente del pedido.") muestra el mensaje del servidor y vuelve a consultar.
  El código de los botones entró con la tarea 2.3, porque E15 pide habilitarlos al aceptar; la tarea 2.4 son sus pruebas,
  que se corrieron en rojo antes de ese código.

### La evidencia de entrega (tarea 2.5)

- **"Entregado" abre la entrega** en lugar de mandarse desde la tarjeta: el pedido, las fotos de evidencia (de una a
  tres desde C-305, tareas 1.13 y 2.12) y "Marcar entregado", que manda el botón y las fotos juntos, en multipart, como pide el
  contrato de arriba.
- **Solo la cámara:** la evidencia es de lo que pasó en la entrega, no una foto de la galería.
- **Sin foto no se marca** (C-263, tarea 2.10): el botón se apaga y dice "Toma la foto para entregar"; antes se mandaba
  en JSON, sin foto, mientras BR-29 seguía abierta.

### El historial y las estadísticas (tareas 2.6 y 2.7)

- **Se abren desde sus pedidos,** con "Historial de entregas" y "Mis estadísticas" bajo el título, como las entradas de la
  lavandería mientras no exista una barra inferior.
- **El historial** usa su propia tarjeta (`src/repartidor/TarjetaDeEntrega.tsx`), la del historial de la lavandería con
  el monto de la entrega en lugar de lo cobrado y la comisión: folio, "Entregado el …" en la fecha de la plaza, "Monto de
  la entrega: $35.00" (E26) y la calificación que recibió (E27), como los da el servidor. Sin monto, ninguna cifra (E46).
- **Las estadísticas** usan la tarjeta de cifras que se sacó de las de la lavandería (`src/piezas/TarjetaDeCifras.tsx`):
  "Entregas de hoy", "Entregas de esta semana", la calificación promedio y "Ingreso total acumulado" (E29), con la nota
  de que la semana va de lunes a domingo y, si hay, "No incluye N entrega(s) sin monto." (E46). Sin el desglose por día
  del mock c05 (fuera del contrato).
- **Las dos dicen que el monto es informativo:** "Es informativo. El pago se hace fuera de la app." y, al repartidor de
  una lavandería, "Tu pago lo acuerdas con tu lavandería." (E48; `src/repartidor/ElMontoInforma.tsx`).
- **La lectura es tolerante:** un servidor que todavía no manda `monto_de_la_entrega`, `ingreso_acumulado`,
  `entregas_sin_monto` o `de_una_lavanderia` se lee como sin monto, sin ingreso, 0 y no; la app se ve como antes. Un
  valor que sí llega pero no es del contrato (un monto sin dos decimales, un conteo negativo) cuenta como falla del
  servidor, como en el resto de la app.

### Sus datos en Pedidos asignados (tarea 2.8)

La decidió el concilio del 2026-11-24, por delegación de Arthur (C-245; `acta-2026-11-20-modelo-y-pasarela.md`,
decisión 55), para cumplir "Y el repartidor lo ve en su módulo" de E08 con una pantalla que ya existe.

- **Una cabecera bajo el título de Pedidos asignados,** antes de las entradas al historial y a las estadísticas: la foto
  en un círculo y, a su lado, el nombre, el teléfono, el correo y el tipo de vehículo, cada dato con su etiqueta en el
  tono suave y leído en un solo anuncio ("Teléfono: …"). Se arma con los tokens, sin pieza nueva, como las pantallas sin
  componente (ADR-0013); los textos son los del registro.
- **Los datos son los del perfil que el módulo ya lee al entrar** (`useRepartidorDeLaCuenta()`, en la fase `listo`, de
  `GET /api/repartidor/perfil`): sin ruta, pantalla, petición ni consulta periódica nuevas. Lo que la administración le
  edita llega la siguiente vez que el módulo pide el perfil: al volver a entrar, o con "Revisar de nuevo" y el 403 de
  arriba.
- **La foto** se ve desde su URL firmada; sin foto, nada en su lugar.
- **El repartidor no edita sus datos:** la cabecera no tiene botones ni campos. Editarlos es de la administración (E08).

### Lo que la app no hace todavía

- **El enlace al registro** (E04, DD-053) y **el aviso de asignación** (E14, DD-054): sin huecos ni datos de relleno.
  Los montos (E26 y E29) entraron el 2026-12-19, provisionales (C-318), y la calificación recibida (E27), con C-200.
- **Un perfil del repartidor en la app:** no hay pantalla "Mi perfil". Lo que le editó la administración (E08) se ve en la
  cabecera de Pedidos asignados (tarea 2.8, "Sus datos en Pedidos asignados"), y el repartidor no edita sus datos.
- **El texto del permiso de la cámara** (`src/alta-lavanderias/permisos-de-la-foto.json`, que `app.config.ts` lleva al
  Info.plist) ya nombra "la foto de una entrega" (`movil/src/alta-lavanderias/permisos-de-la-foto.json:2`, commit
  `65731ed`).

### Cómo se prueba en el emulador

Con el servidor sembrado como dice "Cómo se prueba en local", la app apuntando a él y la sesión de
`repartidor@ejemplo.com` (`contrasena-de-prueba`):

1. **Sus pedidos:** entra a "Pedidos asignados" con los tres pedidos ofrecidos, cada uno con Aceptar y Rechazar. La
   lista se pone al día sola cada 30 s con la pantalla a la vista. Arriba están sus datos; si `admin@ejemplo.com` los
   edita en `/admin/repartidores`, se ven al cerrar y volver a abrir la app.
2. **Aceptar:** en el que la lavandería ya aceptó aparece "Recolectado"; en el listo para el reparto, "En tránsito"; en
   el que la lavandería no responde, ningún botón hasta que `lavanderia.norte@ejemplo.com` lo acepte.
3. **Rechazar:** pide el motivo; sin él, el botón dice "Escribe el motivo". El pedido sale de la lista.
4. **Entregar:** "En tránsito" y luego "Entregado", que abre la entrega: "Tomar foto" abre la cámara del emulador y
   "Tomar otra foto" agrega hasta tres, y "Marcar entregado" las manda.
5. **Historial y estadísticas:** "Historial de entregas" y "Mis estadísticas", bajo el título.
6. **La suspensión:** con `admin@ejemplo.com`, suspender al repartidor en `/admin/repartidores`; a los 30 s la lista
   recibe 401 y la app regresa a la entrada. Al entrar, dice "Tu cuenta de repartidor está suspendida…"; al quitarle
   la suspensión, vuelve a entrar (DD-104, lectura provisional).
7. **El registro:** no tiene enlace (DD-053). Se abre con el enlace de la app, `<esquema>://registro-de-repartidor`,
   donde el esquema es el `APP_IDENTIFIER` de la configuración; por ejemplo en Android,
   `adb shell am start -a android.intent.action.VIEW -d "<esquema>://registro-de-repartidor"`, sin sesión abierta.

## La suspensión y la baja del repartidor

Decisión técnica de Claude, grado D, del 2026-12-15 (P9 c de la auditoría de esa noche). Es la **implementación
provisional de DD-104, recomendación de Claude; la DD sigue abierta**, y es la misma regla del socio lavandería
(`openspec/changes/alta-de-lavanderias/design.md`, «La suspensión y la baja de un socio», que tiene el detalle):

- Suspendido o de baja, el repartidor no entra (`Autorizacion::motivoSinAcceso()`): se le cierran sus sesiones al
  suspenderlo, como ya pasaba al darlo de baja (`App\Identidad\SesionesDeLaCuenta`), y al intentar entrar la app le
  dice por qué. Antes el suspendido seguía entrando y la app le mostraba su espera; ahora la pantalla de espera solo es
  del pendiente (E03).
- Sus pedidos en curso se quedan con él, y sus ofertas abiertas también: el monitoreo de la administración los marca
  "Para reasignar" (E44; `Pedido::paraReasignar()`). La asignación a mano (E38 a E41) solo ofrece y acepta repartidores
  que operan: `Autorizacion::repartidoresQueAsigna()` da solo los activos de la plaza del pedido, sin los de baja, y
  `AsignacionDeRepartidor` vuelve a revisar `Autorizacion::repartidorOpera()` al asignar. Reasignarlo a uno que opera
  (E40) le quita la marca, y el pedido que devuelve la asignación la lleva con la misma regla de la lista
  (`PedidoDelMonitoreoResource::delPedido()`; unión de P1 y P9 c del 2026-12-15).
- Al quitarle la suspensión vuelve a entrar con su contraseña, y sus pedidos dejan de estar para reasignar.

## Risks / Trade-offs

- [El contrato guarda "evidencias de entrega" (p. 20), pero ninguna pantalla del Módulo C las captura, y su alcance es
  "el expresamente descrito" (p. 18)] → ADR-0006 ya ubica las evidencias en el Módulo C. La foto obligatoria al
  recolectar y al entregar es de Arthur (C-257 y C-263), grado C, no del contrato: si EL CLIENTE la quiere distinta, es
  un cambio de configuración (el máximo) o de la regla en `App\Pedidos\CambioDeEstado`.
- [DD-014 sigue abierta en el sprint 19] → la lista, la aceptación y los estados se construyen con asignaciones
  sembradas, pero el recorrido real no corre, y A43-2 tampoco: su fila en la trazabilidad ya marca DD-014 como bloqueo.
- [DD-022 cierra con "la lavandería entrega con su gente"] → el repartidor solo participa en algunos pedidos. No
  cambia E10 a E21, pero sí cambia E22.

## Open Questions

- **Las cinco lecturas de Decisions: resueltas.** Las confirmó el concilio del 2026-11-24, por delegación de Arthur
  (C-236, C-245; `acta-2026-11-20-modelo-y-pasarela.md`, decisión 53). Cómo llega cada rol a su registro sigue en
  DD-053, de Nadir.
- **Dónde se asigna el repartidor** (DD-014). Si es en el panel, es una acción nueva del Módulo D, que no la lista. Si
  es la lavandería desde su módulo, es una acción nueva del Módulo B. Las dos necesitan su cita al cerrarse DD-014.
- **BR-29 es DD-110: cerrada** por C-257 y C-263 (fotos obligatorias al recolectar y al entregar, solo con la cámara).
  Quién toma la foto si la lavandería entrega con su gente sigue en DD-022.
- **DD-053, DD-054, DD-022, DD-140, DD-019, DD-013 y DD-052.**
- **La plaza de un registro pendiente: respondida con la salida (a).** La lectura 2 fija la plaza al dar de alta, así
  que un registro `pendiente` no la tiene; plazas-E09 y el modelo piden `id_plazas` no nula. Dos salidas: (a) que
  `id_plazas` quede vacía solo en `pendiente`, con un `CHECK` que la exija en los demás estados, y que `repartidores`
  entre a la lista de "plaza opcional" de la prueba de esquema de `modelo-de-datos`, como `avisos_masivos`; (b) la
  alternativa de la lectura 2: el repartidor elige su plaza al registrarse y la administración
  la confirma al darlo de alta, lo que agrega un sexto dato a E01 y E02. **Quedó (a):** ya la traían
  `vault/arquitectura/modelo-de-datos.md` (que decía entonces "`id_plazas` vacía solo si `estado` es `pendiente`") y
  la lista `plaza_opcional` de `servidor/config/modelo.php`, y no cambia los cinco datos de E01 y E02. La tarea 0.1 la
  implementa (sección "Implementación en el servidor").
- **Un registro pendiente que EL CLIENTE no autoriza: resuelta con la opción (b),** que se pueda dar de baja, por el
  concilio del 2026-11-24, por delegación de Arthur (C-245; `acta-2026-11-20-modelo-y-pasarela.md`, decisión 54). Salió
  al implementar la tarea 1.2: el contrato pide alta, baja, suspensión y edición (Módulo D #2), y la spec daba de baja
  solo a un repartidor activo (E07). Ahora el `CHECK` admite la plaza vacía en `baja` cuando `aprobado_en` está vacía,
  con repartidor-E31 (tareas 0.2 y 1.9, sección "La baja de un registro que no se autorizó"). Lo que puede hacer
  después una cuenta dada de baja sigue en DD-104.
- **En tránsito: resuelta.** `en_entrega` es el estado interno de ADR-0021, el mismo paso que "En proceso de entrega"
  de la lavandería, y DD-123 está cerrada (decisión 26 del acta del 2026-11-20).
- **Pantallas sin componente.** El componente 5 de `vault/design-system/componentes.md` cubre la tarjeta de pedido
  del repartidor. El registro, el historial y las estadísticas no tienen componente; tampoco el recurso del panel.
  **En la app** se armaron con las piezas y los tokens, como las pantallas de la lavandería sin componente (ADR-0013),
  sin estilos sueltos: el campo de foto y la tarjeta de cifras son piezas nuevas de `movil/src/piezas/`, y el historial
  usa la tarjeta del de la lavandería. Si se quieren en el design system, entran con su cita.
