# Propuesta 7 · Administración en la app: el tablero

Arthur Naranjo lo pidió el 2026-11-26, viendo en el emulador el inicio de la administración (C-249,
`vault/meta/actas/acta-2026-11-20-modelo-y-pasarela.md:198-207`): «Ayúdame con las pantallas de administración: están
muy sencillas. Yo creo que de inicio debería ser un dashboard.» El acta lo asienta así: el inicio pasa a ser un tablero
con las cifras del A.5 y las secciones del Módulo D; las demás pantallas ganan jerarquía con el mismo lenguaje; ninguna
cifra se inventa, y lo que espera una DD sale «Por confirmar».

Esta es la versión convergida del concilio, como en C-248: tres diseñadores con enfoques distintos («evolución»,
«operación» y «negocio»), tres jueces (contrato, uso y técnico) y esta convergencia.

**Grado:** propuesta de diseño de Claude. No es decisión, ni contrato, ni spec, ni implementación. No cuenta como
evidencia de que algo esté construido. No cambia la spec ni el código: lo que pide escribir está en «Lo que queda
abierto».

**Fuentes leídas:** la Propuesta 6 (`mocks/Lavandi - Propuesta 06 - Administracion/`, HTML, PNG y `NOTAS.md`); las tres
propuestas del concilio anterior («consistencia», «operación» y «tablero») y las tres de este; ADR-0022;
`openspec/changes/administracion-en-la-app/` (design.md §4 y §5, la spec con administracion-app-E03, E13, E19, E28 y
E37); los controladores de `servidor/app/Http/Controllers/Api/Administracion/` y sus rutas en
`servidor/routes/administracion/`; las clases de `servidor/app/Indicadores/`; `vault/contrato/obligaciones-ejecutivas.md`
(O-16 y O-21); y las piezas y los tokens de la app (`movil/src/piezas/`, `movil/src/tema/theme.ts`).

## Cómo se eligió

- **Ganadora:** «evolución», con 2 de 3 jueces (contrato y uso). El técnico votó por «operación».
  - **Por qué ganó:** es la única que, en la primera pantalla de 844 pt, dice cómo va el negocio y qué necesita
    atención. Además, separa lo que la administración resuelve de lo que espera una decisión.
  - **Sus fallas eran de forma:** íconos sin librería, el logotipo, un token nuevo, el rojo de «Rechazado» y dos folios
    con L. Se corrigieron sin cambiar la idea.
- **Injertos:** entraron los que pidieron al menos dos jueces. De los que pidió uno solo, entraron los que no
  contradicen a otro juez, al contrato ni a la ganadora. La lista va abajo, con los que no entraron y por qué.
- **Fallas:** se corrigieron todas las que señalaron los jueces, salvo las que no se resuelven en una maqueta. Esas
  están en «Lo que queda abierto».

## Las pantallas

Cada pantalla es un HTML autocontenido de 390 × 844 (sin más dependencia que Nunito y Source Sans 3 de Google Fonts)
con su PNG a 2× (780 × 1688), hecho con Chrome sin ventana, como la Propuesta 6. Las que se desplazan traen además una
captura de arriba abajo (`-completo.png`). `index.html` las enlaza. Los enlaces llevan de una pantalla a otra, también a
las de la Propuesta 6 que siguen igual.

| # | Archivo | Qué muestra | Reemplaza en la Propuesta 6 |
|---|---|---|---|
| P7-01 | `P7-01-tablero` (y `-completo`) | **El tablero.** Cómo va el negocio en cuatro tarjetas, lo que hay que atender, las secciones y los pedidos de ahora por estado y por plaza | 03 |
| P7-02 | `P7-02-tablero-cargando` | **Cargando.** Cada parte llega por su cuenta: lo que ya llegó se ve, lo demás guarda su lugar con un esqueleto; «Actualizar», deshabilitado | — (la 03 no consultaba nada) |
| P7-03 | `P7-03-tablero-error-parcial` (y `-completo`) | **Partes que no cargaron.** Fallan los pedidos activos y las comisiones: cada parte lo dice con «Intentar de nuevo» y el resto sigue | — |
| P7-04 | `P7-04-tablero-sin-poner-al-dia` | **Sin poner al día.** La consulta de cada 30 s falló: la cifra anterior se queda y dice desde cuándo | — |
| P7-05 | `P7-05-tablero-nada-que-atender` | **Nada que atender.** Sin repartidores por dar de alta y con una comisión que le aplica a cada lavandería: «Nada que atender por ahora»; lo que espera una decisión sigue | 56 |
| P7-06 | `P7-06-lavanderias` (y `-completo`) | **Lavanderías.** Resumen por estado, el alta en ámbar, la búsqueda y la lista agrupada por estado, las pendientes primero, con la calificación de cada una | 06 |
| P7-07 | `P7-07-lavanderia-activa` (y `-completo`) | **Ficha de una lavandería activa.** Foto principal, calificación con el semáforo y su marca, comisión, y los datos en tarjetas; las acciones fijas abajo | 07 |
| P7-08 | `P7-08-repartidores` (y `-completo`) | **Repartidores.** Resumen por estado; los pendientes de alta arriba con «Revisar y dar de alta»; los demás agrupados, con sus entregas del mes | 14 |
| P7-09 | `P7-09-ingresos` (y `-completo`) | **Ingresos.** El mismo rango de la tarjeta del tablero: el total, lo que todavía no entra y cada día con su barra, sus pagos y sus ingresos | 31 |
| P7-10 | `P7-10-monitoreo` (y `-completo`) | **Monitoreo.** Cuántos pedidos activos hay por estado y por plaza, el mapa y las recolecciones como horario con la línea de ahora | 25 |

## Qué cambia respecto a la Propuesta 6

| Pantalla | En la Propuesta 6 | En la Propuesta 7 |
|---|---|---|
| Inicio (03, 56) | El título y diez enlaces subrayados en «Gestión» y «Estado del negocio», con dos insignias. No consultaba nada. «Cerrar sesión» iba fijo abajo | Un tablero que se lee en cuatro pasos: **mirar** (cuatro tarjetas de cifra), **atender** («Para atender» y «Esperan una decisión»), **ir** (las diez secciones en un mosaico de dos columnas, en los mismos dos grupos y el mismo orden de E03) y **explorar** («Ahora»: los pedidos activos por estado y por plaza). El título sigue siendo «Administración». «Cerrar sesión» queda al final del desplazamiento. Cada parte carga y falla por su cuenta (P7-02 a P7-04) |
| Lavanderías (06) | La búsqueda, la nota de DD-053 y una tarjeta por lavandería | Un resumen con cuántas hay de cada estado y la nota de DD-053 dentro; los grupos por estado con su cuenta, las pendientes primero; la calificación en cada fila |
| Ficha (07) | Una tarjeta con cuatro datos en texto | La foto principal arriba con «1 de 3 fotos»; dos tarjetas de cifra, calificación (con el semáforo y la marca DD-114) y comisión; cada dato en su tarjeta; los días de la semana dibujados. Las acciones y DD-104 no cambian |
| Repartidores (14) | Una tarjeta por repartidor, los pendientes primero | Un resumen por estado. Los pendientes van en tarjetas con borde ámbar y «Revisar y dar de alta», que abre su ficha (15). Los demás van agrupados, con sus entregas del mes |
| Ingresos (31) | El rango por semana, una tarjeta de renglones y una tabla por semana | Se abre con el rango de E37 sin elegir, el mes en curso hasta hoy por día, igual que la tarjeta del tablero, así que el total es el mismo. El total va en grande. Lo que espera una DD va en su tarjeta. «Cada día» pone en un solo bloque la barra, los pagos y los ingresos de cada día, del más reciente al más antiguo; la barra de hoy va sin relleno porque el día sigue en curso |
| Monitoreo (25) | Una línea de resumen, el mapa y una tarjeta por pedido | El total en grande con las barras por estado y la cuenta por plaza; el mapa; las recolecciones como horario, un encabezado por fecha y la línea «Ahora · 10:42». El rechazado lleva «Qué pasa con él · Por confirmar · DD-103, DD-016» |

**Lo que no cambia** de la Propuesta 6:

- los tokens, `Encabezado` con «‹», `InsigniaDeEstado` y la marca «Por confirmar · DD-NNN»;
- los textos del panel, «$ —» en los precios y «— %» en las comisiones;
- las acciones fijas abajo en las fichas, las confirmaciones del sistema, las hojas y la edición;
- que no haya ninguna función ni métrica fuera del contrato.

### Las pantallas de la Propuesta 6 que siguen igual

No se copian aquí: siguen en `mocks/Lavandi - Propuesta 06 - Administracion/` con su número.

- **Siguen igual:** 01, 02, 04, 05, 08, 12, 13, 15 a 24, 28 a 30, 32 a 55, 57 a 61 y 63 a 70. Así quedan la entrada,
  la edición, los diálogos, los usuarios, las comisiones, la conciliación, los avisos, los indicadores y las descargas.
  La 05 (sin conexión) vale para las pantallas hijas: en el tablero, cada parte falla por su cuenta (P7-03).
- **Toman la composición nueva sin dibujarse otra vez:**
  - **09, 10 y 11** (las fichas pendiente, suspendida y de baja): toman la de P7-07, cada una con su estado y sus
    acciones de la Propuesta 6. La calificación sale «Sin calificaciones» en la pendiente y en la de baja, y 3.9 en la
    suspendida.
  - **62** (repartidores sin pendientes): es P7-08 sin el grupo «Por dar de alta».
  - **26 y 27** (monitoreo sin mapa y sin pedidos): toman la de P7-10. Sin la llave, el aviso de la 26 va donde estaría
    el mapa, y el resumen y el horario siguen. Sin pedidos, va «0 pedidos activos», sin barras ni horario, con «No hay
    pedidos activos.» (`MonitoreoDePedidos.php:84`).
- **Las fichas del repartidor** (15, 18 y 19) no cambian.
- **Las demás secciones del mosaico**, una por una (C-249 pide que ganen jerarquía con el mismo lenguaje; esto dice
  cuáles lo toman y por qué las otras no):
  - **Usuarios (21 a 24 y 66): se queda igual.** `GET usuarios` va en páginas de 25 y solo acepta `buscar` y `pagina`
    (`UsuariosController.php:74-85`): no filtra por estado. Un resumen por estado, como el de P7-06 y P7-08, contaría solo
    la página a la vista o pediría una ruta nueva. El total de cuentas sí llega (`pagina.total`), pero junto a «Solo los
    usuarios activos de un periodo · Por confirmar · DD-111» se leería como los usuarios activos, que esperan DD-111
    (`UsuariosController.php:27-28`).
  - **Comisiones (28 a 30, 67 y 68): toma piezas nuevas, sin dibujarse otra vez.** El global va en una `TarjetaDeCifra`
    ancha, sin «›» y sin número («Sin porcentaje» o «— %», con desde cuándo rige), con «Fijar porcentaje» debajo; la 29
    lo edita dentro de esa tarjeta, como hoy. Arriba de «Por lavandería», con `TituloDeGrupo`, van primero las
    lavanderías a las que no les aplica ninguna (`aplica = null`), que son las que cuenta el renglón del tablero; las
    demás siguen por nombre. Para dejar fuera las de baja, como el tablero, necesita el `estado` de `GET lavanderias`
    (punto 3 de «Lo que queda abierto»), y el orden pide su línea en E32 (punto 4).
  - **Conciliación (32 a 35): se queda igual.** Hasta conciliar no hay nada que resumir: la única ruta es
    `POST conciliaciones`, que lee la pasarela al pedirla, y no hay una lista de conciliaciones pasadas
    (`ConciliacionesController.php:38`; ver «Lo que el tablero no muestra»). La 33 ya abre con `resumen`, cuántas filas
    hay de cada resultado, con la cifra en grande en cada renglón, antes de las diferencias.
  - **Avisos masivos (36 a 40): se queda igual.** Es una acción con su historial: `GET avisos-masivos` trae los enviados
    sin páginas, del más reciente al más antiguo, con a cuántos teléfonos salió o «En cola»
    (`AvisosMasivosController.php:41-46`). No hay una cifra que resumir sin inventar una métrica, como avisos por mes, y
    el aviso a un segmento espera DD-113 (`AvisosMasivosController.php:18`).
  - **Descargas (51 a 55 y 70): se queda igual.** `GET descargas` trae las de la cuenta que siguen vivas, con su
    `estado` (`DescargasController.php:49` y `:97-102`), y cada fila de la 54 ya lleva su insignia y su acción («Guardar
    .csv», «Pedirla otra vez»). Un resumen por estado no ahorra ningún toque, y no hay un estado de «ya se bajó».

## El tablero

### Qué ve al abrir

En los 844 pt de la primera pantalla (P7-01) caben, sin desplazar:

- el encabezado;
- las cuatro tarjetas;
- los dos renglones de «Para atender» que la administración resuelve.

Si «Para atender» crece, lo que baja es su final, no las cifras.

1. **Encabezado** (`EncabezadoDelTablero`). Lleva `Titulo` «Administración», como E03 y
   `movil/app/administracion/index.tsx`. Debajo va «Todas las plazas · al día a las HH:MM» y, a la derecha, «Actualizar»
   como botón secundario, deshabilitado mientras consulta (P7-02). Sin logotipo ni nombre del producto.
2. **Cómo va el negocio** (cuatro `TarjetaDeCifra`):
   - **Pedidos activos:** 9, «Ahora, en todas las plazas · Se pone al día cada 30 s».
   - **Pedidos:** 31, «Noviembre, hasta hoy», con dos barras: la de noviembre sin relleno porque el mes sigue en curso,
     y la de octubre llena, con 24. No lleva diferencia, porcentaje ni color de juicio.
   - **Ingresos:** $7,750.00, «Noviembre, hasta hoy · 31 pagos confirmados», en una tarjeta ancha. En la app, la cifra va
     en un solo renglón que se encoge si no cabe.
   - **Usuarios activos:** sin cifra y con «Por confirmar · DD-111» (ver abajo).
3. **Para atender** (`ListaParaAtender`). Arriba va lo que la administración resuelve, cada renglón con su cuenta en un
   cuadro del color de acción:
   - los repartidores por dar de alta, con sus nombres;
   - las lavanderías a las que no les aplica ninguna comisión, sin contar las dadas de baja, con sus nombres: «1
     lavandería sin comisión que le aplique · Lavandería de prueba 1». Se resuelve fijando el global o un porcentaje
     propio. La falta del global no es un pendiente: el contrato dice «Porcentaje de comisión por socio o global»
     (`NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`, Módulo D #5), y ni E32 ni `ComisionesController` piden un global.

   Debajo, bajo «Esperan una decisión», va lo que no puede resolver todavía, con la cuenta en un cuadro de borde ámbar y
   su marca:
   - la lavandería pendiente (DD-053);
   - el pedido rechazado que sigue activo (DD-103, DD-016).

   Sin nada que resolver, el renglón dice «Nada que atender por ahora» (P7-05). El título no lleva cuenta, porque
   contaría también lo que no se puede resolver.
4. **Secciones** (`MosaicoDeSecciones`). Van las diez, en los dos grupos y el orden de E03: «Gestión», con el Módulo D
   del #1 al #7 y el #6 en Ingresos y Conciliación, y «Estado del negocio», con Indicadores y Descargas. Son tarjetas solo
   de texto, de dos columnas y al menos 76 pt, con «›». Solo dos llevan un renglón de estado, los dos conteos que E03 ya
   pide: «● 2 por dar de alta» en ámbar, en Repartidores, y «● 9 activos» en información, en Monitoreo de pedidos.
5. **Ahora.** Una tarjeta con los pedidos activos por estado (`BarrasHorizontales`) y por plaza, con «Ver el mapa».
6. **Cerrar sesión**, al final del desplazamiento, con la confirmación de la 04.

### Cuándo consulta

- **Al abrir:** seis consultas en paralelo, todas a rutas que ya existen: `monitoreo`, `ingresos`,
  `indicadores/operaciones?granularidad=mes`, `repartidores`, `lavanderias` y `comisiones`. No pide ninguna ruta
  nueva.
- **Cada parte por su cuenta:** se pinta cuando llega su respuesta (P7-02). Si falla, lo dice en su lugar con «Intentar
  de nuevo», sin tocar a las demás (P7-03).
  - **El renglón de las comisiones** necesita dos: `GET comisiones` y el `estado` de `GET lavanderias`, que el tablero
    ya consulta. Mientras falta alguna, su lugar dice «Revisando las comisiones…» (P7-02); si falla cualquiera, «No se
    pudieron revisar las comisiones» (P7-03).
  - **La lavandería pendiente** sale de `GET lavanderias`: mientras llega, su lugar, bajo «Esperan una decisión», dice
    «Revisando las lavanderías…» (P7-02). Cada esqueleto va en el bloque donde va a quedar su renglón.
- **Cada 30 s:** solo `GET monitoreo`, con `useConsultaPeriodica` (ADR-0007; ADR-0022, decisión 12), mientras el tablero
  está a la vista y la app al frente. Alimenta la tarjeta de pedidos activos, el renglón del rechazado y «Ahora».
  - **Si una de esas consultas falla:** la cifra anterior se queda con «Sin poner al día desde las HH:MM» (P7-04).
  - **Si falla la primera:** sale el error completo (P7-03), y «Para atender» dice «Sin los pedidos activos: no se
    revisaron los rechazados.», para que la falta del renglón no se lea como que no hay ninguno.
- **Lo demás** se pone al día al volver al tablero y con «Actualizar».

## De qué ruta y campo sale cada cifra

Todas las rutas son las de `servidor/routes/administracion/`, bajo `/api/administracion`, con su contrato escrito en el
controlador (`servidor/app/Http/Controllers/Api/Administracion/`). La app no calcula ninguna cifra: cuenta las filas de
una respuesta (como los dos conteos de E03), elige un campo o da formato a una fecha.

### P7-01 a P7-05 · El tablero

| Lo que se ve | Ruta | Campo |
|---|---|---|
| Pedidos activos **9**; «● 9 activos» en Monitoreo de pedidos | `GET monitoreo` | cuántos trae `pedidos` |
| Pedidos **31**, «Noviembre, hasta hoy»; nov. 31 y oct. 24 | `GET indicadores/operaciones?granularidad=mes` (F-I01) | `indicadores.pedidos_totales.periodos[0]`: `pedidos`, `periodo` («noviembre 2026»), `pedidos_anterior`, `periodo_anterior` («octubre 2026») (`IndicadoresController.php:81`). Sin fechas, el rango es el mes en curso (`Rango::deLosFiltros()`, `Rango.php:32-48`). Cuenta todo pedido que llegó a Confirmado (`PedidosTotales.php:12`) |
| Ingresos **$7,750.00** · **31** pagos confirmados | `GET ingresos` sin parámetros | `total.ingresos_texto`, `total.pagos`. Sin `desde` ni `hasta`, el mes en curso hasta hoy, por día (`IngresosController.php:36-38`; E37), el mismo rango con que se abre P7-09 |
| Usuarios activos, sin cifra, «Por confirmar · DD-111» | — | Sin consulta: ver «Lo que el tablero no muestra» |
| «Repartidores por dar de alta» **2** y sus nombres; «● 2 por dar de alta» en Repartidores | `GET repartidores` | `repartidores[]` con `estado = "pendiente"`: cuántos y `nombre`. Hasta dos nombres; con más, «A, B y N más» |
| «Lavandería sin comisión que le aplique» **1** y su nombre | `GET comisiones` y `GET lavanderias` | `lavanderias[]` con `aplica = null` («null si no tiene propio y no hay global», `ComisionesController.php:51`): cuántas y `nombre`, hasta dos nombres, como los repartidores. `GET comisiones` trae todas, en cualquier estado (`ComisionesController.php:42`) y sin el estado; las dadas de baja se dejan fuera con el `estado` de `GET lavanderias`, por `id_publico`. Que `global` sea `null` no basta: con porcentajes propios, a todas les aplica uno |
| «Lavandería pendiente de alta» **1** y su nombre, «Por confirmar · DD-053» | `GET lavanderias` | `lavanderias[]` con `estado = "pendiente"`: cuántas y `nombre`. El alta espera DD-053 (E17) |
| «Pedido rechazado que sigue activo» **1**: B3V7N1QS · Plaza de prueba Durango, «Por confirmar · DD-103, DD-016» | `GET monitoreo` | `pedidos[]` con `estado.codigo = "rechazado"`: `folio`, `plaza`. «El rechazado sigue activo mientras DD-103 y DD-016 no digan qué pasa con él» (`MonitoreoController.php:92-93`) |
| «Ahora»: Confirmado 2, Aceptado 1, Recolectado 1, En proceso 2, Listo 1, En proceso de entrega 1; aparte, Rechazado 1 | `GET monitoreo` | `pedidos[].estado.nombre`, contados, en el orden de `estados_pedido` (ADR-0021). Un estado sin pedidos va con su raya y su 0 |
| «Por plaza»: Plaza de prueba Durango 5, Plaza de prueba Torreón 4 | `GET monitoreo` | `pedidos[].plaza`, contados. Es la misma lista dividida por plaza, no un filtro ni un indicador |
| «Todas las plazas · al día a las 10:42» | — | La hora del teléfono en que llegó la última respuesta |

### P7-06 · Lavanderías

| Lo que se ve | Ruta | Campo |
|---|---|---|
| «5 lavanderías en 2 plazas»; Pendiente 1, Suspendida 1, Activa 2, Dada de baja 1 | `GET lavanderias` | Cuántas trae `lavanderias`, cuántos `plaza.nombre` distintos y cuántas de cada `estado`. Son los valores de su campo `estado`, con el nombre de `InsigniaDeEstado`. No son F-I06 ni una proporción (DD-083) |
| Los grupos Pendientes, Suspendidas, Activas y Dadas de baja | `GET lavanderias` | `estado`. La ruta las da por nombre (`LavanderiasController.php:97`); la pantalla las agrupa, y dentro de cada grupo quedan por nombre |
| Cada fila: nombre, insignia y plaza | `GET lavanderias` | `nombre`, `estado`, `plaza.nombre` |
| «Calificación: 4.8 de 5», «Sin calificaciones» | `GET indicadores/socios` (F-I07) | `calificacion_por_lavanderia.lavanderias[]` por `id_publico`: `promedio`, o `null`. El ranking trae toda lavandería que no se borró, también la de baja (`RankingDeLavanderias.php:15-16` y `:40`; la baja no borra la fila, `EstadoDeLaLavanderia.php:43`). Sin el semáforo en la lista. Si la consulta falla, las filas van sin esa línea y la lista sigue |
| «Dar de alta una lavandería · Por confirmar · DD-053 · La lista y las fichas no ofrecen el alta.» | — | E17, con el texto de la 06 |

### P7-07 · Ficha de la lavandería

| Lo que se ve | Ruta | Campo |
|---|---|---|
| La foto principal y «1 de 3 fotos» | `GET lavanderias/{id}` | `foto.url`; cuántas trae `fotos` |
| Nombre, insignia, plaza, dirección, servicios con «$ — por kilo», ventanas, descripción y fotos | `GET lavanderias/{id}` | Los de la 07: `nombre`, `estado`, `plaza.nombre`, `direccion`, `servicios[]`, `ventanas[]` (`dia_semana`, `hora_inicio`, `hora_fin`), `descripcion`, `fotos[]` |
| Calificación «4.8 de 5», «● Verde», «lugar 1» | `GET indicadores/socios` (F-I07) | Su fila del ranking por `id_publico`: `promedio`, `semaforo_texto`, `lugar` |
| «Cortes del semáforo · Por confirmar · DD-114» | — | El mismo criterio de la 46: donde sale el semáforo, sale su marca |
| Comisión «Propio», «— % · le aplica el propio» | `GET comisiones` | Su fila por `id_publico`: `aplica.origen = "propio"`. El porcentaje va sin número, como en la 28 |
| Editar, Suspender y Dar de baja; «Por confirmar · DD-104» | `GET lavanderias/{id}` | `transiciones`, como en la 07 |

### P7-08 · Repartidores

| Lo que se ve | Ruta | Campo |
|---|---|---|
| «7 repartidores»; Pendiente 2, Activo 3, Suspendido 1, Dado de baja 1 | `GET repartidores` | Cuántos trae `repartidores` y cuántos de cada `estado` |
| «Por dar de alta», «Sin plaza» | `GET repartidores` | `estado = "pendiente"`, `plaza = null`. La ruta los da del más nuevo al más viejo, y la pantalla los ordena por estado, con los pendientes primero (`RepartidoresController.php:79-80`) |
| «Revisar y dar de alta» | — | Abre la ficha del pendiente (15), donde se elige la plaza (E20). No da de alta desde la lista |
| «La validación de sus datos ocurre fuera de la plataforma.» | — | El texto de la 15 (Módulo C #1: «El alta, validación y autorización del repartidor corresponden a EL CLIENTE», `NSV-2026-001-v8.pdf:18`) |
| «6 entregas en lo que va de noviembre» | `GET indicadores/socios` (F-I08) | `entregas_por_repartidor.repartidores[]` por `id_publico`: `entregas`, con el rango por omisión (el mes en curso hasta hoy). Si el repartidor no viene o la consulta falla, la fila va sin esa línea |

### P7-09 · Ingresos

| Lo que se ve | Ruta | Campo |
|---|---|---|
| «Del 01/11/2026 al 26/11/2026, por día» y «Cambiar» | `GET ingresos` | `rango.descripcion`. «Cambiar» abre la hoja del rango de la Propuesta 6 |
| «Al día a las 10:42. Esta pantalla no se pone al día sola.» | — | La hora del teléfono. La pantalla no se consulta sola (`IngresosController.php`, al final del contrato) |
| **$7,750.00**, «31 pagos confirmados por la pasarela» | `GET ingresos` | `total.ingresos_texto`, `total.pagos` |
| «Reembolsos y ajustes · Por confirmar · DD-012, DD-016»; «Comisiones del periodo · Por confirmar · DD-020» | — | E39 y E40; no vienen en la respuesta |
| «Cada día»: periodo, barra, pagos, ingresos; «hoy, en curso» | `GET ingresos` | `periodos[]`: `periodo`, `ingresos` (el largo de la barra), `pagos`, `ingresos_texto`. Van del más reciente al más antiguo, también los días sin pagos, con su raya y «$0.00» |
| «Descargar» | `POST descargas` | Como la 51 |

### P7-10 · Monitoreo

| Lo que se ve | Ruta | Campo |
|---|---|---|
| **9** pedidos activos, «Todas las plazas · se pone al día cada 30 s» | `GET monitoreo` | Cuántos trae `pedidos`; el texto de `resumenDelMonitoreo()` y, tras la cifra, el de `pedidosActivos()` (`movil/src/administracion/monitoreo/textos.ts:53-61`) |
| Por estado y por plaza | `GET monitoreo` | Como en «Ahora» del tablero |
| El mapa con R y E | `GET monitoreo` | `marcadores[]`: `tipo`, `latitud`, `longitud`, como la 25 |
| El horario: hora, folio, insignia, plaza | `GET monitoreo` | `pedidos[]` en el orden de la respuesta (de la recolección más próxima a la más lejana): `ventana.hora_inicio`, `ventana.hora_fin`, `folio`, `estado`, `plaza`; un encabezado por `ventana.fecha` |
| «Ahora · 10:42» | — | La hora del teléfono: la línea va entre el último pedido cuya ventana ya empezó y el primero que no |
| «Qué pasa con él: Por confirmar · DD-103, DD-016» | `GET monitoreo` | En el pedido con `estado.codigo = "rechazado"` |

## Lo que el tablero no muestra, y por qué

- **El número de usuarios activos (F-I03):**
  - **Lo que hay hoy:** nada escribe en `actividad_usuarios`. Solo la lee `App\Indicadores\UsuariosActivos`
    (`UsuariosActivos.php:13`), y `config/app.php:89` dice «cuando DD-111 diga qué la escribe». En producción, la ruta
    daría 0.
  - **Lo que hace el tablero:** pone la tarjeta sin cifra, con su marca, y no consulta `indicadores/usuarios`.
  - **Lo que pide:** ver «Lo que queda abierto», punto 2.
- **El monto promedio (F-I05):** está en Indicadores › Usuarios (45) con su marca DD-012. En el tablero alargaba el
  inicio y repetía esa pantalla.
- **Los ingresos por día:** están en P7-09. En el inicio, las 26 barras medían unos 8 pt y repetían la tarjeta de
  Ingresos.
- **Lavanderías activas frente a registradas (F-I06):** espera DD-083. Ninguna pantalla pone activas frente al total
  como proporción. Los conteos por estado de P7-06 son de su campo `estado`.
- **Comisiones por socio y en total (F-I10):** esperan DD-020 y DD-013.
- **Que falte el porcentaje global:** el Módulo D #5 dice «por socio o global», y EL CLIENTE puede usar solo porcentajes
  propios. Lo que el tablero avisa es que a una lavandería no le aplique ninguno.
- **Pedidos por estado del rango (F-I02):** sus «activos» son del rango y no coinciden con los activos de ahora. Se
  quedan en Indicadores (43).
- **La última conciliación:** la conciliación solo tiene `POST conciliaciones`, que lee la pasarela, y ninguna ruta
  dice cuándo se concilió. Pedirla sería una ruta nueva.
- **Descargas por revisar:** `GET descargas` no tiene un estado de «ya se bajó». Una descarga lista seguiría marcada
  sus 7 días de vida (`DescargasController.php`).
- **Una lavandería suspendida como pendiente:** suspenderla es una decisión de la propia administración y no pide nada.
  Se queda en su grupo de P7-06.
- **Usuarios bloqueados o el total de cuentas:** `GET usuarios` no filtra por estado, y «usuarios activos» del Módulo
  D #3 espera DD-111.
- **Dónde va cada repartidor:** fuera del contrato (DD-077).
- **El semáforo en el inicio:** sus cortes son de EL CLIENTE (DD-114). Solo sale en la ficha (P7-07) y en Indicadores
  (46), siempre con su marca.
- **Un filtro por plaza:** fuera del contrato, como dice `IndicadoresController.php`. «Por plaza» divide la lista de
  pedidos activos y no filtra nada.

## Piezas nuevas que pide a la app

Todas se arman con vistas de React Native y los tokens, sin librería nueva (ADR-0022, alternativa 5, y «No entra ninguna
librería nueva», `ADR-0022-administracion-en-la-app.md:385`; ADR-0013). Ninguna usa íconos: la app no tiene librería de
íconos ni `react-native-svg` (`ADR-0022-administracion-en-la-app.md:80`). Las flechas son «‹» y «›», como `Encabezado`
(`movil/src/piezas/Encabezado.tsx:6`) y `FilaDeLavanderia`; «›» va a 24, `tipografia.escala.titulo`, como la de
`FilaDeLavanderia` (`movil/src/administracion/lavanderias/FilaDeLavanderia.tsx:97-100`). Ningún color de la interfaz sale
de fuera de `theme.ts`: texto, fondos y bordes son tokens tal cual, sin opacidad. Solo el dibujo del mapa y el relleno de
las fotos llevan otros colores, porque en la app ahí van `react-native-maps` y la imagen. Cada cifra va también en texto
o en el anuncio del lector de pantalla.

| Pieza | Qué es | Dónde | Se arma con |
|---|---|---|---|
| `EncabezadoDelTablero` | El título, «Todas las plazas · al día a las HH:MM» (o el giro con «Consultando todas las plazas…») y «Actualizar», deshabilitado mientras consulta | P7-01 a P7-05 | `Titulo`, `Boton` secundario |
| `TarjetaDeCifra` | Etiqueta con «›», cifra grande y detalle. Si hace falta, lleva `ComparacionDePeriodos` o la marca. Tiene dos anchos, media y ancha, y cuatro estados: con cifra, cargando (`Esqueleto`), error («No se pudo cargar esta cifra.» e «Intentar de nuevo») y cifra vieja («Sin poner al día desde las HH:MM», en ámbar). La ancha pone la cifra en un renglón que se encoge (`numberOfLines` 1 con `adjustsFontSizeToFit`). Sin «›», no se toca. No es `TarjetaDeCifras`, que es una lista de renglones | P7-01 a P7-05, P7-07 | Los tokens, `MarcaPorConfirmar` |
| `ComparacionDePeriodos` | Dos barras con su periodo y su cifra. La del periodo en curso va sin relleno (solo el borde del color de acción), sin borde punteado, que en Android falla. Sin diferencia ni porcentaje | P7-01 | Vistas |
| `ListaParaAtender` y `FilaParaAtender` | El cuadro con la cuenta (lleno si se resuelve, con borde ámbar si espera una DD, con borde de error si falló), título, detalle, la marca y «›». Lleva el subencabezado «Esperan una decisión». La fila de error lleva «Intentar de nuevo»; sin nada, «Nada que atender por ahora» | P7-01 a P7-05 | `MarcaPorConfirmar` |
| `MosaicoDeSecciones` | Dos columnas de tarjetas de texto de al menos 76 pt, con «›». Hay un renglón de estado solo donde E03 pide un conteo: el punto y el texto, «2 por dar de alta» o «9 activos», nunca un número suelto | P7-01 a P7-05 | `Pressable` y los tokens |
| `BarrasHorizontales` | Un renglón por cosa: nombre, barra de un solo color y cifra; una raya si es 0. Tiene tres variantes: una fila aparte bajo una línea (Rechazado, en neutro), la barra sin relleno del periodo en curso y la de cuatro columnas de Ingresos (periodo, barra, pagos e ingresos) | P7-01, P7-09, P7-10 | Vistas |
| `Esqueleto` | Bloques del color hundido, sin animación (respeta el movimiento reducido), con un texto para el lector de pantalla: «Cargando ingresos…». En «Para atender», un renglón en cada bloque, con el giro y su texto a la vista: «Revisando las comisiones…» arriba y «Revisando las lavanderías…» bajo «Esperan una decisión» | P7-02 | `superficie_hundida` |
| `ResumenPorEstado` | El total y una `InsigniaDeEstado` con su cuenta por estado | P7-06, P7-08 | `InsigniaDeEstado` |
| `TituloDeGrupo` | El título del grupo con su cuenta en una píldora | P7-06, P7-08 | `TituloDeSeccion` |
| `TarjetaDePendiente` | Borde ámbar a la izquierda, nombre, insignia y un botón secundario | P7-08 | Los tokens, `Boton` |
| `FotoPrincipal` | La foto arriba de la ficha con «1 de N fotos» en un letrero de `superficie`, con `texto` y borde `borde` | P7-07 | `Image` |
| `DiasDeLaSemana` | Siete días: los que tienen ventanas, llenos del color de acción; los que no, con borde | P7-07 | Vistas |
| `FilaDelHorario` y `LineaDeAhora` | La hora a la izquierda y el folio, su insignia y su plaza a la derecha; la línea «Ahora · HH:MM» | P7-10 | `InsigniaDeEstado` |

**Se reutilizan:**

- `Pantalla`, `Encabezado`, `Titulo`, `TituloDeSeccion`, `Boton`, `Enlace` y `CampoDeTexto`;
- `InsigniaDeEstado` con `colorDelEstadoOperativo()`, `MarcaPorConfirmar` y `MensajeDeError`;
- `TarjetaDelRango` y `HojaDelRango`, `MapaDelMonitoreo`, `FilaDeLavanderia` (con una línea más), `CerrarSesion` y
  `useConsultaPeriodica`.

**Textos nuevos de la app:** «Actualizar», «Todas las plazas · al día a las HH:MM», «Consultando todas las plazas…»,
«Pedidos activos», «Ahora, en todas las plazas», «Se pone al día cada 30 s», «Sin poner al día desde las HH:MM»,
«Pedidos», «Noviembre, hasta hoy», «Ingresos», «Usuarios activos», «Sin cifra hasta que se defina qué actividad
cuenta.», «Para atender», «Repartidores por dar de alta», «Lavandería sin comisión que le aplique», «Esperan una decisión», «Lavandería pendiente de alta», «Pedido rechazado que
sigue activo», «Nada que atender por ahora», «No se pudo cargar esta cifra.», «No se pudieron revisar las comisiones»,
«No se pudieron revisar los pedidos activos», «Sin los pedidos activos: no se revisaron los rechazados.», «Revisando las
comisiones…», «Revisando las lavanderías…», «2 por dar de alta», «9 activos», «Ahora», «Ver el mapa», «Pedidos activos por estado», «Por
plaza», «Calificación: N de 5», «Sin calificaciones», «Cortes del semáforo», «Por dar de alta», «Revisar y dar de alta»,
«N entregas en lo que va de noviembre», «Lo que todavía no entra en estas cifras», «Cada día», «hoy, en curso», «Por
estado», «Recolecciones», «Ahora · HH:MM», «Qué pasa con él:» y, en el anuncio de «Cada día», «N pagos».

Los que llevan una cuenta cambian con ella: «1 pago» y «N pagos»; «1 entrega» y «N entregas»; «Lavandería sin comisión
que le aplique» y «Lavanderías sin comisión que les aplique»; «Repartidor por dar de alta» y «Repartidores por dar de
alta»; «1 activo» y «N activos».

Ninguno trae el nombre del producto ni el dominio (E03; `CLAUDE.md` §5). Los mensajes de error son los de la app («Algo
salió mal. Intenta de nuevo.», `movil/src/acceso/mensajes.ts`).

## Injertos

### Los que entraron

| Injerto | De | Lo pidieron | Dónde |
|---|---|---|---|
| El encabezado con «Actualizar» (deshabilitado mientras consulta) y «al día a las HH:MM»; el título «Administración» con `Titulo`, sin logotipo ni «Tablero» | operación | contrato y uso | P7-01 a P7-05 |
| El renglón «Sin los pedidos activos: no se revisaron los rechazados.» cuando falla `GET monitoreo` | operación | contrato y uso | P7-03 |
| El mosaico solo de texto, con «›» y sin íconos | operación y negocio | contrato, uso y técnico | P7-01 a P7-05 |
| El periodo en curso marcado («Noviembre, hasta hoy» y la barra sin relleno; «hoy, en curso» en Ingresos), sin color de juicio | negocio | contrato, uso y técnico | P7-01, P7-09 |
| El `Esqueleto` sin animación, con su texto para el lector de pantalla | negocio | contrato | P7-02 |
| Los dos grupos de E03 en el mosaico, «Gestión» y «Estado del negocio» | negocio | contrato | P7-01 a P7-05 |
| «Lo que el tablero no muestra, y por qué» | operación | contrato | Esta nota |
| Los folios con el alfabeto del folio (W9C4D7PK y T7Q4K9ZE) y la lavandería de baja en el ranking, con «Sin calificaciones» | operación | contrato, uso y técnico | P7-06, P7-10 |
| La cifra de Ingresos en un renglón que se encoge, en una tarjeta ancha | operación | uso | P7-01 |
| El conteo por plaza de los pedidos activos | negocio | uso | P7-01, P7-10 |
| El monitoreo como horario en una sola tarjeta, con la línea «Ahora · 10:42» y un encabezado por fecha | operación | uso | P7-10 |
| Ingresos legible en el teléfono: el total del periodo en grande y la cifra de cada día en texto; sin las 26 barras para tocar ni el globo | negocio y técnico | uso y técnico | P7-09 |
| La calificación en texto, sin estrella, y «Sin calificaciones» también en la de baja | operación | uso | P7-06 |
| «Para atender» con lo resoluble arriba y «Esperan una decisión» abajo; «Nada que atender por ahora»; el error de su fuente con «Intentar de nuevo» | evolución | técnico (para operación) | P7-01, P7-03, P7-05 |
| La cifra anterior con «Sin poner al día desde las HH:MM» cuando falla la consulta de cada 30 s; el error completo solo en la primera carga | evolución | técnico | P7-03, P7-04 |
| `BarrasPorEstado` de un solo color en el tablero y en el monitoreo, en lugar de puntos de color, que confunden Confirmado con En proceso | evolución | técnico | P7-01, P7-10 |
| Tarjetas del mosaico de al menos 76 pt, en dos columnas | negocio | técnico | P7-01 a P7-05 |
| `GET administracion/tablero` solo como alternativa descartada | evolución | técnico | «Lo que queda abierto» |
| «Revisar y dar de alta» abre la ficha; no da de alta desde la lista | evolución | técnico | P7-08 |
| Usuarios activos sin número y sin consulta, con su marca | — | técnico | P7-01 a P7-05 |

### Los que no entraron, y por qué

- **Jalar hacia abajo para actualizar** (contrato). El de uso pidió un «Actualizar» visible, porque el gesto no se
  descubre solo, y el técnico pidió quedarse con uno de los dos. Queda el botón. El gesto sería una propiedad nueva de
  `Pantalla` (`RefreshControl` de React Native, sin librería): ver «Lo que queda abierto».
- **El rechazado en el color de error** (técnico, para las barras). Los jueces de contrato y de uso lo señalaron como
  cambio de la paleta y como un juicio que espera DD-103. Va aparte, en neutro, y su insignia lleva el tono que ya le da
  la app.
- **La serie de 6 meses** de ingresos y pedidos (técnico). El de contrato la señaló como un rango nuevo que nadie
  decidió. El tablero usa el rango que la ruta da sin parámetros.
- **La tarjeta de monto promedio en Ingresos** (uso). Cruzaría F-I05 dentro de F-D06, una consulta que E37 no tiene, y
  el técnico pidió quitar lo que repite Indicadores.
- **Ingresos por semana** (uso, de negocio 07). La semana ajusta el rango al 26/10, y el total ya no sería el de la
  tarjeta. El mismo juez pidió que la tarjeta y la pantalla den el mismo total, así que P7-09 abre por día, con E37.
- **Los renglones de detalle de las demás secciones** (uso: «Falta la global», «5 · 1 pendiente») **y los subtítulos
  con la letra del contrato** (contrato, como opción).
  - Los renglones repiten «Para atender» y suman conteos que E03 no pide.
  - De los subtítulos, «Alta, baja, suspensión y edición» no cabe en la tarjeta, y el de Avisos adelantaría DD-113.
  - El mosaico queda con los nombres y los dos conteos de E03.
- **La marca en dos renglones** dentro de una media tarjeta (uso). Ninguna marca va en una media tarjeta: la de DD-111
  va en una tarjeta ancha, y la de DD-114, en un renglón bajo las dos tarjetas de la ficha.

## Fallas corregidas

1. **Íconos sin librería** (los tres jueces). Se quitaron todos, más de 25. Solo quedan «‹», «›», «%» y «!» como
   caracteres, el mapa (en la app, `react-native-maps`) y la foto.
2. **Logotipo y título «Tablero»** (contrato y uso). Ahora va «Administración» con `Titulo`, como E03, sin logotipo ni
   el nombre del producto.
3. **El token nuevo `accion_tenue`** (los tres). Ya no existe. La tarjeta de pedidos activos va como las demás; los
   cuadros de cuenta van llenos del color de acción, con texto blanco a 4.95:1, o con borde; los días, igual.
4. **«Rechazado» en rojo** (contrato y uso). Aparte, en neutro, y en el horario con el tono que ya le da
   `colorDelEstadoOperativo()`, con su marca DD-103, DD-016.
5. **Folios con L** (los tres). Ahora son W9C4D7PK y T7Q4K9ZE, con el alfabeto de `FolioDelPedido.php:19`, revisado por
   el generador.
6. **La lavandería de baja sin su línea** (los tres). Lleva «Sin calificaciones»: el ranking la incluye.
7. **«nov. 31 / oct. 24» sin aviso del mes en curso** (contrato y uso). Ahora dice «Noviembre, hasta hoy», y la barra va
   sin relleno.
8. **La ruta `GET administracion/tablero`** (contrato y técnico). Ya no es opción: seis consultas a rutas que existen.
9. **La consulta cada 30 s, sin escribir** (contrato y uso). Está escrita en «Cuándo consulta» y en «Lo que queda
   abierto».
10. **«Para atender 4» contaba lo que no se resuelve** (uso). El título va sin cuenta.
11. **El tablero de casi tres pantallas** (uso). Salieron «Ingresos por día» y el monto promedio, y «Ahora» se compactó:
    mide 2154 pt, unas 2.6 pantallas, con lo que importa en la primera.
12. **Dos totales distintos para «lo mismo»** (uso y técnico). La tarjeta y P7-09 usan el mismo rango.
13. **La gráfica de 26 barras para tocar, de 12 pt** (técnico). Ya no hay nada que tocar en las barras. Cada cifra va en
    texto en «Cada día».
14. **El semáforo con criterios distintos** (uso). Donde sale, sale con su marca (P7-07, como la 46). En las listas no
    sale.
15. **La regla de muchos nombres** (uso). Hasta dos; con más, «A, B y N más».
16. **«Activas» que podía leerse como F-I06** (contrato). Los resúmenes ponen el nombre del estado de la insignia
    («Activa 2»), no «lavanderías activas».
17. **Tamaños de letra fuera de la escala.** Todos están en la escala de `tokens.json` (14, 16, 18, 20, 24, 30 y 36),
    también «›» y «‹». Lo revisa el script.

### Las que señaló la verificación

18. **El renglón «Sin porcentaje global de comisión»** (importante). Salía con `global = null`, aunque el contrato pide
    «por socio o global» y ni E32 ni `ComisionesController` piden un global: con solo porcentajes propios, el tablero
    habría tenido para siempre una alerta falsa. Ahora cuenta las lavanderías a las que no les aplica ninguna
    (`aplica = null`), sin las de baja, con la misma regla de la 28 («no le aplica ninguno: falta el global»). Cambió
    en P7-01, P7-03 y P7-04, en la condición de P7-05 y en esta nota.
19. **«›» a 28** (menor). Iba fuera de la escala, y el script no la medía. Ahora va a 24, como `FilaDeLavanderia`, y el
    script mide todas las letras, también las flechas.
20. **«1 de 3 fotos» en `rgba(23,28,33,.82)`** (menor). Era `neutro.900` con opacidad, un color que no está declarado.
    Ahora va en `superficie` con `texto` y borde, tokens tal cual. La línea entre los días de «Cada día» (`#EFEFF1`)
    tampoco era un token: ahora es `borde`. El script revisa que todo color de la interfaz sea un token.
21. **El anuncio de «Cada día»** (menor). Decía «1 pagos» y leía los días del más antiguo al más reciente. Ahora dice
    «1 pago» y va en el orden de la vista, del más reciente al más antiguo.
22. **El esqueleto de P7-02 en el bloque equivocado** (menor). «Revisando lavanderías y comisiones…» iba en lo que se
    resuelve, y la lavandería pendiente salía después en «Esperan una decisión». Ahora hay uno en cada bloque, donde va a
    quedar su renglón.
23. **«noviembre» y «Noviembre»** (menor). Las dos tarjetas dicen «Noviembre, hasta hoy».
24. **Las secciones que siguen igual, sin decir por qué** (recomendado). «Las pantallas de la Propuesta 6 que siguen
    igual» dice ahora, una por una, por qué Usuarios, Conciliación, Avisos y Descargas se quedan igual y qué piezas toma
    Comisiones.

## Datos de prueba

- **Hoy:** el jueves 26/11/2026 a las 10:42. El mes en curso va del 01/11/2026 al 26/11/2026.
- **Las cifras cuadran entre pantallas:**
  - 31 pagos de $250.00 suman $7,750.00, en la tarjeta de Ingresos y en P7-09.
  - Hubo 31 pedidos en noviembre. De ellos, 9 siguen activos (tablero, «Ahora» y P7-10) y 22 se entregaron, que son las
    6 + 5 + 2 + 9 entregas de P7-08.
- **Los nombres** son los de la Propuesta 6: las cinco lavanderías con sus plazas, los repartidores 1 a 5, más el 6 y
  el 7, activos, y las dos plazas de prueba.
- **Las calificaciones** son las de la 46 (4.8, 4.2 y 3.9). La pendiente y la de baja salen «Sin calificaciones».
- **Las comisiones:** no hay global, como en la 28. Tienen porcentaje propio, sin cifra, Durango Centro (P7-07), Durango
  Norte y la suspendida. Lavandería de prueba 1 no tiene, así que no le aplica ninguno, como en la 28: es la del renglón
  del tablero. La de baja tampoco tiene, pero no cuenta.
- **Los folios** son 7K2M9QXA y R6T3N8VB, de la Propuesta 6, y otros siete nuevos, todos con el alfabeto del folio.
- **Ningún precio ni porcentaje lleva cifra.** Cada pantalla dice al pie «Ejemplo para ilustrar · datos de prueba».
- **No se comparan con los de la Propuesta 6**, que usaba otro rango y otras cantidades (por ejemplo, 13 pagos en la 31
  y la 48).

## Revisión hecha

- Un script, dentro de cada HTML, midió con Chrome sin ventana:
  - que nada se salga de los 390 de ancho ni quede cortado;
  - que cada enlace y botón mida 44 pt o más y tenga destino;
  - que toda letra esté en la escala de `tokens.json`, también «›» y «‹»;
  - que todo color de texto, fondo y borde sea un token de `theme.ts`, fuera del dibujo del mapa y del relleno de las
    fotos.

  Las 10 pasan sin observaciones. Cada PNG se revisó a ojo.
- **Áreas táctiles:**
  - tarjetas de cifra de 112 pt o más;
  - filas de 64 o más y mosaico de 76;
  - botón principal de 52 y secundarios de 48;
  - «Actualizar», «Revisar y dar de alta», «Cambiar», «Ver el mapa» e «Intentar de nuevo» de 44;
  - regreso de 48.
- **Contraste**, con los pares ya medidos en `vault/design-system/design-system.md`:
  - blanco sobre acción, 4.95:1;
  - ámbar sobre blanco, 5.93:1;
  - información sobre blanco, 7.08:1;
  - error sobre blanco, para «No se pudo cargar esta cifra.»;
  - la barra sin relleno y la barra neutra sobre blanco, 4.95:1 y 4.64:1 (no son texto: piden 3:1).
- **Ningún dato depende solo del color:** cada barra lleva su nombre y su cifra, y cada insignia su texto.
- **El periodo en curso** se dice con palabras («hasta hoy», «hoy, en curso») además de la barra sin relleno.
- **Las gráficas y el mapa del mock** son HTML y SVG. En la app son vistas de React Native (ADR-0022, alternativa 5) y
  `react-native-maps` (ADR-0022, decisión 13).

## Lo que queda abierto (antes de construir)

Esto no lo decide la maqueta. Son líneas que hay que escribir en la spec o en el diseño, en la construcción.

1. **E03, design.md §5 y la decisión 11 de ADR-0022.** Hay que reescribirlos con el tablero: E03
   (`specs/administracion-en-la-app/spec.md:60-71`), la fila de `index.tsx` de design.md §5 (línea 438) y su párrafo de
   los conteos (456-461), y la decisión 11 (`ADR-0022-administracion-en-la-app.md:294`). Cambia esto:
   - el inicio pasa a ser el tablero de cuatro partes, con el mismo título y las secciones en el mismo orden;
   - «Cerrar sesión» pasa de fijo abajo al final del desplazamiento;
   - el inicio hace seis consultas, y el renglón de las comisiones cruza `GET comisiones` con el `estado` de
     `GET lavanderias`;
   - `GET monitoreo` se consulta cada 30 s, una excepción a «sin consulta periódica»;
   - cada parte falla por su cuenta, en lugar de «si una consulta falla su entrada va sin insignia»;
   - entra «Actualizar».
2. **DD-111 y el criterio A.4.3.**
   - **El problema:** el criterio de aceptación dice «Panel de administración muestra datos reales de pedidos y usuarios
     activos» (`NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.3`), y la mitad de «usuarios activos» depende de DD-111.
     Mientras nada escriba `actividad_usuarios`, la cifra sería 0.
   - **Lo que hay que decidir:**
     - qué escribe `actividad_usuarios` (DD-111: Arthur propone y EL CLIENTE confirma, vía Nadir);
     - si Indicadores › Usuarios (44) también va sin cifra, como F-I06, con `en_espera` en la respuesta, lo que cambia
       `IndicadoresController` y E53. Hoy dibuja la línea que daría la ruta.
3. **Las consultas cruzadas de las listas y la ficha:** la calificación (`indicadores/socios`) en P7-06 y P7-07, las
   entregas (`indicadores/socios`) en P7-08, la comisión (`comisiones`) en P7-07 y el estado (`lavanderias`) en
   Comisiones, para dejar fuera las de baja.
   - Cada una es una consulta más que E13, E19 y E32 no tienen. Necesitan su línea en E13, E19, E32 o design.md §4.
   - Son opcionales: si fallan, la fila va sin ese dato. Si no se aprueban, se quitan sin tocar lo demás.
4. **Agrupar por estado** las lavanderías (la ruta las da por nombre) y los repartidores pide una línea en E13 y E19.
   Poner primero, en Comisiones, las lavanderías a las que no les aplica ninguna pide la suya en E32.
5. **«Cada día» en Ingresos** sustituye la tabla de la 31 por `BarrasHorizontales` con los mismos periodos y la misma
   cifra en texto.
   - **Lo que hay que escribir:** la composición de F-D06 en design.md §4.
   - **Por qué no `GraficaDeBarras`:** con un mes por día se desplaza de lado (`movil/src/piezas/GraficaDeBarras.tsx`) y
     esconde la mayoría de los días.
   - **Con otra granularidad:** por semana o por mes, «Cada día» se llama como su periodo («Cada semana», «Cada mes»).
6. **Jalar hacia abajo para actualizar:** no entra. Si se quiere además de «Actualizar», es una propiedad nueva de
   `Pantalla` con el `RefreshControl` de React Native, sin librería, y su línea en design.md.
7. **El tono de «Rechazado»:** se queda como lo da la app hoy, el de acción. Darle uno propio es una adenda de la paleta
   de estados (ADR-0021), no de esta maqueta. Mientras DD-103 esté abierta, no va en el color de error.
8. **Errores de datos de la Propuesta 6 que siguen allá:**
   - el folio W9C4D7PL (con L) de la 25 y la 26;
   - la lavandería de baja que falta en el ranking de la 46.

   P7-10 y P7-06 lo corrigen. La 26 y la 46 no se tocan, porque son maquetas y no cambian el código. Si se regenera la
   Propuesta 6, se corrigen allá.
9. **`GET administracion/tablero`:** descartada, porque sería una ruta nueva. Solo vuelve si las seis consultas resultan
   lentas en un teléfono real, con su línea en design.md y las mismas clases de dominio.
10. **«Por plaza»** cuenta las filas de `GET monitoreo` por `plaza`. No es un indicador ni un filtro. Si en la
    construcción se lee como métrica nueva, se quita sin tocar lo demás.

## Archivos

- **En esta carpeta:** un HTML por pantalla (10), su PNG, siete capturas completas, `index.html` y esta nota.
- **Fuera del repositorio:** el generador (Python), en el scratchpad de la sesión (`gen-p7-final/`), como el de la
  Propuesta 6.
