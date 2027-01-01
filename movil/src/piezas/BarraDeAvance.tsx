// La barra de avance del pedido, del seguimiento (estados-E33), de la lista "Mis pedidos" (historial-E24) y de la
// pantalla principal (cercanas-E28): un tramo por estado, con el color de acción si está cumplido, con el del estado si es
// el actual y gris si está pendiente (estados-E33). En "Mis pedidos" lleva debajo su nombre y la palomita en los cumplidos;
// donde el estado ya va escrito en grande, solo los tramos (cercanas-E30 y estados-E36; C-362). Repite la lista o el estado,
// así que el lector de pantalla no la lee.
import { StyleSheet, Text, View } from 'react-native';

import type { PasoALaVista, Situacion } from '../estados/seguimiento';
import { letra } from '../tema/letra';
import { color, espaciado, radio, tipografia } from '../tema/theme';
import { colorDelEstado } from './InsigniaDeEstado';

export function BarraDeAvance({
  pasos,
  conNombres = true,
}: {
  pasos: readonly PasoALaVista[];
  conNombres?: boolean;
}) {
  return (
    <View
      testID="barra"
      style={estilos.barra}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {pasos.map(({ codigo, nombre, situacion }) => (
        <View key={codigo} style={estilos.columnaDeLaBarra}>
          <View
            testID={`tramo-${codigo}`}
            style={[
              estilos.tramo,
              conNombres ? null : estilos.tramoSolo,
              { backgroundColor: colorDelTramo(codigo, situacion) },
            ]}
          />
          {conNombres ? (
            <>
              <Text style={[estilos.palomitaDeLaBarra, letra('cuerpo', 'fuerte')]}>
                {situacion === 'cumplido' ? '✓' : ' '}
              </Text>
              <Text
                // En una línea: si no cabe, la letra se ajusta; "Recolectado" en negritas se partía a media palabra.
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[
                  estilos.nombreDelTramo,
                  situacion === 'actual' ? letra('cuerpo', 'fuerte') : letra('cuerpo', 'regular'),
                ]}
              >
                {nombre}
              </Text>
            </>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function colorDelTramo(codigo: string, situacion: Situacion): string {
  switch (situacion) {
    case 'cumplido':
      return color.semantico.accion;
    case 'actual':
      return colorDelEstado(codigo);
    case 'pendiente':
      return color.semantico.borde;
  }
}

const estilos = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    gap: espaciado[1],
  },
  columnaDeLaBarra: {
    flex: 1,
    alignItems: 'center',
  },
  tramo: {
    alignSelf: 'stretch',
    height: espaciado[1],
    borderRadius: radio.pildora,
  },
  // Sin nombres debajo, el tramo lleva más cuerpo.
  tramoSolo: {
    height: espaciado[2],
  },
  palomitaDeLaBarra: {
    color: color.semantico.accion,
    fontSize: tipografia.escala.micro,
    lineHeight: tipografia.escala.micro * tipografia.interlineado.apretado,
    marginTop: espaciado[1],
  },
  nombreDelTramo: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.micro,
    lineHeight: tipografia.escala.micro * tipografia.interlineado.apretado,
    textAlign: 'center',
  },
});
