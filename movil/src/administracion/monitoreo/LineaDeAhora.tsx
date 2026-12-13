// La línea de la hora del teléfono en el horario de "Recolecciones" del monitoreo (administracion-app-E80; design.md,
// sección 5, «Las piezas nuevas»), con la forma de la .ahora de P7-10 de la Propuesta 7 (C-249): "Ahora · 10:42", en
// el color de acción, seguido de una línea del mismo color hasta la orilla de la tarjeta, sobre el fondo de la pantalla.
//
// - Recibe la hora ya escrita, en HH:MM (horaDelTelefono() de src/administracion/fechas.ts): no lee el reloj. Dónde va
//   dentro del horario lo decide la pantalla.
// - La línea es solo dibujo: el lector de pantalla lee "Ahora · 10:42".
//
// Las medidas de la .ahora que tokens.json no tiene se arman con los tokens de espaciado, la más cercana y, en un
// empate, la mayor (design.md, sección 5, «Lo que se decide aquí», punto 14): el relleno, 8 y 16 donde la maqueta pone
// 6 y 14; entre el texto y la línea, 12 donde pone 10. La línea mide 2, el doble del grosor de control, como la raya de
// BarrasHorizontales. Colores y medidas de theme.ts (ADR-0013); sin librería ni íconos (ADR-0022, alternativa 5).
import { StyleSheet, Text, View } from 'react-native';

import { letra } from '../../tema/letra';
import { color, espaciado, grosor, tipografia } from '../../tema/theme';
import { ahoraALas } from './textos';

// El grueso de la línea: 2, como en P7-10.
const GROSOR_DE_LA_LINEA = grosor.control * 2;

export function LineaDeAhora({ hora }: { hora: string }) {
  return (
    <View style={estilos.renglon} testID="linea-de-ahora">
      <Text style={[estilos.texto, letra('cuerpo', 'fuerte')]}>{ahoraALas(hora)}</Text>
      <View style={estilos.linea} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
    </View>
  );
}

const estilos = StyleSheet.create({
  renglon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[2],
    paddingHorizontal: espaciado[4],
    backgroundColor: color.semantico.fondo,
  },
  texto: {
    color: color.semantico.accion,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  linea: {
    flex: 1,
    height: GROSOR_DE_LA_LINEA,
    borderRadius: GROSOR_DE_LA_LINEA / 2,
    backgroundColor: color.semantico.accion,
  },
});
