// Un pedido que el repartidor ya no lleva sin haberlo entregado (repartidor-E57): lo rechazó él, con el motivo que
// escribió, o lo canceló su dueño. Sin direcciones ni datos del cliente, que el servidor ya no le manda (repartidor-E56),
// y sin botones. Colores y medidas de theme.ts (ADR-0013).
import { StyleSheet, Text, View } from 'react-native';

import { pedidoConFolio } from '../estados/textos';
import type { PedidoCerradoDelRepartidor } from '../repartidor/api';
import { recoleccionEnTexto, TEXTOS_DEL_REPARTIDOR as TEXTOS } from '../repartidor/textos';
import { letra } from '../tema/letra';
import { color, espaciado, tipografia } from '../tema/theme';
import { TARJETA } from './tarjeta';
import { DatoConIcono } from './DatoConIcono';
import { InsigniaDeEstado } from './InsigniaDeEstado';

export function TarjetaDePedidoCerrado({ pedido }: { pedido: PedidoCerradoDelRepartidor }) {
  return (
    <View style={estilos.tarjeta} testID={`pedido-${pedido.id_publico}`}>
      <View style={estilos.cabecera}>
        <Text style={[estilos.folio, letra('titulares', 'fuerte')]}>{pedidoConFolio(pedido.folio)}</Text>
        <InsigniaDeEstado
          codigo={pedido.situacion}
          nombre={TEXTOS.situaciones[pedido.situacion]}
          forma="cuadrada"
          tono={color.estado.error}
          testID="estado-del-pedido"
        />
      </View>
      <DatoConIcono icono="reloj" texto={recoleccionEnTexto(pedido.ventana)} />
      <DatoConIcono icono="lavanderia" texto={pedido.lavanderia.nombre} />
      {pedido.motivo ? <Text style={[estilos.motivo, letra('cuerpo', 'regular')]}>{`Tu motivo: ${pedido.motivo}`}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  cabecera: {
    alignItems: 'flex-start',
    gap: espaciado[2],
  },
  folio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
  },
  motivo: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
