## ADDED Requirements

### Requirement: Pantalla de bienvenida

La app DEBE (MUST) mostrar una pantalla de bienvenida con el nombre del producto tomado de la configuración y con el
contenido que le toca en el archivo de contenido.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3` (Módulo A #1) · C → C-225 (bienvenida-E02)

#### Scenario: bienvenida-E01 — La primera apertura, sin sesión, empieza en la bienvenida

- **DADO** la app recién instalada y sin sesión
- **CUANDO** la persona la abre
- **ENTONCES** ve la pantalla de bienvenida
- **Y** la pantalla lleva el nombre del producto de la configuración y el contenido de la bienvenida del archivo de
  contenido

Criterio: A43-6 (en parte: F-A01)

#### Scenario: bienvenida-E02 — Las aperturas siguientes y con la sesión abierta

- **DADO** que la persona ya vio la bienvenida y las tres informativas
- **CUANDO** vuelve a abrir la app sin sesión
- **ENTONCES** llega directo a registrarse o iniciar sesión, sin la bienvenida
- **Y** si tiene la sesión abierta, entra directo, sin la bienvenida ni el inicio de sesión

### Requirement: Tres pantallas informativas sobre el servicio

Después de la bienvenida, la app DEBE (MUST) mostrar tres pantallas informativas sobre el servicio, en orden, y al
terminar la tercera DEBE (MUST) ofrecer registrarse o iniciar sesión.

Cita: A → `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3` (Módulo A #1 y #2)

#### Scenario: bienvenida-E03 — Se recorren las tres en orden

- **DADO** la pantalla de bienvenida
- **CUANDO** la persona avanza
- **ENTONCES** ve la primera pantalla informativa, luego la segunda y luego la tercera
- **Y** cada una muestra el contenido que le toca en el archivo de contenido
- **Y** cada una avanza con "Continuar" y regresa con "Atrás" a la anterior, o a la bienvenida desde la primera (C-263;
  hallazgo B10 de la auditoría del 2026-12-07)

Criterio: A43-6 (en parte: F-A01)

#### Scenario: bienvenida-E04 — Al terminar, registrarse o iniciar sesión

- **DADO** la tercera pantalla informativa
- **CUANDO** la persona avanza
- **ENTONCES** la app le ofrece registrarse o iniciar sesión

La oferta es la pantalla de inicio de sesión, con su enlace a registrarse, como en el mock; no hay una pantalla de
entrada aparte (C-237).

#### Scenario: bienvenida-E08 — A quien llega por primera vez no le dice "Hola de nuevo"

- **DADO** un teléfono en el que nunca se abrió una sesión de la app
- **CUANDO** la persona termina las informativas, o abre la app con la bienvenida ya vista
- **ENTONCES** el inicio de sesión la recibe, sin "Hola de nuevo", y le ofrece primero "Crear cuenta", con la entrada
  con su cuenta debajo
- **Y** si en ese teléfono ya hubo una sesión, como después de "Cerrar sesión", saluda "Hola de nuevo" con el enlace a
  registrarse

Grado D: lo decide `design.md`, decisión 1 (P11 de la auditoría del 2026-12-15; E15 de la prueba como cliente nuevo).

### Requirement: Contenido de EL CLIENTE fuera del código

Los textos y las imágenes de la bienvenida y de las tres informativas DEBEN (MUST) salir de un archivo de contenido de
la app, no de las pantallas. Son insumo de EL CLIENTE: mientras no lleguen, el contenido es provisional y la función
no se acredita.

Cita: A → `NSV-2026-001-v8.pdf:6:Cláusula III, inciso B` y `NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3` (Módulo A #1)

#### Scenario: bienvenida-E05 — Cambiar el contenido no toca las pantallas

- **DADO** un archivo de contenido de prueba con otros textos e imágenes
- **CUANDO** se muestran la bienvenida y las tres informativas
- **ENTONCES** aparecen los textos y las imágenes del archivo de prueba
- **Y** los componentes de las pantallas no traen ningún texto del servicio escrito a mano

#### Scenario: bienvenida-E06 — El contenido final de EL CLIENTE

- **DADO** los textos y las imágenes que entregue EL CLIENTE
- **CUANDO** se cargan en el archivo de contenido
- **ENTONCES** la bienvenida y las tres informativas los muestran y F-A01 se puede acreditar

SIN RESPUESTA — bloquea: bienvenida-E06 (DD-081)

#### Scenario: bienvenida-E07 — Mientras tanto, el contenido provisional no parece sin terminar

- **DADO** el archivo de contenido provisional, mientras EL CLIENTE no entrega el suyo (DD-081)
- **CUANDO** se muestran la bienvenida y las tres informativas
- **ENTONCES** la bienvenida lleva de lema la línea de la marca que dio EL CLIENTE, "Con seguridad y puntualidad, de tu
  cel a tu closet" (C-77 y C-99), y ningún texto de relleno
- **Y** cada informativa lleva un dibujo distinto, hecho con los tokens de ilustración, que el lector de pantalla salta

Grado D: lo decide `design.md`, decisión 2. Con este contenido F-A01 sigue sin acreditarse (bienvenida-E06).

#### Scenario: bienvenida-E09 — La foto a pantalla completa y el logotipo en su panel

- **DADO** la primera apertura
- **CUANDO** se muestra la bienvenida
- **ENTONCES** la imagen del archivo de contenido llena la pantalla de orilla a orilla, y el lector de pantalla la salta
- **Y** encima, abajo, un panel lleva el logotipo horizontal, el lema y "Comenzar"
- **Y** el logotipo es el título de la pantalla: su nombre accesible es el de la configuración (base-E09)

C → C-361 y C-362. La foto es provisional, CC0 según Openverse (grado E, `SIN VERIFICAR`; `vault/marca/visual/foto-de-la-bienvenida.md`): la de EL
CLIENTE sigue pendiente (DD-081). Que el horizontal lleve el símbolo y la palabra espera a DD-059.
