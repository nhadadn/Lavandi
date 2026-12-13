// La tarjeta de algo que espera a la administración en una lista (design.md, sección 5, «Las piezas nuevas»; ADR-0022,
// adenda del 2026-11-26), con la forma de la Propuesta 07 (.pendiente de P7-08): el borde de atención a la izquierda,
// su nombre, su insignia con un detalle al lado ("Sin plaza") y un botón secundario ("Revisar y dar de alta"). La usan
// los repartidores por dar de alta (administracion-app-E78): el botón abre su ficha, donde se elige la plaza
// (administracion-app-E20); la tarjeta no da de alta.
//
// - El botón es el secundario de la app (Boton), con el área táctil mínima: 44 pt o más.
// - El botón se anuncia con su texto, como en P7-08 ("Revisar y dar de alta"). Si la pantalla quiere que el lector de
//   pantalla diga otra cosa, se lo da en `accionParaLeer`; ese anuncio es un texto nuevo, y antes de usarlo se escribe
//   en design.md, sección 5, «Los textos nuevos».
// - La forma de la insignia la da la pantalla, la misma que la de sus filas y su resumen, para que un estado no salga
//   con dos formas en la misma pantalla.
// - El color nunca va solo: la insignia lleva el nombre del estado escrito (design system, reglas transversales).
//
// No sabe de repartidores: el nombre, el estado, el detalle y el botón llegan por propiedades. No es uno de los seis
// componentes del design system: se arma con InsigniaDeEstado, Boton y los tokens (ADR-0013).
import { StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../tema/theme';
import { Boton } from './Boton';
import { InsigniaDeEstado } from './InsigniaDeEstado';

/** El estado de la insignia: su código, su nombre escrito y su tono. */
export interface EstadoDelPendiente {
  codigo: string;
  nombre: string;
  tono: string;
  /** La forma de la insignia; por omisión, la de InsigniaDeEstado. */
  forma?: 'pildora' | 'cuadrada';
}

interface Propiedades {
  nombre: string;
  estado: EstadoDelPendiente;
  /** Lo que va junto a la insignia, en el tono suave: "Sin plaza". */
  detalle: string;
  /** El texto del botón: "Revisar y dar de alta". */
  accion: string;
  alTocar: () => void;
  /** Lo que lee el lector de pantalla en el botón, si no es su texto: un texto nuevo de design.md, sección 5. */
  accionParaLeer?: string;
  testID?: string;
}

export function TarjetaDePendiente({
  nombre,
  estado,
  detalle,
  accion,
  alTocar,
  accionParaLeer,
  testID = 'tarjeta-de-pendiente',
}: Propiedades) {
  return (
    <View style={estilos.tarjeta} testID={testID}>
      <View style={estilos.datos}>
        <Text style={[estilos.nombre, letra('titulares', 'fuerte')]}>{nombre}</Text>
        <View style={estilos.renglon}>
          <InsigniaDeEstado codigo={estado.codigo} nombre={estado.nombre} tono={estado.tono} forma={estado.forma} />
          <Text style={[estilos.detalle, letra('cuerpo', 'regular')]}>{detalle}</Text>
        </View>
      </View>
      <Boton variante="secundario" onPress={alTocar} paraLeer={accionParaLeer}>
        {accion}
      </Boton>
    </View>
  );
}

// Las medidas de la .pendiente de P7-08: el borde de la izquierda de 4, el radio grande y doce entre sus partes. El
// relleno va de 16, como el de las filas de la lista (FilaDeLavanderia) y el de ResumenPorEstado, donde la maqueta pone
// 14, que tokens.json no tiene.
const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderLeftWidth: espaciado[1],
    borderLeftColor: color.estado.atencion,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
  },
  datos: {
    gap: espaciado[1],
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.apretado,
  },
  renglon: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: espaciado[2],
  },
  detalle: {
    flexShrink: 1,
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
});
