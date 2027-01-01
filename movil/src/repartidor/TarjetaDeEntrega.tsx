// Una entrega en el historial del repartidor (repartidor-E25): su folio y, debajo, la fecha en que la entregó, el monto
// de la entrega (repartidor-E26) y la calificación que recibió él, con el comentario si lo dejó (repartidor-E27; C-200;
// M12 de la auditoría del 2026-12-07). Sin monto, la plaza no tenía tarifa cuando aceptó el pedido y no se muestra
// ninguna cifra (repartidor-E46). El lector de pantalla la lee completa, en un solo anuncio.
//
// Es la tarjeta del historial de la lavandería (src/historial-lavanderia/TarjetaDePedidoEntregado.tsx), con el monto de
// la entrega en lugar de lo cobrado y la comisión, que no son suyos. Se arma con los tokens (ADR-0013), como aquella. El
// monto es la implementación provisional de C-318 (decisión 5 del acta del 2026-12-19); DD-019 sigue abierta.
import { StyleSheet, Text, View } from 'react-native';

import { pedidoConFolio } from '../estados/textos';
import { calificacionRecibidaEnTexto, entregadoEl } from '../historial-lavanderia/textos';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import type { EntregaDelRepartidor } from './api';
import { entregaParaLeer, montoDeLaEntrega } from './textos';

export function TarjetaDeEntrega({ entrega }: { entrega: EntregaDelRepartidor }) {
  return (
    <View
      accessible
      accessibilityLabel={entregaParaLeer(entrega)}
      testID={`entregado-${entrega.id_publico}`}
      style={estilos.tarjeta}
    >
      <Text style={[estilos.folio, letra('titulares', 'fuerte')]}>{pedidoConFolio(entrega.folio)}</Text>
      <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{entregadoEl(entrega.fecha)}</Text>
      {entrega.monto_de_la_entrega === null ? null : (
        <Text style={[estilos.monto, letra('cuerpo', 'semifuerte')]} testID="monto-de-la-entrega">
          {montoDeLaEntrega(entrega.monto_de_la_entrega)}
        </Text>
      )}
      <Text style={[estilos.suave, letra('cuerpo', 'regular')]} testID="calificacion-recibida">
        {calificacionRecibidaEnTexto(entrega.calificacion)}
      </Text>
      {entrega.calificacion?.comentario ? (
        <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{entrega.calificacion.comentario}</Text>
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
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  // El monto, en números tabulares para que no bailen entre tarjetas (design system, reglas transversales).
  monto: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    fontVariant: ['tabular-nums'],
  },
});
