## 1. Servidor: tabla, alta, favoritas, zona y aislamiento

Cada tarea va en rojo, verde y refactor: primero el test que falla, con el identificador del escenario en su nombre;
luego el código mínimo; luego la limpieza.

- [x] 1.1 Migración de `direcciones` con sus llaves, el único `(id_direcciones, id_plazas)`, el índice GiST de `ubicacion` y el borrado suave, y el modelo `Direccion` con `$table`, `$primaryKey`, `HasUlids` y `SoftDeletes`; pasa la prueba de esquema de `modelo-de-datos` (modelo-E01 a modelo-E17) — test: `servidor/tests/Feature/Direcciones/MigracionTest.php` — tamaño S
- [x] 1.2 direcciones-E01, direcciones-E02, direcciones-E03: guardar una dirección escrita con colonia obligatoria y una sola geocodificación, con el servicio simulado, y su plaza tomada de la zona que contiene el punto — test: `servidor/tests/Feature/Direcciones/DireccionEscritaTest.php` — tamaño M
- [x] 1.3 direcciones-E04, direcciones-E06, direcciones-E07, direcciones-E08: guardar el punto del mapa sin geocodificar, y favoritas con nombre (`alias`, `es_favorita`) que se reusan sin consulta — test: `servidor/tests/Feature/Direcciones/MapaYFavoritasTest.php` — tamaño S
- [x] 1.4 direcciones-E09, direcciones-E10, direcciones-E11, direcciones-E12: recogida y entrega dentro de una zona de servicio de la plaza de la lavandería, con polígonos de prueba en `zonas` — test: `servidor/tests/Feature/Direcciones/ZonaDeServicioTest.php` — tamaño M
- [x] 1.5 direcciones-E14: una cuenta no ve ni usa las direcciones de otra, pedidas por su `id_publico` — test: `servidor/tests/Feature/Direcciones/AislamientoTest.php` — tamaño S

## 2. App: formulario, mapa y elección

- [x] 2.1 direcciones-E01, direcciones-E02, direcciones-E03: formulario de dirección escrita, con la colonia obligatoria y la salida al mapa si no se encuentra — test: `movil/__tests__/direcciones/formulario.test.tsx` — tamaño S
- [x] 2.2 direcciones-E04, direcciones-E05: marcar la dirección en el mapa con `react-native-maps` sin proveedor — test: `movil/__tests__/direcciones/mapa.test.tsx` — tamaño M
- [x] 2.3 direcciones-E06, direcciones-E08, direcciones-E09, direcciones-E10, direcciones-E11: lista de favoritas, recogida y entrega, y el aviso de fuera de zona — test: `movil/__tests__/direcciones/recogida-y-entrega.test.tsx` — tamaño S

## 3. Bloqueadas: no entran al sprint mientras su fila siga abierta

C-292 desbloqueó las tareas 3.2 a 3.4 con Photon, sin llave; encender Google Places en producción sigue esperando DD-137 y DD-072.

- [ ] 3.1 direcciones-E13: radio de servicio de la lavandería dentro de su plaza (DD-083) — test: `servidor/tests/Feature/Direcciones/RadioDeServicioTest.php` — tamaño S
- [x] 3.2 direcciones-E21, direcciones-E23: desbloqueada por C-292 (decisión 14 de `design.md`). `GET /api/direcciones/sugerencias` detrás de la interfaz `Autocompletado`, simulada en el test: Google Places Autocomplete (New) con `GOOGLE_PLACES_ACTIVO` y `GOOGLE_PLACES_LLAVE` (ADR-0012), y Photon sin ellos; solo México y la caja del territorio, sin las que caen fuera del catálogo; sin servicio, `"activo": false` sin consultar; `throttle:sugerencias-de-direccion` de 30 por minuto por cuenta. Encender Places en producción espera DD-137 y DD-072 — test: `servidor/tests/Feature/Direcciones/SugerenciasDeCalleTest.php` y `servidor/tests/Feature/Direcciones/AutocompletadoTest.php` — tamaño M — vive en `servidor/`
- [x] 3.3 direcciones-E22, direcciones-E23: desbloqueada por C-292. `GET /api/direcciones/sugerencias/elegida` con el detalle del lugar de Google, una sola vez por lugar y sesión con el mismo token y la máscara `addressComponents,location`, o lo que trajo la lista de Photon; `lugar` en `POST /api/direcciones`, que guarda con ese punto sin geocodificar si la cuenta lo eligió en esa sesión y es del mismo municipio, y si no geocodifica — test: `servidor/tests/Feature/Direcciones/SugerenciasDeCalleTest.php` y `servidor/tests/Feature/Direcciones/AutocompletadoTest.php` — tamaño S — vive en `servidor/`
- [x] 3.4 direcciones-E21, direcciones-E22, direcciones-E23: desbloqueada por C-292. Las sugerencias en una lista bajo la calle, con un token UUID v4 por sesión y otro después de elegir, tres letras y 450 ms de espera, la atribución de su fuente, elegir llena todos los campos con la regla del pin, y sin mandar `lugar` si la persona cambió la calle; con `"activo": false` deja de pedir y la calle queda como texto libre — test: `movil/__tests__/direcciones/sugerencias-de-calle.test.tsx` y `movil/__tests__/direcciones/captura.test.ts` — tamaño M — vive en `movil/`
- [ ] 3.5 direcciones-E07, direcciones-E24: guardar el place ID y la fecha del punto (columna nueva hacia adelante, con su fila en `vault/arquitectura/modelo-de-datos.md` antes de la migración, ADR-0016) y pedir el punto por el place ID al usar una dirección de más de 30 días (bloqueada: DD-139) — test: `servidor/tests/Feature/Direcciones/VigenciaDelPuntoTest.php` — tamaño M — vive en `servidor/`

## 4. Servidor: la dirección asistida (C-238)

Empiezan cuando Arthur asiente la adenda del ADR-0009 que propone `design.md` y responda dos de sus Open Questions: si
`municipio` sale de `direcciones` (tarea 4.1) y si el código postal es obligatorio (tarea 4.4). Mismo orden: rojo,
verde, refactor.

- [x] 4.1 Migración del catálogo: `entidades_federativas`, `municipios` y `colonias` con sus llaves, sus únicos de `codigo` y el índice de `colonias.codigo_postal`, en la lista `sin_plaza` de `servidor/config/modelo.php`; en `direcciones`, `id_municipios` opcional con su llave, su índice y `ON DELETE RESTRICT`, y sin `municipio`; los modelos `EntidadFederativa`, `Municipio` y `Colonia` con `$table` y `$primaryKey`; pasa la prueba de esquema de `modelo-de-datos` (modelo-E01 a modelo-E17) — test: `servidor/tests/Feature/Direcciones/MigracionDelCatalogoTest.php` — tamaño S — vive en `servidor/`
- [x] 4.2 direcciones-E16: el comando `direcciones:cargar-catalogo` con el territorio de `servidor/config/territorio.php`: busca las columnas por nombre, convierte de ISO-8859-1, compara el nombre de cada municipio con la configuración y carga todo en una transacción, que se puede repetir; archivos de prueba inventados en `servidor/tests/Fixtures/sepomex/`. Cargar el archivo real en producción espera la licencia (fila propuesta en `design.md`) — test: `servidor/tests/Feature/Direcciones/CargaDelCatalogoTest.php` — tamaño M — vive en `servidor/`
- [x] 4.3 direcciones-E17, direcciones-E19, direcciones-E20: `GET /api/catalogos/municipios` y `GET /api/codigos-postales/{codigo_postal}/colonias`, con el contrato exacto de `design.md` y dentro del grupo de `auth:sanctum` y `autorizar:usuario` — test: `servidor/tests/Feature/Direcciones/CatalogoTest.php` — tamaño S — vive en `servidor/`
- [x] 4.4 direcciones-E17, direcciones-E18, direcciones-E20: en `POST /api/direcciones`, `municipio` por el `codigo` del catálogo, guardado como `id_municipios`, también en la del mapa si viene; `codigo_postal` de cinco números; la colonia sin compararla con el catálogo; todo antes de geocodificar; la respuesta con `municipio` y `estado` del catálogo — test: `servidor/tests/Feature/Direcciones/MunicipioYCodigoPostalTest.php` — tamaño M — vive en `servidor/`
- [x] 4.5 direcciones-E01, direcciones-E02, direcciones-E15: el texto que se geocodifica con el municipio y el estado del catálogo; el geocodificador de prueba decide por el municipio del catálogo, no por la palabra "durango"; `CreacionDePedido` copia el nombre del municipio en `pedido_direcciones`; se ajustan las ayudas de prueba que escriben `municipio` (`DireccionesDePrueba`, `PedidosDePrueba`) y las pruebas de migración y de copia que lo nombran — test: `servidor/tests/Feature/Direcciones/DireccionEscritaTest.php`, `servidor/tests/Feature/Direcciones/GeocodificadorDePruebaTest.php` y `servidor/tests/Feature/Confirmacion/CrearPedidoTest.php` — tamaño S — vive en `servidor/`

## 5. App: la dirección asistida (C-238)

Empiezan con la 4.3 y la 4.4 en verde, y con la pieza de lista que decida Arthur (Open Questions de `design.md`).

- [x] 5.1 direcciones-E01, direcciones-E17, direcciones-E18: el municipio se elige de la lista de `GET /api/catalogos/municipios`, pedida una vez por sesión de la app; manda el `codigo`; el error del campo va junto a él; sin lista, lo dice y la forma del mapa sigue sirviendo; `consultarMunicipios` en `movil/src/direcciones/api.ts` — test: `movil/__tests__/direcciones/municipio.test.tsx` y `movil/__tests__/direcciones/formulario.test.tsx` — tamaño M — vive en `movil/`
- [x] 5.2 direcciones-E02, direcciones-E19, direcciones-E20: el campo de código postal de cinco números; con los cinco, las colonias de `GET /api/codigos-postales/{codigo_postal}/colonias` en una lista, que al elegir escribe la colonia y, sin municipio elegido, elige el suyo; sin colonias, lo dice y deja escribirla; la colonia sigue obligatoria aunque haya código postal; `consultarColonias` en `movil/src/direcciones/api.ts` — test: `movil/__tests__/direcciones/codigo-postal-y-colonia.test.tsx` — tamaño M — vive en `movil/`
- [x] 5.3 direcciones-E19: el código postal pone su municipio sin esperar la colonia (C-358) — test: `movil/__tests__/direcciones/codigo-postal-y-colonia.test.tsx` — tamaño S
- [x] 5.4 direcciones-E32: sin un punto cercano, las sugerencias empiezan por La Laguna y Durango (C-359), y direcciones-E15: la geocodificación de prueba ubica Torreón, Gómez Palacio, Lerdo y Matamoros — test: `servidor/tests/Feature/Direcciones/SugerenciasDeCalleTest.php`, `servidor/tests/Feature/Direcciones/AutocompletadoTest.php` y `servidor/tests/Feature/Direcciones/GeocodificadorDePruebaTest.php` — tamaño S — vive en `servidor/`
- [x] 5.5 direcciones-E19, direcciones-E22 y direcciones-E23: al cambiar el código postal o tocar otra sugerencia se quita lo que era de la dirección anterior y no escribió la persona — test: `movil/__tests__/direcciones/captura.test.ts`, `movil/__tests__/direcciones/codigo-postal-y-colonia.test.tsx` y `movil/__tests__/alta-lavanderias/direccion-asistida.test.tsx` — tamaño S — vive en `movil/`
- [ ] 5.6 direcciones-E19, direcciones-E23 y direcciones-E28: dos casos raros que encontró la revisión del 2026-12-28 en `movil/src/direcciones/captura.ts`. Uno: si el pin anterior no trajo código postal y la persona escribe uno fuera del catálogo antes de que lleguen las señas del pin nuevo, queda el municipio del pin anterior. Dos: al pasar al mapa, o tras una sugerencia cuyas señas no llegaron, lo que la persona había escrito deja de contar como suyo, y al corregir el código postal se borra su colonia. Todo queda a la vista en el formulario — test: `movil/__tests__/direcciones/captura.test.ts` — tamaño S — vive en `movil/`

## 6. Las señas del pin (C-291)

Desde la adenda del 2026-12-14 de ADR-0009 sobre la dirección del pin (decisión 13 de `design.md`).

- [x] 6.1 direcciones-E25, direcciones-E26, direcciones-E27, direcciones-E29: `GET /api/direcciones/sugerencia-del-punto` con `GeocodificadorInverso` (Google con la llave de Geocoding, Nominatim sin ella), el empate con el catálogo del territorio, la sugerencia vacía si el servicio falla, `throttle:sugerencia-del-punto` de 20 por minuto por cuenta, y la política de Nominatim: un turno por segundo, User-Agent de la configuración, caché por punto redondeado y `OPENSTREETMAP_ACTIVO` — test: `servidor/tests/Feature/Direcciones/SugerenciaDelPuntoTest.php` y `servidor/tests/Feature/Direcciones/GeocodificadorInversoTest.php` — tamaño M — vive en `servidor/`
- [x] 6.2 direcciones-E04, direcciones-E25, direcciones-E27, direcciones-E28: la app pide las señas cuando el pin lleva un segundo quieto, no repite un punto, llena la dirección con la regla de que el pin manda y lo corregido después se respeta, lo dice con la atribución de su fuente, y sin sugerencia no dice nada — test: `movil/__tests__/direcciones/sugerencia-del-pin.test.tsx`, `movil/__tests__/direcciones/captura.test.ts` y `movil/__tests__/direcciones/mapa.test.tsx` — tamaño M — vive en `movil/`

## 7. Los errores a la vista (C-295)

- [x] 7.1 direcciones-E02, direcciones-E03: si el servidor rechaza campos, la pantalla de la dirección nueva lleva la vista al primero con error, en el orden del formulario, y lo enfoca si es de texto (el municipio, que es una lista, solo se trae a la vista); junto al botón fijo dice qué campos revisar, o el mensaje de la falla, con "Marcarla en el mapa" — test: `movil/__tests__/direcciones/formulario.test.tsx` — tamaño S — vive en `movil/`

## 8. Las direcciones usadas antes (C-297)

Decisión 15 de `design.md`. Mismo orden: rojo, verde, refactor.

- [x] 8.1 direcciones-E30, direcciones-E31: `GET /api/direcciones/usadas-antes` con `App\Direcciones\UsadasAntes`: las de la cuenta que no son favoritas, sin las borradas, una vez cada dirección, de la más reciente (último pedido o alta) a la más vieja, hasta `DIRECCIONES_USADAS_ANTES_LIMITE` de `config/direcciones.php`; con `?lavanderia=`, `motivo_de_rechazo` de `ZonaDeServicio`, y 404 si la lavandería no es visible — test: `servidor/tests/Feature/Direcciones/UsadasAntesTest.php` — tamaño S — vive en `servidor/`
- [x] 8.2 direcciones-E08, direcciones-E30, direcciones-E31: la sección "Usadas antes" en el paso de la dirección, en la recogida y en la entrega, pedida al montar la pantalla con la lavandería (`useUsadasAntes`, `consultarUsadasAntes`); la agregada sin favorita va arriba; la que no sirve, apagada y con su motivo; y en el perfil, debajo de las favoritas — test: `movil/__tests__/direcciones/recogida-y-entrega.test.tsx` y `movil/__tests__/perfil-usuario/perfil.test.tsx` — tamaño S — vive en `movil/`

## Horas

- **Banda media de S-006:** S = 2 h, M = 5 h.
- **Listas:** 51 h (7 M y 8 S). Antes eran 25 h; la dirección asistida (tareas 4.1 a 5.2: 4 M y 3 S) suma 26 h.
- **Bloqueadas:** 19 h (3 M y 2 S). Antes eran 2 h; el autocompletado (tareas 3.2 a 3.4) suma 12 h y la vigencia del
  punto de Google (tarea 3.5, DD-139) suma 5 h.
- **Usadas antes (C-297):** 4 h (tareas 8.1 y 8.2: 2 S), fuera del plan.
- **El plan:** le da 12 h a F-A08. Las listas quedan 39 h por encima (antes, 13). El plan de sprints no tenía la
  dirección asistida, que llegó con C-238.
