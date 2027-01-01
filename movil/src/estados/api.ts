// La consulta del pedido para su seguimiento (openspec/changes/estados-del-pedido, estados-E02, E15, E16 y E24): por su
// id_publico, con el token de la sesión. Lee solo lo que usa el seguimiento: el folio, la lavandería, el estado actual
// y los cinco estados que ve el usuario, con la hora en que el pedido llegó a cada uno; y, para su cancelación, si se
// puede cancelar y hasta qué hora, la devolución de su pago si ya se canceló o se rechazó, y el motivo del rechazo
// (estados-E19, E20, E31 y E32; pago-E25). El contrato completo está en el comentario de
// servidor/app/Http/Controllers/Api/PedidosController.php, el de la cancelación en
// servidor/app/Http/Controllers/Api/CancelacionesController.php, y en el design.md del cambio ("Contrato de la API").
// Como las demás consultas, nunca lanza: devuelve un Resultado.
import { pedir, pedirConEstado, type Falla, type Resultado } from '../configuracion/api';
import { esObjeto } from '../configuracion/lectura';
import { leerPorPagar, type PagoPorHacer } from '../pago/porPagar';
import { leerHoraLista, type HoraLista } from './horaLista';

/**
 * El contrato de la consulta con el servidor, en un solo lugar para ajustarlo: GET <ruta>/<id_publico>, con la sesión,
 * que contesta { "<clave>": Pedido }. Un pedido de otra cuenta responde 404 (estados-E10).
 */
export const CONTRATO_DEL_PEDIDO = {
  ruta: 'pedidos',
  clave: 'pedido',
} as const;

/** El estado actual del pedido. Con visible_usuario en false (por_pagar), la app no lo nombra. */
export interface EstadoDelPedido {
  codigo: string;
  nombre: string;
  visible_usuario: boolean;
}

/**
 * Uno de los cinco estados que ve el usuario, con la hora en que el pedido llegó a él: ISO 8601 con el desfase de la
 * plaza, o null si todavía no llega (estados-E24).
 */
export interface PasoDelSeguimiento {
  codigo: string;
  nombre: string;
  ocurrido_en: string | null;
}

/** El estado del pedido que su dueño canceló a tiempo (C-259 y C-289): fuera de los cinco, con visible_usuario en false. */
export const CANCELADO = 'cancelado';

/**
 * El estado del pedido que la lavandería rechazó con su motivo (Módulo B #2): fuera de los cinco, con visible_usuario en
 * false. Se le devuelve todo lo pagado (pago-E25, lectura provisional de DD-103).
 */
export const RECHAZADO = 'rechazado';

/** Por qué la lavandería rechazó el pedido y cuándo (estados-E19). */
export interface RechazoDelPedido {
  /** Lo que escribió la lavandería; null si no lo trae. */
  motivo: string | null;
  /** Instante ISO 8601 en UTC. */
  rechazado_en: string;
}

/**
 * Si su dueño puede cancelar el pedido ahora (estados-E28 y E32). Lo decide el servidor con su hora: la app no lo
 * calcula. fuera_de_plazo: pasó el límite, 30 minutos antes del inicio de la ventana; estado: el pedido no está en un
 * estado que se cancele.
 */
export interface CancelacionDelPedido {
  se_puede: boolean;
  motivo: 'fuera_de_plazo' | 'estado' | null;
  /** "2026-12-03", el día del límite en la plaza: el de "limite", que el servidor da en su hora. */
  dia_limite: string;
  /** "10:30", en la hora de la plaza, para mostrar tal cual. */
  hora_limite: string;
}

/**
 * La devolución del pago del pedido cancelado (pago-E16 y pago-E24): reembolsado, pendiente (la pasarela la procesa, o
 * el pago fue en efectivo y la hace soporte) o fallido; el monto en pesos, como texto, y con qué se pagó.
 */
export interface ReembolsoDelPedido {
  estado: 'reembolsado' | 'pendiente' | 'fallido';
  monto: string;
  metodo: 'tarjeta' | 'efectivo';
}

/** El pedido, con lo que usa su seguimiento. */
export interface PedidoEnSeguimiento {
  id_publico: string;
  /** Vacío hasta Confirmado. */
  folio: string | null;
  estado: EstadoDelPedido;
  /** Los cinco del contrato, en su orden (estados-E01). */
  seguimiento: PasoDelSeguimiento[];
  lavanderia: { nombre: string };
  /** Cuándo dijo la lavandería, al aceptarlo, que estará lista la ropa; null si no lo ha dicho (estados-E37). */
  estara_lista: HoraLista | null;
  /** Si se puede cancelar; null si el servidor no lo dice. */
  cancelacion: CancelacionDelPedido | null;
  /** La devolución de su pago, si se canceló o se rechazó; null si no hay. */
  reembolso: ReembolsoDelPedido | null;
  /** Si la lavandería lo rechazó, su motivo y la hora; null si no. */
  rechazo: RechazoDelPedido | null;
  /** El instante en que su dueño lo canceló, ISO 8601 en UTC; null si no está cancelado (estados-E20). */
  cancelado_en: string | null;
  /** El pago que espera, si sigue por pagar, para pagarlo desde el detalle (pago-E31); null si no espera ninguno. */
  por_pagar: PagoPorHacer | null;
}

// La fecha y la hora al principio de un instante ISO 8601: "2026-12-03T10:05".
const INSTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** GET del pedido por su id_publico, con la sesión. */
export async function consultarPedido(token: string, idPublico: string): Promise<Resultado<PedidoEnSeguimiento>> {
  const { ruta, clave } = CONTRATO_DEL_PEDIDO;
  const resultado = await pedir<unknown>(`${ruta}/${encodeURIComponent(idPublico)}`, { metodo: 'GET', token });
  if (!resultado.ok) {
    return resultado;
  }
  const pedido = esObjeto(resultado.datos) ? leerPedido(resultado.datos[clave]) : null;
  // Una respuesta fuera del contrato no se pinta a medias: cuenta como falla del servidor.
  return pedido ? { ok: true, datos: pedido } : { ok: false, motivo: 'servidor' };
}

function leerPedido(datos: unknown): PedidoEnSeguimiento | null {
  if (
    !esObjeto(datos) ||
    typeof datos.id_publico !== 'string' ||
    !(datos.folio === null || typeof datos.folio === 'string') ||
    !esObjeto(datos.lavanderia) ||
    typeof datos.lavanderia.nombre !== 'string' ||
    !Array.isArray(datos.seguimiento)
  ) {
    return null;
  }
  const estado = leerEstado(datos.estado);
  const seguimiento = datos.seguimiento.map(leerPaso);
  const cancelacion = datos.cancelacion === undefined || datos.cancelacion === null ? null : leerCancelacion(datos.cancelacion);
  const reembolso = datos.reembolso === undefined || datos.reembolso === null ? null : leerReembolso(datos.reembolso);
  const rechazo = datos.rechazo === undefined || datos.rechazo === null ? null : leerRechazo(datos.rechazo);
  if (
    !estado ||
    !seguimiento.every((paso) => paso !== null) ||
    cancelacion === undefined ||
    reembolso === undefined ||
    rechazo === undefined
  ) {
    return null;
  }
  return {
    id_publico: datos.id_publico,
    folio: datos.folio,
    estado,
    seguimiento: seguimiento as PasoDelSeguimiento[],
    lavanderia: { nombre: datos.lavanderia.nombre },
    estara_lista: leerHoraLista(datos.estara_lista),
    cancelacion,
    reembolso,
    rechazo,
    // Sin él, o fuera de forma, el seguimiento dice "Cancelado" sin hora: no deja de pintar el pedido.
    cancelado_en: typeof datos.cancelado_en === 'string' && INSTANTE.test(datos.cancelado_en) ? datos.cancelado_en : null,
    por_pagar: leerPorPagar(datos.por_pagar),
  };
}

/** El rechazo, tal como llega; undefined si no es del contrato. */
function leerRechazo(datos: unknown): RechazoDelPedido | undefined {
  if (!esObjeto(datos) || !(datos.motivo === null || typeof datos.motivo === 'string') || !esInstante(datos.rechazado_en)) {
    return undefined;
  }
  return { motivo: datos.motivo, rechazado_en: datos.rechazado_en };
}

// La hora de la plaza, "10:30".
const HORA = /^\d{2}:\d{2}$/;
// "2026-12-03T10:30:00-06:00": el día es el de la plaza, sin pasarlo a la hora del teléfono.
const DIA_DEL_LIMITE = /^(\d{4}-\d{2}-\d{2})T/;
const MOTIVOS_SIN_CANCELAR: readonly string[] = ['fuera_de_plazo', 'estado'];
const ESTADOS_DEL_REEMBOLSO: readonly string[] = ['reembolsado', 'pendiente', 'fallido'];
const METODOS: readonly string[] = ['tarjeta', 'efectivo'];
// Pesos con dos decimales, "180.00".
const MONTO = /^\d+\.\d{2}$/;

/** Si se puede cancelar, tal como llega; undefined si no es del contrato. */
function leerCancelacion(datos: unknown): CancelacionDelPedido | undefined {
  const dia = esObjeto(datos) && typeof datos.limite === 'string' ? DIA_DEL_LIMITE.exec(datos.limite)?.[1] : undefined;
  if (
    !esObjeto(datos) ||
    dia === undefined ||
    typeof datos.se_puede !== 'boolean' ||
    typeof datos.hora_limite !== 'string' ||
    !HORA.test(datos.hora_limite) ||
    !(datos.motivo === null || (typeof datos.motivo === 'string' && MOTIVOS_SIN_CANCELAR.includes(datos.motivo)))
  ) {
    return undefined;
  }
  return {
    se_puede: datos.se_puede,
    motivo: datos.motivo as CancelacionDelPedido['motivo'],
    dia_limite: dia,
    hora_limite: datos.hora_limite,
  };
}

/** La devolución, tal como llega; undefined si no es del contrato. */
function leerReembolso(datos: unknown): ReembolsoDelPedido | undefined {
  if (
    !esObjeto(datos) ||
    typeof datos.estado !== 'string' ||
    !ESTADOS_DEL_REEMBOLSO.includes(datos.estado) ||
    typeof datos.monto !== 'string' ||
    !MONTO.test(datos.monto) ||
    typeof datos.metodo !== 'string' ||
    !METODOS.includes(datos.metodo)
  ) {
    return undefined;
  }
  return {
    estado: datos.estado as ReembolsoDelPedido['estado'],
    monto: datos.monto,
    metodo: datos.metodo as ReembolsoDelPedido['metodo'],
  };
}

/**
 * Por qué no se canceló. Además de las fallas generales: el pedido no existe o es de otra cuenta (404), o el servidor ya
 * no lo cancela y dice por qué, con el pedido como está si lo trae (409: pasó la hora, o el pedido ya no está en un
 * estado que se cancele).
 */
export type FallaAlCancelar =
  | Falla
  | { ok: false; motivo: 'no-encontrado' }
  | { ok: false; motivo: 'no-se-puede'; mensaje: string };

/** POST de la cancelación del pedido, con la sesión y sin cuerpo (estados-E28 y E31). */
export async function cancelarPedido(
  token: string,
  idPublico: string,
): Promise<{ ok: true; datos: PedidoEnSeguimiento } | FallaAlCancelar> {
  const { ruta, clave } = CONTRATO_DEL_PEDIDO;
  const { resultado, estado } = await pedirConEstado<unknown>(`${ruta}/${encodeURIComponent(idPublico)}/cancelar`, {
    metodo: 'POST',
    token,
  });
  if (!resultado.ok) {
    if (estado === 404) {
      return { ok: false, motivo: 'no-encontrado' };
    }
    if (estado === 409 && resultado.motivo === 'servidor' && resultado.mensaje) {
      return { ok: false, motivo: 'no-se-puede', mensaje: resultado.mensaje };
    }
    return resultado;
  }
  const pedido = esObjeto(resultado.datos) ? leerPedido(resultado.datos[clave]) : null;
  // Una respuesta fuera del contrato no se pinta a medias: cuenta como falla del servidor.
  return pedido ? { ok: true, datos: pedido } : { ok: false, motivo: 'servidor' };
}

/** El estado de un pedido tal como llega, o null si no es del contrato. Lo lee también la lista de "Mis pedidos". */
export function leerEstado(datos: unknown): EstadoDelPedido | null {
  if (
    !esObjeto(datos) ||
    typeof datos.codigo !== 'string' ||
    typeof datos.nombre !== 'string' ||
    typeof datos.visible_usuario !== 'boolean'
  ) {
    return null;
  }
  return { codigo: datos.codigo, nombre: datos.nombre, visible_usuario: datos.visible_usuario };
}

export function leerPaso(fila: unknown): PasoDelSeguimiento | null {
  if (!esObjeto(fila) || typeof fila.codigo !== 'string' || typeof fila.nombre !== 'string') {
    return null;
  }
  const ocurridoEn = fila.ocurrido_en;
  if (!(ocurridoEn === null || esInstante(ocurridoEn))) {
    return null;
  }
  return { codigo: fila.codigo, nombre: fila.nombre, ocurrido_en: ocurridoEn };
}

function esInstante(valor: unknown): valor is string {
  return typeof valor === 'string' && INSTANTE.test(valor) && !Number.isNaN(Date.parse(valor));
}
