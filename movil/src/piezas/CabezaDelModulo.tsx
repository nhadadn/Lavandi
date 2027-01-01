// Lo que abre la primera pantalla de un módulo, como en las imágenes de la Propuesta 04 (b03 y c02; C-325): el logotipo, el
// nombre del módulo y el título, grande (base-E16; C-362). El logotipo es el oficial, no el nombre escrito con la letra de
// los títulos (C-361).
import { StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { color, espaciado, tipografia } from '../tema/theme';
import { LogotipoHorizontal } from './LogotipoHorizontal';
import { Titulo } from './Titulo';

export function CabezaDelModulo({ modulo, titulo }: { modulo: string; titulo: string }) {
  return (
    <View style={estilos.cabeza}>
      <LogotipoHorizontal tamano="cabeza" />
      <View>
        <Text style={[estilos.modulo, letra('cuerpo', 'semifuerte')]}>{modulo}</Text>
        <Titulo alineacion="inicio" tamano="saludo">
          {titulo}
        </Titulo>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cabeza: {
    gap: espaciado[5],
  },
  modulo: {
    color: color.semantico.accion_hover,
    fontSize: tipografia.escala.cuerpo,
  },
});
