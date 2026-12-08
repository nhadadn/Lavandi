---
estado: vigente
grado: B
fuente: reauditoría de solo lectura de arthur/feat/h5-tablero-admin en 265a1e7 (contiene h3-concilio, h4-admin-en-app e integracion/lavandi); movil/app, movil/src, servidor/resources, servidor/app/Filament y servidor/config leídos directamente, contra vault/design-system/ (design-system.md, componentes.md, tokens.json) y vault/contrato/inventario-funcional.md; tres revisiones en paralelo (módulo A; módulos B, C y D con el sistema de diseño; landing, panel y correos) cuyos hallazgos principales se verificaron uno por uno en el código; sin correr pruebas ni compilar; alcance pedido por Nadir Hadad Navarrete en la sesión del 2026-12-08 (sin acta: describe el alcance, no es dato de negocio)
fecha: 2026-12-08
dueño: Nadir Hadad Navarrete
---
# Auditoría Lavandi — Reauditoría: frontend y UI/UX

**Objeto:** rama `arthur/feat/h5-tablero-admin` (PR #7, que contiene los PR #4 y #6) · SHA `265a1e7` · fecha de corte
2026-12-08. Desde la auditoría del 2026-11-24 (`9d24977`) entraron 197 commits y unas 54 000 líneas en `movil/` y
`servidor/`.

**Qué se revisó:** las 25 pantallas del módulo A, las de los módulos B, C y D, las piezas y el tema de la app, la landing
(vistas, CSS, JS y `config/landing.php`), el panel de Filament (provider, recursos, tablas, formularios, acciones y
páginas) y los correos.

**Qué NO se revisó:**
- **No se abrió la app ni la web.** Todo sale de leer el código. Lo que depende de verlo en un teléfono (teclado en
  Android, letra grande en 375 px, mosaicos del tablero) va marcado como inferencia.
- **No se midió PageSpeed ni se probó en Chrome, Safari y Firefox** (`NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.2`): pide un
  servidor corriendo.
- **No se compararon las pantallas contra las imágenes de los mocks**, solo contra el design system.
- **Quedaron sin leer a fondo:** en D, `comisiones`, `ingresos`, `conciliacion`, `descargas` y la edición de lavanderías y
  repartidores; en B y C, `repartidor/espera`, `lavanderia/registro`, `src/agenda`, `src/avisos` y
  `src/configuracion`; en el panel, tres de las cuatro gráficas de indicadores y `EditLavanderia`.
- **Las correcciones son propuestas para Arthur Naranjo**, que desarrolla el producto (acta del traspaso, C-132). Esta
  sesión no tocó `movil/`, `servidor/` ni `openspec/`.

**Veredicto: NO ESTÁ LISTO para probarse con usuarios.** La base es buena, pero hay seis hallazgos altos. Cuatro son
defectos de interacción que un usuario encuentra en el primer uso; dos son contenido de prueba que el contrato pone del
lado de EL CLIENTE.

## Resumen

- **El sistema de diseño se respeta casi sin excepción.**
  - `movil/src/tema/theme.ts` coincide valor por valor con `vault/design-system/tokens.json` v0.2.0, y la landing solo
    usa variables `--ds-*`.
  - En toda la app queda un solo color literal fuera del tema (`movil/app/administracion/repartidores/[id].tsx`).
  - La marca y el dominio nunca aparecen escritos en el código.
- **La accesibilidad básica está bien hecha.**
  - Los controles miden 48 dp o más.
  - Los errores llevan `role="alert"`, las gráficas tienen alternativa de texto y el estado nunca depende solo del
    color.
  - Las parejas de color semánticas pasan 4.5:1, con dos excepciones: UX-15 y UX-24.
- **Formularios en iPhone (UX-01):** ninguna pantalla maneja el teclado, así que en iPhone tapa los últimos campos y los
  botones fijos del registro, la dirección nueva, la calificación, la ayuda y el perfil.
- **Errores y acciones irreversibles:**
  - Cuando falla una lectura, ninguna pantalla de A, B o C ofrece "Intentar de nuevo" (UX-02).
  - Los pasos del pedido de la lavandería y del repartidor no tienen vuelta, y se mandan con un solo toque (UX-03).
  - El aviso masivo del panel se envía a todos los teléfonos sin confirmar (UX-04).
- **Panel y entrega:**
  - El panel muestra horas en UTC, seis horas adelantadas (UX-05).
  - Tiene el color ámbar de la plantilla de Filament, sin logo ni favicon (UX-25).
  - La landing y la bienvenida de la app enseñan "Contenido de prueba" y "Aquí va el lema del servicio" en producción
    (UX-06). Esos textos dependen de lo que entregue EL CLIENTE (DD-117).

## Hallazgos

Los IDs `UXA`, `UXB` y `UXW` son los de las tres revisiones parciales. Se fusionaron los repetidos. Rutas relativas a la
raíz del repositorio en `265a1e7`.

| ID | Severidad | Área | Hallazgo | Evidencia | Impacto | Recomendación |
|---|---|---|---|---|---|---|
| UX-01 | Alta | App, A (y toda pantalla con campos) | Nada maneja el teclado: no hay `KeyboardAvoidingView` ni `automaticallyAdjustKeyboardInsets`, salvo en la hoja del `Selector` | `movil/src/piezas/Pantalla.tsx:47-62`; búsqueda en `movil/`: solo `movil/src/piezas/Selector.tsx:180` | En iPhone el teclado tapa los últimos campos y los botones fijos (`acciones`) en registro, inicio de sesión, recuperación, `pedido/direccion-nueva.tsx` (8 campos), calificación, ayuda y perfil. En Android es inferencia (edge-to-edge del SDK 58) | En `Pantalla`, envolver el marco en `KeyboardAvoidingView` (`behavior="padding"` en iOS) y poner `automaticallyAdjustKeyboardInsets` en su `ScrollView`. Un cambio en una pieza arregla todas las pantallas |
| UX-02 | Alta | App, A, B y C | Si falla una lectura, solo sale el texto del error, sin "Intentar de nuevo". Los hooks no exponen cómo reintentar | A: `movil/app/inicio.tsx:80`, `lavanderias/index.tsx:77`, `lavanderias/[id].tsx:60`, `pedido/fecha-y-hora.tsx:116`, `pedido/direccion.tsx:255`, `pedido/confirmacion/[id].tsx:63`, `perfil/index.tsx:63`, `pedidos/index.tsx:71`. B y C: `lavanderia/historial.tsx:44`, `lavanderia/estadisticas.tsx:53`, `repartidor/historial.tsx:43`, `repartidor/estadisticas.tsx:51`, `lavanderia/perfil.tsx:138` | Un corte de red en fecha y hora deja el pedido sin salida, salvo regresar. D sí lo resuelve (`movil/app/administracion/usuarios/index.tsx:71`) | Que cada hook devuelva `reintentar` y crear la pieza `ErrorConReintento` (mensaje y `Boton` secundario) en `movil/src/piezas/` |
| UX-03 | Alta | App, B y C | Recolectado, En proceso, Listo y En tránsito se mandan con un toque, sin confirmar. El cambio no tiene vuelta. El botón del paso siguiente aparece casi donde estaba "Aceptar" (inferencia: un segundo toque con prisa lo marca) | `movil/src/piezas/TarjetaDePedidoDeRepartidor.tsx:107-111`, `TarjetaDePedidoDeLavanderia.tsx:90-94`; sin retroceso: `openspec/changes/repartidor/specs/repartidor/spec.md:180-184` (E20) | Un estado mal marcado manda al usuario un aviso falso y no se puede corregir desde la app | Confirmar con el diálogo que ya existe (`movil/src/administracion/confirmar.ts`). **Primero un escenario en la spec** (CLAUDE.md §9.2); "Entregado" ya pasa por su pantalla |
| UX-04 | Alta | Panel | "Mandar aviso" manda el push a todas las cuentas sin confirmar, y no se puede deshacer. Las demás acciones fuertes del panel sí confirman | `servidor/app/Filament/Resources/AvisosMasivos/Pages/CreateAvisoMasivo.php:46-49`; comparar `Lavanderias/Actions/AccionesDeEstado.php:31` | Un aviso con un error llega a todos los usuarios | `->requiresConfirmation()` en la acción de crear, con `modalDescription('Les llega a todas las cuentas con teléfono registrado. No se puede deshacer.')` |
| UX-05 | Alta | Panel | La columna "Enviado" usa `dateTime('d/m/Y H:i')`, la app está en UTC y en el panel no hay `FilamentTimezone` ni `->timezone()` | `servidor/app/Filament/Resources/AvisosMasivos/Tables/AvisosMasivosTable.php:21-24`; `servidor/config/app.php:81` (`UTC`) y `:100` (`zona_horaria_sin_plaza`) | La administración ve las horas adelantadas por la diferencia entre UTC y `America/Mexico_City` | `FilamentTimezone::set(config('app.zona_horaria_sin_plaza'))` una vez en un provider, o `->timezone(...)` en cada columna de fecha. Revisar las demás columnas `dateTime` |
| UX-06 | Alta (para entregar) | Landing y app, A | Marcadores "Contenido de prueba: …" visibles también en producción en 8 secciones de la portada. La bienvenida dice "Aquí va el lema del servicio." y las informativas usan el splash como ilustración | `servidor/resources/views/components/portada/de-prueba.blade.php:7`, usado en `portada/secciones/{encabezado,lavanderias,contacto,descarga,preguntas-frecuentes,prensa,testimonios}.blade.php` y `components/portada/pilar.blade.php`; `movil/src/contenido/bienvenida.ts:26,30` | Ni A.4.2 (`NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.2`) ni F-A01 se acreditan mientras queden. Es insumo de EL CLIENTE (`NSV-2026-001-v8.pdf:6:Cláusula III.B`; DD-117), no un defecto de Arthur | No ocultarlos: rompería "12 secciones presentes". Que el despliegue a producción y el perfil `production` de EAS fallen si queda algún `data-de-prueba` o marcador. Pedir los contenidos (DD-117) |
| UX-07 | Media | App, A | Después de pagar, el regreso de Android o el gesto de iPhone vuelven al resumen del pedido ya pagado, y "Confirmar y pagar" abre otra vez el pago. El servidor sí impide cobrar dos veces | `movil/src/pago/usePagoConTarjeta.ts:52` (`replace`); `movil/app/pedido/resumen.tsx:78-80`; `movil/app/pedido/confirmacion/[id].tsx:39-41` (solo vacía con el botón); `servidor/app/Cobro/CheckoutDelCobro.php:68` (`yaPagado`) | El usuario cree que no pagó o que pagó dos veces, y termina en un error | Al llegar a `pagado`, `vaciarPedidoEnCurso()` y abrir la confirmación encima del inicio; `gestureEnabled: false` en `pedido/confirmacion/[id]` |
| UX-08 | Media | App, B y C | El error de una acción en una tarjeta sale arriba de toda la lista. Cuando la acción sale bien no hay aviso ni anuncio para el lector de pantalla | `movil/app/repartidor/pedidos/index.tsx:79`, `movil/app/lavanderia/pedidos/index.tsx:70` | Si la tarjeta está abajo, quien la tocó no ve el error | `MensajeDeError` dentro de la tarjeta; anunciar el estado nuevo con `anunciar()` (`movil/src/piezas/Selector.tsx:223`) |
| UX-09 | Media | App, A | El inicio tiene una copia local de `CerrarSesion` que no confirma, junto a "Pedido nuevo" | `movil/app/inicio.tsx:93-115` contra `movil/src/sesion/CerrarSesion.tsx:27-31` | Es fácil cerrar sesión sin querer | Borrar la copia e importar `movil/src/sesion/CerrarSesion` |
| UX-10 | Media | App, A | Mientras "Iniciar sesión" o "Crear cuenta" envían, el botón de Google sigue activo, y al revés | `movil/src/piezas/BotonDeGoogle.tsx:18`; `movil/app/inicio-de-sesion.tsx:68,75`; `movil/app/registro.tsx:54,79`; `movil/src/acceso/useEntrada.ts:118-128` | Dos entradas al mismo tiempo | Propiedad `deshabilitado` en `BotonDeGoogle` y una guarda con `useRef` en `entrarCon` |
| UX-11 | Media | App, A | `rutaDeAyuda(pedido)` no se llama desde ningún lado. El reporte ligado a un pedido (perfil-usuario-E11), que el formulario ya soporta, no se puede abrir | `movil/src/perfil-usuario/rutas.ts:12`; búsqueda en `movil/app` y `movil/src` | Una función ya construida es inalcanzable | Un `Enlace` "Reportar un problema" en `pedido/seguimiento/[id].tsx` y en `movil/src/historial/TarjetaDePedido.tsx` |
| UX-12 | Media | App, A, B, C y D | Los historiales y el horario del monitoreo se dibujan con `.map` dentro del `ScrollView` de `Pantalla`, y la API no pagina | `movil/app/pedidos/index.tsx:60-68`; `movil/app/lavanderia/historial.tsx:42`; `movil/app/repartidor/historial.tsx:41`; `movil/app/administracion/monitoreo.tsx:190`; `servidor/app/Http/Controllers/Api/PedidosController.php:196` ("Sin paginación") | Con volumen real la lista se vuelve lenta. Es la cara visible de S3-02 en [[auditoria-segmento-3-base-de-datos-y-escalabilidad-2026-11-25]] | `FlatList` o `SectionList` con una variante de `Pantalla` sin `ScrollView` |
| UX-13 | Media (inferencia) | App, A | El inicio no se desplaza. Con letra grande o pantalla chica, el mapa (`flex: 1`) puede quedar casi en cero | `movil/app/inicio.tsx:53,125-126` | La tarjeta de la lavandería elegida puede salirse de la pantalla | Alto mínimo del mapa con un token, o la tarjeta sobre el mapa. Probarlo en un teléfono |
| UX-14 | Media | App, A | Unos 20 `Text` no usan `letra()` y salen con la letra del sistema en vez de Source Sans 3 o Nunito. `TituloDeSeccion` usa `fontWeight` directo | P. ej. `movil/app/inicio.tsx:77`, `movil/src/piezas/TarjetaDeLavanderia.tsx:30-33`, `movil/src/piezas/TituloDeSeccion.tsx:10-23` | Tipografía mezclada contra ADR-0013 | `letra(uso, peso)` en cada uno, o una pieza `TextoSuave` |
| UX-15 | Media | App, A | La instrucción ("Elige una ventana", "Elige una estrella") va dentro de un botón deshabilitado: `#6B7681` sobre `#EDE9E2` da 3.83:1. Otras pantallas muestran un error al tocar en vez de deshabilitar | `movil/app/pedido/fecha-y-hora.tsx:90`, `movil/app/pedido/calificacion/[id].tsx:51`, `movil/src/piezas/Boton.tsx:107-113`; frente a `pedido/servicio.tsx:67`, `pedido/direccion.tsx:105` | Texto que hay que leer queda bajo 4.5:1, y el patrón cambia de pantalla a pantalla | Texto deshabilitado con `texto_suave` (5.79:1) o la instrucción fuera del botón. Un solo patrón para "falta elegir algo" |
| UX-16 | Media | App, A | Con el permiso de ubicación negado solo hay un texto, sin salida | `movil/src/cercanas/AvisoDeLaBusqueda.tsx:34-35`; patrón existente en `Notificaciones.tsx:89` (`Linking.openSettings()`) | El usuario no sabe cómo volver a dar el permiso | Botón "Abrir ajustes". Antes, comprobar que haya escenario en `lavanderias-cercanas`; si no lo hay, se pregunta |
| UX-17 | Media | App, A | La informativa 3 promete avisos en cinco estados, "en proceso" incluido; el servidor avisa en cuatro. F-A17 nombra cuatro, pero el criterio A.4.3 pide "cinco momentos" (BR-22) y DD-011 sigue abierta | `movil/src/contenido/bienvenida.ts:46`; `servidor/config/avisos.php:46-59`; `vault/contrato/inventario-funcional.md:80`; DD-011 en `vault/meta/deuda-de-decision.md:25` | La app y el servidor se contradicen. No se sabe cuál de los dos está mal mientras DD-011 siga abierta | Ninguna en el código todavía: que Nadir y EL CLIENTE cierren DD-011 y luego se alinea el que quede mal |
| UX-18 | Media | App, B y C | En las tarjetas de trabajo, las etiquetas van a 12 y las direcciones y valores a 14 | `movil/src/piezas/TarjetaDePedidoDeRepartidor.tsx:168,175,179,198`; `TarjetaDePedidoDeLavanderia.tsx` | Difícil de leer en la calle y al sol, justo lo que busca el repartidor | Valores y direcciones a `escala.cuerpo` (16) y etiquetas a `menor` (14) |
| UX-19 | Media | App, B y C | Si el pedido no está en la lista (enlace directo o lista sin cargar), la pantalla de rechazo o de entrega no muestra ni carga ni "no encontrado", y el botón sigue activo | `movil/app/repartidor/pedidos/rechazo/[id].tsx:39`, `movil/app/lavanderia/pedidos/rechazo/[id].tsx:37`, `movil/app/repartidor/pedidos/entrega/[id].tsx:41` | Se puede tocar "Marcar entregado" sin ver qué pedido es | "Cargando…" o "Este pedido ya no está en tu lista", y el botón desactivado mientras `pedido` sea `null` |
| UX-20 | Media | App, D | La búsqueda de usuarios lanza una petición por letra y cambia la lista por el indicador de carga | `movil/app/administracion/usuarios/index.tsx:51-58`; `movil/src/administracion/usuarios/useListaDeUsuarios.ts:44-63` | La lista parpadea y se hacen peticiones de más | Esperar unos 300 ms (`duracion.lenta`) y dejar visible la lista anterior |
| UX-21 | Media | App, D | La administración de EL CLIENTE ve códigos del vault: "Por confirmar · DD-111". Está hecho a propósito (`openspec/changes/administracion-en-la-app/design.md:207`) | `movil/src/administracion/MarcaPorConfirmar.tsx:19-20`; `movil/src/administracion/usuarios/textos.ts:67-68` | Jerga interna frente al cliente | Mostrar solo "Por confirmar" y dejar la DD en el `accessibilityHint` o en desarrollo. **Lo decide Nadir con Arthur** |
| UX-22 | Media | App, B | En el perfil de la lavandería, "Guardamos los cambios." y el error general quedan al final, lejos del botón fijo. La pantalla no se desplaza al primer error | `movil/app/lavanderia/perfil.tsx:147-151` | La lavandería no sabe si guardó | Resultado junto al botón fijo; desplazar al primer campo con error |
| UX-23 | Media | App, todas | Piezas repetidas: el bloque de carga en 38 archivos (8 en A), "Por confirmar" en cuatro lugares, la pantalla de rechazo de B y C casi idéntica, la tarjeta de radio dos veces y las líneas de la dirección tres. `piezas/Esqueleto.tsx` existe pero A no la usa | `movil/src/administracion/usuarios/PorConfirmar.tsx`, `lavanderias/PorConfirmar.tsx`, `MarcaPorConfirmar.tsx`, `movil/app/administracion/avisos/nuevo.tsx:85`; `OpcionDeServicio.tsx:22-37` ≈ `OpcionDeDireccion.tsx:26-44` | Cada arreglo visual hay que hacerlo en varios lugares | Piezas `Cargando`, `PorConfirmar`, `OpcionDeRadio`, una sola pantalla de rechazo con parámetros y `lineasDeLaDireccion()` |
| UX-24 | Media | Landing y app | `#297899` (acción) sobre `#EDE9E2` (superficie hundida) da 4.09:1. Lo usan los enlaces del pie en todas las páginas públicas y "Cerrar" al presionar en el `Selector`. Sobre el fondo da 4.51:1, una centésima arriba. La tabla de contrastes del design system no corresponde a los tokens v0.2.0 | `servidor/resources/css/portada.css:717-721`, `servidor/resources/css/tokens.css:33,40`; `movil/src/piezas/Selector.tsx:142-144`; `vault/design-system/design-system.md:117-121` | Falla WCAG 1.4.3 en el pie | `accion_hover` (`#1F5A73`, 6.27:1) en esos dos lugares. Volver a medir la tabla del design system |
| UX-25 | Media | Panel | El color primario es `Color::Amber` y no hay `brandLogo`, `favicon` ni fuente | `servidor/app/Providers/Filament/AdminPanelProvider.php:34-36` | El panel no parece de la marca (`NSV-2026-001-v8.pdf:14:ANEXO A, Sección A.1`) | `Color::hex()` con el token `accion`, logo y favicon desde `config('landing.logo')`, fuente Nunito |
| UX-26 | Media | Landing | `public/favicon.ico` pesa 0 bytes y el layout no tiene `<link rel="icon">` | `servidor/public/favicon.ico`; `servidor/resources/views/publico/layout.blade.php:19-29` | Pestaña y resultado de Google sin icono | `<link rel="icon">` y `apple-touch-icon` desde configuración |
| UX-27 | Media | Landing | Las imágenes del hero y de descarga no tienen `width`/`height` ni `srcset`, y las fuentes no se precargan | `servidor/resources/views/portada/secciones/encabezado.blade.php:35`, `descarga.blade.php:43`; `servidor/resources/css/portada.css:15-29` | Salto de layout (CLS) y peor LCP en teléfono; `NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.2` pide 70 o más en PageSpeed | Dimensiones desde `config/landing.php` o `aspect-ratio`; `<link rel="preload" as="font">` para Nunito |
| UX-28 | Media | Panel | Ninguna tabla tiene filtros. Para hallar lavanderías y repartidores pendientes de aprobar (F-D01, F-D02) hay que recorrer la lista. Monitoreo ordena por `ventana_inicio` pero no la muestra | `servidor/app/Filament/Resources/Lavanderias/Tables/LavanderiasTable.php:28-46`; `Repartidores/Tables/RepartidoresTable.php:28-49`; `Usuarios/Tables/UsuariosTable.php:27-40`; `servidor/app/Filament/Pages/MonitoreoDePedidos.php:66-80` | Aprobar socios se vuelve lento al crecer | `SelectFilter` por estado y plaza; en Monitoreo, columnas de ventana y de lavandería |
| UX-29 | Media | Panel | El título del registro del repartidor es `tipo_vehiculo` | `servidor/app/Filament/Resources/Repartidores/RepartidorResource.php:38` | La miga de pan y la búsqueda dicen "Editar Moto" (inferencia del comportamiento estándar de Filament) | `getRecordTitle()` con el nombre o el correo de la cuenta |
| UX-30 | Media | Panel | El Escritorio muestra `FilamentInfoWidget` (versión y enlaces de Filament) | `servidor/app/Providers/Filament/AdminPanelProvider.php:39-46` | La primera pantalla del cliente no le sirve | Quitarlo; `->homeUrl()` hacia Indicadores o Monitoreo |
| UX-31 | Baja | App, B y C | Estados distintos comparten tono, y "confirmado" es ámbar en B y azul en C. El nombre va escrito, así que cumple | `movil/src/piezas/TarjetaDePedidoDeLavanderia.tsx:30-34`; `TarjetaDePedidoDeRepartidor.tsx:41-45` | Se distinguen mal de un vistazo | Mismo tono de "confirmado" en los dos módulos, o documentarlo en la adenda de ADR-0021 |
| UX-32 | Baja | App | Textos visibles en el componente, fuera de `textos.ts`; el acceso no tiene `textos.ts`; una ruta escrita a mano | `movil/app/inicio-de-sesion.tsx:47-82`, `registro.tsx:45-84`, `recuperar-contrasena.tsx:20-57`; `movil/src/piezas/Selector.tsx:144,165`, `Encabezado.tsx:25`; `movil/app/registro-de-repartidor.tsx:47` | Cambiar un texto obliga a buscarlo | `movil/src/acceso/textos.ts`, `movil/src/piezas/textos.ts` y una constante de ruta |
| UX-33 | Baja | App | Medidas sueltas: `borderWidth: 1` en 10 piezas y `ALTO_DEL_MAPA = 150` | P. ej. `movil/app/inicio.tsx:128,136`; `movil/src/administracion/indicadores/MapaDeCalor.tsx:40`; regla en `vault/design-system/componentes.md:128` | Contra "sin número suelto" | `grosor.control` y un token de alto |
| UX-34 | Baja | App | `CampoDeTexto` no tiene `returnKeyType` ni `onSubmitEditing` | `movil/src/piezas/CampoDeTexto.tsx:36-88` | "Siguiente" no pasa de campo y el inicio de sesión no se envía desde el teclado | Propiedades `alEnviar` y `siguiente` con `forwardRef` |
| UX-35 | Baja | App | El título del encabezado se corta en un renglón con letra grande | `movil/src/piezas/Encabezado.tsx:37` | "Pedido nuevo · 3 de 4" queda trunco | `numberOfLines={2}` |
| UX-36 | Baja | App | Accesibilidad menor: el avance de las informativas no se anuncia; la pregunta de entrega no es `header`; la etiqueta del interruptor no lo cambia; las estrellas quedan a 4 dp; la fila de lavandería es `button` y las demás `link`; el foco visible solo existe en `CampoDeTexto`; las hojas no respetan "reducir movimiento"; Suspender y Bloquear no se marcan destructivos | `movil/src/piezas/PuntosDeAvance.tsx:19-20`; `movil/app/pedido/direccion.tsx:181`; `movil/src/piezas/Interruptor.tsx:19-31`; `movil/src/historial/SelectorDeEstrellas.tsx:73`; `movil/src/administracion/lavanderias/FilaDeLavanderia.tsx:39`; `movil/src/piezas/Boton.tsx:47`; `Selector.tsx:129`; `movil/src/administracion/confirmar.ts:21-24` | Lector de pantalla, teclado y control por interruptor | Un ajuste por archivo, cada uno de pocas líneas |
| UX-37 | Baja | App, A | Las tarjetas tocables tienen un borde de 1.21:1 contra el fondo; `tokens.json` pide `borde_fuerte` en controles | `movil/src/piezas/TarjetaDeLavanderia.tsx:48`, `movil/src/historial/TarjetaDePedido.tsx:83` | La tarjeta casi no se distingue | `borde_fuerte` o `elevacion` |
| UX-38 | Baja | App, B y C | Ninguna lista usa `RefreshControl`: se actualiza por sondeo cada 30 s. El único botón fijo de la pantalla de trabajo es "Cerrar sesión" | `movil/app/lavanderia/pedidos/index.tsx:54`, `movil/app/repartidor/pedidos/index.tsx:66`; búsqueda de `RefreshControl`: 0 | No se puede forzar la actualización | `RefreshControl` con `consultarDeNuevo` (la misma lista, no es función nueva); "Cerrar sesión" al final del contenido |
| UX-39 | Baja | App, A | Tocar un aviso abre la app en el arranque, no en el pedido | `movil/src/avisos/*` (no se encontró navegación al abrir) | Un paso de más | **Sin escenario no hay código:** primero un escenario en la spec de `avisos` |
| UX-40 | Baja | Landing y correos | `lang="es"` en vez de `es-MX`; faltan `canonical` y `og:`; el `<title>` de la portada es solo `APP_NAME` | `servidor/resources/views/publico/layout.blade.php:18-29`; `servidor/resources/views/correo/confirmacion.blade.php:3` | SEO y vista previa al compartir (`NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.2` pide Search Console) | `lang="es-MX"`, `canonical`, `og:title`, `og:description` y `og:image` desde configuración |
| UX-41 | Baja | Landing | El mapa de cobertura acercado solo se mueve arrastrando: con teclado no (WCAG 2.1.1) | `servidor/resources/js/portada.js:59-60,66-97` | Teclado | Flechas cuando el lienzo tiene el foco |
| UX-42 | Baja | Panel | Sin datos, los mapas se centran en lat 0, lng 0. Una gráfica vacía dibuja ejes sin mensaje | `servidor/resources/views/filament/widgets/indicadores/mapa-de-calor.blade.php:89-94`; `filament/pages/monitoreo-de-pedidos/mapa.blade.php:47`; `servidor/app/Filament/Widgets/Indicadores/PedidosTotalesGrafica.php:43-57` | El primer día el panel se ve roto | Centro en las plazas activas (`ZonasDeLaCobertura`); "Sin pedidos en el rango" |
| UX-43 | Baja | Panel | Testimonios, Prensa y la operación quedan sin grupo; las dos páginas de comisiones usan el mismo icono | `servidor/app/Filament/Pages/ComisionGlobal.php:29`, `ComisionesPorLavanderia.php:39` | Navegación desordenada | Grupos "Operación" y "Portada"; iconos distintos |
| UX-44 | Baja | Panel | Formularios sin tipo de campo: correo sin `->email()`, teléfono sin `->tel()`, precio sin `->numeric()`, horas como texto | `servidor/app/Filament/Resources/Repartidores/Schemas/RepartidorForm.php:28-31`; `Lavanderias/Schemas/LavanderiaForm.php:105,118-119` | El servidor valida, pero el formulario no ayuda a llenarlo | `->email()`, `->tel()`, `->numeric()->prefix('$')`, `TimePicker` |
| UX-45 | Baja | Landing | Si el envío de un formulario se rechaza, el foco no va al primer error | `servidor/resources/views/components/portada/campo.blade.php:35-37` | Lector de pantalla | Resumen con `role="alert"` o foco en el primer `aria-invalid` |
| UX-46 | Baja | Correos | "Recolección" (fecha) y "Recogida" (dirección) se confunden; no hay pie con contacto ni aviso de privacidad, ni logo | `servidor/resources/views/correo/confirmacion.blade.php:16-18`; `confirmacion-texto.blade.php:10-12` | Confusión del usuario | "Dirección de recogida" y "Dirección de entrega"; pie con contacto y enlace al aviso de privacidad |
| UX-47 | Baja | Panel y landing | El testimonio no tiene tope de largo; la llamada a descargar la app no se repite después de la sección 4 | `servidor/app/Filament/Resources/Testimonios/Schemas/TestimonioForm.php:25-28`; `portada/secciones/encabezado.blade.php:27`, `descarga.blade.php:27` | Tarjetas desiguales; menos conversión | `->maxLength()` con el tope que decida EL CLIENTE (DD-117); un enlace a `#descarga` en el pie |

## Lo que está bien hecho

- **Tokens y marca:**
  - El tema de la app se genera desde `tokens.json` y coincide.
  - La landing no tiene hex sueltos, y el acento Limón lleva texto Tinta.
  - La marca sale siempre de `nombreDeLaApp()`, `config('app.name')` y `landing.*`.
- **Accesibilidad de base:**
  - Los controles miden 48 dp o más (el botón principal, 52).
  - Los roles y estados (radio, tab, `selected`, `busy`) están bien puestos y `allowFontScaling` nunca se desactiva.
  - Las gráficas y tablas de la administración tienen alternativa de texto.
  - La landing tiene un solo `h1`, landmarks, enlace para saltar al contenido, foco de 3 px y respeta el movimiento
    reducido.
- **Doble envío y confirmaciones:**
  - Las acciones de la app tienen guardas con `useRef` y botón `ocupado`.
  - Bloquear, suspender, dar de baja, conciliar y las comisiones confirman, en la app y en el panel.
- **Textos:** todo en español, con tuteo constante, y los mensajes de red y de plazo de espera están traducidos.
- **Formularios:**
  - En la app, los campos tienen `keyboardType`, `autoComplete` y `textContentType`.
  - En la landing tienen `label`, `autocomplete`, `aria-invalid` y `aria-describedby`.
- **Panel:** montos en MXN con `es_MX` (`servidor/app/Finanzas/Pesos.php:15`) y tablas con estado vacío.

## Huecos de contrato vistos de paso

No son defectos de interfaz: ya tienen su DD y siguen abiertos.
- **Filtro por disponibilidad de F-A04:** no existe (DD-083).
- **"Repetir pedido" de F-A13:** no existe (DD-107).
- **OXXO Pay de F-A10:** la pantalla de pago solo ofrece tarjeta (DD-056).
- **Métodos de pago en el perfil (F-A15):** no existen (DD-055).
- **Estados Abierta, Sin cupo y Cerrada de la tarjeta de lavandería:** no existen. "Cerrada" espera DD-078 y "Sin cupo"
  DD-099 (`movil/src/alta-lavanderias/FormularioDeLaLavanderia.tsx:21`); "Abierta" no tiene DD propia.

## Lista de correcciones para Arthur, por lote

Casi todas corrigen cómo se ve o se usa algo que ya existe y tiene su escenario. Las que no tienen escenario ni cita del
contrato van marcadas **escenario primero**: si al escribirlo no encuentra cita, es posible Orden de Cambio
(CLAUDE.md §2-bis) y no se construye.

1. **Lote 1, piezas que arreglan muchas pantallas de un golpe:**
   - UX-01 (teclado en `Pantalla`).
   - UX-02 (`ErrorConReintento` y `reintentar` en los hooks).
   - UX-23 (`Cargando`, `PorConfirmar`, `OpcionDeRadio`).
   - UX-34 y UX-35 (`CampoDeTexto` y `Encabezado`).
   - UX-12 (variante de `Pantalla` con lista).
2. **Lote 2, interacción que puede dañar datos o confundir:**
   - UX-03 (**escenario primero**).
   - UX-07, UX-09, UX-10 y UX-19.
   - UX-04 y UX-05 en el panel.
3. **Lote 3, retroalimentación y lectura:** UX-08, UX-15, UX-18, UX-22, UX-24, UX-14 y UX-11.
4. **Lote 4, panel y landing antes de acreditar A.4.2:** UX-25 a UX-27, UX-29, UX-40, UX-42 a UX-45, y
   **escenario primero** para UX-28 (filtros y columnas), UX-30 (página de inicio del panel) y UX-46 (pie del correo).
5. **Lote 5, pulido:**
   - UX-31 a UX-33, UX-36 a UX-38 y UX-41.
   - UX-16 y UX-39: **escenario primero**.
6. **Pendiente de EL CLIENTE y de Nadir:** UX-06 (contenidos, DD-117), UX-17 (DD-011), UX-21 (decisión) y UX-47 (el
   tope de largo y, **escenario primero**, el enlace a `#descarga`).

## Preguntas abiertas

- **Arthur:**
  - ¿Se acepta el orden de los lotes?
  - ¿UX-03 entra como escenario nuevo en `openspec/changes/repartidor` y en el de la lavandería?
  - ¿Hay algún escenario de `lavanderias-cercanas` para el permiso negado (UX-16)?
  - F-D07 dice "segmentado o global", pero `CreateAvisoMasivo.php` documenta que el aviso es solo global: ¿cuál es su
    spec?
  - No existe `servidor/lang/` y el idioma de respaldo es `en` (`servidor/config/app.php:115`). ¿Todos los 422 que
    llegan a la app están en español?
- **Nadir:**
  - ¿Se queda "Por confirmar · DD-NNN" a la vista de la administración de EL CLIENTE (UX-21)?
  - ¿Se le vuelve a pedir a EL CLIENTE el contenido de la portada y de la bienvenida (DD-117)?
  - ¿Cuáles son los cinco momentos de aviso (DD-011, abierta desde 2026-09-27)? De eso depende UX-17.
- **EL CLIENTE (por medio de Nadir):** el lema, las ilustraciones de bienvenida, los textos de la portada y el tope de
  largo de los testimonios.

## Comandos ejecutados

```bash
git fetch --all --prune
git worktree add --detach <scratchpad>/h5 arthur/feat/h5-tablero-admin   # 265a1e7
git merge-base --is-ancestor arthur/feat/h3-concilio arthur/feat/h5-tablero-admin   # sí, y h4 e integración también
git diff --stat arthur/feat/h3-concilio arthur/feat/h5-tablero-admin -- movil servidor
grep -rEn "#[0-9A-Fa-f]{6}\b" movil/app movil/src --include=*.tsx   # fuera de src/tema: 1
grep -rn "KeyboardAvoidingView\|automaticallyAdjustKeyboardInsets" movil/app movil/src
grep -rn "RefreshControl\|rutaDeAyuda\|gestureEnabled\|BackHandler" movil/app movil/src
grep -rn "Contenido de prueba\|x-portada.de-prueba" servidor/resources/views
python -c "<razón de contraste WCAG>"   # 4.09, 4.51 y 6.27 para los pares de UX-24
```

Se leyeron directamente, para verificar, los archivos citados en UX-01 a UX-07, UX-09, UX-11, UX-21, UX-24 a UX-26 y
UX-29.
