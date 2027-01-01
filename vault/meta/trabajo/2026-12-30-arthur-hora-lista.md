---
estado: vigente
grado: B
fuente: sesión con Arthur Naranjo del 2026-12-30
fecha: 2026-12-30
dueño: Arthur Naranjo
rama: feat/pedidos-lavanderia-hora-lista
situacion: terminada
toca: servidor/ y movil/ (aceptar un pedido y su seguimiento), openspec de pedidos-de-la-lavanderia y estados-del-pedido, modelo-de-datos, orden de cambio 3
---
# La hora en que estará lista la ropa (Orden de Cambio 3)

**Para qué.** Tenerla hecha para cuando se firme (C-369 y C-370, [[acta-2026-12-30-excepcion-orden-de-cambio-3]]).
Escenarios: pedidos-lavanderia-E24 a E28 y estados-E37.

**El PR** se abre antes de la firma por C-372 ([[acta-2026-12-30-pr-de-la-orden-de-cambio-3]]).

**La rama** sale de `docs/orden-de-cambio-3-plan`, que sale de `feat/registro-sesion-sin-uso`: se une después de ellas.

## Cómo quedó

- **Servidor:** 2,197 pruebas en verde. En la corrida completa fallaron 5, y se corrigieron las pruebas, no el código: cuatro
  recorren todas las rutas con un cuerpo que no llevaba la hora, y una compara la lista de columnas de `pedidos`. Se
  repitieron su carpeta y su clase. Pint y PHPStan sin errores.
- **App:** 3,166 pruebas en verde; tsc y eslint sin errores. Después se arregló el ancho de las horas sueltas del selector y
  se repitieron las 62 pruebas de la agenda, de la tableta y de aceptar.
- **En el emulador,** con un servidor local y datos de prueba: la lavandería acepta un pedido para el jueves a las 10:00; su
  lista y el seguimiento de quien lo hizo muestran ese día y esa hora; un pedido aceptado antes no muestra nada; sin hora
  elegida no se puede aceptar.

## Lo que falta

- **La firma de la Orden de Cambio 3.** El PR se abre sin ella (C-372); unirlo lo decide Nadir.
- Las respuestas de EL CLIENTE a [[DD-151]] y el plazo y el precio de [[DD-161]].
- Al publicarla: correr la migración y actualizar la app de las lavanderías el mismo día. Una app sin actualizar no puede
  aceptar pedidos.
- El servidor de la prueba por internet no lleva este cambio.
