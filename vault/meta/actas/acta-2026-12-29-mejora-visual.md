---
estado: vigente
grado: C
fuente: sesión con Arthur Naranjo del 2026-12-29
fecha: 2026-12-29
dueño: Arthur Naranjo
---
# Acta — 2026-12-29 — Una muestra para mejorar el aspecto de la app

Participantes: Arthur Naranjo · Claude Code.
Fase(s) de la sesión: desarrollo (cimiento cerrado, C-218).

Antes de numerar se revisó el mayor C-NN en todas las ramas: era C-359.

## Declaraciones (grado C)

- C-360 (Arthur Naranjo). Mandó una captura con seis ideas: "Jerarquía visual, cuadrícula de 8 puntos, escala tipográfica,
  imagen a pantalla completa, vidrio en capas, luz ambiental". Dijo: "vi esto, hay que aplicarlo también para la app para que
  mejore profesionalmente; dame una captura con imágenes de cómo se vería, sin generar mucho código".
- C-361 (Arthur Naranjo). Al ver la primera versión de la muestra: "ok, mucho mejor, pero respeta los logos que tenemos,
  para verlo un poco mejor, sí".
- C-362 (Arthur Naranjo). Vio la segunda versión y la pregunta "¿Aplico este diseño a esas cinco pantallas de la app, en una
  rama aparte, y te instalo la APK para que lo veas en tu celular?". Respondió: "sí, mucho mejor, aplícalo".
- C-363 (Arthur Naranjo). Con la app nueva en su celular, en la cuenta de una lavandería: "el perfil de lavandería sigue
  igual, ¿no la actualizaste?". Después: "solo cambiaste el del cliente; te faltó el del repartidor y el de las
  lavanderías, y el del administrador, obviamente". Y: "si no está al 100 no puedo hacer un PR".

## Lo que se hizo

Una muestra en imágenes, sin tocar la app: la bienvenida, el inicio, el perfil de la lavandería y el seguimiento del
pedido, con los colores y las funciones que ya existen, junto al inicio de hoy. La versión aprobada (C-362) está en
`mocks/Lavandi - Propuesta 09 - Aspecto nuevo/`. Las fotos son CC0 según Openverse (grado E, `SIN VERIFICAR`); su origen está
en el `NOTAS.md` de esa carpeta.

Segunda versión, por C-361. La primera traía el nombre escrito con la letra de los títulos, no con el logotipo. Se entendió
"los logos" como el logotipo y también los iconos (lectura de Claude, no palabras de Arthur):

- el símbolo y la palabra son los archivos de `vault/marca/visual/logotipo/`, sin cambios, en la versión horizontal del
  manual de identidad 1.2 y sin efectos. No se usó el logotipo de los mocks de la Propuesta 04, que es otro dibujo;
- los iconos del menú, de la lavandería y del servicio son los de `movil/src/piezas/Icono.tsx`;
- se agregó la pantalla de iniciar sesión, que es donde la app muestra hoy el logotipo.

La versión horizontal con el símbolo y la palabra sigue pendiente de EL CLIENTE en DD-059. En el código, el logotipo seguirá
en su archivo de nombre neutro (`movil/src/contenido/logotipo.ts`).

Con C-362 el aspecto se aplicó en la rama `feat/base-aspecto-nuevo` a las cinco pantallas de la muestra: Bienvenida, Iniciar
sesión, Inicio, Lavandería y Tu pedido. El botón principal, los campos de texto y la barra inferior son piezas compartidas,
así que cambian también en las demás. Lo técnico está en la adenda del 2026-12-29 de
[[ADR-0013-adaptador-de-tokens]] y en los escenarios que nombra la tarea [[2026-12-29-arthur-aspecto-nuevo]].

Lo que quedó distinto de la muestra, y por qué (lo decidió Claude, grado D):

- "‹ Atrás" conserva la palabra, no solo la flecha: así lo pidió la auditoría (M16, C-263);
- "Tu pedido" conserva su título junto al regreso, para que la pantalla diga dónde está;
- el panel es translúcido pero no desenfoca lo de atrás: eso pide una librería nativa, y su costo en teléfonos sencillos no se
  midió ([[ADR-0013-adaptador-de-tokens]]);
- la luz es más tenue y los enlaces van en el azul oscuro, para que el texto se lea sobre ella.

De lo que Arthur aprobó en C-309, la barra de "Tu pedido" pierde los nombres y las palomitas, como en la muestra: el estado ya
va escrito en grande arriba y la lista lleva los cinco. La frase del estado sigue igual.

La foto de la bienvenida es provisional; CC0 según Openverse (grado E, `SIN VERIFICAR`): [[foto-de-la-bienvenida]].

Con C-363 el aspecto pasó a toda la app: los módulos de la lavandería, del repartidor y de la administración, y las demás
pantallas del cliente (base-E16). Cómo se hizo lo decidió Claude y va en la adenda de [[ADR-0013-adaptador-de-tokens]]:

- la luz de fondo va en todas las pantallas, sin que cada una la pida;
- todas las tarjetas salen de un solo estilo;
- la cabeza de los módulos de la lavandería y del repartidor lleva el logotipo horizontal, el símbolo y la palabra oficiales
  (juntos, provisional hasta DD-059); antes llevaba el nombre escrito con la letra de los títulos, lo mismo que Arthur
  corrigió en la muestra (C-361). La administración sigue sin logotipo, como en
  la Propuesta 07 (C-249);
- los accesos de la lavandería y del repartidor van en una sola línea, para que los pedidos se vean sin recorrer la pantalla;
- los campos de un formulario van dentro de una tarjeta, también los buscadores.

## Preguntas abiertas que salieron de la sesión
Ninguna. La que quedaba, si las demás pantallas y los otros módulos toman este aspecto, la respondió C-363.
