// Botón armado con los tokens, como el .btn de los mocks (mocks/comun/estilos.css, "6. Controles"). No es uno de los
// seis componentes del design system: las pantallas de acceso se arman con los tokens (bienvenida, design.md).
// Como en las imágenes de la Propuesta 04 (C-230), va a todo lo ancho y el principal lleva la letra fuerte. Las medidas
// salen de tokens.json (DD-133, punto 5): el principal mide el alto de botón principal; el secundario, el área táctil
// mínima; los dos llevan el grosor de borde de control y la forma de píldora de esas imágenes (C-325). El principal lleva
// además un relieve y una sombra de su color, para que se vea primero (base-E14; C-362).
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { letra } from '../tema/letra';
import { accesibilidad, alto, color, degradado, elevacion, espaciado, grosor, radio, tipografia } from '../tema/theme';
import { Icono, type NombreDeIcono } from './Icono';

type Variante = 'primario' | 'secundario' | 'destructivo';

interface Props {
  children: string;
  onPress: () => void;
  /** primario: la acción principal de la pantalla; secundario: las demás, con borde; destructivo: quita algo, en rojo. */
  variante?: Variante;
  /** Mientras se envía un formulario: muestra que trabaja y no deja volver a tocar (registro-E04). */
  ocupado?: boolean;
  /** El ícono a la izquierda del texto, del color del texto. */
  icono?: NombreDeIcono;
  /** Lo que va a la izquierda del texto, como la "G" de Google (registro-E19). Ocupado, cede su lugar al indicador. */
  delante?: ReactNode;
  /**
   * Mientras falta lo que la acción necesita, como "Continuar" sin ventana elegida (agenda-E08): no se puede tocar y se
   * ve apagado, como el .btn[disabled] de los mocks. El texto del botón dice qué falta.
   */
  deshabilitado?: boolean;
  /**
   * Lo que lee el lector de pantalla en lugar del texto, cuando el texto solo no dice sobre qué actúa: "Quitar la foto
   * 2" en una lista de fotos que dicen "Quitar" (alta-lavanderias-E28).
   */
  paraLeer?: string;
}

export function Boton({
  children,
  onPress,
  variante = 'primario',
  ocupado = false,
  delante = null,
  icono,
  deshabilitado = false,
  paraLeer,
}: Props) {
  const aspecto = ASPECTO[variante];
  const apagado = deshabilitado && !ocupado;
  const alFrente = icono ? (
    <Icono nombre={icono} tono={apagado ? color.semantico.texto_deshabilitado : aspecto.indicador} />
  ) : (
    delante
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={paraLeer ?? (icono ? children : undefined)}
      accessibilityState={{ busy: ocupado, disabled: ocupado || deshabilitado }}
      disabled={ocupado || deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.boton,
        aspecto.boton,
        variante === 'primario' && !pressed && !apagado && estilos.relieve,
        pressed && aspecto.presionado,
        apagado && estilos.deshabilitado,
      ]}
    >
      {ocupado ? <ActivityIndicator color={aspecto.indicador} /> : alFrente}
      <Text
        style={[estilos.texto, aspecto.texto, letra('cuerpo', aspecto.peso), apagado && estilos.textoDeshabilitado]}
      >
        {children}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    alignSelf: 'stretch',
    paddingHorizontal: espaciado[5],
    borderWidth: grosor.control,
    borderRadius: radio.pildora,
    flexDirection: 'row',
    gap: espaciado[2],
    alignItems: 'center',
    justifyContent: 'center',
  },
  primario: {
    minHeight: alto.boton_principal,
    backgroundColor: color.semantico.accion,
    borderColor: color.semantico.accion,
  },
  relieve: {
    backgroundImage: degradado.accion,
    boxShadow: elevacion.accion,
  },
  primarioPresionado: {
    backgroundColor: color.semantico.accion_hover,
    borderColor: color.semantico.accion_hover,
  },
  destructivo: {
    minHeight: alto.boton_principal,
    backgroundColor: color.estado.error,
    borderColor: color.estado.error,
  },
  destructivoPresionado: {
    opacity: 0.85,
  },
  secundario: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    backgroundColor: color.semantico.superficie,
    borderColor: color.semantico.borde_fuerte,
  },
  secundarioPresionado: {
    backgroundColor: color.semantico.fondo,
  },
  texto: {
    flexShrink: 1,
    fontSize: tipografia.escala.cuerpo,
  },
  textoPrimario: {
    color: color.semantico.accion_texto,
  },
  textoSecundario: {
    color: color.semantico.texto,
  },
  deshabilitado: {
    backgroundColor: color.semantico.superficie_hundida,
    borderColor: color.semantico.borde,
  },
  textoDeshabilitado: {
    color: color.semantico.texto_deshabilitado,
  },
});

// Lo que cambia de una variante a otra: el fondo y el borde, el estado presionado, el texto, su peso y el indicador de
// ocupado.
const ASPECTO = {
  primario: {
    boton: estilos.primario,
    presionado: estilos.primarioPresionado,
    texto: estilos.textoPrimario,
    peso: 'fuerte',
    indicador: color.semantico.accion_texto,
  },
  destructivo: {
    boton: estilos.destructivo,
    presionado: estilos.destructivoPresionado,
    texto: estilos.textoPrimario,
    peso: 'fuerte',
    indicador: color.semantico.accion_texto,
  },
  secundario: {
    boton: estilos.secundario,
    presionado: estilos.secundarioPresionado,
    texto: estilos.textoSecundario,
    peso: 'semifuerte',
    indicador: color.semantico.texto,
  },
} as const satisfies Record<Variante, unknown>;
