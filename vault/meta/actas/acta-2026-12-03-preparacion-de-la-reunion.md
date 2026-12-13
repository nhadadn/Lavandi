---
estado: vigente
grado: C
fuente: sesión con Arthur Naranjo del 2026-12-03, al revisar el reporte para la reunión con EL CLIENTE; una nota de voz de Nadir Hadad Navarrete del mismo día que Arthur pasó por WhatsApp (46 s, transcrita con Whisper local; el audio no se versiona)
fecha: 2026-12-03
dueño: Arthur Naranjo
---
# Acta — 2026-12-03 — Preparación de la reunión con el cliente

Participantes: Arthur Naranjo · Claude Code. Nadir Hadad Navarrete, por una nota de voz que pasó Arthur.

Continúa la numeración de [[acta-2026-11-20-modelo-y-pasarela]], que llega hasta C-249.

## Declaraciones de Arthur (grado C)

- C-250. Sobre el reporte largo ([[2026-12-03-reporte-de-avance-y-pendientes]]): "esta muy muy tecnico", "quisa el
  pdf esta para nadir pero esto es para cliente". El cliente "solo nos tiene que resolver una de las limitantes
  actuales es lo de las cuentas ese si es el punto 1". Pidió "un pdf mas corto con lo que te cometno y solicita
  nadir", con lo que "nos esta frenando ahorita para completar el desarrollo".
- C-251. "lavandi.mx ni alcazo es una app no una pagina web". "Tenemos la limitante de los pagos con conekta y quedemos
  cambiarlo al spray": se lee como Stripe, la candidata de DD-079. "En android ya se probo pero no se pudo probar al
  100% ya que limita lo deno tener la SDK de google por temas de gestion de cuentas".

- C-253. Le dijimos que la página web es el entregable 2 del contrato (`NSV-2026-001-v8.pdf:3:Cláusula I`; ANEXO A,
  Sección A.2) y que el pago 2 la pide "en dominio activo" (`:8:Cláusula VI`). Respondió "ok entonces si incluyelo":
  el PDF del cliente lleva `lavandi.mx`. Revoca la parte de C-251 que la dejaba fuera.

## Declaración de Nadir, por nota de voz (grado C)

- C-252. Arthur "es el que trae la pauta", y Nadir le pide que la lleve ("lleva la tuba en ese sentido": Whisper oyó
  "tuba", por "batuta"). "En cuestión de las preguntas y los bloqueantes que hay, que yo creo que ahí es donde debemos
  de empezar". Si EL CLIENTE se va a otros temas, "ya lo reviso yo".

## Decisiones tomadas en la sesión

| # | Decisión | Quién decide | Nota resultante |
|---|---|---|---|
| 1 | Para EL CLIENTE va un PDF corto: lo que frena (las cuentas, con el cambio a Stripe), por qué Android no quedó al 100%, las preguntas y la libreta. El reporte largo queda para Nadir | Arthur (C-250), con Nadir (C-252) | [[2026-12-03-lo-que-nos-falta]] |
| 2 | `lavandi.mx` va en el PDF del cliente: la página ya está hecha y para publicarla falta comprar el dominio. Primero quedó fuera (C-251); C-253 la regresa | Arthur (C-253) | ídem |

**Lo que no cambia.**
- La página web sigue siendo obligación del contrato. Es la landing de 12 secciones del ANEXO A, Sección A.2 (O-07),
  y el pago 2 se acredita con "landing en dominio activo" (`contrato/calendario-contractual.md`, hitos de pago).
- **Las 12 plantillas para redes sociales** son del mismo entregable 2 (`:3:Cláusula I`). En el vault constan sin
  empezar (O-04, `meta/estado-del-proyecto.md`, al 2026-11-18). Si ya se hicieron, hay que asentarlo.
- El cambio a Stripe sigue esperando la hoja firmada por las dos partes (DD-079; C-216). Hasta entonces no se construye.

## Preguntas abiertas

Ninguna nueva. Las de la reunión están en [[2026-12-03-lo-que-nos-falta]] y en [[2026-12-03-reporte-de-avance-y-pendientes]].
