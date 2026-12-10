Cada tarea sigue rojo, verde y refactor: primero el test con el identificador del escenario en su nombre, que falla;
luego el código mínimo que lo pone en verde; luego la limpieza. Todas viven en `servidor/`.

Horas con las bandas de S-006 (S = 2, M = 5): **55 h**, contra **30 h** del plan para F-L01 a F-L12 (10 S y 2 M del
inventario). La diferencia sale de las pruebas en tres navegadores, de los paneles de testimonios, de logos de prensa y
de envíos de los formularios, de sus tres migraciones y de la acreditación. De las 55 h, 2 h están bloqueadas (tarea
7.1). La 5.2 se hizo el 2026-12-09 sin la dirección de EL CLIENTE, que entra como configuración (DD-119). Las 5.4 a 5.6,
9 h, las pidió Arthur el mismo día al decidir que los envíos además se guardan para verlos en el panel (C-269); no son
del plan, porque el Módulo D no enumera esa vista (`NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`).

Con el modelo de datos (ADR-0016): la tabla de testimonios entró a `vault/arquitectura/modelo-de-datos.md` el
2026-11-22, con su tarea de migración, la 4.0, antes de la 4.1 (`design.md`, "Tablas y migración"). La de logos de
prensa entró el 2026-11-24, con la suya, la 4.0b, antes de la 4.2 (acta-2026-11-20-modelo-y-pasarela.md, decisión 63).

Las pruebas de navegador son de Playwright desde Node (`design.md`, pregunta abierta 7): viven en
`servidor/tests/Browser/` como `*.spec.js` y se corren con `npx playwright test` desde `servidor/`.

## 1. Portada y estructura

- [x] 1.1 landing-E01, landing-E02: ruta pública de la portada y vista Blade con las variables CSS de los tokens y las 12 secciones en su orden, con contenido de prueba — test: `servidor/tests/Browser/Landing/DoceSecciones.spec.js` (Chromium, WebKit y Firefox; escritorio y teléfono) y `servidor/tests/Feature/Landing/PortadaTest.php` — tamaño M

## 2. Secciones de contenido fijo

- [x] 2.1 landing-E04: encabezado con nombre y logo de la configuración, tagline, imagen y botón que lleva a "Descarga la app" — test: `servidor/tests/Feature/Landing/EncabezadoTest.php` — tamaño S
- [x] 2.2 landing-E05, landing-E06, landing-E07: paso a paso, tres pilares para usuarios e iconos animados que se quedan quietos con movimiento reducido — test: `servidor/tests/Feature/Landing/ComoFuncionaYBeneficiosTest.php` y `servidor/tests/Browser/Landing/MovimientoReducido.spec.js` — tamaño S
- [x] 2.3 landing-E08, landing-E09: botones de App Store y Google Play con enlaces de la configuración, sin enlaces vacíos — test: `servidor/tests/Feature/Landing/BotonesDeDescargaTest.php` — tamaño S
- [x] 2.4 landing-E10, landing-E11: invitación a lavanderías con el formulario y los tres pilares para socios — test: `servidor/tests/Feature/Landing/LavanderiasTest.php` — tamaño S

## 3. Cobertura

- [x] 3.1 landing-E12, landing-E14: lectura de las zonas activas de las plazas activas, con la geometría simplificada, para la portada — test: `servidor/tests/Feature/Landing/CoberturaTest.php` — tamaño S
- [x] 3.2 landing-E12, landing-E13: mapa interactivo con polígonos propios (acercar, alejar y nombre de la zona), sin peticiones a mapas de pago — test: `servidor/tests/Browser/Landing/MapaDeCobertura.spec.js` — tamaño M

## 4. Contenido editable desde el panel

- [x] 4.0 Migración de `testimonios`, como entró a `modelo-de-datos.md` (sección "Landing"), en la lista `sin_plaza` de `config/modelo.php`, con su modelo y su fábrica de datos de prueba; base de landing-E15, landing-E16 y landing-E19 — test: `servidor/tests/Feature/Landing/MigracionTest.php` (modelo-E01 a modelo-E17 sobre la tabla) — tamaño S
- [x] 4.1 landing-E15, landing-E16, landing-E19 y landing-E26: testimonios en Filament con interruptor de activo, orden y borrado; de 3 a 5 tarjetas con marcadores de posición; edición solo con permiso de administración — test: `servidor/tests/Feature/Landing/TestimoniosTest.php` — tamaño M
- [x] 4.0b Migración de `logos_prensa`, como entró a `modelo-de-datos.md` (sección "Landing"), en la lista `sin_plaza` de `config/modelo.php`, con su modelo y su fábrica de datos de prueba; base de landing-E17 a landing-E19 — test: `servidor/tests/Feature/Landing/MigracionTest.php` (modelo-E01 a modelo-E17 sobre la tabla) — tamaño S
- [x] 4.2 landing-E17, landing-E18 y landing-E19: logos de prensa en Filament con interruptor de activo y orden, su imagen por la ruta pública del servidor (adenda del 2026-11-24 de ADR-0006) y la sección presente sin logos activos, con `LANDING_PRENSA_SIN_LOGOS`; edición solo con permiso de administración. Los logos reales de EL CLIENTE (DD-117) solo bloquean el contenido y su acreditación, en la 7.1 — test: `servidor/tests/Feature/Landing/PrensaTest.php` — tamaño M
- [x] 4.3 landing-E20: preguntas frecuentes en acordeón, con toque y con teclado — test: `servidor/tests/Browser/Landing/PreguntasFrecuentes.spec.js` y `servidor/tests/Feature/Landing/PreguntasFrecuentesTest.php` — tamaño S

## 5. Formularios y contacto

- [x] 5.1 landing-E21: validación de los formularios de interés y de contacto — test: `servidor/tests/Feature/Landing/FormulariosTest.php` — tamaño S
- [x] 5.2 landing-E22: entrega de cada envío completo por correo a la dirección de su formulario en la configuración (`LANDING_FORMULARIO_INTERES_CORREO` y `LANDING_FORMULARIO_CONTACTO_CORREO`), con el proveedor de ADR-0014, y confirmación para quien lo envió; sin dirección, el envío no se entrega y se dice. Con el campo trampa y el tope de envíos por conexión (design.md, pregunta abierta 6). La dirección de cada formulario sigue pendiente de EL CLIENTE (DD-119, BR-41): sin ella, landing-E22 no se acredita en producción — test: `servidor/tests/Feature/Landing/EntregaDeFormulariosTest.php` — tamaño S
- [x] 5.3 landing-E23: correo y WhatsApp Business tomados de la configuración — test: `servidor/tests/Feature/Landing/ContactoTest.php` — tamaño S
- [x] 5.4 Migración de `envios_formulario` (design.md, "Tablas y migración"), en la lista `sin_plaza` de `config/modelo.php`, con su modelo y su fábrica de datos de prueba; base de landing-E27 a landing-E34. Entra a `vault/arquitectura/modelo-de-datos.md` desde la sesión principal (C-269) — test: `servidor/tests/Feature/Landing/MigracionTest.php` (modelo-E01 a modelo-E17 sobre la tabla) — tamaño S
- [x] 5.5 landing-E27 a landing-E30: cada envío entregado queda guardado, también si su correo falla; el automático, el que topa el límite y el que no tiene dirección no se guardan — test: `servidor/tests/Feature/Landing/EnviosGuardadosTest.php` y `servidor/tests/Feature/Landing/EntregaDeFormulariosTest.php` — tamaño S
- [x] 5.6 landing-E31 a landing-E34: los envíos en Filament, de solo lectura, con "marcar como atendido" y borrado; solo con permiso de administración (`Autorizacion::enviosFormularioDelPanel()`) — test: `servidor/tests/Feature/Landing/EnviosEnElPanelTest.php` — tamaño M

## 6. Pie legal

- [x] 6.1 landing-E24, landing-E25: pie en cada página pública con los enlaces al aviso y a los términos y el aviso de derechos de autor de la configuración — test: `servidor/tests/Feature/Landing/PieLegalTest.php` — tamaño S

## 7. Acreditación

- [ ] 7.1 landing-E03: las 12 secciones con el contenido de EL CLIENTE en Chrome, Safari y Firefox reales, con capturas en `vault/evidencias/landing/` (bloqueada: DD-117, DD-023) — test: `servidor/tests/Browser/Landing/DoceSecciones.spec.js` con el contenido final — tamaño S
