---
estado: vigente
grado: B
fuente: sesión con Arthur Naranjo del 2026-12-29
fecha: 2026-12-29
dueño: Arthur Naranjo
rama: feat/registro-sesion-sin-uso
situacion: terminada
toca: servidor/, movil/src/sesion, openspec de registro y de la administración en la app, ADR-0018, ADR-0022
---
# La sesión de la app que nadie usa se cierra sola

**Para qué.** Arthur notó que la sesión no se cierra nunca (C-368, [[acta-2026-12-29-sesion-sin-uso]]). Escenario: registro-E42.

**Toca.** Cómo da por buena una sesión el servidor, y el aviso del inicio de sesión en la app.

**La rama** sale de `feat/repartidor-tipo-de-vehiculo`: se une después de ella.

**Cómo quedó.** Servidor: 2,174 pruebas en verde. App: 3,146 pruebas en verde. En el servidor de pruebas, por internet, la sesión
de un repartidor sirve a las 23 horas sin uso y se rechaza a las 25; la de un usuario sirve a los 29 días y se rechaza pasados los
30. Falta ver el mensaje en un teléfono.

**Pull request.** Por abrir: lo publica Arthur después del PR del tipo de vehículo.
