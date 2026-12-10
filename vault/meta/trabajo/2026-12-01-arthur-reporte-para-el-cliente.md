---
estado: vigente
grado: B
fuente: pedido de Arthur del 2026-12-01; contrato v8 (A); meta/deuda-de-decision.md y meta/deuda/; openspec/changes/
fecha: 2026-12-01
dueño: Arthur Naranjo
rama: reporte-cliente/lavandi
situacion: en-curso
toca: vault/cliente/comunicaciones/, vault/meta/indice.md
---
# El reporte de avance y pendientes para la reunión con EL CLIENTE del jueves 3 de diciembre

**Para qué.** Arthur pidió "un reporte de las limitantes que tenemos actualmente para terminar completamente el
software", para la reunión con EL CLIENTE del jueves 3 de diciembre a las 17:30. Se le quiere comentar el progreso y
lo que falta. Pidió además explicarlo como a un dueño de lavandería de barrio sin noción de apps.

**Toca.** `vault/cliente/comunicaciones/` y `vault/meta/indice.md`. Ninguna otra tarea en curso toca lo mismo.

**Lo hecho.**
- **El inventario de lo que bloquea terminar,** que armó un agente:
  - las 95 DD abiertas, por dueño: EL CLIENTE 47 solas y 13 compartidas con Nadir, Nadir 22, Arthur 9, los dos 2,
    un tercero 1 y sin dueño claro 1;
  - de las 132 tareas abiertas, 129 esperan una DD y 104 de esas esperan a EL CLIENTE;
  - las cuentas y los insumos que faltan.
- **El documento para la reunión,** en el doc de claude.ai <https://claude.ai/artifact/HdtrBh7mEDsCDBQKgczqdZ>, con
  su PDF en `notas-locales/`. Va en lenguaje llano:
  - el resumen y el avance por papel;
  - el calendario, dibujado;
  - las 16 preguntas del negocio, con lo que anotaron el 5 de noviembre;
  - los permisos y el material;
  - lo que nos toca;
  - la lista para acordar el jueves.
- **La nota del vault:** [[2026-12-03-reporte-de-avance-y-pendientes]]. Lleva la fuente y el grado de cada
  afirmación, qué DD corresponde a cada pregunta y lo interno que no va en el documento.
- **El 2026-12-03, la versión corta para el cliente** ([[2026-12-03-lo-que-nos-falta]]). Arthur la vio muy técnica:
  para el cliente, lo que frena son las cuentas (C-250 y C-251), y Nadir pidió empezar por las preguntas y los
  bloqueantes (C-252), en [[acta-2026-12-03-preparacion-de-la-reunion]]. El reporte largo queda para Nadir, con su
  texto en el vault ([[2026-12-03-reporte-para-el-cliente]]), porque el doc de claude.ai quedó en otra cuenta. Los dos
  PDF se arman con `herramientas/reporte-cliente/armar_pdf.py`.

**Lo que queda abierto.**
- Nadir aprueba el documento antes de que se enseñe o se mande (`CLAUDE.md` §5).
- Después de la reunión: el acta con lo que responda EL CLIENTE, y el cierre de las DD que se respondan.

**Al terminar.** `situacion: terminada`, con el enlace al pull request.
