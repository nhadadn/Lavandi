// La recolección de un pedido del repartidor con las fotos de lo que recolecta (C-257; repartidor-E32 a E36), con la
// recolección de toda la app (src/estados/useRecoleccionConFotos.ts): si el servidor lo marca, pone en la lista
// compartida el pedido como quedó, en Recolectado, que sigue en curso. El 409 y sin conexión dicen el mensaje del módulo;
// el 403 del repartidor que ya no opera lo lleva a la espera (repartidor-E03).
import { MENSAJES } from '../acceso/mensajes';
import { useRecoleccionConFotos } from '../estados/useRecoleccionConFotos';
import { useSesion } from '../sesion/ProveedorDeSesion';
import { recolectarPedidoDelRepartidor, type FallaDelRepartidor } from './api';
import { usePedidosDelRepartidorCompartidos } from './ProveedorDePedidos';
import { useRepartidorDeLaCuenta } from './ProveedorDelRepartidor';
import { mensajeDelRepartidor } from './textos';

export function useRecoleccionDelRepartidor(idPublico: string | undefined) {
  const { token } = useSesion();
  const { leerDeNuevo } = useRepartidorDeLaCuenta();
  const { pedidos, reemplazar } = usePedidosDelRepartidorCompartidos();
  const pedido = pedidos?.find((uno) => uno.id_publico === idPublico) ?? null;

  const recoleccion = useRecoleccionConFotos({
    pedido,
    mandar: token && idPublico ? (fotos) => recolectarPedidoDelRepartidor(token, idPublico, fotos) : null,
    alRecolectar: reemplazar,
    alFallar: (falla) => {
      if (falla.motivo === 'sin-acceso') {
        leerDeNuevo();
      }
    },
    mensajeDe: mensajeGeneral,
  });

  return {
    /** El pedido que se recolecta, como está en la lista; null si la lista no lo tiene. */
    pedido,
    ...recoleccion,
  };
}

function mensajeGeneral(falla: FallaDelRepartidor): string {
  if (falla.motivo === 'invalido') {
    return falla.mensaje || MENSAJES.servidor;
  }
  return mensajeDelRepartidor(falla);
}
