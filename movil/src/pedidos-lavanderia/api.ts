// La API de los pedidos de la lavandería, el Módulo B (openspec/changes/pedidos-de-la-lavanderia, "Contrato de la API",
// y openspec/changes/estados-del-pedido, "Los botones de la lavandería"; el mismo contrato del comentario de
// servidor/app/Http/Controllers/Api/PedidosDeLaLavanderiaController.php). Todas las rutas van con la sesión de una
// cuenta de socio lavandería, y el servidor solo le da los pedidos de sus lavanderías, de su plaza y con el pago
// acreditado (C-188). Como las demás consultas, nunca lanza: devuelve un Resultado.
//
// El pedido trae su folio, su estado con el nombre que le da la lavandería, si espera su respuesta, el único botón que
// puede tocar, su servicio, su ventana de recolección, quién lo reparte y si se le puede asignar uno de sus repartidores
// (C-260; repartidor-E41 y E42). Desde que la lavandería lo acepta y mientras lo atiende, trae también el nombre y el
// teléfono del cliente y las dos direcciones completas, con su punto (pedidos-lavanderia-E04, lectura provisional de
// DD-022; src/atencion/api.ts); antes, en null. Nunca montos.
import type { Ventana } from '../agenda/api';
import { leerVentana } from '../agenda/api';
import {
  CAMPO_DEL_REPARTIDOR,
  leerLaAsignacion,
  leerLaAsignacionDelPedido,
  type AsignacionDelPedido,
  type RepartidorDelPedido,
  type ResultadoDeLaAsignacion,
} from '../asignacion/api';
import {
  leerCliente,
  leerDireccionConPunto,
  type ClienteDelPedido,
  type DireccionConPunto,
} from '../atencion/api';
import { pedir, pedirConEstado, type Falla, type Resultado } from '../configuracion/api';
import { esObjeto } from '../configuracion/lectura';
import { formularioDeLaRecoleccion, leerFotosDelPaso, type FotosDelPaso } from '../estados/fotosDeEvidencia';
import { leerHoraLista, leerLimitesDeLaHora, type HoraLista, type LimitesDeLaHora } from '../estados/horaLista';

/** El contrato con el servidor, en un solo lugar para ajustarlo. */
export const CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA = {
  /** GET: { "<lista>": PedidoDeLaLavanderia[] }, de la recolección más próxima a la más lejana. */
  ruta: 'lavanderia/pedidos',
  lista: 'pedidos',
  /** GET <ruta>/<cerrados>: { "<lista>": … }, los rechazados y los cancelados, del último al primero (E22). */
  cerrados: 'cerrados',
  /** Lo que devuelve cada acción: { "<pedido>": PedidoDeLaLavanderia }, ya en su estado nuevo. */
  pedido: 'pedido',
  /** POST <ruta>/<id_publico>/<aceptar>, con { "fecha": "2026-12-04", "hora": "17:00" }; 422 en esos campos (E07 y E24). */
  aceptar: 'aceptar',
  /** POST <ruta>/<id_publico>/<rechazar>, con { "<motivo>": "…" }; 422 con errors.<motivo> (E12 y E13). */
  rechazar: 'rechazar',
  motivo: 'motivo',
  /**
   * POST <ruta>/<id_publico>/<estado>, con { "<estado>": siguiente.estado }: el botón del paso siguiente (E06); con
   * Recolectado, siempre las fotos de lo que recolecta, en multipart, como "fotos[0]", "fotos[1]"… (C-263; E25).
   */
  estado: 'estado',
  /** GET <ruta>/<id_publico>/<repartidores>: el pedido y sus repartidores (repartidor-E41). */
  repartidores: 'repartidores',
  /** POST <ruta>/<id_publico>/<asignacion>, con { "repartidor": "<id_publico>" } (repartidor-E38 a E41). */
  asignacion: 'asignacion',
} as const;

/** El estado operativo del pedido (ADR-0021 y su adenda), con el nombre que le da la app de la lavandería. */
export interface EstadoOperativo {
  codigo: string;
  nombre: string;
}

/** El único botón que la lavandería puede tocar (estados-E06): el estado al que lleva y su texto. */
export interface PasoSiguiente {
  estado: string;
  boton: string;
  /** Solo en Recolectado: cuántas fotos de lo que recolecta pide (estados-E25); null en los demás. */
  fotos: FotosDelPaso | null;
}

/** Un pedido como lo ve la lavandería que lo atiende. */
export interface PedidoDeLaLavanderia {
  id_publico: string;
  folio: string;
  /** Cuándo le llegó, ISO 8601 en UTC; null si el servidor no lo manda. */
  confirmado_en: string | null;
  estado: EstadoOperativo;
  /** true solo mientras espera su respuesta: la tarjeta ofrece Aceptar y Rechazar (pedidos-lavanderia-E03). */
  por_responder: boolean;
  /** null si espera respuesta, si ya está en En proceso de entrega o si salió del flujo. */
  siguiente: PasoSiguiente | null;
  /** Uno por ahora (DD-098), sin precio. */
  servicios: { codigo: string; nombre: string }[];
  /** La recolección, con la fecha y las horas ya en la hora de la plaza. */
  ventana: Ventana;
  /** Cuándo dijo, al aceptarlo, que estará lista la ropa; null si no lo ha dicho (pedidos-lavanderia-E28). */
  estara_lista: HoraLista | null;
  /** Qué días y horas puede poner al aceptarlo; null si ya no espera respuesta (pedidos-lavanderia-E26). */
  puede_estar_lista: LimitesDeLaHora | null;
  /** Quién lo reparte; null si nunca se asignó (repartidor-E42). */
  repartidor: RepartidorDelPedido | null;
  /** Si se le puede asignar uno de sus repartidores ahora (repartidor-E41). */
  asignable: boolean;
  /** El cliente, desde que la lavandería lo acepta y mientras lo atiende; si no, null (pedidos-lavanderia-E04). */
  cliente: ClienteDelPedido | null;
  /** La dirección de recogida completa, con la misma regla que el cliente. */
  recogida: DireccionConPunto | null;
  /** La de entrega; sin entrega distinta, la misma de la recogida. */
  entrega: DireccionConPunto | null;
  /** Si la entrega es en la misma dirección de la recogida; null sin direcciones. */
  entrega_en_la_recogida: boolean | null;
  /**
   * Lo que la persona dijo que lleva (C-298 y C-299): sus prendas y cuántas piezas, y los kilos que se esperan, en texto
   * ("3.50"), o null. Vacío si el servidor no lo manda.
   */
  lleva: { prendas: { nombre: string; variante: string; piezas: number }[]; kilos: string | null };
}

/** GET de los pedidos activos de la lavandería, con la sesión (pedidos-lavanderia-E01 y E03). */
export function consultarPedidosDeLaLavanderia(token: string): Promise<Resultado<PedidoDeLaLavanderia[]>> {
  return consultarLaLista(token, CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA.ruta);
}

/** GET de los que rechazó y los que su dueño canceló, con la sesión (pedidos-lavanderia-E22). */
export function consultarCerradosDeLaLavanderia(token: string): Promise<Resultado<PedidoDeLaLavanderia[]>> {
  const { ruta, cerrados } = CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA;
  return consultarLaLista(token, `${ruta}/${cerrados}`);
}

async function consultarLaLista(token: string, ruta: string): Promise<Resultado<PedidoDeLaLavanderia[]>> {
  const { lista } = CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA;
  const resultado = await pedir<unknown>(ruta, { metodo: 'GET', token });
  if (!resultado.ok) {
    return resultado;
  }
  const filas = esObjeto(resultado.datos) ? resultado.datos[lista] : null;
  const pedidos = Array.isArray(filas) ? filas.map(leerPedidoDeLaLavanderia) : null;
  // Una respuesta fuera del contrato no se pinta a medias: cuenta como falla del servidor.
  if (pedidos === null || !pedidos.every((pedido) => pedido !== null)) {
    return { ok: false, motivo: 'servidor' };
  }
  return { ok: true, datos: pedidos as PedidoDeLaLavanderia[] };
}

/**
 * Por qué no salió una acción sobre un pedido. Además de las fallas generales: el 409, que el servidor da cuando el
 * pedido ya fue respondido (pedidos-lavanderia-E08) o cuando el botón no es el del paso siguiente (estados-E05 y E09),
 * con su mensaje para la persona. El pedido no cambió.
 */
export type FallaDeLaAccion = Falla | { ok: false; motivo: 'conflicto'; mensaje?: string };

export type ResultadoDeLaAccion = { ok: true; datos: PedidoDeLaLavanderia } | FallaDeLaAccion;

/**
 * POST de aceptar el pedido que espera respuesta, con el día y la hora en que estará lista la ropa, en la hora de la
 * plaza (pedidos-lavanderia-E07 y E24; Orden de Cambio 3). Sin ellos, o si esa hora no vale, el servidor responde 422 y
 * el pedido no cambia (pedidos-lavanderia-E25 y E26).
 */
export function aceptarPedido(token: string, idPublico: string, { fecha, hora }: HoraLista): Promise<ResultadoDeLaAccion> {
  return mandarAccion(token, idPublico, CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA.aceptar, { cuerpo: { fecha, hora } });
}

/**
 * POST de rechazar el pedido que espera respuesta, con su motivo, sin los espacios de las orillas
 * (pedidos-lavanderia-E12). El servidor exige el motivo y su largo máximo vive en su configuración: lo que no acepta lo
 * dice con 422 en el campo (pedidos-lavanderia-E13).
 */
export function rechazarPedido(token: string, idPublico: string, motivo: string): Promise<ResultadoDeLaAccion> {
  const { rechazar, motivo: campo } = CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA;
  return mandarAccion(token, idPublico, rechazar, { cuerpo: { [campo]: motivo.trim() } });
}

/**
 * POST del botón del paso siguiente, con el estado al que lleva, tal como lo dio el servidor en "siguiente"
 * (estados-E06). Si ese ya no es el paso siguiente, el servidor responde 409 y el pedido no cambia (estados-E05 y E09).
 * Recolectado no sale de aquí: lleva sus fotos (recolectarPedido()).
 */
export function marcarPasoSiguiente(
  token: string,
  idPublico: string,
  paso: Pick<PasoSiguiente, 'estado'>,
): Promise<ResultadoDeLaAccion> {
  const { estado } = CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA;
  return mandarAccion(token, idPublico, estado, { cuerpo: { [estado]: paso.estado } });
}

/**
 * POST de Recolectado con las fotos de lo que recolecta (C-263; estados-E25): en multipart, el estado y cada foto en su
 * lugar, ya comprimidas. El servidor guarda las fotos en el almacenamiento privado, ligadas al pedido y sin URL
 * pública, y marca Recolectado en la misma operación; sin fotos, con más que el máximo o con una que no vale, responde
 * 422 en "fotos" o en "fotos.N" y no guarda nada (estados-E26). Con el 409 o sin conexión, el pedido tampoco cambia.
 */
export function recolectarPedido(token: string, idPublico: string, fotos: { uri: string }[]): Promise<ResultadoDeLaAccion> {
  const { estado } = CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA;
  return mandarAccion(token, idPublico, estado, { formulario: formularioDeLaRecoleccion(estado, fotos) });
}

/** La pantalla de la asignación de la lavandería: lo que pide y lo que manda, con su sesión (repartidor-E41). */
export function fuentesDeLaAsignacion(token: string, idPublico: string) {
  const { ruta, repartidores, asignacion, pedido } = CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA;
  const delPedido = `${ruta}/${encodeURIComponent(idPublico)}`;
  return {
    /** GET del pedido con los repartidores de la lavandería. */
    async consultar(): Promise<ResultadoDeLaAsignacion<AsignacionDelPedido<PedidoDeLaLavanderia>>> {
      const { resultado, estado } = await pedirConEstado<unknown>(`${delPedido}/${repartidores}`, { metodo: 'GET', token });
      if (!resultado.ok) {
        return estado === 404 ? { ok: false, motivo: 'no-existe', mensaje: 'mensaje' in resultado ? resultado.mensaje : undefined } : resultado;
      }
      const leida = leerLaAsignacion(resultado.datos, leerPedidoDeLaLavanderia);
      return leida ? { ok: true, datos: leida } : { ok: false, motivo: 'servidor' };
    },
    /** POST de la asignación a ese repartidor, o la reasignación. */
    async asignar(repartidor: string): Promise<ResultadoDeLaAsignacion<PedidoDeLaLavanderia>> {
      const { resultado, estado } = await pedirConEstado<unknown>(`${delPedido}/${asignacion}`, {
        metodo: 'POST',
        token,
        cuerpo: { [CAMPO_DEL_REPARTIDOR]: repartidor },
      });
      if (!resultado.ok) {
        const mensaje = 'mensaje' in resultado ? resultado.mensaje : undefined;
        if (estado === 409) {
          return { ok: false, motivo: 'conflicto', mensaje };
        }
        return estado === 404 ? { ok: false, motivo: 'no-existe', mensaje } : resultado;
      }
      const leido = esObjeto(resultado.datos) ? leerPedidoDeLaLavanderia(resultado.datos[pedido]) : null;
      return leido ? { ok: true, datos: leido } : { ok: false, motivo: 'servidor' };
    },
  };
}

async function mandarAccion(
  token: string,
  idPublico: string,
  accion: string,
  { cuerpo, formulario }: { cuerpo?: unknown; formulario?: FormData } = {},
): Promise<ResultadoDeLaAccion> {
  const { ruta, pedido } = CONTRATO_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA;
  const { resultado, estado } = await pedirConEstado<unknown>(`${ruta}/${encodeURIComponent(idPublico)}/${accion}`, {
    metodo: 'POST',
    token,
    cuerpo,
    formulario,
  });
  if (!resultado.ok) {
    if (estado === 409) {
      return { ok: false, motivo: 'conflicto', mensaje: 'mensaje' in resultado ? resultado.mensaje : undefined };
    }
    return resultado;
  }
  const respondido = esObjeto(resultado.datos) ? leerPedidoDeLaLavanderia(resultado.datos[pedido]) : null;
  // Una respuesta fuera del contrato no se pinta a medias: cuenta como falla del servidor.
  return respondido ? { ok: true, datos: respondido } : { ok: false, motivo: 'servidor' };
}

/** Un pedido leído campo por campo, como lo dan todas las respuestas de la lavandería; null si no es del contrato. */
export function leerPedidoDeLaLavanderia(datos: unknown): PedidoDeLaLavanderia | null {
  if (
    !esObjeto(datos) ||
    typeof datos.id_publico !== 'string' ||
    typeof datos.folio !== 'string' ||
    typeof datos.por_responder !== 'boolean' ||
    !Array.isArray(datos.servicios)
  ) {
    return null;
  }
  const estado = leerEstado(datos.estado);
  const siguiente = datos.siguiente === null ? null : leerPaso(datos.siguiente);
  const servicios = datos.servicios.map(leerServicio);
  const ventana = leerVentana(datos.ventana);
  const asignacion = leerLaAsignacionDelPedido(datos);
  const cliente = leerCliente(datos.cliente);
  const recogida = leerDireccionConPunto(datos.recogida);
  const entrega = leerDireccionConPunto(datos.entrega);
  const entregaEnLaRecogida = datos.entrega_en_la_recogida;
  if (
    !estado ||
    siguiente === undefined ||
    !ventana ||
    !servicios.every((servicio) => servicio !== null) ||
    !asignacion ||
    cliente === undefined ||
    recogida === undefined ||
    entrega === undefined ||
    !(entregaEnLaRecogida === null || typeof entregaEnLaRecogida === 'boolean')
  ) {
    return null;
  }
  return {
    id_publico: datos.id_publico,
    folio: datos.folio,
    confirmado_en: typeof datos.confirmado_en === 'string' ? datos.confirmado_en : null,
    estado,
    por_responder: datos.por_responder,
    siguiente,
    servicios: servicios as PedidoDeLaLavanderia['servicios'],
    ventana,
    estara_lista: leerHoraLista(datos.estara_lista),
    puede_estar_lista: leerLimitesDeLaHora(datos.puede_estar_lista),
    ...asignacion,
    cliente,
    recogida,
    entrega,
    entrega_en_la_recogida: entregaEnLaRecogida,
    lleva: leerLoQueLleva(datos),
  };
}

// Lo que lleva el pedido, tolerante: lo que no es del contrato no se muestra, y el pedido sí.
function leerLoQueLleva(datos: Record<string, unknown>): PedidoDeLaLavanderia['lleva'] {
  const prendas = Array.isArray(datos.prendas)
    ? datos.prendas.flatMap((fila: unknown) =>
        esObjeto(fila) && typeof fila.nombre === 'string' && typeof fila.variante === 'string' && typeof fila.piezas === 'number'
          ? [{ nombre: fila.nombre, variante: fila.variante, piezas: fila.piezas }]
          : [],
      )
    : [];
  const [servicio] = Array.isArray(datos.servicios) ? datos.servicios : [];
  const kilos =
    esObjeto(servicio) && typeof servicio.cantidad_estimada === 'string' && /^\d+\.\d{2}$/.test(servicio.cantidad_estimada)
      ? servicio.cantidad_estimada
      : null;
  return { prendas, kilos };
}

function leerEstado(datos: unknown): EstadoOperativo | null {
  if (!esObjeto(datos) || typeof datos.codigo !== 'string' || typeof datos.nombre !== 'string') {
    return null;
  }
  return { codigo: datos.codigo, nombre: datos.nombre };
}

// El paso siguiente, o undefined si no es del contrato (null ya se leyó antes: no hay botón). Sin "fotos", el paso no
// las pide.
function leerPaso(datos: unknown): PasoSiguiente | undefined {
  if (!esObjeto(datos) || typeof datos.estado !== 'string' || typeof datos.boton !== 'string') {
    return undefined;
  }
  const fotos = leerFotosDelPaso(datos.fotos);
  if (fotos === undefined) {
    return undefined;
  }
  return { estado: datos.estado, boton: datos.boton, fotos };
}

function leerServicio(datos: unknown): { codigo: string; nombre: string } | null {
  if (!esObjeto(datos) || typeof datos.codigo !== 'string' || typeof datos.nombre !== 'string') {
    return null;
  }
  return { codigo: datos.codigo, nombre: datos.nombre };
}
