Cada tarea va en rojo, verde y refactor: primero el test con el identificador del escenario en su nombre, que falla;
luego el código mínimo que lo pone en verde; al final, la limpieza con el test en verde. Tamaños de S-006, banda media:
S = 2 h, M = 5 h, L = 12 h. Mientras DD-014 siga abierta, los tests asignan el pedido directo en la base con una
fábrica.

## 0. Tablas y migración (`servidor/`)

- [x] 0.1 Migración de `repartidores`, `pedido_asignaciones` y `evidencias`, con sus llaves compuestas con la plaza y sus `created_at` y `updated_at` en `timestamptz`; más las llaves foráneas compuestas `(id_repartidores, id_plazas)` → `repartidores(id_repartidores, id_plazas)` de `pedidos` y de `calificaciones`, con `ON DELETE RESTRICT` y su índice; y sus modelos de Eloquent `Repartidor`, `PedidoAsignacion` y `Evidencia`, sobre `App\Models\Modelo`, que sostienen repartidor-E01 a repartidor-E30 (depende de la pregunta abierta de `design.md` sobre la plaza de un registro pendiente) — test: `servidor/tests/Feature/Repartidor/MigracionTest.php` y la prueba de esquema de `modelo-de-datos` (modelo-E01 a modelo-E17) — tamaño M
- [x] 0.2 Migración hacia adelante de `repartidores_plaza_check` para la baja de un registro no autorizado — test: `servidor/tests/Feature/Repartidor/MigracionTest.php` — tamaño S

## 1. Servidor (`servidor/`)

- [x] 1.1 repartidor-E01, repartidor-E02 y repartidor-E03: registro del repartidor con sus cinco datos y estado pendiente sin acceso a pedidos — test: `servidor/tests/Feature/Repartidor/RegistroTest.php` — tamaño S
- [x] 1.2 repartidor-E05, repartidor-E06, repartidor-E07, repartidor-E08 y repartidor-E09: recurso de repartidores en el panel de Filament, con alta en una plaza, suspensión, baja y edición, solo para la administración — test: `servidor/tests/Feature/Repartidor/GestionEnElPanelTest.php` — tamaño M
- [x] 1.3 repartidor-E10, repartidor-E12 y repartidor-E30: API de pedidos asignados, solo los suyos, de su plaza y con el pago acreditado (`pedidos.confirmado_en`), en el componente de autorización — test: `servidor/tests/Feature/Repartidor/PedidosAsignadosTest.php` — tamaño S
- [x] 1.4 repartidor-E15, repartidor-E16 y repartidor-E17: aceptar, y rechazar con motivo obligatorio, en `pedido_asignaciones` — test: `servidor/tests/Feature/Repartidor/AceptarORechazarTest.php` — tamaño S
- [x] 1.5 repartidor-E19, repartidor-E20 y repartidor-E21: transiciones Recolectado, En tránsito y Entregado, sin saltos, retrocesos ni cambios de otro repartidor — test: `servidor/tests/Feature/Repartidor/EstadosDelRepartidorTest.php` — tamaño S
- [x] 1.6 repartidor-E23: guardar la foto de evidencia en el bucket privado, ligada al pedido en `evidencias` — test: `servidor/tests/Feature/Repartidor/EvidenciaDeEntregaTest.php` — tamaño S
- [x] 1.7 repartidor-E25: historial de entregas completadas, solo las suyas — test: `servidor/tests/Feature/Repartidor/HistorialDeEntregasTest.php` — tamaño S
- [x] 1.8 repartidor-E28: entregas del día y de la semana en la zona horaria de la plaza — test: `servidor/tests/Feature/Repartidor/EstadisticasTest.php` — tamaño S
- [x] 1.9 repartidor-E31: baja de un pendiente que nunca se autorizó — test: `servidor/tests/Feature/Repartidor/GestionEnElPanelTest.php` — tamaño S
- [x] 1.10 repartidor-E34, repartidor-E35 y repartidor-E36: Recolectado del repartidor solo con sus fotos de evidencia, guardadas en el bucket privado y ligadas al pedido en `evidencias` con `tipo = 'recoleccion'`, en la misma transacción que el cambio de estado, que las exige en `App\Pedidos\CambioDeEstado`; la migración hacia adelante que admite ese tipo, y el máximo en `config/fotos.php` (C-257, DD-110) — test: `servidor/tests/Feature/Repartidor/EvidenciaDeRecoleccionTest.php` y `servidor/tests/Feature/Repartidor/MigracionTest.php` — tamaño M
- [x] 1.12 repartidor-E06, repartidor-E07 y repartidor-E44: la suspensión cierra sus sesiones y no lo deja entrar, con su motivo, y sus pedidos en curso y sus ofertas abiertas quedan para reasignar, con la lectura provisional de DD-104 (la DD sigue abierta; P9 c de la auditoría del 2026-12-15) — test: `servidor/tests/Feature/Socios/AccesoDeLosSociosTest.php` y `servidor/tests/Feature/Repartidor/GestionEnElPanelTest.php` — tamaño M
- [x] 1.11 repartidor-E23 y repartidor-E24: la foto de la entrega, obligatoria (C-263, que con C-257 cierra DD-110): Entregado sin foto se rechaza con 422 en la petición y en `App\Pedidos\CambioDeEstado`, y la foto y el cambio van en la misma transacción (`App\Pedidos\FotosDeEvidencia`, que reemplaza a `EvidenciaDeEntrega`) — test: `servidor/tests/Feature/Repartidor/EvidenciaDeEntregaTest.php` — tamaño S
- [x] 1.13 repartidor-E23, repartidor-E24 y repartidor-E45: Entregado con `fotos[0]`… de una a `config/fotos.php` `maximo_por_entrega` (3), como Recolectado, y `siguiente.fotos` también cuando el paso siguiente es Entregado (C-305) — test: `servidor/tests/Feature/Repartidor/EvidenciaDeEntregaTest.php` — tamaño S

## 2. App (`movil/`)

- [x] 2.1 repartidor-E01, repartidor-E02 y repartidor-E03: pantalla de registro con foto y pantalla de espera de autorización — test: `movil/__tests__/repartidor/registro.test.tsx` — tamaño S
- [x] 2.2 repartidor-E10 y repartidor-E11: lista de pedidos asignados con consulta cada 30 s mientras está abierta — test: `movil/__tests__/repartidor/pedidos-asignados.test.tsx` — tamaño S
- [x] 2.3 repartidor-E15, repartidor-E16 y repartidor-E17: aceptar, y rechazar con motivo obligatorio — test: `movil/__tests__/repartidor/aceptar-o-rechazar.test.tsx` — tamaño S
- [x] 2.4 repartidor-E19 y repartidor-E20: botones Recolectado, En tránsito y Entregado, en orden — test: `movil/__tests__/repartidor/estados.test.tsx` — tamaño S
- [x] 2.5 repartidor-E23: foto de evidencia al marcar Entregado — test: `movil/__tests__/repartidor/evidencia.test.tsx` — tamaño S
- [x] 2.6 repartidor-E25: pantalla del historial de entregas — test: `movil/__tests__/repartidor/historial.test.tsx` — tamaño S
- [x] 2.7 repartidor-E28: pantalla de estadísticas — test: `movil/__tests__/repartidor/estadisticas.test.tsx` — tamaño S
- [x] 2.8 repartidor-E08: los datos del repartidor en la cabecera de Pedidos asignados — test: `movil/__tests__/repartidor/perfil-en-sus-pedidos.test.tsx` — tamaño S
- [x] 2.9 repartidor-E32, repartidor-E33, repartidor-E34 y repartidor-E36: "Recolectado" abre la evidencia de la recolección, solo con la cámara, con sus miniaturas, quitar y tomar otra, de una al máximo que da el servidor, y "Terminar" que sube las fotos y marca Recolectado; si falla, el pedido no cambia y las fotos se quedan (C-257, DD-110). La pantalla, la pieza `CampoDeFotos` y `RecoleccionConFotos` las comparte la lavandería (estados-E25) — test: `movil/__tests__/repartidor/recoleccion.test.tsx` — tamaño M
- [x] 2.10 repartidor-E23 y repartidor-E24: "Marcar entregado" solo con la foto, solo de la cámara; sin ella, el botón no se puede tocar y dice qué falta (C-263) — test: `movil/__tests__/repartidor/evidencia.test.tsx` — tamaño S
- [x] 2.11 repartidor-E37: "Aceptar" y "Marcar como en tránsito" dicen la acción y piden confirmación con el folio (`src/piezas/confirmar.ts`); "Marcar como recolectado" y "Marcar como entregado" abren la pantalla de sus fotos (auditoría de la app, hallazgo M2; C-263) — test: `movil/__tests__/repartidor/confirmaciones.test.tsx` — tamaño S
- [x] 2.12 repartidor-E45: la entrega usa la pieza de varias fotos de la recolección; "Tomar otra foto" agrega hasta el máximo que da el servidor, no reemplaza (C-305) — test: `movil/__tests__/repartidor/evidencia.test.tsx` — tamaño S

## 3. Bloqueadas: no entran al sprint hasta cerrar su fila

- [x] 3.1 repartidor-E04, con la lectura provisional de DD-053 (la DD sigue abierta): la cuenta del repartidor lleva solo su rol, como ya hacía el registro (`App\Repartidores\RegistroDeRepartidor`), y entra a su módulo — test: `servidor/tests/Feature/Repartidor/RegistroTest.php` y `servidor/tests/Feature/Registro/CuentasDePruebaPorPapelTest.php` — tamaño S
- [x] 3.2 repartidor-E04, con la lectura provisional de DD-053: la entrada al registro del repartidor en la app, con la pestaña "Repartir" de "¿Quieres pedir o repartir?" (C-256; A8 de la auditoría del 2026-12-07) — test: `movil/__tests__/registro/eleccion.test.tsx` y `movil/__tests__/repartidor/registro.test.tsx` — tamaño S
- [x] 3.3 repartidor-E13 (en parte, C-260; lo demás, lectura provisional de DD-014): asignar un pedido a un repartidor, a mano y sin algoritmo — entró con las tareas 4.1 a 4.9 — tamaño M
- [x] 3.4 repartidor-E14 (lectura provisional de DD-054): aviso FCM al repartidor cuando se le asigna un pedido — test: `servidor/tests/Feature/Repartidor/AvisoDeAsignacionTest.php` — tamaño S
- [x] 3.5 repartidor-E14 (implementación provisional de DD-054; la DD sigue abierta): recibir el aviso y, al tocarlo, abrir la lista. Verlo en un teléfono espera las llaves de Firebase (avisos-E17) — test: `movil/__tests__/repartidor/aviso-de-asignacion.test.tsx` — tamaño S
- [x] 3.6 repartidor-E18 (lectura provisional de DD-014): el pedido rechazado queda para asignar, con quién lo rechazó y por qué — test: `servidor/tests/Feature/Repartidor/AsignacionTest.php` — tamaño S
- [ ] 3.7 repartidor-E22 (bloqueada: DD-022 y DD-140): mapear los estados del repartidor a los cinco del usuario en 60 s o menos — test: `servidor/tests/Feature/Repartidor/ReflejoEnElUsuarioTest.php` — tamaño S
- [x] 3.8 repartidor-E24: desbloqueada por C-263, que con C-257 cierra DD-110 (foto obligatoria al recolectar y al entregar, solo con la cámara); entró con las tareas 1.11 y 2.10, sin tamaño propio
- [x] 3.9 repartidor-E26, E29 y E46 a E49 (implementación provisional del 2026-12-19, C-318, decisión 5 del acta del 2026-12-19; DD-019 y DD-013 siguen abiertas): la tarifa por entrega de la plaza en `parametros_plaza`, el monto fijado al aceptar en `pedidos.monto_repartidor`, y el monto y el ingreso total acumulado en el historial y las estadísticas — test: `servidor/tests/Feature/Repartidor/MontosTest.php` — tamaño S
- [x] 3.10 repartidor-E26, E29, E46 y E48 (implementación provisional del 2026-12-19, C-318; DD-019 y DD-013 siguen abiertas): mostrar el monto de cada entrega, el ingreso total acumulado, las entregas sin monto y que el monto es informativo — test: `movil/__tests__/repartidor/montos.test.tsx` — tamaño S
- [x] 3.11 repartidor-E27 (desbloqueada el 2026-12-07: C-200; M12 de la auditoría, C-263): calificación recibida por entrega y su promedio — test: `servidor/tests/Feature/HistorialLavanderia/CalificacionRecibidaTest.php` — tamaño S. El usuario califica al repartidor desde el 2026-12-15 (historial-E14; `servidor/tests/Feature/Historial/QuienRecibeLaCalificacionTest.php`)
- [x] 3.12 repartidor-E27 (desbloqueada el 2026-12-07: C-200; M12 de la auditoría, C-263): mostrar la calificación recibida y el promedio — test: `movil/__tests__/repartidor/historial.test.tsx` y `estadisticas.test.tsx` — tamaño S

## 4. La asignación y lo mínimo para atender el pedido (2026-12-15; hallazgos A6, M8, D2 e I10; C-260)

- [x] 4.1 Migración hacia adelante `2026_12_15_100000_asignar_pedidos_a_repartidores`: `repartidores.id_lavanderias`, oferta `retirado` con `retirado_en` e `id_usuarios`, índice único de una sola aceptada — test: `servidor/tests/Feature/Repartidor/MigracionDeLaAsignacionTest.php` — tamaño S
- [x] 4.2 repartidor-E38 a E40: `AsignacionDeRepartidor`, idempotente, que retira la oferta abierta al reasignar — test: `servidor/tests/Feature/Repartidor/AsignacionTest.php` — tamaño M
- [x] 4.3 repartidor-E38 y E41: las rutas de la administración y de la lavandería, con `repartidoresQueAsigna()` — tests: `AsignacionTest.php` y `servidor/tests/Feature/AdministracionEnLaApp/AsignacionDelMonitoreoTest.php` (contratos con la app) — tamaño S
- [x] 4.4 repartidor-E38, E40 y E41: "Asignar repartidor" en el monitoreo del panel y "Lavandería" en la lista de repartidores — test: `servidor/tests/Feature/Repartidor/AsignacionEnElPanelTest.php` — tamaño S
- [x] 4.5 repartidor-E14: el aviso al repartidor y su teléfono — test: `servidor/tests/Feature/Repartidor/AvisoDeAsignacionTest.php` — tamaño S
- [x] 4.6 La siembra local: un repartidor de prueba ligado a cada lavandería de prueba de Durango y de La Laguna, y la oferta por la operación — test: `servidor/tests/Feature/Repartidor/CuentaDeDesarrolloTest.php` — tamaño S
- [x] 4.7 repartidor-E38 a E42: la asignación en la app de la administración, desde el monitoreo — test: `movil/__tests__/asignacion/asignacion-de-la-administracion.test.tsx` y `movil/__tests__/administracion/contratos.test.ts` — tamaño M
- [x] 4.8 repartidor-E41 y E42: la asignación en la app de la lavandería, desde sus pedidos — test: `movil/__tests__/asignacion/asignacion-de-la-lavanderia.test.tsx` — tamaño M
- [x] 4.9 A.4.3: el recorrido completo con la asignación de la operación nueva — test: `AsignacionTest.php`, `test_a43_el_recorrido_completo_con_la_asignacion` — tamaño S
- [x] 4.10 pedidos-lavanderia-E04 y repartidor-E43: el cliente y las direcciones para quien atiende el pedido, con "Llamar" y "Abrir en el mapa" — tests: `servidor/tests/Feature/PedidosLavanderia/DatosDelClienteTest.php` y `movil/__tests__/asignacion/datos-del-cliente.test.tsx` — tamaño M

## 5. Los repartidores de la lavandería (2026-12-21; C-320, fuera del contrato, DD-159)

- [x] 5.1 repartidor-E50 a E52: la lista y el registro en la API, y el alta solo en la plaza de su lavandería — test: `servidor/tests/Feature/Repartidor/RepartidoresDeLaLavanderiaTest.php` — tamaño S
- [x] 5.2 repartidor-E50 a E52: "Mis repartidores" en la app de la lavandería — test: `movil/__tests__/lavanderia/repartidores.test.tsx` — tamaño S
- [x] repartidor-E53: la asignación dice de quién es cada repartidor — test: `movil/__tests__/asignacion/` — tamaño S

## 6. El tipo de vehículo, de una lista (2026-12-29; C-364)

- [x] 6.1 repartidor-E58: la lista en la API y en el panel — tests: `servidor/tests/Feature/Repartidor/RegistroTest.php`, `RepartidoresDeLaLavanderiaTest.php` y `GestionEnElPanelTest.php` — tamaño S
- [x] 6.2 repartidor-E58: el selector en los tres formularios de la app — test: `movil/__tests__/repartidor/tipo-de-vehiculo.test.tsx` — tamaño S

## Horas

- **Este archivo:** 60 h listas para entrar y 25 h bloqueadas, 85 h en total.
- **Contra la versión anterior (81 h):** 4 h más, de C-263 (`acta-2026-12-07-stripe-y-papeles.md`), que cierra DD-110:
  la foto obligatoria al entregar (1.11, S, y 2.10, S, que reemplazan a la 3.8 bloqueada, S) y la confirmación de
  Aceptar y En tránsito, hallazgo M2 de la auditoría de la app (2.11, S).
- **Antes (71 h):** 10 h más, de la foto al recolectar que pidió Arthur el 2026-12-07 (C-257,
  `acta-2026-12-07-stripe-y-papeles.md`), que responde DD-110 para la recolección: el servidor (1.10, M) y la app (2.9,
  M). La tarea 3.8 sigue bloqueada, ahora solo por la evidencia de entrega.
- **Antes (65 h):** 6 h más, de lo que decidió el concilio del 2026-11-24, por delegación de Arthur
  (C-245; `acta-2026-11-20-modelo-y-pasarela.md`, decisiones 54 y 55): la migración hacia adelante del `CHECK` (0.2, S),
  la baja del registro que nunca se autorizó (1.9, S) y los datos del repartidor en la cabecera de Pedidos asignados
  (2.8, S).
- **Antes (60 h):** 5 h más, de la migración y los modelos (0.1, M). repartidor-E30 entra en la tarea 1.3 sin cambiar
  su tamaño: es un filtro más sobre la misma consulta.
- **Contra el plan:** el plan de sprints le da 21 h a este cambio (F-C01, S; F-C02, M; F-C03, M; F-C04, S; F-C05, S;
  F-D02, M). La diferencia pasa de 60 h a 64 h.
