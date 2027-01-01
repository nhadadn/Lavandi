// El seguimiento de un pedido en la app del usuario (openspec/changes/estados-del-pedido, estados-E02 y E24;
// NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #12). Se abre con el id_publico del pedido y pide el pedido al
// servidor con la sesión. Lo muestra con el componente 3 del design system: el folio, la lavandería y los cinco estados
// del contrato, el actual con su nombre escrito, los anteriores cumplidos y los siguientes pendientes, y la hora en que
// el pedido llegó a cada estado cumplido y al actual, en la hora de la plaza (estados-E24). Con el pedido que todavía
// espera su pago, ningún estado es el actual.
//
// La composición es la de la muestra que aprobó Arthur (estados-E36; C-362): el encabezado "Tu pedido" con "Regresar", el
// estado en grande con la luz de fondo de su color, el detalle en un panel y la barra inferior, donde Pedidos abre "Mis
// pedidos". Antes, la de la imagen a12-seguimiento de la Propuesta 04. Sin mapa (ADR-0009). Si el pedido no llega (sin conexión, o 404 porque
// no es de la cuenta, estados-E10): los mensajes generales de la app, con "Intentar de nuevo", que lo consulta en ese
// momento (base-E13).
//
// Desde que la lavandería lo acepta y hasta que llega a Listo, dice también cuándo prometió tener lista la ropa
// (estados-E37; Orden de Cambio 3).
//
// Debajo del seguimiento, el lugar que el mock A12 reservaba para "Cancelar pedido", con la regla de C-259 y C-289
// (src/estados/CancelacionDelPedido.tsx): el botón con su confirmación si el servidor dice que se puede, por qué ya no
// si pasó la hora, o el pedido cancelado con su devolución (estados-E20, E31 y E32). Si la lavandería lo rechazó, su
// motivo y su devolución (src/estados/PedidoRechazado.tsx; estados-E19, pago-E25).
//
// Un pedido que espera su pago lleva, debajo del seguimiento, su precio estimado y "Pagar", que abre la pantalla de pago
// del pedido (pago-E31; src/pago/PorPagarDelPedido.tsx): así se vuelve a pagar después de cerrar el checkout o la app.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { mensajeDeLaFalla } from '../../../src/cercanas/textos';
import { pasosALaVista } from '../../../src/estados/seguimiento';
import { TEXTOS_DEL_SEGUIMIENTO } from '../../../src/estados/textos';
import { CancelacionDelPedido } from '../../../src/estados/CancelacionDelPedido';
import { PedidoRechazado } from '../../../src/estados/PedidoRechazado';
import { useSeguimiento } from '../../../src/estados/useSeguimiento';
import { useRegresar } from '../../../src/navegacion/regresar';
import { PorPagarDelPedido } from '../../../src/pago/PorPagarDelPedido';
import { rutaDelPago } from '../../../src/pedido/rutas';
import { Ambiente } from '../../../src/piezas/Ambiente';
import { BarraInferior } from '../../../src/piezas/BarraInferior';
import { FallaConReintento } from '../../../src/piezas/FallaConReintento';
import { colorDelEstado } from '../../../src/piezas/InsigniaDeEstado';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { SeguimientoDelPedido } from '../../../src/piezas/SeguimientoDelPedido';
import { letra } from '../../../src/tema/letra';
import { color, espaciado, tipografia } from '../../../src/tema/theme';

export default function Seguimiento() {
  const router = useRouter();
  const regresar = useRegresar('/inicio');
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pedido, falla, actualizadoEn, ponerAlDia, consultarDeNuevo } = useSeguimiento(id);

  // La luz toma el color del estado que se nombra; sin él, la de la marca.
  const actual = pedido ? pasosALaVista(pedido).find(({ situacion }) => situacion === 'actual') : undefined;

  return (
    <Pantalla
      desplazable
      fondo={<Ambiente tono={actual ? colorDelEstado(actual.codigo) : undefined} />}
      encabezado={{ titulo: TEXTOS_DEL_SEGUIMIENTO.encabezado, alRegresar: regresar }}
      barra={<BarraInferior actual="pedidos" enSuPantalla={false} />}
    >
      {pedido === null && falla === null ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS_DEL_SEGUIMIENTO.cargando}</Text>
        </View>
      ) : null}
      {pedido ? (
        <View style={estilos.detalle}>
          <SeguimientoDelPedido
            folio={pedido.folio}
            lavanderia={pedido.lavanderia.nombre}
            pasos={pasosALaVista(pedido)}
            estaraLista={pedido.estara_lista}
            actualizadoEn={actualizadoEn}
          />
          <PedidoRechazado pedido={pedido} />
          {pedido.por_pagar ? (
            <PorPagarDelPedido pago={pedido.por_pagar} alPagar={() => router.push(rutaDelPago(pedido.id_publico))} />
          ) : null}
          <CancelacionDelPedido pedido={pedido} alCancelar={ponerAlDia} alNoPoder={consultarDeNuevo} />
        </View>
      ) : null}
      {falla ? <FallaConReintento texto={mensajeDeLaFalla(falla)} alReintentar={consultarDeNuevo} /> : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  detalle: {
    gap: espaciado[5],
  },
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
});
