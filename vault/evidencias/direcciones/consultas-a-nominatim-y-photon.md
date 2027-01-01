---
estado: vigente
grado: mixto
fuente: consultas reales a nominatim.openstreetmap.org y photon.komoot.io del 2026-12-14, hechas por Claude con curl desde la máquina de Arthur (B, respuestas guardadas en servidor/tests/Fixtures/openstreetmap/); políticas de uso de Nominatim y de Photon, consultadas el 2026-12-14 (E, SIN VERIFICAR); catálogo de Correos de México cargado en la base local lavandi_stripe, leído sin cambiarlo (E)
fecha: 2026-12-14
dueño: Arthur Naranjo
---
# Lo que devuelven Nominatim y Photon en el territorio (2026-12-14)

Evidencia para las señas del pin (C-291) y las sugerencias mientras se escribe la calle (C-292), en
`openspec/changes/direcciones/` (direcciones-E21 a E23 y E25 a E29) y en las adendas del 2026-12-14 de
[[ADR-0009-mapas]]. Las consultas se hicieron a mano, desde la máquina de Arthur, para diseñar cómo se leen las
respuestas. Las pruebas automáticas no salen a la red: imitan estas respuestas.

## La política de uso de Nominatim

Grado E, `https://operations.osmfoundation.org/policies/nominatim/`, consultada el 2026-12-14, `SIN VERIFICAR`. Quien
use este código o lo cambie debe leer la política completa en esa dirección: la política pide que, si un modelo de
lenguaje sugiere el servicio, apunte a ella de forma visible, y que el código que genere la cumpla toda.

| Lo que pide | Cómo se cumple (B) |
|---|---|
| "an absolute maximum of 1 request per second", por aplicación | Un turno de un segundo para todo el servidor, con un candado de la caché (`servidor/app/Direcciones/ClienteDeOpenStreetMap.php`) |
| Un User-Agent o un Referer que identifique a la aplicación; el de la librería no sirve | `Nombre/1.0 (+APP_URL)`, con el nombre de `APP_NAME` (`ClienteDeOpenStreetMap::agente()`) |
| Caché; quien repite la misma consulta puede quedar bloqueado | Por el punto redondeado a cuatro decimales, siete días, también sin resultado (`GeocodificadorInversoDeNominatim`) |
| La atribución a la vista; los datos son ODbL | "Datos de la dirección: © colaboradores de OpenStreetMap", con enlace a su página de derechos (`movil/src/direcciones/AvisoDeLaSugerencia.tsx`) |
| Prohibido el autocompletado ("you must not implement such a service on the client side using the API") | Nominatim solo da las señas del pin; las sugerencias mientras se escribe van por Photon |
| La aplicación debe poder dejar de usarlo en cualquier momento si se lo piden | `OPENSTREETMAP_ACTIVO=false` en el `.env`, sin otra versión de la app |
| Nada de consultas periódicas ni masivas; puede retirar el acceso sin aviso | Solo se consulta cuando una persona marca una dirección nueva. El riesgo de un corte queda en la adenda |

## La política de Photon

Grado E, `https://photon.komoot.io` y `https://github.com/komoot/photon`, consultadas el 2026-12-14, `SIN VERIFICAR`:

- "You can use the API for your project, but please be fair - extensive usage will be throttled." No da un número.
- "It is okay to also use this server in projects where you have very occasional searches to make. [...] For anything
  else, please set up your own instance of photon."
- No pide un User-Agent ni da la licencia de los datos; los datos son de OpenStreetMap, ODbL.

Por eso Photon público sirve para las pruebas sin llave, no para producción con volumen. Se le aplica el mismo turno de
un segundo y el mismo User-Agent que a Nominatim (B, `servidor/app/Direcciones/AutocompletadoDePhoton.php`).

## Nominatim: dirección de un punto (`/reverse`)

Con `format=jsonv2`, `zoom=18`, `addressdetails=1`, `accept-language=es` y un User-Agent de desarrollo. Las cuatro
respondieron 200. Las de Torreón, Durango y Matamoros están en `servidor/tests/Fixtures/openstreetmap/`.

| Punto | Lo que vino en `address` (B) |
|---|---|
| Torreón, 25.5428, -103.4068 | `road` "Avenida Allende", `city` y `county` "Torreón", `state` "Coahuila", `ISO3166-2-lvl4` "MX-COA", `postcode` "27289". Sin número ni colonia. El lugar más cercano era una fábrica |
| Torreón, 25.5603, -103.4235 | `road` "Calle Río Fuerte", `city` y `county` "Torreón", `state` "Coahuila", `postcode` "27010". Sin número ni colonia |
| Durango, 24.0245, -104.6705 | `road` "Avenida 20 de Noviembre", `neighbourhood` y `suburb` "Zona Centro", `city` "Victoria de Durango", `county` "Municipio de Durango", `state` "Durango", `postcode` "34138" |
| Matamoros, Coahuila, 25.5285, -103.2297 | `road` "Avenida Miguel Hidalgo", `hamlet` "Ejidal", `town` y `county` "Matamoros", `state` "Coahuila", `postcode` "27448" |

Lo que sale de aquí para la lectura (B, en `GeocodificadorInversoDeNominatim`):

- **El municipio viene en `county`**, a veces con "Municipio de" delante. `city` puede ser otra cosa: en Durango es
  "Victoria de Durango".
- **El estado viene corto:** "Coahuila", no "Coahuila de Zaragoza" como en el catálogo. Se empata por el principio del
  nombre.
- **La colonia casi nunca viene** en Torreón. En Durango vino en `neighbourhood` y `suburb`; en Matamoros, como
  `hamlet`.
- **El número no vino** en ningún punto.
- **El código postal vino** en los cuatro.

Además, una búsqueda del Estado de Durango (`/search`, `featureType=state`) dio su caja: latitud de 22.345 a 26.845 y
longitud de -107.210 a -102.473; y la de Matamoros, Coahuila, de 25.371 a 25.776 y de -103.366 a -103.030, dentro de
la de Durango (B). La de Torreón no salió: la búsqueda con el acento no la encontró.

## Photon: sugerencias al escribir (`/api`)

Con `limit=5`, `bbox=-105.0,24.5,-103.0,26.0` o la caja del territorio, y el punto de Torreón o de Durango para sesgar.
Las de Torreón y Durango están en `servidor/tests/Fixtures/openstreetmap/`:

- **`lang=es` no existe:** respondió 400, "Language is not supported. Supported are: default, de, en, fr" (B). Se usa
  `default`, que da los nombres locales.
- **"Avenida Allende"**, cerca de Torreón: cinco tramos de "Avenida Allende" de Torreón (`type` "street"), cada uno con
  `city` y `county` "Torreón", `state` "Coahuila" y su `postcode` (27289, 27085, 27083 y 27297). Sin colonia (B).
- **"Calz Colon 2"**, a medio escribir: "Calzada Cristóbal Colón" y "Prolongación Calzada Colón" de Torreón, una con
  `locality` "Centro Torreón". El "2" no dio un número: ninguna vino como `house` (B).
- **"20 de Noviembre"**, cerca de Durango: dos colonias (`type` "locality", `osm_value` "neighbourhood") y la "Avenida
  20 de Noviembre" con `district` y `locality` "Zona Centro", `city` "Durango", `county` "Municipio de Durango" y
  `postcode` 34000 (B). Por eso las sugerencias piden solo calles y casas (`layer=street` y `layer=house`).

## El empate con el catálogo real

Grado E: el catálogo de Correos de México con la actualización del 13 de diciembre de 2026, cargado en la base local
`lavandi_stripe`, leído sin cambiarlo el 2026-12-14.

- **Los nombres de las colonias no coinciden casi nunca.** El centro de Durango es "Zona Centro" en OpenStreetMap y
  "Victoria de Durango Centro" en el catálogo; el de Torreón, "Centro Torreón" en Photon y "Torreón Centro" en el
  catálogo. Sin coincidencia, la colonia se queda como la dio el servicio y la persona la corrige (direcciones-E26).
- **Coincidió "Ejidal" en Matamoros**, pero con otro código postal: el catálogo lo tiene en 27446 y Nominatim dio
  27448. Como pide C-291, el código postal del servicio se queda y el del catálogo solo completa el que falta.
- **Con el código postal, la app ofrece las colonias del catálogo:** 27289 en Torreón trae "Hogares Ferrocarrileros";
  27010, cuatro colonias; 34138 en Durango, tres. Cuando el servicio no da la colonia, la persona la elige de esa lista.

## La prueba de humo del servidor, con el catálogo real

El 2026-12-14, con el código de la rama `feat/direcciones-pin-llena-la-direccion`, contra los servicios reales y la base
local `lavandi_stripe` (solo lectura; la caché en memoria, para no escribir en ella), una vez cada cosa (B):

- **El pin en Torreón** (25.5428, -103.4068): calle "Calle Ocampo", código postal 27289 y el municipio 05035, Torreón,
  Coahuila de Zaragoza, del catálogo; sin número ni colonia. Nominatim dio otra calle que en la consulta a mano del
  mismo día ("Avenida Allende"): el lugar más cercano al punto cambia con el redondeo.
- **"Avenida Allende" cerca de Torreón:** cinco sugerencias de Photon, todas de Torreón, con su código postal (27289,
  27085, 27083, 27297 y 27086).
- **La primera, elegida:** "Avenida Allende", 27289, Torreón, con su punto (25.5409487, -103.4053929), sin otra
  consulta.

## Las sugerencias sin un punto cercano (2026-12-28)

Al registrar una lavandería la app no conoce un punto cercano para ordenar (C-358 y C-359). Consultas a Photon con la caja
del territorio y `layer=street` y `layer=house`, desde el servidor de prueba (B):

- **Con `limit=10`,** un nombre común traía primero pueblos lejanos, porque cerca de la mitad de los diez caía fuera del
  territorio: "Hidalgo" daba solo Pueblo Nuevo, y "Allende" empezaba con Poanas.
- **Con `limit=50`** en la misma consulta salen Torreón, Gómez Palacio, Lerdo y Durango. Tardó de 1.2 a 1.8 segundos.
- **Con el orden de direcciones-E32,** ya en el servidor de prueba, 12 búsquedas: "Hidalgo" da Durango, Gómez Palacio,
  Torreón y Lerdo; "Allende" y "Madero", una de cada ciudad; "Francisco I. Madero Lerdo", solo Lerdo; y "Boulevard
  Independencia", que es de Torreón, solo Torreón.
- **El número no vino** en la primera sugerencia de ninguna de estas 12 búsquedas, ni en las cinco que se hicieron antes,
  ese mismo día: la persona lo escribe.

**Los códigos postales y su municipio.** En el catálogo cargado ese día en la base del servidor de prueba
(`nsv_lavanderia_internet`, 7,919 colonias, con `direcciones:cargar-catalogo`), los 1,199 códigos postales tienen un solo
municipio cada uno (B). El dato de origen es de Correos de México, grado E. La consulta:

```sql
select count(*), max(n) from (
  select codigo_postal, count(distinct id_municipios) n from colonias group by 1
) t; -- 1199, 1
```

## Lo que falta

- **Google** no se consultó: no hay llave (DD-072). Lo que se lee de sus respuestas es de su documentación, grado E.
- **Un teléfono real** con el APK: estas consultas salieron de la máquina de Arthur, no del servidor de prueba.
