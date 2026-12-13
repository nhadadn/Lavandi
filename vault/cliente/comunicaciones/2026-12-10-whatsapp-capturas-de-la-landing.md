---
estado: borrador
grado: mixto
fuente: pedidos de Arthur Naranjo, C-278 a C-280 del acta-2026-12-12-landing-mas-fuerte-y-stripe; la Propuesta 08 en mocks/Lavandi - Propuesta 08 - Landing/index.html de la rama mocks/landing-lavandi (será grado B cuando esa rama se una), con contacto en recuadros "Contenido de prueba" y tiendas en "Próximamente"; capturas y video en notas-locales/, que no se versiona; CLAUDE.md §5
fecha: 2026-12-10
dueño: Arthur Naranjo
---
# WhatsApp al cliente: las capturas de la página web para que la comente

**Para qué.** Arthur va a mandar al grupo de WhatsApp donde está EL CLIENTE las capturas y el video de la Propuesta 08
de la landing, para que dé sus comentarios o diga si le gusta. La Propuesta 08 es un diseño en `mocks/` (rama
`mocks/landing-lavandi`), no la landing construida: la de `feat/landing-marketing` (PR #10) se ajusta a ella si
EL CLIENTE la aprueba. La primera versión de esta nota, del 2026-12-10, era para las capturas de esa landing.

**Antes de mandarlo.** Lo que se envía a EL CLIENTE lo aprueba Nadir en sesión (`CLAUDE.md` §5).

**Capturas.** El 2026-12-12 se cambiaron por las de la Propuesta 08 (C-278), en `notas-locales/landing-capturas-p08/`,
que no se versiona: `computadora-01` a `computadora-11` y `telefono-01` a `telefono-11`, 11 capturas por equipo para las
12 secciones (Prensa y Contacto van en una) y sin la cinta de "Mock". Orden sugerido: `computadora-01-portada.png` y
las del teléfono de la 01 a la 11. Las primeras, del 2026-12-10, siguen en `notas-locales/landing-capturas/`.

**Video.** El 2026-12-12 Arthur pidió además un video de presentación de la Propuesta 08 (C-279):
`notas-locales/landing-video/lavandi-propuesta-de-pagina-web.mp4`, que no se versiona. Dura unos dos minutos y
cuarto, en 1920×1080, con voz (edge-tts, `es-MX-DaliaNeural`, que Arthur pidió en lugar de la de Jorge) y sin música.
Lo que a Arthur le interesa que vea EL CLIENTE es la animación del celular de la portada, que las capturas no muestran:
el video se acerca a ese celular y deja correr una vuelta completa del pedido de ejemplo, de Confirmado a Entregado, con
el aviso que cambia en cada paso. Después recorre las 12 secciones en computadora y cinco detalles del celular (los
pasos que se deslizan y la barra fija que cambia a "Quiero ser socio"), sin la cinta de "Mock"; la portada, cada
rótulo y el cierre dicen "Textos, imágenes y datos de prueba". El guion y el grabador están junto al video, en
`fuente/`. Se manda igual que las capturas: con la aprobación de Nadir.

**El texto,** con un tono profesional sin ser rígido (Arthur lo pidió en 3 de 5, C-280). Arthur quitó el punto de las
fotografías propias (C-280); Claude ajustó lo que no cuadraba con las capturas y, el 2026-12-13, que se trata de una
propuesta de diseño y que la primera imagen es la única de computadora:

> Buenos días 👋
>
> Les compartimos la propuesta de diseño de la página web de Lavandi. Es la que verá la gente que busque Lavandi en
> internet: ahí conocerá el servicio y, cuando la app esté publicada, podrá descargarla. La primera imagen muestra cómo
> se ve en computadora y las siguientes, en celular.
>
> Para revisarla, tomen en cuenta lo siguiente:
> • Los textos e ilustraciones son de prueba: sirven para ver la distribución y los sustituiremos por los definitivos.
> • Los recuadros que dicen "Contenido de prueba" son datos que nos faltan, como su correo y su WhatsApp de contacto.
> • Los botones de las tiendas dicen "Próximamente" y se activarán cuando la app esté publicada.
> • En Cobertura, los municipios dicen "Próximamente": se irán activando conforme arranque el servicio en cada zona.
>
> Les agradeceríamos sus comentarios sobre:
> 1. La apariencia general: colores, orden de las secciones y tamaño de la letra.
> 2. Lo que quieran cambiar, quitar o agregar.
> 3. Los textos con los que quieren presentar a Lavandi. Pueden enviarlos por escrito o en nota de voz, como les resulte
> más práctico.
>
> Si la página es de su agrado tal como está, avísennos y continuamos con lo siguiente.
>
> Quedamos atentos. Saludos.

**Línea opcional,** si Arthur quiere aprovechar para pedir el correo de destino de los formularios, que dejó en espera
(DD-119, C-275 del [[acta-2026-12-09-landing-y-arreglos|acta del 2026-12-09]]):

> Por último, ¿a qué correo desean que lleguen los mensajes que se envíen desde la página?

**Línea para el video,** después del primer párrafo, si se manda junto con las capturas (C-279):

> También les mandamos un video de dos minutos que la recorre; ahí se ve cómo avanza un pedido en el celular.

**Cuando responda.** Lo que diga EL CLIENTE se guarda en un acta, y lo que pida cambiar va como tarea de la landing o,
si sale del contrato, como posible Orden de Cambio (`CLAUDE.md` §2-bis).
