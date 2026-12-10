// La calificación de cada lavandería, para la lista y la ficha de la administración (administracion-app-E76 y E77;
// tareas 24.6 y 24.7; design.md, sección 4, F-D01, "Con la Propuesta 7"): la fila de cada una en el ranking de
// GET /api/administracion/indicadores/socios (F-I07; NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5, Socios), por su
// id_publico. El ranking trae toda lavandería que no se borró, también la de baja, y no depende del rango
// (servidor/app/Indicadores/RankingDeLavanderias.php:11-16): se pide sin filtros, con la función de consulta de los
// indicadores (consultarIndicadores()), sin leer la respuesta de otra forma.
//
// Es una consulta cruzada: un dato más de la pantalla (design.md, F-D01). Si falla, la lista va sin la línea de la
// calificación y la ficha pone su tarjeta en su estado de error; lo demás sigue. Las dos consultas cruzadas de las
// lavanderías, esta y la de la comisión (useComisionDeLaLavanderia.ts), van con la lectura de la administración, la
// misma de los repartidores (useLectura() de src/administracion/repartidores/useLectura.ts):
//
// - se pide al abrir la pantalla y cada vez que vuelve a verse, como la lista y la ficha, sin consulta periódica: el
//   contrato pide "en tiempo real" solo el monitoreo (ADR-0007). Mientras llega la nueva, se queda la que había;
// - "Intentar de nuevo" la vuelve a pedir sola, sin tocar las demás (reconsultar());
// - la respuesta de una consulta que ya no es la última, o que llega cuando la pantalla dejó de verse, no se pinta;
// - un 401 lo atiende el cliente del módulo, que ya llevó al inicio de sesión.
//
// estadoDeLaLectura() da, de lo que guarda la lectura, el estado de la pantalla: sin nada que haya llegado ni falla, se
// está pidiendo; con la falla de la última, su error; si no, lo que llegó.
//
// La app no calcula ninguna cifra: el promedio, el lugar y el semáforo con su texto los da el servidor.
import type { FallaDeLaAdministracion, PedirALaAdministracion, ResultadoDeLaAdministracion } from '../api';
import { AGRUPACIONES, consultarIndicadores, type LavanderiaDelRanking } from '../indicadores/api';
import { useLectura, type Lectura } from '../repartidores/useLectura';

/** cargando: se pide al servidor; lista: llegó; error: la última no llegó. */
export type EstadoDeLaConsultaCruzada<T> =
  | { fase: 'cargando' }
  | { fase: 'lista'; datos: T }
  | { fase: 'error'; falla: FallaDeLaAdministracion };

/** El estado de una consulta cruzada, de lo que guarda su lectura. */
export function estadoDeLaLectura<T>({
  datos,
  falla,
}: Pick<Lectura<T>, 'datos' | 'falla'>): EstadoDeLaConsultaCruzada<T> {
  if (falla !== null) {
    return { fase: 'error', falla };
  }
  return datos === null ? { fase: 'cargando' } : { fase: 'lista', datos };
}

/** El ranking de las lavanderías de GET indicadores/socios, sin filtros: no depende del rango. */
async function consultarElRanking(
  pedir: PedirALaAdministracion,
): Promise<ResultadoDeLaAdministracion<LavanderiaDelRanking[]>> {
  // La agrupación solo va en la categoría geográfica; aquí no viaja.
  const resultado = await consultarIndicadores(pedir, 'socios', null, AGRUPACIONES[0]);
  if (!resultado.ok) {
    return resultado;
  }
  // La respuesta es la de la categoría que se pidió (leerRespuesta() de los indicadores); otra, fuera del contrato.
  return resultado.datos.categoria === 'socios'
    ? { ok: true, datos: resultado.datos.indicadores.calificacion_por_lavanderia.lavanderias }
    : { ok: false, motivo: 'servidor' };
}

/** El ranking de las lavanderías, con su estado (administracion-app-E76 y E77). */
export function useCalificaciones() {
  const lectura = useLectura(consultarElRanking);
  return { estado: estadoDeLaLectura(lectura), reconsultar: lectura.consultarDeNuevo };
}

/** La fila del ranking de esa lavandería, por su id_publico; null si no viene en él. */
export function calificacionDe(
  ranking: readonly LavanderiaDelRanking[],
  idPublico: string,
): LavanderiaDelRanking | null {
  return ranking.find((fila) => fila.id_publico === idPublico) ?? null;
}
