## 0. Servidor: la base de datos

- [x] 0.1 estados-E14: el historial de un pedido solo crece; el modelo de Eloquent `PedidoEvento` (de `resumen-y-confirmacion`) solo crea eventos, y la base rechaza editarlos o borrarlos con los triggers que puso `resumen-y-confirmacion` — test: `servidor/tests/Feature/Estados/HistorialTest.php` — tamaño S

## 1. Servidor: el estado del pedido y su consulta

- [x] 1.1 estados-E01 y estados-E11: la api entrega el pedido recién confirmado en Confirmado, con los cinco estados en orden, y la consulta del usuario devuelve el mismo nombre que marcó la lavandería en Recolectado, En proceso y Listo — test: `servidor/tests/Feature/Estados/EstadoVisibleTest.php` — tamaño S

- [x] 1.2 estados-E24: cada uno de los cinco del seguimiento trae `ocurrido_en`, la hora en que el pedido llegó a él en la hora de la plaza, o `null` si no ha llegado (decisión 25 del acta del 2026-11-20, DD-135 punto 4) — test: `servidor/tests/Feature/Estados/HoraDelSeguimientoTest.php` — tamaño S

## 2. Servidor: los botones de la lavandería y el historial

- [x] 2.1 estados-E03, estados-E04, estados-E05 y estados-E14: transiciones de la lavandería en el orden del contrato, rechazo de saltos y regresos, y un evento en `pedido_eventos` por cambio, con su hora y quién lo hizo, junto con `pedidos.id_estados_pedido` en la misma transacción — test: `servidor/tests/Feature/Estados/BotonesDeLaLavanderiaTest.php` — tamaño M. `POST /api/lavanderia/pedidos/{id_publico}/estado` con `App\Pedidos\CambioDeEstado`, que publica `EstadoDelPedidoCambiado`; siembra `en_entrega`, que el usuario ve como Listo. `EstadosDePrueba::marcarComoLaLavanderia()` ya usa la operación real, y las pruebas que movían un pedido sin aceptarlo lo aceptan primero; Entregado, del repartidor, lo hace en las pruebas `entregarComoElRepartidor()` hasta H8

- [x] 2.2 estados-E25 y estados-E26: el Recolectado de la lavandería solo con las fotos de lo que recolecta, en multipart, de una al máximo de `config/fotos.php`, guardadas en el bucket privado y ligadas al pedido en `evidencias`, en la misma transacción que el cambio, que `App\Pedidos\CambioDeEstado` exige venga de donde venga; `siguiente.fotos` dice cuántas pide (C-263, hallazgo A1 de la auditoría de la app). El sembrado de desarrollo y `movil/.maestro/estados/pasos/marcar-recolectado.js` mandan una foto de prueba — test: `servidor/tests/Feature/Estados/FotosAlRecolectarTest.php` — tamaño M

## 3. Servidor: quién mueve y quién consulta

- [x] 3.1 estados-E07, estados-E08, estados-E09 y estados-E10: reglas en el componente de autorización: otra lavandería, de su plaza o de otra, el usuario y un pedido no aceptado o rechazado no se mueven; un usuario no consulta el pedido de otro — test: `servidor/tests/Feature/Estados/QuienMueveElPedidoTest.php` — tamaño S. Otra lavandería (E07) y el usuario que no consulta el pedido de otro (E10) los decide el componente de autorización; el usuario (E08), su rol en el mismo componente. El pedido no aceptado o rechazado (E09) lo rechaza la tabla de App\Pedidos\CambioDeEstado (ADR-0021, decisión 4), porque la tenencia es la misma y lo que cambia es el estado. Las reglas nacieron con las tareas 1.2 de pedidos-de-la-lavanderia y 2.1: la prueba pasó desde su primera corrida, y su rojo se comprobó con una mutación por regla
- [x] 3.2 estados-E23: un pedido con `confirmado_en` vacío no se le devuelve a la lavandería ni lo puede mover (C-188) — test: `servidor/tests/Feature/Estados/SinPagoTest.php` — tamaño S. La consulta es GET /api/lavanderia/pedidos/{id_publico}, que nace aquí. Que no lo mueva ya lo cumplía la regla de pedidos-de-la-lavanderia (tarea 1.2): esa prueba pasó desde su primera corrida

## 4. App: el seguimiento del usuario

- [x] 4.1 estados-E02 y estados-E24: pantalla de seguimiento con el componente 3 del design system: estado actual con su nombre, anteriores cumplidos y siguientes pendientes, solo con los cinco nombres — test: `movil/__tests__/estados/seguimiento.test.tsx` — tamaño M
- [x] 4.2 estados-E15 y estados-E16: consulta cada 30 segundos solo con la pantalla visible, y consulta inmediata al volver — test: `movil/__tests__/estados/consulta-periodica.test.tsx` — tamaño S
- [x] 4.3 estados-E17: flujo de Maestro en Android que cronometra el cambio de Confirmado a Recolectado en 60 segundos o menos — test: `movil/.maestro/estados/cambio-en-60-segundos.yaml` — tamaño S. Lo corren `movil/.maestro/estados/correr-cambio-en-60-segundos.ps1`, que prepara un pedido por corrida con `preparar-pedido.ps1`, y Maestro 2.12.1. Tres corridas en el emulador con Android 15 el 2026-11-22: 27.5, 27.0 y 26.8 s; evidencia en `vault/evidencias/estados/estados-e17-cambio-en-60-segundos-2026-11-22.md`. Cómo se corre: `vault/formas-de-trabajo/correr-la-app-en-local.md`, sección 5-ter. No acredita A43-3 todavía: faltan los 10 cambios en teléfonos reales, el repartidor e iPhone

## 5. App: los botones de la lavandería

- [x] 5.1 estados-E06: tarjeta de pedido de la lavandería (componente 4 del design system) con solo el botón del paso siguiente habilitado — test: `movil/__tests__/estados/botones-de-la-lavanderia.test.tsx` — tamaño M
- [x] 5.2 estados-E25 y estados-E27: "Marcar como recolectado" abre la recolección con fotos, la misma del repartidor (`src/piezas/RecoleccionConFotos.tsx`); los demás botones dicen la acción y piden confirmación con el folio (C-263, hallazgos A1 y A2 de la auditoría de la app) — test: `movil/__tests__/estados/recoleccion-de-la-lavanderia.test.tsx` y `movil/__tests__/estados/confirmaciones-de-la-lavanderia.test.tsx` — tamaño M

## 6. Bloqueadas: no entran al sprint mientras su fila siga abierta

- [ ] 6.1 estados-E12: lo que ve el usuario con "En proceso de entrega" (DD-022, DD-011) — test: `servidor/tests/Feature/Estados/EstadoVisibleTest.php` — tamaño S
- [ ] 6.2 estados-E13: la lavandería marca Entregado, si DD-022 lo permite — test: `servidor/tests/Feature/Estados/BotonesDeLaLavanderiaTest.php` — tamaño S
- [ ] 6.3 estados-E18: el mismo flujo de 60 segundos en iPhone (DD-069) — test: `movil/.maestro/estados/cambio-en-60-segundos.yaml` — tamaño S
- [x] 6.4 estados-E19: el pedido rechazado por la lavandería, con su motivo y la devolución, en la API y en la app. Hecha el 2026-12-15 con la lectura provisional de DD-103, que sigue abierta (`openspec/changes/pago/design.md`, decisión 61) — test: `servidor/tests/Feature/Pago/ReembolsoAlRechazarTest.php` y `movil/__tests__/estados/rechazo.test.tsx` — tamaño S
- [x] 6.5 estados-E20: el pedido cancelado, que ya no está bloqueado: C-259 y C-289 cierran DD-016. Va con la tarea 7.1 — test: `servidor/tests/Feature/Estados/CancelacionTest.php` — tamaño S
- [x] 6.6 estados-E21: el ciclo completo del pedido en el servidor, hasta Entregado (lecturas provisionales de DD-012, DD-014 y DD-022; las DD siguen abiertas) — test: `servidor/tests/Feature/Estados/RecorridoCompletoTest.php` — tamaño M
- [ ] 6.7 estados-E22: el recorrido completo en el teléfono, en Android y en iPhone (DD-012; DD-055 y DD-079, por pago-E02; DD-014, DD-022, DD-069) — test: `movil/.maestro/estados/recorrido-completo.yaml` — tamaño M

## 7. La cancelación del pedido por su dueño (C-259 y C-289, que cierran DD-016)

- [x] 7.1 estados-E28, estados-E29 y estados-E30: `POST /api/pedidos/{id_publico}/cancelar`, solo de su dueño, que revisa en el servidor, con el pedido bloqueado y su propia hora, el estado (`confirmado` o `aceptado`) y el límite (30 minutos antes de `ventana_inicio`, de `config/pedidos.php`); el estado `cancelado` sembrado, `cancelado_en` y su evento en una transacción, con el reembolso pendiente de pago-E16; la consulta del pedido dice si se puede cancelar y hasta qué hora de la plaza (`App\Pedidos\CancelacionDelPedido`; adenda del 2026-12-14 de ADR-0021) — test: `servidor/tests/Feature/Estados/CancelacionTest.php` — tamaño M
- [x] 7.2 estados-E20, estados-E31 y estados-E32: en el detalle del pedido, "Cancelar pedido" con su confirmación y la regla en palabras llanas; pasada la hora, sin botón, por qué ya no y el camino a Ayuda (lectura de Claude de C-259, por confirmar con Arthur); el pedido cancelado con cómo va su devolución, también como "Cancelado" en "Mis pedidos" (`movil/src/estados/CancelacionDelPedido.tsx`) — test: `movil/__tests__/estados/cancelacion.test.tsx` — tamaño M

## 8. Pulido del 2026-12-15

- [x] 8.1 estados-E24 y estados-E20: la hora del seguimiento lleva su día cuando no es de hoy en la plaza, y el pedido cancelado muestra lo que ocurrió y "Cancelado" al final, sin "Pendiente" (decisión del 2026-12-15) — test: `movil/__tests__/estados/seguimiento.test.tsx` y `cancelacion.test.tsx` — tamaño S

## 9. Como la lámina de la presentación (C-309)

- [x] 9.1 estados-E33: arriba de la lista de los cinco, la barra con un tramo por estado y su nombre (verde y con palomita los cumplidos, el color del estado el actual, gris los pendientes), oculta para el lector de pantalla, y la frase del estado actual que aprobó Arthur; el título "Detalle" sobre la lista (`movil/src/piezas/SeguimientoDelPedido.tsx`, `movil/src/estados/textos.ts`) — test: `movil/__tests__/estados/seguimiento.test.tsx` — tamaño S. Cambiada el 2026-12-29 por estados-E36 (C-362): la barra va sin nombres ni palomitas, y los cumplidos en el color de acción
- [x] 9.2 estados-E34: "Actualizado hace N s · se consulta cada 30 s", que cuenta cada segundo desde la última consulta que llegó y pasa a minutos pasado el minuto (`actualizadoEn` en `movil/src/estados/useSeguimiento.ts`) — test: `movil/__tests__/estados/consulta-periodica.test.tsx` y `movil/__tests__/estados/seguimiento.test.tsx` — tamaño S
- [x] 9.3 estados-E35: el diálogo de la app en todas las confirmaciones (`movil/src/piezas/Dialogo.tsx`) — test: `movil/__tests__/piezas/dialogo.test.tsx` — tamaño S

Cada tarea va en rojo, verde y refactor: primero el test que falla, con el identificador del escenario en su nombre; luego el código mínimo; luego la limpieza. Tamaños de S-006: S = 2 h, M = 5 h, L = 12 h.

## El aspecto del 2026-12-29 (C-362)

- [x] El estado que se lee de lejos (C-362) — estados-E36 y estados-E33:
  `movil/__tests__/estados/seguimiento.test.tsx`

## La hora en que estará lista la ropa (Orden de Cambio 3, sin firmar; C-370)

- [x] estados-E37: el seguimiento dice cuándo prometió la lavandería tener lista la ropa — test:
  `servidor/tests/Feature/PedidosLavanderia/HoraListaTest.php` y `movil/__tests__/estados/seguimiento.test.tsx` —
  tamaño S

## Horas

- **Listas** (grupos 0 a 5): 5 M y 6 S, **37 h**. Con la cancelación (grupo 7 y la 6.5, 2026-12-14): 7 M y 7 S, **49 h**. Las tareas 2.2 y 5.2, de C-263 (fotos al recolectar y confirmación de los botones), suman 10 h a las 27 h de antes. Antes de alinear con el modelo eran 23 h: la migración de 0.1 suma 2 h y la tarea 3.2, de C-188, otras 2 h.
- **Bloqueadas** (grupo 6): 2 M y 4 S, **18 h**: la 6.5 salió con C-259 y C-289.
- **Contra el plan:** el plan le da 17 h a este cambio (F-B03, M, y F-A12, L). Sin las bloqueadas, se pasa por 20 h (antes, por 10 h); con ellas, por 40 h (antes, por 30 h).
