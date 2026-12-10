// Las entregas del mes de cada repartidor, para las filas de su lista (administracion-app-E78; P7-08 de la Propuesta 07):
// "6 entregas en lo que va de noviembre". Son las del indicador de entregas completadas por repartidor (F-I08;
// NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5, Socios), de GET indicadores/socios sin parámetros, con la función de
// consulta que ya usa la pantalla de los indicadores (src/administracion/indicadores/api.ts). Sin parámetros, el servidor
// usa el mes en curso hasta hoy (Rango::deLosFiltros(), servidor/app/Indicadores/Rango.php:32-48).
//
// - La app no cuenta ninguna entrega: de la fila de cada repartidor en entregas_por_repartidor.repartidores, buscada por
//   id_publico, elige el campo `entregas`; y el mes sale de rango.desde de la misma respuesta (src/administracion/
//   fechas.ts), nunca del reloj del teléfono.
// - Es un dato más de la lista (design.md, sección 4, F-D02, «Con la Propuesta 7»): mientras no llega, si la consulta
//   falla, o si un repartidor no viene en ella (EntregasPorRepartidor deja fuera al pendiente y al de baja sin entregas,
//   EntregasPorRepartidor.php:19-21), su fila va sin esa línea, sin mensaje de error, y la lista sigue.
// - Se pide como la lista: al abrir la pantalla, cada vez que vuelve a verse (useLectura) y con "Intentar de nuevo", que
//   pide las dos (consultarDeNuevo): si al abrir sin conexión fallaron las dos, al volver la red las filas traen sus
//   entregas sin salir de la pantalla. Va con el cliente de la administración: con un 401, ya volvió al inicio de sesión
//   (administracion-app-E05).
import { useMemo } from 'react';

import type { PedirALaAdministracion } from '../api';
import { mesDeUnaFecha } from '../fechas';
import { consultarIndicadores } from '../indicadores/api';
import { useLectura, type Lectura } from './useLectura';

/** Las entregas del mes, listas para sus filas. */
export interface EntregasDelMes {
  /** El mes del rango, dentro de una frase: "noviembre". */
  mes: string;
  /** Las entregas de cada repartidor que viene en la respuesta, por su id_publico. */
  porRepartidor: ReadonlyMap<string, number>;
}

// Solo la categoría de socios, sin filtros: la agrupación solo la lee la categoría geográfica.
function consultarLasEntregas(pedir: PedirALaAdministracion) {
  return consultarIndicadores(pedir, 'socios', null, 'colonia');
}

/**
 * Las entregas del mes por repartidor: en datos, null mientras no llegan o si la última consulta falló; y
 * consultarDeNuevo, para "Intentar de nuevo".
 */
export type LasEntregasDelMes = Pick<Lectura<EntregasDelMes>, 'datos' | 'consultarDeNuevo'>;

export function useEntregasDelMes(): LasEntregasDelMes {
  const { datos, falla, consultarDeNuevo } = useLectura(consultarLasEntregas);
  const entregas = useMemo<EntregasDelMes | null>(() => {
    if (!datos || falla || datos.categoria !== 'socios') {
      return null;
    }
    const mes = mesDeUnaFecha(datos.rango.desde);
    if (!mes) {
      return null;
    }
    const filas = datos.indicadores.entregas_por_repartidor.repartidores;
    return {
      mes: mes.nombre,
      porRepartidor: new Map(filas.map(({ id_publico: idPublico, entregas: delMes }) => [idPublico, delMes])),
    };
  }, [datos, falla]);
  return { datos: entregas, consultarDeNuevo };
}
