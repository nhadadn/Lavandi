---
estado: vigente
grado: C
fuente: sesión con Arthur Naranjo del 2026-12-28, mientras probaba la app en su celular
fecha: 2026-12-28
dueño: Arthur Naranjo
---
# Acta — 2026-12-28 — La lavandería se une desde el registro

Participantes: Arthur Naranjo · Claude Code.
Fase(s) de la sesión: desarrollo (cimiento cerrado, C-218).

Antes de numerar se revisó el mayor C-NN y el mayor DD en todas las ramas: eran C-353 y DD-160 (C-355 a C-359 se agregaron el mismo día, y DD-161 a DD-163 también).

## Declaraciones (grado C)

- C-354 (Arthur Naranjo). "Ahorita en crear cuenta te pide que vas a hacer, pedir o repartir; faltaría agregar también lo de
  me quiero unir a Lavandi, ¿no es así?". Claude propuso agregar "Unir mi lavandería" al registro, con aprobación de la
  administración, y dijo que eso cambia C-256. Arthur: "ok, ponte a generar eso, sí". **Revoca de C-256** solo que las
  lavanderías se unan nada más desde la administración; la pregunta del registro y la invitación siguen.
- C-355 (Arthur Naranjo). Preguntó si hay "seguridad al momento de generar un perfil para pedir, repartir o unir la
  lavandería". Claude probó los tres registros y dijo que faltaban un límite por conexión y rechazar contraseñas fáciles.
  Arthur: "ok, sí, agrégalo porfa, no [podemos] entregar una app que no tenga esos límites seguros".
- C-356 (Arthur Naranjo). Sobre lo que pidió EL CLIENTE en las notas de voz: "asegurarle a qué hora va a empezar a lavarse y
  cuándo le entrega la lavandería la ropa al cliente". Claude contestó que está fuera del contrato y que la hora en que
  empieza el lavado no está en las notas de voz. Arthur: "ok, entonces va lo siguiente: prepara la orden de cambio y recalca
  dónde será eso en el contrato, porfa".
- C-357 (Arthur Naranjo). "Ayúdame generando ahora sí el túnel para probar desde el celular". Autoriza un túnel hacia un
  servidor de prueba en su PC, con una base aparte y datos inventados.
- C-358 (Arthur Naranjo). Al registrar una lavandería de prueba en su celular: "en calle, número, colonia, código postal ya
  chequé y hay tema: municipio es el único que me entrega un listado y lo demás no tiene ayuda para que me ayude a completar
  los datos según la dirección que empiece a poner; es como cuando pones la dirección de tu casa, que te pedí lo del pre
  autocompletado" (C-292). Y después: "incluso al poner mi código postal debería autocompletar y colocar el municipio
  también".
- C-359 (Arthur Naranjo). Sobre las sugerencias de la calle: "la sugerencia debe ser Torreón, Gómez y Durango, lo que es La
  Laguna y Durango más que nada".

## Decisiones tomadas en la sesión
| # | Decisión | Opciones consideradas | Quién decide | ADR / nota resultante |
|---|---|---|---|---|
| 1 | El registro pregunta "¿Qué quieres hacer?": Pedir, Repartir o Unir mi lavandería. La última crea la cuenta del socio y abre el registro de su lavandería, que queda pendiente hasta que la administración la aprueba. El registro del negocio está en el contrato: "Registro de lavandería" (`NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3`, Módulo B #1). Que el socio cree su cuenta desde la app no lo dice el contrato (BR-48): es C-354 y espera a DD-053. La aprobación previa sigue sin acordarse con EL CLIENTE (C-304, DD-150) | Dejar solo la invitación por correo | Arthur (C-354) | alta-lavanderias-E40 y E41; registro-E35 |
| 2 | Un límite por dirección de internet en las entradas públicas y el rechazo de contraseñas fáciles. Claude extendió el límite al inicio de sesión y a la recuperación, que tenían el mismo hueco. La verificación del correo queda fuera: el contrato no la pide | Dejar solo el límite por correo y los 8 caracteres | Arthur (C-355); las cifras, propuesta técnica de Claude | ADR-0018, adenda del 2026-12-28; registro-E39 y E40 |
| 3 | La dirección del negocio se escribe con la misma ayuda de la del pedido, y el código postal pone su municipio en las dos. Claude la extendió al perfil y horarios, que usa el mismo formulario, y dejó fuera la edición de la administración | Dejar la calle y la colonia como texto libre | Arthur (C-358); el cómo, propuesta técnica de Claude | ADR-0009, adenda del 2026-12-28; alta-lavanderias-E42 y E43; direcciones-E19 |
| 4 | Sin un punto cercano, las sugerencias empiezan con una calle de cada ciudad: Torreón, Gómez Palacio, Lerdo, Matamoros y Durango. Los demás municipios del territorio no se quitan: salen al final, porque el contrato cubre todo el Estado de Durango (`NSV-2026-001-v8.pdf:4:Cláusula I`). Claude incluyó Lerdo y Matamoros como parte de La Laguna. La geocodificación de prueba también ubica esas ciudades | Solo esas ciudades, sin los demás municipios; o el orden del servicio | Arthur (C-359); el cómo, propuesta técnica de Claude | ADR-0009, adenda del 2026-12-28; direcciones-E32 y E15 |

## Preguntas abiertas que salieron de la sesión
| # | Pregunta | Bloquea | Fila en `deuda-de-decision.md` |
|---|---|---|---|
| 1 | ¿Nadir confirma esta entrada? | Cerrar DD-053 | DD-053 |
| 2 | El plazo, el precio y el número de la Orden de Cambio de la hora de entrega | Enviarla | DD-161 |
| 3 | ¿La app intenta IPv4 primero? | Que conecte en redes con IPv6 roto | DD-162 |
| 4 | ¿Cómo se borra la cuenta de un socio que no registró lavandería? | Publicar en las tiendas | DD-163 |
