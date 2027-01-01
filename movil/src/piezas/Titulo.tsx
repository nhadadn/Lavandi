// El título de una pantalla, anunciado como encabezado por los lectores de pantalla. Como el .titulo-pantalla de las
// imágenes de la Propuesta 04 (C-230): la escala de título, o la mayor para el nombre del producto; al centro o a la
// izquierda, según la pantalla.
// Va en la letra de titulares, fuerte (adenda del 2026-11-21 de ADR-0013).
import { StyleSheet, Text } from 'react-native';

import { escalaDeTitular, letra } from '../tema/letra';
import { color, tipografia } from '../tema/theme';

export type Alineacion = 'centro' | 'inicio';

interface Propiedades {
  children: string;
  /** saludo: el del inicio de sesión (registro-E41); mayor: el nombre del producto en la bienvenida; pantalla: el título grande de las demás. */
  tamano?: 'saludo' | 'mayor' | 'pantalla';
  alineacion?: Alineacion;
}

export function Titulo({ children, tamano = 'pantalla', alineacion = 'centro' }: Propiedades) {
  return (
    <Text
      accessibilityRole="header"
      style={[
        estilos.titulo,
        letra('titulares', 'fuerte'),
        estilos[tamano],
        alineacion === 'inicio' ? estilos.inicio : estilos.centro,
      ]}
    >
      {children}
    </Text>
  );
}

// El tamaño, el interlineado y el espaciado de letra de los titulares, con la regla de escalaDeTitular.
const estilos = StyleSheet.create({
  titulo: {
    color: color.semantico.texto,
  },
  saludo: escalaDeTitular(tipografia.escala.despliegue),
  mayor: escalaDeTitular(tipografia.escala.titulo_mayor),
  pantalla: escalaDeTitular(tipografia.escala.titulo),
  centro: {
    textAlign: 'center',
  },
  inicio: {
    textAlign: 'left',
  },
});
