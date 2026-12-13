// Los repartidores para su lista (administracion-app-E19 y E78): todos, de todas las plazas y en cualquier estado, como los
// da GET repartidores, agrupados por su estado con la composición de la Propuesta 07 (P7-08): primero los pendientes, que
// son los que esperan que la administración los autorice ("Por dar de alta"), y después los activos, los suspendidos y
// los dados de baja. Dentro de cada grupo quedan en el orden de la ruta, del registro más nuevo al más viejo
// (RepartidoresController.php:79). Con los grupos, la pantalla cuenta cuántos trae la respuesta y cuántos de cada
// estado: son conteos de su campo `estado`, no una cifra que la app calcule (design.md, sección 5).
//
// Agrupar es solo de presentación (ADR-0022, decisión 9): el estado de cada uno lo da el servidor.
import { useMemo } from 'react';

import { consultarRepartidores, type EstadoDelRepartidor, type RepartidorEnLaLista } from './api';
import { useLectura, type Lectura } from './useLectura';

/** Los grupos de la lista, en el orden de P7-08, que es también el de las insignias de su resumen. */
const ORDEN_DE_LOS_GRUPOS: readonly EstadoDelRepartidor[] = ['pendiente', 'activo', 'suspendido', 'baja'];

/** Los repartidores de un estado, en el orden de la ruta. */
export interface GrupoDeRepartidores {
  estado: EstadoDelRepartidor;
  repartidores: RepartidorEnLaLista[];
}

/** La lista agrupada por estado. */
export interface RepartidoresPorEstado {
  /** Cuántos trae la respuesta. */
  total: number;
  /** Un grupo por estado, en ORDEN_DE_LOS_GRUPOS, también los que no tienen ninguno: la pantalla no los pinta. */
  grupos: GrupoDeRepartidores[];
}

/** La lectura de la lista, ya agrupada: la de useLectura, sin poner, que la lista no usa. */
export type ListaDeLosRepartidores = Omit<Lectura<RepartidoresPorEstado>, 'poner'>;

export function useRepartidores(): ListaDeLosRepartidores {
  const { datos, falla, consultarDeNuevo } = useLectura(consultarRepartidores);
  const porEstado = useMemo(() => (datos ? agrupar(datos) : null), [datos]);
  return { datos: porEstado, falla, consultarDeNuevo };
}

function agrupar(repartidores: RepartidorEnLaLista[]): RepartidoresPorEstado {
  return {
    total: repartidores.length,
    grupos: ORDEN_DE_LOS_GRUPOS.map((estado) => ({
      estado,
      repartidores: repartidores.filter((repartidor) => repartidor.estado === estado),
    })),
  };
}
