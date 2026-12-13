---
estado: vigente
grado: C
fuente: sesión con Arthur Naranjo del 2026-12-07
fecha: 2026-12-07
dueño: Arthur Naranjo
---
# Acta — 2026-12-07 — El cambio a Stripe y cómo se separan los papeles

Participantes: Arthur Naranjo · Claude Code.

Continúa la numeración de [[acta-2026-12-03-preparacion-de-la-reunion]], que llega hasta C-253.

## Declaraciones de Arthur (grado C)

- C-254. "Tenemos autorizado el cambio de conekta por spray, autorizado por el cliente en una reunion". Se lee como
  Stripe, como en C-243. No dijo la fecha de la reunión ni si la hoja del cambio quedó firmada. El cambio vale con la
  Orden de Cambio firmada por las dos partes (`NSV-2026-001-v8.pdf:8:Cláusula IV`; `:12:Cláusula XIV`; `CLAUDE.md`
  §2-bis, punto 3), así que DD-079 sigue abierta hasta saber si se firmó.
- C-255. "Ahora si lo unico que queda es lo siguiente definir como vamos a separar lo de cliente, lavandi,
  administrador, y repartidor/receptor (el que va por la ropa)". Es DD-053: cómo llega cada papel a su módulo. "Lavandi"
  se lee como el socio lavandería, el segundo de los cuatro módulos (`NSV-2026-001-v8.pdf:3:Cláusula I`).
- C-256. Sobre la propuesta de Claude para DD-053: "al momento del registro debemos preguntar que quieres hacer,
  cliente, repartidor?". Las lavanderías se unen desde la administración ("ya teniamos la gestion desde el
  administrador"), no desde el registro. Pregunta "como abriran sesion, se les dara una cuenta o como sera?".
- C-257. "Hay que auditar la app, aun sigue pendiente mejorarla". Uno de los temas: hoy el repartidor "solo presiona el
  boton y ya dice que la recolecto". Hay que pedirle fotos de lo que recolecta, "sin que pueda acceder a la galeria
  solo a la camara", y "al terminar de manera automatica guarde esa evidencia y ahora si cambie a recolectado".
  Es la decisión de Arthur sobre DD-110 para la recolección, como ya proponía C-241; DD-110 la responde EL CLIENTE,
  vía Nadir. El contrato guarda "las evidencias de entrega"
  (`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3`; BR-29).
- C-258. "De lo que vimos con el cliente la comision queda colocada en un 20% definido (obviamente mutable pero
  inicial ya predeterminado sera el 20%)". Responde en parte DD-020: falta sobre qué se calcula (solo el lavado o
  también el envío) y desde cuándo aplica un cambio.
- C-259. Cancelaciones: se puede cancelar hasta 30 minutos antes de la recolección, y "se reembolsa el dinero
  (transferencia SPEI)"; pasados esos 30 minutos "ya no se recupera el dinero y se pierde ese servicio". Arthur lo
  liga a que la app fija los tiempos de recolección según el trayecto. El contrato pide elegir la recolección en
  ventanas de 1 hora (`NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3`, Módulo A #8). Claude lo lee como 30 minutos
  antes de que empiece la ventana elegida; falta que Arthur lo confirme. Responde DD-016.
- C-260. Sobre quién asigna el repartidor: "pueden ser ambos". Si la lavandería ofrece servicio a domicilio con sus
  repartidores directos, "lavanderia asigna". Si son externos, gente que quiere trabajar un rato "como digamos uber o
  didi", se mete y recolecta. Responde DD-014 y toca DD-022. El contrato excluye la "asignación automática"
  (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`, Módulo C) y describe "pedidos asignados" que el repartidor acepta
  o rechaza con motivo. La parte de los externos se revisa contra `CLAUDE.md` §2-bis antes de construirla.
- C-261. Sobre el envío: "hay que usar geocercas para determinar desde la zona y el tiempo u hora pico", más caro en
  las horas de más trabajo, o gratis después de cierto peso o monto, "pero eso ya hay que analizarlo con el
  cliente". Es una propuesta de Arthur, no una decisión del cliente. DD-019 y DD-025 siguen abiertas.
- C-262. "Esto es extra": diapositivas para que el cliente se acerque a las lavanderías y les ofrezca unirse. Una
  normal, otra para lavanderías de barrio, "con poca experiencia o nocion sobre un negocio digital", y otra a
  criterio de Claude. El kit de prospección (C-116) tenía un límite escrito de 12 piezas y una ronda de cambios;
  estas van por encima de ese límite, como dice Arthur.
- C-263. Sobre la auditoría ([[auditoria-de-la-app-2026-12-07]]): "1 pedir fotos", es decir, la lavandería también
  toma fotos al marcar Recolectado (hallazgo A1). "2 si tambien obligatoria": la foto al entregar también es
  obligatoria (A3). Con C-257, Arthur decide DD-110 (fotos obligatorias al recolectar y al entregar, solo con la cámara) y se
  construye; falta que EL CLIENTE, vía Nadir, lo confirme. La foto al recolectar no está en `:20`, que solo guarda las
  de entrega: puede ser Orden de Cambio (CLAUDE.md §2-bis).
  "3. si fixea": se arregla lo que la auditoría marca como trabajo nuestro, sin bloqueo.

## Preguntas abiertas

- ¿Quedó firmada la hoja del cambio a Stripe? Sin firma, Stripe no se construye (DD-079).
- DD-053: cómo abre sesión la lavandería que da de alta la administración. Claude propuso una invitación por correo
  con un enlace para crear la contraseña; falta la respuesta de Arthur.
