// El día y la hora en que estará lista la ropa (Orden de Cambio 3; pedidos-lavanderia-E24 y E26). Es la forma del selector
// de fecha y hora, componente 2 del design system: arriba, los días como botones; debajo, las horas en punto del día
// elegido, por parte del día. La elegida lleva el fondo de acción y la palomita, y se anuncia como elegida: el color no
// es la única señal (design system, reglas transversales).
import { StyleSheet, Text, View } from 'react-native';

import { fechaDelSelector } from '../agenda/textos';
import { letra } from '../tema/letra';
import { color, espaciado, tipografia } from '../tema/theme';
import { DiasDelSelector, HuecoDeHora, OpcionDeHora } from './SelectorDeFechaYHora';
import { TARJETA } from './tarjeta';

const HORAS_POR_FILA = 3;

interface Propiedades {
  /** Los días que se pueden elegir, AAAA-MM-DD. */
  dias: readonly string[];
  diaElegido: string;
  alElegirDia: (fecha: string) => void;
  /** Las horas en punto del día elegido, "17:00", por parte del día. */
  partes: readonly { parte: string; horas: readonly string[] }[];
  /** La hora elegida, si es de ese día. */
  horaElegida: string | null;
  alElegirHora: (hora: string) => void;
}

export function SelectorDeDiaYHora({ dias, diaElegido, alElegirDia, partes, horaElegida, alElegirHora }: Propiedades) {
  return (
    <View style={estilos.selector} testID="selector-de-dia-y-hora">
      <DiasDelSelector dias={dias} diaElegido={diaElegido} alElegirDia={alElegirDia} />
      <Text accessibilityLiveRegion="polite" style={[estilos.dia, letra('titulares', 'fuerte')]}>
        {fechaDelSelector(diaElegido, null)}
      </Text>
      {partes.map(({ parte, horas }) => (
        <View key={parte} accessibilityRole="radiogroup" accessibilityLabel={parte} style={estilos.parte}>
          <Text style={[estilos.nombre, letra('cuerpo', 'medio')]}>{parte}</Text>
          {enFilas(horas).map((fila) => (
            <View key={fila[0]} style={estilos.fila}>
              {fila.map((hora, columna) =>
                hora === null ? (
                  <HuecoDeHora key={columna} />
                ) : (
                  <OpcionDeHora
                    key={hora}
                    texto={hora}
                    elegida={hora === horaElegida}
                    alElegir={() => alElegirHora(hora)}
                  />
                ),
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

// Las horas de tres en tres; la última fila se completa con vacíos, para que todas midan lo mismo.
function enFilas(horas: readonly string[]): (string | null)[][] {
  const filas: (string | null)[][] = [];
  for (let indice = 0; indice < horas.length; indice += HORAS_POR_FILA) {
    filas.push(Array.from({ length: HORAS_POR_FILA }, (_, columna) => horas[indice + columna] ?? null));
  }
  return filas;
}

const estilos = StyleSheet.create({
  selector: {
    gap: espaciado[4],
    padding: espaciado[4],
    ...TARJETA,
  },
  dia: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    lineHeight: tipografia.escala.cuerpo_grande * tipografia.interlineado.apretado,
    textAlign: 'center',
  },
  parte: {
    gap: espaciado[2],
  },
  nombre: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  fila: {
    flexDirection: 'row',
    gap: espaciado[2],
  },
});
