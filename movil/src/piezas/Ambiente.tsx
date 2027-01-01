// La luz de fondo de una pantalla (base-E14; C-362): los colores de ilustración de la marca, muy difusos, sobre el fondo.
// Con un tono, como el color del estado del pedido, la luz de arriba lo toma. Es adorno: cubre toda la pantalla, detrás de
// todo, no recibe toques y el lector de pantalla no la lee. Se pinta con los degradados de React Native, sin librería
// (ADR-0013, adenda del 2026-12-29). Su intensidad tiene tope: todo texto que cae encima cumple 4.5:1 aun en el centro de
// cada mancha (base-E16; __tests__/tema/tema.test.ts).
import { StyleSheet, View } from 'react-native';

import { color } from '../tema/theme';

const { ilustracion_fondo: CIELO, ilustracion_acento: SOL } = color.semantico;

// Cada mancha: su color al centro, y hasta dónde llega antes de desvanecerse.
function mancha(tono: string, opacidad: string, tamano: string, lugar: string): string {
  return `radial-gradient(ellipse ${tamano} at ${lugar}, ${tono}${opacidad} 0%, ${tono}00 100%)`;
}

const DE_LA_MARCA = [mancha(CIELO, '7A', '85% 38%', '0% 58%'), mancha(SOL, '66', '80% 34%', '100% 86%')].join(', ');

/** El degradado de la luz: el de la marca o, con un tono, el de un estado. */
export function luzDeFondo(tono?: string): string {
  return tono
    ? [mancha(tono, '30', '95% 36%', '92% 8%'), mancha(CIELO, '7A', '85% 34%', '0% 88%'), mancha(SOL, '4D', '70% 30%', '100% 62%')].join(', ')
    : DE_LA_MARCA;
}

export function Ambiente({ tono }: { tono?: string }) {
  return (
    <View
      testID="luz"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[estilos.luz, { backgroundImage: luzDeFondo(tono) }]}
    />
  );
}

const estilos = StyleSheet.create({
  luz: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
