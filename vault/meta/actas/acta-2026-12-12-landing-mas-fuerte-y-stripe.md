---
estado: vigente
grado: C
fuente: sesión con Arthur Naranjo del 2026-12-12
fecha: 2026-12-12
dueño: Arthur Naranjo
---
# Acta — 2026-12-12 — Una landing más fuerte y el cambio a Stripe

Participantes: Arthur Naranjo · Claude Code.
Fase(s) de la sesión: desarrollo (cimiento cerrado, C-218).

Continúa después de C-275. Antes de numerar se revisó el mayor C-NN en todas las ramas de `origin` y de `upstream`,
incluidas las de Nadir sin unir: era C-275. Para C-278 a C-280 se volvió a revisar el 2026-12-13: era C-277.

## Declaraciones (grado C)

- C-276 (Arthur Naranjo). "Genera un mock más fuerte, busca las mejores landings en web y busquemos mejorar la que
  hicimos". Se lee así: una propuesta visual nueva de la landing de `feat/landing-marketing`, apoyada en una
  investigación de referencias.
- C-277 (Arthur Naranjo). "Ya implementa el cambio de pago, ya estamos autorizados; si te frena el contrato, fórzalo en
  cambiarlo; ya vamos atrasados y ya lo que quiero es entregar el proyecto para que nos paguen". Declara que el cambio
  de Conekta a Stripe está autorizado (lo había anticipado C-254) y pide construirlo ya. No dice que la Orden de Cambio
  esté firmada. **Contradice lo asentado antes:** Nadir, en C-216, dejó que el OK expreso no reemplaza la firma y que
  desarrollar contra otra pasarela es un riesgo que asume él (`acta-2026-11-20-revision-del-pr-2.md:55`); la decisión 8
  de `acta-2026-11-20-modelo-y-pasarela.md:220` dice que lo que no se construye es lo de Stripe, y el acta de C-254
  dejó como pregunta abierta "sin firma, Stripe no se construye" (`acta-2026-12-07-stripe-y-papeles.md:61`). C-277 revierte esa decisión 8 y esa
  línea; queda pendiente que Nadir acepte el riesgo (DD-079).
- C-278 (Arthur Naranjo). "Generas las fotos cuando termines para pasárselas al cliente", sobre la Propuesta 08. Se lee
  así: las capturas que van a EL CLIENTE son las de la Propuesta 08, no las de la landing del PR #10.
- C-279 (Arthur Naranjo). "Haz un video de presentación de la nueva landing", y luego: "ponle la voz de Dalia […] a mí lo
  que me interesa es que se vea la animación de aquí que hiciste […] por eso quería el video", señalando el celular de
  la portada de la Propuesta 08. Se lee así: un video de la Propuesta 08 para EL CLIENTE, con la voz
  `es-MX-DaliaNeural` y con un acercamiento a la animación del pedido en ese celular.
- C-280 (Arthur Naranjo, 2026-12-10; esa sesión no tuvo acta y se asienta aquí). Sobre el texto del WhatsApp para EL
  CLIENTE: "se oye muy informal, no crees; debemos mantener el profesionalismo, pero no tanto; si ponemos del 1 al 5, un
  3". Después pegó el texto como lo modificó él, sin el punto de las fotografías propias.

## Decisiones tomadas en la sesión
| # | Decisión | Opciones consideradas | Quién decide | ADR / nota resultante |
|---|---|---|---|---|
| 1 | Stripe se construye ya, sin esperar la firma. Lo construye un agente en la rama `feat/pago-stripe`, que sale de `fix/auditoria-y-fotos` | Construirlo ya; esperar la hoja firmada (DD-079) | Arthur (C-277). El riesgo de construir sin la firma lo asume Nadir (`acta-2026-11-20-revision-del-pr-2.md:55`), pendiente de que lo acepte | ADR-0024, en esa rama |
| 2 | El contrato no se edita: `legal/` no se toca. RN-28 (Conekta) sigue siendo la obligación grado A mientras no conste la Orden de Cambio firmada (`CLAUDE.md` §2-bis, punto 3; `NSV-2026-001-v8.pdf:8:Cláusula IV`); Stripe se construye con ese riesgo. En `feat/pago-stripe`, `restricciones-no-negociables.md` la marca como reemplazada: se corrige ahí antes de unir esa rama | Editar el contrato; marcarla como reemplazada; dejarla vigente con el riesgo anotado | Arthur (C-277); la norma en tensión es `CLAUDE.md` §2-bis, punto 3 | `vault/contrato/restricciones-no-negociables.md` y DD-079, en `feat/pago-stripe` |
| 3 | La propuesta nueva de la landing va como Propuesta 08 en `mocks/`, con una nota de investigación grado E de las referencias | Mock en `mocks/`; directo al código | Claude, por C-276 | `mocks/Lavandi - Propuesta 08 - Landing/` y `vault/design-system/referencias-de-landing-2026-12-12.md`, en la rama `mocks/landing-lavandi` |
| 4 | A EL CLIENTE se le mandan las capturas y el video de la Propuesta 08, con el mensaje de WhatsApp en el tono que pidió Arthur, cuando Nadir lo apruebe (`CLAUDE.md` §5) | Mandar la landing del PR #10; mandar la Propuesta 08 | Arthur (C-278 a C-280) | [[2026-12-10-whatsapp-capturas-de-la-landing]] |

## Preguntas abiertas que salieron de la sesión
| # | Pregunta | Bloquea | Fila en `deuda-de-decision.md` |
|---|---|---|---|
| 1 | ¿Se firmó la Orden de Cambio del cambio a Stripe? Si se firmó, se archiva en `vault/cliente/ordenes-de-cambio/`; si no, falta la firma (Nadir con EL CLIENTE) | Cerrar DD-079; que la aceptación del pago (`NSV-2026-001-v8.pdf:21:ANEXO A, Sección A.4.3`) se mida con Stripe y no con Conekta sin objeción del cliente | DD-079 (la fila al día está en la rama `feat/pago-stripe`) |
| 2 | Las llaves del entorno de prueba de Stripe, a nombre de EL CLIENTE (`NSV-2026-001-v8.pdf:34:ANEXO B, Sección B.11`) | Probar Stripe de punta a punta | DD-079 (la fila al día está en la rama `feat/pago-stripe`) |

## Datos grado E que Nadir confirmó (suben a C)
| Dato | Fuente original (E) | Confirmación |
|---|---|---|
