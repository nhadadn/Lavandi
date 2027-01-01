Cada tarea va en rojo, verde y refactor: primero el test que falla, luego el código mínimo, luego la limpieza. Una
tarea sin test en verde no se marca. Tamaños de S-006: S = 2 h, M = 5 h, L = 12 h. Requiere `plazas-y-zonas` y la
tarea 1.1 de `perfil-de-lavanderia`, la migración que crea `lavanderias` y `calificaciones`; en el plan, ese cambio va
después (ver `design.md`, Open Questions). Este cambio no crea tablas.

## 1. Lavanderías de prueba y consulta de cercanas

- [x] 1.1 cercanas-E06, cercanas-E07, cercanas-E10, cercanas-E11 (`servidor/`): lavanderías de prueba sembradas en
  `lavanderias`, con plaza, `ubicacion` y `estado`; consulta por punto con distancia en línea recta sobre
  `lavanderias.ubicacion`, que identifica cada lavandería por su `id_publico`, detrás de la sesión y del componente de
  autorización — test: `servidor/tests/Feature/Cercanas/ConsultaDeCercanasTest.php` — tamaño M
- [x] 1.2 cercanas-E22 (`servidor/`): el sembrado de prueba del hito no corre en producción — test:
  `servidor/tests/Feature/Cercanas/DatosDePruebaTest.php` — tamaño S
- [x] 1.3 cercanas-E16, cercanas-E17, cercanas-E18 (`servidor/`): calificaciones de prueba de lavandería sembradas en
  `calificaciones`; filtros por distancia máxima y calificación mínima, combinables, con el promedio de las filas que
  tienen `id_lavanderias` — test: `servidor/tests/Feature/Cercanas/FiltrosTest.php` — tamaño S
- [ ] 1.4 cercanas-E08, cercanas-E09, cercanas-E19, cercanas-E20 (`servidor/`): límite de cercanía configurable, resto
  de "activa", disponibilidad y orden por defecto — test: `servidor/tests/Feature/Cercanas/DefinicionDeCercanaTest.php`
  — tamaño S. **No entra al sprint** mientras DD-083 y DD-078 sigan abiertas. De cercanas-E08 ya está la forma
  provisional por zona, con el radio como configuración vacía (tarea 1.5); falta su valor
- [x] 1.5 cercanas-E08, cercanas-E23, cercanas-E24 (`servidor/`): la consulta resuelve el punto a la plaza activa cuya
  zona activa lo contiene y devuelve solo sus lavanderías, con los filtros de siempre; fuera de toda zona, lista vacía y
  `en_zona_de_servicio` en `false`; el radio de `config/cercanas.php`, vacío hasta DD-083 (C-293) — test:
  `servidor/tests/Feature/Cercanas/SoloEnLaZonaTest.php` — tamaño S
- [x] 1.7 cercanas-E19, cercanas-E18 (`servidor/`): el filtro `disponible` de la consulta, en la lectura provisional de
  DD-083 (la agenda le ofrece una hora de recolección en el plazo de su plaza; horizonte en horas opcional en
  `config/cercanas.php`), combinable con la distancia y la calificación; la DD sigue abierta — test:
  `servidor/tests/Feature/Cercanas/DisponibilidadTest.php` — tamaño S
- [x] 1.6 cercanas-E22, cercanas-E25 (`servidor/`): la plaza de prueba La Laguna con su zona y cuatro lavanderías de
  prueba en Torreón, Gómez Palacio y Matamoros, con horario, servicios y cuenta de prueba en local; nunca en producción
  (C-293) — test: `servidor/tests/Feature/Cercanas/LaLagunaDePruebaTest.php` — tamaño S

## 2. Mapa y ubicación en la app

- [x] 2.1 cercanas-E01, cercanas-E02 (`movil/`): `react-native-maps` sin proveedor; la llave de Google para Android
  desde la configuración del entorno — test: `movil/__tests__/cercanas/mapa-por-plataforma.test.tsx` — tamaño M
- [x] 2.2 cercanas-E03, cercanas-E04 (`movil/`): permiso de ubicación mientras se usa, con su texto, sin segundo plano;
  consulta con la ubicación actual — test: `movil/__tests__/cercanas/permiso-de-ubicacion.test.tsx` — tamaño S
- [ ] 2.3 cercanas-E05 (`movil/`): qué consulta la app sin permiso de ubicación — test:
  `movil/__tests__/cercanas/permiso-de-ubicacion.test.tsx` — tamaño S. **No entra al sprint** mientras DD-083 siga
  abierta

## 3. Pantalla principal

- [x] 3.1 cercanas-E12, cercanas-E14, cercanas-E15 (`movil/`): un pin por lavandería, su tarjeta (componente 1 del
  design system) y el paso al perfil; el estado vacío; el acceso rápido a pedido nuevo — test:
  `movil/__tests__/cercanas/pantalla-principal.test.tsx` — tamaño M
- [ ] 3.2 cercanas-E13 (`movil/`): el estado de disponibilidad en la tarjeta — test:
  `movil/__tests__/cercanas/pantalla-principal.test.tsx` — tamaño S. **No entra al sprint** mientras DD-083 y DD-078
  sigan abiertas
- [x] 3.3 cercanas-E14, cercanas-E23, cercanas-E26 (`movil/`): sin lavanderías, "No hay servicio cerca de ti
  todavía." fuera de la zona de servicio y "Aún no hay lavanderías en tu zona." en ella, en la pantalla principal y en
  la lista de "Pedido nuevo", que fuera de zona no ofrece filtros (C-293) — tests:
  `movil/__tests__/cercanas/pantalla-principal.test.tsx` y `movil/__tests__/cercanas/pantalla-de-filtros.test.tsx` —
  tamaño S

## 4. Pantalla de filtros

- [x] 4.1 cercanas-E21 (`movil/`): filtros de distancia y calificación con los cortes de la configuración; sin
  resultados, el aviso y quitar filtros — test: `movil/__tests__/cercanas/pantalla-de-filtros.test.tsx` — tamaño S.
  Los filtros viven en la lista "Elige tu lavandería"; los cortes, en `movil/src/configuracion/filtros.ts`, son los de
  ejemplo del mock A04 hasta que DD-083 fije los valores

- [x] 4.2 cercanas-E19 (`movil/`): el filtro "Disponibilidad" con la opción "Con horario para recoger" en "Elige tu
  lavandería", que pide `disponible=1`, se combina con los otros dos y se quita con "Quitar filtros"; el mapa de la
  pantalla principal no cambia — test: `movil/__tests__/cercanas/pantalla-de-filtros.test.tsx` — tamaño S

## 5. Pulido del 2026-12-15

- [x] 5.1 cercanas-E27 (`movil/`): el mapa de inicio encuadra a la persona y a sus N lavanderías más cercanas, N en la
  configuración, y cada pin dice el nombre de su lavandería (decisión 11) — test:
  `movil/__tests__/cercanas/encuadre-del-mapa.test.tsx` y `mapa-alterno.test.tsx` — tamaño S

## El aspecto del 2026-12-29 (C-362)

- [x] La foto principal en la consulta y en la tarjeta (C-362) — cercanas-E29:
  `servidor/tests/Feature/Cercanas/FotoPrincipalTest.php` y `movil/__tests__/cercanas/pantalla-principal.test.tsx`
- [x] El estado del pedido en grande y el mapa hasta arriba (C-362) — cercanas-E30:
  `movil/__tests__/cercanas/pantalla-principal.test.tsx` y `movil/__tests__/cercanas/encuadre-del-mapa.test.tsx`

## Horas

- Listas: 23 h (1.1, 1.2, 1.3, 2.1, 2.2, 3.1 y 4.1). Bloqueadas: 6 h (1.4, 2.3 y 3.2). Total: 29 h.
- Agregadas por C-293: 6 h (1.5, 1.6 y 3.3, tamaño S cada una), fuera del plan.
- El plan da 22 h a este cambio (F-T03 M, F-A03 L y F-A04 M). Diferencia: +7 h. Las listas quedan 1 h arriba del plan;
  el resto es lo que espera DD-083 y DD-078.
- **Con el modelo de datos (C-193) las horas no cambian.** Las tareas 1.1 y 1.3 ya no crean tablas, pero conservan su
  tamaño: les quedan la consulta espacial, el sembrado y los filtros. La migración de `lavanderias` y `calificaciones`
  se cuenta en `perfil-de-lavanderia`, tarea 1.1.
