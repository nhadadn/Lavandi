// El resumen por estado de una lista de la administración (design.md, sección 5, «Las piezas nuevas»; ADR-0022, adenda
// del 2026-11-26), con la forma de la Propuesta 07 (P7-06 y P7-08): en una tarjeta, el total en grande y lo que le sigue
// ("5 lavanderías", "en 2 plazas"), y una InsigniaDeEstado por estado con su cuenta ("Pendiente 1"). Lo usan Lavanderías
// (administracion-app-E75) y Repartidores (administracion-app-E78).
//
// - Recibe los estados con su nombre, su cuenta y su tono, ya contados por la pantalla con el campo `estado` de su ruta:
//   no sabe de lavanderías ni de repartidores, y no cuenta nada.
// - Un estado sin ninguno no lleva insignia (design.md, sección 5, «Lo que se decide aquí», punto 8).
// - La cuenta va escrita en la insignia, tras el nombre del estado, en su tono: la insignia es la de la app, que no
//   cambia. P7-06 y P7-08 ponen la cuenta en negritas y en el color del texto ("Pendiente <b>1</b>"), y eso esta pieza
//   no lo puede dar sin cambiar InsigniaDeEstado. El color nunca va solo: el nombre va escrito (design system, reglas
//   transversales).
// - La forma de las insignias la da la pantalla, la misma que la de sus filas, para que un estado no salga con dos
//   formas en la misma pantalla.
// - Lo que va dentro del resumen, como el alta en espera de Lavanderías (administracion-app-E17), llega como hijo y va
//   bajo una línea, debajo de las insignias: esta pieza no sabe de las DD.
// - El total se anuncia en un solo anuncio ("5 lavanderías en 2 plazas"), y las insignias juntas, con lo que cuentan y
//   la cuenta de cada estado: "Cuántas hay en cada estado. Pendiente: 1; Suspendida: 1; …".
// - Cada parte lleva delante el testID de la pieza ("resumen-por-estado-estado-pendiente"), para no chocar con las filas
//   de la lista.
//
// No es uno de los seis componentes del design system: se arma con InsigniaDeEstado y los tokens (ADR-0013).
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../tema/theme';
import { InsigniaDeEstado } from './InsigniaDeEstado';

/** Un estado del resumen: su código, su nombre, cuántos lo llevan y el tono de su insignia. */
export interface EstadoDelResumen {
  codigo: string;
  /** El nombre del estado, el de su insignia: "Pendiente", "Dada de baja". */
  nombre: string;
  cuenta: number;
  tono: string;
  /** La forma de la insignia; por omisión, la de InsigniaDeEstado. */
  forma?: 'pildora' | 'cuadrada';
}

interface Propiedades {
  /** El total, ya escrito: "5 lavanderías". */
  total: string;
  /** Lo que sigue al total, en el tono suave: "en 2 plazas". */
  detalle?: string;
  /** Lo que cuentan las insignias, que abre su anuncio: "Cuántas hay en cada estado". */
  queCuentan: string;
  /** En el orden en que van las insignias. */
  estados: readonly EstadoDelResumen[];
  /** Lo que va dentro del resumen, bajo una línea: el alta en espera de Lavanderías. */
  children?: ReactNode;
  testID?: string;
}

export function ResumenPorEstado({
  total,
  detalle,
  queCuentan,
  estados,
  children,
  testID = 'resumen-por-estado',
}: Propiedades) {
  const conCuenta = estados.filter(({ cuenta }) => cuenta > 0);
  const anuncio = `${queCuentan}. ${conCuenta.map(({ nombre, cuenta }) => `${nombre}: ${cuenta}`).join('; ')}`;

  return (
    <View style={estilos.resumen} testID={testID}>
      <View accessible accessibilityLabel={detalle ? `${total} ${detalle}` : total} style={estilos.cabeza}>
        <Text style={[estilos.total, letra('titulares', 'fuerte')]}>{total}</Text>
        {detalle ? <Text style={[estilos.detalle, letra('cuerpo', 'regular')]}>{detalle}</Text> : null}
      </View>
      {conCuenta.length > 0 ? (
        <View accessible accessibilityLabel={anuncio} style={estilos.insignias}>
          {conCuenta.map(({ codigo, nombre, cuenta, tono, forma }) => (
            <InsigniaDeEstado
              key={codigo}
              codigo={codigo}
              nombre={`${nombre} ${cuenta}`}
              tono={tono}
              forma={forma}
              testID={`${testID}-estado-${codigo}`}
            />
          ))}
        </View>
      ) : null}
      {children ? (
        <>
          <View style={estilos.linea} testID={`${testID}-linea`} />
          {children}
        </>
      ) : null}
    </View>
  );
}

// Las medidas de la .resumen de P7-06 y P7-08: doce entre partes y dieciséis a los lados. Arriba y abajo, la maqueta
// pone catorce, que tokens.json no tiene: van dieciséis, como en TarjetaDePendiente, que en P7-08 lleva el mismo
// relleno.
const estilos = StyleSheet.create({
  resumen: {
    gap: espaciado[3],
    padding: espaciado[4],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
  },
  cabeza: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: espaciado[2],
  },
  total: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.titulo,
    lineHeight: tipografia.escala.titulo * tipografia.interlineado.apretado,
    letterSpacing: tipografia.escala.titulo * tipografia.espaciado_letra.titular,
  },
  detalle: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  insignias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciado[2],
  },
  linea: {
    height: grosor.control,
    backgroundColor: color.semantico.borde,
  },
});
