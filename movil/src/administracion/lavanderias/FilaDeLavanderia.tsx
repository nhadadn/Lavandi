// Una lavandería de la lista de la administración (administracion-app-E13 y E76; imagen 06 de la Propuesta 06 y P7-06
// de la 07): su nombre, debajo su estado y su plaza y, con la Propuesta 07, una línea más con su calificación
// ("Calificación: 4.8 de 5" o "Sin calificaciones"), sin el semáforo, que solo sale en la ficha y en los indicadores.
// Sin la calificación, porque su consulta falló o la lavandería no viene en el ranking, la fila va sin esa línea. Se toca
// toda la fila, que abre su ficha. La flecha es el carácter "›", como la del encabezado (src/piezas/Encabezado.tsx): la
// app no tiene una librería de íconos.
//
// Con la Propuesta 07 las filas de un grupo van juntas en una tarjeta, separadas por una línea (la .lista de P7-06): la
// tarjeta la pone la pantalla, y cada fila, desde la segunda, la línea de arriba. Las medidas de la .fila de P7-06, con
// los tokens: dieciséis a la izquierda, ocho a la derecha, donde la flecha ya deja su aire, y al menos 64 de alto;
// arriba y abajo la maqueta pone catorce, que tokens.json no tiene: van dieciséis, como el relleno de ResumenPorEstado
// (design.md, sección 5, «Lo que se decide aquí», punto 14); y tres entre sus líneas, que van a cuatro. El nombre, en la
// letra de los titulares a la medida del cuerpo (.fila-t); la plaza y la calificación, en la menor y en el tono suave.
// Colores y medidas de theme.ts (ADR-0013).
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { letra } from '../../tema/letra';
import { color, espaciado, grosor, tipografia } from '../../tema/theme';
import type { LavanderiaEnLaLista } from './api';
import { EstadoYPlaza } from './EstadoYPlaza';
import { NOMBRES_DE_LOS_ESTADOS } from './textos';

interface Propiedades {
  lavanderia: LavanderiaEnLaLista;
  /** La línea de la calificación, ya escrita; sin ella, la fila va sin esa línea. */
  calificacion?: string;
  /** Desde la segunda fila de su grupo, con la línea de borde arriba. */
  siguiente?: boolean;
  alTocar: () => void;
}

// El alto mínimo de la fila, el de la .fila de P7-06: 64.
const ALTO_MINIMO_DE_LA_FILA = espaciado[8];

export function FilaDeLavanderia({ lavanderia, calificacion, siguiente = false, alTocar }: Propiedades) {
  const { id_publico: idPublico, nombre, estado, plaza } = lavanderia;
  return (
    <Pressable
      accessibilityRole="button"
      // El lector de pantalla dice la fila completa: "Lavandería de prueba, Activa, Plaza de prueba, Calificación: 4.8
      // de 5".
      accessibilityLabel={[nombre, NOMBRES_DE_LOS_ESTADOS[estado], plaza.nombre, calificacion]
        .filter(Boolean)
        .join(', ')}
      onPress={alTocar}
      testID={`lavanderia-${idPublico}`}
      style={({ pressed }) => [estilos.fila, siguiente && estilos.siguiente, pressed && estilos.presionada]}
    >
      <View style={estilos.datos}>
        <Text style={[estilos.nombre, letra('titulares', 'fuerte')]}>{nombre}</Text>
        <EstadoYPlaza estado={estado} plaza={plaza} />
        {calificacion ? (
          <Text style={[estilos.calificacion, letra('cuerpo', 'regular')]} testID="calificacion-de-la-lavanderia">
            {calificacion}
          </Text>
        ) : null}
      </View>
      <Text style={estilos.flecha} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        ›
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    minHeight: ALTO_MINIMO_DE_LA_FILA,
    paddingVertical: espaciado[4],
    paddingLeft: espaciado[4],
    paddingRight: espaciado[2],
    backgroundColor: color.semantico.superficie,
  },
  siguiente: {
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  datos: {
    flex: 1,
    gap: espaciado[1],
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  // Los números tabulares, para que las cifras no bailen (design system, reglas transversales).
  calificacion: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    fontVariant: ['tabular-nums'],
  },
  flecha: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.titulo,
  },
});
