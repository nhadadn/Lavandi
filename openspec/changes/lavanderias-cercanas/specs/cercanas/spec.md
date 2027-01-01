## ADDED Requirements

### Requirement: Mapa nativo de cada plataforma

La app DEBE (MUST) mostrar las lavanderías en el mapa nativo de cada plataforma: el de Apple en iPhone y el de Google
en Android. La llave de Google Maps sale de la configuración del entorno, nunca del código.

Cita: A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`; D → ADR-0009 y ADR-0012

#### Scenario: cercanas-E01 — En iPhone, el mapa de Apple

- **DADO** la app en un iPhone
- **CUANDO** se abre la pantalla principal
- **ENTONCES** el mapa es el de Apple, porque el componente de mapa no fija proveedor

#### Scenario: cercanas-E02 — En Android, el mapa de Google con la llave de la configuración

- **DADO** la app en un teléfono Android
- **CUANDO** se abre la pantalla principal
- **ENTONCES** el mapa es el de Google
- **Y** la llave de Google Maps sale de la configuración del entorno, no de un literal en el código

### Requirement: Ubicación solo mientras se usa la app

La app DEBE (MUST) pedir la ubicación del teléfono solo mientras está abierta, con un texto que diga para qué se usa,
y no declarar ubicación en segundo plano. La usa para buscar las lavanderías cercanas.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #3` y `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`

#### Scenario: cercanas-E03 — El permiso es solo mientras se usa

- **DADO** la primera vez que la persona abre la pantalla principal
- **CUANDO** la app pide la ubicación
- **ENTONCES** pide el permiso de uso mientras la app está abierta, con el texto que dice para qué se usa
- **Y** la configuración de la app no declara ubicación en segundo plano, ni en iPhone ni en Android

#### Scenario: cercanas-E04 — Con permiso, la consulta usa la ubicación del teléfono

- **DADO** que la persona dio el permiso
- **CUANDO** se abre la pantalla principal
- **ENTONCES** la app consulta las lavanderías con la ubicación actual del teléfono
- **Y** centra el mapa en ella

#### Scenario: cercanas-E05 — Sin permiso de ubicación

- **DADO** que la persona negó el permiso de ubicación
- **CUANDO** abre la pantalla principal
- **ENTONCES** la app consulta con el punto de referencia que fije DD-083 (por ejemplo, el centro de una plaza o una
  dirección escrita) y no deja el mapa en blanco

SIN RESPUESTA — bloquea: cercanas-E05 (DD-083)

### Requirement: Lavanderías cercanas activas

El servidor DEBE (MUST) devolver, para un punto, las lavanderías activas de la plaza activa cuya zona activa contiene
el punto, cada una con su distancia en línea recta calculada en la base, y decir si el punto está en la zona de
servicio. Suspendida o dada de baja no es activa. Solo responde con sesión iniciada.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #3`, `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1` y `NSV-2026-001-v8.pdf:4:Cláusula I`; C → C-293; D → ADR-0003, ADR-0004 y ADR-0009

#### Scenario: cercanas-E06 — Cada lavandería trae su distancia en línea recta

- **DADO** lavanderías de prueba activas en una plaza activa
- **CUANDO** la app consulta con un punto
- **ENTONCES** cada lavandería devuelta trae su distancia en línea recta desde ese punto, calculada en la base
- **Y** la consulta no llama a ningún servicio externo de rutas ni de mapas

#### Scenario: cercanas-E07 — Suspendida, dada de baja o de una plaza no activa, no aparece

- **DADO** una lavandería suspendida, una dada de baja y una de una plaza que no está activa, las tres cerca del punto
- **CUANDO** la app consulta con ese punto
- **ENTONCES** ninguna de las tres aparece

#### Scenario: cercanas-E08 — El límite de cercanía

- **DADO** dos plazas activas con zonas contiguas, y un punto en la zona de una de ellas
- **CUANDO** la app consulta con ese punto
- **ENTONCES** solo aparecen las lavanderías activas de la plaza cuya zona contiene el punto, también las de otra zona
  de esa misma plaza
- **Y** no aparece la de la otra plaza, aunque esté más cerca
- **Y** si la configuración trae un radio en metros, tampoco aparece una de la plaza más lejos que ese radio; con la
  distancia máxima de la app (cercanas-E16), rige la menor de las dos
- **Y** el radio es un dato de configuración, no un número en el código; vacío, no hay radio

La forma por zona es provisional: la propuso Claude y la aceptó Arthur al ver en Torreón una lavandería de Durango a
212.9 km (C-293, `vault/meta/actas/acta-2026-12-13-cuentas-de-google-y-stripe.md`). No lleva ningún número: el radio en kilómetros sigue en DD-083,
que responde EL CLIENTE vía Nadir, y se deja como configuración vacía (`servidor/config/cercanas.php`).

SIN RESPUESTA — bloquea: el valor del radio de cercanía y si la forma por zona se queda (DD-083).

#### Scenario: cercanas-E09 — El resto de la definición de "activa"

- **DADO** una lavandería que no está suspendida ni dada de baja, pero no cumple el resto de la definición de "activa"
  que fije DD-083 (por ejemplo, aprobación u horario cargado)
- **CUANDO** la app consulta con un punto cercano a ella
- **ENTONCES** esa lavandería no aparece

SIN RESPUESTA — bloquea: cercanas-E09 (DD-083)

#### Scenario: cercanas-E10 — Sin sesión no hay consulta

- **DADO** una petición sin sesión iniciada
- **CUANDO** pide lavanderías cercanas
- **ENTONCES** el servidor la rechaza sin devolver lavanderías

#### Scenario: cercanas-E11 — Un punto sin lavanderías alrededor

- **DADO** un punto donde no hay lavanderías activas, por ejemplo en Monterrey, donde la app se puede descargar pero no
  se opera
- **CUANDO** la app consulta con ese punto
- **ENTONCES** la respuesta es una lista vacía, sin error

#### Scenario: cercanas-E23 — Un punto fuera de toda zona de servicio

- **DADO** un punto que no cae en ninguna zona activa de una plaza activa: fuera de toda zona, en una zona que no está
  activa o en la de una plaza que no está activa
- **Y** una lavandería activa a 1 km del punto, ya dentro de una zona
- **CUANDO** la app consulta con ese punto, con filtros o sin ellos
- **ENTONCES** la respuesta es una lista vacía, sin error
- **Y** dice que el punto está fuera de la zona de servicio (`en_zona_de_servicio` en `false`), un campo nuevo que una
  app anterior puede no leer sin romperse

#### Scenario: cercanas-E24 — En la zona de servicio, sin lavanderías activas

- **DADO** un punto en la zona activa de una plaza activa cuyas lavanderías están suspendidas o pendientes
- **CUANDO** la app consulta con ese punto
- **ENTONCES** la respuesta es una lista vacía, sin error
- **Y** dice que el punto sí está en la zona de servicio (`en_zona_de_servicio` en `true`)

### Requirement: Pantalla principal con el mapa de lavanderías

La app DEBE (MUST) pintar en el mapa un pin por cada lavandería que devuelve la consulta, mostrar su tarjeta al
tocarlo y abrir su perfil desde la tarjeta. Si no hay lavanderías cercanas, lo dice con texto.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #3 y #5` y `NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.3`

#### Scenario: cercanas-E12 — Del pin al perfil

- **DADO** que la consulta devuelve tres lavanderías de prueba
- **CUANDO** se pinta la pantalla principal
- **ENTONCES** hay tres pines, cada uno en la ubicación de su lavandería
- **Y** cada lavandería tiene su tarjeta, con su nombre, su distancia y su calificación; al tocar un pin se elige la suya
- **Y** al tocar la tarjeta se abre el perfil de esa lavandería

Criterio: A43-2 (tramo "elegir lavandería"), A43-6 (F-A03)

#### Scenario: cercanas-E27 — El mapa encuadra a la persona y sus lavanderías más cercanas, con su nombre

- **DADO** que la consulta devuelve lavanderías para el punto de la persona
- **CUANDO** se pinta el mapa de la pantalla principal, el nativo o el alterno
- **ENTONCES** el mapa encuadra el punto de la persona y sus lavanderías más cercanas, por su distancia, tantas como diga
  la configuración de la app (`EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR`; vacía, cinco), sin que haya que alejarlo
- **Y** vuelve a encuadrar solo si cambian las lavanderías que entran; sin lavanderías, se queda alrededor de la persona
- **Y** el pin que se toca dice el nombre de su lavandería: el nativo en su globo, el alterno en un letrero encima,
  y la lavandería elegida se distingue; los demás pines no llevan letrero, para que no se encimen, y el lector de
  pantalla dice el nombre de cada uno

D → `design.md`, decisión 11 (P11 de la auditoría del 2026-12-15; E12 de la prueba como cliente nuevo)

#### Scenario: cercanas-E28 — El pedido en curso, las tarjetas y la barra inferior en la pantalla principal

- **DADO** una persona con un pedido en curso y lavanderías cerca
- **CUANDO** abre la pantalla principal
- **ENTONCES** ve su pedido en curso más reciente con la barra de los cinco estados, que abre su seguimiento, y si tiene
  más, un enlace a "Mis pedidos"
- **Y** "Centrar el mapa", o regresar a la pantalla, vuelve a encuadrar a la persona y sus lavanderías
- **Y** la barra inferior abre Inicio, Pedidos, Ayuda y Perfil, y dice en cuál está; "Cerrar sesión" está en el perfil

C → C-329; composición de `mocks/Lavandi - Propuesta 04/Usuario/android/a03-principal-mapa.png`

#### Scenario: cercanas-E29 — La foto de la lavandería en su tarjeta

- **DADO** lavanderías activas, unas con fotos y otras sin ellas
- **CUANDO** la app consulta las cercanas
- **ENTONCES** el servidor da de cada una su foto principal, la primera en su orden, con una dirección firmada que vence, o
  nada si no tiene, sin una consulta más por lavandería
- **Y** la tarjeta de la pantalla principal muestra esa foto; sin foto, o si no carga, un dibujo con el color de la marca
- **Y** el lector de pantalla lee el nombre, la distancia y la calificación juntos, y salta la foto

C → C-362. La foto en la tarjeta es la que DD-135, punto 2, dejaba para cuando el perfil tuviera fotos. La lista "Elige tu
lavandería" sigue sin foto.

#### Scenario: cercanas-E30 — El pedido en curso manda y el mapa llega hasta arriba

- **DADO** una persona con un pedido en curso
- **CUANDO** abre la pantalla principal
- **ENTONCES** en la tarjeta del pedido lo más grande es su estado, con su color y su frase; el folio y la lavandería van en
  chico, y la barra de avance no repite los nombres
- **Y** el mapa empieza en la orilla de arriba, y la hoja se encima en su final sin tapar el crédito del mapa ni los pines

C → C-362.

#### Scenario: cercanas-E13 — El estado de disponibilidad en la tarjeta

- **DADO** una lavandería de la consulta
- **CUANDO** se pinta su tarjeta
- **ENTONCES** la tarjeta muestra su estado de disponibilidad con texto y con color (componente 1 de
  `vault/design-system/componentes.md`)

SIN RESPUESTA — bloquea: cercanas-E13 (DD-083, DD-078)

#### Scenario: cercanas-E14 — No hay lavanderías cercanas

- **DADO** que la consulta devuelve una lista vacía, con el punto fuera de la zona de servicio o sin que el servidor lo
  diga
- **CUANDO** se pinta la pantalla principal, o la lista que abre "Pedido nuevo"
- **ENTONCES** la app dice con texto que no hay servicio cerca todavía ("No hay servicio cerca de ti todavía."), en
  lugar de dejar un mapa vacío sin explicación
- **Y** la lista que abre "Pedido nuevo" no ofrece filtros ni "Quitar filtros", porque fuera de la zona no hay nada que
  filtrar

Lo pidió Arthur: en Torreón, sin lavanderías, "debería ser algo como 'no hay servicios cerca de ti'" (C-293).

#### Scenario: cercanas-E26 — En la zona, todavía sin lavanderías

- **DADO** que la consulta devuelve una lista vacía con el punto en la zona de servicio
- **CUANDO** se pinta la pantalla principal, o la lista que abre "Pedido nuevo" sin filtros
- **ENTONCES** la app dice con otro texto que aún no hay lavanderías en la zona ("Aún no hay lavanderías en tu
  zona."), distinto del de fuera de zona
- **Y** con filtros elegidos, la lista dice que ninguna coincide y deja quitarlos, como en cercanas-E21

### Requirement: Acceso rápido a pedido nuevo

La pantalla principal DEBE (MUST) tener un acceso rápido a pedido nuevo que empiece por elegir la lavandería, primer
paso del recorrido del pedido.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #3` y `NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.3`

#### Scenario: cercanas-E15 — "Pedido nuevo" lleva a elegir lavandería

- **DADO** la pantalla principal con lavanderías cercanas
- **CUANDO** la persona toca "Pedido nuevo"
- **ENTONCES** se abre la lista de lavanderías cercanas para elegir una

Criterio: A43-2 (tramo "elegir lavandería")

### Requirement: Filtros en el servidor

El servidor DEBE (MUST) filtrar la consulta por distancia máxima en línea recta, por calificación promedio mínima y
por disponibilidad, y combinar los filtros que se pidan.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #4`; D → ADR-0004 y ADR-0009

#### Scenario: cercanas-E16 — Filtro por distancia máxima

- **DADO** lavanderías de prueba activas a 1, 3 y 6 km en línea recta de un punto
- **CUANDO** la app consulta con ese punto y una distancia máxima de 3 km
- **ENTONCES** el servidor devuelve solo las de 1 y 3 km

#### Scenario: cercanas-E17 — Filtro por calificación mínima

- **DADO** lavanderías de prueba activas con calificación promedio de 3.5, 4.2 y 4.8
- **CUANDO** la app consulta con una calificación mínima de 4
- **ENTONCES** el servidor devuelve solo las de 4.2 y 4.8

#### Scenario: cercanas-E18 — Los filtros se combinan

- **DADO** lavanderías de prueba activas que cumplen solo la distancia, solo la calificación, las dos o ninguna
- **CUANDO** la app consulta con distancia máxima y calificación mínima a la vez
- **ENTONCES** el servidor devuelve solo las que cumplen las dos

#### Scenario: cercanas-E19 — Filtro por disponibilidad

- **DADO** lavanderías de prueba activas, unas disponibles y otras no según la definición de DD-083
- **CUANDO** la app consulta con el filtro de disponibilidad (`disponible=1`)
- **ENTONCES** el servidor devuelve solo las disponibles
- **Y** se combina con la distancia y la calificación, como cercanas-E18
- **Y** en "Elige tu lavandería" la app lo ofrece como "Disponibilidad", con la opción "Con horario para recoger", que se
  quita al volver a tocarla y con "Quitar filtros"

Lectura provisional de DD-083, recomendación de Claude; la DD sigue abierta: una lavandería está disponible si la
agenda le ofrece al menos una hora de recolección que la persona podría elegir ahora, en el plazo de su plaza
(anticipación mínima y días hacia adelante de `parametros_plaza`) y, si `servidor/config/cercanas.php` trae un
horizonte en horas (`CERCANAS_DISPONIBILIDAD_HORAS`, vacío), que empiece dentro de él. Una plaza sin su agenda
configurada no tiene ninguna disponible. El cupo por hora (DD-099) y los festivos y el horario de noche (DD-078) no
entran todavía: si cambian la agenda, cambian este filtro sin tocarlo.

#### Scenario: cercanas-E20 — El orden por defecto

- **DADO** varias lavanderías de prueba activas en la consulta
- **CUANDO** la app consulta sin pedir un orden
- **ENTONCES** el servidor las devuelve en el orden por defecto que fije DD-083

SIN RESPUESTA — bloquea: cercanas-E20 (DD-083)

### Requirement: Pantalla de filtros

La app DEBE (MUST) ofrecer los filtros de distancia y de calificación con los cortes que vengan de la configuración, no
escritos en la pantalla, y decir con texto cuándo ninguna lavandería coincide.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #4`

#### Scenario: cercanas-E21 — Elegir filtros y quitarlos

- **DADO** cortes de distancia y de calificación en la configuración de prueba
- **CUANDO** la persona elige un corte de cada uno
- **ENTONCES** la lista muestra solo las lavanderías que el servidor devuelve con esos dos filtros
- **Y** si no queda ninguna, la app lo dice y deja quitar los filtros

Criterio: A43-6 (F-A04). Los valores de los cortes son configuración y los fija DD-083; no bloquean el código.

### Requirement: Datos de prueba fuera de producción

El sembrado de plazas, lavanderías y calificaciones de prueba de este hito DEBE (MUST) correr solo en local y en
prueba, nunca en producción.

Cita: D → ADR-0012

#### Scenario: cercanas-E22 — En producción no se siembra nada de prueba

- **DADO** el servidor configurado como entorno de producción
- **CUANDO** se corre el sembrado de la base
- **ENTONCES** no se crea ninguna plaza, lavandería ni calificación de prueba, tampoco las de La Laguna (cercanas-E25)

#### Scenario: cercanas-E25 — Lavanderías de prueba en La Laguna

- **DADO** el sembrado de la base en local o en prueba
- **CUANDO** termina
- **ENTONCES** existe la plaza de prueba La Laguna, activa, en la hora de `America/Monterrey`, con la agenda de prueba y
  una zona que cubre las manchas urbanas de Torreón y Matamoros, en Coahuila, y de Gómez Palacio y Lerdo, en Durango
- **Y** tiene cuatro lavanderías de prueba activas, dos en Torreón en rumbos distintos, una en Gómez Palacio y una en
  Matamoros, con servicios, el horario de prueba, fotos de prueba y, en local, su cuenta de socio lavandería
- **Y** desde un punto de Torreón, Gómez Palacio, Lerdo o Matamoros la consulta ve solo esas cuatro, y desde Durango
  solo las de Durango
- **Y** cada una ofrece ventanas de recolección en la hora de la plaza y acepta un pedido desde una dirección de
  Torreón

Lo pidió Arthur: "después simulamos lavanderías ya en La Laguna, porque sí vendría a haber en Torreón, Matamoros y
también en Gómez Palacio" (C-293). Son tan ficticias como las de Durango y no son el territorio inicial (DD-093,
DD-094). La zona horaria es grado E: `zone1970.tab` de la base IANA (github.com/eggert/tz), consultada el 2026-12-14,
SIN VERIFICAR.
