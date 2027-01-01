// En qué va un pedido en curso, fuera de su seguimiento: la misma barra de los cinco estados y, en la lista "Mis pedidos",
// la frase del actual (historial-E24). También va en la pantalla principal (cercanas-E28), para que la persona lo vea sin
// abrirlo (C-329). La barra no la lee el lector de pantalla: la tarjeta ya dice el estado y su frase.
import { StyleSheet, Text, View } from 'react-native';

import { pasosALaVista } from '../estados/seguimiento';
import { fraseDelEstado } from '../estados/textos';
import { BarraDeAvance } from '../piezas/BarraDeAvance';
import { letra } from '../tema/letra';
import { color, espaciado, tipografia } from '../tema/theme';
import { estaEnCurso, type PedidoDelHistorial } from './api';

interface Propiedades {
  pedido: Pick<PedidoDelHistorial, 'estado' | 'seguimiento'>;
  /** Sin la frase, donde falta lugar: la pantalla principal. */
  conFrase?: boolean;
  /** Sin los nombres de los cinco debajo de la barra, donde el estado ya está escrito en grande. */
  conNombres?: boolean;
}

/** Si el pedido lleva su avance: solo el que está en curso y del que llegaron los cinco estados. */
function llevaAvance(pedido: Propiedades['pedido']): boolean {
  return estaEnCurso(pedido) && pedido.seguimiento.length > 0;
}

/** La frase del estado actual, para el nombre accesible de la tarjeta que lleva el avance. */
export function fraseDelAvance(pedido: Propiedades['pedido']): string | null {
  return llevaAvance(pedido) ? fraseDelEstado(pedido.estado.codigo) : null;
}

export function AvanceDelPedido({ pedido, conFrase = true, conNombres = true }: Propiedades) {
  if (!llevaAvance(pedido)) {
    return null;
  }
  const frase = conFrase ? fraseDelAvance(pedido) : null;
  return (
    <View style={estilos.avance} testID="avance-del-pedido">
      <BarraDeAvance pasos={pasosALaVista(pedido)} conNombres={conNombres} />
      {frase ? <Text style={[estilos.frase, letra('cuerpo', 'regular')]}>{frase}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  avance: {
    gap: espaciado[2],
    paddingTop: espaciado[2],
  },
  frase: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
});
