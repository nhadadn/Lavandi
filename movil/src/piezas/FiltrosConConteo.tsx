// Los filtros de una lista de pedidos, cada uno con cuántos hay: "Nuevos 3" (pedidos-lavanderia-E23 y repartidor-E57;
// C-327). Son píldoras que bajan de renglón si no caben, para que ninguna quede escondida. La elegida va llena del color
// de la acción y se anuncia como seleccionada: el color no es la única señal. Colores y medidas de theme.ts (ADR-0013).
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { accesibilidad, color, degradado, espaciado, grosor, radio, tipografia } from '../tema/theme';

interface Propiedades<Clave extends string> {
  /** cuantos en null: todavía no se sabe, y no se dice. */
  filtros: readonly { clave: Clave; texto: string; cuantos: number | null }[];
  elegido: Clave;
  alElegir: (clave: Clave) => void;
}

export function FiltrosConConteo<Clave extends string>({ filtros, elegido, alElegir }: Propiedades<Clave>) {
  return (
    <View accessibilityRole="tablist" testID="filtros-de-los-pedidos" style={estilos.fila}>
      {filtros.map(({ clave, texto, cuantos }) => {
        const esElElegido = clave === elegido;
        return (
          <Pressable
            key={clave}
            accessibilityRole="tab"
            accessibilityState={{ selected: esElElegido }}
            accessibilityLabel={cuantos === null ? texto : `${texto}, ${cuantos}`}
            onPress={() => alElegir(clave)}
            style={({ pressed }) => [
              estilos.filtro,
              esElElegido ? estilos.elegido : null,
              pressed && !esElElegido ? estilos.presionado : null,
            ]}
          >
            <Text
              style={[
                estilos.texto,
                letra('cuerpo', esElElegido ? 'fuerte' : 'semifuerte'),
                esElElegido ? estilos.textoElegido : null,
              ]}
            >
              {cuantos === null ? texto : `${texto} ${cuantos}`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciado[2],
  },
  filtro: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    justifyContent: 'center',
    paddingHorizontal: espaciado[4],
    borderWidth: grosor.control,
    borderColor: color.translucido.borde,
    borderRadius: radio.pildora,
    backgroundColor: color.translucido.panel,
  },
  elegido: {
    borderColor: color.semantico.accion,
    backgroundColor: color.semantico.accion,
    backgroundImage: degradado.accion,
  },
  presionado: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  texto: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
    fontVariant: ['tabular-nums'],
  },
  textoElegido: {
    color: color.semantico.accion_texto,
  },
});
