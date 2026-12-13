// "Para atender" del tablero del inicio (design.md del cambio administracion-en-la-app, sección 5, "El tablero del
// inicio", paso 3, y "Las piezas nuevas"; tarea 24.13; administracion-app-E65 a E67), como la .seccion de P7-01 a P7-05
// de la Propuesta 7 (C-249):
//
// - el título "Para atender", con TituloDeSeccion y sin cuenta: contaría también lo que no se puede resolver;
// - una tarjeta con lo que la administración resuelve arriba, un renglón por cosa (FilaParaAtender); sin nada que
//   resolver ni nada que lo esté revisando, "Nada que atender por ahora", sin cuadro ni "›" (P7-05);
// - debajo, bajo el subencabezado "Esperan una decisión", lo que no puede resolver todavía. Sin nada que espere una
//   decisión ni nada que lo esté revisando, el subencabezado y su bloque no salen (design.md, sección 5, «Lo que se
//   decide aquí», punto 3). El subencabezado se lee como encabezado, aunque en la maqueta es un div .subcab (punto 27).
//
// Una línea de borde separa cada renglón del anterior y del subencabezado, como la .lista. No decide qué renglones van:
// los recibe ya armados, en su orden (app/administracion/index.tsx). Se arma con las vistas y los tokens, sin librería
// (ADR-0013; ADR-0022, alternativa 5). Las medidas de la maqueta que tokens.json no tiene van con la más cercana
// (design.md, sección 5, «Lo que se decide aquí», punto 14): los 10 y 14 del subencabezado, que empatan, a 8 y 16, los
// 16 iguales a los del renglón; y los 12 entre el título y la tarjeta, como la .seccion.
import { Fragment, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TituloDeSeccion } from '../../piezas/TituloDeSeccion';
import { letra } from '../../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../../tema/theme';
import { FilaParaAtender, type PropiedadesDeLaFila } from './FilaParaAtender';
import { TEXTOS_DEL_TABLERO as TEXTOS } from './textos';

interface Propiedades {
  /** Lo que la administración resuelve, en su orden: los repartidores y las lavanderías sin comisión. */
  seResuelve: readonly PropiedadesDeLaFila[];
  /** Lo que espera una decisión: la lavandería pendiente y el pedido rechazado. */
  esperan: readonly PropiedadesDeLaFila[];
}

export function ListaParaAtender({ seResuelve, esperan }: Propiedades) {
  return (
    <View style={estilos.seccion} testID="para-atender">
      <TituloDeSeccion>{TEXTOS.paraAtender}</TituloDeSeccion>
      <View style={estilos.lista}>
        {seResuelve.length === 0 ? (
          <View style={estilos.nada} testID="nada-que-atender">
            <Text style={[estilos.nadaTexto, letra('titulares', 'fuerte')]}>{TEXTOS.nadaQueAtender}</Text>
          </View>
        ) : (
          seResuelve.map((fila, indice) => (
            <ConSuLinea key={fila.testID} conLinea={indice > 0}>
              <FilaParaAtender {...fila} />
            </ConSuLinea>
          ))
        )}
        {esperan.length > 0 ? (
          <View testID="esperan-una-decision">
            <View style={[estilos.subencabezado, estilos.conLinea]}>
              <Text accessibilityRole="header" style={[estilos.subencabezadoTexto, letra('cuerpo', 'semifuerte')]}>
                {TEXTOS.esperanUnaDecision}
              </Text>
            </View>
            {esperan.map((fila) => (
              <ConSuLinea key={fila.testID} conLinea>
                <FilaParaAtender {...fila} />
              </ConSuLinea>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** El renglón, con la línea de borde arriba si no es el primero. */
function ConSuLinea({ conLinea, children }: { conLinea: boolean; children: ReactNode }) {
  return conLinea ? <View style={estilos.conLinea}>{children}</View> : <Fragment>{children}</Fragment>;
}

const estilos = StyleSheet.create({
  seccion: {
    gap: espaciado[3],
  },
  lista: {
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
    overflow: 'hidden',
  },
  conLinea: {
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  // La .fila-sola de P7-05: el texto solo, sin cuadro ni flecha, del alto de un renglón.
  nada: {
    minHeight: espaciado[8],
    justifyContent: 'center',
    paddingVertical: espaciado[4],
    paddingHorizontal: espaciado[4],
  },
  nadaTexto: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.apretado,
  },
  // La .subcab: el fondo de la pantalla, la letra menor en el tono suave.
  subencabezado: {
    paddingVertical: espaciado[2],
    paddingHorizontal: espaciado[4],
    backgroundColor: color.semantico.fondo,
  },
  subencabezadoTexto: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
