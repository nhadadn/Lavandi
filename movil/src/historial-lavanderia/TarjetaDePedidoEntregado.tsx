// Un pedido en el historial de la lavandería (historial-lavanderia-E01): su folio y, debajo, la fecha en que se entregó y
// la calificación que recibió, con el comentario si lo dejó (historial-lavanderia-E04; repartidor-E27; C-200; M12 de la
// auditoría del 2026-12-07). El lector de pantalla la lee completa, en un solo anuncio. No se toca: ningún escenario abre
// el detalle desde el historial. No es uno de los seis componentes del design system: el historial no tiene componente
// propio (design.md de historial-de-la-lavanderia, Open Questions) y se arma con los tokens (ADR-0013), como la tarjeta
// de "Mis pedidos".
//
// En el historial de la lavandería lleva además el monto (historial-lavanderia-E03): lo cobrado y, debajo, la comisión
// con su porcentaje y lo que le queda; el repartidor ve el suyo en src/repartidor/TarjetaDeEntrega.tsx (C-318). De la
// imagen b04-historial de la Propuesta 04 no entra el selector de periodo (proposal.md del cambio, "Fuera del
// contrato").
import { StyleSheet, Text, View } from 'react-native';

import { pedidoConFolio } from '../estados/textos';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import type { PedidoEntregado } from './api';
import {
  calificacionRecibidaEnTexto,
  cobradoEnTexto,
  comisionEnTexto,
  entregadoEl,
  pedidoEntregadoParaLeer,
} from './textos';

export function TarjetaDePedidoEntregado({ pedido }: { pedido: PedidoEntregado }) {
  return (
    <View
      accessible
      accessibilityLabel={pedidoEntregadoParaLeer(pedido)}
      testID={`entregado-${pedido.id_publico}`}
      style={estilos.tarjeta}
    >
      <Text style={[estilos.folio, letra('titulares', 'fuerte')]}>{pedidoConFolio(pedido.folio)}</Text>
      <Text style={[estilos.fecha, letra('cuerpo', 'regular')]}>{entregadoEl(pedido.fecha)}</Text>
      {pedido.monto ? (
        <>
          <Text style={[estilos.monto, letra('cuerpo', 'semifuerte')]} testID="monto-cobrado">
            {cobradoEnTexto(pedido.monto)}
          </Text>
          <Text style={[estilos.fecha, letra('cuerpo', 'regular')]} testID="monto-comision">
            {comisionEnTexto(pedido.monto)}
          </Text>
        </>
      ) : null}
      <Text style={[estilos.fecha, letra('cuerpo', 'regular')]} testID="calificacion-recibida">
        {calificacionRecibidaEnTexto(pedido.calificacion)}
      </Text>
      {pedido.calificacion?.comentario ? (
        <Text style={[estilos.fecha, letra('cuerpo', 'regular')]}>{pedido.calificacion.comentario}</Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciado[1],
    padding: espaciado[4],
    ...TARJETA,
  },
  folio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  fecha: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  // Lo cobrado, en números tabulares para que no bailen entre tarjetas (design system, reglas transversales).
  monto: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    fontVariant: ['tabular-nums'],
  },
});
