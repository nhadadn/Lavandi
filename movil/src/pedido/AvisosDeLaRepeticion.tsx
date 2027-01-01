// Los avisos de un pedido que se repite (historial-E05, E19 y E20): arriba del paso donde se elige otra vez, lo que se
// copió del pedido anterior y lo que ya no se pudo copiar. El primer renglón va en el color del texto; los avisos, en el
// de atención, con el borde además del color. El lector de pantalla los lee al aparecer. No es uno de los seis
// componentes del design system: se arma con los tokens (ADR-0013), como la tarjeta de "Mis pedidos".
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../tema/theme';

interface Propiedades {
  /** Lo que se dice primero, en el color del texto, si lo hay. */
  introduccion?: string;
  avisos: string[];
  /** Una acción debajo, como "Buscar otra lavandería". */
  children?: ReactNode;
}

/** Sin introducción ni avisos, no ocupa lugar. */
export function AvisosDeLaRepeticion({ introduccion, avisos, children }: Propiedades) {
  if (!introduccion && avisos.length === 0) {
    return null;
  }
  return (
    <View testID="avisos-de-la-repeticion" accessibilityLiveRegion="polite" style={estilos.caja}>
      {introduccion ? <Text style={[estilos.introduccion, letra('cuerpo', 'regular')]}>{introduccion}</Text> : null}
      {avisos.map((aviso) => (
        <Text key={aviso} style={[estilos.aviso, letra('cuerpo', 'semifuerte')]}>
          {aviso}
        </Text>
      ))}
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: {
    gap: espaciado[2],
    padding: espaciado[3],
    borderWidth: grosor.control,
    borderColor: color.estado.atencion,
    borderRadius: radio.mayor,
    backgroundColor: color.semantico.superficie,
  },
  introduccion: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  aviso: {
    color: color.estado.atencion,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
