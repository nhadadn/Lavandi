// El pedido que la lavandería rechazó con su motivo, en el detalle del pedido, debajo del seguimiento (estados-E19;
// NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2). Es la lectura provisional de DD-103: el pedido termina y se
// le devuelve a su dueño todo lo que pagó (pago-E25). Lo que se ve lo decide el servidor en el pedido que da.
//
// - "La lavandería no pudo tomar tu pedido", con lo que escribió la lavandería.
// - Cómo va la devolución de su pago, como en el pedido cancelado (src/estados/textos.ts, comoVaLaDevolucion()). Si la
//   devolución no es automática (efectivo) o falló, lleva a Ayuda, con el pedido.
// - Que puede pedir con otra lavandería.
//
// En cualquier otro estado, nada. Colores y medidas de theme.ts (ADR-0013).
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { rutaDeAyuda } from '../perfil-usuario/rutas';
import { Enlace } from '../piezas/Enlace';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import { RECHAZADO, type PedidoEnSeguimiento } from './api';
import {
  comoVaLaDevolucion,
  laDevolucionPideAyuda,
  motivoDelRechazo,
  TEXTOS_DE_LA_CANCELACION,
  TEXTOS_DEL_RECHAZO as TEXTOS,
} from './textos';

export function PedidoRechazado({ pedido }: { pedido: PedidoEnSeguimiento }) {
  const router = useRouter();

  if (pedido.estado.codigo !== RECHAZADO) {
    return null;
  }

  const { rechazo, reembolso } = pedido;
  const conAyuda = reembolso !== null && laDevolucionPideAyuda(reembolso);
  const abrirAyuda = () =>
    router.push(
      rutaDeAyuda({
        id_publico: pedido.id_publico,
        folio: pedido.folio ?? undefined,
      }),
    );

  return (
    <View style={estilos.tarjeta} testID="pedido-rechazado">
      <Text accessibilityRole="header" style={[estilos.titulo, letra('titulares', 'fuerte')]}>
        {TEXTOS.pedidoRechazado}
      </Text>
      {rechazo?.motivo ? (
        <Text style={[estilos.texto, letra('cuerpo', 'regular')]} testID="motivo-del-rechazo">
          {motivoDelRechazo(rechazo.motivo)}
        </Text>
      ) : null}
      {reembolso ? (
        <Text style={[estilos.texto, letra('cuerpo', 'regular')]} testID="devolucion">
          {comoVaLaDevolucion(reembolso.estado, reembolso.monto, reembolso.metodo)}
        </Text>
      ) : null}
      <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{TEXTOS.otroPedido}</Text>
      {conAyuda ? <Enlace texto={TEXTOS_DE_LA_CANCELACION.irAAyuda} alTocar={abrirAyuda} alinear="inicio" /> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  titulo: {
    color: color.estado.error,
    fontSize: tipografia.escala.cuerpo_grande,
  },
  texto: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.normal,
  },
});
