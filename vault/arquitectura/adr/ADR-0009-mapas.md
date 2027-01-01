---
estado: vigente
grado: D
fuente: acta-2026-11-13-cierre-de-la-fase-6.md C-152; restricciones-no-negociables.md RN-29 (A); brecha-ejecutivo-tecnico.md BR-42 (B); presupuesto-de-mapas.md (D); verificaciones-fase-6.md, filas 6, 6b, 8a, 8b y sección del 2026-11-12 (E); ADR-0002, ADR-0003 y ADR-0004 (D); adenda del 2026-11-24: acta-2026-11-20-modelo-y-pasarela.md, decisión 40, del concilio del 2026-11-24, por delegación de C-236 y C-245 (C); DD-139 (B); developers.google.com/maps/documentation/geocoding/policies, consultada el 2026-11-23 (E, SIN VERIFICAR contra los términos firmados); developers.google.com/maps/documentation/places/web-service/place-id, consultada el 2026-11-24 (E, SIN VERIFICAR); NSV-2026-001-v8.pdf:29:ANEXO B, Sección B.5 (A); nota del 2026-11-24 a la decisión 3, que remite a ADR-0022: acta-2026-11-20-modelo-y-pasarela.md, C-247 y decisión 69 (C); adenda del 2026-12-14: acta-2026-12-13-cuentas-de-google-y-stripe.md:57, C-290, en la rama reporte-cliente/lavandi (C); operations.osmfoundation.org/policies/tiles/, consultada el 2026-12-14 (E, SIN VERIFICAR); prueba de la página del mapa alterno en Chrome, 2026-12-14 (E); adenda del 2026-12-14 sobre la dirección del pin: acta-2026-12-13-cuentas-de-google-y-stripe.md, C-291, en la rama reporte-cliente/lavandi (C); operations.osmfoundation.org/policies/nominatim/ y developers.google.com/maps/billing-and-pricing/pricing, consultadas el 2026-12-14 (E, SIN VERIFICAR); vault/evidencias/direcciones/consultas-a-nominatim-y-photon.md (B); adenda del 2026-12-14 sobre las sugerencias al escribir: C-292, en la misma acta (C); la regla del pin y de las sugerencias: C-295, en la misma acta (C); photon.komoot.io, github.com/komoot/photon y developers.google.com/maps/documentation/places/web-service (place-autocomplete, session-pricing y data-fields), consultadas el 2026-12-14 (E, SIN VERIFICAR); adenda del 2026-12-28: acta-2026-12-28-unir-mi-lavanderia.md, C-358 y C-359 (C)
fecha: 2026-11-13
dueño: Arthur Naranjo
adr: ADR-0009
supersede:
---
# ADR-0009 — Mapas: `react-native-maps` en la app y versiones mínimas iOS 18 y Android 11

## Contexto

- **Qué pide el contrato (A):**
  - mapas de Google en Android y de Apple en iPhone (RN-29);
  - compatibilidad "con la gran mayoría de los teléfonos" (BR-42).
- **Qué ya está decidido (D):**
  - `presupuesto-de-mapas.md` ya acota el consumo: distancia en línea recta, una geocodificación por dirección en su
    vida, la colonia como campo del formulario, el seguimiento sin mapa y la landing con polígonos propios. Son dos
    eventos de pago por pedido de un usuario nuevo y uno por uno recurrente.
  - El radio de servicio y las zonas se resuelven con PostGIS (`ADR-0004`).
- **Costos (E):** los mapas nativos de Google en Android y de Apple en iPhone no tienen costo por uso. Los mapas web
  de Google tienen 10,000 cargas gratis al mes (verificaciones, filas 6 y 6b).
- **Versiones en México, agosto de 2026 (E, medida de tráfico web):**
  - iOS 26 tiene al menos el 57 % e iOS 18 al menos el 31 %, así que exigir iOS 18 cubre cerca del 90 %.
  - Android 11 o superior tiene al menos el 92 % (verificaciones, filas 8a y 8b).

## Criterios y pesos

Los de la matriz `vigente` (C-142). RN-29 funciona como puerta.

## Alternativas evaluadas (mapa de la app)

| Alternativa | RN-29 | Familiaridad (30) | Velocidad (25) | Proveedor (15) | Tiempo real (10) | Costo (10) | Multi-plaza (10) | **Total** |
|---|---|---|---|---|---|---|---|---|
| **`react-native-maps` 1.29.11** (MIT, 16 mil estrellas). Sin `provider` usa MapKit en iOS y Google en Android | pasa | 3 | 5 | 4 | 5 | 5 | 5 | **86** |
| `expo-maps` 58.0.11, estable desde el SDK 58 y exige iOS 17 | pasa | 3 | 4 | 4 | 5 | 5 | 5 | **81** |

`react-native-maps` gana por madurez. Además, Expo la recomienda para el SDK 58 (E).

## Decisión

1. **App:** `react-native-maps` sin `provider`, que da Apple Maps en iPhone y Google Maps en Android. Lleva la llave
   de Google Maps SDK para Android, restringida a la app.
2. **Versiones mínimas (BR-42): iOS 18 y Android 11.** Cubren cerca del 90 % y al menos el 92 % de los teléfonos
   que navegan en México (E). Si el SDK de Expo o el de Conekta exigen más, manda el mayor.
3. **Panel de administración:** Google Maps JavaScript, con plugin de Filament o un componente propio, para:
   - el monitoreo de pedidos activos (O-16);
   - el mapa de calor por colonia, dibujado con zonas o marcadores agregados en el servidor.

   No depende de la capa de mapa de calor del proveedor. Cabe en las 10,000 cargas gratis al mes.

   **Nota del 2026-11-24:** desde C-247 (decisión 69 de `acta-2026-11-20-modelo-y-pasarela.md`), el monitoreo y el
   mapa de calor de la administración viven en la app, con `react-native-maps` sin `provider`, como la decisión 1: Apple
   en iPhone y Google en Android. El mapa de calor sigue dibujando agregados del servidor, sin la capa de calor del
   proveedor. Los mapas del panel, con Google Maps JavaScript, se quedan en el panel de respaldo, que nada muestra
   ([[ADR-0022-administracion-en-la-app]], decisiones 13 y 18).
4. **Geocodificación:** Google Geocoding, una vez por dirección al guardarla, como dice `presupuesto-de-mapas.md`.
5. **Landing:** el mapa de cobertura se dibuja con polígonos propios, no con teselas de pago (`presupuesto-de-mapas.md`).

La aprobó Arthur Naranjo el 2026-11-13 (`acta-2026-11-13-cierre-de-la-fase-6.md`, C-152), con la opción que recomendó Claude.

## Consecuencias

- **Positivas:**
  - Cumple RN-29 con la librería más usada.
  - El costo de mapas por pedido queda acotado.
  - BR-42 queda con número y con fuente.
- **Negativas:**
  - Exigir iOS 18 deja fuera cerca del 10 % de los iPhone. Si el cliente lo objeta, se baja a iOS 17, con el
    costo de probar en uno más.
  - El plugin de mapas de Filament está en beta. Si falla, el mapa del panel se hace como componente propio.
- **Condiciona:** la spec del Módulo A (buscar lavandería), la del Módulo D (monitoreo y mapa de calor) y el
  ADR-0012 (llaves de Google por entorno).

## Criterio de reversión

- Si en la prueba temprana el mapa de Apple no se ve en iPhone con `react-native-maps` sin `provider`, se pasa a
  `expo-maps`.
- Si el consumo real de mapas web o de geocodificación pasa del nivel gratuito en el primer mes de operación, se
  revisan las cinco decisiones de `presupuesto-de-mapas.md`.

## Costo estimado de revertir

Bajo. El mapa vive en uno o dos componentes de la app, y las dos librerías tienen API parecida.

## Trazabilidad

- **Obligaciones:** O-12, O-13 y O-16.
- **Restricciones:** RN-29 y BR-42.
- **Notas:** `presupuesto-de-mapas.md`.
- **ADRs relacionados:** ADR-0002, ADR-0003, ADR-0004 y ADR-0012.

## Adenda del 2026-11-21: la dirección asistida y desde dónde se geocodifica

**Contexto.**

- Arthur pidió la dirección asistida y aprobó sus tres piezas (C-238). F-A08 pide "Ingreso manual o desde mapa" sin
  decir cómo (`NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3`, Módulo A #8).
- RN-29 restringe el mapa, no la geocodificación ni el autocompletado. RN-23 pide el consumo de mapas acotado por diseño
  (`NSV-2026-001-v8.pdf:29-30:ANEXO B, Sección B.5`).
- `presupuesto-de-mapas.md` dejó pendiente "si el autocompletado de direcciones usa un servicio de pago o una lista
  propia", para este ADR.
- DD-135, punto 6, decidió que la geocodificación sale del servidor, "con un ADR corto" (C-236).

**Decisión.**

- **4, precisión.** La geocodificación de la decisión 4 la hace el servidor (`api`), nunca la app. La llave no viaja en
  la app y las consultas de pago se cuentan en un solo lugar. El texto que se geocodifica lleva el municipio y el estado
  del catálogo.
- **6. El municipio y la colonia se asisten con listas propias, sin costo por consulta.** Los municipios del territorio
  y las colonias por código postal, del Catálogo Nacional de Códigos Postales de Correos de México, cargados en la base
  con un comando. El municipio se elige de la lista y la API rechaza uno que no esté en ella. La colonia y el código
  postal siguen siendo texto: el catálogo los sugiere y no los exige.
- **7. La calle se autocompleta con Google Places (la API nueva), desde el servidor, apagado por omisión.** Se enciende
  en cada entorno con `GOOGLE_PLACES_ACTIVO` y `GOOGLE_PLACES_LLAVE` (ADR-0012). Una vez construidas las tareas 3.2 a
  3.4, encenderlo o apagarlo no pide otra versión de la app ni cambia el resto de la API.
  - **Una sesión por dirección.** La app crea un token, un UUID v4, al empezar a escribir la calle de una dirección
    nueva. Lo manda en cada petición de sugerencias y al guardar.
  - **La sesión termina en una sola consulta de detalle,** al guardar, con el mismo token y la máscara de campos
    `location`. Esa consulta sustituye a la geocodificación de esa dirección, así que una dirección sigue costando una
    sola consulta de pago al guardarse.
  - **Menos peticiones:** tres caracteres antes de pedir, 300 ms de espera entre teclas, hasta cinco sugerencias, 30
    peticiones por minuto por cuenta, y la app deja de pedir cuando el servidor responde que está apagado.
  - **Solo México,** con el municipio y el estado elegidos.
  - **Con la atribución de Google** que pidan sus condiciones (grado E).

**Alternativas para la calle.**

| Alternativa | Qué pasa con ella |
|---|---|
| Places desde la app, con la llave en la app | Se descarta. La llave de un servicio web viaja en cada teléfono y se restringe peor que en el servidor (grado E). El conteo de consultas queda repartido. Contradice la precisión de la decisión 4 |
| Un catálogo propio de calles | Se descarta. SEPOMEX no trae calles. El de vialidades del INEGI (grado E, sin verificar) pesa más y hay que mantenerlo y cruzarlo con los números |
| Sin autocompletado | No se descarta: es lo que queda mientras esté apagado, y la dirección escrita se sigue pudiendo guardar |

**Costo** (grado E, `SIN VERIFICAR`; precios en dólares):

- **De `verificaciones-fase-6.md`, fila 6, consultado el 2026-09-28** en
  `https://developers.google.com/maps/billing-and-pricing/pricing`:
  - geocodificación: 10,000 gratis al mes y después 5 USD por mil;
  - autocompletado: 10,000 gratis y después 2.83 USD por mil.
- **De memoria de Claude, sin consulta en esta sesión,** en esa página y en
  `https://developers.google.com/maps/documentation/places/web-service/session-pricing`:
  - el detalle de un lugar con solo campos básicos, como `location`, se cobra en el nivel más bajo, con un precio
    cercano al de la geocodificación;
  - las sugerencias de una sesión que termina en una consulta de detalle no se cobran aparte;
  - las de una sesión que no termina se cobran por petición.

**Consumo por dirección nueva escrita:**

| Evento de pago | Apagado | Encendido, eligió una sugerencia | Encendido, escribió sin elegir |
|---|---|---|---|
| Geocodificación | 1 | 0 | 1 |
| Detalle de Places | 0 | 1 | 0 |
| Peticiones de sugerencias que se cobran | 0 | 0 (E) | Las que pidió (E) |

Esta nota no estima el gasto en pesos. Para eso falta el número de direcciones nuevas al mes, que es dato del negocio
(regla 3 de evidencia).

**Quién decide qué.** La asentó Claude por delegación de Arthur Naranjo (C-236), sobre su pedido (C-238). Encender el autocompletado en producción es gasto de un
servicio contratado a nombre de EL CLIENTE (RN-20): lo acepta Nadir con EL CLIENTE, en la fila que propone este diseño.

**Criterio de reversión.** Si en el primer mes con el autocompletado encendido las sugerencias pasan del nivel
gratuito, se apaga por configuración, sin tocar nada más. Si la licencia de SEPOMEX no permite usar el catálogo, la
colonia vuelve a ser solo texto y el municipio sale de otra fuente.

**Costo estimado de revertir.** Bajo: el autocompletado es un interruptor, y la colonia sin lista es el formulario de
hoy.

**Trazabilidad.** direcciones-E16 a E23; DD-137, DD-138 y DD-139; decisión 29 del acta del 2026-11-20.

## Adenda del 2026-11-24: cuánto se guarda el punto de Google (DD-139)

**Contexto.**

- La política de Geocoding permite guardar la latitud y la longitud hasta 30 días consecutivos, y el place ID sin
  límite (grado E, `SIN VERIFICAR` contra los términos firmados:
  `https://developers.google.com/maps/documentation/geocoding/policies`, consultada el 2026-11-23).
- Choca con la decisión 4, que geocodifica cada dirección una sola vez en su vida y guarda su punto para siempre
  (`presupuesto-de-mapas.md`, decisión 3).
- El contrato no dice cuánto se guarda el punto:
  - RN-29 restringe el SDK del mapa, no la geocodificación;
  - RN-23 pide el consumo de mapas acotado por diseño (`NSV-2026-001-v8.pdf:29:ANEXO B, Sección B.5`);
  - F-A08 pide "Ingreso manual o desde mapa. Guardado de direcciones favoritas" (`NSV-2026-001-v8.pdf:16:ANEXO A,
    Sección A.3`, Módulo A #8).
- DD-139 la responde Arthur, que delegó en el concilio lo que esperaba de él (C-236, C-245).

**Decisión (opción b).**

- **El punto de Google guarda su place ID y su fecha.** Cada dirección geocodificada por Google guarda su place ID y la
  fecha de su punto.
  - Dentro de 30 días se usa el punto guardado, sin consultar.
  - Pasado ese plazo, el punto se vuelve a pedir por el place ID al usar la dirección.
- **4, precisión.** Una consulta al guardar la dirección, y otra solo al usar una dirección cuyo punto pasó de 30 días.
- **El punto que marca la persona en el mapa (direcciones-E04) no viene de Google y no vence.**

**Las copias del punto.** El punto de Google también queda en:

- `pedido_direcciones.ubicacion`, `NOT NULL` y parte del historial del pedido
  (`servidor/database/migrations/2026_11_21_400000_crear_estados_y_pedidos.php:190`);
- `lavanderias.ubicacion` (`servidor/app/Lavanderias/UbicacionDeLaLavanderia.php`), que también se geocodifica una vez.

SIN RESPUESTA — bloquea: el código de DD-139 (DD-139). El trato de las dos copias se fija en esta misma adenda, antes de
cualquier código, con los términos firmados verificados.

**Lo que la decisión no dice.** También se fija antes del código de la tarea 3.5:

- qué hace el servidor al usar la dirección si la consulta por place ID falla, porque Google no responde (hoy
  `GeocodificadorDeGoogle` lanza `GeocodificacionNoDisponible`, `servidor/app/Direcciones/GeocodificadorDeGoogle.php:45`)
  o porque el place ID ya no existe y Google responde `NOT_FOUND` (grado E, `SIN VERIFICAR`, la fuente de la tabla de
  alternativas);
- qué pasa con las direcciones guardadas antes de la columna nueva, que no tienen place ID ni fecha;
- si el punto del detalle de Places (direcciones-E22) entra en la misma regla y guarda como place ID el `lugar` de la
  sugerencia.

SIN RESPUESTA — bloquea: la tarea 3.5 (DD-139).

**Costo.** Por uso (RN-23, `NSV-2026-001-v8.pdf:29:ANEXO B, Sección B.5`). El gasto va con el presupuesto de mapas
(RN-20), que aceptan Nadir y EL CLIENTE.

**Cuándo.** Se implementa antes de `publicacion`, con la llave de Google. No bloquea el desarrollo.

**Alternativas descartadas.**

| Alternativa | Por qué se descarta |
|---|---|
| (a) Volver a geocodificar por texto a los 30 días | Repite la búsqueda por texto, que puede dar otro punto que el guardado. El motivo es de quien asentó la adenda: el registro del concilio no lo trae. Que el place ID dé el mismo lugar es grado E, `SIN VERIFICAR`: Google dice que un place ID puede cambiar con el tiempo y que uno obsoleto responde `NOT_FOUND` (`https://developers.google.com/maps/documentation/places/web-service/place-id`, consultada el 2026-11-24) |
| (c) Que el punto guardado sea el que confirma la persona en el mapa | Agrega un paso a direcciones-E01, y que ese punto quede fuera de la condición de Google es dudoso (grado E) |

**Quién la decidió.** La decidió el concilio del 2026-11-24 por delegación de Arthur Naranjo (C-236, C-245), en la
decisión 40 de `acta-2026-11-20-modelo-y-pasarela.md`. Siguen abiertos la verificación de los términos firmados, el
trato de las copias del punto y lo que la decisión no dice (DD-139).

**Trazabilidad.** direcciones-E07 y E24; DD-139.

## Adenda del 2026-12-14: el mapa alterno de Android mientras no esté la llave de Google Maps (C-290)

Esta adenda no cambia la decisión 1. Agrega un mapa provisional para las compilaciones de Android que no traen la llave.

**Contexto.**

- **Lo que pasa hoy (B).** Sin `GOOGLE_MAPS_ANDROID_API_KEY` en la compilación, el SDK de Google Maps cierra la app al
  crear el mapa. Por eso `app.config.ts` deja `extra.mapaDeGoogleEnAndroid` en `false` y, hasta esta adenda, cada mapa
  de Android sin la llave decía "El mapa no está disponible en esta versión de la app." (`hayMapaNativo()` en
  `movil/src/cercanas/mapa.ts`, en `feat/pago-stripe`). Así quedaban sin mapa en Android:
  - las lavanderías cercanas;
  - marcar la dirección en el mapa;
  - el monitoreo;
  - el mapa de calor.
- **Lo que pidió Arthur (C).** "Te pedí otra forma de usar los maps de manera alterna en lo que se resuelve lo del SDK de
  Google". No tomó la recomendación de crear la llave en su cuenta (C-290,
  `vault/meta/actas/acta-2026-12-13-cuentas-de-google-y-stripe.md:57`, en la rama `reporte-cliente/lavandi`). La llave
  se crea en la cuenta de Google Cloud de EL CLIENTE (RN-20), que no ha dado lo necesario.
- **Lo que exige el contrato (A).** Mapas de Google en Android y de Apple en iPhone (RN-29,
  `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`). El mapa alterno no cumple RN-29. Por eso es provisional y no va en la
  compilación para la aceptación.
- **Lo que ya está decidido (D).** Mover el mapa no consulta nada: sin geocodificación inversa
  (`presupuesto-de-mapas.md`, decisiones 3 y 4).

**Criterios y pesos.** Se usan los de la matriz `vigente` (C-142). Hay dos puertas:

- **C-290:** que Android sin la llave muestre un mapa que se pueda usar. Dejar el aviso no la pasa. Se puntúa igual,
  para que se vea qué cuesta cada camino.
- **RN-29:** ninguna de las tres opciones la cumple en Android sin la llave. La cumple la compilación con la llave, que
  no cambia.

| Alternativa | C-290 | Familiaridad (30) | Velocidad (25) | Proveedor (15) | Tiempo real (10) | Costo (10) | Multi-plaza (10) | **Total** |
|---|---|---|---|---|---|---|---|---|
| **A. WebView con Leaflet y las teselas de OpenStreetMap** | pasa | 4 | 5 | 3 | 4 | 5 | 5 | **86** |
| B. MapLibre React Native, con teselas vectoriales sin llave | pasa | 2 | 2 | 4 | 5 | 5 | 5 | **64** |
| C. Dejar el aviso | no pasa | 5 | 5 | 5 | 1 | 5 | 5 | 92 |

Las calificaciones, una por una:

- **A, familiaridad 4:** es una página web con Leaflet, y Arthur trabaja en web (C-135).
- **A, velocidad 5:**
  - `react-native-webview` viene en el SDK de Expo y no lleva complemento de configuración;
  - un solo componente sirve a los cuatro mapas.
- **A, proveedor 3:** Leaflet y OpenStreetMap son abiertos, pero OpenStreetMap puede cortar el acceso sin aviso (ver
  los riesgos). Cambiar de fuente de teselas es cambiar una dirección.
- **A, tiempo real 4:** las figuras cambian sin volver a crear el mapa. Pasan por el puente del WebView, que es un paso
  más que el mapa nativo.
- **B, familiaridad 2 y velocidad 2:**
  - es otro SDK nativo, con su complemento y su estilo, y obliga a reescribir los cuatro mapas con otra API;
  - que funcione con React Native 0.88 y el SDK 58 es grado E, `SIN VERIFICAR`;
  - le suma peso al APK.
- **C:** no hay mapa. El monitoreo y el mapa de calor quedan sin su mapa, y la dirección solo se escribe.

**Decisión.**

1. **Android sin la llave monta el mapa alterno.** Es un WebView (`react-native-webview` 14.0.1, instalado con
   `npx expo install`) con Leaflet 1.9.4 y las teselas de OpenStreetMap. Lo usan los cuatro mapas de la app:
   - marcar la dirección: el pin fijo encima y el aviso del centro al soltarlo;
   - las lavanderías cercanas: un marcador por lavandería, que al tocarse la elige;
   - el monitoreo: R y E, lo que dice el marcador tocado y el encuadre;
   - el mapa de calor: los círculos y las zonas con sus letreros y su encuadre.
   El código está en `movil/src/mapa-alterno/`.
2. **El mapa se elige en un solo lugar,** `mapaDeLaApp()` en `movil/src/cercanas/mapa.ts`, que lee
   `extra.mapaDeGoogleEnAndroid` de `app.config.ts`:
   - iPhone: Apple;
   - Android con la llave: Google;
   - Android sin la llave: el alterno.
   Cuando la llave llegue al entorno, Android vuelve solo al mapa de Google, sin tocar código. iPhone no cambia.
3. **Sin consultas extra.** Mover el mapa no geocodifica ni consulta al servidor. La página solo pide las teselas que se
   ven (`presupuesto-de-mapas.md`).
4. **Leaflet con versión fija y huella.** Llega de jsDelivr con su huella SRI. Las huellas se calcularon el 2026-12-14
   sobre los archivos de jsDelivr y de unpkg, y dieron las mismas.
5. **Lo que entra a la página.** Los datos van como JSON escapado y se ponen con `textContent`, nunca como HTML.
6. **Lo que el WebView puede hacer.** Solo carga la página: los enlaces se abren en el navegador del teléfono. No abre
   ventanas, no lee archivos, no usa la ubicación y no acepta contenido sin cifrar.
7. **La app se identifica ante las teselas.** El User-Agent es "nombre de la configuración/versión (Android)". El nombre
   sale de `EXPO_PUBLIC_NOMBRE_APP`, no de un literal (CLAUDE.md §5).
8. **Si el mapa no carga, lo dice.** Pasa sin internet o si el WebView se cae. Dice "No pudimos cargar el mapa. Revisa
   tu conexión a internet." y ofrece "Intentar de nuevo". El aviso "El mapa no está disponible en esta versión de la
   app." se retira, porque ya no hay compilación que lo muestre.

**Lo que se comprobó.**

- **En Chrome, el 2026-12-14 (E, `SIN VERIFICAR` en un teléfono).** Se abrió la misma página con un viewport de teléfono
  (Chrome emula el teléfono, no es uno):
  - con el User-Agent del navegador y sin Referer, cada tesela de OpenStreetMap respondió 403, "Access blocked: App is
    not following the tile usage policy";
  - con un User-Agent de app, las teselas cargaron;
  - arrastrar el mapa avisó su centro;
  - tocar un marcador avisó su id;
  - tocar fuera de los marcadores lo avisó;
  - sin red, avisó la falla.
  Por eso la decisión 7 no es opcional.
- **En Jest (B):** `movil/__tests__/cercanas/mapa-alterno.test.tsx` y las pruebas de cada pantalla con el mapa alterno.

**La política de uso de las teselas** (grado E, `https://operations.osmfoundation.org/policies/tiles/`, consultada el
2026-12-14, `SIN VERIFICAR`):

- la dirección `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, solo por https;
- la atribución a la vista, sin taparla: "© colaboradores de OpenStreetMap", con enlace a
  `https://www.openstreetmap.org/copyright`. Va abajo a la derecha del mapa;
- un User-Agent propio de la app, sin imitar a un navegador;
- la caché del HTTP respetada;
- nada de descargas masivas, precarga ni uso sin conexión;
- no pone un límite numérico: corta el uso que degrade el servicio;
- no prohíbe el uso comercial, pero advierte que el acceso se puede retirar en cualquier momento y sin aviso;
- recomienda no escribir la dirección de las teselas en el código. Aquí está escrita en
  `movil/src/mapa-alterno/pagina.ts`: cambiarla pide otra versión de la app.

**Criterio de reversión.**

- **La aceptación usa Google (RN-29).** La compilación para la aceptación lleva `GOOGLE_MAPS_ANDROID_API_KEY` y usa el
  mapa de Google. Ninguna compilación que se entregue a EL CLIENTE para aceptar usa el alterno.
- **Con la llave no se toca código.** Basta con ponerla en el entorno (ADR-0012).
- **Retirar el alterno es otra decisión.** Se borran `movil/src/mapa-alterno/` y la dependencia cuando la llave esté en
  todos los entornos.
- **Si OpenStreetMap bloquea la app** o cambia su política:
  - se cambia la fuente de las teselas por otra sin llave. OpenFreeMap da teselas vectoriales y pediría MapLibre GL JS
    en lugar de Leaflet (grado E, `SIN VERIFICAR`);
  - o se vuelve al aviso.
- **Propuesta sin decidir:** que `app.config.ts` detenga el perfil `production` sin la llave, como ya lo detiene sin el
  identificador definitivo (publicacion-E08). Lo decide Arthur.

**Costo estimado de revertir.** Bajo:

- con la llave, nada;
- retirar el alterno es borrar una carpeta y las ramas que lo eligen en los cuatro mapas.

**Riesgos.**

- **OpenStreetMap corta el acceso sin aviso.** La app se queda con un mapa gris y sus figuras encima. Las pruebas de la
  app tienen poco tráfico, pero el corte no depende solo del volumen.
- **Depende de internet en tres sitios:** jsDelivr, para Leaflet; OpenStreetMap, para las teselas; y el servidor de la
  app.
  - Sin internet al abrir, el mapa lo dice y deja reintentar.
  - Si la red se cae con el mapa abierto, las teselas que faltan quedan en gris.
- **No muestra el punto azul de la ubicación del teléfono,** que el mapa nativo sí muestra (`showsUserLocation`).
- **Se siente distinto al nativo.** El arrastre y el acercamiento son los de una página web.
- **No cumple RN-29.** Si una compilación sin la llave llegara a la aceptación, no se acepta. La reversión de arriba lo
  evita.
- **Los textos y las imágenes que se retiran.** El aviso de las imágenes 26 y 50 de la Propuesta 6 ya no se ve.
  Cambian:
  - las specs `administracion-app-E30`, `E50` y `E80`;
  - el diseño del monitoreo.

**Quién la decidió.** El mapa alterno lo pidió Arthur Naranjo (C-290). La opción la recomendó y la asentó Claude, grado
D. Arthur la revisa en el pull request; si elige otra, esta adenda se reescribe.

**Trazabilidad.**

- **Escenarios:** cercanas-E02, direcciones-E05, administracion-app-E30, E50 y E80.
- **Restricciones:** RN-29 y RN-20.
- **Acta:** C-290.
- **ADR relacionados:** ADR-0012 y ADR-0022, decisión 13.

## Adenda del 2026-12-14: la dirección del pin (C-291)

Esta adenda cambia la decisión 4 y la decisión 4 de `presupuesto-de-mapas.md` que adopta: la geocodificación inversa
deja de estar en cero para la dirección nueva marcada en el mapa.

**Contexto.**

- **Lo que pidió Arthur (C).** Al probar en su teléfono Android, en Torreón, el APK sin la llave de Google y con el mapa
  alterno: "Tenemos problemas con las direcciones, y cuando usamos el mapa no se coloca nada", y "en teoría el pin
  debería llenar todo". Pide que el pin llene la calle, el número, la colonia, el municipio y el código postal que se
  puedan deducir del punto, y que la persona los corrija (C-291,
  `vault/meta/actas/acta-2026-12-13-cuentas-de-google-y-stripe.md`, en la rama `reporte-cliente/lavandi`).
- **Lo que decía el diseño (D).** La decisión 4 de [[presupuesto-de-mapas]] ponía la geocodificación inversa en cero:
  deducir la colonia del punto costaba una consulta por cada pedido. direcciones-E04 guardaba el pin sin sugerir nada.
- **Lo que pide el contrato (A).** "Ingreso manual o desde mapa" (`NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3`,
  Módulo A #8), sin decir cómo. RN-23 pide el consumo de mapas acotado por diseño
  (`NSV-2026-001-v8.pdf:29-30:ANEXO B, Sección B.5`).
- **Lo que hay hoy (B).** No hay llave de Google en ningún entorno (DD-072). El mapa de Android sin llave ya es el de
  OpenStreetMap (adenda anterior, C-290).

**Decisión.**

1. **La dirección nueva marcada en el mapa pide las señas de su pin.** Cuando el pin se asienta, la app pide al
   servidor `GET /api/direcciones/sugerencia-del-punto` y llena lo que vino; la persona lo revisa y lo corrige. La
   colonia sigue siendo un campo de la dirección, obligatorio, y se guarda como texto: el mapa de calor por colonia
   sigue sin consultar nada por pedido.
2. **El proveedor, según haya llave.** Lo elige el servidor, nunca la app:
   - con `GOOGLE_GEOCODIFICACION_LLAVE`: la geocodificación inversa de Google, con la misma llave y la misma dirección
     que la geocodificación de la decisión 4;
   - sin ella: Nominatim de OpenStreetMap, sin llave, que se apaga con `OPENSTREETMAP_ACTIVO=false`.
   Cuando la llave llegue al entorno, el servidor cambia solo a Google, sin tocar la app.
3. **El consumo: una o pocas consultas por dirección nueva marcada en el mapa, no por pedido.** La app espera un
   segundo con el pin quieto, no repite un punto en la misma pantalla (redondeado a unos 11 m), y cada cuenta pide
   hasta 20 por minuto. Una favorita, un pedido repetido y guardar la dirección no consultan nada.
4. **Nunca bloquea.** Si el servicio no responde, no encuentra nada o está apagado, la sugerencia viene vacía y la
   persona escribe como antes.
5. **El empate con el catálogo.** El municipio sale solo si el estado y el municipio son del territorio: Matamoros,
   Tamaulipas, no es Matamoros, Coahuila. La colonia sale como en el catálogo si coincide, y su código postal completa
   el que no trajo el servicio.
6. **La política de Nominatim** (grado E, `https://operations.osmfoundation.org/policies/nominatim/`, consultada el
   2026-12-14, `SIN VERIFICAR`; detalle en `vault/evidencias/direcciones/consultas-a-nominatim-y-photon.md`):
   - un turno de un segundo para todo el servidor;
   - un User-Agent de `APP_NAME` y `APP_URL`, nunca un literal (CLAUDE.md §5);
   - caché por el punto redondeado, siete días, también sin resultado;
   - la atribución a la vista, "© colaboradores de OpenStreetMap";
   - nada de autocompletado con Nominatim: su política lo prohíbe;
   - y el interruptor para dejar de usarlo si lo piden.
7. **Lo de Google no se guarda** más allá de la respuesta: sus condiciones limitan qué se guarda (grado E,
   `SIN VERIFICAR`; DD-139). La app no repite el punto.

**Alternativas.**

| Alternativa | Qué pasa con ella |
|---|---|
| Dejar el pin sin sugerir nada, como antes | Se descarta: es lo que Arthur encontró roto en el teléfono (C-291) |
| Consultar desde la app, directo a Google o a OpenStreetMap | Se descarta: la llave viajaría en la app, la política de Nominatim pide un intermediario con caché y el conteo de consultas quedaría repartido. Contradice la precisión de la decisión 4 de la adenda del 2026-11-21 |
| Deducir la colonia del punto con los polígonos del catálogo | No hay polígonos: el catálogo de Correos de México no los trae (grado E). Queda para otra decisión |
| Esperar la llave de Google | Se descarta: no tiene fecha (DD-072) y Arthur prueba hoy |

**Costo** (grado E, `https://developers.google.com/maps/billing-and-pricing/pricing`, consultada el 2026-12-14,
`SIN VERIFICAR`; en dólares): la geocodificación, que incluye la inversa, tiene 10,000 consultas gratis al mes y
después 5 USD por mil. Con Nominatim, sin costo, con su límite. Esta adenda no estima el gasto en pesos: falta el
número de direcciones nuevas al mes, que es dato del negocio (regla 3 de evidencia).

**Consumo por dirección nueva marcada en el mapa:**

| Evento de pago | Antes | Ahora, con la llave de Google |
|---|---|---|
| Geocodificación inversa | 0 | 1, más una por cada punto nuevo donde la persona vuelva a asentar el pin |
| Geocodificación al guardar | 0 | 0 |

**Riesgos.**

- **OpenStreetMap corta el acceso sin aviso,** o lo limita por volumen. La sugerencia viene vacía y la persona
  escribe: no bloquea. En producción, con la llave, va Google.
- **Los nombres de las colonias no coinciden con el catálogo** casi nunca (evidencia del 2026-12-14). La colonia del
  servicio se queda y la persona la corrige; el código postal sí lleva a la lista del catálogo.
- **En Torreón, Nominatim casi no trae colonia ni número** (B, la misma evidencia). El pin llena la calle, el código
  postal y el municipio.

**Criterio de reversión.** Si el primer mes con la llave las consultas inversas pasan del nivel gratuito, se baja a una
sola por dirección (la primera vez que se asienta el pin) o se apaga, sin tocar la app. Si OpenStreetMap lo pide, se
apaga con `OPENSTREETMAP_ACTIVO=false`.

**Costo estimado de revertir.** Bajo: el servidor deja de sugerir y la app vuelve a la captura de antes.

**Quién la decidió.** El pedido es de Arthur Naranjo (C-291). El diseño lo recomendó y lo asentó Claude, grado D. La
regla de que el pin reemplaza lo escrito antes de moverlo y respeta lo corregido después la pidió Arthur el
2026-12-14 (C-295). Arthur la revisa en el pull request.

**Trazabilidad.**

- **Escenarios:** direcciones-E04 y E25 a E29.
- **Spec:** `openspec/changes/direcciones/`, decisión 13 de `design.md` y tareas 6.1 y 6.2.
- **Notas:** [[presupuesto-de-mapas]], decisión 4 enmendada.
- **Acta:** C-291 y C-295.

## Adenda del 2026-12-14: las sugerencias mientras se escribe la calle (C-292)

Esta adenda construye la decisión 7 de la adenda del 2026-11-21 y la cambia en tres cosas: hay un servicio sin llave,
el detalle del lugar se pide al elegirlo y no al guardar, y una falla no responde error.

**Contexto.**

- **Lo que pidió Arthur (C).** "Al escribirla también debería haber un prellenado para que facilite el llenado de los
  datos, aunque usemos OpenStreetMap o Google Maps". Pide sugerencias mientras la persona escribe la dirección, como en
  las apps de viajes y de mapas: una lista bajo el campo, y al elegir una se llenan los demás datos. Con Google cuando
  haya llave, y sin ella con la alternativa de OpenStreetMap (C-292, en la misma acta que C-291).
- **Lo que había (D).** La decisión 7 dejaba la calle con Google Places apagado hasta tener la llave y el costo
  aceptado (DD-072, DD-137). Sin llave, la calle era texto libre.
- **Lo que prohíbe Nominatim (E).** Su política no permite el autocompletado (grado E,
  `https://operations.osmfoundation.org/policies/nominatim/`, consultada el 2026-12-14, `SIN VERIFICAR`).

**Decisión.**

1. **La lista bajo la calle.** Con tres letras o más y 450 ms sin escribir, la app pide
   `GET /api/direcciones/sugerencias` y muestra hasta cinco, con su atribución. Elegir una pide
   `GET /api/direcciones/sugerencias/elegida` y llena la calle, el número, la colonia, el código postal y el municipio,
   con la misma regla que el pin (adenda anterior).
2. **El proveedor, según el entorno.** Lo elige el servidor, nunca la app:
   - con `GOOGLE_PLACES_ACTIVO` y `GOOGLE_PLACES_LLAVE`: Google Places Autocomplete (New), con un token de sesión por
     dirección, solo México y la caja del territorio;
   - si no: Photon (`photon.komoot.io`), con los datos de OpenStreetMap, sin llave, solo calles y casas, dentro de la
     caja del territorio y cerca de la lavandería del pedido; se apaga con `OPENSTREETMAP_ACTIVO`;
   - sin ninguno: la ruta responde `"activo": false` y la app deja de pedir.
3. **Acotadas al territorio.** Las que el servicio da completas y no empatan con un municipio del catálogo no salen.
4. **El detalle del lugar se pide al elegirlo,** no al guardar, porque C-292 pide llenar los campos al elegir. Con
   Google, una sola vez por lugar y sesión, con el mismo token y solo `addressComponents` y `location`: cierra la
   sesión, y la app usa otro token para lo que siga. Con Photon no hay detalle: la lista ya lo trae.
5. **Guardar con el lugar no geocodifica.** El servidor guarda una hora el lugar elegido, por cuenta y sesión. Al
   guardar la dirección con ese lugar, usa su punto si es del mismo municipio; si no, geocodifica como siempre. La app
   no manda el lugar si la persona cambió la calle.
6. **Nunca bloquea.** Si el servicio falla, la lista viene vacía y la persona escribe. Si las señas de la elegida no
   llegan, la calle queda con su texto y la dirección se geocodifica al guardarla.
7. **Menos peticiones.** Tres letras, 450 ms de espera, hasta cinco sugerencias, 30 peticiones por minuto por cuenta
   entre la lista y la elegida, y caché de un día por texto en Photon.

**Costo** (grado E, `https://developers.google.com/maps/billing-and-pricing/pricing`,
`https://developers.google.com/maps/documentation/places/web-service/session-pricing` y
`https://developers.google.com/maps/documentation/places/web-service/data-fields`, consultadas el 2026-12-14,
`SIN VERIFICAR`; en dólares):

- "Autocomplete Requests": 10,000 gratis al mes y después 2.83 USD por mil.
- "Place Details Essentials": 10,000 gratis al mes y después 5 USD por mil. `addressComponents` y `location` son de este
  nivel.
- Una sesión que cierra con un detalle Essentials cobra sus primeras 12 sugerencias como "Autocomplete Requests"; de la
  13 en adelante no se cobran. El detalle se cobra como Essentials.
- Una sesión que no cierra con un detalle cobra cada sugerencia como "Autocomplete Requests".
- Con Photon, sin costo, con su límite.

Esto corrige lo que la adenda del 2026-11-21 decía de memoria: que las sugerencias de una sesión cerrada no se cobraban
aparte.

**Consumo por dirección nueva escrita, con Google:**

| Evento de pago | Eligió una sugerencia | Escribió sin elegir |
|---|---|---|
| Sugerencias | Las que pidió, hasta 12 (en la práctica, pocas: una cada 450 ms sin escribir) | Las que pidió |
| Detalle del lugar (Essentials) | 1 | 0 |
| Geocodificación al guardar | 0 | 1 |

Esta adenda no estima el gasto en pesos: falta el número de direcciones nuevas al mes, que es dato del negocio
(regla 3 de evidencia).

**La política de Photon** (grado E, `https://photon.komoot.io` y `https://github.com/komoot/photon`, consultadas el
2026-12-14, `SIN VERIFICAR`): "please be fair - extensive usage will be throttled", y su servidor público es para "very
occasional searches"; para lo demás pide un servidor propio. No da un número. Se le aplica el mismo turno de un segundo
y el mismo User-Agent que a Nominatim. Detalle en `vault/evidencias/direcciones/consultas-a-nominatim-y-photon.md`.

**Alternativas.**

| Alternativa | Qué pasa con ella |
|---|---|
| Nominatim para las sugerencias | Se descarta: su política prohíbe el autocompletado |
| Esperar la llave de Google y DD-137 | Se descarta para probar: no tienen fecha, y Arthur prueba hoy |
| Un servidor propio de Photon | No se descarta: es lo que pide Photon para más volumen. Pide un servidor con su índice de OpenStreetMap; su costo no está en el presupuesto |
| Pedir el detalle de Google al guardar, como decía la decisión 7 | Se descarta: no llenaría los campos al elegir, que es lo que pide C-292 |

**Riesgos.**

- **Photon público limita el uso extenso** sin decir cuánto. Con poco tráfico de prueba no debería pasar; si pasa, la
  lista viene vacía y la persona escribe.
- **Encender Places en producción es gasto de EL CLIENTE** (RN-20) y espera DD-137, además de la llave (DD-072). Sin
  ellos, producción usaría Photon público, que no es para ese volumen: antes de la aceptación hay que encender Places o
  montar un Photon propio.
- **La atribución de Google** al mostrar sus sugerencias sin su mapa se pone como texto ("Con la tecnología de Google");
  su forma exacta se verifica con la llave (grado E).

**Criterio de reversión.** `GOOGLE_PLACES_ACTIVO=false` vuelve a Photon; `OPENSTREETMAP_ACTIVO=false` lo apaga y la
calle vuelve a ser texto libre, sin otra versión de la app. Si el primer mes con Places pasa del nivel gratuito, se
apaga por configuración.

**Costo estimado de revertir.** Bajo: dos interruptores.

**Quién la decidió.** El pedido es de Arthur Naranjo (C-292). El diseño lo recomendó y lo asentó Claude, grado D.
Encender Places en producción lo aceptan Nadir y EL CLIENTE (DD-137). Arthur la revisa en el pull request.

**Trazabilidad.**

- **Escenarios:** direcciones-E21 a E23.
- **Spec:** `openspec/changes/direcciones/`, decisión 14 de `design.md` y tareas 3.2 a 3.4.
- **Notas:** [[presupuesto-de-mapas]], pendiente del autocompletado resuelto.
- **Deuda:** DD-072 y DD-137.
- **Acta:** C-292 y C-295.

## Adenda del 2026-12-28 — Las sugerencias de la calle, también para la dirección del negocio

**Contexto.** Al registrar su lavandería, el socio solo tenía ayuda en el municipio, y Arthur pidió la misma que tiene
quien pide (C-358). El contrato pide la dirección del negocio y no dice cómo se captura
(`NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3`, Módulo B #1): es decisión técnica, no una función nueva.

**Decisión.**

- `GET /api/direcciones/sugerencias` y `/sugerencias/elegida` admiten al usuario y al socio lavandería, con el mismo límite
  por cuenta. El repartidor y la administración siguen sin ellas.
- El punto de la sugerencia no se guarda en la lavandería: su dirección se sigue ubicando una vez, al guardarla
  (alta-lavanderias-E09), ya con el número.
- **Sin un punto cercano, primero La Laguna y Durango (C-359).** A Photon se le piden 50 en vez de 10, en la misma
  consulta, y el servidor pone primero la mejor calle de cada ciudad de `territorio.primero`; los otros municipios del
  territorio salen al final. Con la lavandería del pedido sigue mandando lo cercano. Con Google no cambia el orden: su
  lista no trae el municipio.

**Alternativas descartadas.** Pedirle a Photon lo cercano a un punto fijo de La Laguna: dejaría atrás a Durango, que está a
más de 200 km. Guardar el punto de la sugerencia, como en el pedido (direcciones-E22): sin número, sería el de
la calle y no el del local, y de ese punto sale la distancia que ve quien pide.

**Costo.** Con Google Places encendido, cada dirección de lavandería escrita así suma al menos una sesión, con sus
sugerencias y su detalle, **además** de su geocodificación; si la persona vuelve a buscar, otra. Es por registro o cambio de
domicilio, no por pedido. Encenderlo sigue en DD-137.

**Reversión.** Quitar el rol de la ruta: la app deja la calle como texto libre.

**Quién la decidió.** El pedido es de Arthur Naranjo (C-358 y C-359). El diseño lo propuso y lo asentó Claude, grado D.

**Trazabilidad.** alta-lavanderias-E42 y E43, y direcciones-E15, E19, E23 y E32; tareas 10.1 y 10.2 de
`openspec/changes/alta-de-lavanderias/tasks.md`, y 5.3 a 5.5 de `openspec/changes/direcciones/tasks.md`; mediciones en
[[consultas-a-nominatim-y-photon]]; [[acta-2026-12-28-unir-mi-lavanderia]].
