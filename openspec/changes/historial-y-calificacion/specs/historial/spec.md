## ADDED Requirements

### Requirement: Lista de pedidos del usuario
La app DEBE (MUST) mostrar al usuario la lista de sus pedidos, cada uno con su folio, su fecha, su lavandería y su estado, y la API DEBE (MUST) entregarle solo los pedidos que él hizo. Un pedido que espera su pago aparece sin folio, "Por pagar", para pagarlo desde la lista (pago-E31, C-296).

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo A #11, #12 y #13) y `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Separación por tipo de usuario)

#### Scenario: historial-E01 — El usuario ve la lista de sus pedidos
- **DADO** un usuario con tres pedidos: uno en proceso y dos entregados
- **CUANDO** abre su historial de pedidos
- **ENTONCES** ve los tres pedidos
- **Y** cada uno muestra su folio, su fecha, su lavandería y su estado

Criterio: A43-6

#### Scenario: historial-E02 — No aparecen pedidos de otro usuario
- **DADO** dos usuarios, cada uno con sus propios pedidos
- **CUANDO** el primero pide su historial a la API
- **ENTONCES** la respuesta solo trae los pedidos del primero
- **Y** ningún pedido del segundo usuario aparece en ella

Criterio: SEG-3

### Requirement: Filtro por fecha del historial
La app DEBE (MUST) dejar al usuario filtrar su historial por un rango de fechas. La fecha que se filtra DEBE (MUST) ser la fecha del pedido que muestra su resumen.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo A #13, "filtro por fecha") y `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3` (Módulo A #9, "fecha")

#### Scenario: historial-E03 — El filtro deja solo los pedidos del rango
- **DADO** un usuario con pedidos del 3, del 10 y del 20 de marzo
- **CUANDO** filtra su historial del 10 al 20 de marzo
- **ENTONCES** ve los pedidos del 10 y del 20 de marzo
- **Y** no ve el del 3 de marzo

#### Scenario: historial-E04 — Un rango sin pedidos
- **DADO** un usuario sin pedidos en abril
- **CUANDO** filtra su historial del 1 al 30 de abril
- **ENTONCES** la lista queda vacía
- **Y** la app le dice que no hay pedidos en esas fechas

### Requirement: Repetir un pedido desde el historial
La app DEBE (MUST) ofrecer en el historial la opción de repetir un pedido que ya terminó. Repetir DEBE (MUST) armar un pedido nuevo con la misma lavandería, el mismo servicio, las mismas prendas y piezas, los kilos de otras prendas y las mismas direcciones, solo con lo que sigue valiendo hoy, y DEBE (MUST) seguir el recorrido del Módulo A: una ventana nueva, el resumen con los precios de hoy y el pago. Repetir NO DEBE (MUST NOT) crear ni cobrar nada por sí solo. Lo que ya no se puede copiar DEBE (MUST) decirse.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo A #13, "opción de repetir pedido"); D → design.md, "Repetir un pedido" (decisiones 20 a 26), lectura provisional de DD-107 (BR-25)

Implementación provisional del 2026-12-15, recomendación de Claude; DD-107 sigue abierta: qué se copia y desde qué estados lo puede cambiar EL CLIENTE, y entonces estos escenarios entran como `MODIFIED`.

#### Scenario: historial-E05 — El usuario repite un pedido entregado
- **DADO** un pedido del usuario en estado Entregado, cuya lavandería sigue recibiendo pedidos, con su servicio, sus prendas, sus kilos de otras prendas y una dirección que sigue en la zona de servicio de la lavandería
- **CUANDO** el usuario elige "Repetir pedido" en su historial
- **ENTONCES** la app abre el paso del servicio de un pedido nuevo con la misma lavandería, el mismo servicio, las mismas prendas y piezas, los mismos kilos de otras prendas y la misma recogida y entrega ya elegidas, y sin ventana
- **Y** el pedido nuevo sigue el recorrido del Módulo A: la persona elige una fecha y una hora, revisa el resumen y paga; hasta el resumen no se crea ningún pedido ni se cobra nada

Criterio: A43-6

#### Scenario: historial-E19 — Lo que ya no se ofrece se avisa y no se copia
- **DADO** un pedido entregado con una prenda que ya salió del catálogo, o con un servicio que la lavandería ya no ofrece
- **CUANDO** el usuario lo repite
- **ENTONCES** la prenda no se copia y la app dice cuál y cuántas piezas eran; las demás prendas sí se copian (C-298 y C-299)
- **Y** el servicio que ya no se ofrece no viene elegido: la app lo dice y la persona elige otro

#### Scenario: historial-E20 — Una dirección que ya no sirve se pide de nuevo
- **DADO** un pedido entregado cuya recogida o entrega ya se borró o ya no está en la zona de servicio de la plaza de la lavandería
- **CUANDO** el usuario lo repite
- **ENTONCES** esa dirección no viene elegida en el paso de la dirección, y la app dice por qué y ofrece buscar otra lavandería
- **Y** la que sigue sirviendo sí viene elegida; si el pedido se entregó en otra dirección, la entrega se pide aparte

#### Scenario: historial-E21 — La lavandería que ya no recibe pedidos
- **DADO** un pedido entregado cuya lavandería está suspendida, dada de baja o en una plaza que ya no opera
- **CUANDO** el usuario lo repite
- **ENTONCES** la app dice que esa lavandería ya no recibe pedidos y ofrece elegir otra
- **Y** no empieza ningún pedido

#### Scenario: historial-E22 — El precio es el de hoy
- **DADO** un pedido entregado y, después, un cambio en el precio por kilo de su lavandería o en el precio de una prenda de la libreta
- **CUANDO** el usuario lo repite y acepta el resumen
- **ENTONCES** el precio estimado del paso del servicio, del resumen y del pedido nuevo es el de hoy, no el del pedido original
- **Y** el pedido original no cambia

Criterio: A43-6

#### Scenario: historial-E23 — Solo el dueño repite un pedido que ya terminó
- **DADO** un pedido del usuario en Entregado, Cancelado o Rechazado, otro que espera su pago o sigue en curso, y uno de otra cuenta
- **CUANDO** el usuario ve su historial o pide repetirlos a la API
- **ENTONCES** el historial ofrece "Repetir pedido" solo en el que ya terminó, y la API responde 409 en el que no ha terminado
- **Y** el de otra cuenta responde igual que uno que no existe

Criterio: SEG-3

#### Scenario: historial-E24 — En qué va cada pedido, desde la lista
- **DADO** un usuario con un pedido en curso y otro entregado
- **CUANDO** abre "Mis pedidos"
- **ENTONCES** el pedido en curso lleva la barra de los cinco estados, con el nombre de cada uno y la palomita en
  los cumplidos, y la frase del actual
- **Y** el entregado, el cancelado, el rechazado y el que espera su pago van sin barra
- **Y** la lista se consulta cada 30 segundos mientras se ve; si una consulta no llega, se queda la que había

C → C-329

### Requirement: Calificación del servicio de 1 a 5 estrellas
La app DEBE (MUST) dejar al usuario calificar el servicio de su pedido con 1 a 5 estrellas y un comentario opcional. La API DEBE (MUST) rechazar cualquier otro valor y cualquier pedido que no sea del usuario.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo A #14) y `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Separación por tipo de usuario)

#### Scenario: historial-E06 — Califica sin comentario
- **DADO** un pedido del usuario en estado Entregado y sin calificar
- **CUANDO** lo califica con 4 estrellas y sin comentario
- **ENTONCES** la calificación queda guardada con 4 estrellas y sin comentario
- **Y** el historial muestra que ese pedido ya está calificado

Criterio: A43-6

#### Scenario: historial-E07 — Califica con comentario
- **DADO** un pedido del usuario en estado Entregado y sin calificar
- **CUANDO** lo califica con 5 estrellas y escribe un comentario
- **ENTONCES** la calificación queda guardada con 5 estrellas y con el comentario tal como lo escribió

#### Scenario: historial-E08 — Una calificación fuera de la escala se rechaza
- **DADO** un pedido del usuario en estado Entregado y sin calificar
- **CUANDO** se envía una calificación con 0 estrellas, con 6 o sin estrellas
- **ENTONCES** la API la rechaza
- **Y** no se guarda ninguna calificación para ese pedido

#### Scenario: historial-E09 — No se califica el pedido de otro usuario
- **DADO** un pedido Entregado que pertenece a otro usuario
- **CUANDO** el usuario intenta calificarlo
- **ENTONCES** la API lo rechaza
- **Y** no se guarda ninguna calificación

Criterio: SEG-3

#### Scenario: historial-E10 — Cuándo y hasta cuándo se califica
- **DADO** un pedido del usuario que todavía no está Entregado, o uno que ya calificó
- **CUANDO** intenta calificarlo
- **ENTONCES** se aplica la regla que fije la respuesta pendiente

SIN RESPUESTA — bloquea: historial-E10 (BR-25: desde qué estado y hasta cuándo se puede calificar, y si una calificación enviada se puede cambiar; DD-107)

### Requirement: La calificación llega a quien la recibe
La calificación DEBE (MUST) quedar ligada al pedido de modo que la lavandería y el repartidor de ese pedido puedan mostrarla como "calificación recibida". El usuario DEBE (MUST) poder calificar a los dos, cada uno aparte: el servicio, que es la calificación de la lavandería, y el repartidor que le entregó el pedido.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo A #14 y Módulo B #4) y `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #4); C → C-200 (`vault/meta/actas/acta-2026-11-20-decisiones-de-maquetas.md`), que responde DD-052: "Dos como P1", la lavandería y el repartidor

#### Scenario: historial-E11 — A quién califica el usuario
- **DADO** un pedido Entregado que atendieron una lavandería y un repartidor, y que entregó ese repartidor
- **CUANDO** el usuario abre su calificación
- **ENTONCES** la pantalla pide dos calificaciones, la del servicio y la de quien recogió y entregó su ropa, cada una opcional y con al menos una
- **Y** cada una llega a quien la recibe: la del servicio a la lavandería y la otra al repartidor; calificar una no califica la otra

Desbloqueado el 2026-12-15 con C-200. Falta asentar DD-052 con EL CLIENTE (`vault/meta/deuda-de-decision.md`).

### Requirement: Cada calificación es de la lavandería o del repartidor del pedido
Cada calificación DEBE (MUST) quedar ligada a su pedido y a exactamente uno de los dos que lo atendieron: la lavandería o el repartidor de ese pedido. La base DEBE (MUST) rechazar una calificación con los dos o con ninguno, y un pedido DEBE (MUST) tener a lo más una calificación por cada calificado. La calificación del servicio del Módulo A #14 se guarda como calificación de la lavandería del pedido; la del repartidor, como calificación del repartidor que lo entregó (C-200).

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3` (Módulo A #5, calificación y reseñas de la lavandería), `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo A #14 y Módulo B #4) y `NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3` (Módulo C #4); D → ADR-0016 (tabla `calificaciones`)

#### Scenario: historial-E12 — La calificación del servicio queda con la lavandería del pedido
- **DADO** un pedido Entregado del usuario, atendido por la lavandería L
- **CUANDO** el usuario lo califica con 4 estrellas
- **ENTONCES** la calificación queda guardada con el pedido y con la lavandería L
- **Y** no queda ligada a ningún repartidor

Criterio: A43-6

#### Scenario: historial-E13 — La base rechaza una calificación con los dos calificados o con ninguno
- **DADO** un pedido Entregado con su lavandería y su repartidor
- **CUANDO** se intenta guardar una calificación ligada a los dos a la vez, una sin ninguno, o una segunda calificación de la misma lavandería para el mismo pedido
- **ENTONCES** la base de datos rechaza la fila, aunque el código no lo haya validado

#### Scenario: historial-E14 — El usuario califica también al repartidor
- **DADO** un pedido Entregado que entregó su repartidor
- **CUANDO** el usuario califica al repartidor con 1 a 5 estrellas y un comentario opcional
- **ENTONCES** la calificación queda como otra fila, con el pedido, su plaza, la cuenta del usuario y el repartidor, sin lavandería
- **Y** el repartidor la ve en su historial como calificación recibida (Módulo C #4), sin quién la dio

Criterio: A43-6

Desbloqueado el 2026-12-15 con C-200.

#### Scenario: historial-E15 — Al repartidor se le califica una sola vez por pedido
- **DADO** un pedido cuyo repartidor ya calificó el usuario
- **CUANDO** intenta calificarlo otra vez, con las mismas estrellas o con otras
- **ENTONCES** la API lo rechaza y no se guarda nada
- **Y** la primera calificación queda como estaba, y la base rechaza una segunda fila del mismo repartidor para el mismo pedido

Es la lectura provisional de BR-25 de la del servicio (design.md, decisión 6): si una calificación se cambia lo fija DD-107.

#### Scenario: historial-E16 — Sin repartidor que lo entregara, no se ofrece
- **DADO** un pedido que todavía no está Entregado, o uno Entregado sin repartidor, o cuyo paso a Entregado no marcó su repartidor
- **CUANDO** el usuario ve su historial o intenta calificar al repartidor
- **ENTONCES** la app no le ofrece calificar al repartidor de ese pedido
- **Y** la API lo rechaza sin guardar nada; la calificación del servicio sigue igual

#### Scenario: historial-E17 — Solo el dueño del pedido califica a su repartidor
- **DADO** un pedido Entregado de otro usuario, o una cuenta que no es de usuario, como la de la lavandería del pedido o la del propio repartidor
- **CUANDO** intenta calificar al repartidor de ese pedido
- **ENTONCES** la API lo rechaza: el pedido ajeno responde igual que uno que no existe, y la otra cuenta no tiene acceso
- **Y** no se guarda ninguna calificación

Criterio: SEG-3

#### Scenario: historial-E18 — La calificación del repartidor no cuenta para la lavandería
- **DADO** un pedido en que el usuario calificó el servicio con 5 estrellas y al repartidor con 1
- **CUANDO** la lavandería ve su perfil, sus estadísticas y su historial
- **ENTONCES** su promedio, su número de calificaciones, sus reseñas y la calificación del pedido cuentan solo la del servicio
- **Y** el promedio del repartidor cuenta solo las suyas: lo ve él en sus estadísticas y la administración en su ficha y en el panel
