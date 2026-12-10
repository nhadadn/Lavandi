// Los siete días de la semana dibujados (design.md, sección 5, «Las piezas nuevas»; ADR-0022, adenda del 2026-11-26),
// con la forma de la Propuesta 07 (.dias de P7-07): de Lu a Do, los que van llenos en el color de acción, y los demás en
// la superficie, con borde. La usa la ficha de la lavandería, con los días que tienen ventanas de disponibilidad
// (`ventanas[].dia_semana` de GET lavanderias/{id}; administracion-app-E77).
//
// - Los días son los de la API, del 1, el lunes, al 7, el domingo (src/alta-lavanderias/formulario.ts), con las dos
//   primeras letras de su nombre ("Lu", "Sá").
// - El color nunca va solo: cada día se anuncia con su nombre, y el que no va lleno con lo que la pantalla le da
//   ("domingo: sin ventanas"), como la maqueta.
// - El texto que dice lo mismo en palabras ("Lunes a sábado, de 09:00 a 18:00") va debajo de los días, si la pantalla lo
//   da.
// - Cada día lleva delante el testID de la pieza ("dias-de-la-semana-dia-7").
//
// No sabe de ventanas: los días llenos llegan por propiedades. No es uno de los seis componentes del design system: se
// arma con las vistas de React Native y los tokens (ADR-0013).
import { StyleSheet, Text, View } from 'react-native';

import { DIAS_DE_LA_SEMANA } from '../alta-lavanderias/formulario';
import { letra } from '../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../tema/theme';

interface Propiedades {
  /** Los días que van llenos, como los cuenta la API: del 1, el lunes, al 7, el domingo. */
  llenos: readonly number[];
  /** Lo que dice el lector de pantalla tras el nombre de un día que no va lleno: "sin ventanas". */
  sinNada: string;
  /** Lo que dicen los días en palabras, debajo de ellos. */
  texto?: string;
  testID?: string;
}

// El alto de cada día, el de P7-07: 40.
const ALTO_DEL_DIA = espaciado[6] + espaciado[2];

export function DiasDeLaSemana({ llenos, sinNada, texto, testID = 'dias-de-la-semana' }: Propiedades) {
  return (
    <View style={estilos.bloque} testID={testID}>
      <View style={estilos.dias}>
        {DIAS_DE_LA_SEMANA.map(({ dia, nombre }) => {
          const lleno = llenos.includes(dia);
          const paraLeer = nombre.toLowerCase();
          return (
            <View
              key={dia}
              accessible
              accessibilityLabel={lleno ? paraLeer : `${paraLeer}: ${sinNada}`}
              style={[estilos.dia, lleno ? estilos.lleno : estilos.vacio]}
              testID={`${testID}-dia-${dia}`}
            >
              <Text
                style={[
                  estilos.abreviatura,
                  lleno ? estilos.letraLlena : estilos.letraVacia,
                  letra('cuerpo', lleno ? 'fuerte' : 'semifuerte'),
                ]}
              >
                {nombre.slice(0, 2)}
              </Text>
            </View>
          );
        })}
      </View>
      {texto ? <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{texto}</Text> : null}
    </View>
  );
}

// Las medidas de la .dias de P7-07: siete del mismo ancho, ocho entre ellos (seis en la maqueta, que tokens.json no
// tiene), con el radio medio.
const estilos = StyleSheet.create({
  bloque: {
    gap: espaciado[3],
  },
  dias: {
    flexDirection: 'row',
    gap: espaciado[2],
  },
  dia: {
    flex: 1,
    height: ALTO_DEL_DIA,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radio.medio,
  },
  lleno: {
    backgroundColor: color.semantico.accion,
  },
  vacio: {
    borderWidth: grosor.control,
    borderColor: color.semantico.borde_fuerte,
    backgroundColor: color.semantico.superficie,
  },
  abreviatura: {
    fontSize: tipografia.escala.menor,
  },
  letraLlena: {
    color: color.semantico.accion_texto,
  },
  letraVacia: {
    color: color.semantico.texto_suave,
  },
  texto: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
});
