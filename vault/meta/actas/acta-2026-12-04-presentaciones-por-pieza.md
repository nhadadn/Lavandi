---
estado: vigente
grado: C
fuente: sesión con Nadir Hadad Navarrete
fecha: 2026-12-04
dueño: Nadir Hadad Navarrete
---
# Acta — 2026-12-04 — Una presentación por cada pieza del kit

Participantes: Nadir Hadad Navarrete · Claude Code.
Fase(s) de la sesión: relación con EL CLIENTE (fuera de las fases del cimiento). Continúa la sesión de
[[acta-2026-12-03-presentacion-para-lavanderias]] y su numeración.

## Declaraciones (grado C)
Cada renglón es citable como `vault/meta/actas/acta-2026-12-04-presentaciones-por-pieza.md:línea` o por su `C-NN`.

- C-264 (Nadir Hadad Navarrete). "La intención del cliente es poder mostrar de cada uno de los puntos que hicimos, ya
  sea el 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, los que se consideren, se hagan diapositivas de lo mismo." (literal)
- C-265 (Nadir Hadad Navarrete). A la pregunta de a qué puntos se refiere y cómo entregarlos, eligió: "Piezas, un deck
  por cada una": las piezas del kit para sumar lavanderías, cada una como presentación aparte.
- C-266 (Nadir Hadad Navarrete). "Me gustaría tratar de llenar todos los campos vacíos. [...] Como por ejemplo el
  envío. Este mismo podrá ser como se requiere en el contrato, es decir, teniendo una flotilla propia de gente que se
  sume al proyecto y lavanderías que ya cuentan con servicio de domicilio. El cliente quiere meter plataformas como
  Uber,Didi" (literal). Responde DD-022: la lavandería que ya entrega a domicilio entrega con su gente. Uber y DiDi
  siguen fuera del contrato hasta que se firme la Orden de Cambio ([[2026-12-03-oc-borrador-reparto-con-uber-y-didi]]).
- C-267 (Nadir Hadad Navarrete). "También al cliente le interesa bastante tener el material necesario para poder
  dirigirse a los diferentes públicos que tenemos, como lo son lavanderías de barrio, tintorerías, lavanderías más
  grandes, etc." (literal)
- C-268 (Nadir Hadad Navarrete). A la pregunta de qué material preparar por tipo de lavandería, eligió solo
  "Presentación por tipo".
- C-269 (Nadir Hadad Navarrete). Cada cuánto se le paga a la lavandería: "Cadas emana." (literal; se lee "cada
  semana"). Confirma lo que el cliente marcó el 2026-11-05.
- C-270 (Nadir Hadad Navarrete). Comisión de Lavandi: "El quiere ganar el 20% de cada pedido." (literal)
- C-271 (Nadir Hadad Navarrete). A si se cobra a $40 por kilo: "Casi todos, pero no todos, esa distinción es
  importante." (literal)
- C-272 (Nadir Hadad Navarrete). Lavanderías fundadoras: "Distintivo y comisión menor. Con una comisión del 10% por
  tres años. Esto debería de ser configurable por compañia. Debe de aparecer dentro de la app como una insignia."
  (literal)
- C-273 (Nadir Hadad Navarrete). Contacto para las lavanderías: "El de el personal 6181381506 Alfredo Navarrete."
  (literal)
- C-274 (Nadir Hadad Navarrete). Aviso de privacidad: "Ya pronto." (literal; sin fecha)
- C-275 (Nadir Hadad Navarrete). Base de la comisión: "Se calcula solo sobre el lavado para no cargar parte del
  envío cuando sea por plataformas. Cuando sea por otro medio, sí es sobre el total con envío." (literal)

## Decisiones tomadas en la sesión
| # | Decisión | Opciones consideradas | Quién decide | ADR / nota resultante |
|---|---|---|---|---|
| 1 | Una presentación por cada pieza del kit que hoy es documento: 00 a 03, 05 a 09 y 11, en PDF y PowerPoint, con el mismo texto de la pieza. Sin presentación: la 04 y la 12, que ya lo son, y la 10, que es el Excel de resultados. Es cortesía adicional, fuera del contrato y del límite del kit (C-119, C-127) | Un solo deck con una sección por pieza; otra lista de puntos | Nadir (C-265); qué piezas, Claude, con "los que se consideren" de C-264 | [[encargo-kit-de-prospeccion]], "Ajuste del 2026-12-04" |
| 2 | El campo «quién recoge y entrega la ropa» del kit se llena así: repartidores que se suman a Lavandi y, en las lavanderías que ya entregan a domicilio, su propia gente. Las piezas siguen diciendo que no se reparte con Rappi, DiDi ni Uber | Mencionar las plataformas como algo en camino | Nadir (C-266); la redacción, Claude | `herramientas/kit-de-prospeccion/pendientes.json` |
| 3 | Pieza 13 del kit: una presentación para cada tipo de lavandería (de barrio, establecida, nueva, cadena, tintorería o planchaduría), con láminas de la presentación completa y una lámina con lo que a ese tipo le importa, tomada de la pieza 11. Cortesía adicional fuera del contrato | Hoja de una página por tipo; mensajes de WhatsApp por tipo | Nadir (C-268) | [[encargo-kit-de-prospeccion]], "Ajuste del 2026-12-04, pieza 13" |

| 4 | Se llenan los datos del kit: pago a la lavandería cada semana (C-269); comisión de Lavandi del 20 % (C-270); tabla: $40 por kilo en casi todas las prendas, no en todas (C-271); fundadoras: distintivo y 10 % durante tres años en lugar del 20 % (C-272); contacto: Alfredo Navarrete, su WhatsApp personal (C-273). El aviso de privacidad sigue pendiente (C-274) | — | Nadir | `herramientas/kit-de-prospeccion/pendientes.json` |
| 5 | La comisión por lavandería es configurable: ya lo pide el contrato ("porcentaje de comisión por socio o global", `NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3`, F-D05). Que suba sola del 10 % al 20 % a los tres años no lo dice: con lo mínimo, la administración la cambia a mano | Programar el cambio automático | Claude, por CLAUDE.md §2-bis punto 4 | DD-020 |
| 6 | La insignia de fundadora dentro de la app **está fuera del contrato**: no aparece en ningún módulo (`:16-19:A.3`). Se anota como posible Orden de Cambio; mientras no se firme, el distintivo es físico (calcomanía o diploma) o no se ofrece | Construirla sin Orden de Cambio | Nadir decide si la negocia | DD-145 |

| 7 | La comisión se calcula sobre el total con envío cuando reparten los repartidores de Lavandi o la gente de la lavandería, que es lo que cubre el contrato. Sobre el lavado solamente cuando reparte una plataforma: esa regla solo aplica si se firma la Orden de Cambio de Uber y DiDi | — | Nadir (C-275) | DD-020; [[2026-12-03-oc-borrador-reparto-con-uber-y-didi]] |
## Preguntas abiertas que salieron de la sesión
| # | Pregunta | Bloquea | Dónde vive |
|---|---|---|---|
| 1 | ¿Quiere el cliente presentación también de la 10 (el Excel de resultados)? | No bloquea: se hace si la pide | Este acta |
