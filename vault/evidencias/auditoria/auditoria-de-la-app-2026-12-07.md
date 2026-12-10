---
estado: vigente
grado: B
fuente: auditoría de solo lectura del código de movil/ y servidor/ de la rama feat/h5-tablero-admin en 265a1e7, pedida por Arthur el 2026-12-07 (C-257); cada hallazgo con su ruta:línea en esa rama; las DD y C-NN citados, de vault/meta/deuda-de-decision.md y acta-2026-12-07-stripe-y-papeles.md
fecha: 2026-12-07
dueño: Arthur Naranjo
---
# Auditoría de la app (2026-12-07)

Arthur pidió "auditar la app, aun sigue pendiente mejorarla" (C-257). El ejemplo que dio fue el del repartidor, que
marcaba "Recolectado" de un toque y sin evidencia. Ese caso se corrige aparte, en la rama
`feat/repartidor-fotos-de-recoleccion`, y aquí no se repite.

**Cómo se hizo.** Un agente revisó en modo de solo lectura `movil/` y `servidor/` de `feat/h5-tablero-admin` (265a1e7),
en cinco frentes:
1. acciones de un toque que cambian un pedido, dinero o cuentas;
2. el contrato contra lo construido;
3. la usabilidad para gente con poca experiencia, con las pautas de
   [[investigacion-acceso-y-papeles]] §5;
4. la autorización;
5. lo que choca con lo decidido el 2026-12-07.

"Confirmado" quiere decir que se vio en el código; "probable", que no se comprobó del todo. Las rutas son de esa rama.

**Límites.**
- No se corrió la app, no se corrieron las pruebas y no se midió nada en un teléfono.
- No se revisaron las ramas `lote/*`, `admin/*` y `tablero/*`.
- Del panel Filament se revisaron solo las acciones, los textos y las confirmaciones.
- De la landing se revisaron solo los formularios.

## Prioridad alta

| # | Módulo | Hallazgo | Evidencia | Arreglo sugerido | ¿Dentro del contrato? |
|---|---|---|---|---|---|
| A1 | B, servidor | **Confirmado.** La lavandería también marca "Recolectado" de un toque y sin foto, aunque un repartidor ya aceptó el pedido. La corrección de C-257 solo toca la ruta del repartidor | `servidor/app/Pedidos/CambioDeEstado.php:68` y `:89`; `movil/src/pedidos-lavanderia/useAccionesDeLaLavanderia.ts:71-74` | Que la lavandería no pueda marcar Recolectado si hay un repartidor aceptado, o que pida las mismas fotos | El botón sí (Módulo B #3); la evidencia depende de DD-110 y DD-022 |
| A2 | B | **Confirmado.** "Aceptar", "En proceso", "Listo" y "En proceso de entrega" cambian el pedido al primer toque, sin confirmación y sin forma de regresar. El botón dice el estado, no la acción. **Probable:** la lista se refresca cada 30 s y una tarjeta puede moverse bajo el dedo | `movil/src/piezas/TarjetaDePedidoDeLavanderia.tsx:82-94`; `movil/app/lavanderia/pedidos/index.tsx:83-85`; `servidor/app/Pedidos/CambioDeEstado.php:64-73` | Un verbo en el botón ("Marcar como Listo") y `confirmar()` con el folio, o un "Deshacer" de unos segundos | Sí |
| A3 | C | **Confirmado.** "Marcar entregado" se toca sin foto y sin confirmación; el servidor acepta la foto como opcional | `movil/app/repartidor/pedidos/entrega/[id].tsx:9-10,59-61`; `servidor/app/Repartidores/EvidenciaDeEntrega.php:26-27` | Foto obligatoria al entregar, como al recolectar (lo proponía C-241) | Depende de DD-110 |
| A4 | A, servidor | **Confirmado.** Si la lavandería rechaza un pedido pagado, el usuario no recibe aviso ni ve estado, y no hay operación de reembolso en la pasarela | `servidor/app/Pedidos/CambioDeEstado.php:163-166`; `servidor/config/avisos.php:46-62`; `servidor/app/Cobro/Pasarela.php:25-75` | Mínimo: aviso y estado visible con el contacto de soporte; después, el reembolso | Depende de DD-103 y DD-016 |
| A5 | A, servidor | **Confirmado.** La cancelación no existe: no hay ruta, botón ni estado; el resumen dice "Política de cancelación: Por confirmar" | `servidor/routes/api.php:105-141`; `servidor/app/Models/Pedido.php:73`; `movil/app/pedido/resumen.tsx:143-146` | Ruta de cancelación con la regla de C-259 contra `ventana_inicio`, revisada en el servidor, y el registro del reembolso | Depende de DD-016 (C-259) |
| A6 | C, servidor | **Confirmado.** Nadie puede asignar un pedido a un repartidor: solo el sembrado de desarrollo. El recorrido completo del A.4.3 no cierra en producción | `servidor/app/Models/PedidoAsignacion.php:17`; `servidor/app/Autorizacion/Autorizacion.php:460-465`; `servidor/app/Models/Repartidor.php:48` | Construir C-260: la lavandería asigna a sus repartidores, lo que exige ligar el repartidor a una lavandería | Depende de DD-014; los externos, contra la exclusión de la p. 18 |
| A7 | B, servidor | **Confirmado.** En producción no se puede crear una cuenta de socio lavandería | `servidor/app/Identidad/AltaDeCuenta.php:28`; `servidor/routes/administracion/lavanderias.php:4-6` | Alta desde la administración con invitación por correo (C-256) | Depende de DD-053 |
| A8 | C | **Confirmado.** La pantalla de registro del repartidor existe, pero nada lleva a ella | `movil/src/repartidor/rutas.ts:8`; `movil/app/_layout.tsx:94` | En el registro, "¿Quieres pedir o repartir?" (C-256) | Depende de DD-053 |
| A9 | A, servidor | **Confirmado.** Una lavandería pendiente, sin alta, aparece al usuario y recibe pedidos pagados; no existe la transición de pendiente a activa | `servidor/app/Models/Lavanderia.php:147-155`; `servidor/app/Lavanderias/EstadoDeLaLavanderia.php:24-40`; `servidor/app/Http/Controllers/Api/PedidosController.php:219-224` | Dejar fuera a las pendientes y agregar "Dar de alta" | Depende de DD-083 y DD-053 |
| A10 | A, servidor | **Confirmado.** El pago no funciona de punta a punta: el cobro no se crea mientras DD-012 no fije el monto, los avisos de Conekta se rechazan y no hay OXXO Pay | `servidor/app/Cobro/CobroQueNoSePaga.php:15-20`; `servidor/app/Cobro/PasarelaConekta.php:19-20,123-126,263` | La autenticidad de los avisos es trabajo nuestro (DD-102); el cobro, cuando DD-012 fije el monto | Depende de DD-012, DD-056 y DD-079 |
| A11 | A | **Confirmado.** "Confirmar y pagar" se toca sin ver el monto | `movil/app/pedido/resumen.tsx:129,142`; `movil/app/pedido/pago/[id].tsx:15-16` | Mostrar el monto antes del botón | Depende de DD-012 |
| A12 | A, B, C | **Confirmado.** Con la sesión revocada, las pantallas muestran el error general y nunca llevan al inicio de sesión. La administración sí lo resuelve | `movil/src/configuracion/api.ts:119-120`; `movil/src/administracion/api.ts:7,47` | Llevar a la app común el manejo del 401 de la administración | Sí |

## Prioridad media

| # | Módulo | Hallazgo | Evidencia | Arreglo sugerido | ¿Dentro del contrato? |
|---|---|---|---|---|---|
| M1 | A | **Confirmado.** "Cerrar sesión" del usuario no pide confirmación y está bajo "Pedido nuevo" | `movil/app/inicio.tsx:57,93-115` | Usar `CerrarSesion`, que ya confirma | Sí |
| M2 | C | **Confirmado.** "Aceptar" y "En tránsito" del repartidor cambian al primer toque | `movil/src/piezas/TarjetaDePedidoDeRepartidor.tsx:98-111` | Verbo en el botón y `confirmar()` | Sí |
| M3 | D, panel | **Confirmado.** "Mandar aviso" del panel sale a todos sin confirmación | `servidor/app/Filament/Resources/AvisosMasivos/Pages/CreateAvisoMasivo.php:46-49` | `requiresConfirmation()` con el número de teléfonos | Sí |
| M4 | D | **Confirmado.** El porcentaje global se guarda sin confirmación y acepta de 0 a 100 | `movil/app/administracion/comisiones.tsx:114-120`; `servidor/app/Filament/Pages/ComisionGlobal.php:52-64` | Confirmar "de X % a Y %, para N lavanderías" | Sí |
| M5 | D, servidor | **Confirmado.** Suspender o dar de baja una lavandería solo la oculta: el socio sigue entrando y moviendo pedidos | `servidor/app/Autorizacion/Autorizacion.php:258-261,419-434` | Definir qué puede cada estado y revisarlo en `pedidosDeLaLavanderia()` | Depende de DD-104 |
| M6 | C, servidor | **Confirmado el dato; el riesgo es probable.** El repartidor ve la dirección completa antes de aceptar; con repartidores externos la verían muchos | `servidor/app/Http/Resources/PedidoDelRepartidorResource.php:160-161` | Antes de aceptar, solo colonia y ventana | Depende de DD-014 |
| M7 | B | **Confirmado.** La lavandería no ve la dirección del cliente ni puede marcar Entregado: no podría despachar con su gente (C-260) | `servidor/app/Http/Controllers/Api/PedidosDeLaLavanderiaController.php:61,124-125`; `servidor/app/Pedidos/CambioDeEstado.php:72` | Decidirlo junto con la asignación | Depende de DD-022 y DD-014 |
| M8 | C | **Confirmado.** El repartidor que aceptó no puede soltar el pedido; si se le suspende, nadie lo reasigna | `servidor/app/Repartidores/RespuestaDelRepartidor.php:68-70,89-97` | Liberar o reasignar | Depende de DD-014 y DD-104 |
| M9 | A | **Confirmado.** Se puede borrar la cuenta con un pedido pagado en curso | `servidor/app/Identidad/BorradoDeCuenta.php:13-24` | Advertir o impedir mientras haya un pedido en curso | Depende de DD-109 y DD-016 |
| M10 | D | **Confirmado.** No hay 20 % de fábrica y ningún porcentaje se aplica a los pedidos | `servidor/app/Comisiones/PorcentajesDeComision.php:20,28-29`; `movil/app/administracion/comisiones.tsx:18` | Sembrar el global en 20 % (C-258) y calcular cuando se defina la base | Depende de DD-020 |
| M11 | D | **Confirmado.** Faltan la comisión del repartidor y las comisiones del periodo en los reportes | `servidor/routes/administracion/comisiones.php:7-9`; `servidor/routes/administracion/reportes-financieros.php:8-11` | Cuando se respondan las DD | Depende de DD-019, DD-020 y DD-013 |
| M12 | B, C | **Confirmado.** El historial y las estadísticas no muestran la calificación; el código dice que espera DD-052, ya respondida (C-200) | `movil/app/lavanderia/historial.tsx:9-10`; `movil/app/repartidor/historial.tsx:9-10` | La calificación es trabajo nuestro; el monto espera | Sí (la calificación) |
| M13 | A | **Confirmado.** Los reportes de soporte se guardan y nadie los ve | `servidor/app/Http/Controllers/Api/ReportesDeSoporteController.php:25` | Vista en la administración | Depende de DD-108 |
| M14 | Landing | **Confirmado.** Los formularios de la landing no se entregan a nadie | `servidor/app/Http/Controllers/FormularioDeLaPortadaController.php:17-20` | Definir el destino | Depende de DD-119 |
| M15 | B | **Confirmado.** El horario se fija con 24 interruptores por día durante 7 días | `movil/src/alta-lavanderias/FormularioDeLaLavanderia.tsx:331-357` | Rango por día, con "Copiar a todos los días" | Sí |
| M16 | Todos | **Confirmado.** "Regresar" es solo "‹", sin palabra | `movil/src/piezas/Encabezado.tsx:25,31` | "‹ Atrás" | Sí |
| M17 | D, panel | **Confirmado.** En pantalla aparecen números de decisión ("Por confirmar · DD-053", "(DD-104)") | `movil/src/administracion/MarcaPorConfirmar.tsx:19-21`; `servidor/app/Filament/Resources/Lavanderias/Actions/AccionesDeEstado.php:51` | "Todavía no está definido"; la DD solo en el código | Sí |
| M18 | A, B, C | **Confirmado.** Errores en 14 pt y notas en 12 pt | `movil/src/piezas/MensajeDeError.tsx:23`; `movil/src/tema/theme.ts:75-76` | Subirlos al tamaño del cuerpo | Sí |

## Prioridad baja

| # | Módulo | Hallazgo | Evidencia | ¿Dentro del contrato? |
|---|---|---|---|---|
| B1 | A | Falta "Repetir pedido" | `movil/src/historial/TarjetaDePedido.tsx:12` | Depende de DD-107 |
| B2 | A, B | El lavado en seco no se registra ni se elige | `servidor/app/Lavanderias/ServicioAdmitido.php:15-16,36-37` | Depende de DD-010 |
| B3 | A | Falta el filtro de disponibilidad | `movil/src/cercanas/FiltrosDeLaBusqueda.tsx:1-4` | Depende de DD-083 |
| B4 | D | Faltan el filtro de usuarios activos y los avisos segmentados | `servidor/routes/administracion/usuarios.php:7-9`; `servidor/routes/administracion/avisos-masivos.php:4-5` | Depende de DD-111 y DD-113 |
| B5 | A | No existe la entrada con Apple; **probable** que falten los avisos en iPhone | `servidor/app/Autorizacion/Autorizacion.php:253-254` | Depende de DD-069 |
| B6 | Servidor | Mensajes con jerga ("5120 KB", "token") | `servidor/app/Lavanderias/ReglasDeLaLavanderia.php:134-137`; `servidor/app/Http/Requests/SesionConGoogleRequest.php:34` | Sí |
| B7 | Servidor | **Probable.** No existe `lang/es` y el respaldo es inglés | `servidor/config/app.php:113-115` | Sí |
| B8 | Seguridad | El registro, el del repartidor y la entrada con Google no tienen límite de intentos | `servidor/routes/api.php:36,40,43` | Sí |
| B9 | D, panel | Lo destructivo no va en rojo; "Dar de baja" va en gris | `movil/src/administracion/confirmar.ts:20-24`; `servidor/app/Filament/Resources/Lavanderias/Actions/AccionesDeEstado.php:30` | Sí |
| B10 | Inicio | Las pantallas informativas no tienen "Atrás" y dicen "Siguiente" | `movil/app/informativa/[numero].tsx:51-52` | Sí |
| B11 | A, B, D | Jerga en pantalla: "ventana", "Guardar .csv", "Aviso a un segmento", "Conciliar con la pasarela" | `movil/src/agenda/textos.ts:9-10`; `movil/src/administracion/avisos/textos.ts:33-35` | Sí |

## Cómo se reparte

- **Trabajo nuestro, sin bloqueo:**
  - A2, A12;
  - M1 a M4, M12, M15 a M18;
  - B6 a B11.

  M6 (ocultar la dirección antes de aceptar) es prudente desde ya, se decida como se decida DD-014.
- **Se puede construir con lo decidido el 2026-12-07:**
  - A1, A6 a A8 y M10, con DD-053 confirmada;
  - A5, con lo que falta de C-259.
- **Espera a EL CLIENTE o a Nadir:**
  - A3 (si la foto de la entrega también es obligatoria);
  - A4, A9, A10, A11, M5, M7 a M9, M11, M13 y M14;
  - B1 a B5.

## Estado de los arreglos (2026-12-08)

Con C-263 ("si fixea") se trabajaron dos ramas desde `feat/h5-tablero-admin` (265a1e7). Ninguna está subida todavía.

- **`feat/repartidor-fotos-de-recoleccion`** (3 commits): A1, A2, A3 y M2.
  - Las fotos son obligatorias al recolectar (repartidor y lavandería) y al entregar, solo con la cámara.
  - El máximo de 5 fotos lo fija el servidor (`servidor/config/fotos.php`).
  - Los botones de estado llevan verbo y piden confirmar con el folio.
- **`fix/auditoria-de-la-app`** (17 commits): A9, A12, M1, M3, M4, M6, M10, M15 a M17 y B7 a B11 quedaron hechos.
  Quedaron a medias:
  - M12: el usuario todavía no califica al repartidor, así que el repartidor ve "Sin calificar".
  - M18: faltan las notas de 12 pt de las tarjetas de pedido, que tocaba la otra rama.
  - B6: `MarcarPedidoDelRepartidorRequest.php` sigue diciendo "KB".
  - A9: se construyó el alta de la lavandería pendiente, no la invitación por correo (DD-053).

**Decisiones técnicas de los agentes,** que se pueden revertir:
- M10: el 20 % global de fábrica rige desde el 2026-09-07. Desde cuándo aplica un cambio sigue en DD-020.
- M15: un día nuevo con recolección empieza de 09:00 a 18:00.
- M6: antes de aceptar, el repartidor ve la colonia y el municipio.
- B11: "Guardar para Excel" y "Guardar para otros programas".

**Antes de unirlas:**
- Las dos ramas chocan en tres archivos: `movil/src/administracion/confirmar.ts`, `movil/src/repartidor/api.ts` y
  `movil/__tests__/apoyo/repartidor.ts`.
- Las pruebas de la rama de las fotos que buscan "Regresar" tienen que buscar "Atrás" (M16).
- `expo-doctor` falla en las dos ramas y en la base: Expo publicó parches de `expo`, `expo-file-system`,
  `expo-location` y `expo-router`.

**Unidas el 2026-12-09** en `fix/auditoria-y-fotos` ([[acta-2026-12-09-landing-y-arreglos]], decisión 1):
- se resolvieron los tres choques;
- se cerraron B6 y M18;
- se aplicaron los parches de Expo;
- la CI completa pasa en local;
- se armó el APK.

Quedan a medias M12 y A9, por lo que dicen arriba.

**Sigue abierto:** A4 a A8, A10, A11, M5, M7 a M9, M11, M13, M14 y B1 a B5.
