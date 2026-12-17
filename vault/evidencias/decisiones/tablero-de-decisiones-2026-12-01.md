---
estado: vigente
grado: B
fuente: vault/meta/deuda-de-decision.md y vault/meta/deuda/DD-126 a DD-141 en arthur/feat/h5-tablero-admin (bb1180f); openspec/changes/*/tasks.md en el mismo SHA; vault/formas-de-trabajo/trazabilidad-criterio-test.md; auditoría de los segmentos 0 a 9; revisión del PR #7 del 2026-12-01; CI del run 46318963363
fecha: 2026-12-01
dueño: Nadir Hadad Navarrete
---
# Tablero de decisiones de Lavandi

**Qué es.** Un artefacto privado de Nadir, editable y para compartir, que junta en un solo lugar lo que espera una
decisión o una acción para destrabar el proyecto: https://claude.ai/artifact/Y47MrzYCB8jpLeia7ftC3E. Su fuente es
`evidencias/decisiones/tablero-de-decisiones.html`. **No sustituye a la deuda de decisión**: es una vista de trabajo.

**Lo que carga (corte del 2026-12-01).**
- **93 decisiones abiertas** de [[deuda-de-decision]] y de `meta/deuda/`. De las 129 filas, 36 ya están cerradas o
  respondidas y no entran.
- **9 acciones** que no tienen DD: `AC-01` a `AC-09` (Orden de Cambio por etapas, primer reporte semanal, compra del
  dominio, versiones de Expo, bloqueos del PR #7, qué entra a `main`, poner al día estado, trazabilidad y plan,
  revisar el PR #5 y la primera compilación de EAS).
- **Por responsable:** EL CLIENTE 49, Nadir 21, conjuntas 23, Arthur 9. **Por prioridad:** crítica 19, alta 29,
  media 27, baja 27.

**Cómo se clasificó.** El título corto, el responsable, el tema, la prioridad y los criterios del A.4 de cada fila los
puso Claude a partir del texto de la deuda; **no son declaraciones de nadie**. Prioridad crítica: frena un criterio
del A.4 antes del 27 de diciembre o una obligación con EL CLIENTE. Las "tareas frenadas" son las tareas sin marcar de
`openspec/changes/*/tasks.md` que nombran esa DD. Algunas filas de marca y nombre (DD-031 a DD-034, DD-062) parecen
superadas: el tablero lo dice como propuesta, no las cierra.

**La pestaña "Lo implementado"** es una foto del 2026-12-01: los 19 criterios del A.4 y las 4 medidas de seguridad con
su estado y las decisiones que los frenan, y el avance de las 28 specs (328 de 460 tareas hechas). Ningún criterio
está acreditado.

**Regla de uso.** Lo que alguien marque en el tablero como "Decidida" **no vale todavía**. Una respuesta cuenta cuando
se asienta en un acta con su `C-NN` (CLAUDE.md §3) y se cierra su nota DD. La siguiente sesión de Claude lee los
registros del tablero (`decisiones`) y lleva al vault lo decidido. Antes de compartir el tablero con EL CLIENTE, Nadir
revisa qué ve: hoy incluye notas internas y las acciones de Arthur.
