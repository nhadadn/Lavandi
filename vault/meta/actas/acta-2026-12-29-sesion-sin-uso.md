---
estado: vigente
grado: C
fuente: sesión con Arthur Naranjo del 2026-12-29
fecha: 2026-12-29
dueño: Arthur Naranjo
---
# Acta — 2026-12-29 — La sesión de la app que nadie usa

Participantes: Arthur Naranjo · Claude Code.
Fase(s) de la sesión: desarrollo (cimiento cerrado, C-218).

Antes de numerar se revisó el mayor C-NN en todas las ramas: era C-367 ([[acta-2026-12-29-tipo-de-vehiculo]], del mismo día).

## Declaraciones (grado C)

- C-368 (Arthur Naranjo). "Oye, algo que noto siempre es que si cierro la app y la abro después, la app sigue con la sesión
  iniciada, y eso sí está mal, porque no está teniendo en cuenta un punto en el que cierre la sesión por seguridad".

## Decisiones

| # | Decisión | Opciones | Quién | Qué cambia |
|---|---|---|---|---|
| 1 | La sesión que nadie usa se cierra sola | Dejarla sin límite | Arthur (C-368) | registro-E42 |
| 2 | Los topes: 30 días el usuario; 24 horas la lavandería, el repartidor y la administración | Otras cifras; una fecha fija; cerrarla al cerrar la app | Claude (D), por confirmar con Arthur | [[ADR-0018-sesion-y-recuperacion]], adenda del 2026-12-29 |

Cerrar la app no cierra la sesión: el contrato pide mantenerla abierta "de forma segura, sin necesidad de que escriba su
contraseña cada vez" (`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3`, Control de acceso). Lo que faltaba era el límite.
