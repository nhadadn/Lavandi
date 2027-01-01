---
estado: vigente
grado: D
fuente: acta-2026-11-13-cierre-de-la-fase-6.md C-152; design-system.md (B); tokens.json (B); acta-2026-11-12-traspaso-del-proyecto.md C-141 (C); ADR-0002 y ADR-0003 (D)
fecha: 2026-11-13
dueño: Arthur Naranjo
adr: ADR-0013
supersede:
---
# ADR-0013 — Un script propio convierte `tokens.json` para la app y para la web

## Contexto

- **La fuente única de colores, tipografías, espacios, radios, sombras y tiempos** es
  `design-system/tokens.json` (B). Su formato es propio: claves en español, `valor` y `$comentario`.
- **La consumen dos tecnologías:**
  - la app en React Native (`ADR-0002`);
  - la web en Laravel: el panel de Filament y, si así se decide en el ADR-0011, la landing (`ADR-0003`).
- **La v1 lleva solo modo claro (C-141).** El bloque `color.semantico.oscuro` se conserva sin usarse.
- **Accesibilidad:** el design system fija contrastes que no se renegocian, como Agua Profundo `#297899` a 4.51:1.
  Si un valor se copia a mano mal, ese contraste se rompe.

## Criterios y pesos

Los de la matriz `vigente` (C-142).

## Alternativas evaluadas

| Alternativa | Familiaridad (30) | Velocidad (25) | Proveedor (15) | Tiempo real (10) | Costo (10) | Multi-plaza (10) | **Total** |
|---|---|---|---|---|---|---|---|
| **A. Script propio** que lee `tokens.json` y genera `theme.ts` para la app y variables CSS para la web | 4 | 5 | 5 | 5 | 5 | 5 | **94** |
| B. Style Dictionary (Apache-2.0) | 2 | 3 | 4 | 5 | 5 | 5 | **72** |
| C. Copiar los valores a mano en cada proyecto | 5 | 4 | 5 | 5 | 5 | 5 | **94**, pero se descarta |

**C empata en puntos y se descarta.** Copiar a mano es justo lo que rompe el contraste de 4.51:1 sin que nadie lo
note: el valor diverge en silencio.

**B** obliga a convertir el formato propio de `tokens.json` al suyo y suma una herramienta que aprender, para un
archivo de este tamaño.

## Decisión

Un script corto en Node, porque la app ya lo tiene, lee `tokens.json` y genera dos salidas:

1. **`theme.ts` para la app,** solo con el modo claro y con nombres semánticos (`color.semantico.claro`) además de
   los de marca;
2. **un archivo de variables CSS para la web,** que consumen el tema de Filament y la landing.

Las salidas se generan, no se editan a mano, y se versionan junto al código que las usa. Una prueba revisa que los
pares de contraste del design system sigan cumpliendo después de generar.

La aprobó Arthur Naranjo el 2026-11-13 (`acta-2026-11-13-cierre-de-la-fase-6.md`, C-152), con la opción que recomendó Claude.

## Consecuencias

- **Positivas:**
  - Un cambio de color se hace en un solo lugar.
  - El contraste se comprueba solo.
  - Agregar el modo oscuro después es generar el segundo bloque.
- **Negativas:**
  - Hay que mantener un script de unas decenas de líneas.
- **Condiciona:**
  - La estructura de repositorios de la Fase 7: dónde vive el script y cómo llegan las salidas a cada proyecto.

## Criterio de reversión

Se reabre si `tokens.json` cambia de formato a uno estándar (Design Tokens del W3C). Entonces Style Dictionary
dejaría de pedir conversión.

## Costo estimado de revertir

Bajo: es un script aislado.

## Trazabilidad

- **Obligaciones:** O-02 (tokens) y O-03 (manual).
- **Notas:** `design-system.md` y `tokens.json`.
- **ADRs relacionados:** ADR-0002, ADR-0003 y ADR-0011.

## Adenda del 2026-11-21: las fuentes de la marca en la app

Las familias de `tokens.json`, Nunito para titulares y Source Sans 3 para cuerpo (`vault/marca/decision-visual.md`,
vigente), se cargan en la app con `expo-font`, que es parte del SDK de Expo (ADR-0002), y los archivos de los paquetes
`@expo-google-fonts/nunito` y `@expo-google-fonts/source-sans-3`, con licencia SIL Open Font License (grado E,
`SIN VERIFICAR` en esta sesión). La app no muestra su primera pantalla hasta que cargan, y si fallan sigue con la letra
del sistema. La monoespaciada del token se sustituye en la app por la del sistema. Es DD-131, punto 1; la tomó Claude
por delegación de Arthur Naranjo (C-236).

## Adenda del 2026-12-21: los íconos de la app

Arthur pidió íconos para que la app se vea más amigable e intuitiva (C-323). La app no tenía ninguno: las piezas se
armaban con vistas y texto. Se agrega `@expo/vector-icons` 15.1.1, con licencia MIT (leída en su paquete), y de él solo
el juego MaterialCommunityIcons, cuya fuente pesa 1.3 MB. Usa `expo-font`, que la app ya lleva, y no agrega código
nativo. La licencia propia de esa fuente queda `SIN VERIFICAR` (grado E).

- **Alternativas.** `react-native-svg` con dibujos propios: agrega código nativo y hay que dibujar cada uno. Seguir
  dibujando con vistas, como el ojo de la contraseña: no alcanza para una moto o una lavadora.
- **Un solo lugar.** `movil/src/piezas/Icono.tsx` lista los que se usan. Cambiar de juego cuesta ese archivo.
- **Regla.** El ícono acompaña a un texto, nunca lo sustituye, y el lector de pantalla no lo lee.
- **Alcance.** Los módulos de la lavandería y del repartidor, y el diálogo de toda la app. ADR-0022, que armó el tablero
  de la administración sin íconos, sigue como está.

## Adenda del 2026-12-29: la luz, el panel y el relieve

Arthur aprobó un aspecto nuevo para cinco pantallas (C-362). Lo que necesita y no estaba en `tokens.json` entra en la versión
0.4.0: `color.translucido` (panel, borde y velo, con su transparencia en ocho cifras), `degradado.accion`,
`elevacion.panel` y `elevacion.accion`, `radio.tarjeta` y `radio.panel`, `alto.barra_inferior` y
`tipografia.escala.despliegue_mayor`. El generador revisa que un translúcido traiga su transparencia.

- **Quién la decidió.** El pedido es de Arthur Naranjo (C-362 y C-363). El diseño técnico lo propuso y lo asentó Claude, grado
  D.

- **Sin librerías nuevas.** React Native 0.88 ya pinta degradados (`backgroundImage`) y sombras (`boxShadow`) en Android y en
  iPhone.
- **Sin desenfoque.** El vidrio de la muestra desenfoca lo de atrás. En la app el panel es un blanco al 88 %: `expo-blur`
  agrega código nativo, y su costo en teléfonos sencillos no se midió: se evita por criterio técnico. Si un día se quiere,
  cambia solo `movil/src/piezas/Panel.tsx`.
- **Contraste.** `movil/__tests__/tema/tema.test.ts` mide el texto y el texto suave sobre el panel con negro debajo, su
  peor caso, y el texto del botón en los dos extremos del relieve. También mide el texto que cae sobre la luz, en el centro de cada mancha: la
  luz bajó de intensidad y los enlaces pasaron de `accion` a `accion_hover` para llegar a 4.5:1. El nombre del estado en "Tu
  pedido", de 44, va sobre la luz de su propio color y cumple 3:1, el mínimo del texto grande.
- **Alternativa descartada.** Poner los valores en cada pantalla: rompe la regla de este ADR.
- **Costo de revertir.** Bajo: son piezas y tokens; ninguna función depende de ellos.
- **En toda la app** (C-363). `movil/src/piezas/Pantalla.tsx` pone la luz de fondo por omisión, y la tarjeta sale de
  `movil/src/piezas/tarjeta.ts`: antes el mismo estilo estaba escrito en más de cincuenta lugares. Una prueba
  (`movil/__tests__/piezas/un-solo-aspecto.test.tsx`) falla si alguien lo vuelve a escribir a mano. No agrega tokens.
