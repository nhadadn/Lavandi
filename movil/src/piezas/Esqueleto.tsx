// El esqueleto: guarda el lugar de lo que todavía no llega, con bloques del color hundido (design.md del cambio
// administracion-en-la-app, sección 5, "Las piezas nuevas"; administracion-app-E70). Con la forma de la .esq de P7-02 de
// la Propuesta 7 de la administración (C-249): cada parte del tablero se pinta cuando llega su respuesta, y la que falta
// guarda su lugar con un esqueleto.
//
// - Cada bloque es una vista de superficie_hundida, del ancho y del alto que se le piden: el alto de la letra o de la
//   pieza cuyo lugar guarda, para que al llegar la cifra no salte nada.
// - No se anima: ni brillo ni pulso. Así respeta el movimiento reducido del teléfono sin tener que preguntarlo.
// - Se anuncia al lector de pantalla con su texto ("Cargando los ingresos…"), ocupado mientras carga, y los bloques no
//   se leen: son dibujo.
//
// No trae textos propios: el texto para el lector de pantalla llega por propiedades. No es uno de los seis componentes
// del design system: se arma con las vistas de React Native y los tokens, sin librería (ADR-0013; ADR-0022, alternativa
// 5).
import { StyleSheet, View, type DimensionValue } from 'react-native';

import { color, espaciado, radio } from '../tema/theme';

/** Un bloque del esqueleto: lo ancho, un porcentaje de su lugar ("60%") o puntos, y lo alto, en puntos. */
export interface BloqueDelEsqueleto {
  ancho: DimensionValue;
  alto: number;
}

interface Propiedades {
  /** Lo que lee el lector de pantalla mientras llega: "Cargando los pedidos del mes…". */
  paraLeer: string;
  /** Los bloques, de arriba abajo. */
  bloques: readonly BloqueDelEsqueleto[];
  testID?: string;
}

export function Esqueleto({ paraLeer, bloques, testID = 'esqueleto' }: Propiedades) {
  return (
    <View
      accessible
      accessibilityLabel={paraLeer}
      accessibilityState={{ busy: true }}
      testID={testID}
      style={estilos.esqueleto}
    >
      {bloques.map(({ ancho, alto }, indice) => (
        <View
          key={indice}
          testID={`${testID}-bloque-${indice}`}
          style={[estilos.bloque, { width: ancho, height: alto }]}
        />
      ))}
    </View>
  );
}

// Ocho entre bloques, como los de P7-02; la esquina, la de los bloques de la tarjeta y del cuadro de "Para atender".
const estilos = StyleSheet.create({
  esqueleto: {
    alignSelf: 'stretch',
    gap: espaciado[2],
  },
  bloque: {
    borderRadius: radio.medio,
    backgroundColor: color.semantico.superficie_hundida,
  },
});
