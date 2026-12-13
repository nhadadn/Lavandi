---
estado: vigente
grado: D
fuente: acta-2026-12-09-landing-y-arreglos.md C-266, C-269 y C-270 (C); ADR-0014 (D); openspec/changes/landing/design.md, pregunta abierta 6 (B, rama feat/landing-marketing); DD-119 y DD-118 (B)
fecha: 2026-12-09
dueño: Arthur Naranjo
adr: ADR-0023
supersede:
---
# ADR-0023 — Los formularios de la landing se protegen con un campo trampa y un tope de envíos, sin servicios de terceros

## Contexto

- **Qué pidió Arthur (C):** la landing es "solo puro marketing para contactarse" (C-266). Sus dos formularios, interés
  de lavanderías y contacto, tienen que llegar a alguien.
- **Cómo llegan (D):** cada envío sale por correo con Resend (ADR-0014). Es la recomendación de DD-119, construida en la
  rama `feat/landing-marketing`. El correo de destino lo da EL CLIENTE (DD-119).
- **El límite que lo hace necesario:** el plan gratuito de Resend corta en 100 correos al día. Lo que pase de ahí
  responde 429 y no se reintenta (ADR-0014, "Consecuencias"). Un programa que llene el formulario en bucle gasta el día
  en minutos. Con eso se pierden también los correos de la app (confirmaciones, recuperación de contraseña), que salen
  por el mismo proveedor.
- **Qué dice el contrato:** nada. La protección contra envíos automáticos no está en el ANEXO A. La spec la dejó como
  pregunta abierta que "necesita ADR" (`openspec/changes/landing/design.md`, pregunta 6).
- **Lo que no se puede usar sin otra decisión:**
  - un servicio de terceros que ponga cookies o mande datos fuera, porque el consentimiento de cookies sigue abierto
    (DD-118);
  - y algo que pese en la carga, porque la landing tiene que dar PageSpeed móvil de 70 o más (RN-25).

## Criterios y pesos

| Criterio | Peso | Por qué pesa así |
|---|---|---|
| Que no se acabe el correo del día | 30 | Es el daño que motiva la decisión |
| Peso en la carga de la página | 25 | PageSpeed de 70 o más es criterio de aceptación (RN-25) |
| Terceros y datos personales | 25 | Cookies y aviso de privacidad siguen abiertos (DD-118, DD-119) |
| Molestia para la persona | 20 | La landing es para gente con poca experiencia digital |

## Alternativas evaluadas

| Alternativa | Correo (30) | Carga (25) | Terceros (25) | Molestia (20) | **Total** | Notas |
|---|---|---|---|---|---|---|
| **A. Campo trampa oculto y tope por conexión** | 4 | 5 | 5 | 5 | **94** | Frena bots simples y ráfagas; no frena uno que imite a una persona y cambie de conexión |
| B. Un reto de terceros (reCAPTCHA, hCaptcha o Turnstile) | 5 | 3 | 2 | 4 | **71** | Carga un script externo y manda datos del visitante a un tercero |
| C. Sin protección | 1 | 5 | 5 | 5 | **76** | Un solo bot agota el correo del día |

Los puntajes son juicio de Claude, no medición.

## Decisión

- **Cada formulario lleva un campo trampa** que una persona no ve. Si llega lleno, el envío es de un programa: recibe la
  misma confirmación que uno entregado, para no enseñarle a esquivar la trampa, y no se entrega ni se mide.
- **Cada formulario acepta un tope de envíos por conexión:** 5 por minuto y 20 por hora. Se cambian sin tocar código
  (`LANDING_FORMULARIOS_INTENTOS_POR_MINUTO` y `LANDING_FORMULARIOS_INTENTOS_POR_HORA`).
- **No se usa ningún servicio de terceros.** Lo que el campo trampa o el tope detienen no se guarda.

**Arthur Naranjo la aprobó el 2026-12-09** (C-270).

## Consecuencias

- **Positivas:**
  - No carga nada externo ni pone cookies.
  - Sin efecto en PageSpeed ni en el aviso de privacidad.
- **Negativas:**
  - Un bot que imite a una persona y cambie de conexión pasa.
  - Una oficina con muchas personas detrás de la misma conexión puede topar el límite. Es poco probable con 20 por hora.
- **Condiciona:**
  - Los envíos entregados además se guardan y se ven en el panel (C-269): el tope protege también la base.

## Criterio de reversión

Se reabre si llegan correos basura de los formularios de forma sostenida (más de 5 al día durante una semana), o si
Resend corta el envío del día por los formularios. Entonces se evalúa la alternativa B junto con DD-118.

## Costo estimado de revertir

Bajo: unas horas. Agregar un reto de terceros es una vista y una validación más, más el aviso de privacidad que pida.

## Trazabilidad

- **Pedido:** C-266.
- **Restricciones:** RN-25.
- **Decisiones abiertas relacionadas:** DD-118 y DD-119.
- **Specs:** `openspec/changes/landing/`, tarea 5.2 y escenario landing-E22.
- **ADRs relacionados:** ADR-0011 y ADR-0014.
