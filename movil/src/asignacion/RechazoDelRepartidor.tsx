// El pedido que su repartidor rechazó, en la tarjeta de la lavandería (repartidor-E54; C-327): "Falta repartidor", quién
// lo rechazó y por qué, y el botón "Asignar a otro". El rechazo quiere decir que él no puede llevarlo: el pedido sigue
// aceptado y espera a otro (repartidor-E18). Va en el color de atención, con su ícono y con palabras.
import { StyleSheet, Text, View } from 'react-native';

import { Boton } from '../piezas/Boton';
import { Icono } from '../piezas/Icono';
import { fondoDe } from '../piezas/InsigniaDeEstado';
import { letra } from '../tema/letra';
import { color, espaciado, radio, tipografia } from '../tema/theme';
import type { PedidoQueSeAsigna, RepartidorDelPedido } from './api';
import { quienLoRechazo, TEXTOS_DE_LA_ASIGNACION as TEXTOS } from './textos';

interface Propiedades {
  pedido: Pick<PedidoQueSeAsigna, 'id_publico' | 'folio'> & { repartidor: RepartidorDelPedido };
  alAsignar: () => void;
}

export function RechazoDelRepartidor({ pedido, alAsignar }: Propiedades) {
  return (
    <View style={estilos.aviso} testID={`asignacion-${pedido.id_publico}`}>
      <View style={estilos.titulo}>
        <Icono nombre="alerta" tono={color.estado.atencion} />
        <Text style={[estilos.falta, letra('cuerpo', 'fuerte')]}>{TEXTOS.faltaRepartidor}</Text>
      </View>
      <Text style={[estilos.motivo, letra('cuerpo', 'regular')]}>{quienLoRechazo(pedido.repartidor)}</Text>
      <Boton icono="agregarPersona" paraLeer={`${TEXTOS.asignarAOtro} el pedido ${pedido.folio}`} onPress={alAsignar}>
        {TEXTOS.asignarAOtro}
      </Boton>
    </View>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    gap: espaciado[2],
    padding: espaciado[3],
    borderRadius: radio.mayor,
    backgroundColor: fondoDe(color.estado.atencion),
  },
  titulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  falta: {
    color: color.estado.atencion,
    fontSize: tipografia.escala.cuerpo,
  },
  motivo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
