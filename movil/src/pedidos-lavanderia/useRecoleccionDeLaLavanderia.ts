// La recolección de un pedido de la lavandería con las fotos de lo que recolecta (C-263; estados-E25), con la
// recolección de toda la app (src/estados/useRecoleccionConFotos.ts), la misma del repartidor: si el servidor lo marca,
// pone en la lista compartida el pedido como quedó, en Recolectado. El 409 y sin conexión dicen el mensaje de las
// acciones de la lavandería.
import { MENSAJES } from '../acceso/mensajes';
import { useRecoleccionConFotos } from '../estados/useRecoleccionConFotos';
import { useSesion } from '../sesion/ProveedorDeSesion';
import { recolectarPedido, type FallaDeLaAccion } from './api';
import { usePedidosCompartidos } from './ProveedorDePedidos';
import { mensajeDeLaAccion } from './useAccionesDeLaLavanderia';

export function useRecoleccionDeLaLavanderia(idPublico: string | undefined) {
  const { token } = useSesion();
  const { pedidos, reemplazar } = usePedidosCompartidos();
  const pedido = pedidos?.find((uno) => uno.id_publico === idPublico) ?? null;

  const recoleccion = useRecoleccionConFotos({
    pedido,
    mandar: token && idPublico ? (fotos) => recolectarPedido(token, idPublico, fotos) : null,
    alRecolectar: reemplazar,
    mensajeDe: mensajeGeneral,
  });

  return {
    /** El pedido que se recolecta, como está en la lista; null si la lista no lo tiene. */
    pedido,
    ...recoleccion,
  };
}

function mensajeGeneral(falla: FallaDeLaAccion): string {
  if (falla.motivo === 'invalido') {
    return falla.mensaje || MENSAJES.servidor;
  }
  return mensajeDeLaAccion(falla);
}
