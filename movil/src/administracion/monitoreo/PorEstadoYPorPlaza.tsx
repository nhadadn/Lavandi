// Los pedidos activos por estado y por plaza, contados de la respuesta de GET monitoreo (contarLosPedidosActivos(),
// conteos.ts): el bloque del resumen del monitoreo, en P7-10 de la Propuesta 7 (administracion-app-E80), con la regla de
// "Ahora" del tablero, en P7-01 (administracion-app-E68). Es el mismo bloque en las dos: solo cambia lo que dice arriba
// de las barras ("Por estado" en el monitoreo; "Pedidos activos por estado" en el tablero), así que lo recibe.
//
// - "Por estado": BarrasHorizontales, un renglón por estado de "estados", en su orden, con su nombre y su cuenta; un
//   estado sin pedidos, con su raya y su 0; y el rechazado aparte, bajo una línea, en neutro (administracion-app-E68).
//   Se anuncia con cada cifra: "Pedidos activos por estado. Confirmado: 2; …".
// - "Por plaza": un renglón por plaza, en el orden en que aparece cada una en la lista, con su cuenta a la derecha y una
//   línea entre plazas, como la .tabla de P7-10. Divide la lista; no es un filtro ni un indicador. Cada renglón se lee
//   en un solo anuncio: "Plaza de prueba Durango: 5".
// - No cuenta nada: los conteos llegan hechos. Sin pedidos, quien lo usa no lo pone (P7-10 y design.md, sección 5,
//   «Lo que se decide aquí», punto 7).
//
// Las medidas de la maqueta que tokens.json no tiene se arman con los tokens de espaciado, la más cercana y, en un
// empate, la mayor (design.md, sección 5, «Lo que se decide aquí», punto 14), y dan lo mismo que P7-01: de "Por estado"
// a sus barras, 8; de las barras a "Por plaza", 16; de "Por plaza" a sus renglones, 4; y cada renglón de plaza, de al
// menos 40, con 8 arriba y abajo donde P7-10 pone 6. Colores y medidas de theme.ts (ADR-0013); sin librería ni íconos
// (ADR-0022, alternativa 5).
import { StyleSheet, Text, View } from 'react-native';

import { BarrasHorizontales } from '../../piezas/BarrasHorizontales';
import { letra } from '../../tema/letra';
import { color, espaciado, grosor, tipografia } from '../../tema/theme';
import type { PedidosActivosContados, PedidosDeUnEstado } from './conteos';
import { TEXTOS_DEL_MONITOREO as TEXTOS } from './textos';

interface Propiedades {
  contados: PedidosActivosContados;
  /**
   * Lo que dice arriba de las barras: "Por estado" en el monitoreo (TEXTOS_DEL_MONITOREO.porEstado). Para "Ahora" del
   * tablero (P7-01), "Pedidos activos por estado" (TEXTOS_DEL_MONITOREO.pedidosActivosPorEstado), con este mismo bloque.
   */
  etiquetaDeLosEstados: string;
}

/** Un estado contado como renglón de las barras: su código, su nombre y su cuenta. */
function renglonDe({ codigo, nombre, pedidos }: PedidosDeUnEstado) {
  return { clave: codigo, etiqueta: nombre, valor: pedidos };
}

export function PorEstadoYPorPlaza({ contados, etiquetaDeLosEstados }: Propiedades) {
  const { porEstado, rechazado, porPlaza } = contados;
  return (
    <View style={estilos.bloque}>
      <View style={estilos.conSusBarras}>
        <Text style={[estilos.etiqueta, letra('cuerpo', 'semifuerte')]}>{etiquetaDeLosEstados}</Text>
        <BarrasHorizontales
          titulo={TEXTOS.pedidosActivosPorEstado}
          renglones={porEstado.map(renglonDe)}
          aparte={rechazado ? [renglonDe(rechazado)] : []}
          testID="por-estado"
        />
      </View>
      <View style={estilos.conSusRenglones} testID="por-plaza">
        <Text style={[estilos.etiqueta, letra('cuerpo', 'semifuerte')]}>{TEXTOS.porPlaza}</Text>
        <View>
          {porPlaza.map(({ plaza, pedidos }, indice) => (
            <View
              key={plaza}
              accessible
              accessibilityLabel={`${plaza}: ${pedidos}`}
              style={[estilos.plaza, indice > 0 && estilos.conLinea]}
            >
              <Text style={[estilos.nombre, letra('cuerpo', 'regular')]}>{plaza}</Text>
              <Text style={[estilos.cuenta, letra('cuerpo', 'semifuerte')]}>{String(pedidos)}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: {
    gap: espaciado[4],
  },
  conSusBarras: {
    gap: espaciado[2],
  },
  conSusRenglones: {
    gap: espaciado[1],
  },
  // La .dato-et de P7-01 y P7-10.
  etiqueta: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  plaza: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
    minHeight: espaciado[6] + espaciado[2],
    paddingVertical: espaciado[2],
  },
  conLinea: {
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  nombre: {
    flex: 1,
    minWidth: 0,
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  // La cuenta en números tabulares, para que no baile entre renglones (design system, reglas transversales).
  cuenta: {
    flexShrink: 0,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
});
