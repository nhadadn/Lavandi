// Lo que la lavandería manda desde la tarjeta de un pedido: el botón del paso siguiente, En proceso, Listo o En proceso
// de entrega (estados-E06). Pide antes su confirmación, con el diálogo de la app y el folio del pedido
// (src/piezas/confirmar.ts; estados-E27): con "Cancelar" no pasa nada. Aceptar y Recolectado tienen su propia pantalla,
// que ya es su confirmación: la primera pide cuándo estará lista la ropa (useAceptacion.ts; pedidos-lavanderia-E19 y
// E24) y la segunda, sus fotos (estados-E25). Mientras se manda, la tarjeta de ese pedido se bloquea: un doble toque no manda dos veces. Con la respuesta, la tarjeta se pone al día con el pedido que devolvió el servidor y la lista se vuelve a
// consultar. Si el servidor responde 409, el pedido ya fue respondido (pedidos-lavanderia-E08) o ese ya no es su paso
// siguiente (estados-E05 y E09): la pantalla muestra su mensaje y la lista se vuelve a consultar, para verlo como está.
// Si no se llega al servidor, sin escenario propio: los mensajes generales de la app, y el pedido sigue igual.
//
// El mensaje queda a la vista hasta que la lavandería manda otra acción.
import { useRef, useState } from 'react';

import { mensajeDeLaFalla } from '../cercanas/textos';
import { confirmarElPaso, marcarComo, TEXTOS_DE_LOS_PASOS } from '../estados/textos';
import { confirmar } from '../piezas/confirmar';
import { useSesion } from '../sesion/ProveedorDeSesion';
import {
  marcarPasoSiguiente,
  type FallaDeLaAccion,
  type PedidoDeLaLavanderia,
  type ResultadoDeLaAccion,
} from './api';
import { TEXTOS_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA as TEXTOS } from './textos';
import type { ListaDeLaLavanderia } from './usePedidosDeLaLavanderia';

/** El mensaje de una acción que no salió: el del servidor con el 409, o el general de la app. */
export function mensajeDeLaAccion(falla: FallaDeLaAccion): string {
  if (falla.motivo === 'conflicto') {
    return falla.mensaje || TEXTOS.yaCambio;
  }
  return mensajeDeLaFalla(falla);
}

export function useAccionesDeLaLavanderia({
  reemplazar,
  consultarDeNuevo,
}: Pick<ListaDeLaLavanderia, 'reemplazar' | 'consultarDeNuevo'>) {
  const { token } = useSesion();
  // Los pedidos cuya acción está en camino. La referencia ataja el segundo toque antes de que la tarjeta se bloquee.
  const enCamino = useRef(new Set<string>());
  const [enviando, setEnviando] = useState<ReadonlySet<string>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);

  async function mandar(pedido: PedidoDeLaLavanderia, accion: (sesion: string) => Promise<ResultadoDeLaAccion>) {
    const id = pedido.id_publico;
    if (!token || enCamino.current.has(id)) {
      return;
    }
    enCamino.current.add(id);
    setEnviando(new Set(enCamino.current));
    setAviso(null);

    const resultado = await accion(token);

    enCamino.current.delete(id);
    setEnviando(new Set(enCamino.current));
    if (resultado.ok) {
      reemplazar(resultado.datos);
    } else {
      setAviso(mensajeDeLaAccion(resultado));
    }
    if (resultado.ok || resultado.motivo === 'conflicto') {
      consultarDeNuevo();
    }
  }

  return {
    /** Si la acción de ese pedido está en camino: su tarjeta se bloquea. */
    enviandoEl: (pedido: PedidoDeLaLavanderia) => enviando.has(pedido.id_publico),
    /** El mensaje de la última acción que no salió. */
    aviso,
    /** El botón del paso siguiente, el que dio el servidor, después de confirmarlo; sin él, no hay nada que mandar. */
    avanzar: (pedido: PedidoDeLaLavanderia) => {
      const { siguiente } = pedido;
      if (!siguiente) {
        return;
      }
      confirmar({
        titulo: confirmarElPaso(pedido.folio, siguiente.boton),
        texto: TEXTOS_DE_LOS_PASOS.noSeDeshace,
        accion: marcarComo(siguiente.boton),
        alConfirmar: () => void mandar(pedido, (sesion) => marcarPasoSiguiente(sesion, pedido.id_publico, siguiente)),
      });
    },
  };
}
