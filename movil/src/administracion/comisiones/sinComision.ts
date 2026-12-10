// Las lavanderías sin comisión que les aplique (F-D05; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #5,
// "Porcentaje de comisión por socio o global."; administracion-app-E65 y E81; tarea 24.5 de
// openspec/changes/administracion-en-la-app/tasks.md). Es el cruce de design.md, sección 5, "El cruce de GET comisiones
// con GET lavanderias", en una sola función: la usan el renglón "Lavandería sin comisión que le aplique" del tablero y el
// grupo "Sin comisión que les aplique" de Comisiones, para que los dos cuenten las mismas.
//
// - GET comisiones trae todas las lavanderías, de todas las plazas y en cualquier estado, por nombre, sin su estado
//   (servidor/app/Http/Controllers/Api/Administracion/ComisionesController.php:42), y en cada una "aplica": el propio si
//   tiene, si no el global, y null "si no tiene propio y no hay global" (:51). Cuál le aplica lo decide el servidor, con
//   App\Comisiones\PorcentajesDeComision::queAplica(): aquí no se vuelve a decidir, solo se lee "aplica".
// - GET lavanderias trae el estado de cada una (el contrato de la lista, en src/administracion/lavanderias/api.ts).
// - Cuenta la que tiene aplica = null y cuyo estado, buscado por id_publico en GET lavanderias, no es baja: una dada de
//   baja no recibe pedidos, así que su comisión no espera nada. La pendiente y la suspendida sí cuentan. Una que viene en
//   GET comisiones y no en GET lavanderias, porque se borró entre las dos lecturas, no cuenta.
// - Que el global sea null no basta: con un porcentaje propio en cada una, a todas les aplica uno. El contrato da la
//   comisión "por socio o global", así que la falta del global no es un pendiente.
//
// Recibe lo que ya leyeron consultarComisiones() y consultarLavanderias(), esta sin búsqueda, para que traiga todas: no
// pide nada ni calcula ninguna cifra. Si falta o falla cualquiera de las dos lecturas no hay cruce, y lo que se muestra
// entonces lo dice cada pantalla (design.md, sección 5).
import type { EstadoDeLaLavanderia, LavanderiaEnLaLista } from '../lavanderias/api';
import type { ComisionDeLaLavanderia, Comisiones } from './api';

/** El estado de la lavandería que ya no recibe pedidos: su comisión no espera nada. */
const DADA_DE_BAJA: EstadoDeLaLavanderia = 'baja';

/**
 * Las lavanderías de GET comisiones sin comisión que les aplique (aplica = null) que no están de baja en GET
 * lavanderias, buscadas por id_publico, con su fila de GET comisiones y en su orden, por nombre (administracion-app-E65
 * y E81).
 */
export function lavanderiasSinComision(
  comisiones: Pick<Comisiones, 'lavanderias'>,
  lavanderias: readonly Pick<LavanderiaEnLaLista, 'id_publico' | 'estado'>[],
): ComisionDeLaLavanderia[] {
  const estados = new Map(lavanderias.map(({ id_publico: idPublico, estado }) => [idPublico, estado]));
  return comisiones.lavanderias.filter(({ id_publico: idPublico, aplica }) => {
    const estado = estados.get(idPublico);
    return aplica === null && estado !== undefined && estado !== DADA_DE_BAJA;
  });
}
