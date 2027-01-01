// El panel translúcido (base-E14; C-362): la tarjeta que va encima de una foto, del mapa o de la luz de fondo y deja pasar
// un poco de lo que hay debajo. No desenfoca: eso pide una librería nativa y en los teléfonos sencillos cuesta. Con su
// blanco, el texto cumple el contraste aunque debajo haya negro (__tests__/tema/tema.test.ts). Colores y medidas de
// theme.ts (ADR-0013, adenda del 2026-12-29).
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { color, elevacion, espaciado, grosor, radio } from '../tema/theme';

interface Propiedades {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Panel({ children, style, testID }: Propiedades) {
  return (
    <View style={[estilos.panel, style]} testID={testID}>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  panel: {
    gap: espaciado[4],
    padding: espaciado[5],
    borderWidth: grosor.control,
    borderColor: color.translucido.borde,
    borderRadius: radio.panel,
    backgroundColor: color.translucido.panel,
    boxShadow: elevacion.panel,
  },
});
