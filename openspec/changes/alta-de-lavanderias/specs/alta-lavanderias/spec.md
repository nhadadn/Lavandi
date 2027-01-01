## ADDED Requirements

### Requirement: Registro de la lavandería desde la app
La app DEBE (MUST) permitir que una lavandería envíe su registro con nombre, dirección, foto, servicios, precios y
horario por día de la semana, y el servidor DEBE (MUST) rechazar el registro si falta cualquiera de esos datos.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1`; D → `ADR-0006` (la app comprime la foto antes de
subirla)

#### Scenario: alta-lavanderias-E01 — Registro completo
- **DADO** una cuenta de socio lavandería que todavía no tiene una lavandería registrada
- **CUANDO** envía nombre, dirección, una foto, al menos un servicio con su precio y su horario de cada día de la semana
- **ENTONCES** el servidor guarda la lavandería con esos datos
- **Y** responde con la lavandería registrada

Criterio: A43-6

#### Scenario: alta-lavanderias-E02 — Registro incompleto
- **DADO** una cuenta de socio lavandería que todavía no tiene una lavandería registrada
- **CUANDO** envía el registro sin alguno de los datos: nombre, dirección, foto, servicios con su precio u horario
- **ENTONCES** el servidor rechaza el registro y señala cada dato que falta
- **Y** no guarda nada

#### Scenario: alta-lavanderias-E03 — Formulario de registro en la app
- **DADO** la pantalla de registro de lavandería
- **CUANDO** la persona llena los datos, toma una foto o la elige de su galería, y envía
- **ENTONCES** la app comprime la foto con los parámetros de configuración y envía el registro
- **Y** si el servidor rechaza un dato, la app lo muestra junto al campo que corresponde

#### Scenario: alta-lavanderias-E04 — Cómo llega la lavandería a su registro
- **DADO** una persona con cuenta de socio lavandería: la creó ella desde la app (E40), o la administración la invitó
  (E32) y fijó su contraseña con el enlace de su correo (E33)
- **CUANDO** inicia sesión en la app con su correo y esa contraseña
- **ENTONCES** la app la lleva a su módulo por su rol y, mientras la cuenta no tenga lavandería, al registro de la
  lavandería (E03)

C-354 cambia C-256: la lavandería también se une desde el registro de la app. Es una lectura
provisional: DD-053 sigue abierta hasta que Nadir lo confirme, y si decide otra entrada cambian E04, E32 a E35, E40 y E41.

### Requirement: El socio lavandería crea su cuenta desde la app
El registro de la app DEBE (MUST) ofrecer "Unir mi lavandería": crea la cuenta con el rol de socio lavandería y abre su
sesión. La lavandería que registre después DEBE (MUST) quedar pendiente hasta que la administración la dé de alta (E11 y
E12).

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1` ("Registro de lavandería"); C → C-354 (cambia
C-256)

#### Scenario: alta-lavanderias-E40 — Unir mi lavandería
- **DADO** una persona sin cuenta en el registro de la app
- **CUANDO** elige "Unir mi lavandería" y manda su nombre, su correo y su contraseña
- **ENTONCES** queda su cuenta con el rol de socio lavandería, sin lavandería, y la app abre el registro de la lavandería
  (E03)
- **Y** la lavandería que registra queda pendiente: no la ve quien pide ni recibe pedidos hasta su alta
- **Y** el servidor ignora un rol o un estado que mande la petición
- **Y** la pantalla dice que la administración revisa el negocio antes de que reciba pedidos

#### Scenario: alta-lavanderias-E41 — Datos que no valen
- **DADO** el registro de "Unir mi lavandería"
- **CUANDO** falta el nombre, el correo o la contraseña, o el correo ya tiene cuenta
- **ENTONCES** el servidor lo rechaza en su campo, sin crear nada ni abrir sesión, y la app muestra el error junto al
  campo con lo escrito
- **Y** pasado el límite de intentos por minuto, responde que hay demasiados intentos, como los demás registros

### Requirement: La dirección del negocio, con ayuda para escribirla
La app DEBE (MUST) ayudar al socio a escribir la dirección de su lavandería, en el registro y en su perfil y horarios, con
la misma ayuda de la dirección del pedido: sugerencias mientras escribe la calle y, con el código postal, sus colonias y su
municipio. La ayuda NO DEBE (MUST NOT) bloquear: sin servicio o sin catálogo, la calle y la colonia se escriben.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1` (la dirección, en el registro) y
`NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #6` ("Edición de información de la lavandería"); C → C-358 (la ayuda
al registrarla y el código postal); D → ADR-0009, adenda del 2026-12-28 (la misma ayuda en el perfil). El contrato pide la
dirección y no dice cómo se captura: la ayuda es decisión técnica.

#### Scenario: alta-lavanderias-E42 — Sugerencias mientras escribe la calle del negocio
- **DADO** una cuenta de socio lavandería que registra su lavandería o la edita
- **CUANDO** escribe al menos tres letras de la calle, deja de escribir un momento y toca una de las sugerencias
- **ENTONCES** la app llena lo que la sugerencia trae de calle, número, colonia, código postal y municipio, con las reglas
  de direcciones-E21 a E23 y E32; lo que no trae queda vacío, también el número que ya estaba escrito
- **Y** la persona completa o corrige cualquiera antes de enviar
- **Y** el servidor da las sugerencias a las cuentas de usuario y de lavandería, y las niega a las de repartidor y de
  administración
- **Y** al guardar, el servidor ubica la dirección como siempre (E09 y E10): el punto de la sugerencia no viaja

#### Scenario: alta-lavanderias-E43 — El código postal da las colonias y el municipio
- **DADO** el catálogo del territorio cargado
- **CUANDO** el socio escribe los cinco números del código postal de su negocio
- **ENTONCES** su municipio queda puesto y sus colonias se ofrecen en una lista, como en direcciones-E19
- **Y** si su colonia no aparece, o el código postal no está en el catálogo, la escribe (direcciones-E20)
- **Y** abrir el perfil no cambia la dirección guardada; escribir otro código postal quita la colonia y el
  municipio que eran del anterior y pone el municipio nuevo (direcciones-E19)
- **Y** la edición de la administración no pide sugerencias ni colonias

### Requirement: Servicios y precio por kilo
El registro DEBE (MUST) indicar cuáles de los tres tipos de servicio del contrato ofrece la lavandería —lavado
estándar, lavado con planchado y lavado en seco— con su precio, y el servidor DEBE (MUST) rechazar cualquier otro tipo
de servicio.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #5 y #6`; A →
`NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1`

#### Scenario: alta-lavanderias-E05 — Precio por kilo del lavado estándar y del lavado con planchado
- **DADO** el registro de una lavandería
- **CUANDO** declara lavado estándar y lavado con planchado, cada uno con su precio por kilo
- **ENTONCES** el servidor guarda cada servicio con su precio por kilo

#### Scenario: alta-lavanderias-E06 — Tipo de servicio fuera de los tres
- **DADO** el registro de una lavandería
- **CUANDO** declara un servicio que no es ninguno de los tres del contrato, por ejemplo lavado de calzado
- **ENTONCES** el servidor rechaza el registro y nombra el servicio no admitido
- **Y** no guarda nada

#### Scenario: alta-lavanderias-E07 — Precio del lavado en seco
- **DADO** el registro de una lavandería que ofrece lavado en seco
- **CUANDO** captura el precio de ese servicio
- **ENTONCES** el servidor lo guarda por kilo, como el lavado estándar y el lavado con planchado
- **Y** el perfil de la lavandería lo muestra con su precio y la unidad "kilo"

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #5` ("precios por kilo") y `#6` (los tres tipos
estándar). La libreta de EL CLIENTE da el lavado en seco por pieza; esa diferencia es la pregunta 6 de la lista para
EL CLIENTE (DD-010, BR-16). Si su respuesta cambia la unidad, cambia este escenario; mientras tanto se sigue el contrato
(`design.md`, «El lavado en seco, por kilo»).

#### Scenario: alta-lavanderias-E08 — Reglas del precio
- **DADO** un precio que la lavandería captura o edita
- **CUANDO** el servidor lo valida
- **ENTONCES** aplica la regla de gobierno del precio que fije DD-010: quién lo fija, si tiene piso y techo, y si
  necesita aprobación

SIN RESPUESTA — bloquea: alta-lavanderias-E08 (DD-010; BR-46)

### Requirement: Plaza de la lavandería según su dirección
El servidor DEBE (MUST) geocodificar una sola vez la dirección de la lavandería, asignarle la plaza de la zona de
servicio que la contiene y rechazar una dirección que quede fuera de las zonas del territorio inicial o que no se pueda
ubicar. Una dirección nueva, editada desde la app o desde el panel, que caiga en la zona de servicio de otra plaza DEBE
(MUST) rechazarse: la lavandería no cambia de plaza.

Cita: A → `NSV-2026-001-v8.pdf:4:Cláusula I` (el alta de socios lavandería se desarrolla exclusivamente para el
TERRITORIO INICIAL); A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #6`; A →
`NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1`; D → `ADR-0004`; D → `ADR-0009` (una geocodificación por
dirección); D → `ADR-0016` (la plaza viaja en las llaves compuestas de sus hijas, modelo-E06)

#### Scenario: alta-lavanderias-E09 — Dirección dentro de una zona de servicio
- **DADO** las zonas de servicio del territorio inicial cargadas
- **CUANDO** la lavandería registra una dirección que cae dentro de una de ellas
- **ENTONCES** el servidor la geocodifica una sola vez y guarda su ubicación
- **Y** la lavandería queda en la plaza de esa zona

#### Scenario: alta-lavanderias-E10 — Dirección fuera de las zonas o que no se puede ubicar
- **DADO** las zonas de servicio del territorio inicial cargadas
- **CUANDO** la lavandería registra una dirección fuera de todas las zonas, o una que la geocodificación no ubica
- **ENTONCES** el servidor rechaza el registro y lo indica en el campo de la dirección
- **Y** no guarda nada

#### Scenario: alta-lavanderias-E25 — Una dirección nueva en otra plaza no cambia la plaza
- **DADO** una lavandería registrada en una plaza
- **CUANDO** cambia su dirección, desde la app o desde el panel, a una que cae en una zona de servicio de otra plaza
- **ENTONCES** el servidor rechaza la edición y lo indica en el campo de la dirección, con el motivo `en_otra_plaza`
- **Y** la lavandería conserva su plaza, su dirección y su ubicación

Criterio: A43-6

### Requirement: Alta de la lavandería desde el panel
El panel web de administración DEBE (MUST) permitir dar de alta una lavandería, y solo una lavandería con alta DEBE
(MUST) aparecer al usuario y recibir pedidos.

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1`; A →
`NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #3` ("lavanderías cercanas activas"); D → `ADR-0003`

#### Scenario: alta-lavanderias-E11 — La administración da de alta una lavandería
- **DADO** una lavandería que envió su registro completo desde la app
- **CUANDO** la administración le da de alta en el panel, con su confirmación
- **ENTONCES** la lavandería queda activa y puede recibir pedidos
- **Y** guarda cuándo tuvo el alta: si después se suspende, al levantar la suspensión vuelve a activa

Desbloqueado el 2026-12-07: la administración gestiona y aprueba a las lavanderías (C-256), y el alta se construye con
el hallazgo A9 de la auditoría (C-263). Cómo obtiene su cuenta el socio sigue en DD-053.

#### Scenario: alta-lavanderias-E12 — Lavandería registrada sin alta
- **DADO** una lavandería registrada a la que la administración no ha dado de alta
- **CUANDO** un usuario busca lavanderías o intenta hacerle un pedido
- **ENTONCES** la lavandería no aparece
- **Y** el servidor no le crea pedidos

Desbloqueado el 2026-12-07 con C-256 y el hallazgo A9 de la auditoría (C-263): el usuario solo ve las activas, y la
revisión es del servidor (`Lavanderia::visiblesParaElUsuario()`), que también usa la creación del pedido.

### Requirement: Edición de la lavandería desde el panel
El panel DEBE (MUST) mostrar las lavanderías con su estado y su plaza, y permitir a la administración editar los datos
de cualquiera de ellas —nombre, dirección, foto, servicios, precios, horario, descripción y fotos— con las mismas
validaciones del registro.

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1` ("edición de socios"); A →
`NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1`; D → `ADR-0003`

#### Scenario: alta-lavanderias-E13 — La administración edita una lavandería
- **DADO** la lista de lavanderías del panel, con su estado y su plaza
- **CUANDO** la administración abre una lavandería, cambia su nombre y su horario, y guarda
- **ENTONCES** el servidor guarda los datos nuevos
- **Y** la lavandería los ve en su perfil de la app

Criterio: A43-6

### Requirement: Suspensión de una lavandería
El panel DEBE (MUST) permitir suspender una lavandería y levantar la suspensión. Mientras está suspendida, la
lavandería NO DEBE (MUST NOT) aparecer al usuario ni recibir pedidos nuevos.

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1` ("suspensión"); A →
`NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #3` ("lavanderías cercanas activas"); D → `ADR-0003`

#### Scenario: alta-lavanderias-E14 — Suspender una lavandería
- **DADO** una lavandería activa
- **CUANDO** la administración la suspende en el panel
- **ENTONCES** la lavandería deja de aparecer en la búsqueda de lavanderías del usuario
- **Y** el servidor rechaza un pedido nuevo para ella

Criterio: A43-6

#### Scenario: alta-lavanderias-E15 — Levantar la suspensión
- **DADO** una lavandería suspendida
- **CUANDO** la administración levanta la suspensión
- **ENTONCES** la lavandería recupera el estado que tenía antes de la suspensión
- **Y** vuelve a recibir pedidos nuevos si ese estado lo permitía

#### Scenario: alta-lavanderias-E16 — Pedidos en curso al suspender o dar de baja
- **DADO** una lavandería con pedidos aceptados que aún no llegan a Entregado
- **CUANDO** la administración la suspende o le da de baja
- **ENTONCES** esos pedidos no se pierden ni cambian de estado: el monitoreo de la administración, en el panel y en la
  app, los marca "Para reasignar"
- **Y** su socio ya no los ve en su app; al levantar la suspensión, los vuelve a ver y dejan de estar para reasignar

Implementación provisional, recomendación de Claude; DD-104 sigue abierta. Si EL CLIENTE decide que se terminan, pasan
a otra lavandería o se cancelan con reembolso, cambia este escenario. Reasignarlos es otra pieza (M8 de la auditoría
del 2026-12-07). Ver `design.md`, «La suspensión y la baja de un socio».

#### Scenario: alta-lavanderias-E36 — El socio de una lavandería suspendida o de baja no entra
- **DADO** el socio de una lavandería activa, con su sesión abierta en la app
- **CUANDO** la administración suspende su lavandería, o le da de baja, en el panel o en la app
- **ENTONCES** su sesión abierta deja de servir, en todos sus teléfonos
- **Y** al intentar entrar, con su correo o con Google, la app le dice por qué no entra: "Tu lavandería está
  suspendida…" o "Tu lavandería está dada de baja."
- **Y** al levantar la suspensión vuelve a entrar con su contraseña

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1` ("Alta, baja, suspensión"). Implementación
provisional, recomendación de Claude; DD-104 sigue abierta. Una cuenta de socio sin lavanderías, recién invitada, o con
una pendiente, sí entra.

#### Scenario: alta-lavanderias-E37 — El socio con otra lavandería activa sigue entrando
- **DADO** un socio con dos lavanderías activas y su sesión abierta
- **CUANDO** la administración suspende una de ellas
- **ENTONCES** su sesión sigue abierta y sigue entrando
- **Y** los pedidos de la suspendida ya no le salen ni los puede mover; los de la activa, sí

Implementación provisional, recomendación de Claude; DD-104 sigue abierta.

### Requirement: Baja de una lavandería
El panel DEBE (MUST) permitir dar de baja una lavandería sin borrar sus datos ni su historial de pedidos. Una
lavandería dada de baja NO DEBE (MUST NOT) aparecer al usuario ni recibir pedidos.

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1` ("baja"); A →
`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Servicios externos` (la base de datos guarda "pedidos, pagos e historial
completo"); D → `ADR-0003`

#### Scenario: alta-lavanderias-E17 — Baja que conserva el historial
- **DADO** una lavandería con pedidos entregados
- **CUANDO** la administración le da de baja en el panel
- **ENTONCES** la lavandería deja de aparecer en la búsqueda y el servidor rechaza pedidos nuevos para ella
- **Y** la lavandería y sus pedidos pasados siguen guardados en la base

Criterio: A43-6

### Requirement: Perfil y horarios desde la app
La app DEBE (MUST) permitir que la lavandería edite su información —nombre, dirección, foto, servicios, precios y
horario— con las mismas validaciones del registro, y el servidor DEBE (MUST) impedir que una lavandería edite la
información o las ventanas de otra.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #6`; A →
`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Medidas de seguridad` (separación por tipo de usuario)

#### Scenario: alta-lavanderias-E18 — La lavandería edita su información
- **DADO** una lavandería registrada
- **CUANDO** cambia su foto y su horario desde la app y guarda
- **ENTONCES** el servidor guarda los datos nuevos, con las validaciones del registro

Criterio: A43-6

#### Scenario: alta-lavanderias-E19 — Pantalla de perfil y horarios
- **DADO** una lavandería registrada
- **CUANDO** abre su pantalla de perfil y horarios
- **ENTONCES** ve su información y sus ventanas de disponibilidad actuales
- **Y** puede editarlas y guardarlas, con cada error del servidor junto a su campo

#### Scenario: alta-lavanderias-E20 — Una lavandería no edita la información de otra
- **DADO** dos lavanderías registradas
- **CUANDO** la primera intenta editar la información o las ventanas de la segunda
- **ENTONCES** el servidor rechaza la petición
- **Y** los datos de la segunda no cambian

Criterio: SEG-3

### Requirement: Descripción y fotos del perfil de la lavandería
La lavandería DEBE (MUST) poder escribir una descripción opcional y mantener varias fotos ordenadas de su perfil desde
Perfil y horarios, y la administración DEBE (MUST) poder hacer lo mismo desde el panel con las mismas reglas. El
registro sigue pidiendo una sola foto.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #5` ("Fotos, descripción"); A →
`NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #6` ("Edición de información de la lavandería"); A →
`NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1` ("edición de socios"); D → `ADR-0006`

#### Scenario: alta-lavanderias-E26 — La lavandería escribe su descripción
- **DADO** una lavandería registrada sin descripción
- **CUANDO** escribe su descripción en Perfil y horarios y guarda
- **ENTONCES** el servidor la guarda
- **Y** el perfil que ve el usuario la muestra (perfil-lavanderia-E01)
- **Y** si la deja vacía, el perfil queda sin descripción

Criterio: A43-6

#### Scenario: alta-lavanderias-E27 — Agregar una foto
- **DADO** una lavandería con menos fotos que el máximo de la configuración
- **CUANDO** agrega una foto, tomada o elegida y comprimida como la del registro (E03), y guarda
- **ENTONCES** la foto queda al final de su orden
- **Y** el perfil del usuario la muestra en ese lugar

Criterio: A43-6

#### Scenario: alta-lavanderias-E28 — Quitar una foto
- **DADO** una lavandería con dos fotos o más
- **CUANDO** quita una y guarda
- **ENTONCES** esa foto deja de estar en su perfil y su archivo se borra del almacenamiento
- **Y** la última foto no se puede quitar, porque el registro pide una (Módulo B #1)

Criterio: A43-6

#### Scenario: alta-lavanderias-E29 — Cambiar el orden
- **DADO** una lavandería con tres fotos
- **CUANDO** pasa la tercera antes de la segunda y guarda
- **ENTONCES** el perfil del usuario las muestra en el orden nuevo
- **Y** la primera es la principal

Criterio: A43-6

#### Scenario: alta-lavanderias-E30 — El máximo de fotos
- **DADO** una lavandería con el máximo de fotos de la configuración
- **CUANDO** intenta agregar otra
- **ENTONCES** la app no ofrece agregarla
- **Y** el servidor rechaza una lista con más fotos que el máximo, con un mensaje que lo dice, y nada cambia

Criterio: A43-6

#### Scenario: alta-lavanderias-E39 — Qué foto pide la app
- **DADO** el registro de la lavandería, que pide una foto, o su perfil, que admite más
- **CUANDO** la persona llega a la sección de las fotos
- **ENTONCES** el registro le dice que se vea la fachada y que en su perfil puede agregar el interior y sus equipos
- **Y** el perfil le sugiere la fachada, el interior y sus equipos
- **Y** solo es una indicación: el registro sigue pidiendo una foto, y ninguna se rechaza por lo que muestra

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B #1, "foto") · C → C-331
Criterio: A43-6

#### Scenario: alta-lavanderias-E31 — El panel edita la descripción y las fotos
- **DADO** una lavandería
- **CUANDO** la administración cambia su descripción o sus fotos desde el panel
- **ENTONCES** se guardan con las reglas de E26 a E30

Criterio: A43-6

### Requirement: Ventanas de disponibilidad
La lavandería DEBE (MUST) poder definir, para cada día de la semana, las ventanas de una hora en que tiene
disponibilidad, y el servidor DEBE (MUST) rechazar una ventana que no dure exactamente una hora.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #6` ("ventanas de disponibilidad"); A →
`NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #7` ("ventanas de 1 hora")

#### Scenario: alta-lavanderias-E21 — La lavandería define sus ventanas
- **DADO** una lavandería registrada
- **CUANDO** marca para los jueves las ventanas de 10:00 a 11:00 y de 11:00 a 12:00, y guarda
- **ENTONCES** el servidor guarda esas dos ventanas para los jueves
- **Y** en la app no las marca hora por hora: elige el jueves entre los siete días, que hay recolección y el rango
  "Desde 10:00" "Hasta 12:00", con "Copiar a todos los días" para repetirlo; la app lo manda en esas dos ventanas de una
  hora, como antes (C-263; hallazgo M15 de la auditoría del 2026-12-07)

Criterio: A43-6

#### Scenario: alta-lavanderias-E22 — Ventana que no dura una hora
- **DADO** una lavandería registrada con ventanas guardadas
- **CUANDO** envía una ventana de 10:00 a 11:30
- **ENTONCES** el servidor la rechaza
- **Y** las ventanas guardadas no cambian

#### Scenario: alta-lavanderias-E23 — Cupo por ventana
- **DADO** una ventana de disponibilidad de la lavandería
- **CUANDO** la lavandería define cuántas recolecciones acepta en ella
- **ENTONCES** el servidor guarda ese cupo
- **Y** la agenda del usuario lo descuenta como fije la respuesta

SIN RESPUESTA — bloquea: alta-lavanderias-E23 (BR-17; DD-099)

#### Scenario: alta-lavanderias-E24 — Ventanas fuera del horario de atención
- **DADO** una lavandería con horario de atención de 9:00 a 18:00
- **CUANDO** define una ventana de disponibilidad fuera de ese horario
- **ENTONCES** el servidor la acepta o la rechaza según la regla de horario y de pedidos de noche que confirme el
  cliente

SIN RESPUESTA — bloquea: alta-lavanderias-E24 (DD-078)

### Requirement: Alta del socio lavandería por la administración
La administración, y solo ella, DEBE (MUST) poder invitar al socio lavandería, desde el panel y desde la
administración en la app: el servidor DEBE (MUST) crear su cuenta con el rol de socio lavandería, sin contraseña, y
mandarle por correo el enlace para fijarla. La lavandería la registra el socio desde la app (E01 y E04).

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1` ("Alta, baja, suspensión y edición de socios."); A
→ `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1`; A → `NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.3` (los
cuatro módulos accesibles); C → C-256 y C-354 (la invitación se conserva junto al registro desde la app); D →
`design.md`, «La invitación del socio»

#### Scenario: alta-lavanderias-E32 — La administración invita al socio
- **DADO** un correo sin cuenta
- **CUANDO** la administración invita al socio con ese correo y, si quiere, su nombre
- **ENTONCES** queda una cuenta con el rol de socio lavandería, ese correo y ese nombre, sin contraseña y sin lavandería
- **Y** sale a ese correo el mensaje de la invitación: que lo dieron de alta como socio lavandería, el enlace para crear
  su contraseña con el plazo de la recuperación, y que después registra su lavandería en la app; el nombre del producto
  sale de la configuración

Criterio: A43-6

#### Scenario: alta-lavanderias-E33 — El socio fija su contraseña y entra
- **DADO** la cuenta que creó la invitación
- **CUANDO** el socio abre el enlace, fija su contraseña en la página de la recuperación e inicia sesión en la app
- **ENTONCES** entra con el rol de socio lavandería y su cuenta no tiene lavandería
- **Y** al registrarla, la lavandería queda pendiente, a nombre de su cuenta, y la administración la ve para darle de
  alta (E11)
- **Y** sin fijar su contraseña, la cuenta no inicia sesión

#### Scenario: alta-lavanderias-E34 — Invitar otra vez, y los correos que no se pueden invitar
- **DADO** una cuenta de socio lavandería con un correo
- **CUANDO** la administración invita otra vez ese correo
- **ENTONCES** no se crea otra cuenta: le vuelve a salir el enlace y, si llegó el nombre, se actualiza
- **Y** el correo de una cuenta de otro rol, o de una cuenta borrada, se rechaza en el campo del correo, sin cambiar nada
  ni mandar correo; también uno vacío o que no es correo, y un nombre de más de 255 caracteres

#### Scenario: alta-lavanderias-E35 — Solo la administración invita
- **DADO** una cuenta de usuario, de socio lavandería o de socio repartidor
- **CUANDO** intenta invitar a un socio, por el panel o por la API
- **ENTONCES** se le rechaza, sin cambiar nada ni mandar correo
- **Y** el registro del usuario y el del repartidor nunca crean una cuenta de socio lavandería (registro-E01); solo lo
  hace "Unir mi lavandería" (E40)

### Requirement: El registro y el perfil de la lavandería se leen bien en tableta y en celular

La app DEBE (MUST) poner el registro de la lavandería y su perfil y horarios, con sus botones, en una columna centrada
de 640 dp como máximo cuando la pantalla mide 600 dp de ancho o más, la de una tableta. En una pantalla más angosta, la
de un celular, DEBEN (MUST) ocupar todo el ancho, como antes. Solo cambia la presentación.

Cita: A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo B #1 y #6) · C → C-314 y C-318 (decisiones 3 y 6 del acta del 2026-12-19): legible en tableta Android y adaptado al celular, sin declarar iPad mientras DD-157 siga abierta

#### Scenario: alta-lavanderias-E38 — El registro y el perfil en tableta y en celular

- **DADO** una pantalla de 800 dp de ancho
- **CUANDO** la lavandería abre su registro o su perfil y horarios
- **ENTONCES** el formulario y su botón van en una columna centrada de 640 dp como máximo
- **Y** en una pantalla de 390 dp ocupan todo el ancho, como antes

Criterio: A43-6
