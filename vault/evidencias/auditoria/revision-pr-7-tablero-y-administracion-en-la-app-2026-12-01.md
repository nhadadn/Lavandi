---
estado: vigente
grado: B
fuente: revisión de solo lectura del PR #7 (nhadadn/Lavandi#7, rama AsberNaranjo:feat/h5-tablero-admin, SHA bb1180f) contra vault/formas-de-trabajo/definicion-de-listo-y-terminado.md y CLAUDE.md §2-bis, §3 y §9; dos subagentes revisor, uno por el delta arthur/feat/h3-concilio..arthur/feat/h4-admin-en-app (lo del PR #6) y otro por arthur/feat/h4-admin-en-app..arthur/feat/h5-tablero-admin (lo propio del #7); CI del run 46318963363; sin correr las suites, porque la máquina no tiene PHP
fecha: 2026-12-01
dueño: Nadir Hadad Navarrete
---
# Revisión del PR #7: el tablero y la administración en la app

**Objeto:** nhadadn/Lavandi#7, SHA `bb1180f`. Contiene los PRs #3, #4 y #6. Esta revisión cubre lo que el #6 suma
sobre el #4 (481 archivos) y lo que el #7 suma sobre el #6 (127 archivos). Lo de #3 y #4 lo cubre la auditoría de los
segmentos 0 a 9 ([[auditoria-segmento-0-inventario-y-proceso-2026-11-24]] y siguientes).

**Qué NO se revisó:**
- No se corrieron las suites. Las pruebas del servidor se toman del trabajo `servidor` de la CI, en verde; las de la app,
  del trabajo `movil` (tsc, eslint y jest con 105 suites, 2,347 de 2,347).
- Los mocks (Propuestas 6 y 7) no se revisaron como código.
- Nadie probó la app en un teléfono en esta revisión.

## Dictamen: pide cambios

No hay huecos de seguridad. Lo que impide fusionar es la Definition of Done.

## Lo que está bien

- **Autorización.** Todas las rutas de `/api/administracion` van en un grupo con `auth:sanctum` y
  `autorizar:administracion` (`servidor/routes/api.php:796-809`), y el componente exige la habilidad `administracion`
  literal (`servidor/app/Autorizacion/Autorizacion.php:59-78`). `AccesoTest.php:169` recorre todas las rutas con
  usuario, lavandería y repartidor (403), sin sesión y con token vencido (401).
- **Token de administración.** Lo crea solo `TokensDeLaApp` (`servidor/app/Identidad/TokensDeLaApp.php:45`, `:55`), con
  una sola habilidad, vence a los 30 días y se revoca al cerrar sesión, al bloquear la cuenta y al recuperar la
  contraseña (`SesionDeLaAdministracionTest.php:172-233`).
- **S1-14 cerrado.** El inicio con Google rechaza a la administración antes de ligar nada
  (`servidor/app/Identidad/EntradaConGoogle.php:103`; `GoogleTest.php:363`, `:384`).
- **Descargas.** Se nombran por ULID, la de otra cuenta da el mismo 404 (`DescargasController.php:191-200`), el
  archivo es privado y se baja con Bearer; el escape de fórmulas sigue (`ExportadorDeIndicador.php:132`, `:219`).
- **Cifras.** La app solo cuenta filas y elige campos; `ComparacionDePeriodos` no calcula porcentaje. "Usuarios
  activos" va sin cifra, con "Por confirmar · DD-111".
- **El campo `estados` del monitoreo** sale de una lista fija del modelo (`Pedido::ESTADOS_ACTIVOS_DEL_MONITOREO`) y la
  ruta sigue en `Autorizacion::pedidosActivosDelPanel()`.
- **Pruebas.** E01 a E81 tienen prueba con su ID, salvo E74, bloqueado por DD-111. No hay pruebas saltadas.
- **Reglas del repo.** Sin marca, colores sueltos ni secretos en el código; ningún commit con atribución.

## Hallazgos que bloquean

| ID | Hallazgo | Evidencia (B) | Regla | Lo cierra |
|---|---|---|---|---|
| R7-01 | La CI de `movil` está en rojo por `npx expo-doctor`: espera `expo ~58.1.0` y hay `58.0.26`, y cinco paquetes van un parche atrás. No lo causa el PR (ni #6 ni #7 tocan `movil/package.json`; el run 45931802658 del #6 ya fallaba igual) | `.github/workflows/ci.yml:279`; `movil/package.json:20` | DoD 2 | Un PR aparte con `npx expo install --fix`, unido antes, y el #7 en verde. Si se acepta el rojo, decisión de Arthur por escrito |
| R7-02 | La trazabilidad no se actualizó: A43-6, A43-7, A44-1 y A44-2 siguen en `sin spec` o sin `administracion-en-la-app`, con fecha 2026-11-17 | `vault/formas-de-trabajo/trazabilidad-criterio-test.md:49-50`, `:56-57`; `openspec/changes/administracion-en-la-app/tasks.md:236` | DoD 5 | Las cuatro filas apuntando a la spec y a sus pruebas; A43-7 a medias por E74 y DD-111 |
| R7-03 | No hay salida en rojo: solo totales en verde. En `61c914e` la prueba cambió en el mismo commit que el código y solo verifica el estilo | `movil/__tests__/piezas/cifras.test.tsx:820`; descripción del PR; `vault/meta/trabajo/2026-11-24-arthur-admin-en-la-app.md:45` | CLAUDE.md §9.1; DoD 1 | La salida en rojo de al menos una prueba por lote, o una nota franca de que no existe |
| R7-04 | Dos specs vigentes siguen diciendo que las descargas desde la app están fuera del contrato, contra ADR-0022 decisión 22. El alcance sí se sostiene (`NSV-2026-001-v8.pdf:3:Cláusula I`, `:22:ANEXO A, Sección A.5`) | `openspec/changes/exportacion/proposal.md:18`, `design.md:20`; `openspec/changes/indicadores/proposal.md:22` | DoD 5; CLAUDE.md §2-bis.2 | Una nota fechada en esos tres archivos que remita a ADR-0022 |
| R7-05 | Las horas de los lotes del tablero no están registradas; `tasks.md` suma 72 h | `vault/formas-de-trabajo/registro-de-horas.md`; `tasks.md:252` | DoD 7 | Las horas reales anotadas |

## Decisiones de Arthur

- **R7-06 · El tablero agranda el alcance.** ADR-0022 admite que "el contrato no dice que el inicio sea un tablero"
  (`ADR-0022-administracion-en-la-app.md:505-506`). No inventa métricas, pero CLAUDE.md §2-bis.4 pide lo mínimo. Si
  mueve fechas con EL CLIENTE, decide Nadir.
- **R7-07 · "Activa 2" junto a "5 lavanderías"** (`spec.md:1304-1306`) se puede leer como F-I06 resuelta, que espera
  DD-083. Propuesta: marcarlo "Por confirmar · DD-083".
- **R7-08 · Una regla de negocio solo en la app:** qué lavandería cuenta como sin comisión
  (`movil/src/administracion/comisiones/sinComision.ts:25,39`). Aceptarla o moverla al servidor.
- **R7-09 · Los colores del mapa de calor los manda el servidor** en hexadecimal
  (`movil/src/administracion/indicadores/MapaDeCalor.tsx:163`, `:193`), no `theme.ts`.
- **R7-10 · La decisión 70** (catálogo de municipios) se apoya en la delegación de C-245, sin cita directa
  (`vault/meta/actas/acta-2026-11-20-modelo-y-pasarela.md:282`).

## Menores

- **R7-11.** El resumen por plaza agrupa por el nombre, no por el identificador
  (`movil/src/administracion/monitoreo/conteos.ts:49`): dos plazas homónimas se sumarían.
- **R7-12.** La tarea 24.12 es L y no se partió (Definition of Ready 4).
- **R7-13.** Las pistas del lector de pantalla quedan "Provisional" sin DD que las siga
  (`movil/src/administracion/tablero/textos.ts:47-70`).
- **R7-14.** El video vive en `notas-locales/`, sin versionar (CLAUDE.md §0-bis).

## Recomendación

Revisar y fusionar solo el #7, que contiene a los demás, y cerrar el #3, el #4 y el #6 como reemplazados. Antes,
el PR de las versiones de Expo (R7-01) y los cuatro arreglos de documentación (R7-02 a R7-05).
