---
estado: vigente
grado: B
fuente: acta-2026-11-20-modelo-y-pasarela.md, C-249 y C-245; ADR-0022 y su adenda del 2026-11-26; openspec/changes/administracion-en-la-app/
fecha: 2026-11-29
dueño: Arthur Naranjo
rama: feat/h5-tablero-admin
situacion: terminada
toca: openspec/changes/administracion-en-la-app/, movil/app/administracion/, movil/src/administracion/, movil/src/piezas/, servidor/ (GET monitoreo), mocks/Lavandi - Propuesta 07 - Administracion tablero/, vault/arquitectura/adr/ADR-0022-administracion-en-la-app.md
---
# El inicio de la administración es un tablero, y las pantallas ganan jerarquía

**Para qué.** Arthur vio en el emulador el inicio de la administración, una lista de enlaces, y pidió: "Ayúdame con las
pantallas de administración: están muy sencillas. Yo creo que de inicio debería ser un dashboard" (C-249). El inicio
pasa a ser un tablero con las cifras del A.5 (`NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5`) y las secciones del
Módulo D (`:19:ANEXO A, Sección A.3`), sin inventar ninguna cifra. Sigue a [[2026-11-24-arthur-admin-en-la-app]].

**Toca.** Lo de la lista `toca`. Ninguna otra tarea en curso toca lo mismo.

**Lo hecho.**
- **Los mocks, la Propuesta 7,** por concilio, como en C-248:
  - tres diseñadores propusieron;
  - los jueces eligieron 2 a 1 la que evoluciona la Propuesta 6;
  - el verificador pidió siete correcciones, que se aplicaron.

  Son 10 pantallas (el tablero en cinco estados, lavanderías, la ficha, repartidores, ingresos y el monitoreo), en
  `mocks/Lavandi - Propuesta 07 - Administracion tablero/` y en el lienzo, versión 29:
  https://claude.ai/artifact/PDFYFzpi5iXKw5zzAHx3rY
- **La spec al pie de la letra de la Propuesta 7** (`e072024`): E03 reescrito, E64 a E74 para el tablero y E75 a E81
  para las pantallas. GET monitoreo suma el campo `estados` (decidido por delegación, C-245), y la adenda de ADR-0022
  cambia su decisión 11: el inicio es un tablero.
- **La construcción, en 10 paquetes y 3 lotes.** Cada uno pasó por un revisor de spec y mocks, uno de código y
  seguridad, la corrección y, si hubo bloqueantes, su re-verificación:
  - lote 1: los estados del monitoreo en el servidor y en la app, las piezas de cifra y de jerarquía, y las reglas
    compartidas;
  - lote 2: el monitoreo, lavanderías con su ficha, repartidores, ingresos y comisiones con la Propuesta 7;
  - lote 3: el tablero del inicio, con sus cuatro tarjetas, "Para atender", "Esperan una decisión", el mosaico de
    secciones y "Ahora", con cada parte por su cuenta y el monitoreo cada 30 s.
- **Lo que la maqueta no dibujaba** quedó como puntos 13 a 27 de `design.md`, sección 5, "Lo que se decide aquí", por
  delegación de Arthur (C-245).
- **Las pruebas,** sobre `f42fcd1`:
  - la app pasa 2,347 de 2,347 en 105 suites, con las de contrato;
  - el servidor pasa 376 de 376 en administración, autorización e indicadores;
  - `verificar_marca.py` y `verificar_secretos.py` dan 0;
  - `validar.py` no da errores nuevos;
  - `openspec validate --all` pasa 28 de 28.
- **La spec.** Tiene 75 tareas hechas y probadas; las 22 abiertas esperan una DD.
- **El APK, en el emulador de Android,** contra el servidor local: el tablero, lavanderías, repartidores, ingresos,
  comisiones y el monitoreo. Ahí apareció una falla que jest no ve: con octubre en 0, la barra de noviembre sacaba la
  cifra de la tarjeta "Pedidos". Se corrigió en `61c914e`, con su prueba, y la app volvió a pasar 2,347 de 2,347.
- **El PR.** https://github.com/nhadadn/Lavandi/pull/7
- **El video.** Está en `notas-locales/lavandi-video-tablero-admin-2026-11-29.mp4` y dura 2:38. Lo pidió Arthur, solo
  con lo de este PR: el tablero, las pantallas renovadas y lo que queda abierto, grabado en el emulador con el APK de
  `61c914e`.
  - No salen "Esperan una decisión" ni "Repartidores por dar de alta", porque hoy no hay datos que los muestren.
  - Las fotos de las lavanderías no cargan, porque el worktree no tiene el enlace `public/storage`.

**Lo que queda abierto.**
- **La cifra de usuarios activos** (tarea 24.16, E74) espera DD-111. En el tablero sale "Por confirmar · DD-111".
- **En un iPhone de verdad** falta oír con VoiceOver el anuncio del encabezado. En jest solo se prueba la llamada.
- **Las pistas del lector de pantalla** ("Abre el monitoreo de pedidos"…) están marcadas "Provisional" en
  `movil/src/administracion/tablero/textos.ts` (punto 26 de `design.md`, sección 5).

**Al terminar.** Terminada, con el PR #7.
