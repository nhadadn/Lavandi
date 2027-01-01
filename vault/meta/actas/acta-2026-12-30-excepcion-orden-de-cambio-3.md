---
estado: vigente
grado: C
fuente: sesión con Arthur Naranjo del 2026-12-30
fecha: 2026-12-30
dueño: Arthur Naranjo
---
# Acta — 2026-12-30 — La excepción para construir la Orden de Cambio 3

Participantes: Arthur Naranjo · Claude Code.
Fase(s) de la sesión: desarrollo (cimiento cerrado, C-218).

Sigue de [[acta-2026-12-29-adelantar-la-orden-de-cambio-3]] (C-369). El mayor C-NN en todas las ramas era ese.

## Declaraciones (grado C)

- C-370 (Arthur Naranjo). "Sí, haz la excepción. El chiste es tenerlo listo en una branch; es adelantar trabajo".

Respondió a esta pregunta de Claude: "¿Autorizas la excepción para que construya la Orden de Cambio 3, la hora en que estará
lista la ropa, antes de que la firmen?".

## Decisiones

| # | Decisión | Opciones | Quién | Qué cambia |
|---|---|---|---|---|
| 1 | Se construye la Orden de Cambio 3 antes de la firma | Esperar la firma, que era la recomendación de Claude | Arthur (C-370) | La rama `feat/pedidos-lavanderia-hora-lista` |
| 2 | La hora se elige en punto, posterior a la recolección y hasta siete días después | Medias horas; el horario de la lavandería; sin tope | Claude (D), por confirmar con EL CLIENTE | pedidos-lavanderia-E26 |
| 3 | El punto VIII del documento pasa de "se construye" a "se entrega ni se publica" | Dejarlo como estaba, que ya no sería cierto | Claude, por la excepción | [[2026-12-28-oc-borrador-hora-en-que-estara-lista-la-ropa]] |

## Hasta dónde llega la excepción

- Vale solo para la Orden de Cambio 3. `CLAUDE.md` §2-bis no cambió y sigue valiendo para todo lo demás.
- La rama no se publica ni se abre su PR hasta la firma: es la condición de C-369.
- Si no se firma, o se firma distinta, la rama se ajusta o se descarta.

## Lo que sigue sin respuesta

Las preguntas de [[DD-151]] (la hora de llegada a la casa y qué pasa si la lavandería se atrasa) y las de [[DD-161]] (plazo,
precio y forma de pago). Si EL CLIENTE quiere la hora de llegada, esto cambia.
