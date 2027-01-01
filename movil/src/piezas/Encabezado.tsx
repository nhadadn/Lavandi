// El encabezado de una pantalla: el botón "‹ Atrás" en su propia píldora blanca y el título, sobre la luz de fondo o
// una foto, sin franja blanca (base-E14 y E16; C-362). Sin título cuando el nombre lo dice la pantalla. Colores y medidas
// de theme.ts (ADR-0013); el botón tiene el área táctil mínima y es opaco: donde flota, el contenido pasa por debajo. Sin a dónde regresar (el inicio de sesión abierto como
// primera pantalla, C-237) no hay botón, y el título empieza en el margen.
//
// El botón dice la palabra además de la flecha, y el lector de pantalla dice lo mismo que se ve: "Atrás" (M16 de la
// auditoría del 2026-12-07; C-263). La flecha es el carácter "‹" con la escala tipográfica: la app no tiene una
// librería de íconos y agregarla es una dependencia nueva. Su trazo depende de la letra del sistema y se revisa en un
// teléfono real.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { accesibilidad, color, elevacion, espaciado, grosor, radio, tipografia } from '../tema/theme';

/** Lo que dice el botón del regreso, y su nombre para el lector de pantalla. */
export const ATRAS = 'Atrás';

interface Propiedades {
  titulo?: string;
  /** Sin él, la pantalla no regresa a ningún lado y no lleva el botón. */
  alRegresar?: () => void;
}

export function Encabezado({ titulo, alRegresar }: Propiedades) {
  return (
    <View style={estilos.encabezado} testID="encabezado">
      {alRegresar ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ATRAS}
          onPress={alRegresar}
          testID="regresar"
          style={({ pressed }) => [estilos.regreso, pressed && estilos.regresoPresionado]}
        >
          <View
            style={estilos.contenidoDelRegreso}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={estilos.flecha}>‹</Text>
            <Text style={[estilos.atras, letra('cuerpo', 'semifuerte')]}>{ATRAS}</Text>
          </View>
        </Pressable>
      ) : null}
      {titulo ? (
        <Text accessibilityRole="header" numberOfLines={1} style={[estilos.titulo, letra('titulares', 'fuerte')]}>
          {titulo}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[2],
  },
  regreso: {
    minWidth: accesibilidad.area_tactil_minima_dp,
    minHeight: accesibilidad.area_tactil_minima_dp,
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: espaciado[4],
    paddingLeft: espaciado[3],
    borderRadius: radio.pildora,
    borderWidth: grosor.control,
    borderColor: color.translucido.borde,
    backgroundColor: color.semantico.superficie,
    boxShadow: elevacion[2],
  },
  contenidoDelRegreso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[1],
  },
  atras: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  regresoPresionado: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  flecha: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.titulo_mayor,
    lineHeight: tipografia.escala.titulo_mayor * tipografia.interlineado.apretado,
  },
  titulo: {
    flex: 1,
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    letterSpacing: tipografia.escala.cuerpo_grande * tipografia.espaciado_letra.titular,
  },
});
