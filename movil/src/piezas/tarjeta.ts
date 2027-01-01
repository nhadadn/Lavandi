// El estilo de una tarjeta, uno solo para toda la app (base-E16; C-362): esquinas amplias, su blanco apenas translúcido
// sobre la luz de fondo y una sombra suave, sin el contorno gris de antes. Cada tarjeta pone aparte su acomodo. Para el
// contenedor grande de una pantalla está Panel. Colores y medidas de theme.ts (ADR-0013, adenda del 2026-12-29).
import { color, elevacion, grosor, radio } from '../tema/theme';

export const TARJETA = {
  borderWidth: grosor.control,
  borderColor: color.translucido.borde,
  borderRadius: radio.tarjeta,
  backgroundColor: color.translucido.panel,
  boxShadow: elevacion[2],
} as const;
