// Un renglón de "Para atender" del tablero del inicio (design.md del cambio administracion-en-la-app, sección 5, "Las
// piezas nuevas"; tareas 24.13 y 24.15; administracion-app-E65 a E67, E70 y E71), como la .fila de P7-01 a P7-05 de la
// Propuesta 7 (C-249). Tres formas:
//
// - con su cuenta: el cuadro con la cuenta, lleno del color de acción si lo resuelve la administración, o con borde
//   ámbar si espera una decisión; el título, el detalle (los nombres o los folios), la marca "Por confirmar · DD-NNN"
//   si espera una DD, y "›". Se toca todo el renglón, que abre donde se resuelve: el tablero no resuelve nada. El lector
//   de pantalla lo lee en un solo anuncio, con la cuenta, el detalle y la marca, y dice adónde lleva;
// - revisando: mientras llega lo que necesita, en el bloque donde va a quedar su renglón, el lugar del cuadro y del
//   detalle con bloques del color hundido, sin animación, como el Esqueleto, y el giro con su texto a la vista
//   ("Revisando las comisiones…"; P7-02);
// - con error: el cuadro con borde de error y "!", el título de la falla, su mensaje e "Intentar de nuevo", que vuelve
//   a pedir solo lo suyo (P7-03).
//
// No consulta ni cuenta nada: la cuenta, los textos y adónde lleva llegan por propiedades. La marca llega como hijo
// (MarcaPorConfirmar). Se arma con las vistas de React Native y los tokens, sin librería ni íconos (ADR-0013; ADR-0022,
// alternativa 5); la flecha es el carácter "›", como la de FilaDeLavanderia. Las medidas de la maqueta que tokens.json no
// tiene van con la más cercana (design.md, sección 5, «Lo que se decide aquí», punto 14): el cuadro de 40, ocho más
// treinta y dos, exacto; los rellenos de 14 de la .fila, que empatan entre 12 y 16, a 16, como los de las tarjetas
// (punto 14, la .resumen y la .pendiente), con ocho a la derecha, donde la flecha deja su aire, como la .kpi; los 3 entre
// el título y el detalle, que empatan entre 0 y 4, a 4, para que no se toquen; los 6 sobre la marca, que empatan entre
// 4 y 8, a 8, como sobre el pie de la tarjeta de cifra; y la barra del detalle mientras revisa, de 12, exacta.
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Enlace } from '../../piezas/Enlace';
import { letra } from '../../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../../tema/theme';

/** resuelve: lo resuelve la administración; espera: espera una decisión (una DD). */
export type TonoDeLaCuenta = 'resuelve' | 'espera';

export type PropiedadesDeLaFila =
  | {
      tipo: 'cuenta';
      tono: TonoDeLaCuenta;
      cuenta: number;
      /** "Repartidores por dar de alta". */
      titulo: string;
      /** "Repartidor de prueba 4 y Repartidor de prueba 3". */
      detalle: string;
      /** Lo que espera, con MarcaPorConfirmar; y cómo la lee el lector de pantalla. */
      marca?: { pieza: ReactNode; paraLeer: string };
      /** Adónde lleva, para el lector de pantalla: "Abre los repartidores". */
      destino: string;
      alTocar: () => void;
      testID: string;
    }
  | {
      tipo: 'revisando';
      /** "Revisando las comisiones…". */
      texto: string;
      testID: string;
    }
  | {
      tipo: 'error';
      /** "No se pudieron revisar las comisiones". */
      titulo: string;
      /** El mensaje de la falla, o lo que no se revisó por ella. */
      mensaje: string;
      intentarDeNuevo: string;
      alIntentarDeNuevo: () => void;
      testID: string;
    };

/** El lado del cuadro de la cuenta: 40, como el .pozo de P7-01. */
const LADO_DEL_CUADRO = espaciado[6] + espaciado[2];

/** El borde del cuadro que espera o que falló: 2, como el del .pozo-espera y el .pozo-error. */
const BORDE_DEL_CUADRO = 2 * grosor.control;

/** El alto mínimo del renglón: 64, como la .fila. */
const ALTO_MINIMO = espaciado[8];

export function FilaParaAtender(propiedades: PropiedadesDeLaFila) {
  switch (propiedades.tipo) {
    case 'cuenta':
      return <ConSuCuenta {...propiedades} />;
    case 'revisando':
      return (
        <View
          accessible
          accessibilityLabel={propiedades.texto}
          accessibilityState={{ busy: true }}
          style={estilos.fila}
          testID={propiedades.testID}
        >
          <View style={[estilos.cuadro, estilos.cuadroHundido]} />
          <View style={[estilos.textos, estilos.revisando]}>
            <View style={estilos.conElGiro}>
              <ActivityIndicator color={color.semantico.accion} />
              <Text style={[estilos.detalle, letra('cuerpo', 'regular')]}>{propiedades.texto}</Text>
            </View>
            <View style={estilos.barra} />
          </View>
        </View>
      );
    case 'error':
      return (
        <View style={estilos.fila} testID={propiedades.testID}>
          <View
            style={[estilos.cuadro, estilos.cuadroConBorde, estilos.cuadroDeError]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={[estilos.cuenta, estilos.cuentaDeError, letra('titulares', 'fuerte')]}>!</Text>
          </View>
          <View style={estilos.textos}>
            <View role="alert" accessible accessibilityLabel={`${propiedades.titulo}. ${propiedades.mensaje}`}>
              <Text style={[estilos.titulo, letra('titulares', 'fuerte')]}>{propiedades.titulo}</Text>
              <Text style={[estilos.detalle, estilos.separado, letra('cuerpo', 'regular')]}>
                {propiedades.mensaje}
              </Text>
            </View>
            <Enlace texto={propiedades.intentarDeNuevo} alTocar={propiedades.alIntentarDeNuevo} />
          </View>
        </View>
      );
  }
}

function ConSuCuenta({
  tono,
  cuenta,
  titulo,
  detalle,
  marca,
  destino,
  alTocar,
  testID,
}: Extract<PropiedadesDeLaFila, { tipo: 'cuenta' }>) {
  const espera = tono === 'espera';
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[`${titulo}: ${cuenta}`, detalle, marca?.paraLeer].filter(Boolean).join('. ')}
      accessibilityHint={destino}
      onPress={alTocar}
      testID={testID}
      style={({ pressed }) => [estilos.fila, pressed && estilos.presionada]}
    >
      <View
        style={[estilos.cuadro, espera ? [estilos.cuadroConBorde, estilos.cuadroQueEspera] : estilos.cuadroLleno]}
        testID={`${testID}-cuadro`}
      >
        <Text
          style={[estilos.cuenta, espera ? estilos.cuentaQueEspera : estilos.cuentaLlena, letra('titulares', 'fuerte')]}
          testID={`${testID}-cuenta`}
        >
          {String(cuenta)}
        </Text>
      </View>
      <View style={estilos.textos}>
        <Text style={[estilos.titulo, letra('titulares', 'fuerte')]}>{titulo}</Text>
        <Text style={[estilos.detalle, estilos.separado, letra('cuerpo', 'regular')]}>{detalle}</Text>
        {marca ? (
          <View style={estilos.marca} testID={`${testID}-marca`}>
            {marca.pieza}
          </View>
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
    alignItems: 'flex-start',
    gap: espaciado[3],
    minHeight: ALTO_MINIMO,
    paddingVertical: espaciado[4],
    paddingLeft: espaciado[4],
    paddingRight: espaciado[2],
    backgroundColor: color.semantico.superficie,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  cuadro: {
    width: LADO_DEL_CUADRO,
    height: LADO_DEL_CUADRO,
    flexShrink: 0,
    borderRadius: radio.medio,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuadroLleno: {
    backgroundColor: color.semantico.accion,
  },
  cuadroConBorde: {
    backgroundColor: color.semantico.superficie,
    borderWidth: BORDE_DEL_CUADRO,
  },
  cuadroQueEspera: {
    borderColor: color.estado.atencion,
  },
  cuadroDeError: {
    borderColor: color.estado.error,
  },
  cuadroHundido: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  // La cuenta en la letra de título menor, en números tabulares, para que no baile (design system, reglas transversales).
  cuenta: {
    fontSize: tipografia.escala.titulo_menor,
    lineHeight: tipografia.escala.titulo_menor,
    fontVariant: ['tabular-nums'],
  },
  cuentaLlena: {
    color: color.semantico.accion_texto,
  },
  cuentaQueEspera: {
    color: color.estado.atencion,
  },
  cuentaDeError: {
    color: color.estado.error,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  titulo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.apretado,
  },
  detalle: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  separado: {
    marginTop: espaciado[1],
  },
  marca: {
    flexDirection: 'row',
    marginTop: espaciado[2],
  },
  revisando: {
    gap: espaciado[2],
  },
  conElGiro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  barra: {
    width: '70%',
    height: espaciado[3],
    borderRadius: radio.medio,
    backgroundColor: color.semantico.superficie_hundida,
  },
  // Del alto de su letra, como la .chev (24px/1), al centro del renglón.
  flecha: {
    alignSelf: 'center',
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.titulo,
    lineHeight: tipografia.escala.titulo,
  },
});
