## ADDED Requirements

### Requirement: Registro del repartidor
La app DEBE (MUST) dejar que un repartidor se registre con nombre, teléfono, correo, foto de perfil y tipo de vehículo. El registro DEBE (MUST) quedar pendiente, sin acceso a pedidos, hasta que EL CLIENTE lo dé de alta.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #1); D → `ADR-0005` (correo y contraseña para todos los roles)

#### Scenario: repartidor-E01 — El repartidor se registra y queda pendiente
- **DADO** una persona sin cuenta
- **CUANDO** se registra como repartidor con nombre, teléfono, correo, contraseña, foto de perfil y tipo de vehículo
- **ENTONCES** queda una cuenta de repartidor en estado pendiente
- **Y** la app le dice que espera la autorización de EL CLIENTE

Criterio: A43-6

#### Scenario: repartidor-E02 — Un registro incompleto se rechaza
- **DADO** una persona sin cuenta
- **CUANDO** intenta registrarse como repartidor sin alguno de los cinco datos
- **ENTONCES** la API rechaza el registro
- **Y** no se crea ninguna cuenta

#### Scenario: repartidor-E58 — El tipo de vehículo se elige de una lista
- **DADO** el registro del repartidor, el que hace su lavandería (repartidor-E50) o la edición de la administración
  (repartidor-E08; administracion-app-E23)
- **CUANDO** se toca "Tipo de vehículo"
- **ENTONCES** se abre la lista: Motocicleta, Automóvil y Camioneta, y se elige una
- **Y** el servidor rechaza cualquier otro valor con "Elige un tipo de vehículo de la lista."
- **Y** un repartidor registrado antes de la lista conserva lo que escribió hasta que se le elige otro

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #1, "tipo de vehículo"); C → C-364
(`vault/meta/actas/acta-2026-12-29-tipo-de-vehiculo.md`): que sea una lista, con moto y automóvil. "Camioneta" es
propuesta de Claude para el "etc." de C-364.

#### Scenario: repartidor-E03 — Un repartidor pendiente no opera
- **DADO** un repartidor en estado pendiente
- **CUANDO** pide su lista de pedidos o intenta mover un pedido
- **ENTONCES** la API lo rechaza

#### Scenario: repartidor-E04 — Cómo llega el repartidor a su registro
- **DADO** la app instalada en el teléfono de una persona, sin sesión
- **CUANDO** abre el registro y, en "¿Qué quieres hacer?", elige "Repartir"
- **ENTONCES** llega al registro del repartidor (repartidor-E01), y "Pedir" la regresa al registro del usuario, sin
  apilar pantallas (registro-E35)
- **Y** su cuenta tiene solo el rol de repartidor: una cuenta, un rol en la v1

Implementación provisional, recomendación de Claude; DD-053 sigue abierta. Sigue a C-256: "al momento del registro
debemos preguntar que quieres hacer, cliente, repartidor?". Si DD-053 decide otra entrada o más de un rol por cuenta,
cambia este escenario.

### Requirement: Gestión de repartidores en la administración
El panel de administración DEBE (MUST) permitir dar de alta, dar de baja, suspender y editar a los socios repartidores, y solo la administración DEBE (MUST) poder hacerlo.

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3` (Módulo D #2) y `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #1, "El alta, validación y autorización del repartidor corresponden a EL CLIENTE"); D → `ADR-0003`

#### Scenario: repartidor-E05 — La administración da de alta a un repartidor
- **DADO** un repartidor en estado pendiente
- **CUANDO** la administración lo da de alta en una plaza
- **ENTONCES** queda activo en esa plaza
- **Y** puede ver los pedidos que se le asignen en ella

Criterio: A43-6

#### Scenario: repartidor-E06 — La administración suspende a un repartidor
- **DADO** un repartidor activo, con su sesión abierta en la app
- **CUANDO** la administración lo suspende, en el panel o en la app
- **ENTONCES** la API le rechaza ver y mover pedidos, y su sesión abierta deja de servir, en todos sus teléfonos
- **Y** al intentar entrar, con su correo o con Google, la app le dice "Tu cuenta de repartidor está suspendida…"
- **Y** al quitarle la suspensión vuelve a entrar y recupera ese acceso

Que el suspendido no entre es la implementación provisional de DD-104, recomendación de Claude; la DD sigue abierta
(`design.md`, «La suspensión y la baja del repartidor»).

#### Scenario: repartidor-E07 — La administración da de baja a un repartidor
- **DADO** un repartidor activo con entregas completadas
- **CUANDO** la administración lo da de baja
- **ENTONCES** ya no puede iniciar sesión
- **Y** sus entregas completadas se conservan para el historial y para el indicador de entregas por repartidor (`NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5`)

#### Scenario: repartidor-E44 — Los pedidos del repartidor suspendido o de baja quedan para reasignar
- **DADO** un repartidor con un pedido aceptado que no llega a Entregado y otro que se le ofreció y no ha respondido
- **CUANDO** la administración lo suspende o lo da de baja
- **ENTONCES** los dos pedidos se quedan como estaban, con su repartidor y su oferta
- **Y** el monitoreo de la administración, en el panel y en la app, los marca "Para reasignar"
- **Y** al quitarle la suspensión dejan de estar para reasignar

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #2` y `#4`. Implementación provisional,
recomendación de Claude; DD-104 sigue abierta. Se reasignan con repartidor-E40, solo a un repartidor que opera.

#### Scenario: repartidor-E08 — La administración edita a un repartidor
- **DADO** un repartidor registrado
- **CUANDO** la administración cambia su nombre, su teléfono, su correo, su foto o su tipo de vehículo
- **ENTONCES** el cambio queda guardado
- **Y** el repartidor lo ve en su módulo

#### Scenario: repartidor-E09 — Solo la administración gestiona repartidores
- **DADO** un usuario, una lavandería y un repartidor, cada uno con sesión
- **CUANDO** cualquiera de ellos intenta dar de alta, suspender, dar de baja o editar a un repartidor
- **ENTONCES** la plataforma lo rechaza
- **Y** el repartidor no cambia

Criterio: SEG-3

#### Scenario: repartidor-E31 — La administración da de baja un registro que EL CLIENTE no autoriza
- **DADO** un repartidor pendiente que nunca se dio de alta, sin plaza ni `aprobado_en`
- **CUANDO** la administración lo da de baja
- **ENTONCES** queda en baja, sin plaza, y ya no puede iniciar sesión
- **Y** sus sesiones abiertas dejan de servir

Criterio: A43-6, SEG-3

La cita es la del requisito: la baja del Módulo D #2 (`NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`), y la autorización, que es de EL CLIENTE y ocurre fuera de la plataforma (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`, Módulo C #1), así que puede no darla. Lo decidió el concilio del 2026-11-24, por delegación de Arthur (C-245; `acta-2026-11-20-modelo-y-pasarela.md`, decisión 54). Lo que puede hacer después una cuenta dada de baja no se decide aquí (DD-104).

### Requirement: Pedidos asignados en tiempo real
La app DEBE (MUST) mostrar al repartidor la lista de los pedidos que tiene asignados, solo los suyos y solo de su plaza, y mantenerla al día consultando la API cada 30 segundos mientras la pantalla está abierta.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #2) y `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Separación por tipo de usuario); D → `ADR-0007`

#### Scenario: repartidor-E10 — El repartidor ve sus pedidos asignados
- **DADO** un repartidor activo con dos pedidos asignados
- **CUANDO** abre su lista de pedidos asignados
- **ENTONCES** ve los dos
- **Y** cada uno muestra su folio, su ventana, su dirección de recogida y entrega y su lavandería
- **Y** mientras no acepta un pedido, de su recogida y su entrega solo ve la colonia y el municipio; la dirección
  completa, con número interior, referencias y coordenadas, la ve al aceptarlo (C-263; hallazgo M6 de la auditoría del
  2026-12-07)

Criterio: A43-6

#### Scenario: repartidor-E11 — Un pedido recién asignado aparece solo
- **DADO** un repartidor con la lista de pedidos asignados abierta
- **CUANDO** se le asigna un pedido nuevo
- **ENTONCES** el pedido aparece en la lista en 30 segundos o menos, sin que el repartidor haga nada

#### Scenario: repartidor-E12 — No ve pedidos de otro repartidor ni de otra plaza
- **DADO** un pedido asignado a otro repartidor y un pedido de otra plaza
- **CUANDO** el repartidor pide su lista, o pide cualquiera de esos dos pedidos por su identificador
- **ENTONCES** ninguno de los dos aparece en su lista
- **Y** la API rechaza entregarle cualquiera de ellos

Criterio: SEG-3

#### Scenario: repartidor-E13 — Quién asigna el pedido al repartidor
- **DADO** un pedido que necesita repartidor
- **CUANDO** se asigna
- **ENTONCES** lo asigna a mano, sin algoritmo, la lavandería del pedido a uno de sus repartidores, desde sus pedidos, o la
  administración a cualquier repartidor activo de la plaza, desde el monitoreo del panel o de la app (repartidor-E38 y
  E41)

Responde en parte DD-014 con C-260 (`vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md`, rama
`reporte-cliente/lavandi`): "pueden ser ambos"; la lavandería asigna a sus repartidores directos. Que la administración
también asigne, y que lo haga desde el monitoreo, es la lectura provisional de Claude para los repartidores que no son de
ninguna lavandería: la toma de pedidos por repartidores externos, "como digamos uber o didi" (C-260), no se construye,
porque el contrato excluye la asignación automática (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`, Módulo C). DD-014
sigue abierta para esa parte.

#### Scenario: repartidor-E14 — Aviso de un pedido asignado con la app cerrada
- **DADO** un repartidor con su teléfono registrado y la app cerrada
- **CUANDO** se le asigna un pedido
- **ENTONCES** recibe un aviso en el teléfono con el folio del pedido, por el mismo servicio de avisos del usuario
- **Y** al tocarlo llega a la lista de sus pedidos, con la app cerrada o al fondo
- **Y** si la oferta ya se retiró o el repartidor ya no opera cuando sale el aviso, no se manda; sin credenciales de
  Firebase, el aviso queda en la bitácora y la asignación se guarda igual

Implementación provisional, recomendación de Claude en DD-054; la DD sigue abierta.

#### Scenario: repartidor-E56 — La API da los pedidos que ya no lleva sin entregarlos
- **DADO** un repartidor que rechazó un pedido y tenía otro que su dueño canceló
- **CUANDO** consulta sus pedidos cerrados
- **ENTONCES** recibe los suyos, del último al primero, con su folio, su ventana, su lavandería y si lo rechazó él, con su
  motivo, o se canceló
- **Y** no recibe ninguna dirección ni dato del cliente, ni pedidos de otro repartidor

C → C-327

#### Scenario: repartidor-E57 — Los filtros de sus pedidos y su orden
- **DADO** un repartidor con pedidos por aceptar, en curso, rechazados y cancelados
- **CUANDO** abre sus pedidos
- **ENTONCES** ve primero los que esperan su respuesta, del último que se le asignó al primero, y después los que lleva, de
  la recolección más próxima a la más lejana
- **Y** los filtros Todos, Nuevos, En curso, Rechazados y Cancelados dicen cuántos hay y muestran los suyos

C → C-327 y C-328

### Requirement: Solo se ofrecen pedidos con pago acreditado
La API DEBE (MUST) ofrecerle al repartidor solo pedidos con su pago acreditado: un pedido que todavía no se confirma por su pago no aparece en su lista, no se le entrega por su identificador y no se puede aceptar.

Cita: A → `NSV-2026-001-v8.pdf:16-17:ANEXO A, Sección A.3` (Módulo A #9, #10 y #11: resumen con precio estimado, pago y confirmación con folio, en ese orden; el orden apoya la regla, no la dice) y `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #2) · C → C-188 (Arthur) y C-197 (Nadir), que son la regla

Regla de Arthur: "no se va a recolectar si no ha sido pagado" (C-188, `vault/meta/actas/acta-2026-11-19-normativa-y-arranque.md`).

#### Scenario: repartidor-E30 — Un pedido sin pago acreditado no se le ofrece
- **DADO** un repartidor activo y un pedido de su plaza cuyo pago la pasarela todavía no confirma, sin `confirmado_en`, con una asignación para él sembrada por la fábrica
- **CUANDO** pide su lista de pedidos asignados, pide ese pedido por su identificador o intenta aceptarlo
- **ENTONCES** el pedido no aparece en su lista
- **Y** la API rechaza entregárselo y rechaza la aceptación
- **Y** cuando la pasarela confirma el pago y el pedido queda Confirmado, el pedido aparece en su lista

### Requirement: Aceptar o rechazar con motivo
El repartidor DEBE (MUST) poder aceptar o rechazar cada pedido que tiene asignado. El rechazo DEBE (MUST) llevar un motivo escrito.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #2, "Aceptar o rechazar con motivo")

#### Scenario: repartidor-E15 — El repartidor acepta un pedido
- **DADO** un pedido asignado al repartidor y todavía sin aceptar
- **CUANDO** lo acepta
- **ENTONCES** el pedido queda aceptado por él
- **Y** se le habilitan los botones de estado

#### Scenario: repartidor-E16 — El repartidor rechaza un pedido con motivo
- **DADO** un pedido asignado al repartidor y todavía sin aceptar
- **CUANDO** lo rechaza y escribe un motivo
- **ENTONCES** el rechazo queda registrado con su motivo, su fecha y el repartidor
- **Y** el pedido deja de estar asignado a él

#### Scenario: repartidor-E17 — Un rechazo sin motivo no se acepta
- **DADO** un pedido asignado al repartidor y todavía sin aceptar
- **CUANDO** intenta rechazarlo con el motivo vacío
- **ENTONCES** la API rechaza la petición
- **Y** el pedido sigue asignado a él

#### Scenario: repartidor-E18 — Qué pasa con el pedido rechazado
- **DADO** un pedido que su repartidor acaba de rechazar con su motivo
- **CUANDO** quien lo asignó lo consulta
- **ENTONCES** el pedido queda otra vez para asignar, con quién lo rechazó y su motivo
- **Y** la lavandería o la administración lo asigna a otro repartidor, y el que lo rechazó no lo vuelve a ver

Lectura provisional de DD-014 (reasignar a mano, sin algoritmo), recomendación de Claude; la DD sigue abierta.

### Requirement: Asignación a mano del pedido
La plataforma DEBE (MUST) dejar que quien asigna le dé a mano un pedido pagado en curso a un repartidor que opera en la
plaza del pedido, y que se lo pase a otro. La lavandería DEBE (MUST) asignar solo a sus repartidores; la administración, a
cualquiera de la plaza. La asignación NO DEBE (MUST NOT) duplicar ofertas, y un pedido DEBE (MUST) tener a lo más una
oferta aceptada.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #2, "Pedidos asignados"; sin asignación automática) y
`NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3` (Módulo D #2 y #4); C → C-260; D → `openspec/changes/repartidor/design.md`,
"La asignación"

#### Scenario: repartidor-E38 — Se asigna el pedido a un repartidor
- **DADO** un pedido pagado, de Confirmado a En proceso de entrega, y un repartidor activo de su plaza
- **CUANDO** quien asigna lo elige y confirma
- **ENTONCES** queda una oferta ofrecida a ese repartidor, con la cuenta que asignó, y él la ve en su lista para aceptarla
  o rechazarla
- **Y** el pedido no cambia de estado
- **Y** un pedido entregado, rechazado por la lavandería o cancelado no se asigna, ni a un repartidor suspendido, de baja,
  pendiente o de otra plaza

Criterio: A43-2, A43-6

#### Scenario: repartidor-E39 — Asignar otra vez no duplica
- **DADO** un pedido ofrecido o aceptado por un repartidor
- **CUANDO** se le vuelve a asignar al mismo repartidor
- **ENTONCES** no se crea otra oferta ni se manda otro aviso
- **Y** la base rechaza una segunda oferta aceptada del mismo pedido

#### Scenario: repartidor-E40 — Reasignar a otro repartidor
- **DADO** un pedido ofrecido a un repartidor, o que ya aceptó, y que no lo ha entregado
- **CUANDO** quien asigna se lo pasa a otro repartidor
- **ENTONCES** la oferta del primero queda retirada, con la hora del retiro, y el pedido deja de ser suyo
- **Y** el primero ya no lo ve; el segundo lo ve y lo puede aceptar

#### Scenario: repartidor-E41 — La lavandería asigna solo a sus repartidores
- **DADO** una lavandería con repartidores ligados a ella por la administración, y otros repartidores de su plaza
- **CUANDO** abre la asignación de uno de sus pedidos
- **ENTONCES** solo ve y solo puede asignar a los suyos, activos en su plaza
- **Y** asignar a uno ajeno responde 422 sin cambiar nada, y el pedido de otra lavandería responde 404
- **Y** el usuario y el repartidor no asignan: 403

Criterio: SEG-3

#### Scenario: repartidor-E42 — Quién lleva el pedido
- **DADO** un pedido en el monitoreo de la administración o en los pedidos de la lavandería
- **CUANDO** lo consultan
- **ENTONCES** dice quién lo reparte y cómo va su oferta: sin repartidor, por aceptar, aceptado o rechazado con su motivo
- **Y** si se puede asignar, ofrece "Asignar repartidor", o "Reasignar" si ya lo tiene alguien
- **Y** nunca la posición del repartidor (DD-077), ni su teléfono ni su correo

### Requirement: Lo mínimo para atender el pedido
La plataforma DEBE (MUST) darle a quien atiende el pedido el nombre y el teléfono del cliente y las dos direcciones
completas, con sus referencias y su punto para abrirlas en el mapa, y solo a quien lo atiende.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B #2), `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`
(Módulo C #2) y `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Separación por tipo de usuario)

#### Scenario: repartidor-E43 — El repartidor que aceptó ve el contacto del cliente
- **DADO** un pedido ofrecido a un repartidor
- **CUANDO** lo acepta y el pedido sigue en curso
- **ENTONCES** ve el nombre y el teléfono del cliente, con "Llamar", y cada dirección completa con "Abrir en el mapa"
- **Y** antes de aceptarlo, o ya entregado, no ve el contacto

Lo pidió el coordinador tras la prueba en el teléfono de Arthur del 2026-12-15; es la lectura provisional de DD-022, la
recomendación de Claude, y la DD sigue abierta.

### Requirement: Actualización de estado por el repartidor
El repartidor DEBE (MUST) mover el pedido que aceptó con los botones Recolectado → En tránsito → Entregado, en ese orden. La API DEBE (MUST) rechazar saltos, retrocesos y cambios de quien no es el repartidor del pedido.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #3) y `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Separación por tipo de usuario)

#### Scenario: repartidor-E19 — El repartidor avanza el pedido en orden
- **DADO** un pedido que el repartidor aceptó
- **CUANDO** marca Recolectado, luego En tránsito y luego Entregado
- **ENTONCES** el pedido pasa por los tres estados en ese orden
- **Y** cada cambio queda registrado con su hora

Criterio: A43-6

#### Scenario: repartidor-E20 — No se salta, no se retrocede y no se mueve antes de aceptar
- **DADO** un pedido aceptado en Recolectado y otro asignado pero sin aceptar
- **CUANDO** el repartidor intenta marcar Entregado en el primero sin pasar por En tránsito, volverlo a un estado anterior, o marcar Recolectado en el segundo
- **ENTONCES** la API rechaza cada intento
- **Y** los dos pedidos conservan su estado

#### Scenario: repartidor-E21 — Otro repartidor no mueve el pedido
- **DADO** un pedido aceptado por un repartidor
- **CUANDO** otro repartidor intenta cambiar su estado
- **ENTONCES** la API lo rechaza
- **Y** el pedido conserva su estado

Criterio: SEG-3

#### Scenario: repartidor-E22 — El usuario ve el cambio del repartidor en 60 segundos o menos
- **DADO** un pedido con la pantalla de seguimiento abierta en la app del usuario
- **CUANDO** el repartidor marca un estado
- **ENTONCES** la app del usuario muestra, en 60 segundos o menos, el estado que corresponda de los cinco del Módulo A

Criterio: A43-3

SIN RESPUESTA — bloquea: repartidor-E22 (DD-022 y DD-140: cómo se mapean Recolectado, En tránsito y Entregado a los cinco estados del usuario, y si el pedido lleva un viaje de repartidor o dos)

### Requirement: Evidencia de entrega
Al marcar Entregado, el repartidor DEBE (MUST) tomar de una al máximo de fotos como evidencia de entrega, solo con la cámara; el máximo lo fija la configuración del servidor y es tres por omisión. Las fotos DEBEN (MUST) guardarse en almacenamiento privado, ligadas al pedido, en la misma operación que el cambio; sin ninguna, o con más que el máximo, la API DEBE (MUST) rechazar Entregado.

Cita: A → `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Almacenamiento de imágenes, "las evidencias de entrega"); C → C-263 (Arthur, `vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md`), que con C-257 cierra DD-110: la foto al entregar también es obligatoria y solo con la cámara; C → C-305 (Arthur, `vault/meta/actas/acta-2026-12-17-fotos-de-la-entrega.md`): hasta tres fotos, con una basta; D → `ADR-0006`

El contrato guarda la evidencia de entrega; que sea obligatoria y que sea foto, no firma, lo decidió Arthur (C-263), grado C. Es el hallazgo A3 de la auditoría de la app (`vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md`). Que sean hasta tres lo decidió Arthur al probar la app en su teléfono (C-305), grado C: con una sola, "Tomar otra" reemplazaba la anterior.

#### Scenario: repartidor-E23 — El repartidor toma la evidencia al entregar
- **DADO** un pedido En tránsito del repartidor
- **CUANDO** marca Entregado y toma de una al máximo de fotos, solo con la cámara, sin galería ni archivos
- **ENTONCES** las fotos quedan en el almacenamiento privado, ligadas al pedido como evidencia de entrega, y el pedido pasa a Entregado en la misma operación
- **Y** no tienen URL pública

#### Scenario: repartidor-E24 — Sin foto, no hay Entregado
- **DADO** un pedido En tránsito del repartidor
- **CUANDO** intenta marcar Entregado sin foto
- **ENTONCES** la app no deja tocar "Marcar entregado" y dice qué falta
- **Y** si la petición llega sin fotos, con más que el máximo o con un archivo que no es imagen o que pesa más que el máximo, la API la rechaza con 422, el pedido sigue En tránsito y no queda ningún archivo ni evidencia

#### Scenario: repartidor-E45 — Toma de una a tres fotos de la entrega, las ve y puede quitar cualquiera
- **DADO** la evidencia de la entrega abierta, con el máximo de tres por omisión que da el servidor en el paso siguiente
- **CUANDO** el repartidor toma una foto y después "Tomar otra foto"
- **ENTONCES** la nueva se agrega junto a la anterior, sin reemplazarla, y ve la miniatura de cada una y puede quitar cualquiera
- **Y** con el máximo ya no se ofrece tomar otra, y con una ya puede marcar Entregado

La respondió C-263 (`vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md`), que cierra DD-110 con C-257; cuántas fotos, C-305. Quién toma la foto si la lavandería entrega con su gente sigue en DD-022.

### Requirement: Evidencia de recolección
Al marcar Recolectado, el repartidor DEBE (MUST) tomar al menos una foto de lo que recolecta, solo con la cámara. El pedido DEBE (MUST) pasar a Recolectado solo cuando el servidor guardó esas fotos en almacenamiento privado, ligadas al pedido; sin ellas, la API DEBE (MUST) rechazar el cambio.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #3, el botón Recolectado) y `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Almacenamiento de imágenes, "las evidencias de entrega"); C → C-257 (Arthur, `vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md`), que responde DD-110 para la recolección, como ya proponía C-241 (`acta-2026-11-20-modelo-y-pasarela.md`); D → `ADR-0006`

El contrato guarda "las evidencias de entrega" y no dice nada de una foto al recolectar: la regla es de Arthur (C-257), grado C, no del contrato. El Recolectado de la lavandería (Módulo B #3, `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3`) pide las mismas fotos desde C-263: estados-E25 y E26, en `estados-del-pedido`.

#### Scenario: repartidor-E32 — Recolectado abre la evidencia, solo con la cámara
- **DADO** un pedido que el repartidor aceptó y cuyo paso siguiente es Recolectado
- **CUANDO** toca Recolectado
- **ENTONCES** la app abre la evidencia de la recolección, que toma las fotos solo con la cámara, sin galería ni archivos
- **Y** el pedido todavía no cambia de estado

#### Scenario: repartidor-E33 — Toma una o varias fotos, las ve y puede quitar cualquiera
- **DADO** la evidencia de la recolección abierta
- **CUANDO** el repartidor toma fotos con la cámara
- **ENTONCES** ve la miniatura de cada una y puede quitar cualquiera y tomar otra en su lugar
- **Y** puede llevar de una al máximo que fija la configuración del servidor: con el máximo ya no se ofrece tomar otra, y sin ninguna no se puede terminar

#### Scenario: repartidor-E34 — Al terminar, las fotos se guardan y el pedido pasa a Recolectado
- **DADO** la evidencia de la recolección con al menos una foto
- **CUANDO** el repartidor toca Terminar
- **ENTONCES** la app sube las fotos, comprimidas, y el servidor las guarda en el almacenamiento privado, ligadas al pedido como evidencia de recolección, con quién las tomó y cuándo, y sin URL pública
- **Y** en la misma operación el pedido pasa a Recolectado, con su evento, su hora y la cuenta del repartidor

#### Scenario: repartidor-E35 — Sin una foto válida, el servidor no acepta Recolectado
- **DADO** un pedido que el repartidor aceptó, en Aceptado
- **CUANDO** la app manda Recolectado sin fotos, con más fotos que el máximo, o con un archivo que no es imagen o que pesa más que el máximo
- **ENTONCES** la API lo rechaza con 422
- **Y** el pedido sigue en Aceptado, sin evento nuevo, y no queda ningún archivo ni evidencia

#### Scenario: repartidor-E36 — Si algo falla, el pedido no cambia y las fotos no se pierden
- **DADO** la evidencia de la recolección con sus fotos
- **CUANDO** al terminar el servidor no acepta el cambio, porque Recolectado ya no es el paso siguiente o una foto no vale, o no hay conexión
- **ENTONCES** el pedido no cambia y el servidor no deja archivos ni evidencias
- **Y** la app conserva las fotos tomadas y dice qué pasó en palabras sencillas, para intentarlo de nuevo

### Requirement: Los botones del repartidor dicen la acción y piden confirmación
En la tarjeta del pedido, Aceptar y el botón de En tránsito DEBEN (MUST) decir la acción y pedir confirmación, con el folio del pedido, antes de mandar el cambio; con "Cancelar", el pedido no cambia. Recolectado y Entregado no la piden aparte: abren la pantalla de sus fotos, que ya es su confirmación.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #2 y #3, los botones); B → `vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md` (rama `reporte-cliente/lavandi`), hallazgo M2: "Aceptar" y "En tránsito" cambian al primer toque; C → C-263 (`vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md`): "3. si fixea"

#### Scenario: repartidor-E37 — Aceptar y En tránsito, con la acción y su confirmación
- **DADO** un pedido ofrecido al repartidor y otro suyo en Listo
- **CUANDO** toca "Aceptar" en el primero, o "Marcar como en tránsito" en el segundo
- **ENTONCES** la app pregunta "¿Aceptar el pedido <folio>?" o "¿Marcar el pedido <folio> como en tránsito?", y solo manda el cambio si lo confirma
- **Y** con "Cancelar" no manda nada y el pedido no cambia

### Requirement: Historial de entregas
La app DEBE (MUST) mostrar al repartidor sus entregas completadas con fecha, monto y calificación recibida, solo las suyas.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #4) y `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Separación por tipo de usuario)

#### Scenario: repartidor-E25 — El repartidor ve sus entregas completadas
- **DADO** un repartidor con dos entregas completadas y una en curso, y otro repartidor con una entrega completada
- **CUANDO** el primero abre su historial de entregas
- **ENTONCES** ve sus dos entregas completadas, cada una con su folio y la fecha en que la entregó
- **Y** no ve la que sigue en curso ni la del otro repartidor

Criterio: A43-6

#### Scenario: repartidor-E26 — El monto de cada entrega
- **DADO** una plaza con una tarifa por entrega de $35.00 y un pedido que el repartidor aceptó mientras regía
- **CUANDO** lo entrega y abre su historial
- **ENTONCES** ve en esa entrega "Monto de la entrega: $35.00"
- **Y** la cifra es la que regía cuando aceptó el pedido: si la plaza cambia su tarifa antes de que lo entregue, esa entrega
  sigue en $35.00

Implementación provisional del 2026-12-19, recomendación de Claude, que Arthur pidió dejar hecha (C-318; `vault/meta/actas/acta-2026-12-19-asuetos-borrado-y-tableta.md`, decisión 5): el mecanismo B de `vault/negocio/propuesta-pago-al-repartidor.md`. DD-019 sigue abierta: la tarifa de producción la da EL CLIENTE, y si la plataforma le retiene algo al repartidor (DD-013). La app informa; no calcula liquidaciones ni dispersa pagos, que el contrato excluye del Módulo C (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`, exclusiones del Módulo C).

Criterio: A43-6

#### Scenario: repartidor-E27 — La calificación que recibió
- **DADO** una entrega completada y calificada por el usuario
- **CUANDO** el repartidor abre su historial
- **ENTONCES** ve la calificación que le dio el usuario a él por esa entrega, sin quién la dio; la de la lavandería no es
  suya
- **Y** en sus estadísticas ve el promedio de las que recibió; sin ninguna, "Sin calificaciones"

Desbloqueado el 2026-12-07: DD-052 se respondió con C-200, y se construye con el hallazgo M12 de la auditoría (C-263).
Desde el 2026-12-15 el usuario califica al repartidor que le entregó el pedido (historial-E14), y la administración ve
el mismo promedio en su ficha y en el panel (historial-E18).

### Requirement: Estadísticas básicas del repartidor
La app DEBE (MUST) mostrar al repartidor cuántas entregas completó en el día y en la semana, y su ingreso total acumulado, contando solo las suyas.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #5)

#### Scenario: repartidor-E28 — Entregas del día y de la semana
- **DADO** un repartidor con 2 entregas completadas hoy, 3 en días anteriores de la semana en curso y 1 de la semana pasada
- **CUANDO** abre sus estadísticas
- **ENTONCES** ve 2 entregas del día y 5 de la semana

Criterio: A43-6

#### Scenario: repartidor-E29 — El ingreso total acumulado
- **DADO** un repartidor con tres entregas completadas: dos con monto de $35.00 y una que aceptó cuando su plaza todavía no
  tenía tarifa
- **CUANDO** abre sus estadísticas
- **ENTONCES** ve el ingreso total acumulado, $70.00: la suma de los montos de todas sus entregas completadas desde su
  alta, sin reiniciarse
- **Y** debajo, "No incluye 1 entrega sin monto."

Implementación provisional del 2026-12-19, recomendación de Claude, que Arthur pidió dejar hecha (C-318; `vault/meta/actas/acta-2026-12-19-asuetos-borrado-y-tableta.md`, decisión 5): el mecanismo B de `vault/negocio/propuesta-pago-al-repartidor.md`. DD-019 sigue abierta: la tarifa de producción la da EL CLIENTE, y si la plataforma le retiene algo al repartidor (DD-013). La app informa; no calcula liquidaciones ni dispersa pagos, que el contrato excluye del Módulo C (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`, exclusiones del Módulo C).

Criterio: A43-6

### Requirement: El monto de cada entrega sale de la tarifa de su plaza y solo informa
El servidor DEBE (MUST) fijar en el pedido, en el momento en que el repartidor lo acepta, la tarifa por entrega que rige
en la plaza, y no inventar una cifra si la plaza no la tiene. La app DEBE (MUST) decir que el monto es informativo y que
el pago ocurre fuera de ella.

Cita: A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #4 y #5, y sus exclusiones: "Cálculo automático de
liquidaciones, propinas o dispersión de pagos a repartidores"); C → C-318 (decisión 5 del acta del 2026-12-19); D →
ADR-0016, alternativa C (la tarifa es una fila de `parametros_plaza`, con su vigencia)

#### Scenario: repartidor-E46 — Una plaza sin tarifa no inventa una cifra
- **DADO** una plaza sin tarifa por entrega vigente
- **CUANDO** el repartidor acepta un pedido de esa plaza y lo entrega
- **ENTONCES** la entrega queda sin monto: el historial no muestra ninguna cifra en ella y el ingreso acumulado no la suma
- **Y** las estadísticas dicen cuántas entregas quedaron sin monto

Criterio: A43-6

#### Scenario: repartidor-E47 — Cambiar la tarifa no toca lo ya fijado
- **DADO** un pedido aceptado con la tarifa de $35.00
- **CUANDO** la plaza pasa a una tarifa de $40.00
- **ENTONCES** ese pedido sigue con $35.00 y el siguiente que se acepte lleva $40.00
- **Y** si el pedido se le pasa a otro repartidor, deja de tener monto hasta que el nuevo lo acepta, y entonces lleva la
  tarifa que rige en ese momento

Criterio: A43-6

#### Scenario: repartidor-E48 — El monto es informativo
- **DADO** un repartidor en su historial o en sus estadísticas
- **CUANDO** los abre
- **ENTONCES** ve "Es informativo. El pago se hace fuera de la app."
- **Y** si es repartidor de una lavandería, ve además "Tu pago lo acuerdas con tu lavandería."

Criterio: A43-6

#### Scenario: repartidor-E49 — La tarifa se valida al guardarse
- **DADO** la clave `repartidor_tarifa_por_entrega` de una plaza
- **CUANDO** se guarda con un valor que no es un texto de pesos con dos decimales, como `{"pesos": 35}` o `{"pesos": "-5.00"}`
- **ENTONCES** no se guarda y el error dice: La tarifa por entrega va en pesos con dos decimales, como {"pesos": "35.00"}.
- **Y** `{"pesos": "35.00"}` sí se guarda

### Requirement: La lavandería registra a sus repartidores
La plataforma DEBE (MUST) dejar que la lavandería vea a los repartidores ligados a ella y registre a uno desde la app,
con los mismos datos del registro del repartidor. El que registra la lavandería DEBE (MUST) quedar pendiente hasta que la
administración lo dé de alta, y NO DEBE (MUST NOT) recibir pedidos antes.

Cita: **fuera del contrato**, C → C-320 (`vault/meta/actas/acta-2026-12-21-repartidores-y-entrada.md`), opción B de
DD-152; cómo se formaliza, DD-159. Conserva A → `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #1, "El alta,
validación y autorización del repartidor corresponden a EL CLIENTE")

#### Scenario: repartidor-E50 — La lavandería registra a su repartidor
- **DADO** la sesión de una cuenta de socio lavandería
- **CUANDO** desde "Mis repartidores" registra a uno con su nombre, su teléfono, su correo, una contraseña inicial, su
  foto y su tipo de vehículo
- **ENTONCES** queda una cuenta de repartidor pendiente, ligada a esa lavandería y en su plaza, y la sesión sigue siendo
  la de la lavandería
- **Y** el repartidor inicia sesión con ese correo y esa contraseña, y la app le dice que espera la autorización
- **Y** cuando la administración lo da de alta, sale en la asignación de los pedidos de esa lavandería (repartidor-E41)
- **Y** darlo de alta en una plaza que no es la de su lavandería se rechaza sin cambiar nada

#### Scenario: repartidor-E51 — La lavandería ve a sus repartidores
- **DADO** una lavandería con repartidores ligados a ella, y otros de su plaza que no lo están
- **CUANDO** abre "Mis repartidores"
- **ENTONCES** ve solo a los suyos, por nombre, con su vehículo, su teléfono y su estado: espera la autorización, activo
  o suspendido
- **Y** los de baja no salen

#### Scenario: repartidor-E52 — Solo en su lavandería y con datos válidos
- **DADO** la sesión de una cuenta de socio lavandería
- **CUANDO** le falta un dato, o el correo ya tiene cuenta
- **ENTONCES** la API responde 422 con el error en su campo, y no crea la cuenta ni guarda la foto
- **Y** en la lavandería de otra cuenta responde 404, y a quien no es socio lavandería, 403
- **Y** tras 10 registros de la misma cuenta en un minuto responde 429, aunque cambie el correo

#### Scenario: repartidor-E53 — De quién es cada repartidor al asignar
- **DADO** un pedido que se puede asignar
- **CUANDO** la lavandería abre la asignación
- **ENTONCES** la lista se llama "Tus repartidores", cada uno dice "De tu lavandería" y la pantalla avisa que solo salen
  los suyos ya autorizados
- **Y** en la de la administración, el que no es de ninguna lavandería dice "Independiente", y los demás, su lavandería

C → C-324. Qué repartidores salen no cambia: repartidor-E41 (C-260).

#### Scenario: repartidor-E54 — El pedido que su repartidor rechazó se nota en la lavandería
- **DADO** un pedido aceptado que su repartidor rechazó con su motivo
- **CUANDO** la lavandería ve sus pedidos
- **ENTONCES** su tarjeta dice "Falta repartidor", quién lo rechazó y por qué, y ofrece "Asignar a otro"
- **Y** en la asignación, quien lo rechazó dice "Rechazó este pedido"

C → C-327. El rechazo es del repartidor, no del pedido, que sigue aceptado (repartidor-E18).

#### Scenario: repartidor-E55 — La lavandería asigna varios pedidos a la vez
- **DADO** una lavandería con dos o más pedidos sin repartidor
- **CUANDO** toca "Asignar varios", marca unos, elige a uno de sus repartidores y lo confirma una vez
- **ENTONCES** cada pedido marcado queda ofrecido a él, igual que si se asignara solo (repartidor-E38 y E41)
- **Y** con los que quedan puede repetirlo con otro repartidor; si no queda ninguno, vuelve a sus pedidos
- **Y** si alguno no se pudo asignar, los demás sí quedan y la pantalla dice cuál no y por qué

C → C-327. A quién se asigna lo decide la persona: no hay asignación automática.
