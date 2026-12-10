---
estado: vigente
grado: B
fuente: auditoría de solo lectura de movil/ y servidor/ de la rama fix/auditoria-y-fotos en a6f85a7, pedida por Arthur el 2026-12-09 (C-271) con los principios de la skill ub-mode; cada hallazgo con su ruta:línea en esa rama; lo que se supone del comportamiento de Conekta es una hipótesis por comprobar en su sandbox, no un dato
fecha: 2026-12-09
dueño: Arthur Naranjo
---
# Auditoría con ub-mode (2026-12-09)

Arthur pidió: "el /ub-mode que haga una auditoria" (C-271). `ub-mode` es la skill de principios de Robert C. Martin que
se agregó ese día ([[equipo-de-agentes]]).

**Esta auditoría no repite [[auditoria-de-la-app-2026-12-07]].** Aquella miró el producto: flujos, toques y contrato.
Esta mira la estructura del código. Cuando un hallazgo de aquí explica la causa de uno de allá, lo nombra (A5, A6, M5).

**Cómo se hizo.** Cinco agentes revisaron en paralelo `movil/` y `servidor/` de `fix/auditoria-y-fotos` (a6f85a7),
cada uno con un grupo de principios:
1. medición: Crapper, Dryer y Mutator;
2. dominio, entradas y tipos;
3. idempotencia y estado compartido;
4. pruebas;
5. una decisión en un lugar, restar antes de sumar y causas raíz.

"Confirmado" quiere decir que se vio en el código; "probable", que el camino existe pero no se comprobó. Los números de
hallazgo son de esta auditoría: la letra dice el frente.

## Lo que más vale la pena

**En resumen:** el código está sano en lo grande. Tiene un solo escritor por cosa, los permisos en un solo lugar, el
dinero sin flotantes, 95 % de cobertura en la app y ningún método del servidor con complejidad de 20 o más. Lo que falla
está en las costuras: entre la app y el servidor, entre la plataforma y Conekta, y en reglas escritas dos veces que ya
empezaron a separarse.

Ordenado por lo que cuesta no hacerlo:

| # | Qué | Hallazgos | Por qué ahora |
|---|---|---|---|
| 1 | Que un cobro pagado y vencido no cree otra orden, y que el aviso encuentre su cobro | I1 | Doble cargo. Latente hasta que DD-012 fije el monto; hay que arreglarlo antes de que el cobro exista |
| 2 | Que la respuesta tardía de "Confirmar y pagar" no escriba sobre un borrador que ya cambió | I2 | Se puede pagar un pedido con otra ventana u otra dirección |
| 3 | Comparar con el servidor real las respuestas simuladas de los módulos A, B y C y del pago | P1, U4 | Hoy un cambio de forma en el servidor rompe la app y las pruebas siguen en verde; ya hay una diferencia |
| 4 | Capturas del sandbox de Conekta y una prueba de humo antes de lanzar | P2, P3 | Con Conekta real ningún pago confirmaría un pedido, y la suite no lo nota |
| 5 | Una sola regla para la baja y la suspensión de los socios | U1, D6 | Ya no coinciden; es la causa de M5 (DD-104) |
| 6 | Que PHPStan corra de verdad en la CI | T1 | Es barato, y hoy la CI se lo salta sin avisar |
| 7 | Una sola definición tipada de los estados del pedido | D3, D4, U3, T2, T3 | Antes de construir "cancelado" (A5); hoy tocaría unos 16 lugares |
| 8 | Que un oyente que falla después del commit no borre las fotos ni pierda el correo | I3, I7 | Se pierde evidencia de un cambio que sí quedó |
| 9 | Probar el conteo de fotos y los errores del registro de lavanderías | X1, X2 | Medido: la mitad de las mutaciones sobrevive |
| 10 | Que el cliente de la API no convierta cualquier error en "sin conexión" | F1 | Ya escondió un defecto real |

Lo de "antes de construir": D2 e I10 (el índice de la asignación aceptada) van antes de A6, e I11 (reembolsos
idempotentes) antes de A4 y A5.

R1 (el horario como franjas en vez de filas de una hora) es el cambio que más código quitaría, y también el más
grande.

## 1. Medición (Crapper, Dryer, Mutator)

**Qué se pudo medir.** Las tres herramientas leen TypeScript y no PHP. En `movil/` se midieron CRAP, duplicados y
mutaciones. En `servidor/` solo la complejidad ciclomática: no hay pcov ni xdebug, así que no hay cobertura de PHP, y
la complejidad es el piso del CRAP (todo método con CC ≥ 10 tiene CRAP ≥ 10, tenga las pruebas que tenga).

**Ajustes para correrlas en Windows,** fuera del repo y sin modificar las herramientas:
- `tree-sitter-language-pack` fijado en `<2`, porque la 2.1.0 ya no trae la función que usan las tres;
- un envoltorio de mutator que copia archivos en vez de crear enlaces simbólicos (esta cuenta no puede crearlos) y
  detiene los procesos con `taskkill`.

**Comandos y tiempos:**

| Paso | Cómo | Tiempo |
|---|---|---|
| Cobertura de la app | `npx jest --coverage --coverageReporters=lcovonly` en `movil/`: 110 suites, 2,424 pruebas, todas pasan; 95.2 % de sentencias y 87.7 % de ramas | 412 s |
| CRAP | `python -m crapper --use-existing-coverage src app` en `movil/` | 19 s |
| Duplicados | `python -m dryer --threshold 0.8 src app` en `movil/` | 21 s |
| Mutaciones | mutator archivo por archivo, solo con las pruebas de cada uno | 6 a 11 min por archivo |
| Complejidad del servidor | un script con el `nikic/php-parser` que ya está en `servidor/vendor`, verificado a mano contra 2 métodos | 7 s |

### CRAP de la app

**996 funciones: 89 con CRAP ≥ 10 y 3 con CRAP ≥ 30.** En 79 de esas 89 la causa es la complejidad (CC ≥ 10), no la
falta de pruebas: para ellas, más pruebas no bajan el número, hay que partirlas. Solo 2 funciones están al 0 % de
cobertura, y las dos son código muerto (X7). Tres valores se comprobaron a mano y coinciden.

| Función | Evidencia | CC | Cobertura | CRAP |
|---|---|---|---|---|
| `PantallaDeDireccionNueva` | `movil/app/pedido/direccion-nueva.tsx:133` | 56 | 93.1 % | 57.0 |
| `PedirDescarga` | `movil/src/administracion/descargas/PedirDescarga.tsx:80` | 34 | 91.4 % | 34.7 |
| `erroresDelEnvio` | `movil/src/alta-lavanderias/formulario.ts:370` | 27 | 81.8 % | 31.4 |
| `Pestanas` | `movil/src/piezas/Pestanas.tsx:77` | 28 | 90.4 % | 28.7 |
| `TarjetaDeCifra` | `movil/src/piezas/TarjetaDeCifra.tsx:120` | 28 | 100 % | 28.0 |
| `mensajeDeLosIndicadores` | `movil/src/administracion/indicadores/textos.ts:211` | 6 | 16.7 % | 26.8 |
| `PasoDeFechaYHora` | `movil/app/pedido/fecha-y-hora.tsx:49` | 26 | 97.1 % | 26.0 |
| `FormularioDeLaLavanderia` | `movil/src/alta-lavanderias/FormularioDeLaLavanderia.tsx:99` | 26 | 95.8 % | 26.0 |
| `PasoDeLaDireccion` | `movil/app/pedido/direccion.tsx:67` | 25 | 97.6 % | 25.0 |
| `leerLavanderiaDelSocio` | `movil/src/alta-lavanderias/api.ts:262` | 20 | 81.5 % | 22.5 |
| `PerfilYHorarios` | `movil/app/lavanderia/perfil.tsx:54` | 20 | 82.4 % | 22.2 |
| `useComisiones` | `movil/src/administracion/comisiones/useComisiones.ts:134` | 20 | 83.3 % | 21.9 |
| `ProveedorDeSesion` | `movil/src/sesion/ProveedorDeSesion.tsx:126` | 21 | 96.9 % | 21.0 |
| `mensajeGeneral` | `movil/src/acceso/mensajes.ts:23` | 13 | 64.7 % | 20.4 |

crapper suma a cada componente sus callbacks y los `&&`, `?.` y ternarios del JSX, así que los componentes grandes salen
altos aunque cada pieza sea simple.

### Duplicados de la app (umbral 0.80)

**72 pares, que se reducen a 8 patrones:**

| Patrón | Pares | Ejemplo |
|---|---|---|
| Lectores del contrato `{codigo, nombre}` y parecidos | 22 | `leerEstado` y `leerPaso` idénticos (1.00) en `movil/src/pedidos-lavanderia/api.ts:182,191` y `movil/src/repartidor/api.ts:491,505` |
| "Consultar la lista y validar cada fila" | 15 | idénticos en `movil/src/alta-lavanderias/api.ts:119`, `movil/src/historial-lavanderia/api.ts:55` y `movil/src/pedidos-lavanderia/api.ts:65` |
| El mensaje según el motivo de la falla | 10 | `mensajeGeneral` copiado 5 veces, de `movil/src/pedidos-lavanderia/useRechazo.ts:59` a `movil/src/repartidor/useRecoleccionDelRepartidor.ts:38`; `movil/src/administracion/avisos/textos.ts:86` idéntico a `movil/src/administracion/reportes-financieros/textos.ts:121` |
| Pantallas y hooks gemelos de lavandería y repartidor | 6 | `movil/app/lavanderia/_layout.tsx:31` idéntico a `movil/app/repartidor/_layout.tsx:30` |
| Suscribir y desuscribir escuchas | 5 | `movil/src/avisos/cambiosDeEstado.ts:14` y `movil/src/configuracion/api.ts:52` |
| Utilidades repetidas | 7 | la fecha DD/MM/AAAA tres veces, en `movil/src/administracion/descargas/textos.ts:106` y otras dos |
| `useContext` con su guarda | 3 | es el idioma de React; no vale unirlos |
| Pares simétricos de una línea | 4 | poco valor |

### Mutaciones de la app (5 archivos)

| Archivo | Sitios | Muertos | Sobreviven | Sin cubrir |
|---|---|---|---|---|
| `movil/src/administracion/comisiones/sinComision.ts` | 5 | 5 | 0 | 0 |
| `movil/src/estados/seguimiento.ts` | 12 | 11 | 1 | 0 |
| `movil/src/agenda/fechas.ts` | 8 | 8 | 0 | 0 |
| `movil/src/estados/fotosDeEvidencia.ts` | 24 | 11 | **11** | 2 |
| `movil/src/alta-lavanderias/formulario.ts`, líneas 370 a 415 | 28 | 15 | **12** | 1 |

"Sobrevive" quiere decir que sobrevive a las pruebas elegidas para ese archivo, no a toda la suite. Algunos
sobrevivientes de `??` a `||` y de `?.` quitado pueden ser equivalentes.

### Complejidad del servidor

**1,319 métodos con cuerpo en 383 archivos: 81 con CC ≥ 5, 17 con CC ≥ 10 y ninguno con CC ≥ 20.** Los más altos:

| Método | Evidencia | CC |
|---|---|---|
| `PasarelaConekta::movimientoDe` | `servidor/app/Cobro/PasarelaConekta.php:206` | 19 |
| `PasarelaConekta::pagosDelPeriodo` | `servidor/app/Cobro/PasarelaConekta.php:164` | 16 |
| `RevisorDeEsquema::revisarTabla` | `servidor/app/Esquema/RevisorDeEsquema.php:145` | 16 |
| `CuentaDeServicio::desdeLaConfiguracion` | `servidor/app/Avisos/Fcm/CuentaDeServicio.php:28` | 15 |
| `VerificadorDeGoogle::verificar` | `servidor/app/Acceso/Google/VerificadorDeGoogle.php:55` | 14 |
| `CargaDelCatalogo::leer` | `servidor/app/Direcciones/CargaDelCatalogo.php:145` | 14 |
| `PreguntasFrecuentes::todas` | `servidor/app/Landing/PreguntasFrecuentes.php:27` | 13 |
| `EditLavanderia::enLaFormaDelRegistro` | `servidor/app/Filament/Resources/Lavanderias/Pages/EditLavanderia.php:188` | 11 |
| `EdicionDeLavanderia::editar` | `servidor/app/Lavanderias/EdicionDeLavanderia.php:96` | 10 |
| `CambioDeEstado::cambiar` | `servidor/app/Pedidos/CambioDeEstado.php:240` | 10 |

**Duplicados del servidor, vistos a mano:**
- `PasarelaConekta::traducir` y `PasarelaSimulada::traducir` tienen la misma forma.
- El idioma `is_string($x['k'] ?? null) ? … : …` aparece 14 veces en 7 archivos, sobre todo en los métodos más
  complejos.

### Hallazgos de la medición

| # | Hallazgo | Evidencia | Medido o visto | Sev. | Arreglo más pequeño |
|---|---|---|---|---|---|
| X1 | El conteo de fotos que pide cada paso está mal probado: sobreviven 11 de 24 mutaciones (`esConteo`, al 20 %). Ninguna prueba manda un mínimo de 0, un negativo, un decimal, un máximo menor que el mínimo ni un mínimo igual al máximo | `movil/src/estados/fotosDeEvidencia.ts:29-58,82` | Medido | media | Una prueba de tabla para `leerFotosDelPaso` y `errorDeLasFotos` |
| X2 | `erroresDelEnvio` tiene CRAP 31.4 y sobreviven 12 de 28 mutaciones. Nunca se prueba el 409 sin mensaje ni el 422 sin ningún campo reconocible | `movil/src/alta-lavanderias/formulario.ts:370,412` | Medido | media | Sacar la clasificación de cada clave a una función pura y probar esos dos casos |
| X3 | `PantallaDeDireccionNueva` tiene CC 56 en 270 líneas | `movil/app/pedido/direccion-nueva.tsx:133` | Medido | media | Partirla: los campos de colonia y municipio a componentes, y guardar a un hook |
| X4 | Los mapeadores de mensajes de falla tienen CRAP alto con complejidad baja: casi no se prueban, y varios están en pares idénticos | `movil/src/administracion/indicadores/textos.ts:211`; `movil/src/acceso/mensajes.ts:23` (la rama `'sin-sesion'` nunca corre) | Medido | baja | Unir los pares idénticos y una prueba de tabla por mapeador |
| X5 | Lectores del contrato y "consultar la lista" copiados entre módulos (37 pares) | `movil/src/pedidos-lavanderia/api.ts:65,182,191`; `movil/src/repartidor/api.ts:491,505` | Medido | baja | Un `leerCodigoYNombre`, un `leerPaso` y un `consultarLista` compartidos; va con T4 |
| X6 | Hooks gemelos del repartidor y `mensajeGeneral` copiado 5 veces | `movil/src/repartidor/useEntregaDelRepartidor.ts:18`; `movil/src/repartidor/useRechazoDelRepartidor.ts:18` | Medido | baja | Un `useAccionDelRepartidor(enviar)` y un solo `mensajeGeneral` |
| X7 | Código muerto al 0 %: `rutaDeAyuda` (es P4) y `cambiarVentana` (es P12) | `movil/src/perfil-usuario/rutas.ts:12`; `movil/src/alta-lavanderias/formulario.ts:204` | Medido | baja | Usar la primera (P4) y borrar la segunda |
| X8 | Componentes con complejidad alta y cobertura completa: solo bajan partiéndolos | `movil/src/piezas/TarjetaDeCifra.tsx:120`; `movil/src/piezas/Pestanas.tsx:77`; `movil/app/administracion/monitoreo.tsx:58` | Medido | baja | Subcomponentes, cuando se toquen por otra razón |
| X9 | `movimientoDe` (CC 19) y `pagosDelPeriodo` (CC 16) son el cálculo de cobros y conciliación, con CRAP de al menos 19 | `servidor/app/Cobro/PasarelaConekta.php:164,206` | Medido (CC) | media | Sacar `cargoPagado(array $cargo)` y un lector de campo tipado, y probar `movimientoDe` con órdenes de ejemplo, incluida una sin `fee` |

## 2. Dominio, entradas y tipos

**En resumen:** nada de severidad alta. Ningún estado ilegal se produce hoy. Los riesgos crecen justo con lo que sigue:
la cancelación (A5) y la asignación de repartidores (A6).

**Lo que ya está bien:**
- Las transiciones de lavandería y repartidor viven en un solo servicio, que usan Filament y la API.
- Ni los controladores ni Filament escriben modelos directo; la excepción es
  `servidor/app/Http/Controllers/Api/PerfilController.php:94`.
- El botón `siguiente` lo calcula el servidor.
- `movil/` lee el JSON como `unknown`, campo por campo.
- En `movil/` no hay `any`, ni `!` no nulo, ni `@ts-ignore`.
- El dinero viaja como texto decimal, y la conversión a centavos para Conekta no pasa por flotantes.

**Conteos:**

| Dónde | Qué | Cuántos |
|---|---|---|
| movil | `as` reales, sin alias de import ni `as const` | ~75; los que más, en `monitoreo/api.ts` (16) y `usuarios/api.ts` (8) |
| movil | `eslint-disable` | 6, todos justificados |
| movil | zod, valibot o similar | ninguno: 97 funciones `leer*` escritas a mano |
| movil | `useLocalSearchParams<{…}>` con tipo afirmado | 21 de 42 |
| servidor | PHPStan o Larastan | no instalado; no existe `phpstan.neon` |
| servidor | anotaciones que nadie verifica | 603 `@param`/`@return`, 100 formas `array{}`, 65 `/** @var */` en línea |
| servidor | enums respaldados | 7, todos en reportes; ninguno en el dominio central. 56 `public const X = '…'` en `Models/` |

### Modelar el dominio

| # | Hallazgo | Evidencia | Estado | Sev. | Arreglo más pequeño |
|---|---|---|---|---|---|
| D1 | "Está pagado" vive en tres columnas que la base no ata: `id_estados_pedido`, `folio` y `confirmado_en`. La autorización usa `confirmado_en`; la máquina de estados, el código. Existe `cancelado_en` sin estado `cancelado` | `servidor/database/migrations/2026_11_21_400000_crear_estados_y_pedidos.php:85,105,107`; `servidor/app/Models/Pedido.php:85-88`; `servidor/app/Pedidos/ConfirmacionDePedido.php:46` | Confirmado | media | CHECK `(folio is null) = (confirmado_en is null)`; no usar `cancelado_en` hasta que exista el estado (A5) |
| D2 | El repartidor del pedido vive en dos lugares (`pedidos.id_repartidores` y la asignación aceptada), con tres definiciones de "lo aceptó" y sin índice único que impida dos asignaciones aceptadas. Hoy hay un solo escritor; A6 agrega otro | `servidor/app/Repartidores/RespuestaDelRepartidor.php:56-57`; `servidor/app/Pedidos/CambioDeEstado.php:221-228`; `servidor/app/Http/Resources/PedidoDelRepartidorResource.php:123,163`; `servidor/app/Autorizacion/Autorizacion.php:456-465` | Confirmado; el estado ilegal, probable | media | Índice único parcial `pedido_asignaciones (id_pedidos) where estado='aceptado'` y una sola función `repartidorQueLoAcepto()` |
| D3 | Los conjuntos de estados se repiten y se contradicen. "En curso" está tres veces. "¿Un rechazado sigue activo?" tiene tres respuestas: el monitoreo dice que sí, los indicadores lo excluyen y la administración móvil lo trata como terminado comparando el nombre visible. Agregar `cancelado` (A5) toca unos 16 lugares | `servidor/app/Models/Pedido.php:35-43,99-106,119-126`; `servidor/app/Indicadores/PedidosPorEstado.php:22-32`; `movil/app/administracion/usuarios/[id].tsx:140`; `servidor/app/Filament/Pages/MonitoreoDePedidos.php:75-76`; `movil/src/piezas/TarjetaDePedidoDeLavanderia.tsx:30-34` | Confirmado | media | Un enum `EstadoPedido` con `enCurso()` y `terminado()`; que el historial de la administración mande el código del estado, no su nombre |
| D4 | Qué paso ve el usuario depende de datos sembrados: `orden` sirve para ordenar y para enlazar el paso, sin índice único. El estado inicial sale de la configuración y los demás son constantes. El cliente vuelve a codificar el mapeo para los colores | `servidor/app/Models/EstadoPedido.php:83-85`; `servidor/config/pedidos.php:22`; `servidor/app/Pedidos/CreacionDePedido.php:133-143`; `movil/src/piezas/TarjetaDePedidoDeLavanderia.tsx:30-34` | Confirmado | media | Índice único `estados_pedido (orden) where visible_usuario` y quitar `estado_previo_al_pago` de la configuración |
| D5 | Pares "estado + fecha" sin CHECK, cuando `pagos` y las asignaciones sí lo tienen. `lavanderias.estado` tiene `'activa'` por omisión: un insert que olvide el estado crea una lavandería visible y sin alta | `servidor/database/migrations/2026_11_22_100000_completar_lavanderias_para_el_alta.php:27`; los modelos a seguir, en las migraciones de pagos y de repartidores | Confirmado el esquema; el impacto, probable | media | CHECKs como los de `pagos` y quitar el `default 'activa'` |
| D6 | La baja se modela distinto: el repartidor recibe `estado=baja` y `deleted_at`; la lavandería solo cambia de estado, pero la autorización y el ranking filtran por `deleted_at`. **Es la causa estructural de M5** | `servidor/app/Lavanderias/EstadoDeLaLavanderia.php:67-75`; `servidor/app/Models/Lavanderia.php:43`; `servidor/app/Autorizacion/Autorizacion.php:433`; `servidor/app/Indicadores/RankingDeLavanderias.php:40`; `servidor/app/Repartidores/EstadoDelRepartidor.php:96-98` | Confirmado | media | Una sola representación; para la lavandería, filtrar por `estado` y quitarle `SoftDeletes` |
| D7 | Reglas del dominio copiadas en el cliente: qué paso pide fotos (el servidor solo anuncia las de Recolectado y el cliente codifica que Entregado pide foto) y cuándo se califica (regla provisional de DD-107) | `servidor/app/Pedidos/FotosDeEvidencia.php:54-58`; `movil/app/repartidor/pedidos/index.tsx:99-104`; `servidor/app/Calificaciones/CalificacionDelServicio.php:31` contra `movil/src/historial/TarjetaDePedido.tsx:32,42` | Confirmado | media | Que el servidor mande `siguiente.fotos` también en Entregado y `se_puede_calificar`; el cliente decide solo con eso |
| D8 | Las transiciones del cobro están en dos clases, cada una con su lista | `servidor/app/Cobro/CheckoutDelCobro.php:50,66-72`; `servidor/app/Cobro/EfectoDelAviso.php:51-73` | Confirmado | baja | Métodos de transición en `Pago` o una tabla de transiciones |
| D9 | La ventana tiene objeto de valor, pero `Pedido` no lo devuelve: cuatro resources arman su JSON a mano. La base solo exige `fin > inicio`, no que dure una hora | `servidor/app/Agenda/Ventana.php:53-65`; `servidor/app/Http/Resources/PedidoResource.php:86` | Confirmado | baja | `Pedido::ventana(): Ventana` y el CHECK de una hora |
| D10 | El glosario no define términos del dominio. `aceptado` y `rechazado` significan cosas distintas en el pedido, la asignación y la pasarela; "oferta" y "asignación" nombran lo mismo; `'listo'` es estado del pedido y fase de carga | `servidor/app/Models/EstadoPedido.php:32,46`; `servidor/app/Models/PedidoAsignacion.php:33,36`; `movil/src/repartidor/api.ts:211`; `movil/src/pedido/usePedido.ts:9` | Confirmado | baja | Una sección "Dominio" en [[glosario]], una palabra por concepto |
| D11 | El cliente confunde "fue pagado" con "el paso actual es Confirmado": compara el código del estado, y para el servidor la verdad es `confirmado_en` | `movil/src/pedido/api.ts:137-141`; `movil/app/pedido/confirmacion/[id].tsx:59-62` | Confirmado el código; el impacto, probable | baja | `estaConfirmado = confirmado_en !== null && folio !== null` |

### Revisar donde entra, confiar adentro

| # | Hallazgo | Evidencia | Estado | Sev. | Arreglo más pequeño |
|---|---|---|---|---|---|
| L1 | Dos estilos de validación: FormRequest en unas rutas y, en otras, servicios que reciben `mixed` y validan por dentro. En `EdicionDeLavanderia`, `validar()` y `editar()` no están atadas: un llamador nuevo podría editar sin validar. Hoy los tres llamadores validan | `servidor/app/Lavanderias/EdicionDeLavanderia.php:67,96`; `servidor/app/Avisos/CreacionDeAvisoMasivo.php:79`; `servidor/app/Comisiones/PorcentajesDeComision.php:63,81` | Confirmado el patrón; el riesgo, probable | media | Que `validar()` devuelva un objeto de solo lectura y `editar()` acepte solo ese, como `servidor/app/Repartidores/EdicionDeRepartidor.php:48` |
| L2 | Las respuestas de sesión y cuenta, que deciden el módulo y guardan el token, son las únicas que no se leen campo por campo (`as T`). Un 200 que no sea JSON (proxy, portal cautivo) truena al restaurar la sesión | `movil/src/acceso/api.ts:37,55,81`; `movil/src/configuracion/api.ts:133-137`; `movil/src/sesion/ProveedorDeSesion.tsx:71` | Confirmado el código; el fallo, probable | media | Un `leerSesionNueva(datos: unknown)` como los demás `leer*` |
| L3 | El aviso de pago no trae monto: se marca pagado sin compararlo con `pago.monto` | `servidor/app/Cobro/AvisoDePasarela.php:16-21`; `servidor/app/Cobro/EfectoDelAviso.php:49-66` | Probable | baja | Llevar los centavos en el aviso y anotar si no cuadran |
| L4 | La búsqueda de lavanderías no filtra UTF-8 inválido; la de usuarios sí, y su comentario dice que sin el filtro la ruta responde 500 | `servidor/app/Http/Controllers/Api/Administracion/LavanderiasController.php:192-196` contra `servidor/app/Http/Controllers/Api/Administracion/UsuariosController.php:134-138` | Confirmada la diferencia; el 500, probable | baja | El mismo `mb_check_encoding`, en un solo ayudante |
| L5 | Los parámetros de ruta se afirman con un tipo; la calificación muestra el folio y la lavandería que vienen en la URL, y la app acepta enlaces profundos | `movil/app/pedido/calificacion/[id].tsx:31,57`; `movil/app.config.ts:157` | Confirmado | baja | Un ayudante `parametroTexto()` que devuelva `string \| null` |
| L6 | Las columnas de estado se pueden asignar en masa: un `update()` se salta la máquina de estados | `servidor/app/Models/Pedido.php:49-58`; `servidor/app/Models/Lavanderia.php:50-64` | Confirmado | baja | Quitarlas de `$fillable`; los servicios ya escriben con `forceFill`, salvo `servidor/app/Lavanderias/EstadoDeLaLavanderia.php:123` |
| L7 | Las reglas puras solo se prueban con PostgreSQL: las pruebas del servidor son todas Feature y ninguna Unit | `servidor/tests/Unit/` vacío | Confirmado | baja | Exponer `CambioDeEstado::permite(desde, hacia, quien)` y probarla sin base |

### Tipos

| # | Hallazgo | Evidencia | Estado | Sev. | Arreglo más pequeño |
|---|---|---|---|---|---|
| T1 | **El análisis estático del servidor nunca corre.** No hay PHPStan ni Larastan, y el paso de la CI depende de `phpstan.neon`, así que se salta sin avisar. Las anotaciones de los conteos no las verifica nadie | `.github/workflows/ci.yml:91-94`; `servidor/composer.json` | Confirmado | media | Larastan con `phpstan.neon` en nivel 5 con baseline, y quitar el `if:` |
| T2 | Los estados del dominio central son constantes de texto sin enum ni cast (pedido, pago, asignación, lavandería, repartidor, usuario, evidencia); las firmas reciben `string $estado` | `servidor/app/Models/EstadoPedido.php:26-46`; `servidor/app/Models/Pago.php:25-57`; `servidor/app/Pedidos/CambioDeEstado.php:115,125,209` | Confirmado | media | Empezar por `EstadoDelPago` y `EstadoDeLaLavanderia` como casts; el pedido, después |
| T3 | En la app, el estado del pedido y la oferta son `string` abiertos comparados con literales en 8 archivos; el cobro y el repartidor de la administración ya usan uniones | `movil/src/pedidos-lavanderia/api.ts:37`; `movil/src/repartidor/api.ts:65,183,211,364`; modelo a seguir: `movil/src/pago/api.ts:23-24` | Confirmado | media | Una unión `CodigoDelEstado` con su guarda, en un solo módulo |
| T4 | 97 lectores escritos a mano con ayudantes repetidos (`leerEstado` 5 veces, `esTexto` 3) y `as string` después de `.every(esTexto)` que TypeScript no puede comprobar | `movil/src/administracion/monitoreo/api.ts:164-226`; `movil/src/estados/api.ts:87`; `movil/src/pedido/api.ts:184` | Confirmado | baja | Un módulo `lectura.ts` con lectores que se componen, o valibot o zod |
| T5 | Los tipos del cliente admiten combinaciones imposibles de `oferta`, `por_responder` y `siguiente`; hoy el servidor las manda coherentes | `movil/src/repartidor/api.ts:206-215`; `movil/src/pedidos-lavanderia/api.ts:50-58` | Probable | baja | Una unión discriminada por `oferta` |

## 3. Idempotencia y estado compartido

**Lo que ya está bien:**
- **Un solo escritor por cosa.** El estado del pedido solo lo cambian `CambioDeEstado` y `ConfirmacionDePedido`, y
  `id_repartidores` solo `RespuestaDelRepartidor`. Los tres bloquean la fila del pedido.
- **Dos actores sobre el mismo pedido se ordenan:** el segundo recibe 409 y sus fotos se borran.
- **Webhooks:** `createOrFirst` con único y bloqueo; un aviso fuera de orden no deshace un pago.
- **La base respalda:** un cobro por pedido, folio único por plaza, `dispositivos` y conciliación con `upsert`,
  calificación única por pedido, comisiones con candado y único parcial.
- **El orden de los candados** es siempre cobro y luego pedido. Hay que conservarlo al construir el reembolso (A4).
- **En la app,** el doble toque está atajado con `useRef` y probado, las listas descartan respuestas viejas y el cliente
  de la API no reintenta solo.

**Ninguna prueba ejercita dos conexiones a la vez:** ningún `lockForUpdate` está probado bajo concurrencia real.

| # | Hallazgo | Escenario de falla | Evidencia | Estado | Sev. | Arreglo más pequeño |
|---|---|---|---|---|---|---|
| I1 | A un cobro pagado cuyo checkout ya venció se le crea otra orden, y el aviso de la orden vieja ya no encuentra su cobro | El usuario paga la orden O1 y el aviso no se procesa (hoy Conekta se rechaza siempre, A10). Pasada la hora, vuelve a tocar Pagar: `checkoutVigente(O1)` ve el vencimiento y devuelve null, se crea O2 y el cobro apunta a O2. Puede pagar O2: **doble cargo**. Cuando llega el aviso de O1, no encuentra cobro: ese dinero queda fuera de la plataforma | `servidor/app/Cobro/PasarelaConekta.php:105-113` (contradice su docblock en :86-88); `servidor/app/Cobro/CheckoutDelCobro.php:41-47`; `servidor/app/Cobro/EfectoDelAviso.php:36-43` | Confirmado el código; que Conekta dé vencido el checkout de una orden pagada es una hipótesis por comprobar en el sandbox | **alta** (dinero); latente mientras no exista el cobro (DD-012) | Revisar `payment_status==='paid'` antes que la vigencia; en el aviso, si la orden no coincide, buscar el cobro por `metadata.pago` (`PasarelaConekta.php:274` ya lo manda); y la prueba de "pagada y vencida" |
| I2 | La respuesta tardía de "Confirmar y pagar" escribe `creado` sobre un borrador que ya cambió, y navega al pago aunque la pantalla ya no esté | Toca el botón con red lenta, regresa, cambia la ventana o la dirección. Llega el 201: se guarda el pedido viejo en el borrador nuevo y se abre su pago. **Paga un pedido con otra ventana o dirección** | `movil/app/pedido/resumen.tsx:85-91,118`; `movil/src/pedido/pedidoEnCurso.ts:133-138` | Probable | **alta** (pedido y dinero) | Guardar `creado` solo si el borrador sigue igual a lo enviado, y navegar solo si la pantalla sigue a la vista, como `movil/src/administracion/avisos/useAvisoNuevo.ts:41,63` |
| I3 | Si un oyente falla después del commit de un cambio con fotos, se borran las fotos de un cambio que sí quedó | Se marca Recolectado o Entregado y se confirma. El oyente síncrono `AvisarAlUsuario` lanza; la excepción sale de la transacción y `marcarCon` borra los archivos. Queda el pedido en el estado nuevo, evidencias sin archivo, un 500 y el reintento responde 409 | `servidor/app/Pedidos/FotosDeEvidencia.php:117-127`; `servidor/app/Pedidos/CambioDeEstado.php:294`; `servidor/app/Avisos/AvisarAlUsuario.php:25-35`; `servidor/app/Providers/AppServiceProvider.php:44` | Probable | media (se pierde la evidencia) | Que el oyente no pueda tumbar la petición: en cola, o con try/catch y `report()`, como promete avisos-E02 |
| I4 | Crear el pedido no lleva llave de idempotencia | El servidor lo crea pero responde después de 15 s; la app dice "sin conexión"; otro toque crea un segundo pedido `por_pagar`. Hoy quedan huérfanos; con el cobro o el cupo (DD-099) pesarán | `servidor/app/Pedidos/CreacionDePedido.php:82-112`; `movil/app/pedido/resumen.tsx:85-104`; `movil/src/configuracion/entorno.ts:41` | Confirmado | media | La app genera una llave; el servidor la guarda con único (usuario, llave) y, si existe, devuelve el mismo pedido |
| I5 | Un aviso masivo puede salir dos veces a todos los teléfonos | Se guarda y se encola, la respuesta pasa de 15 s, la app dice "no sale nada" y otro toque manda el segundo | `servidor/app/Avisos/CreacionDeAvisoMasivo.php:87-96`; `movil/src/administracion/avisos/useAvisoNuevo.ts:59-69`; la prueba `movil/__tests__/administracion/avisos.test.tsx:404` fija esa suposición | Probable | media | La misma llave de idempotencia, con único en `avisos_masivos` |
| I6 | Repetir una acción que sí se guardó responde 409 y la app dice que "el pedido sigue igual" | Se guarda Listo, Aceptar o Entregado, la respuesta se pasa del plazo y el reintento recibe 409. En Entregado el repartidor ve un error en un pedido ya entregado | `servidor/app/Repartidores/RespuestaDelRepartidor.php:89-98`; `servidor/app/Pedidos/CambioDeEstado.php:259-261`; `movil/src/repartidor/useEntregaDelRepartidor.ts:36-45` | Confirmado | media (el estado queda bien; quien opera cree que falló) | Servidor: el mismo paso repetido por la misma cuenta responde 200. App: tras "sin conexión" en una acción, volver a consultar |
| I7 | Si un oyente de la confirmación por pago falla después del commit, el usuario se queda sin correo ni aviso | El oyente lanza, el aviso de la pasarela se marca con error, y el reintento ve que ya se procesó y no hace nada | `servidor/app/Cobro/RecepcionDeAvisos.php:79-95`; `servidor/app/Pedidos/ConfirmacionDePedido.php:77` | Probable | baja | El mismo arreglo de I3 |
| I8 | Un aviso del pedido puede llegar repetido y fuera de orden | FCM recibe pero responde después de 10 s; se reintenta hasta 5 veces, con esperas de 60 s a 1 h; un "Recolectado" puede llegar después de "Entregado" | `servidor/app/Avisos/Fcm/CanalDeFcm.php:53-60`; `servidor/config/avisos.php:24,31`; `servidor/app/Avisos/MensajeDelPedido.php:70-89` | Confirmado | baja | Etiqueta `pedido:estado` en el mensaje y no reenviar si el pedido ya pasó de ese estado |
| I9 | El aviso masivo que se cae a la mitad no se puede reanudar | Corre una sola vez; si el trabajador muere, no queda registro de qué teléfonos lo recibieron | `servidor/app/Avisos/MandarAvisoMasivo.php:21,30,36-42` | Confirmado | baja | Una fila por envío con único (aviso, teléfono) e `insertOrIgnore` |
| I10 | La base no respalda "una oferta aceptada por pedido" ni "una oferta abierta por repartidor" | Cuando exista la asignación (A6), dos ofertas al mismo repartidor dejan una aceptada y otra rechazada en el mismo pedido | `servidor/database/migrations/2026_11_23_100000_crear_repartidores_asignaciones_y_evidencias.php:72-111` | Probable | baja | Índices únicos parciales; es el mismo de D2 |
| I11 | `reembolsos` no tiene nada que haga idempotente su registro | Al construir A4 y A5, un aviso repetido crearía dos filas | `servidor/database/migrations/2026_11_24_100000_crear_pagos_reembolsos_y_eventos_pasarela.php:95-125` | Confirmado, preventivo | baja | Único en `id_pasarela_reembolso` |
| I12 | Dos altas a la vez con el mismo correo, o dos primeras entradas con Google, terminan en 500 (la cuenta queda bien) | La segunda choca con el único y nadie atrapa la excepción | `servidor/app/Identidad/AltaDeCuenta.php:25-31`; `servidor/app/Identidad/EntradaConGoogle.php:58,73-89` | Confirmado | baja | Atrapar `UniqueConstraintViolationException` |
| I13 | Al cerrar sesión se puede borrar un token del teléfono que no es el último, y los avisos siguen llegando | Dos caminos asíncronos escriben el token registrado | `movil/src/avisos/telefono.ts:21,61-72,81` | Probable | baja | Un contador de secuencia, o mandar al cerrar todos los tokens de la sesión |
| I14 | Volver a fijar el mismo porcentaje global abre otra fila | Un reintento cierra la vigente y abre otra | `servidor/app/Comisiones/PorcentajesDeComision.php:151-165` | Confirmado | baja | Si es el mismo porcentaje, devolver la fila abierta |
| I15 | La orden de Conekta se crea dentro de la transacción, con el cobro bloqueado y sin llave | Si Conekta crea la orden pero tarda más de 20 s, todo se revierte y queda una orden huérfana | `servidor/app/Cobro/CheckoutDelCobro.php:31-53`; `servidor/app/Cobro/PasarelaConekta.php:56-58` | Confirmado | baja | Llave de idempotencia en Conekta, si la admite (hipótesis por comprobar en el sandbox) |

## 4. Pruebas

**En resumen:** la suite casi no tiene pruebas de mocks. El servidor corre contra PostgreSQL real, fija el reloj y revisa
el JSON completo; la app abre la pantalla real y pregunta por rol, texto y etiqueta. Lo débil está en la costura entre
las dos suites y en los proveedores externos: ahí un error de producción sí pasaría en verde.

**Números:**
- **Servidor:** 1,522 métodos de prueba en 196 archivos, todos Feature; `servidor/tests/Unit` solo tiene `.gitkeep`.
  Sin pcov ni xdebug no hay cobertura de líneas. Las 64 rutas, los 6 comandos y la tarea programada tienen al menos una
  prueba que los pide.
- **App:** 110 suites y 2,424 pruebas en 498 s. Cobertura de 329 archivos: 95.3 % de sentencias, 88.0 % de ramas y
  99.2 % de funciones. La corrida del frente de medición, sobre el mismo commit, dio 95.2 % y 87.7 % en 412 s. Son
  dos corridas distintas y sus salidas no se versionaron; las dos pasan completas.

**Ejercicio "¿sobrevive si la función regresa vacío?":** de 10 archivos importantes, ninguno sobrevive en lo central.
El barrido contra fugas sobrevive por diseño, y su control positivo solo cubre 5 listas (P5).

| # | Hallazgo | Evidencia | Estado | Sev. | Arreglo más pequeño |
|---|---|---|---|---|---|
| P1 | Las respuestas simuladas de la app solo se comparan con las del servidor real en la administración. En los módulos A, B y C y en el pago, 40 archivos tienen su servidor falso escrito a mano. Ya hay una diferencia, sin efecto todavía: el historial simulado no manda `calificacion` y el real siempre la manda. No hay prueba de extremo a extremo entre app y servidor | `movil/__tests__/apoyo/contratos.ts:14-23`; `movil/__tests__/historial/lista.test.tsx:47-67` contra `servidor/app/Http/Resources/PedidoDeLaListaResource.php:38` | Confirmado que falta; un error hoy, probable | **alta** | Extender la comparación a `GET /api/pedidos/{id}`, `GET /api/lavanderia/pedidos`, `GET /api/repartidor/pedidos` y `POST /api/pagos/checkout`, con `diferenciasDeForma`, que ya existe |
| P2 | Conekta solo se prueba con respuestas sacadas de la documentación ("ninguna es una captura"), y su webhook responde 503 a propósito hasta la tarea 3.1. Con Conekta en producción ningún pago confirmaría un pedido y la suite seguiría en verde | `servidor/tests/Feature/Pago/Soporte/CargasDeConekta.php:9-12`; `servidor/tests/Feature/Pago/PasarelaConektaTest.php:443-458` | Confirmado | **alta** | Capturas del sandbox (tarea 3.3) y una prueba de humo manual antes de lanzar |
| P3 | FCM, Geocoding y Google Sign-In también solo con respuestas falsas; ninguna prueba de humo los toca de verdad | `servidor/tests/Feature/Avisos/Soporte/FcmSimulado.php:17-20`; `servidor/tests/Feature/Direcciones/GeocodificadorDeGoogleTest.php:16-19` | Probable | media | Un comando de humo con llaves de prueba, que se corra a mano antes de cada entrega |
| P4 | perfil-usuario-E11 ("reportar un pedido") pasa la suite, pero nadie llega a esa pantalla: `rutaDeAyuda` no la llama nadie. La prueba entra directo y supone que "no hay todavía una lista de pedidos", que ya no es cierto | `movil/src/perfil-usuario/rutas.ts:12`; `movil/__tests__/perfil-usuario/reporte.test.tsx:12,152` | Confirmado | media | "Reportar un problema" en el seguimiento o el historial, y una prueba que entre desde ahí |
| P5 | El control positivo del barrido contra fugas solo cubre 5 rutas de lista; una ruta de detalle que le niegue algo a su dueño no lo hace fallar | `servidor/tests/Feature/Autorizacion/BarridoContraFugasTest.php:116,128-139` | Confirmado | baja | Agregar las rutas de detalle al control |
| P6 | Pruebas del panel que llaman métodos protegidos de Filament por su nombre: dan falsos rojos, no dejan pasar errores | `servidor/tests/Feature/Indicadores/UsuariosActivosTest.php:91`; `servidor/tests/Feature/Administracion/MonitoreoDePedidosTest.php:173` | Confirmado | baja | Revisar el HTML o la API |
| P7 | Pruebas que solo revisan el código de estado | `servidor/tests/Feature/Registro/RegistroConCorreoTest.php:210`; `servidor/tests/Feature/Publicacion/SoloHttpsTest.php:84` | Confirmado | baja | Una aserción del cuerpo |
| P8 | Pruebas de la app con aserciones solo negativas o que solo revisan la llamada (otras del mismo archivo sí lo cubren) | `movil/__tests__/repartidor/estados.test.tsx:210`; `movil/__tests__/pago/abrir-checkout.test.tsx:87,253`; `movil/__tests__/estados/seguimiento.test.tsx:249` | Confirmado | baja | Una aserción de lo que se ve |
| P9 | 49 archivos revisan props directo (`.props.accessibilityLabel`, `.props.testID`) o llaman un handler a mano, y 128 casos usan `getByTestId(...).toHaveTextContent(...)` sobre texto visible | `movil/__tests__/estados/seguimiento.test.tsx:201`; `movil/__tests__/administracion/avisos.test.tsx:244-250` | Confirmado | baja | `getByRole('button', {name})` y `getByText` |
| P10 | Mocks de módulos internos y lectura de estado interno en vez de la pantalla | `movil/__tests__/confirmacion/resumen.test.tsx:239,433,484,503` | Confirmado | baja | `jest.useFakeTimers({ now })` y revisar la pantalla |
| P11 | Jest avisa "A worker process has failed to exit gracefully": queda algo abierto | Salida de la corrida del 2026-12-09 | Confirmado | baja | Una corrida con `--detectOpenHandles` |
| P12 | Código muerto: `cambiarVentana` se exporta y nadie lo usa | `movil/src/alta-lavanderias/formulario.ts:204` | Confirmado | baja | Borrarla |
| P13 | Ramas de "respuesta fuera del contrato" sin probar en los lectores de la API (80 a 88 % de cobertura) | `movil/src/repartidor/api.ts`; `movil/src/pedidos-lavanderia/api.ts`; `movil/src/estados/api.ts` | Confirmado | baja | P1 las cubriría |

## 5. Una decisión en un lugar, restar y causas raíz

**Lo que sí está en un solo lugar:**
- **Los permisos:** `Autorizacion` es de verdad el único lugar. Filament y los controladores le preguntan a ella, sin
  chequeos de rol sueltos.
- **Las transiciones de lavanderías y repartidores en la administración:** la app las recibe del servidor.
- **La agenda, el máximo de fotos y las comisiones:** los da el servidor.
- **En `servidor/app` no hay `@`, `rescue()` ni `optional()`.**

### Una decisión, un lugar

"Coinciden hoy" quiere decir que las copias dicen lo mismo, pero nada las obliga a seguir así.

| # | Hallazgo | Evidencia | Estado | Sev. | Arreglo más pequeño |
|---|---|---|---|---|---|
| U1 | **El ciclo de vida de un socio está escrito dos veces y ya no coincide.** Una lavandería se puede suspender estando pendiente; un repartidor no. Al repartidor la baja lo borra en suave y le revoca los tokens; a la lavandería, ninguna de las dos. "Quitar el acceso revoca los tokens" está en otros 5 lugares, no en la lavandería. Junto con D6, es la causa de M5 | `servidor/app/Lavanderias/EstadoDeLaLavanderia.php:32-35,45-48,66-75`; `servidor/app/Repartidores/EstadoDelRepartidor.php:33-36,43-52,94-101`; `servidor/app/Identidad/BloqueoDeCuenta.php:40` | Confirmado, ya no coinciden | **alta** | Una sola regla de qué hacen la baja y la suspensión de un socio (DD-104), con un solo componente que revoque los tokens; si la diferencia es a propósito, que un ADR lo diga |
| U2 | Qué paso pide fotos vive en 8 lugares: `CON_FOTOS`, `quePide()` (que deja fuera Entregado), dos reglas de validación, dos `match`, y en la app cada lista compara el código del estado en vez de `siguiente.fotos`. Amplía D7 | `servidor/app/Pedidos/CambioDeEstado.php:70-73,133-136`; `servidor/app/Pedidos/FotosDeEvidencia.php:54-58,73-74`; `servidor/app/Http/Requests/MarcarPedidoDelRepartidorRequest.php:40-44,79-83`; `servidor/app/Http/Requests/MarcarPedidoRequest.php:62`; `movil/app/lavanderia/pedidos/index.tsx:90`; `movil/src/estados/useRecoleccionConFotos.ts:41` | Confirmado, coinciden hoy | media | Una tabla `paso → {tipo, mínimo, máximo, mensaje}` de la que salga todo lo demás; la app abre las fotos si `siguiente.fotos` existe |
| U3 | "Estado activo" son 4 listas en el servidor; el comentario dice "Es la única lista" y hay dos más en el mismo archivo. Una de ellas decide si el repartidor puede aceptar. Amplía D3 | `servidor/app/Models/Pedido.php:28,35-43,97-106,117-126`; `servidor/app/Repartidores/RespuestaDelRepartidor.php:52` | Confirmado, coinciden hoy | media | Una constante `ACTIVOS` o una columna `terminal` en `estados_pedido` |
| U4 | La máquina de estados está copiada a mano en los dobles de prueba de la app, sin contrato con el servidor. Si cambia una transición, las pruebas de la app siguen en verde. Es la misma raíz que P1 | `movil/__tests__/apoyo/lavanderia.ts:78-107`; `movil/__tests__/apoyo/repartidor.ts:95-129` | Confirmado | media | El arreglo de P1 |
| U5 | "Qué lavandería espera comisión" lo decide la app, y contradice al servidor: cuenta pendientes y suspendidas como si recibieran pedidos, y en el servidor solo la activa los recibe | `movil/src/administracion/comisiones/sinComision.ts:12-13,25,39` contra `servidor/app/Models/Lavanderia.php:141-156` | Confirmado, no coinciden | media | Que la respuesta de comisiones traiga `recibe_pedidos`, con la regla de `visiblesParaElUsuario` |
| U6 | Dos lectores de la misma respuesta de ingresos validan distinto: uno rechaza un monto que no es número; el otro acepta cualquier texto y la barra lo pinta como 0 con `?? 0` | `movil/src/administracion/reportes-financieros/api.ts:199` contra `movil/src/administracion/indicadores/api.ts:475-476`; `movil/app/administracion/ingresos.tsx:209` | Confirmado, no coinciden | media | Un solo `leerPeriodoDeIngresos` que exija número, y quitar los `?? 0` |
| U7 | Los servicios que se pueden registrar están copiados en la app con sus nombres: cuando DD-010 habilite el lavado en seco, la app no lo mostrará hasta publicar otra versión | `movil/src/alta-lavanderias/formulario.ts:33-36` contra `servidor/app/Lavanderias/ServiciosYVentanas.php:27-30` | Confirmado, coinciden hoy | media | Que el servidor los mande con su nombre, como ya manda `maximo_de_fotos` |
| U8 | "Tiempo real = 30 s" (ADR-0007) está en 3 lugares; solo los indicadores leen el valor configurable | `servidor/config/indicadores.php:25`; `servidor/app/Filament/Pages/MonitoreoDePedidos.php:56`; `movil/src/estados/useConsultaPeriodica.ts:21` | Confirmado, coinciden hoy | baja | Que el monitoreo y la app tomen el mismo valor |
| U9 | El formato de pesos está en 4 lugares, uno sin separador de miles | `servidor/app/Finanzas/Pesos.php`; `servidor/app/Filament/Resources/Usuarios/HistorialDelUsuario.php:29`; `movil/src/administracion/usuarios/textos.ts:97-104`; `movil/src/perfil/textos.ts:27-29` | Confirmado | baja | Que la API mande el monto ya formado con `Pesos::texto` |
| U10 | "Monto del pedido = final, si no, estimado" está dos veces | `servidor/app/Indicadores/MontoPromedio.php:24`; `servidor/app/Pedidos/HistorialDelUsuario.php:48` | Confirmado, coinciden hoy | baja | Un método `Pedido::monto` |
| U11 | Los mensajes de foto están copiados 6 veces; por eso arreglar B6 obligó a tocar cada archivo | `servidor/app/Http/Requests/MarcarPedidoDelRepartidorRequest.php:63-66`; `servidor/app/Pedidos/FotosDeEvidencia.php:98-102` | Confirmado | baja | `ReglasDeLaFoto::mensajes(string $campo)` |
| U12 | Los topes de los avisos masivos (255 y 1000) están en la app y en el servidor | `movil/src/administracion/avisos/api.ts:36-37`; `servidor/app/Avisos/CreacionDeAvisoMasivo.php:37,40` | Confirmado, coinciden hoy | baja | Mandarlos en la respuesta |
| U13 | Qué DD espera cada cifra lo dicen el servidor y la app por separado | `servidor/app/Http/Controllers/Api/Administracion/IndicadoresController.php:291,318`; `movil/src/administracion/reportes-financieros/textos.ts:98-100` | Confirmado | baja | Siempre desde el servidor (`en_espera`) |

La calificación en Entregado, que el agente encontró también aquí, es D7.

### Restar antes de sumar: código muerto

| # | Hallazgo | Evidencia | Estado | Sev. | Arreglo |
|---|---|---|---|---|---|
| S1 | `cambiarVentana()` no tiene ningún uso; quedó de lo que reemplazó M15. Es P12 | `movil/src/alta-lavanderias/formulario.ts:204` | Confirmado | baja | Borrarla |
| S2 | `CambioDeEstado::pideFotos()` solo la usan las pruebas | `servidor/app/Pedidos/CambioDeEstado.php:133` | Confirmado | baja | Borrarla, o volverla la fuente única de U2 |
| S3 | `estado_previo_al_pago`, `EstadoPrevioAlPagoSinDefinir` y su 503 son andamio de DD-123, que ADR-0021 ya cerró | `servidor/config/pedidos.php:22`; `servidor/app/Pedidos/CreacionDePedido.php:135-144`; `servidor/app/Pedidos/EstadoPrevioAlPagoSinDefinir.php` | Confirmado | baja | Usar `EstadoPedido::POR_PAGAR` y borrar la llave, la excepción y su prueba (resuelve parte de D4) |
| S4 | `consultarCuenta()` solo la usan las pruebas | `movil/src/acceso/api.ts:46` | Confirmado | baja | Borrarla y probar `consultarCuentaConEstado` |
| S5 | `movil/src/administracion/confirmar.ts` solo reenvía y pasa un `cancelar` igual al valor por omisión | `movil/src/administracion/confirmar.ts`; `movil/src/piezas/confirmar.ts:15-23` | Confirmado | baja | Borrar el envoltorio |
| S6 | `ROL_SIN_GUARDAR = 'usuario'` atiende tokens sin rol de versiones anteriores a la publicación; sin conexión manda a cualquier cuenta al módulo del usuario | `movil/src/sesion/modulos.ts:29`; `movil/src/sesion/ProveedorDeSesion.tsx:77` | Probable | baja | Sin rol guardado, "sin sesión" |
| S7 | `Autorizacion::reportesDeSoporteDelPanel()` solo la usan las pruebas: es la regla de una vista que no existe (M13) | `servidor/app/Autorizacion/Autorizacion.php:617` | Confirmado | baja | Dejarla solo si se construye M13 |
| S8 | `RUTA_DEL_REGISTRO_DEL_REPARTIDOR` no tiene uso (A8) | `movil/src/repartidor/rutas.ts:8` | Confirmado | baja | Usarla al resolver A8 |

### Arreglar la causa, no tapar el error

| # | Hallazgo | Evidencia | Estado | Sev. | Arreglo |
|---|---|---|---|---|---|
| F1 | **El cliente de la API convierte cualquier excepción en "sin conexión".** Ya escondió un defecto real: el `FormData` que expo/fetch rechazaba | `movil/src/configuracion/api.ts:117-120`; el defecto, en `movil/src/configuracion/foto-del-formulario.ts:6-8,13-14` | Confirmado | media | Solo un error de red o de plazo es "sin conexión"; lo demás, su propio motivo, y que quede registrado |
| F2 | El servidor admite varios roles por cuenta, pero la API y la app suponen uno, con `roles->first()` sin orden | `servidor/app/Http/Resources/UsuarioResource.php:26`; `servidor/database/migrations/2026_11_20_200000_crear_roles_usuarios_y_cuentas_externas.php:73` | Probable | media | Un índice único en `rol_usuario(id_usuarios)` para la v1, o mandar la lista |
| F3 | `cerrar()` deja pasar el error del almacén cifrado, y sus 3 llamadores lo tragan igual | `movil/src/sesion/ProveedorDeSesion.tsx:180-187,196-200`; `movil/src/sesion/CerrarSesion.tsx:36-40` | Confirmado | baja | Que `cerrar()` no lance y quitar los 3 `catch` |
| F4 | La conciliación del panel traga `PasarelaNoDisponible` sin registrarla; la API sí la registra | `servidor/app/Filament/Pages/Conciliacion.php:115`; `servidor/app/Http/Controllers/Api/Administracion/ConciliacionesController.php:107-109` | Confirmado | baja | `report($error)` |
| F5 | Registrar el teléfono para los avisos falla en silencio | `movil/src/avisos/telefono.ts:71,75` | Confirmado | baja | Dejar rastro |
| F6 | Si Google no da sus llaves nuevas, se usan las viejas sin registro (es legítimo) | `servidor/app/Acceso/Google/VerificadorDeGoogle.php:176` | Confirmado | baja | `report()` |

### Rediseñar desde el principio

| # | Zona | Evidencia | Estado | Sev. | Diseño si el requisito hubiera estado desde el inicio |
|---|---|---|---|---|---|
| R1 | **El horario guarda filas de una hora, pero la agenda lee franjas.** La validación exige ventanas de una hora (hasta 168), la agenda ya parte franjas de cualquier largo, y la app convierte el rango por día (M15) en horas y de vuelta. El sembrado crea franjas que rompen la regla y la app tiene código solo para tolerarlas | `servidor/app/Lavanderias/VentanaDeUnaHora.php:28-29`; `servidor/app/Agenda/Agenda.php:18,120-125`; `movil/src/alta-lavanderias/formulario.ts:57-69,185-273`; `servidor/database/seeders/LavanderiasDePruebaSeeder.php:135-140` | Confirmado | media | Guardar una franja (día, desde, hasta). Sobran `VentanaDeUnaHora`, el tope de 168 y casi toda la conversión de la app. Es el arreglo que más código quita, y también el más grande |
| R2 | **`CambioDeEstado` nació para un solo actor.** Al repartidor y a las fotos se les fueron agregando parámetros (9) y la excepción de dominio arma la respuesta HTTP según quién la pidió. Lleva 7 commits | `servidor/app/Pedidos/CambioDeEstado.php:82-110,240-250`; `servidor/app/Pedidos/CambioDeEstadoNoPermitido.php:36-43` | Confirmado | media | Una tabla `(actor, desde) → hasta + evidencia` de la que salgan los botones, `siguiente`, las fotos y las reglas (resuelve U2); la excepción no presenta nada |
| R3 | `movil/app/_layout.tsx` lleva 30 commits; las 16 pantallas del usuario están listadas una por una y los otros módulos son una carpeta | `movil/app/_layout.tsx:69-86` | Confirmado | baja | Moverlas a `app/usuario/` con una sola guarda |
| R4 | `Autorizacion` tiene 741 líneas y 38 commits. Está bien centralizada, pero seis `puedeX` repiten `puedeEntrarAlPanel` y seis consultas el mismo `whereRaw('false')` | `servidor/app/Autorizacion/Autorizacion.php:361-372,561-726` | Probable que pese; no es defecto | baja | Una tabla de capacidades por rol |

## Límites

- No se corrió la suite del servidor ni se midió concurrencia real; no hay cobertura de PHP.
- Mutator corrió sobre 5 archivos, no sobre todo el árbol, y no distingue un mutante muerto por una prueba de uno
  muerto por tiempo.
- La búsqueda de código muerto es por texto: no ve llamadas dinámicas de Laravel o Filament.
- No se probó nada en un teléfono.
- Lo que se supone de Conekta (la vigencia de una orden pagada, la llave de idempotencia) son hipótesis por comprobar
  en el sandbox: para esta auditoría no se consultó su documentación.
- No se revisaron las ramas `lote/*`, `admin/*` y `tablero/*`, ni la landing, que estaba en cambios en otra rama.
- Los resultados completos de las herramientas (`crap.json`, los pares de dryer, las salidas de mutator) quedaron en el
  scratchpad de la sesión, que no se versiona; aquí está lo que importa de ellos.
