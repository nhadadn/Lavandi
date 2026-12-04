---
estado: vigente
grado: C
fuente: sesión con Nadir Hadad Navarrete
fecha: 2026-12-03
dueño: Nadir Hadad Navarrete
---
# Acta — 2026-12-03 — Preparación de la reunión y presentación para lavanderías

Participantes: Nadir Hadad Navarrete · Claude Code.
Continúa la numeración del acta de Arthur del mismo día (`acta-2026-12-03-preparacion-de-la-reunion.md`, C-250 a C-253,
rama `reporte-cliente/lavandi`, sin unir a `main` el 2026-12-03). Si su PR entra después, la numeración ya no choca.
Fase(s) de la sesión: relación con EL CLIENTE (fuera de las fases del cimiento).

## Declaraciones (grado C)
Cada renglón es citable como `vault/meta/actas/acta-2026-12-03-presentacion-para-lavanderias.md:línea` o por su `C-NN`.

- C-254 (Nadir Hadad Navarrete). "Tendremos una sesión de seguimiento con el cliente Alfredo Molina. Participará
  Arthur. [...] Quisiera que Arthur llevara la sesión, sin embargo yo estoy fungiendo como Key Account Manager."
  El vault registra al interlocutor como Alfredo Navarrete. Lo aclara C-261.
- C-255 (Nadir Hadad Navarrete). "El usuario es una persona que no conoce de tecnologías, inclusive batalla para
  unirse a una llamada en Teams."
- C-256 (Nadir Hadad Navarrete). "El cliente percibe desinterés de nuestra parte. Sin embargo, consideramos que
  tenemos un gran avance del contrato."
- C-257 (Nadir Hadad Navarrete). "Él está pensando que debemos de hacerle contenido e inclusive diapositivas para
  ir a hablar y prospectar a lavanderías." Y después: "él quiere diapositivas para prospectar lavanderías y tener
  material. Revisé el kit y no veo tal cual diapositivas."
- C-258 (Nadir Hadad Navarrete). "Quisiera dejar en claro que nuestra principal tarea es el desarrollo de la
  aplicación, que hemos hecho un ahorro en las cuentas ya que aún no las ha pagado y ya tenemos un gran avance."
- C-259 (Nadir Hadad Navarrete). Al ver las 9 láminas de la pieza 4: "Prepares una versión mucho más completa en
  base a nuestro avance con la app". Pasa el límite de la cortesía del kit (12 piezas y una ronda de cambios, C-119,
  C-127): Nadir lo decide como cortesía adicional. No entra al contrato (`obligaciones-ejecutivas.md`, sección C).
- C-260 (Nadir Hadad Navarrete). Ante la propuesta de dejar listo el mensaje con las diapositivas para Alfredo:
  "Si, hazlo".
- C-261 (Nadir Hadad Navarrete). "Es Alfredo Navarrete, cierra la DD-143". Corrige el nombre de C-254: el
  interlocutor es Alfredo Navarrete, como lo registra el vault desde el 2026-09-07. El contrato lo nombra C. Alfredo
  Navarrete Molina (`vault/contrato/nota-de-saneamiento.md:25`): "Molina" es su segundo apellido.
- C-262 (Nadir Hadad Navarrete). "el cliente menciona que espera que los repartidores se eligan segun UBER,DIDI, la
  lavendería misma, o un perfil que quiera entrar a trabajar como repartidor" (literal). Repite lo que marcó en el formulario
  del 5 de noviembre (`2026-11-05-reporte-del-formulario.md:118`).
- C-263 (Nadir Hadad Navarrete). Ante la propuesta de preparar la Orden de Cambio para conectar Uber y DiDi:
  "Sí, prepáralo".

## Decisiones tomadas en la sesión
| # | Decisión | Opciones consideradas | Quién decide | ADR / nota resultante |
|---|---|---|---|---|
| 1 | Arthur lleva el contenido de la reunión; Nadir abre, cierra y atiende la cuenta | — | Nadir (C-254) | [[2026-12-03-guia-de-la-reunion-de-seguimiento]] |
| 2 | Las diapositivas que pide el cliente son la pieza 4 del kit, que ya existe; se le mandan sueltas, en PDF y PowerPoint, con el aviso de que los campos «Por definir» los llena él | Hacer una presentación nueva | Nadir (C-260). **Reemplazada por la decisión 3** | [[2026-12-03-envio-de-la-presentacion-para-lavanderias]] |
| 3 | Pieza 12 del kit: presentación completa de 17 láminas con las pantallas de la app, notas para quien presenta y un pendiente nuevo (cada cuánto se le paga a la lavandería). Es la que se le manda al cliente | Mandar solo la pieza 4 | Nadir (C-259) | [[encargo-kit-de-prospeccion]], [[2026-12-03-envio-de-la-presentacion-para-lavanderias]] |
| 4 | Repartidores: el perfil que quiera trabajar como repartidor y la gente de la lavandería registrada como repartidor caben en el Módulo C sin costo (`NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3`), sujetos a DD-014 y DD-022. Uber y DiDi están fuera del contrato (C-129): se prepara un borrador de Orden de Cambio, sin enviar | Construirlo sin Orden de Cambio | Nadir (C-263) | [[2026-12-03-oc-borrador-reparto-con-uber-y-didi]], DD-144 |

## Preguntas abiertas que salieron de la sesión
| # | Pregunta | Bloquea | Dónde vive |
|---|---|---|---|
| 1 | ¿El interlocutor es Alfredo Molina o Alfredo Navarrete? | Respondida: Alfredo Navarrete (C-261) | DD-143, cerrada |
| 2 | ¿Stripe, Mercado Pago o Conekta? Los dos documentos de Arthur no dicen lo mismo | La hoja del cambio que se le pide firmar al cliente | DD-079 |
| 3 | ¿Se le prometió al cliente la cortesía de contenido (C-71)? El acuerdo no se envió | No bloquea: lo responde Nadir en la llamada si sale | [[2026-09-19-acuerdo-de-apoyo-con-contenido]] |
| 4 | ¿Se cambian las pantallas de diseño de la pieza 12 por capturas de la app compilada? Las pide Arthur | No bloquea: cada lámina dice que son pantallas de diseño | [[encargo-kit-de-prospeccion]] |
