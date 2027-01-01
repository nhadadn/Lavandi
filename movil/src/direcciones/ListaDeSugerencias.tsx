// La lista de sugerencias bajo la calle, como en las apps de viajes y de mapas (C-292; direcciones-E21): cada una con su
// texto principal y, debajo, su colonia, su municipio y su código postal, y al final la atribución de los datos según
// su fuente. Tocar una la elige. Se arma con los tokens (ADR-0013), como las opciones de dirección; área táctil mínima
// de 48.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { accesibilidad, color, espaciado, grosor, radio, tipografia } from '../tema/theme';
import type { FuenteDeLaSugerencia, LugarSugerido } from './api';
import { ATRIBUCION_DE_LAS_SUGERENCIAS, TEXTOS_DE_DIRECCIONES } from './textos';

interface Propiedades {
  lugares: LugarSugerido[];
  fuente: FuenteDeLaSugerencia | null;
  alElegir: (lugar: LugarSugerido) => void;
}

export function ListaDeSugerencias({ lugares, fuente, alElegir }: Propiedades) {
  if (lugares.length === 0) {
    return null;
  }
  const atribucion = fuente ? ATRIBUCION_DE_LAS_SUGERENCIAS[fuente] : undefined;
  return (
    <View style={estilos.lista} testID="sugerencias-de-la-calle" accessibilityLabel={TEXTOS_DE_DIRECCIONES.sugerencias}>
      {lugares.map((lugar, indice) => (
        <Pressable
          key={lugar.id_lugar}
          accessibilityRole="button"
          accessibilityLabel={[lugar.principal, lugar.secundario].filter(Boolean).join(', ')}
          onPress={() => alElegir(lugar)}
          style={({ pressed }) => [estilos.opcion, indice > 0 && estilos.conLinea, pressed && estilos.presionada]}
        >
          <Text style={[estilos.principal, letra('cuerpo', 'semifuerte')]}>{lugar.principal}</Text>
          {lugar.secundario ? (
            <Text style={[estilos.secundario, letra('cuerpo', 'regular')]}>{lugar.secundario}</Text>
          ) : null}
        </Pressable>
      ))}
      {atribucion ? <Text style={[estilos.atribucion, letra('cuerpo', 'regular')]}>{atribucion}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: {
    borderWidth: grosor.control,
    borderColor: color.semantico.borde_fuerte,
    borderRadius: radio.mayor,
    backgroundColor: color.semantico.superficie,
    overflow: 'hidden',
  },
  opcion: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    justifyContent: 'center',
    gap: espaciado[1],
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[3],
  },
  conLinea: {
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  presionada: {
    backgroundColor: color.semantico.fondo,
  },
  principal: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  secundario: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  atribucion: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[2],
    textAlign: 'right',
  },
});
