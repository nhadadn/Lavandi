// El título de un grupo de una lista con su cuenta en una píldora (design.md, sección 5, «Las piezas nuevas»; ADR-0022,
// adenda del 2026-11-26), con la forma de la Propuesta 07 (.tgrupo de P7-06 y P7-08): "Activas 2", "Por dar de alta 2".
// Lo usan los grupos por estado de Lavanderías y Repartidores (administracion-app-E75 y E78) y el de "Sin comisión que
// les aplique" de Comisiones (administracion-app-E81).
//
// - El título es TituloDeSeccion, tal cual, a 20 (titulo_menor): la .tgrupo de la maqueta lo pone a 18, y manda
//   TituloDeSeccion (design.md, sección 5, «Lo que se decide aquí»). La cuenta va a su lado, en una píldora del color
//   hundido, en números tabulares.
// - Se anuncia como un solo encabezado, con su título y su cuenta: "Activas: 2".
// - La píldora lleva delante el testID de la pieza ("titulo-de-grupo-cuenta"): una lista tiene varios grupos, y cada
//   uno recibe el suyo.
//
// No trae cifras propias: la cuenta llega por propiedades, ya contada por la pantalla. No es uno de los seis
// componentes del design system: se arma con TituloDeSeccion y los tokens (ADR-0013).
import { StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { color, espaciado, radio, tipografia } from '../tema/theme';
import { TituloDeSeccion } from './TituloDeSeccion';

interface Propiedades {
  titulo: string;
  cuenta: number;
  testID?: string;
}

export function TituloDeGrupo({ titulo, cuenta, testID = 'titulo-de-grupo' }: Propiedades) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${titulo}: ${cuenta}`}
      style={estilos.fila}
      testID={testID}
    >
      <TituloDeSeccion>{titulo}</TituloDeSeccion>
      <View style={estilos.pildora} testID={`${testID}-cuenta`}>
        <Text style={[estilos.cuenta, letra('cuerpo', 'fuerte')]}>{String(cuenta)}</Text>
      </View>
    </View>
  );
}

// Las medidas de la .cuenta de P7-06: al menos 26 de ancho (24 en tokens.json), ocho a los lados.
const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: espaciado[2],
  },
  pildora: {
    minWidth: espaciado[5],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espaciado[2],
    paddingVertical: espaciado[1],
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.superficie_hundida,
  },
  cuenta: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.apretado,
    fontVariant: ['tabular-nums'],
  },
});
