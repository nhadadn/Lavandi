// Los textos del seguimiento del pedido (estados-E02 y E24), juntos para revisarlos en un solo lugar. Los nombres de
// los cinco estados no viven aquí: llegan del servidor (estados-E01). El encabezado es el del mock A12 y la imagen
// a12-seguimiento de la Propuesta 04.
import type { PasoALaVista } from './seguimiento';

export const TEXTOS_DEL_SEGUIMIENTO = {
  encabezado: 'Tu pedido',
  cargando: 'Cargando tu pedido…',
  // Bajo cada estado al que el pedido todavía no llega, en lugar de su hora, como en la imagen a12-seguimiento.
  pendiente: 'Pendiente',
} as const;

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
