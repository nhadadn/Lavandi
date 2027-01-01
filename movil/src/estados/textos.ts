// Los textos del seguimiento del pedido (estados-E02 y E24), juntos para revisarlos en un solo lugar. Los nombres de
// los cinco estados no viven aquí: llegan del servidor (estados-E01). El encabezado es el del mock A12 y la imagen
// a12-seguimiento de la Propuesta 04.
import { fechaEnTexto } from '../agenda/textos';
import type { HoraLista } from './horaLista';
import type { PasoALaVista } from './seguimiento';
import { CADA_CUANTO_SE_CONSULTA_MS } from './useConsultaPeriodica';

export const TEXTOS_DEL_SEGUIMIENTO = {
  encabezado: 'Tu pedido',
  cargando: 'Cargando tu pedido…',
  // Bajo cada estado al que el pedido todavía no llega, en lugar de su hora, como en la imagen a12-seguimiento.
  pendiente: 'Pendiente',
  // El título de la lista de los cinco, debajo de la barra (estados-E33).
  detalle: 'Detalle',
} as const;

/**
 * La frase de cada uno de los cinco, debajo de la barra (estados-E33). Las aprobó Arthur (C-309). El pedido que espera
 * su pago, el rechazado y el cancelado no llevan frase.
 */
const FRASE_DEL_ESTADO: Readonly<Record<string, string>> = {
  confirmado: 'Tu pedido está confirmado. Pasaremos por tu ropa en la hora que elegiste.',
  recolectado: 'Ya recogimos tu ropa. Va camino a la lavandería.',
  en_proceso: 'La lavandería está lavando tu ropa.',
  listo: 'Tu ropa está lista. Pronto sale a entregarse.',
  entregado: 'Entregamos tu ropa. Gracias por tu pedido.',
};

/** La frase del estado actual, o null si ese estado no lleva (estados-E33). */
export function fraseDelEstado(codigo: string): string | null {
  return FRASE_DEL_ESTADO[codigo] ?? null;
}

/**
 * "La lavandería tendrá lista tu ropa el viernes 4 de diciembre a las 17:00." (estados-E37): lo que prometió al aceptar el
 * pedido, en la hora de la plaza. Dice quién lo promete: la hora la pone cada lavandería (Orden de Cambio 3, punto VIII).
 */
export function cuandoEstaraLista({ fecha, hora }: HoraLista): string {
  return `La lavandería tendrá lista tu ropa el ${fechaEnTexto(fecha)} a las ${hora}.`;
}

/**
 * "Actualizado hace 10 s · se consulta cada 30 s": hace cuánto llegó la última consulta; pasado el minuto, en minutos
 * (estados-E34). Cada cuánto se consulta sale de ADR-0007.
 */
export function actualizadoHace(segundos: number): string {
  const cuanto = segundos < 60 ? `${segundos} s` : `${Math.floor(segundos / 60)} min`;
  return `Actualizado hace ${cuanto} · se consulta cada ${CADA_CUANTO_SE_CONSULTA_MS / 1000} s`;
}

/** "Pedido 7KQ2M9XA": el folio del pedido, arriba del seguimiento. */
export function pedidoConFolio(folio: string): string {
  return `Pedido ${folio}`;
}

/**
 * Los botones de los pasos del pedido, en las tarjetas de la lavandería y del repartidor, dicen la acción y no el estado
 * al que llevan, y piden confirmación con el folio del pedido antes de cambiarlo (auditoría de la app del 2026-12-07,
 * hallazgos A2 y M2; estados-E27, pedidos-lavanderia-E19 y repartidor-E37). Recolectado y Entregado no la piden
 * aparte: abren la pantalla de sus fotos, que ya lo es.
 */
export const TEXTOS_DE_LOS_PASOS = {
  aceptar: 'Aceptar',
  // Ninguno de estos cambios tiene regreso en el servidor (ADR-0021).
  noSeDeshace: 'Este cambio no se puede deshacer.',
} as const;

/** "Marcar como listo": el botón de un paso, con el nombre que le da el servidor. */
export function marcarComo(paso: string): string {
  return `Marcar como ${paso.toLowerCase()}`;
}

/** "¿Marcar el pedido 7KQ2M9XA como listo?": la pregunta de la confirmación de un paso. */
export function confirmarElPaso(folio: string, paso: string): string {
  return `¿Marcar el pedido ${folio} como ${paso.toLowerCase()}?`;
}

/** "¿Aceptar el pedido 7KQ2M9XA?": la pregunta de la confirmación de Aceptar. */
export function confirmarLaAceptacion(folio: string): string {
  return `¿Aceptar el pedido ${folio}?`;
}

/**
 * Lo que lee el lector de pantalla en cada estado, porque el color nunca va solo (design system, reglas transversales):
 * "Confirmado, cumplido, 09:30", "Recolectado, estado actual, 10:05" o "En proceso, pendiente".
 */
export function pasoParaLeer({ nombre, situacion, hora }: PasoALaVista): string {
  const como = { cumplido: 'cumplido', actual: 'estado actual', pendiente: 'pendiente' }[situacion];
  return [nombre, como, hora].filter((parte) => parte !== null).join(', ');
}

/**
 * Los textos de la cancelación del pedido por su dueño, en el detalle del pedido (estados-E20, E31 y E32; C-259 y
 * C-289), en palabras de quien manda su ropa a lavar. La hora límite y el monto llegan del servidor.
 */
export const TEXTOS_DE_LA_CANCELACION = {
  cancelarPedido: 'Cancelar pedido',
  pregunta: '¿Cancelar tu pedido?',
  siCancelar: 'Sí, cancelar',
  // El botón que deja el pedido como estaba: "Cancelar" sería confuso junto a "Cancelar pedido".
  conservarlo: 'No, conservarlo',
  pedidoCancelado: 'Pedido cancelado',
  irAAyuda: 'Ir a Ayuda',
  noEncontrado: 'No encontramos este pedido.',
} as const;

/**
 * Si la devolución lleva a Ayuda: la que falló, y la del efectivo mientras soporte no la hace (pago-E24 y pago-E27).
 */
export function laDevolucionPideAyuda({ estado, metodo }: { estado: string; metodo: string }): boolean {
  return estado === 'fallido' || (metodo === 'efectivo' && estado !== 'reembolsado');
}

/**
 * Los textos del pedido que la lavandería rechazó, en el detalle del pedido (estados-E19; pago-E25, lectura provisional
 * de DD-103), en palabras de quien manda su ropa a lavar. El motivo lo escribió la lavandería; el monto llega del
 * servidor.
 */
export const TEXTOS_DEL_RECHAZO = {
  pedidoRechazado: 'La lavandería no pudo tomar tu pedido',
  otroPedido: 'Puedes hacer otro pedido con otra lavandería cuando quieras.',
} as const;

/** "Lo que nos dijo la lavandería: Hoy no tenemos lugar.": el motivo del rechazo. */
export function motivoDelRechazo(motivo: string): string {
  return `Lo que nos dijo la lavandería: ${motivo}`;
}

/**
 * Lo que explica la confirmación: hasta qué día y hora se puede y cómo se devuelve el pago (estados-E31). Con el día,
 * porque la recolección puede ser otro día: "hasta las 09:30" se leía como hoy.
 */
export function reglaDeLaCancelacion(diaLimite: string, horaLimite: string): string {
  return (
    `Puedes cancelarlo hasta el ${fechaEnTexto(diaLimite)} a las ${horaLimite}. Te devolvemos tu pago: si pagaste con ` +
    'tarjeta, a esa misma tarjeta; si pagaste en efectivo en OXXO, por medio de soporte. Ya cancelado, no se puede ' +
    'deshacer.'
  );
}

/**
 * Por qué ya no se ofrece cancelar: pasó la hora (estados-E32). Es la lectura más prudente de C-259, por confirmar con
 * Arthur: pasado el límite, la app no cancela, y lo que necesite la persona lo atiende soporte.
 */
export function yaPasoLaHora(horaLimite: string): string {
  return (
    `Ya pasó la hora para cancelar este pedido: se podía hasta las ${horaLimite}. Si necesitas algo con tu pedido, ` +
    'escríbenos en Ayuda.'
  );
}

/**
 * Cómo va la devolución del pago de un pedido cancelado o rechazado (pago-E16, pago-E24 y pago-E25), con el monto como
 * lo da el servidor. La del efectivo, ya hecha, es la que soporte devolvió y la administración dio por resuelta
 * (pago-E27).
 */
export function comoVaLaDevolucion(
  estado: 'reembolsado' | 'pendiente' | 'fallido',
  monto: string,
  metodo: 'tarjeta' | 'efectivo',
): string {
  if (estado === 'fallido') {
    return `No se pudo hacer la devolución de $${monto}. Escríbenos en Ayuda para resolverlo.`;
  }
  if (metodo === 'efectivo' && estado === 'reembolsado') {
    return `Ya te devolvimos los $${monto} que pagaste en efectivo.`;
  }
  if (metodo === 'efectivo') {
    return (
      `Pagaste en efectivo en OXXO, así que la devolución de $${monto} no es automática: la hace soporte. ` +
      'Si tienes dudas, escríbenos en Ayuda.'
    );
  }
  return estado === 'reembolsado'
    ? `Ya hicimos la devolución de $${monto} a la tarjeta con que pagaste.`
    : `Estamos haciendo la devolución de $${monto} a la tarjeta con que pagaste.`;
}
