---
estado: vigente
grado: B
fuente: sesión con Arthur Naranjo del 2026-12-29
fecha: 2026-12-29
dueño: Arthur Naranjo
rama: feat/repartidor-tipo-de-vehiculo
situacion: terminada
toca: movil/, servidor/, openspec de repartidor, modelo-de-datos.md, la Orden de Cambio de la hora
---
# El tipo de vehículo del repartidor, de una lista

**Para qué.** Arthur lo pidió al dar de alta a un repartidor (C-364, [[acta-2026-12-29-tipo-de-vehiculo]]).

**Toca.** El registro del repartidor, el que hace su lavandería y la edición de la administración, en la app y en el panel; y la
regla del servidor. Escenario: repartidor-E58.

**La rama** sale de `feat/base-aspecto-nuevo`, la del PR #17: se une después de él.

**Cómo quedó.** Los cuatro formularios usan la lista y el servidor rechaza lo que no está en ella. Servidor: 2,166 pruebas en
verde. App: 3,140 pruebas en verde sobre `7e0106fc`. Falta verla en un teléfono: el servidor de pruebas se quedó sin dirección
al suspenderse la PC.

**Pull request.** Por abrir: lo publica Arthur después del #16 y del #17.
