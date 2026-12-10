// Qué renglones lleva "Para atender" y qué renglón de estado lleva cada sección del mosaico, de las respuestas del
// tablero (design.md del cambio administracion-en-la-app, sección 5, "El tablero del inicio", "De qué ruta y campo sale
// cada cifra", el cruce de las comisiones con las lavanderías y la tabla "Cada parte, mientras llega y si falla";
// tareas 24.12, 24.13 y 24.15; administracion-app-E03, E65 a E67 y E71). Solo cuenta filas de las respuestas y elige
// sus campos; ninguna cifra es suya.
//
// Lo que la administración resuelve, en este orden:
// - "Repartidores por dar de alta": los de estado pendiente de GET repartidores, en el orden de la respuesta, con su
//   nombre; abre Repartidores;
// - "Lavandería pendiente de alta": las de estado pendiente de GET lavanderias; con una abre su ficha, donde se le da de
//   alta, y con más, Lavanderías (design.md, sección 5, «Lo que se decide aquí», punto 4). Ya no espera una decisión: el
//   alta la da la administración (C-256; A9 de la auditoría del 2026-12-07, C-263);
// - "Lavandería sin comisión que le aplique": las del cruce de GET comisiones con GET lavanderias
//   (lavanderiasSinComision(), la misma de Comisiones), con su nombre; abre Comisiones. Necesita las dos respuestas:
//   mientras falta alguna, "Revisando las comisiones…"; si falla cualquiera, "No se pudieron revisar las comisiones", e
//   "Intentar de nuevo" pide las que fallaron.
//
// Lo que espera una decisión, con su marca:
// - "Pedido rechazado que sigue activo": los pedidos de GET monitoreo con estado.codigo rechazado, "FOLIO · Plaza", con
//   "Por confirmar · DD-103, DD-016"; abre el monitoreo. Con las cifras de la última respuesta si la consulta de cada
//   30 s falló (P7-04); sin ninguna, "No se pudieron revisar los pedidos activos" con "Sin los pedidos activos: no se
//   revisaron los rechazados." (P7-03).
//
// Cada renglón nombra hasta dos y su título concuerda con su cuenta. Uno sin nada no sale; mientras llega su respuesta,
// su "Revisando…" va en el bloque donde va a quedar; si falla, su error va en su lugar, con el mensaje de la app para
// esa falla (mensajeDeLaAdministracion(); src/acceso/mensajes.ts) e "Intentar de nuevo", que pide solo lo suyo.
//
// Los dos renglones de estado del mosaico (administracion-app-E03): en Repartidores, los pendientes de alta ("2 por dar
// de alta", en el color de atención), solo si hay alguno; en Monitoreo de pedidos, los pedidos activos ("9 activos", en
// el de información), también con 0. Una sección cuya consulta no llegó va sin renglón.
import { color } from '../../tema/theme';
import { lavanderiasSinComision } from '../comisiones/sinComision';
import { ESTADO_APARTE } from '../monitoreo/conteos';
import { MarcaPorConfirmar, porConfirmar } from '../MarcaPorConfirmar';
import type { Seccion } from '../rutas';
import { mensajeDeLaAdministracion } from '../lavanderias/textos';
import { TEXTOS_DE_LOS_REPARTIDORES } from '../repartidores/textos';
import { TEXTOS_DE_LA_ADMINISTRACION } from '../textos';
import type { PropiedadesDeLaFila } from './FilaParaAtender';
import type { RenglonDeEstado } from './MosaicoDeSecciones';
import {
  DDS_DEL_TABLERO,
  folioYPlaza,
  hastaDos,
  monitoreoParaLeer,
  repartidoresParaLeer,
  TEXTOS_DEL_TABLERO as TEXTOS,
  TITULOS_PARA_ATENDER as TITULOS,
} from './textos';
import type { ElTablero, ParteConsultada } from './useTablero';

/** El estado de un repartidor o de una lavandería que espera su alta, como lo da su ruta. */
const PENDIENTE = 'pendiente';

/** Adónde lleva cada renglón. */
export interface DestinosDeLosRenglones {
  repartidores: () => void;
  comisiones: () => void;
  lavanderias: () => void;
  ficha: (idPublico: string) => void;
  monitoreo: () => void;
}

export interface RenglonesParaAtender {
  seResuelve: PropiedadesDeLaFila[];
  esperan: PropiedadesDeLaFila[];
}

type ElTableroQueSeLee = Pick<ElTablero, 'monitoreo' | 'repartidores' | 'lavanderias' | 'comisiones'>;

/** El renglón de error de una parte: su título, el mensaje de su falla e "Intentar de nuevo". */
function conError(
  testID: string,
  titulo: string,
  mensaje: string,
  alIntentarDeNuevo: () => void,
): PropiedadesDeLaFila {
  return { tipo: 'error', titulo, mensaje, intentarDeNuevo: TEXTOS.intentarDeNuevo, alIntentarDeNuevo, testID };
}

/** El renglón de una parte que todavía no llega. */
function revisando(testID: string, texto: string): PropiedadesDeLaFila {
  return { tipo: 'revisando', texto, testID };
}

/** La marca de lo que espera una decisión, con lo que lee el lector de pantalla. */
function marcaDe(dds: readonly string[]) {
  return { pieza: <MarcaPorConfirmar dds={dds} />, paraLeer: porConfirmar(dds) };
}

export function renglonesParaAtender(tablero: ElTableroQueSeLee, abrir: DestinosDeLosRenglones): RenglonesParaAtender {
  const seResuelve = [
    losRepartidores(tablero.repartidores, abrir),
    lasLavanderiasPendientes(tablero.lavanderias, abrir),
    lasComisiones(tablero, abrir),
  ];
  const esperan = [losRechazados(tablero.monitoreo, abrir)];
  return {
    seResuelve: seResuelve.filter((renglon) => renglon !== null),
    esperan: esperan.filter((renglon) => renglon !== null),
  };
}

function losRepartidores(
  repartidores: ElTablero['repartidores'],
  abrir: DestinosDeLosRenglones,
): PropiedadesDeLaFila | null {
  const testID = 'atender-repartidores';
  if (repartidores.falla) {
    return conError(
      testID,
      TEXTOS.noSePudieronRevisarLosRepartidores,
      mensajeDeLaAdministracion(repartidores.falla),
      repartidores.intentarDeNuevo,
    );
  }
  if (repartidores.datos === null) {
    return revisando(testID, TEXTOS.revisandoLosRepartidores);
  }
  const pendientes = repartidores.datos.filter(({ estado }) => estado === PENDIENTE);
  if (pendientes.length === 0) {
    return null;
  }
  return {
    tipo: 'cuenta',
    tono: 'resuelve',
    cuenta: pendientes.length,
    titulo: TITULOS.repartidores(pendientes.length),
    // Sin nombre, como lo dice Repartidores (app/administracion/repartidores/index.tsx).
    detalle: hastaDos(pendientes.map(({ nombre }) => nombre ?? TEXTOS_DE_LOS_REPARTIDORES.sinNombre)),
    destino: TEXTOS.abreLosRepartidores,
    alTocar: abrir.repartidores,
    testID,
  };
}

function lasComisiones(
  { comisiones, lavanderias }: ElTableroQueSeLee,
  abrir: DestinosDeLosRenglones,
): PropiedadesDeLaFila | null {
  const testID = 'atender-comisiones';
  // Necesita las dos: si falla cualquiera, no se pudo revisar, e "Intentar de nuevo" pide las que fallaron.
  const fallaron: ParteConsultada<unknown>[] = [comisiones, lavanderias].filter(({ falla }) => falla !== null);
  const primera = fallaron[0]?.falla;
  if (primera) {
    return conError(testID, TEXTOS.noSePudieronRevisarLasComisiones, mensajeDeLaAdministracion(primera), () => {
      for (const parte of fallaron) {
        parte.intentarDeNuevo();
      }
    });
  }
  if (comisiones.datos === null || lavanderias.datos === null) {
    return revisando(testID, TEXTOS.revisandoLasComisiones);
  }
  const sinComision = lavanderiasSinComision(comisiones.datos, lavanderias.datos);
  if (sinComision.length === 0) {
    return null;
  }
  return {
    tipo: 'cuenta',
    tono: 'resuelve',
    cuenta: sinComision.length,
    titulo: TITULOS.sinComision(sinComision.length),
    detalle: hastaDos(sinComision.map(({ nombre }) => nombre)),
    destino: TEXTOS.abreLasComisiones,
    alTocar: abrir.comisiones,
    testID,
  };
}

function lasLavanderiasPendientes(
  lavanderias: ElTablero['lavanderias'],
  abrir: DestinosDeLosRenglones,
): PropiedadesDeLaFila | null {
  const testID = 'atender-lavanderias-pendientes';
  if (lavanderias.falla) {
    return conError(
      testID,
      TEXTOS.noSePudieronRevisarLasLavanderias,
      mensajeDeLaAdministracion(lavanderias.falla),
      lavanderias.intentarDeNuevo,
    );
  }
  if (lavanderias.datos === null) {
    return revisando(testID, TEXTOS.revisandoLasLavanderias);
  }
  const pendientes = lavanderias.datos.filter(({ estado }) => estado === PENDIENTE);
  const [unica] = pendientes;
  if (!unica) {
    return null;
  }
  return {
    tipo: 'cuenta',
    tono: 'resuelve',
    cuenta: pendientes.length,
    titulo: TITULOS.lavanderiasPendientes(pendientes.length),
    detalle: hastaDos(pendientes.map(({ nombre }) => nombre)),
    destino: pendientes.length === 1 ? TEXTOS.abreLaFicha : TEXTOS.abreLasLavanderias,
    alTocar: pendientes.length === 1 ? () => abrir.ficha(unica.id_publico) : abrir.lavanderias,
    testID,
  };
}

function losRechazados(monitoreo: ElTablero['monitoreo'], abrir: DestinosDeLosRenglones): PropiedadesDeLaFila | null {
  const testID = 'atender-pedidos-rechazados';
  if (monitoreo.datos === null) {
    return monitoreo.falla
      ? conError(
          testID,
          TEXTOS.noSePudieronRevisarLosPedidosActivos,
          TEXTOS.sinLosPedidosActivos,
          monitoreo.intentarDeNuevo,
        )
      : revisando(testID, TEXTOS.revisandoLosPedidosActivos);
  }
  const rechazados = monitoreo.datos.pedidos.filter(({ estado }) => estado.codigo === ESTADO_APARTE);
  if (rechazados.length === 0) {
    return null;
  }
  return {
    tipo: 'cuenta',
    tono: 'espera',
    cuenta: rechazados.length,
    titulo: TITULOS.pedidosRechazados(rechazados.length),
    detalle: hastaDos(rechazados.map(({ folio, plaza }) => folioYPlaza(folio, plaza))),
    marca: marcaDe(DDS_DEL_TABLERO.pedidoRechazado),
    destino: TEXTOS.abreElMonitoreo,
    alTocar: abrir.monitoreo,
    testID,
  };
}

/** Los renglones de estado del mosaico: Repartidores con sus pendientes y Monitoreo de pedidos con sus activos. */
export function renglonesDeEstado({
  repartidores,
  monitoreo,
}: Pick<ElTablero, 'repartidores' | 'monitoreo'>): Partial<Record<Seccion, RenglonDeEstado>> {
  const renglones: Partial<Record<Seccion, RenglonDeEstado>> = {};
  const pendientes =
    repartidores.datos && !repartidores.falla
      ? repartidores.datos.filter(({ estado }) => estado === PENDIENTE).length
      : 0;
  if (pendientes > 0) {
    renglones.repartidores = {
      texto: TEXTOS_DE_LA_ADMINISTRACION.porDarDeAlta(pendientes),
      tono: color.estado.atencion,
      paraLeer: repartidoresParaLeer(pendientes),
    };
  }
  if (monitoreo.datos) {
    const activos = monitoreo.datos.pedidos.length;
    renglones.monitoreo = {
      texto: TEXTOS_DE_LA_ADMINISTRACION.activos(activos),
      tono: color.estado.informacion,
      paraLeer: monitoreoParaLeer(activos),
    };
  }
  return renglones;
}
