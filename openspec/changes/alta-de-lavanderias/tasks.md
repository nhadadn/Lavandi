Cada tarea se hace en rojo, verde y refactor: primero el test que falla, con el identificador del escenario en su
nombre; luego el código mínimo que lo pone en verde; luego la limpieza con el test en verde. Tamaños de S-006: S = 2 h,
M = 5 h, L = 12 h.

## 0. Base de datos en el servidor

- [x] 0.1 modelo-E01 a modelo-E17 sobre `lavanderias`: migración que la completa con `estado` (`CHECK` de `pendiente`, `activa`, `suspendida` y `baja`, obligatorio, por omisión `activa`) y `aprobada_en` (opcional), y llena `aprobada_en` en las filas que ya existen; el modelo `Lavanderia` (de `perfil-de-lavanderia`) recibe los dos campos, sin cambiar su `$table` ni su `$primaryKey` — test: `servidor/tests/Feature/AltaLavanderias/MigracionTest.php` y la prueba de esquema de `modelo-de-datos` — tamaño S

## 1. Registro de la lavandería en el servidor

- [x] 1.1 alta-lavanderias-E01, alta-lavanderias-E02: registro completo y registro incompleto, con la foto en el almacenamiento S3 privado — test: `servidor/tests/Feature/AltaLavanderias/RegistroTest.php` — tamaño M
- [x] 1.2 alta-lavanderias-E05, alta-lavanderias-E06: los tres tipos de servicio con su precio por kilo y el rechazo de cualquier otro tipo — test: `servidor/tests/Feature/AltaLavanderias/ServiciosYPreciosTest.php` — tamaño S
- [x] 1.3 alta-lavanderias-E09, alta-lavanderias-E10: plaza según la dirección, con la geocodificación simulada, y rechazo fuera de las zonas — test: `servidor/tests/Feature/AltaLavanderias/PlazaPorDireccionTest.php` — tamaño S

## 2. Perfil y ventanas en el servidor

- [x] 2.1 alta-lavanderias-E18, alta-lavanderias-E20: la lavandería edita su información y no puede editar la de otra — test: `servidor/tests/Feature/AltaLavanderias/PerfilTest.php` — tamaño S
- [x] 2.2 alta-lavanderias-E21, alta-lavanderias-E22: ventanas de una hora por día de la semana y rechazo de las que no duran una hora — test: `servidor/tests/Feature/AltaLavanderias/VentanasTest.php` — tamaño S
- [x] 2.3 alta-lavanderias-E25: una dirección nueva en otra plaza se rechaza en la app y en el panel — test: `servidor/tests/Feature/AltaLavanderias/PerfilTest.php` y `servidor/tests/Feature/AltaLavanderias/PanelEdicionTest.php` — tamaño S
- [x] 2.4 alta-lavanderias-E26 a E30: descripción y fotos en la edición del socio — test: `servidor/tests/Feature/AltaLavanderias/DescripcionYFotosTest.php` — tamaño M

## 3. Gestión de lavanderías en el panel de Filament

- [x] 3.1 alta-lavanderias-E13: lista de lavanderías con su estado y su plaza, y edición con las validaciones del registro — test: `servidor/tests/Feature/AltaLavanderias/PanelEdicionTest.php` — tamaño M
- [x] 3.2 alta-lavanderias-E14, alta-lavanderias-E15: suspender (`estado = 'suspendida'`) y levantar la suspensión (de vuelta a `activa` si `aprobada_en` tiene fecha, a `pendiente` si no), con su efecto en la búsqueda y en los pedidos nuevos — test: `servidor/tests/Feature/AltaLavanderias/PanelSuspensionTest.php` — tamaño S
- [x] 3.3 alta-lavanderias-E17: baja (`estado = 'baja'`, sin `deleted_at`) que conserva la lavandería y sus pedidos en la base — test: `servidor/tests/Feature/AltaLavanderias/PanelBajaTest.php` — tamaño S
- [x] 3.4 alta-lavanderias-E31 — test: `servidor/tests/Feature/AltaLavanderias/PanelEdicionTest.php` — tamaño S

## 4. Pantallas del Módulo B en la app

- [x] 4.1 alta-lavanderias-E03: pantalla de registro, con la foto tomada o elegida y comprimida con los parámetros de configuración — test: `movil/__tests__/alta-lavanderias/registro.test.tsx` — tamaño M
- [x] 4.2 alta-lavanderias-E19: pantalla de perfil y horarios, con las ventanas de disponibilidad y los errores del servidor por campo — test: `movil/__tests__/alta-lavanderias/perfil-y-horarios.test.tsx` — tamaño M
- [x] 4.3 alta-lavanderias-E26 a E30 en Perfil y horarios — test: `movil/__tests__/alta-lavanderias/descripcion-y-fotos.test.tsx` — tamaño M

## 5. Bloqueadas: no entran al sprint mientras su fila siga abierta

- [x] 5.1 alta-lavanderias-E04: entrada al registro de lavandería, con la lectura provisional de DD-053 (la DD sigue abierta; A7 de la auditoría del 2026-12-07): el socio invitado inicia sesión y su módulo le abre el registro — test: `movil/__tests__/alta-lavanderias/entrada.test.tsx` y `servidor/tests/Feature/AltaLavanderias/InvitacionDeSociosTest.php` — tamaño S
- [x] 5.2 alta-lavanderias-E11, alta-lavanderias-E12: alta en el panel y lavandería registrada sin alta, desbloqueadas el 2026-12-07 (C-256; A9 de la auditoría, C-263) — test: `servidor/tests/Feature/AltaLavanderias/PanelAltaTest.php` — tamaño M
- [x] 5.3 alta-lavanderias-E07: precio del lavado en seco por kilo, como dice el contrato (Módulo A #5; P8 c de la auditoría del 2026-12-15); la pregunta 6 a EL CLIENTE (DD-010, BR-16) lo puede cambiar. `ServiciosYVentanas::UNIDAD_POR_TIPO` con los tres; el formulario del socio, el del panel y la edición de la administración en la app lo ofrecen; las lavanderías de prueba de Durango y de La Laguna lo siembran con precio de prueba — test: `servidor/tests/Feature/AltaLavanderias/ServiciosYPreciosTest.php`, `servidor/tests/Feature/PerfilLavanderia/PerfilTest.php`, `movil/__tests__/alta-lavanderias/registro.test.tsx` y `movil/__tests__/administracion/edicion-de-lavanderia.test.tsx` — tamaño S
- [ ] 5.4 alta-lavanderias-E08: reglas del precio, bloqueada por DD-010 — test: `servidor/tests/Feature/AltaLavanderias/ServiciosYPreciosTest.php` — tamaño S
- [x] 5.5 alta-lavanderias-E16, E36 y E37: la suspensión y la baja le quitan el acceso al socio y dejan sus pedidos en curso para reasignar, con la lectura provisional de DD-104 (la DD sigue abierta; P9 c de la auditoría del 2026-12-15; M5, U1 y D6). Una sola regla para los dos socios: `Autorizacion::motivoSinAcceso()`, `App\Identidad\SesionesDeLaCuenta` y `Pedido::paraReasignar()` — test: `servidor/tests/Feature/Socios/AccesoDeLosSociosTest.php` y `servidor/tests/Feature/AltaLavanderias/PanelSuspensionTest.php` — tamaño M
- [ ] 5.6 alta-lavanderias-E23: cupo por ventana, bloqueada por BR-17 y DD-099 — test: `servidor/tests/Feature/AltaLavanderias/VentanasTest.php` — tamaño S
- [ ] 5.7 alta-lavanderias-E24: ventanas fuera del horario de atención, bloqueada por DD-078 — test: `servidor/tests/Feature/AltaLavanderias/VentanasTest.php` — tamaño S

## 6. La invitación del socio (A7 de la auditoría del 2026-12-07; lectura provisional de DD-053)

- [x] 6.1 alta-lavanderias-E32 a E35: `App\Identidad\InvitacionDeSocioLavanderia`, con su validación y su alta compartidas por el panel (acción "Invitar socio lavandería" de la lista) y la API (`POST /api/administracion/lavanderias/invitaciones`, administracion-app-E82); el correo `EnlaceDeInvitacion`, con el token y la página de la recuperación — test: `servidor/tests/Feature/AltaLavanderias/InvitacionDeSociosTest.php` y `servidor/tests/Feature/AdministracionEnLaApp/InvitacionDeSociosTest.php` — tamaño M

## 7. En tableta y en celular (C-314 y C-318)

- [x] 7.1 alta-lavanderias-E38: el registro y el perfil y horarios en una columna de lectura en tableta; en celular,
  como antes — test: `movil/__tests__/lavanderia/tableta.test.tsx` — tamaño S

## 8. Qué foto pide la app (C-331)

- [x] 8.1 alta-lavanderias-E39: el registro y el perfil dicen qué mostrar en las fotos — test:
  `movil/__tests__/alta-lavanderias/registro.test.tsx` y `descripcion-y-fotos.test.tsx` — tamaño S

## 9. Unir mi lavandería desde el registro (C-354)

- [x] 9.1 alta-lavanderias-E40 y E41 en el servidor: `POST /api/socio/registro` — test:
  `servidor/tests/Feature/AltaLavanderias/RegistroDelSocioTest.php` y
  `servidor/tests/Feature/Registro/LimiteDeIntentosDeLasEntradasTest.php` — tamaño S
- [x] 9.2 alta-lavanderias-E40 y E41 en la app: la tercera opción del registro y su pantalla — test:
  `movil/__tests__/alta-lavanderias/entrada.test.tsx` y `movil/__tests__/registro/eleccion.test.tsx` — tamaño S

## 10. La dirección del negocio, con ayuda (C-358)

- [x] 10.1 alta-lavanderias-E42 en el servidor: las sugerencias de la calle y la elegida, también para la cuenta de socio
  lavandería — test: `servidor/tests/Feature/Direcciones/SugerenciasDeCalleTest.php` y
  `servidor/tests/Feature/Autorizacion/RolPorModuloTest.php` — tamaño S
- [x] 10.2 alta-lavanderias-E42 y E43 en la app: la ayuda de la dirección del pedido en una pieza compartida
  (`movil/src/direcciones/useDireccionAsistida.ts` y `CamposDelTerritorio.tsx`), en el registro y en el perfil — test:
  `movil/__tests__/alta-lavanderias/direccion-asistida.test.tsx` y
  `movil/__tests__/administracion/edicion-de-lavanderia.test.tsx` — tamaño M

## Horas

- **Listas para el sprint** (grupos 0 a 4): 6 tareas M y 9 tareas S, **48 h**. Antes de alinear con el modelo eran
  32 h; la migración de 0.1 suma 2 h, el escenario E25 de 2.3 otras 2 h, y la descripción y las fotos del perfil
  (alta-lavanderias-E26 a E31: 2.4, 3.4 y 4.3, dos M y una S) 12 h más.
- **Bloqueadas** (grupo 5), tamaño tentativo: 2 M y 5 S, **20 h**, sin cambio.
- **Contra el plan:** el plan de sprints le da **15 h** a este cambio (F-B01, F-D01 y F-B06, tres M). Las listas pasan
  el plan por 33 h (antes, por 21 h); con las bloqueadas, por 53 h (antes, por 41 h).
