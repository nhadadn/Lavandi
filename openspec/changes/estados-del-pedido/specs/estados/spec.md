## ADDED Requirements

### Requirement: Los cinco estados que ve el usuario

El seguimiento del pedido DEBE (MUST) darle al usuario, en la api y en la app, los cinco estados del contrato, con esos nombres y en este orden: Confirmado, Recolectado, En proceso, Listo y Entregado. El pedido entra al flujo en Confirmado cuando la pasarela confirma su pago (C-188); antes de eso está en un estado interno, que fija la máquina de estados (DD-123) y que no es uno de los cinco. Mientras el pedido siga en el flujo, el usuario ve siempre uno de los cinco como estado actual, con su nombre escrito, y ningún nombre que no esté entre ellos.

Cita: A → `NSV-2026-001-v8.pdf:16-17:ANEXO A, Sección A.3` (Módulo A, numerales 10, 11 y 12); D → ADR-0016 (`pedidos.confirmado_en` se llena cuando la pasarela confirma el pago)

#### Scenario: estados-E01 — La api entrega el pedido recién confirmado en Confirmado

- **DADO** un pedido cuyo pago acaba de confirmar la pasarela, con su folio (Módulo A, numerales 10 y 11)
- **CUANDO** el usuario consulta ese pedido a la api
- **ENTONCES** la api responde "Confirmado" como estado actual
- **Y** entrega los cinco estados en el orden del contrato

#### Scenario: estados-E02 — La pantalla de seguimiento muestra los cinco estados

- **DADO** un pedido del usuario en cualquiera de los cinco estados, de Confirmado a Entregado
- **CUANDO** el usuario abre el seguimiento de ese pedido en la app
- **ENTONCES** ve el estado actual con su nombre escrito, los anteriores como cumplidos y los siguientes como pendientes
- **Y** no ve ningún nombre de estado fuera de los cinco

#### Scenario: estados-E24 — Cada estado cumplido lleva su hora

- **DADO** un pedido del usuario que ya pasó por uno o más de los cinco estados
- **CUANDO** el usuario consulta el pedido o abre su seguimiento
- **ENTONCES** cada estado cumplido, y el actual, trae la hora en que el pedido llegó a él, en la hora de la plaza
- **Y** los estados pendientes no traen hora
- **Y** la hora lleva su día cuando no es de hoy en la plaza: "Ayer, 01:45" o "3 de diciembre, 09:30"; la de hoy va
  sola (2026-12-15, grado D: `design.md`, decisión del 2026-12-15)

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3`, Módulo A #12 · C → decisión 25 del acta del 2026-11-20 (DD-135,
punto 4, por delegación C-236)

### Requirement: Los botones de la lavandería

La app de la lavandería DEBE (MUST) ofrecer, sobre cada pedido que aceptó, los botones Recolectado, En proceso, Listo y En proceso de entrega, en ese orden. Solo se puede tocar el botón del paso siguiente, y la api DEBE (MUST) rechazar un cambio que salte un paso o que regrese a uno anterior.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B, numerales 2 y 3)

#### Scenario: estados-E03 — La lavandería marca Recolectado

- **DADO** un pedido en Confirmado que la lavandería aceptó
- **CUANDO** la lavandería marca "Recolectado"
- **ENTONCES** la api guarda el pedido en Recolectado

#### Scenario: estados-E04 — La lavandería avanza en el orden del contrato

- **DADO** un pedido aceptado por la lavandería, en Recolectado
- **CUANDO** la lavandería marca, uno tras otro, "En proceso", "Listo" y "En proceso de entrega"
- **ENTONCES** la api guarda cada cambio en ese orden
- **Y** el pedido queda en En proceso de entrega

#### Scenario: estados-E05 — La api rechaza un salto o un regreso

- **DADO** un pedido aceptado por la lavandería, en Recolectado
- **CUANDO** la lavandería intenta marcarlo "Listo" sin pasar por "En proceso", o regresarlo a Confirmado
- **ENTONCES** la api rechaza el cambio
- **Y** el pedido sigue en Recolectado

#### Scenario: estados-E06 — La app de la lavandería ofrece solo el paso siguiente

- **DADO** un pedido aceptado, en En proceso, en la app de la lavandería
- **CUANDO** la lavandería abre ese pedido
- **ENTONCES** el único botón que puede tocar es "Listo"

### Requirement: La lavandería toma fotos al marcar Recolectado
Al marcar Recolectado, la lavandería DEBE (MUST) tomar al menos una foto de lo que recolecta, solo con la cámara, como el repartidor (repartidor-E32 a E36). El pedido DEBE (MUST) pasar a Recolectado solo cuando el servidor guardó esas fotos en almacenamiento privado, ligadas al pedido, en la misma operación; sin ellas, la API DEBE (MUST) rechazar el cambio.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B #3, el botón Recolectado) y `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Almacenamiento de imágenes, "las evidencias de entrega"); C → C-263 (Arthur, `vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md`), que con C-257 cierra DD-110; D → `ADR-0006`

El botón es del contrato; la foto, no: la regla es de Arthur (C-263), grado C. Es el hallazgo A1 de la auditoría de la app (`vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md`, rama `reporte-cliente/lavandi`).

#### Scenario: estados-E25 — La lavandería toma fotos y el pedido pasa a Recolectado
- **DADO** un pedido que la lavandería aceptó, con Recolectado como paso siguiente
- **CUANDO** toca "Marcar como recolectado", toma de una al máximo de fotos solo con la cámara y toca Terminar
- **ENTONCES** la app sube las fotos, comprimidas, y el servidor las guarda en el almacenamiento privado, ligadas al pedido como evidencia de recolección, con quién las tomó y cuándo, y sin URL pública
- **Y** en la misma operación el pedido pasa a Recolectado; si algo falla, el pedido no cambia y las fotos se quedan en la pantalla

#### Scenario: estados-E26 — Sin una foto válida, el servidor no acepta el Recolectado de la lavandería
- **DADO** un pedido que la lavandería aceptó, en Aceptado
- **CUANDO** se manda Recolectado sin fotos, con más fotos que el máximo, o con un archivo que no es imagen o que pesa más que el máximo
- **ENTONCES** la API lo rechaza con 422
- **Y** el pedido sigue en Aceptado, sin evento nuevo, y no queda ningún archivo ni evidencia

### Requirement: Los botones de la lavandería dicen la acción y piden confirmación
En la tarjeta del pedido, los botones En proceso, Listo y En proceso de entrega DEBEN (MUST) decir la acción y pedir confirmación, con el folio del pedido, antes de mandar el cambio; con "Cancelar", el pedido no cambia. Recolectado no la pide aparte: abre la pantalla de sus fotos (estados-E25).

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B #3); B → `vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md` (rama `reporte-cliente/lavandi`), hallazgo A2: los botones cambian el pedido al primer toque, sin confirmación, y dicen el estado, no la acción; C → C-263 (`vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md`): "3. si fixea"

#### Scenario: estados-E27 — Los botones de la lavandería, con la acción y su confirmación
- **DADO** un pedido aceptado de la lavandería, en En proceso
- **CUANDO** toca "Marcar como listo"
- **ENTONCES** la app pregunta "¿Marcar el pedido <folio> como listo?" y solo manda el cambio si lo confirma
- **Y** con "Cancelar" no manda nada y el pedido sigue en En proceso

### Requirement: Solo quien tiene el pedido lo mueve o lo consulta

La api DEBE (MUST) aceptar un cambio de estado solo de quien tiene el pedido: en este cambio, la lavandería que lo aceptó; el repartidor asignado entra con el cambio `repartidor`. Ni otra lavandería ni el usuario pueden mover el pedido, y la lavandería no mueve un pedido que todavía no acepta o que rechazó. Cada usuario consulta solo el estado de sus propios pedidos.

Cita: A → `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Separación por tipo de usuario) y `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B, numeral 2)

#### Scenario: estados-E07 — Otra lavandería no puede mover el pedido

- **DADO** un pedido aceptado por la lavandería A
- **CUANDO** la lavandería B, de la misma plaza o de otra, intenta marcarlo "Recolectado"
- **ENTONCES** la api rechaza el cambio sin devolver datos del pedido
- **Y** el estado no cambia

Criterio: SEG-3

#### Scenario: estados-E08 — El usuario no cambia el estado de su pedido

- **DADO** un pedido del usuario en Confirmado
- **CUANDO** el usuario intenta cambiar su estado por la api
- **ENTONCES** la api rechaza el cambio
- **Y** el estado no cambia

#### Scenario: estados-E09 — La lavandería no mueve un pedido que no aceptó o que rechazó

- **DADO** un pedido que la lavandería todavía no acepta, u otro que rechazó
- **CUANDO** la lavandería intenta marcarlo "Recolectado"
- **ENTONCES** la api rechaza el cambio
- **Y** el estado no cambia

#### Scenario: estados-E10 — Un usuario no consulta el pedido de otro

- **DADO** dos usuarios con un pedido cada uno
- **CUANDO** uno de ellos consulta a la api el pedido del otro
- **ENTONCES** la api no devuelve ningún dato de ese pedido

Criterio: SEG-3

### Requirement: Sin pago acreditado, la lavandería no ve ni mueve el pedido

La api DEBE (MUST) dejar fuera del alcance de la lavandería un pedido cuyo pago la pasarela no ha confirmado: no se lo devuelve, no le deja moverlo y no lo pasa a Recolectado, porque sin pago no hay recolección. La regla no depende del nombre del estado interno en que el pedido espera su pago (DD-123), sino de que su pago no esté acreditado. Al repartidor se le aplica la misma regla en el cambio `repartidor`.

Cita: A → `NSV-2026-001-v8.pdf:16-17:ANEXO A, Sección A.3` (Módulo A, numerales 9, 10 y 11: resumen, pago y confirmación con folio, en ese orden; el orden apoya la regla, no la dice) · C → C-188 (Arthur) y C-197 (Nadir), que son la regla; D → ADR-0016 (`pedidos.confirmado_en` se llena cuando la pasarela confirma el pago)

#### Scenario: estados-E23 — La lavandería no recibe ni mueve un pedido sin pago

- **DADO** un pedido hecho a la lavandería al aceptar el resumen, cuyo pago la pasarela todavía no confirma
- **CUANDO** la lavandería lo consulta o intenta marcarlo "Recolectado"
- **ENTONCES** la api rechaza la petición sin devolver datos del pedido
- **Y** el estado del pedido no cambia y no se agrega ningún evento a `pedido_eventos`

### Requirement: Correspondencia entre los botones de la lavandería y los estados del usuario

La api DEBE (MUST) traducir cada botón de la lavandería al estado que ve el usuario. Recolectado, En proceso y Listo se ven con el mismo nombre. Lo que ve el usuario cuando la lavandería marca En proceso de entrega, y si la lavandería puede marcar Entregado, no lo dice el contrato: esos escenarios se escriben y quedan bloqueados hasta que se decida.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo A, numeral 12, y Módulo B, numeral 3)

#### Scenario: estados-E11 — Los botones con el mismo nombre se ven igual

- **DADO** un pedido aceptado por la lavandería
- **CUANDO** la lavandería marca "Recolectado", "En proceso" o "Listo"
- **ENTONCES** la siguiente consulta del usuario a la api devuelve ese mismo estado

Criterio: A43-3

#### Scenario: estados-E12 — Lo que ve el usuario con "En proceso de entrega"

- **DADO** un pedido en Listo
- **CUANDO** la lavandería marca "En proceso de entrega"
- **ENTONCES** el usuario ve el estado de los cinco que corresponda, según se decida

SIN RESPUESTA — bloquea: estados-E12 (DD-022, DD-011)

#### Scenario: estados-E13 — La lavandería marca Entregado

- **DADO** un pedido en En proceso de entrega que entrega la propia lavandería
- **CUANDO** la ropa llega al usuario
- **ENTONCES** el pedido pasa a Entregado y el usuario lo ve así

SIN RESPUESTA — bloquea: estados-E13 (DD-022). Los botones del Módulo B terminan en "En proceso de entrega"; "Entregado" solo aparece entre los botones del repartidor.

### Requirement: Historial de cada cambio de estado

La api DEBE (MUST) guardar cada cambio de estado de un pedido como un evento nuevo en `pedido_eventos`, con el estado nuevo, la hora del cambio y quién lo hizo; el estado anterior de cada cambio es el del evento previo del mismo pedido. Los cambios anteriores no se borran ni se sobrescriben, y la base DEBE (MUST) rechazar editar o borrar un evento.

Cita: A → `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3` (Base de datos: "pedidos, pagos e historial completo"); D → ADR-0016, regla 6

#### Scenario: estados-E14 — Cada cambio queda en el historial

- **DADO** un pedido que la lavandería pasó de Confirmado a Recolectado y luego a En proceso
- **CUANDO** se consulta el historial de ese pedido en `pedido_eventos`
- **ENTONCES** hay un evento por cada uno de esos dos cambios, en orden, después de los eventos anteriores del pedido
- **Y** cada uno lleva el estado nuevo, su hora y la cuenta de la lavandería que lo hizo, y su estado anterior es el del evento previo
- **Y** la base de datos rechaza editar o borrar cualquiera de ellos (modelo-E12)

### Requirement: El cambio se ve en 60 segundos o menos

Con el seguimiento del pedido abierto, la app DEBE (MUST) consultar el estado a la api cada 30 segundos, para que un cambio que haga la lavandería o el repartidor se vea en la app del usuario en 60 segundos o menos. La consulta corre solo mientras esa pantalla está visible, y al volver a ella consulta de inmediato.

Cita: A → `NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.3`; D → ADR-0007

#### Scenario: estados-E15 — La pantalla consulta cada 30 segundos

- **DADO** el seguimiento de un pedido abierto en la app, con el pedido en Confirmado
- **CUANDO** pasan 30 segundos y la api ya responde "Recolectado"
- **ENTONCES** la app vuelve a consultar el estado
- **Y** muestra "Recolectado" sin que el usuario toque nada

Criterio: A43-3

#### Scenario: estados-E16 — La consulta corre solo con la pantalla visible

- **DADO** el seguimiento de un pedido abierto en la app
- **CUANDO** el usuario sale de esa pantalla o manda la app al fondo
- **ENTONCES** la app deja de consultar el estado
- **Y** al volver al seguimiento consulta de inmediato

#### Scenario: estados-E17 — En un teléfono Android, el cambio aparece en 60 segundos o menos

- **DADO** la app del usuario abierta en el seguimiento de un pedido en Confirmado, en un teléfono Android
- **CUANDO** la lavandería marca "Recolectado"
- **ENTONCES** "Recolectado" aparece en la pantalla del usuario en 60 segundos o menos, sin que toque nada

Criterio: A43-3

#### Scenario: estados-E18 — En un iPhone, el cambio aparece en 60 segundos o menos

- **DADO** la app del usuario abierta en el seguimiento de un pedido en Confirmado, en un iPhone
- **CUANDO** la lavandería marca "Recolectado"
- **ENTONCES** "Recolectado" aparece en la pantalla del usuario en 60 segundos o menos, sin que toque nada

Criterio: A43-3

SIN RESPUESTA — bloquea: estados-E18 (DD-069)

### Requirement: Pedido rechazado o cancelado

La api DEBE (MUST) distinguir un pedido rechazado por la lavandería, o uno cancelado, de los cinco estados del flujo, porque el contrato los trata aparte: la lavandería rechaza con motivo, el resumen muestra una política de cancelación y los indicadores cuentan los pedidos cancelados. Qué ve el usuario y qué pasa después con el pedido no lo dice el contrato.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B, numeral 2), `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3` (Módulo A, numeral 9) y `NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5`

#### Scenario: estados-E19 — Lo que ve el usuario si la lavandería rechaza su pedido

- **DADO** un pedido pagado en Confirmado
- **CUANDO** la lavandería lo rechaza con su motivo (cambio `pedidos-de-la-lavanderia`)
- **ENTONCES** la api lo entrega fuera de los cinco: `estado.codigo` `rechazado`, `estado.nombre` "Rechazado" y
  `estado.visible_usuario` falso, con `rechazo` (el motivo de la lavandería y la hora) y la devolución de su pago
  (`reembolso`, pago-E25)
- **Y** la app dice que la lavandería no pudo tomarlo, con su motivo y cómo va la devolución, sin estado actual en el
  seguimiento ni "Cancelar pedido"; "Mis pedidos" lo nombra, como el cancelado

Lectura provisional de DD-103, recomendación de Claude del 2026-12-15 (`openspec/changes/pago/design.md`, decisiones 57
y 61): DD-103 sigue abierta. Si un rechazado cuenta como cancelado en los indicadores, y si sale del monitoreo, es parte
de DD-103 y no cambia aquí.

#### Scenario: estados-E20 — Lo que ve el usuario si su pedido se cancela

- **DADO** un pedido que su dueño canceló a tiempo (estados-E28)
- **CUANDO** el usuario lo consulta o abre su detalle
- **ENTONCES** la api lo entrega fuera de los cinco: `estado.codigo` `cancelado`, `estado.nombre` "Cancelado" y
  `estado.visible_usuario` falso, con `cancelado_en` y la devolución de su pago (`reembolso`)
- **Y** la app dice que el pedido está cancelado y cómo va la devolución
- **Y** el seguimiento muestra solo los estados que sí ocurrieron, como cumplidos y con su hora, y al final "Cancelado"
  como el estado actual, con la hora de `cancelado_en` en la de la plaza; ninguno dice "Pendiente" (2026-12-15, grado D:
  `design.md`, decisión del 2026-12-15; antes decía "sin estado actual en el seguimiento")
- **Y** el pedido cuenta como cancelado: sale de los pedidos activos de la lavandería, del repartidor y del monitoreo

Cita: C → C-259 y C-289 (DD-016 cerrada) · D → ADR-0021, adenda del 2026-12-14 (el estado `cancelado`, fuera de los
cinco, en la banda de excepción de C-201)

### Requirement: Cancelar el pedido antes de la recolección

El usuario DEBE (MUST) poder cancelar su pedido pagado hasta 30 minutos antes del inicio de la ventana de recolección
que eligió, con el reembolso de lo que pagó (pago-E16). Pasado ese límite, la app NO DEBE (MUST NOT) ofrecer la
cancelación. El servidor DEBE (MUST) revisar el estado y el límite con su propia hora, sin fiarse de la app, y la hora
límite que muestra va en la hora de la plaza. Solo el dueño del pedido lo cancela.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3` (Módulo A #9: el resumen muestra la "política de
cancelación") y `NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5` (los indicadores cuentan los pedidos cancelados) · C →
C-259 (hasta 30 minutos antes de la recolección, con reembolso; pasados, "ya no se recupera el dinero y se pierde ese
servicio") y C-289 (los 30 minutos cuentan antes del inicio de la ventana elegida; el reembolso, por Stripe al mismo
medio), en `vault/meta/actas/acta-2026-12-07-stripe-y-papeles.md` y
`vault/meta/actas/acta-2026-12-13-cuentas-de-google-y-stripe.md` (rama `reporte-cliente/lavandi`) · D → ADR-0021,
adenda del 2026-12-14

#### Scenario: estados-E28 — Cancelar antes del límite

- **DADO** un pedido pagado del usuario en Confirmado, lo haya aceptado la lavandería o no, con su ventana de recolección
- **CUANDO** el usuario lo cancela a más tardar 30 minutos antes del inicio de esa ventana
- **ENTONCES** el pedido queda `cancelado`, con `cancelado_en` y su evento en el historial con la cuenta del usuario, en
  una sola transacción
- **Y** su cobro se reembolsa completo (pago-E16)

#### Scenario: estados-E29 — Después del límite ya no se cancela

- **DADO** un pedido pagado del usuario en Confirmado
- **CUANDO** pide cancelarlo cuando faltan menos de 30 minutos para el inicio de su ventana, o la ventana ya empezó
- **ENTONCES** el servidor responde que ya pasó la hora para cancelarlo, y el pedido, su cobro y su historial no cambian
- **Y** la consulta del pedido dice que ya no se puede cancelar, con la hora límite en la hora de la plaza

#### Scenario: estados-E30 — Ni en otro estado ni de otra cuenta

- **DADO** un pedido recolectado o más adelante, rechazado, ya cancelado o que espera su pago; o un pedido de otra cuenta
- **CUANDO** se pide cancelarlo
- **ENTONCES** el servidor no lo cancela ni reembolsa nada: a su dueño le dice que el pedido ya no se puede cancelar, y a
  otra cuenta le responde que no existe, sin ningún dato

#### Scenario: estados-E31 — "Cancelar pedido" en el detalle, con la regla

- **DADO** el detalle de un pedido que el servidor dice que se puede cancelar
- **CUANDO** el usuario toca "Cancelar pedido"
- **ENTONCES** la app le pide confirmarlo con la regla en palabras llanas: hasta qué día y hora puede cancelar y que se
  le devuelve su pago al mismo medio con que pagó
- **Y** al confirmar, manda la cancelación y muestra el pedido cancelado; si el servidor ya no la acepta, dice por qué

#### Scenario: estados-E32 — Pasado el límite, la app no ofrece cancelar

- **DADO** el detalle de un pedido en Confirmado que el servidor dice que ya no se puede cancelar porque pasó el límite
- **CUANDO** el usuario lo abre
- **ENTONCES** no ve "Cancelar pedido": ve que ya pasó la hora para cancelarlo y el camino a Ayuda para hablar con
  soporte

Lectura de Claude, por confirmar con Arthur: C-259 dice que, pasados los 30 minutos, "ya no se recupera el dinero y se
pierde ese servicio". Se lee de la forma más prudente: la app ya no ofrece cancelar y el pedido sigue su curso; lo que
quiera hacer la persona lo atiende soporte. No se construye una cancelación tardía sin reembolso. Si Arthur la quiere,
es otro escenario.

### Requirement: Recorrido completo del pedido

El recorrido completo del pedido, desde elegir la lavandería hasta agendar la recolección, pagar y dar seguimiento, DEBE (MUST) poder completarse sin errores que lo impidan, en Android y en iPhone, con el seguimiento hasta el último estado.

Cita: A → `NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.3`

#### Scenario: estados-E21 — El ciclo completo del pedido en el servidor

- **DADO** una lavandería de prueba activa, un usuario y una ventana de recolección libre
- **CUANDO** el usuario elige la lavandería, agenda, paga en el sandbox, la lavandería acepta y el pedido avanza
- **ENTONCES** el usuario ve cada estado, de Confirmado a Entregado, sin errores que lo impidan

Criterio: A43-2

Implementación provisional: el recorrido usa la lectura provisional de DD-012 (se cobra el precio estimado antes de
recolectar), DD-014 (la lavandería asigna a sus repartidores) y DD-022 (el repartidor marca Entregado), que siguen
abiertas. En la integración continua el cobro es el de la pasarela simulada; el de Stripe se comprueba contra su sandbox
con la tarea 3.3 de `pago`. Test: `servidor/tests/Feature/Estados/RecorridoCompletoTest.php`.

#### Scenario: estados-E22 — El recorrido completo en el teléfono

- **DADO** la app instalada en un teléfono Android y en un iPhone, contra el servidor local
- **CUANDO** el usuario elige la lavandería, agenda, paga en el sandbox y sigue su pedido mientras la lavandería lo avanza
- **ENTONCES** el recorrido llega a Entregado sin errores que lo impidan, en las dos plataformas

Criterio: A43-2

SIN RESPUESTA — bloquea: estados-E22 (DD-012; DD-055 y DD-079, por la pantalla de pago, pago-E02; DD-014 y DD-022; DD-069 en iPhone)

### Requirement: El seguimiento como en la presentación

El seguimiento DEBE (MUST) mostrar, arriba de los cinco estados, una barra con un tramo por estado y una frase del
estado actual, y DEBE (MUST) decir hace cuánto se consultó el pedido por última vez y cada cuánto se consulta. La barra
repite lo que dice la lista, así que el lector de pantalla no la lee. Son las piezas de la imagen "Ve en qué va su
pedido" de la presentación para lavanderías socias, que Arthur pidió agregar (C-309).

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3`, Módulo A #12, y `NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.3`
· C → C-309 (`acta-2026-12-18-repartidores-de-la-lavanderia.md`, rama `repartidores-de-la-lavanderia/lavandi`)

#### Scenario: estados-E33 — La barra y la frase del estado actual

- **DADO** un pedido del usuario en uno de los cinco estados
- **CUANDO** el usuario abre su seguimiento
- **ENTONCES** arriba de la lista ve una barra con un tramo por estado: los cumplidos en el color de acción, el actual en el
  color de su estado y los pendientes en gris. Los nombres y las palomitas van en la lista
- **Y** junto a la barra, la frase del estado actual: "Tu pedido está confirmado. Pasaremos por tu ropa en la hora que
  elegiste.", "Ya recogimos tu ropa. Va camino a la lavandería.", "La lavandería está lavando tu ropa.", "Tu ropa está
  lista. Pronto sale a entregarse." o "Entregamos tu ropa. Gracias por tu pedido."
- **Y** el pedido que espera su pago, el rechazado y el cancelado no llevan frase
- **Y** el lector de pantalla no lee la barra: la lista de los cinco ya dice lo mismo

#### Scenario: estados-E36 — El estado se lee de lejos

- **DADO** un pedido del usuario en uno de los cinco estados
- **CUANDO** el usuario abre su seguimiento
- **ENTONCES** el nombre del estado actual es lo más grande de la pantalla, con su color, y la luz de fondo lo toma
- **Y** los cinco estados con su hora van en un panel, "Detalle"
- **Y** la barra inferior está en Pedidos, y tocarla abre "Mis pedidos"
- **Y** el pedido que espera su pago no nombra ningún estado, y la luz es la de la marca

C → C-362. Cambia de estados-E33 los nombres debajo de la barra, que repetían la lista, y el verde de los cumplidos.

#### Scenario: estados-E37 — Cuándo estará lista la ropa

- **DADO** un pedido que la lavandería aceptó con su día y su hora (pedidos-lavanderia-E24)
- **CUANDO** quien lo pidió abre su seguimiento
- **ENTONCES** lee "La lavandería tendrá lista tu ropa el <día> a las <hora>.", en la hora de la plaza
- **Y** deja de decirse cuando el pedido llega a Listo, que ya trae su hora real, o si se cancela
- **Y** si la lavandería todavía no lo acepta, o lo aceptó antes de este cambio, no se dice nada

Cita: Orden de Cambio 3, punto I (`vault/cliente/ordenes-de-cambio/2026-12-28-oc-borrador-hora-en-que-estara-lista-la-ropa.md`),
**SIN FIRMAR** al 2026-12-30. Se construyó antes de la firma por la excepción de C-370, y su PR se abre por C-372.

#### Scenario: estados-E35 — La confirmación, con el diálogo de la app

- **DADO** una acción que pide confirmarse, en cualquier módulo
- **CUANDO** la persona toca su botón
- **ENTONCES** la pregunta sale en un diálogo con la letra, los colores y los botones de la app, no en el del teléfono
- **Y** la acción se hace una sola vez, al tocar su botón; el que quita algo va en rojo
- **Y** "Cancelar", tocar fuera o el "atrás" de Android lo cierran sin hacer nada

C → C-322 (`vault/meta/actas/acta-2026-12-21-repartidores-y-entrada.md`).

#### Scenario: estados-E34 — Hace cuánto se consultó

- **DADO** el seguimiento de un pedido abierto en la app
- **CUANDO** llega la consulta del pedido y pasan los segundos
- **ENTONCES** la tarjeta dice "Actualizado hace 0 s · se consulta cada 30 s", y los segundos cuentan desde la última
  consulta que llegó
- **Y** con cada consulta que llega vuelve a "hace 0 s"
- **Y** si una consulta no llega, sigue contando desde la última que sí llegó; pasado el minuto, en minutos: "hace 1 min"
