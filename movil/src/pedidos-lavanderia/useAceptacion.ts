// Aceptar un pedido con el día y la hora en que estará lista la ropa (Orden de Cambio 3; pedidos-lavanderia-E07 y E24):
// los manda al servidor y, si lo acepta, pone al día el pedido en la lista compartida, para que al volver ya se vea
// aceptado. Mientras manda, no manda otra vez: un doble toque no acepta dos veces. Lo que el servidor no acepta de la
// hora (422), el 409 porque el pedido ya fue respondido (pedidos-lavanderia-E08) y sin conexión, con su mensaje arriba
// del botón.
import { useRef, useState } from 'react';

import { MENSAJES } from '../acceso/mensajes';
import type { HoraLista } from '../estados/horaLista';
import { useSesion } from '../sesion/ProveedorDeSesion';
import { aceptarPedido, type FallaDeLaAccion } from './api';
import { usePedidosCompartidos } from './ProveedorDePedidos';
import { mensajeDeLaAccion } from './useAccionesDeLaLavanderia';

export function useAceptacion(idPublico: string | undefined) {
  const { token } = useSesion();
  const { pedidos, reemplazar } = usePedidosCompartidos();
  const enCamino = useRef(false);
  const [enviando, setEnviando] = useState(false);
  const [falla, setFalla] = useState<FallaDeLaAccion | null>(null);

  /** Acepta el pedido con esa hora; true si el servidor lo aceptó y la lista ya lo tiene. */
  async function aceptar(estaraLista: HoraLista): Promise<boolean> {
    if (!token || !idPublico || enCamino.current) {
      return false;
    }
    enCamino.current = true;
    setEnviando(true);
    setFalla(null);
    const resultado = await aceptarPedido(token, idPublico, estaraLista);
    enCamino.current = false;
    if (resultado.ok) {
      reemplazar(resultado.datos);
      return true;
    }
    setEnviando(false);
    setFalla(resultado);
    return false;
  }

  return {
    /** El pedido que se acepta, como está en la lista; null si la lista no lo tiene. */
    pedido: pedidos?.find((pedido) => pedido.id_publico === idPublico) ?? null,
    enviando,
    aceptar,
    error: falla ? mensaje(falla) : undefined,
  };
}

function mensaje(falla: FallaDeLaAccion): string {
  if (falla.motivo === 'invalido') {
    return Object.values(falla.errores)[0]?.[0] ?? (falla.mensaje || MENSAJES.servidor);
  }
  return mensajeDeLaAccion(falla);
}
