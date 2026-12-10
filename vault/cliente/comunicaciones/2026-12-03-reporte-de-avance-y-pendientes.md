---
estado: borrador
grado: mixto
fuente: contrato v8 (A), por `contrato/calendario-contractual.md`; `openspec list` y el conteo de `openspec/changes/*/tasks.md` en `feat/h5-tablero-admin` @ `bb1180f` (B); `meta/deuda-de-decision.md` y `meta/deuda/` (B); lo que EL CLIENTE anotó en papel el 2026-11-05, sin confirmar (`cliente/comunicaciones/2026-11-05-reporte-del-formulario.md`); `meta/estado-del-proyecto.md` (B, al 2026-11-18)
fecha: 2026-12-01
dueño: Arthur Naranjo
---
# Reporte para la reunión del jueves 3 de diciembre: avance y pendientes

**No se ha enviado ni enseñado.** Arthur lo pidió el 2026-12-01 para la reunión con EL CLIENTE del jueves 3 de
diciembre a las 17:30. Nada se manda a EL CLIENTE sin la aprobación explícita de Nadir (`CLAUDE.md` §5). Antes de
enseñarlo en la reunión, Nadir lo aprueba.

- **El texto que se enseña** vive en el vault: [[2026-12-03-reporte-para-el-cliente]]. Lleva el anexo de la libreta de
  precios y el dibujo del calendario (`2026-12-03-reporte-calendario.png`).
- **Desde el 2026-12-03 la sesión trabaja con otra cuenta de claude.ai,** sin acceso al doc. El doc
  (<https://claude.ai/artifact/HdtrBh7mEDsCDBQKgczqdZ>) se quedó en la cuenta que lo creó, en la versión del
  2026-12-02. Si alguien lo editó después, esos cambios no están en el vault.
- **El PDF para la reunión** se arma desde el vault: `python herramientas/reporte-cliente/armar_pdf.py
  vault/cliente/comunicaciones/2026-12-03-reporte-para-el-cliente.md notas-locales/lavandi-reunion-2026-12-03.pdf`.
  Lleva portada con el logotipo, los colores del design system y el anexo de la libreta. No se versiona.
- **El PDF anterior,** exportado del doc sin el anexo: `notas-locales/lavandi-avance-y-pendientes-2026-12-03.pdf`.

**El tono.** Arthur pidió que se explicara como al dueño de una lavandería de barrio sin noción de apps. Va sin
términos técnicos, con comparaciones del propio negocio: el local, las máquinas, la pizarra de precios, la terminal
bancaria y los permisos para abrir. El avance va como "de cada 10, 7". Por eso el documento no lleva claves (DD, C,
E): las referencias están aquí.

## Lo que dice y de dónde sale

| Sección del documento | Lo que afirma | Fuente y grado |
|---|---|---|
| En resumen; Cómo vamos | 7 de cada 10 piezas listas | B: 328 de 460 tareas de la spec hechas, en los 28 cambios de `openspec/changes/` (`openspec list`, con el conteo por tarea). Las 132 abiertas: 129 citan una DD o un bloqueo y 3 son nuestras (`pago` 3.2 y 3.3, `resumen-y-confirmacion` 3.4) |
| Cómo vamos, la tabla | Por papel: usuario 107/153, lavandería 33/54, repartidor 19/31, administración 122/162, página 21/26, tiendas 7/15; bases 19/19 | B, el mismo conteo, agrupando los cambios por módulo del A.3. Redondeado a "de cada 10" |
| Cómo vamos | El pedido de punta a punta salió bien y está en video | B: `notas-locales/lavandi-video-final-2026-11-26.mp4` y `notas-locales/lavandi-video-tablero-admin-2026-11-29.mp4` |
| El calendario | Entrega el 27 de diciembre, mes de operación hasta el 26 de enero, envío a tiendas la semana del 7 de diciembre | A: `NSV-2026-001-v8.pdf:5:Cláusula II`, en `contrato/calendario-contractual.md` |
| El calendario, el dibujo | D-U-N-S hasta 30 días; Apple de 1 a 2 semanas después; la pasarela de 1 a 3 semanas | A: `NSV-2026-001-v8.pdf:33-34:ANEXO B, Sección B.10`. Las barras usan el máximo y suponen que empiezan el 3 de diciembre |
| El calendario | Google pide 14 días de prueba con 12 personas a una cuenta personal nueva | E, SIN VERIFICAR, como está en DD-017 (`meta/deuda-de-decision.md`) |
| Los permisos | Van a nombre de EL CLIENTE; él contrata y paga los servicios de terceros | A: `NSV-2026-001-v8.pdf:6:Cláusula III.B` y `:27:ANEXO B, Sección B.1` (`contrato/obligaciones-ejecutivas.md`) |
| Los permisos | Que sepamos, ninguno ha empezado | C por confirmar: "Aún no se hace nada" en papel el 2026-11-05. El vault no tiene registro de ninguno (`meta/estado-del-proyecto.md`, trámites) |
| Lo que nos toca | Conekta hecho, falta el sandbox | B: `openspec/changes/pago/tasks.md`, tarea 3.2 a medias y 3.3 abierta |
| Lo que nos toca | Lo que no está en el contrato va en documento aparte, con precio y plazo | A: `:8:Cláusula IV` y `:12:Cláusula XIV`. Ya se le dijo así (C-129) |

## Las preguntas del documento y su decisión pendiente

| # | Tema | DD |
|---|---|---|
| 1 | Confirmar la libreta del 14 de noviembre: si es la lista de Lavandi o la de su lavandería, si se cobra por kilo a $40 con la libreta como tabla de pesos, y las cifras dudosas. Arthur recordó el 2026-12-02 que la libreta ya se había pasado; la primera versión de la pregunta la pedía de nuevo. La lectura y lo que falta confirmar: [[lista-de-precios-recibida-2026-11-14]] | DD-124, DD-010, DD-012, DD-066 |
| 2 | El ajuste al pesar | DD-125, DD-012 |
| 3 | El porcentaje de Lavandi | DD-020 |
| 4 | El pago a las lavanderías, la factura y la comisión del banco | DD-013 |
| 5 | El envío, el pago al repartidor y el pedido mínimo | DD-019, DD-025 |
| 6 | El efectivo en OXXO | DD-056 |
| 7 | Las cancelaciones | DD-016 |
| 8 | El pedido pagado que la lavandería rechaza | DD-103 |
| 9 | Quién asigna el repartidor | DD-014 |
| 10 | La lavandería entrega con su gente | DD-022 |
| 11 | Los pedidos de noche y "un día para lavar" | DD-078 |
| 12 | "Cercana" y "abierta" | DD-083 |
| 13 | Una ciudad o dos; las colonias | DD-093, DD-094 |
| 14 | Lo que se guarda al borrar la cuenta | DD-109 |
| 15 | Quién busca las lavanderías y cuántas | DD-021 |
| 16 | Su lavandería, la primera de las pruebas | DD-066 |

- **Los permisos y el material:**
  - persona o empresa: DD-017;
  - los trámites: DD-084;
  - el aviso de privacidad y los términos: DD-080;
  - `lavandi.mx`: DD-023;
  - el WhatsApp: DD-082;
  - los textos de la página y de la bienvenida: DD-117 y DD-081;
  - la ficha de las tiendas: DD-121;
  - la medición: DD-118;
  - el servidor: DD-070;
  - la firma del cambio de pasarela: DD-079.
- **Las 22 que pueden esperar:**
  - DD-011, DD-026, DD-045, DD-052, DD-059, DD-076 y DD-077;
  - DD-095, DD-098, DD-099, DD-104, DD-105, DD-107 y DD-108;
  - DD-110, DD-111, DD-113, DD-114, DD-115, DD-120, DD-137 y DD-140.
- **De dónde sale cada una:** cada DD dice en el registro quién decide y qué bloquea. La clasificación "bloquea el
  lanzamiento" o "puede esperar" es un juicio de Claude, no del registro.

## Lo que no va en el documento (interno)

- **Lo que espera a Nadir:**
  - cómo entran y quién aprueba a lavanderías y repartidores (DD-053);
  - si les llega aviso de pedido nuevo (DD-054);
  - el método de precio (DD-010);
  - cerrar la verificación de `lavandi.mx` (DD-023);
  - aprobar este documento antes de la reunión.
- **Lo que espera a Arthur:**
  - el hosting (DD-070);
  - la cuenta de Apple de prueba (DD-069);
  - cómo se autentica el aviso de pago (DD-102, punto 2);
  - la vigencia del punto de Google (DD-139);
  - las llaves del sandbox de Conekta (C-170).
- **Lo comercial, que decide Nadir si se dice y cómo:**
  - Si la publicación se retrasa por los trámites del B.10, el aviso de privacidad o las tiendas, el pago 2 se cubre
    con la app compilada, desplegada en ambiente de prueba y validada conforme A.4.3
    (`NSV-2026-001-v8.pdf:7:Cláusula IV`, "Aceptación del segundo pago"; `contrato/calendario-contractual.md`, hitos
    de pago). Para eso hace falta
    un entorno de prueba fuera de la máquina local (DD-070).
  - La Cláusula XII: 30 días naturales sin respuesta ni insumos, con dos requerimientos escritos.
  - No se menciona en la reunión sin Nadir.
- **Lo que el cliente anotó en papel el 5 de noviembre sigue sin confirmar,** y la minuta nunca se envió
  (`cliente/comunicaciones/2026-10-30-minuta-de-recalibracion.md`). La reunión es la ocasión de confirmarlo. Lo que
  confirme se asienta después en un acta y sube a grado C.

## Después de la reunión

1. Un acta con lo que respondió EL CLIENTE y quién lo dijo, con sus `C-NN`.
2. Cerrar las DD que se respondieron y actualizar las tareas que desbloquean.
3. Pasar los trámites a "iniciado" en `meta/estado-del-proyecto.md` si arrancaron.
