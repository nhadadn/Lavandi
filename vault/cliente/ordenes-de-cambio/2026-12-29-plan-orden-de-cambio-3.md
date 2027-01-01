---
estado: borrador
grado: B
fuente: código en 0df3c74b; 2026-12-28-oc-borrador-hora-en-que-estara-lista-la-ropa.md; acta-2026-12-29-adelantar-la-orden-de-cambio-3.md (C-369)
fecha: 2026-12-29
dueño: Arthur Naranjo
---
# Plan de trabajo — Orden de Cambio 3, la hora en que estará lista la ropa

**Ya se construyó, el 2026-12-30, en la rama `feat/pedidos-lavanderia-hora-lista`,** por la excepción de C-370
([[acta-2026-12-30-excepcion-orden-de-cambio-3]]). Su PR se abre antes de la firma por C-372
([[acta-2026-12-30-pr-de-la-orden-de-cambio-3]]); la Orden de Cambio 3 sigue sin firmar ([[2026-12-28-oc-borrador-hora-en-que-estara-lista-la-ropa]]; `NSV-2026-001-v8.pdf:8:Cláusula IV`; `CLAUDE.md` §2-bis).
También le sirve a Arthur para estimar el plazo que falta en el documento ([[DD-161]]).

## Lo que hay que responder antes

| # | Pregunta | Quién | Si cambia, qué mueve |
|---|---|---|---|
| 1 | ¿Basta la hora en que la ropa está lista, o quiere la de llegada a la casa? ([[DD-151]]) | EL CLIENTE | Todo: la llegada depende también del repartidor |
| 2 | Si la lavandería se atrasa, ¿puede cambiar la hora y se le avisa a quien pidió? ([[DD-151]]) | EL CLIENTE | Agrega una pantalla, una ruta y un aviso |
| 3 | ¿De cuánto en cuánto se elige la hora, y hasta cuántos días adelante? | EL CLIENTE | Solo las opciones de la pantalla |

## Escenarios, sin numerar

Así se planearon. Los definitivos son pedidos-lavanderia-E24 a E28 y estados-E37.

1. La lavandería acepta con día y hora: el pedido queda aceptado y guarda las dos cosas juntas.
2. Sin día y hora no se acepta: el servidor lo rechaza con su mensaje y el pedido no cambia.
3. Una hora que ya pasó, o anterior al fin de la recolección, se rechaza.
4. Un pedido ya respondido no cambia su hora.
5. Una lavandería no puede poner la hora en un pedido ajeno, ni sabe que existe.
6. La hora se ve en la zona horaria de la plaza.
7. La lista de la lavandería muestra el día y la hora.
8. El seguimiento de quien pidió los muestra.
9. Un pedido aceptado antes de este cambio, sin hora, se ve como hoy.

El 3 es propuesta de Claude: la Orden de Cambio no lo dice. Rechazar un pedido sigue igual.

## Qué se toca

| Parte | Archivo | Cambio |
|---|---|---|
| Base de datos | migración nueva en `servidor/database/migrations/` | Una columna con fecha y hora en `pedidos`, que puede ir vacía |
| Servidor, aceptar | `servidor/app/Http/Controllers/Api/PedidosDeLaLavanderiaController.php`, `aceptar()` | Hoy no recibe nada; recibiría el día y la hora |
| Servidor, validación | archivo nuevo, como `servidor/app/Http/Requests/RechazarPedidoRequest.php` | Escenarios 2 y 3 |
| Servidor, guardado | `servidor/app/Pedidos/CambioDeEstado.php`, `aceptar()` | Guardar la hora en la misma transacción que el estado |
| Servidor, respuestas | `PedidoDeLaLavanderiaResource.php` y `PedidoResource.php` | Agregar la hora |
| App, elegir la hora | pantalla nueva en `movil/app/lavanderia/pedidos/`, con `movil/src/piezas/SelectorDeFechaYHora.tsx` si le sirve | Reemplaza la confirmación de hoy al tocar Aceptar |
| App, mandar | `movil/src/pedidos-lavanderia/api.ts` y `useAccionesDeLaLavanderia.ts` | Mandar la hora al aceptar |
| App, lista | `movil/src/piezas/TarjetaDePedidoDeLavanderia.tsx` | Mostrar la hora |
| App, seguimiento | `movil/src/piezas/SeguimientoDelPedido.tsx` y `movil/app/pedido/seguimiento/[id].tsx` | Mostrar la hora |

Pruebas que aceptan un pedido y cambian con esto: `AceptarTest.php` y `Soporte/PedidosDeLaLavanderiaDePrueba.php` en
`servidor/tests/Feature/PedidosLavanderia/`, `movil/__tests__/pedidos-lavanderia/aceptar.test.tsx` y
`movil/.maestro/estados/preparar-pedido.ps1`.

## Orden

Hecho: la spec, el servidor, la app y sus pruebas. Falta, al firmarse:

1. Archivar la Orden de Cambio firmada y cerrar [[DD-151]] y [[DD-161]].
2. Ajustar lo que cambien las respuestas de arriba.
3. Quitar "SIN FIRMAR" de las citas de `openspec/` y del código.
4. Traer `main`, correr las dos baterías completas y probar en un teléfono.
5. El pull request.

## Riesgo

Una app ya instalada, sin actualizar, no manda la hora: no podría aceptar pedidos. El servidor y la app se publican juntos, y
las lavanderías actualizan antes de que el servidor la exija.
