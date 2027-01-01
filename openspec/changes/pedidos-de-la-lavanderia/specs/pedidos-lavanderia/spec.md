## ADDED Requirements

### Requirement: Lista de pedidos activos de la lavandería
La app DEBE (MUST) mostrar a la lavandería sus pedidos activos —los confirmados que esperan su respuesta y los que
aceptó y aún no llegan a Entregado—, y el servidor DEBE (MUST) entregarle solo pedidos hechos a esa lavandería.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2` ("Lista en tiempo real"); A →
`NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #11 y #12` (folio; estado Entregado); A →
`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Medidas de seguridad` (separación por tipo de usuario)

#### Scenario: pedidos-lavanderia-E01 — La lista trae los pedidos activos
- **DADO** una lavandería con un pedido confirmado que espera su respuesta, uno aceptado que va en proceso, uno
  entregado y uno rechazado
- **CUANDO** pide su lista de pedidos activos
- **ENTONCES** recibe el pedido que espera su respuesta y el aceptado
- **Y** no recibe el entregado ni el rechazado

Criterio: A43-6

#### Scenario: pedidos-lavanderia-E02 — Solo los pedidos de esa lavandería
- **DADO** dos lavanderías, cada una con pedidos activos
- **CUANDO** la primera pide su lista de pedidos activos
- **ENTONCES** no recibe ningún pedido de la segunda
- **Y** no recibe datos de usuarios que no le han hecho pedidos

Criterio: SEG-3

#### Scenario: pedidos-lavanderia-E03 — Cómo se ve cada pedido en la app
- **DADO** una lavandería con un pedido que espera su respuesta y uno aceptado
- **CUANDO** abre su pantalla de pedidos
- **ENTONCES** cada pedido se ve con la tarjeta de pedido de socio lavandería del design system, con su folio, su
  servicio y su fecha y ventana de recolección
- **Y** solo el pedido que espera respuesta ofrece Aceptar y Rechazar

#### Scenario: pedidos-lavanderia-E04 — Datos de recolección y del usuario
- **DADO** un pedido aceptado por la lavandería, que todavía no sale a entrega
- **CUANDO** la lavandería lo consulta
- **ENTONCES** ve el nombre y el teléfono del cliente, con "Llamar", y la dirección de recogida y la de entrega completas
  (calle, números, colonia, municipio y referencias), con "Abrir en el mapa"
- **Y** por aceptar, rechazado, cancelado o entregado, no ve nada del cliente ni sus direcciones; otra lavandería, nunca

Criterio: SEG-3

Lo pidió el coordinador tras la prueba en el teléfono de Arthur del 2026-12-15: la lavandería que aceptaba no sabía a
dónde ir. Es la lectura provisional de DD-022, la recomendación de Claude; la DD sigue abierta. La asignación del
repartidor, que también esperaba DD-014, la responde en parte C-260 (repartidor-E13 y E41).

### Requirement: Consulta de la lista cada 30 segundos
Mientras la pantalla de pedidos está visible, la app DEBE (MUST) volver a consultar la lista cada 30 segundos, y DEBE
(MUST) dejar de consultarla cuando la pantalla no está visible.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2` ("Lista en tiempo real"); D → `ADR-0007`

#### Scenario: pedidos-lavanderia-E05 — Un pedido nuevo aparece sin recargar
- **DADO** una lavandería con su pantalla de pedidos abierta
- **CUANDO** el servidor recibe un pedido nuevo para ella
- **ENTONCES** el pedido aparece en la lista con la siguiente consulta, que ocurre a los 30 segundos de la anterior

#### Scenario: pedidos-lavanderia-E06 — Sin consultas con la pantalla oculta
- **DADO** una lavandería con su pantalla de pedidos abierta
- **CUANDO** la app pasa a segundo plano o la lavandería cambia de pantalla
- **ENTONCES** la app deja de consultar la lista
- **Y** al volver a la pantalla consulta la lista y retoma el ciclo de 30 segundos

### Requirement: Aceptar un pedido
La lavandería DEBE (MUST) poder aceptar un pedido confirmado que espera su respuesta. El servidor DEBE (MUST) guardar
la hora de la aceptación y rechazar la acción si el pedido ya fue respondido o si es de otra lavandería.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2` ("Aceptar o rechazar con motivo"); A →
`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Medidas de seguridad`

#### Scenario: pedidos-lavanderia-E07 — La lavandería acepta un pedido
- **DADO** un pedido confirmado que espera la respuesta de la lavandería
- **CUANDO** la lavandería toca Aceptar, dice cuándo estará lista la ropa (pedidos-lavanderia-E24) y lo manda
- **ENTONCES** el servidor guarda el pedido como aceptado, con la hora
- **Y** el pedido sigue en la lista como aceptado, ya sin Aceptar ni Rechazar

Criterio: A43-6

#### Scenario: pedidos-lavanderia-E19 — Aceptar no se manda al primer toque
- **DADO** un pedido confirmado que espera la respuesta de la lavandería
- **CUANDO** la lavandería toca Aceptar
- **ENTONCES** la app abre la pantalla "Aceptar pedido", con el pedido y su folio, que pide cuándo estará lista la ropa, y
  no manda nada
- **Y** con "Atrás" vuelve a la lista sin mandar nada y el pedido sigue esperando su respuesta

Hasta C-370 era una pregunta con el folio; la pantalla de la hora la sustituye, como la de las fotos en Recolectado.

Cita: B → `vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md` (rama `reporte-cliente/lavandi`), hallazgo A2: "Aceptar" cambia el pedido al primer toque; C → C-263 (`vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md`): "3. si fixea"

#### Scenario: pedidos-lavanderia-E08 — Pedido ya respondido
- **DADO** un pedido que la lavandería ya aceptó o ya rechazó
- **CUANDO** intenta aceptarlo o rechazarlo otra vez
- **ENTONCES** el servidor rechaza la acción
- **Y** el pedido no cambia

#### Scenario: pedidos-lavanderia-E09 — Pedido de otra lavandería
- **DADO** un pedido hecho a otra lavandería
- **CUANDO** la lavandería intenta aceptarlo o rechazarlo
- **ENTONCES** el servidor rechaza la acción sin revelar los datos del pedido
- **Y** el pedido no cambia

Criterio: SEG-3

#### Scenario: pedidos-lavanderia-E10 — Pedido que la lavandería no responde
- **DADO** un pedido confirmado que la lavandería no ha respondido
- **CUANDO** se cumple el plazo para responder que se fije
- **ENTONCES** el pedido sigue la regla que se fije: vence, pasa a otra lavandería o se cancela con reembolso

SIN RESPUESTA — bloquea: pedidos-lavanderia-E10 (BR-26; DD-103)

#### Scenario: pedidos-lavanderia-E11 — Pedido que llega con la lavandería cerrada
- **DADO** una lavandería fuera de su horario de atención
- **CUANDO** le llega un pedido de noche
- **ENTONCES** la lavandería lo acepta o lo rechaza en el momento que fije el cliente: al abrir o antes de la
  recolección

SIN RESPUESTA — bloquea: pedidos-lavanderia-E11 (DD-078, pregunta 4)

### Requirement: El día y la hora en que estará lista la ropa
Al aceptar un pedido, la lavandería DEBE (MUST) decir el día y la hora en que estará lista la ropa. Sin ese dato, el
servidor NO DEBE (MUST NOT) aceptarlo. La lavandería DEBE (MUST) verlos en su lista de pedidos.

Cita: Orden de Cambio 3, punto I (`vault/cliente/ordenes-de-cambio/2026-12-28-oc-borrador-hora-en-que-estara-lista-la-ropa.md`),
**SIN FIRMAR** al 2026-12-30. Se construyó antes de la firma por la excepción de C-370, y su PR se abre por C-372.

No entran, como dice su punto II: la hora de llegada a la casa, la hora en que empieza el lavado, cambiarla después de
aceptar, avisos nuevos al teléfono ni sanciones por atraso.

#### Scenario: pedidos-lavanderia-E24 — Acepta con el día y la hora
- **DADO** un pedido confirmado que espera la respuesta de la lavandería
- **CUANDO** la lavandería elige el día y la hora en que estará lista la ropa y toca "Aceptar pedido"
- **ENTONCES** el servidor guarda juntos el estado aceptado y ese día y esa hora, en la hora de la plaza
- **Y** la app vuelve a la lista, con el pedido aceptado y su hora

#### Scenario: pedidos-lavanderia-E25 — Sin el día y la hora no se acepta
- **DADO** un pedido confirmado que espera la respuesta de la lavandería
- **CUANDO** falta el día o la hora
- **ENTONCES** la app no deja tocar el botón, que dice "Elige el día y la hora"
- **Y** el servidor rechaza la petición, como la de una app sin actualizar, y el pedido no cambia

#### Scenario: pedidos-lavanderia-E26 — Solo vale una hora posible
- **DADO** un pedido confirmado que espera la respuesta de la lavandería
- **CUANDO** la hora ya pasó, no es posterior a la ventana de recolección o está más lejos que el último día permitido
- **ENTONCES** el servidor la rechaza, dice por qué y el pedido no cambia
- **Y** la app solo ofrece horas en punto que valen, desde la primera y hasta el último día que le dice el servidor

PROVISIONAL, de Claude: la Orden de Cambio no dice cada cuánto se elige la hora ni hasta qué día. La app ofrece horas en
punto y el tope son siete días después de la recolección (`pedidos.dias_para_estar_lista`). Lo confirma EL CLIENTE
(DD-151).

#### Scenario: pedidos-lavanderia-E27 — La hora no cambia después de aceptar
- **DADO** un pedido que la lavandería ya aceptó con su hora
- **CUANDO** intenta aceptarlo otra vez con otra hora
- **ENTONCES** el servidor responde que ya fue respondido y conserva la primera

#### Scenario: pedidos-lavanderia-E28 — La lista muestra la hora prometida
- **DADO** una lavandería con pedidos aceptados
- **CUANDO** abre su lista de pedidos
- **ENTONCES** cada uno dice "Lista para el <día>, <hora>"
- **Y** el que espera su respuesta, y el que se aceptó antes de este cambio, no dicen nada

### Requirement: Rechazar un pedido con motivo
La lavandería DEBE (MUST) poder rechazar un pedido confirmado que espera su respuesta solo si escribe un motivo. El
servidor DEBE (MUST) guardar el motivo y la hora con el pedido, y rechazar la acción si llega sin motivo.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2` ("Aceptar o rechazar con motivo")

#### Scenario: pedidos-lavanderia-E12 — La lavandería rechaza con motivo
- **DADO** un pedido confirmado que espera la respuesta de la lavandería
- **CUANDO** la lavandería toca Rechazar, escribe el motivo y confirma
- **ENTONCES** el servidor guarda el pedido como rechazado, con el motivo y la hora
- **Y** el pedido sale de su lista de pedidos activos

Criterio: A43-6

#### Scenario: pedidos-lavanderia-E13 — Sin motivo no hay rechazo
- **DADO** la pantalla de rechazo de un pedido que espera respuesta
- **CUANDO** el motivo está vacío
- **ENTONCES** la app no deja confirmar el rechazo
- **Y** si la petición llega al servidor sin motivo, el servidor la rechaza y el pedido no cambia

#### Scenario: pedidos-lavanderia-E14 — El pedido y el cobro después del rechazo
- **DADO** un pedido pagado que la lavandería rechazó
- **CUANDO** el servidor registra el rechazo
- **ENTONCES** el pedido termina `rechazado` y se le devuelve a su dueño todo lo que pagó, por la pasarela, al mismo
  medio (pago-E25), y su dueño ve el rechazo con su motivo y la devolución (estados-E19)

Lectura provisional de DD-103, recomendación de Claude del 2026-12-15 (`openspec/changes/pago/design.md`, decisión 57):
DD-103 sigue abierta. Si EL CLIENTE decide que el pedido pasa a otra lavandería, este escenario cambia.

### Requirement: Sin pago acreditado, el pedido no llega a la lavandería
El servidor DEBE (MUST) entregarle a la lavandería solo pedidos cuyo pago ya confirmó la pasarela. Un pedido que se creó al aceptar el resumen y todavía no tiene su pago acreditado, o cuyo pago venció o falló, NO DEBE (MUST NOT) aparecer en su lista ni poder aceptarse o rechazarse, porque sin pago no hay recolección.

Cita: A → `NSV-2026-001-v8.pdf:16-17:ANEXO A, Sección A.3, Módulo A #9, #10 y #11` (resumen, pago y confirmación con folio, en ese orden; el orden apoya la regla, no la dice) · C → C-188 (Arthur) y C-197 (Nadir), que son la regla; D → `ADR-0016` (`pedidos.confirmado_en` se llena cuando la pasarela confirma el pago)

#### Scenario: pedidos-lavanderia-E17 — Un pedido sin pago acreditado no aparece en la lista
- **DADO** una lavandería con un pedido confirmado, con su pago acreditado, y otro creado al aceptar el resumen cuyo
  pago la pasarela todavía no confirma
- **CUANDO** pide su lista de pedidos activos
- **ENTONCES** recibe solo el pedido con el pago acreditado

#### Scenario: pedidos-lavanderia-E18 — Un pedido sin pago acreditado no se acepta ni se rechaza
- **DADO** un pedido hecho a la lavandería cuyo pago la pasarela no ha confirmado
- **CUANDO** la lavandería intenta aceptarlo o rechazarlo
- **ENTONCES** el servidor rechaza la acción sin revelar los datos del pedido
- **Y** el pedido no cambia y no se agrega ningún evento a su historial

### Requirement: Aviso de pedido nuevo a la lavandería
La API DEBE (MUST) avisar por FCM a la lavandería de cada pedido nuevo que le llegue, en los términos que fije DD-054,
y el aviso recibido con la app abierta DEBE (MUST) provocar una consulta inmediata de la lista.

Cita: D → `ADR-0008` (aviso a la lavandería de un pedido nuevo, "si se aprueba DD-054"); D → `ADR-0007` (el aviso con
la app abierta provoca una consulta); A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Servicios externos` (avisos con
"el servicio gratuito de Google")

#### Scenario: pedidos-lavanderia-E15 — Pedido nuevo con la app cerrada
- **DADO** una lavandería con la app cerrada y los avisos permitidos
- **CUANDO** le llega un pedido nuevo
- **ENTONCES** recibe un aviso en el teléfono
- **Y** al tocarlo, la app abre su lista de pedidos con el pedido nuevo

SIN RESPUESTA — bloquea: pedidos-lavanderia-E15 (DD-054; en iPhone, además, DD-069 y DD-017)

#### Scenario: pedidos-lavanderia-E16 — Pedido nuevo con la app abierta
- **DADO** una lavandería con su pantalla de pedidos abierta
- **CUANDO** llega el aviso de un pedido nuevo
- **ENTONCES** la app consulta la lista en ese momento, sin esperar los 30 segundos

SIN RESPUESTA — bloquea: pedidos-lavanderia-E16 (DD-054)

### Requirement: Los pedidos de la lavandería se leen bien en tableta y en celular

La app DEBE (MUST) acomodar al ancho de la pantalla los pedidos activos de la lavandería y las pantallas que salen de
ellos: el rechazo, la asignación y la recolección. En una pantalla de 600 dp de ancho o más, la de una tableta, los
pedidos activos DEBEN (MUST) ir en dos columnas; el rechazo y la recolección DEBEN (MUST) poner la tarjeta del pedido
de un lado y lo que se llena del otro; y la asignación DEBE (MUST) ir en una columna centrada de 640 dp como máximo. En
una pantalla más angosta, la de un celular, todo DEBE (MUST) quedar en una columna, como antes. Solo cambia la
presentación: las tarjetas, los datos y los botones son los mismos.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B #2 y #3) · C → C-314 y C-318 (decisiones 3 y 6 del acta del 2026-12-19): legible en tableta Android y adaptado al celular, sin declarar iPad mientras DD-157 siga abierta

#### Scenario: pedidos-lavanderia-E20 — Los pedidos activos en tableta

- **DADO** una lavandería con tres pedidos activos, en una pantalla de 800 dp de ancho
- **CUANDO** abre sus pedidos
- **ENTONCES** las tarjetas van en dos columnas, cada una con sus mismos datos y botones
- **Y** el rechazo pone la tarjeta del pedido junto al motivo, la recolección junto a sus fotos, y la asignación va en
  una columna centrada de 640 dp como máximo

Criterio: A43-6

#### Scenario: pedidos-lavanderia-E21 — Los pedidos activos en celular

- **DADO** la misma lavandería, en una pantalla de 390 dp de ancho
- **CUANDO** abre sus pedidos, el rechazo o la recolección
- **ENTONCES** todo va en una columna, como antes

Criterio: A43-6

#### Scenario: pedidos-lavanderia-E22 — La API da los pedidos rechazados y los cancelados

- **DADO** una lavandería que rechazó un pedido y otro que su dueño canceló
- **CUANDO** consulta sus pedidos cerrados
- **ENTONCES** recibe los suyos, del último al primero, con su estado y sin botones ni datos del cliente
- **Y** no recibe los de otra lavandería

C → C-327

#### Scenario: pedidos-lavanderia-E23 — Los filtros de los pedidos y su orden

- **DADO** una lavandería con pedidos por aceptar, sin repartidor, en proceso, rechazados y cancelados
- **CUANDO** abre sus pedidos
- **ENTONCES** ve primero los que esperan su respuesta, del último que llegó al primero; después los que no tienen
  repartidor y los que están en proceso, de la recolección más próxima a la más lejana
- **Y** los filtros Todos, Nuevos, Falta repartidor, En proceso, Rechazados y Cancelados dicen cuántos hay y muestran los
  suyos; los rechazados y los cancelados solo salen en su filtro

C → C-327 y C-328
