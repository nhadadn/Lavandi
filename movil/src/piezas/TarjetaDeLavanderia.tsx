// La tarjeta de lavandería, componente 1 del design system (vault/design-system/componentes.md): el nombre, la distancia
// y la calificación (cercanas-E12) y "Ver perfil". Se toca toda la tarjeta, que abre el perfil. Con la composición de la
// tarjeta del tablero "Inicio" de la Propuesta 5 corregida (C-233). Colores y medidas de theme.ts (ADR-0013).
//
// Lo que no lleva todavía: el estado de disponibilidad (Abierta, Sin cupo hoy, Cerrada) es cercanas-E13, que espera a
// DD-083 y DD-078; el precio "desde X por kilo" y la foto esperan a DD-010 y DD-135 (punto 2). Sin esos estados, la
// acción es siempre "Ver perfil".
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { accesibilidad, color, espaciado, tipografia } from '../tema/theme';
import { TARJETA } from './tarjeta';
import { Medallon } from './Icono';

interface Propiedades {
  nombre: string;
  /** La distancia y la calificación, ya en texto. */
  detalle: string;
  alTocar: () => void;
  /** La del pin que se tocó en el mapa: con el borde de la acción (cercanas-E28). */
  elegida?: boolean;
  testID?: string;
}

export function TarjetaDeLavanderia({ nombre, detalle, alTocar, elegida = false, testID }: Propiedades) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={alTocar}
      testID={testID}
      accessibilityState={{ selected: elegida }}
      style={({ pressed }) => [estilos.tarjeta, elegida && estilos.elegida, pressed && estilos.presionada]}
    >
      {({ pressed }) => (
        <>
          <View style={estilos.cabecera}>
            <Medallon nombre="lavanderia" />
            <View style={estilos.crece}>
              <Text style={[estilos.nombre, letra('titulares', 'fuerte')]}>{nombre}</Text>
              <Text style={[estilos.detalle, letra('cuerpo', 'regular')]}>{detalle}</Text>
            </View>
          </View>
          <View style={estilos.pie}>
            <Text style={[estilos.accion, letra('cuerpo', 'fuerte'), pressed && estilos.accionPresionada]}>Ver perfil</Text>
          </View>
        </>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    gap: espaciado[1],
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[3],
    ...TARJETA,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  elegida: {
    borderColor: color.semantico.accion,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
  },
  crece: {
    flex: 1,
    gap: espaciado[1],
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
  },
  detalle: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  pie: {
    alignItems: 'flex-end',
  },
  accion: {
    color: color.semantico.accion,
    fontSize: tipografia.escala.cuerpo,
  },
  // Sobre la superficie hundida, el color de acción queda debajo de 4.5:1; el de acción presionado sí llega, como en el
  // botón de texto (Boton.tsx y __tests__/tema/tema.test.ts).
  accionPresionada: {
    color: color.semantico.accion_hover,
  },
});
