---
estado: vigente
grado: B
fuente: sesión con Arthur Naranjo del 2026-12-29
fecha: 2026-12-29
dueño: Arthur Naranjo
rama: feat/base-aspecto-nuevo
situacion: terminada
toca: movil/, servidor/app/Lavanderias/, tokens.json, ADR-0013, openspec de base, bienvenida, registro, cercanas, perfil y estados
---
# El aspecto nuevo de la app

**Para qué.** Arthur aprobó la muestra y pidió aplicarla (C-362, [[acta-2026-12-29-mejora-visual]]). Es aspecto: no agrega
funciones ni cambia el alcance. Con C-363 pasó de cinco pantallas a toda la app, con los cuatro perfiles.

**Toca.** Primero las cinco pantallas (Bienvenida, Iniciar sesión, Inicio, Lavandería y Tu pedido), y después todas; los
tokens 0.4.0 ([[ADR-0013-adaptador-de-tokens]]) y la consulta de lavanderías cercanas, que ahora da la foto principal.

**Escenarios.** base-E14, base-E15, base-E16, bienvenida-E09, registro-E41, cercanas-E29, cercanas-E30, perfil-lavanderia-E20 y
estados-E36; cambia estados-E33 e historial-E24.

**Cómo se comprobó** (grado B, 2026-12-29).

- App: las 3,136 pruebas en verde (151 archivos), sin errores de tipos ni de estilo.
- Servidor: 2,164 pruebas en tres partes a la vez. Fallaron 20 porque las tres partes comparten la carpeta de archivos de
  prueba; repetidas solas, las 292 de esas 11 clases pasan. Sin errores de Pint ni de PHPStan.
- En un emulador de Android, con la app compilada y datos de prueba, se recorrieron las pantallas de los cuatro perfiles y las
  de entrar y registrarse. No se hizo un pago completo ni se probó en un iPhone.
- La app compilada quedó instalada en el celular de Arthur.

**Lo que queda.** Confirmar la licencia de la foto de la bienvenida o cambiarla ([[foto-de-la-bienvenida]]). "Buscando
lavanderías cercanas" no tiene límite de tiempo si el teléfono nunca da su ubicación; ya era así antes de este cambio.

**La rama** sale de `feat/registro-de-lavanderia`, la del PR #16: se une después de él.

**Pull request.** [#17](https://github.com/nhadadn/Lavandi/pull/17), abierto por Arthur hacia el `main` de Nadir.
