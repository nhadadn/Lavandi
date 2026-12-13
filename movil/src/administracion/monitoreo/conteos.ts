// Cuántos pedidos activos hay por estado y por plaza, de una respuesta del monitoreo: "Ahora" del tablero del inicio y
// "Por estado" y "Por plaza" del monitoreo (administracion-app-E68 y E80; design.md, sección 5, "De qué ruta y campo
// sale cada cifra"). La app no calcula ninguna cifra: cuenta las filas de la misma respuesta de GET monitoreo.
//
// Solo cuenta. Qué estados están activos, en qué orden van y cómo se llama cada uno lo dice el servidor en "estados"
// (administracion-app-E69; adenda del 2026-11-26 de ADR-0022, decisión 5): un estado sin pedidos va con su 0 sin que la
// app copie los nombres ni el orden. Lo único que nombra aquí es el código del rechazado, para ponerlo aparte.
import type { EstadoDelMonitoreo, Monitoreo } from './api';

/**
 * El código del estado que va aparte, bajo una línea y en neutro: el rechazado sigue activo mientras DD-103 y DD-016 no
 * digan qué pasa con él (administracion-app-E68). Es el de App\Models\EstadoPedido::RECHAZADO, el que trae
 * "estado.codigo" de un pedido rechazado (design.md, sección 5).
 */
export const ESTADO_APARTE = 'rechazado';

/** Un estado de "estados" con cuántos pedidos de la respuesta lo llevan. */
export interface PedidosDeUnEstado extends EstadoDelMonitoreo {
  pedidos: number;
}

/** Una plaza con cuántos pedidos de la respuesta son suyos. */
export interface PedidosDeUnaPlaza {
  plaza: string;
  pedidos: number;
}

export interface PedidosActivosContados {
  /** Un renglón por estado de "estados", en su orden, sin el rechazado; uno sin pedidos, con 0. */
  porEstado: PedidosDeUnEstado[];
  /** El rechazado, aparte, con su nombre de "estados" y su cuenta; null si "estados" no lo trae. */
  rechazado: PedidosDeUnEstado | null;
  /** Un renglón por plaza, en el orden en que aparece cada una en "pedidos". Divide la lista: no es un filtro. */
  porPlaza: PedidosDeUnaPlaza[];
}

/** Los pedidos de la respuesta del monitoreo, contados por estado y por plaza. */
export function contarLosPedidosActivos({
  pedidos,
  estados,
}: Pick<Monitoreo, 'pedidos' | 'estados'>): PedidosActivosContados {
  const contados = estados.map(({ codigo, nombre }) => ({
    codigo,
    nombre,
    pedidos: pedidos.filter((pedido) => pedido.estado.codigo === codigo).length,
  }));
  const porPlaza: PedidosDeUnaPlaza[] = [];
  for (const { plaza } of pedidos) {
    const renglon = porPlaza.find((otra) => otra.plaza === plaza);
    if (renglon) {
      renglon.pedidos += 1;
    } else {
      porPlaza.push({ plaza, pedidos: 1 });
    }
  }
  return {
    porEstado: contados.filter(({ codigo }) => codigo !== ESTADO_APARTE),
    rechazado: contados.find(({ codigo }) => codigo === ESTADO_APARTE) ?? null,
    porPlaza,
  };
}
