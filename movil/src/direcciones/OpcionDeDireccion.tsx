// Una dirección para elegir como recogida o como entrega (direcciones-E06 a E10), como las opciones de radio del
// tablero "Dirección (3 de 4)" de la Propuesta 5 corregida (C-233) y la imagen a08-direccion de la Propuesta 04: el
// nombre de la favorita, o sus señas si no tiene, y debajo las señas, el municipio y las referencias. Se elige tocando
// toda la tarjeta; es de opción única. La elegida lleva el borde de foco y el punto lleno, y su estado se anuncia, así
// el color no es la única señal (design system, reglas transversales). No es uno de los seis componentes del design
// system: se arma con los tokens (ADR-0013), como la opción de servicio. Área táctil mínima de 48. Del mock no entra la
// estrella: las favoritas van bajo su propio título.
//
// Una "Usada antes" que no sirve para la lavandería del pedido (C-297; direcciones-E31) lleva el motivo debajo, en el
// color de error, y no se puede elegir: se anuncia deshabilitada y el motivo va en su etiqueta.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { accesibilidad, color, espaciado, grosor, radio, tipografia } from '../tema/theme';
import type { Direccion } from './api';
import { TARJETA } from '../piezas/tarjeta';
import { complementoEnTexto, senasEnTexto } from './textos';

interface Propiedades {
  direccion: Direccion;
  elegida: boolean;
  alElegir: () => void;
  /** Por qué no sirve para la lavandería del pedido (direcciones-E31); sin él, se puede elegir. */
  noSirve?: string;
}

export function OpcionDeDireccion({ direccion, elegida, alElegir, noSirve }: Propiedades) {
  const senas = senasEnTexto(direccion);
  const titulo = direccion.alias ?? senas;
  const lineas = [direccion.alias ? senas : '', complementoEnTexto(direccion)].filter(Boolean);
  const apagada = noSirve !== undefined;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: elegida, disabled: apagada }}
      accessibilityLabel={[titulo, ...lineas, ...(apagada ? [noSirve] : [])].join(', ')}
      onPress={alElegir}
      disabled={apagada}
      style={({ pressed }) => [
        estilos.opcion,
        elegida && estilos.elegida,
        pressed && estilos.presionada,
        apagada && estilos.apagada,
      ]}
    >
      <View style={[estilos.circulo, elegida && estilos.circuloElegido]}>
        {elegida ? <View style={estilos.punto} /> : null}
      </View>
      <View style={estilos.textos}>
        <Text style={[estilos.titulo, letra('cuerpo', 'semifuerte')]}>{titulo}</Text>
        {lineas.map((linea) => (
          <Text key={linea} style={[estilos.linea, letra('cuerpo', 'regular')]}>
            {linea}
          </Text>
        ))}
        {apagada ? <Text style={[estilos.noSirve, letra('cuerpo', 'semifuerte')]}>{noSirve}</Text> : null}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  opcion: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[4],
    ...TARJETA,
  },
  elegida: {
    borderColor: color.semantico.foco,
  },
  presionada: {
    backgroundColor: color.semantico.fondo,
  },
  // La que no sirve para la lavandería: el fondo hundido y el borde suave, además del motivo escrito.
  apagada: {
    borderColor: color.semantico.borde,
    backgroundColor: color.semantico.superficie_hundida,
  },
  circulo: {
    width: espaciado[5],
    height: espaciado[5],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: grosor.control,
    borderColor: color.semantico.borde_fuerte,
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.superficie,
  },
  circuloElegido: {
    borderColor: color.semantico.accion,
  },
  punto: {
    width: espaciado[3],
    height: espaciado[3],
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.accion,
  },
  textos: {
    flex: 1,
    gap: espaciado[1],
  },
  titulo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  // Las líneas de la dirección, al tamaño del cuerpo (M18 de la auditoría del 2026-12-07).
  linea: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  noSirve: {
    color: color.estado.error,
    fontSize: tipografia.escala.cuerpo,
  },
});
