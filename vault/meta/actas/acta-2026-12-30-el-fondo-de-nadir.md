---
estado: vigente
grado: C
fuente: sesión con Arthur Naranjo del 2026-12-30
fecha: 2026-12-30
dueño: Arthur Naranjo
---
# Acta — 2026-12-30 — El fondo con estampado de Nadir

Participantes: Arthur Naranjo · Claude Code.
Fase(s) de la sesión: desarrollo (cimiento cerrado, C-218).

Nadir mandó a Arthur un video de la app en su iPhone, con Expo Go y su propio servidor. Las pantallas llevan un estampado
con el isotipo sobre fondo crema, que no está en ninguna rama de GitHub (revisado el 2026-12-30).

## Declaraciones (grado C)

- C-371 (Arthur Naranjo). "Lo que sí estoy viendo es que le añadió un estampado de background. Hay que respetarlo, pero yo
  dejaría lo que implementamos, siempre y cuando la lavandería tenga fotos suyas, ¿no crees?".

## Cómo se entendió

Interpretación de Claude, por confirmar con Arthur: el estampado de Nadir es el fondo general; donde se muestran las fotos
de una lavandería, se queda la foto; si no tiene, va el estampado.

## Lo que falta para hacerlo

- Que Nadir suba su cambio. Mientras no esté en una rama, no se hace otro igual: chocarían.
- Al unirlo, cuidar la lectura: en el video, el dibujo se transparenta detrás del texto de las tarjetas. Todo texto cumple
  4.5:1 (base-E16).
- El fondo vive en una sola pieza, `movil/src/piezas/Ambiente.tsx`, que usan todas las pantallas.

## Lo que mostró el video

A la base de Nadir le falta el catálogo de Correos de México, que no se versiona ([[DD-138]]): sin él no hay municipio que
elegir, y no se guarda el perfil ni el registro de una lavandería. Arthur pidió prepararle la base; el paquete se le
entrega aparte, fuera del repositorio.
