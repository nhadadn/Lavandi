// Un grupo de campos o de datos dentro de su tarjeta (base-E16; C-363). Así los formularios se leen igual en los cuatro
// módulos: ningún campo queda suelto sobre la luz de fondo. El título del grupo, si lleva, va antes y afuera.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { espaciado } from '../tema/theme';
import { TARJETA } from './tarjeta';

export function Grupo({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <View style={estilos.grupo} testID={testID}>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    gap: espaciado[4],
    padding: espaciado[4],
    ...TARJETA,
  },
});
