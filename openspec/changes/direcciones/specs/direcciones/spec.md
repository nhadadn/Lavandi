## ADDED Requirements

### Requirement: Ingreso manual de la dirección

La app DEBE (MUST) dejar escribir la dirección con calle y número, código postal, colonia, municipio y referencias, y la
colonia DEBE (MUST) ser obligatoria. El municipio se elige de la lista del territorio (requisito "El municipio, de la
lista del territorio"). El servidor DEBE (MUST) convertirla en un punto del mapa una sola vez al guardarla, salvo que
traiga el punto de la sugerencia que eligió la persona (direcciones-E22), y no volver a consultarla mientras su punto
tenga 30 días o menos.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; C → C-238 (código postal y municipio de la lista); D → ADR-0009; D → adenda del 2026-11-24 de ADR-0009

#### Scenario: direcciones-E01 — Una dirección escrita se guarda con su punto

- **DADO** un usuario con sesión iniciada
- **CUANDO** escribe calle y número y colonia, elige el municipio de la lista, y guarda
- **ENTONCES** el servidor consulta una vez el servicio de geocodificación, simulado en el test
- **Y** guarda la dirección con el punto que devolvió

Criterio: A43-6

#### Scenario: direcciones-E02 — La colonia es obligatoria

- **DADO** un usuario que escribe una dirección sin colonia
- **CUANDO** intenta guardarla
- **ENTONCES** el servidor la rechaza con un error que nombra el campo
- **Y** la app señala el campo de la colonia y no consulta la geocodificación
- **Y** la pantalla lleva la vista al primer campo con error, en el orden del formulario, y lo enfoca si es de texto;
  si es una lista, como el municipio, solo lo trae a la vista
- **Y** junto al botón de guardar dice qué campos revisar, porque el botón está fijo y los errores pueden quedar fuera de
  la vista
- **Y** pasa igual si escribió un código postal del catálogo y no eligió ni escribió la colonia: la lista ayuda, no la
  llena sola

Decisión: llevar la vista al campo con error lo pidió Arthur Naranjo al probar en su teléfono: "cuando doy guardar se
pone en rojo el input pero debería también redirigirme a ese input que falta o faltan" (C-295).

#### Scenario: direcciones-E03 — La dirección escrita no se encuentra

- **DADO** una dirección escrita que el servicio de geocodificación no encuentra
- **CUANDO** el usuario la guarda
- **ENTONCES** el servidor no le inventa un punto y responde que no la encontró
- **Y** la app le ofrece marcarla en el mapa

#### Scenario: direcciones-E15 — Fuera de producción y sin llave, la geocodificación es de prueba

- **DADO** un entorno que no es producción y que no tiene la llave del servicio de geocodificación
- **CUANDO** el usuario guarda una dirección escrita en el municipio de Durango
- **ENTONCES** el servidor la ubica dentro de la zona de la plaza de prueba de Durango (plazas-E16), siempre en el
  mismo punto para el mismo texto
- **Y** una de Torreón, Gómez Palacio, Lerdo o Matamoros, dentro de la zona de la plaza de prueba de La Laguna
- **Y** una dirección de otro municipio no se encuentra, como en direcciones-E03
- **Y** en producción sin llave, el servidor sigue respondiendo que no pudo buscar la dirección
- **Y** con la llave, en cualquier entorno, se usa el servicio real

Decisión: Claude, por delegación de Arthur (C-236), para probar el pedido completo desde un teléfono o el emulador
mientras no existan las llaves de prueba de Google (DD-072). La Laguna se sumó con C-359. No es el territorio inicial ni un
punto real.

### Requirement: Ingreso desde el mapa

La app DEBE (MUST) dejar marcar la dirección moviendo el mapa bajo un pin, con el mapa de Apple en iPhone y el de
Google en Android. Cuando el pin se asienta, el servidor DEBE (MUST) sugerir las señas que se puedan deducir del punto
(calle, número, colonia, código postal y municipio del catálogo del territorio) y la app DEBE (MUST) llenarlas para que
la persona las revise y las corrija. La sugerencia NO DEBE (MUST NOT) bloquear guardar. El punto marcado DEBE (MUST)
guardarse tal cual, sin geocodificarlo al guardar, y la colonia sigue siendo obligatoria.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; A → `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`; C → C-291 y C-295 (`acta-2026-12-13-cuentas-de-google-y-stripe.md`, en la rama `reporte-cliente/lavandi`); D → ADR-0009, con su adenda del 2026-12-14 sobre la dirección del pin

#### Scenario: direcciones-E04 — Marcar la dirección en el mapa

- **DADO** un usuario que elige "en el mapa" al agregar una dirección
- **CUANDO** deja el pin sobre su puerta, revisa las señas que llenó el pin, escribe la colonia si no vino, y guarda
- **ENTONCES** la dirección se guarda con el punto del pin
- **Y** al guardarla, el servidor no consulta el servicio de geocodificación

Criterio: A43-6

#### Scenario: direcciones-E25 — El pin llena las señas que se pueden deducir del punto

- **DADO** un usuario que marca su dirección en el mapa
- **CUANDO** el pin se asienta, al abrir el mapa o al soltarlo, y pasa un segundo sin moverlo
- **ENTONCES** la app pide al servidor las señas de ese punto, y el servidor las pide al servicio de geocodificación
  inversa, simulado en el test: Google con la llave de Geocoding, y sin ella Nominatim de OpenStreetMap
- **Y** la app llena la calle, el número, la colonia, el código postal y el municipio que vinieron, dice que los llenó y
  que hay que revisarlos, y muestra la atribución de los datos según su fuente
- **Y** mientras la persona arrastra el mapa no se consulta nada, y un punto ya pedido, redondeado a unos 11 m, no se
  vuelve a pedir en esa pantalla
- **Y** pedir las señas no guarda nada, y cada cuenta tiene un límite de consultas por minuto

#### Scenario: direcciones-E26 — Las señas del pin se empatan con el catálogo del territorio

- **DADO** el catálogo del territorio cargado
- **CUANDO** el servicio dice el municipio y el estado del punto
- **ENTONCES** el servidor da el municipio del catálogo solo si el estado y el municipio son del territorio ("Municipio
  de Durango" es Durango; "Coahuila" es Coahuila de Zaragoza)
- **Y** Matamoros, Tamaulipas, o Saltillo, Coahuila, quedan sin municipio, con las demás señas
- **Y** si la colonia coincide con una del catálogo de ese municipio, sale como en el catálogo y, si el servicio no
  trajo el código postal, con el de esa colonia cuando no hay duda; si no coincide, sale como la dio el servicio
- **Y** un código postal que no son cinco números no viaja

#### Scenario: direcciones-E27 — Sin sugerencia, la persona escribe como antes

- **DADO** un servicio de geocodificación inversa que no responde, que no encuentra nada en el punto, que está apagado o
  con el límite de la cuenta pasado
- **CUANDO** el pin se asienta
- **ENTONCES** el servidor responde la sugerencia vacía, sin error, y deja una advertencia en el registro
- **Y** la app no llena nada ni lo dice, y la dirección se guarda con lo que escriba la persona

#### Scenario: direcciones-E28 — El pin manda, y lo que la persona corrige después se respeta hasta que lo mueva

- **DADO** un usuario que escribió señas en "Escribirla", o que ya tenía señas de otro punto
- **CUANDO** pasa al mapa, o mueve el pin, y llega la sugerencia del punto
- **ENTONCES** la sugerencia llena todos los campos de la dirección: lo que no trae queda vacío, para no quedarse con lo
  de otro punto
- **Y** el número interior y las referencias no se tocan
- **Y** lo que la persona escribe, borra o elige después de mover el pin se queda, aunque llegue la sugerencia, hasta
  que vuelva a moverlo
- **Y** al volver al mapa desde "Escribirla", la sugerencia del pin vuelve a llenar, sin otra consulta

Decisión: C-291 pidió que el pin llene la dirección. La regla de cuándo reemplaza lo escrito la pidió Arthur Naranjo el
2026-12-14, con el comportamiento de las apps de viajes y de mapas (C-295).

#### Scenario: direcciones-E29 — Sin llave, OpenStreetMap con su política de uso

- **DADO** un entorno sin la llave de Google Geocoding
- **CUANDO** el servidor pide a Nominatim las señas de un punto
- **ENTONCES** consulta como máximo una vez por segundo en todo el servidor, y si no le llega el turno en dos segundos,
  no consulta
- **Y** se identifica con un User-Agent que sale de la configuración (APP_NAME y APP_URL), nunca de un literal
- **Y** guarda la respuesta por el punto redondeado a cuatro decimales, también cuando no encontró nada, y no vuelve a
  preguntar por él en siete días
- **Y** con `OPENSTREETMAP_ACTIVO=false` no consulta nada, sin otra versión de la app

Cita: E → `https://operations.osmfoundation.org/policies/nominatim/`, consultada el 2026-12-14, `SIN VERIFICAR`

#### Scenario: direcciones-E05 — El mapa es el de cada plataforma

- **DADO** la app en un iPhone y en un teléfono Android
- **CUANDO** el usuario abre el mapa para marcar su dirección
- **ENTONCES** en iPhone se ve el mapa de Apple y en Android el de Google
- **Y** el componente de mapa no fija un proveedor

### Requirement: Direcciones favoritas

El usuario DEBE (MUST) poder guardar una dirección como favorita, con un nombre, y elegirla después de su lista sin
volver a escribirla. Elegir una favorita DEBE (MUST) costar cero consultas de geocodificación mientras su punto tenga 30
días o menos; el que marcó la persona en el mapa no vence.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; D → ADR-0009; D → adenda del 2026-11-24 de ADR-0009

#### Scenario: direcciones-E06 — Guardar una dirección como favorita

- **DADO** un usuario que agrega una dirección y la marca como favorita con el nombre "Casa"
- **CUANDO** la guarda
- **ENTONCES** "Casa" aparece en su lista de direcciones favoritas

Criterio: A43-6

#### Scenario: direcciones-E07 — Elegir una favorita dentro de los 30 días no vuelve a consultar el mapa

- **DADO** un usuario con la favorita "Casa" guardada hace menos de 30 días
- **CUANDO** la elige para un pedido nuevo
- **ENTONCES** el pedido usa el punto guardado de "Casa"
- **Y** no hay ninguna consulta al servicio de geocodificación

#### Scenario: direcciones-E24 — Una favorita con el punto de Google vencido lo vuelve a pedir

- **DADO** un usuario con la favorita "Casa", escrita y geocodificada hace más de 30 días, con su place ID guardado
- **CUANDO** la elige para un pedido nuevo
- **ENTONCES** el servidor pide su punto por el place ID, con una sola consulta
- **Y** el pedido usa el punto nuevo, que queda guardado con su fecha

SIN RESPUESTA — bloquea: direcciones-E24 (DD-139: los términos firmados de Google y el trato de las copias del punto).

#### Scenario: direcciones-E08 — Una dirección que no es favorita no entra a la lista

- **DADO** un usuario que agrega una dirección sin marcarla como favorita
- **CUANDO** la usa en su pedido
- **ENTONCES** la dirección queda en ese pedido
- **Y** no aparece en su lista de favoritas
- **Y** desde C-297 aparece con las "Usadas antes" (direcciones-E30), en ese pedido y en los siguientes

### Requirement: Las direcciones usadas antes

Además de las favoritas, la app DEBE (MUST) ofrecer para la recogida y para la entrega las direcciones que la persona ya
guardó o usó y no son favoritas, bajo "Usadas antes", y DEBE (MUST) pedirlas al servidor, para que sigan ahí después de
cerrar y abrir la app. El servidor DEBE (MUST) darlas solo de la cuenta, sin las borradas, de la más reciente a la más
vieja y hasta un límite configurable. Con la lavandería del pedido, DEBE (MUST) decir de cada una si sirve para ella,
con la misma regla que la recogida y la entrega, y la app NO DEBE (MUST NOT) dejar elegir la que no sirve. No cambia la
lista de favoritas (direcciones-E08).

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; A → `NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3` (Módulo A #15, "direcciones guardadas"); C → C-297 (`acta-2026-12-13-cuentas-de-google-y-stripe.md`, en la rama `reporte-cliente/lavandi`); D → decisión 15 de `design.md`

#### Scenario: direcciones-E30 — Las usadas antes siguen ahí después de cerrar y abrir la app

- **DADO** un usuario que guardó direcciones sin marcarlas como favoritas, y usó una en un pedido
- **CUANDO** cierra la app, la vuelve a abrir y llega al paso de la dirección de un pedido nuevo
- **ENTONCES** la app pide al servidor sus usadas antes y las muestra bajo "Usadas antes", debajo de las favoritas
- **Y** puede elegir una para la recogida o para la entrega, como una favorita, sin consultar la geocodificación
- **Y** salen de la más reciente a la más vieja: por el último pedido que la usó o, si ninguno, por cuándo se guardó
- **Y** salen hasta el límite configurado, sin las borradas ni las de otra cuenta, y la misma dirección guardada varias
  veces sale una vez
- **Y** una que agrega en este pedido sin marcarla como favorita va arriba de las usadas antes
- **Y** el perfil las muestra en sus direcciones guardadas, debajo de las favoritas

Decisión: lo pidió Arthur Naranjo: "Asegúrate de guardar en la BD los datos de los usuarios de prueba, y así como
direcciones, porque veo que cada que reinicias la app se pierden, y eso no se debería de perder" (C-297). Las direcciones
ya se guardaban; la que no es favorita solo se veía en el pedido en curso, que vive en la memoria de la app. La lista
"Usadas antes" es la lectura de Claude que Arthur confirmará en el acta.

#### Scenario: direcciones-E31 — Una usada antes que no sirve para la lavandería elegida se marca

- **DADO** un usuario con una usada antes en la zona de otra plaza, y otra fuera de toda zona de servicio
- **CUANDO** llega al paso de la dirección de un pedido con una lavandería
- **ENTONCES** el servidor da cada usada antes con su motivo, el mismo con que rechazaría esa recogida o esa entrega
  (direcciones-E11 y E12), o sin motivo si sirve
- **Y** la app muestra el motivo bajo la dirección y no deja elegirla
- **Y** una lavandería que el usuario no ve responde como si no existiera

### Requirement: Dirección de recogida y dirección de entrega

El pedido DEBE (MUST) llevar una dirección de recogida y una de entrega. El usuario DEBE (MUST) poder indicar que la
entrega es en la misma dirección de la recogida, o elegir otra.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; A → `NSV-2026-001-v8.pdf:30:ANEXO B, Sección B.5`

#### Scenario: direcciones-E09 — Entrega en la misma dirección

- **DADO** un usuario que eligió "Casa" para la recogida
- **CUANDO** indica que la entrega es en la misma dirección y continúa
- **ENTONCES** el pedido lleva "Casa" como recogida y como entrega
- **Y** las dos llegan al resumen del pedido

Criterio: A43-2

#### Scenario: direcciones-E10 — Entrega en otra dirección

- **DADO** un usuario que eligió "Casa" para la recogida
- **CUANDO** elige "Oficina" para la entrega y continúa
- **ENTONCES** el pedido lleva "Casa" como recogida y "Oficina" como entrega

Criterio: A43-6

### Requirement: Dentro de la zona de servicio de la plaza

El servidor DEBE (MUST) aceptar como recogida o como entrega solo una dirección cuyo punto cae dentro de una zona de
servicio de la plaza de la lavandería elegida, y DEBE (MUST) responder el motivo cuando la rechaza.

Cita: A → `NSV-2026-001-v8.pdf:4:Cláusula I`; D → ADR-0004

#### Scenario: direcciones-E11 — Dirección fuera de toda zona de servicio

- **DADO** una dirección cuyo punto no cae en ninguna zona de servicio cargada
- **CUANDO** el usuario la elige como recogida o como entrega
- **ENTONCES** el servidor la rechaza con el motivo "fuera de la zona de servicio"
- **Y** la app lo dice y deja elegir otra dirección

#### Scenario: direcciones-E12 — Dirección en otra plaza

- **DADO** una lavandería de la plaza de prueba A
- **Y** una dirección dentro de una zona de servicio de la plaza de prueba B
- **CUANDO** el usuario la elige para un pedido con esa lavandería
- **ENTONCES** el servidor la rechaza para ese pedido, con su motivo

#### Scenario: direcciones-E13 — Dirección lejos de la lavandería, dentro de su plaza

- **DADO** una dirección dentro de la plaza de la lavandería, pero lejos de ella
- **CUANDO** el usuario la elige como recogida
- **ENTONCES** el servidor la acepta o la rechaza según el radio de servicio que fije EL CLIENTE

SIN RESPUESTA — bloquea: direcciones-E13 (DD-083: qué es "cercana" y si la lavandería atiende toda su plaza o solo un
radio).

### Requirement: Cada cuenta ve solo sus direcciones

El servidor DEBE (MUST) mostrar y dejar usar las direcciones guardadas solo a la cuenta que las guardó.

Cita: A → `NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3`

#### Scenario: direcciones-E14 — Otro usuario no ve ni usa mis direcciones

- **DADO** dos usuarios, cada uno con sus direcciones guardadas
- **CUANDO** uno pide la lista, el detalle o el uso en un pedido de una dirección del otro
- **ENTONCES** el servidor responde como si esa dirección no existiera
- **Y** no devuelve ningún dato de ella

Criterio: SEG-3

### Requirement: El catálogo del territorio para la dirección

El servidor DEBE (MUST) tener un catálogo con los municipios del territorio del contrato, cada uno con su estado, y con
las colonias de cada código postal de esos municipios, cargado del catálogo de códigos postales de Correos de México
(SEPOMEX). Del Estado de Durango DEBEN (MUST) entrar todos sus municipios y de Coahuila, solo Torreón y Matamoros. La
carga DEBE (MUST) ser un comando que se puede repetir sin duplicar filas y que, si falla, no deja nada a medias.

Cita: A → `NSV-2026-001-v8.pdf:4:Cláusula I`; A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; C → C-238; D → ADR-0016, regla 2

#### Scenario: direcciones-E16 — La carga del catálogo toma solo el territorio

- **DADO** un archivo de Correos de México del Estado de Durango y otro del de Coahuila, con el formato oficial (en el
  test, archivos de prueba con ese formato y datos inventados)
- **CUANDO** corre el comando de carga con los dos
- **ENTONCES** quedan en el catálogo todos los municipios de Durango y, de Coahuila, solo Torreón y Matamoros, cada uno
  con su estado
- **Y** quedan las colonias de esos municipios, cada una con su código postal y su municipio
- **Y** las colonias de otro municipio de Coahuila, como Saltillo, no entran
- **Y** correrlo otra vez con los mismos archivos deja el catálogo igual, sin filas repetidas
- **Y** un archivo al que le falta una columna del formato no carga nada, y el comando dice cuál falta

### Requirement: El municipio, de la lista del territorio

La app DEBE (MUST) ofrecer el municipio de la dirección como una lista con solo los municipios del catálogo del
territorio, y el servidor DEBE (MUST) rechazar un municipio que no esté en él, en la dirección escrita y en la marcada en
el mapa. El estado de la dirección DEBE (MUST) salir del municipio, sin pedirlo.

Cita: A → `NSV-2026-001-v8.pdf:4:Cláusula I`; A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; C → C-238; D → ADR-0016, regla 2

#### Scenario: direcciones-E17 — La lista de municipios es la del territorio

- **DADO** el catálogo cargado
- **CUANDO** la persona abre el formulario de una dirección nueva
- **ENTONCES** la app pide al servidor la lista de municipios y la ofrece para elegir uno, sin campo de texto libre para
  el municipio
- **Y** la lista trae solo los municipios del catálogo, cada uno con su estado
- **Y** la dirección guardada con un municipio de la lista sale con el nombre del municipio y el de su estado

#### Scenario: direcciones-E18 — Un municipio fuera del territorio se rechaza

- **DADO** una dirección con un municipio que no está en el catálogo, como Saltillo, Coahuila, o con un código de
  municipio que no existe
- **CUANDO** se intenta guardarla, escrita o marcada en el mapa
- **ENTONCES** el servidor la rechaza con un error en el campo del municipio
- **Y** no consulta la geocodificación ni guarda nada

### Requirement: La colonia, por código postal

El formulario DEBE (MUST) pedir el código postal, que es opcional y, si viene, son cinco números. Con un código postal
del catálogo, la app DEBE (MUST) poner su municipio, si es uno solo y la persona no eligió otro, y ofrecer sus colonias
para elegir una. El catálogo ayuda y no bloquea: la colonia DEBE (MUST) poder escribirse a mano, y el servidor NO DEBE
(MUST NOT) rechazar una colonia ni un código postal por no estar en el catálogo. La colonia sigue siendo obligatoria
(direcciones-E02).

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; C → C-238 y C-358 (el municipio con el código postal); D → ADR-0009 (la colonia se captura en el formulario: decisión 4 de `presupuesto-de-mapas.md`, que el ADR adopta)

#### Scenario: direcciones-E19 — Las colonias de un código postal

- **DADO** el catálogo cargado con las colonias de un código postal
- **CUANDO** la persona escribe ese código postal en el formulario
- **ENTONCES** la app pide sus colonias al servidor y las ofrece en una lista, por nombre
- **Y** si la persona no había elegido municipio, queda puesto el de ese código postal, sin esperar la colonia
- **Y** si cambia un código postal completo, se quitan la colonia y el municipio que eran de él, y se ponen los del nuevo;
  si el nuevo no está en el catálogo, o la respuesta no llega, quedan vacíos. Lo que la persona escribió o eligió se queda
- **Y** si sus colonias fueran de dos municipios, no pone ninguno: queda el de la colonia que elija
- **Y** al elegir una, el campo de la colonia queda con el nombre del catálogo
- **Y** el municipio que eligió la persona no se cambia

#### Scenario: direcciones-E20 — Un código postal sin catálogo, o una colonia que no aparece, se escribe a mano

- **DADO** un código postal de cinco números que no está en el catálogo, o uno cuya lista no trae la colonia de la
  persona
- **CUANDO** la persona escribe la colonia a mano y guarda
- **ENTONCES** el servidor guarda la dirección con la colonia y el código postal tal como vinieron, sin compararlos con
  el catálogo
- **Y** si el código postal no tenía colonias en el catálogo, la app lo dice junto al campo y deja escribir la colonia
- **Y** un código postal que no son cinco números se rechaza con un error en su campo, sin consultar la geocodificación

### Requirement: Las sugerencias mientras se escribe la calle

Mientras la persona escribe la calle de una dirección nueva, la app DEBE (MUST) ofrecer sugerencias de dirección del
territorio en una lista bajo el campo, como las apps de viajes y de mapas. El servidor DEBE (MUST) pedirlas a Google
Places si está encendido y con su llave, y si no, a un servicio sin llave con los datos de OpenStreetMap que permita
buscar mientras se escribe; nunca a Nominatim, cuya política lo prohíbe. Elegir una DEBE (MUST) llenar la calle, el
número, la colonia, el código postal y el municipio, y la dirección DEBE (MUST) guardarse con su punto sin
geocodificarla. Sin servicio o con una falla, la calle DEBE (MUST) seguir siendo texto libre y el resto del formulario
NO DEBE (MUST NOT) cambiar.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #8`; A → `NSV-2026-001-v8.pdf:29:ANEXO B, Sección B.5` (Google retiró el crédito gratuito y cada función tiene su cuota; RN-23); C → C-238; C → C-292 y C-295 (`acta-2026-12-13-cuentas-de-google-y-stripe.md`, en la rama `reporte-cliente/lavandi`); D → ADR-0009, adenda del 2026-11-21 (decisión 7) y adenda del 2026-12-14 sobre las sugerencias al escribir; C → C-359 (primero La Laguna y Durango) y D → ADR-0009, adenda del 2026-12-28

#### Scenario: direcciones-E21 — Mientras escribe, la lista de sugerencias del territorio

- **DADO** un usuario que escribe una dirección nueva en "Escribirla"
- **CUANDO** escribe al menos tres letras de la calle y deja de escribir un momento
- **ENTONCES** la app pide sugerencias al servidor con el token de sesión de esa dirección y, si la conoce, la
  lavandería del pedido, para ordenar primero lo cercano
- **Y** el servidor las pide al servicio, simulado en el test: Google Places encendido y con su llave, solo en México y
  en la caja del territorio; si no, Photon, con solo calles y casas
- **Y** responde hasta cinco, sin las que caen fuera del territorio (Matamoros, Tamaulipas, no), cada una con su
  colonia, su municipio y su código postal del catálogo cuando se saben
- **Y** el número de la casa escrito después de la calle no deja la lista vacía
- **Y** la app las muestra en una lista bajo la calle, con la atribución de su fuente, y la esconde al pasar a otro campo
- **Y** cada cuenta tiene un límite de consultas por minuto

#### Scenario: direcciones-E32 — Sin un punto cercano, primero La Laguna y Durango

- **DADO** una persona que escribe una calle y la app no conoce un punto cercano, como al registrar una lavandería
- **CUANDO** el servicio devuelve calles de varios municipios del territorio, con su municipio
- **ENTONCES** la lista empieza con la mejor calle de cada una de estas ciudades: Torreón, Gómez Palacio, Lerdo,
  Matamoros y Durango; siguen las demás de esas ciudades y, al final, los otros municipios
- **Y** los otros municipios del territorio no se quitan: salen cuando hay lugar en la lista
- **Y** una calle que no lleva lo que la persona escribió no se adelanta por ser de otra ciudad; los números, los signos y
  las abreviaturas ("Av.", "Blvd.") no cuentan
- **Y** con la lavandería del pedido no cambia nada: manda lo cercano (direcciones-E21)
- **Y** las ciudades se configuran en el servidor

#### Scenario: direcciones-E22 — Elegir una sugerencia llena todo y se guarda con su punto

- **DADO** un usuario que toca una sugerencia de la lista
- **CUANDO** la app pide sus señas al servidor, con el mismo token de sesión
- **ENTONCES** el servidor las da con su punto, empatadas con el catálogo: de lo que trajo la lista, sin otra consulta,
  o del detalle del lugar de Google, una sola vez por lugar y sesión, que cierra la sesión
- **Y** la app llena la calle, el número, la colonia, el código postal y el municipio, como al mover el pin: reemplaza lo
  escrito y respeta lo que la persona corrija después; un código postal escrito mientras llegan conserva su municipio
- **Y** al guardar, la app manda el lugar elegido con su sesión, y el servidor guarda la dirección con ese punto, sin
  geocodificar, si esa cuenta lo eligió en esa sesión y su municipio es el que se guarda; si no, geocodifica como en
  direcciones-E01
- **Y** si la persona cambió la calle después de elegirla, la app no manda el lugar
- **Y** lo que busque después usa un token nuevo

#### Scenario: direcciones-E23 — Sin servicio o con una falla, la calle es texto libre

- **DADO** un entorno sin Google Places encendido y con OpenStreetMap apagado, o un servicio que no responde
- **CUANDO** la persona escribe la calle
- **ENTONCES** sin servicio, el servidor responde que está apagado, sin consultar nada, y la app deja de pedir
  sugerencias para esa dirección
- **Y** si el servicio falla, la lista viene vacía, sin error, y la persona sigue escribiendo
- **Y** si las señas de la sugerencia elegida no llegan, la calle queda con su texto y la dirección se geocodifica al
  guardarla; de una dirección anterior, guardada o de otra sugerencia, no queda nada
- **Y** el resto del formulario no cambia

SIN RESPUESTA — bloquea: encender Google Places en producción (DD-137, el gasto a nombre de EL CLIENTE; DD-072, la
llave). Mientras tanto, las sugerencias salen de Photon, que sirve para probar y no para el volumen de producción.
