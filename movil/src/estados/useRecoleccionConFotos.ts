// La recolección de un pedido con las fotos de lo que se recolecta, la misma para la lavandería (estados-E25) y el
// repartidor (repartidor-E32 a E36): manda Recolectado y las fotos juntas y, si el servidor lo marca, entrega el pedido
// como quedó, para que el módulo lo ponga en su lista. Mientras manda, no manda otra vez: un doble toque no recolecta
// dos veces. Lo que el servidor no acepta de las fotos (422) va junto a ellas; lo demás (el 409, sin conexión), con el
// mensaje del módulo, arriba del botón. Si algo falla, el pedido no cambió y las fotos se quedan en la pantalla, para
// intentarlo otra vez (src/piezas/RecoleccionConFotos.tsx).
//
// Cuántas fotos pide lo da el servidor en el paso siguiente del pedido, y se lee al abrir la pantalla: si la lista se pone
// al día mientras se toman las fotos, no cambia. Si al abrirla el pedido ya no espera Recolectado, no hay qué recolectar.
import { useRef, useState } from 'react';

import type { ErroresPorCampo } from '../configuracion/api';
import { errorDeLasFotos as errorDeLasFotosEn, ESTADO_RECOLECTADO, type FotosDelPaso } from './fotosDeEvidencia';

/** Lo que la recolección lee del pedido: su paso siguiente, con las fotos que pide. */
interface PedidoConPaso {
  siguiente: { estado: string; fotos: FotosDelPaso | null } | null;
}

interface Opciones<P extends PedidoConPaso, F extends { ok: false; motivo: string }> {
  /** El pedido como está en la lista del módulo; null si la lista no lo tiene. */
  pedido: P | null;
  /** Manda Recolectado con las fotos ya comprimidas; null si todavía no se puede, como sin sesión. */
  mandar: ((fotos: { uri: string }[]) => Promise<{ ok: true; datos: P } | F>) | null;
  /** El pedido ya en Recolectado, como lo devolvió el servidor. */
  alRecolectar: (pedido: P) => void;
  /** Lo que hace el módulo con una falla, además de mostrarla, como llevar a la espera al repartidor que ya no opera. */
  alFallar?: (falla: F) => void;
  /** El mensaje de una falla que no es de las fotos. */
  mensajeDe: (falla: F) => string;
}

export function useRecoleccionConFotos<P extends PedidoConPaso, F extends { ok: false; motivo: string }>({
  pedido,
  mandar,
  alRecolectar,
  alFallar,
  mensajeDe,
}: Opciones<P, F>) {
  const [fotosQuePide] = useState<FotosDelPaso | null>(() =>
    pedido?.siguiente?.estado === ESTADO_RECOLECTADO ? pedido.siguiente.fotos : null,
  );
  const enCamino = useRef(false);
  const [enviando, setEnviando] = useState(false);
  const [falla, setFalla] = useState<F | null>(null);

  /** Manda Recolectado con las fotos; true si el servidor lo marcó. */
  async function recolectar(fotos: string[]): Promise<boolean> {
    if (!mandar || !fotosQuePide || fotos.length < fotosQuePide.minimo || enCamino.current) {
      return false;
    }
    enCamino.current = true;
    setEnviando(true);
    setFalla(null);
    const resultado = await mandar(fotos.map((uri) => ({ uri })));
    enCamino.current = false;
    if (resultado.ok) {
      alRecolectar(resultado.datos);
      return true;
    }
    setEnviando(false);
    setFalla(resultado);
    alFallar?.(resultado);
    return false;
  }

  const errores = falla?.motivo === 'invalido' ? (falla as { errores?: ErroresPorCampo }).errores : undefined;
  const errorDeLasFotos = errores ? errorDeLasFotosEn(errores) : undefined;

  return {
    /** Cuántas fotos pide, como las dio el servidor al abrir; null si el pedido ya no espera Recolectado. */
    fotosQuePide,
    enviando,
    recolectar,
    errorDeLasFotos,
    /** El mensaje que no es de las fotos: el 409, sin conexión, o un 422 de otro campo. */
    errorGeneral: falla && !errorDeLasFotos ? mensajeDe(falla) : undefined,
  };
}
