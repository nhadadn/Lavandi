// Las entradas a las otras pantallas del módulo, cada una con su ícono arriba y su nombre abajo (C-323): "Historial de
// pedidos", "Estadísticas"… Van juntas en un panel y en una sola línea, para que los pedidos queden a la vista sin
// recorrer la pantalla (base-E16; C-362). Con la letra del teléfono en grande bajan a dos por renglón, para que ningún
// nombre se parta. Cada una es un enlace.
import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';

import { letra } from '../tema/letra';
import { accesibilidad, color, espaciado, radio, tipografia } from '../tema/theme';
import { Medallon, type NombreDeIcono } from './Icono';
import { Panel } from './Panel';

export interface Entrada {
  texto: string;
  icono: NombreDeIcono;
  alTocar: () => void;
}

// Desde aquí, el nombre más largo ya no cabe en un cuarto del ancho de un celular.
const LETRA_GRANDE = 1.15;

export function EntradasConIcono({ entradas }: { entradas: readonly Entrada[] }) {
  const { fontScale: escalaDeLaLetra } = useWindowDimensions();
  const ancho = escalaDeLaLetra > LETRA_GRANDE ? '50%' : (`${100 / entradas.length}%` as const);
  return (
    <Panel style={estilos.entradas} testID="entradas-del-modulo">
      {entradas.map(({ texto, icono, alTocar }) => (
        <Pressable
          key={texto}
          role="link"
          accessibilityLabel={texto}
          onPress={alTocar}
          style={({ pressed }) => [estilos.entrada, { width: ancho }, pressed ? estilos.presionada : null]}
        >
          <Medallon nombre={icono} />
          <Text style={[estilos.texto, letra('cuerpo', 'semifuerte')]}>{texto}</Text>
        </Pressable>
      ))}
    </Panel>
  );
}

const estilos = StyleSheet.create({
  entradas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 0,
    padding: espaciado[2],
  },
  entrada: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    alignItems: 'center',
    gap: espaciado[2],
    paddingVertical: espaciado[3],
    borderRadius: radio.tarjeta,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  texto: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.micro,
    textAlign: 'center',
  },
});
