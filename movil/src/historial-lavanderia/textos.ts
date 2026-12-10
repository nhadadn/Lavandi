// Los textos del historial y de las estadísticas de la lavandería (openspec/changes/historial-de-la-lavanderia), juntos
// para revisarlos en un solo lugar. Los títulos son los de las imágenes b04-historial y b05-estadisticas de la Propuesta
// 04. Con la calificación recibida (C-200; M12 de la auditoría del 2026-12-07), que usan también el historial y las
// estadísticas del repartidor. Sin monto ni ingreso: esperan DD-013, DD-020 y DD-012.
import { fechaEnTexto } from '../agenda/textos';
import { pedidoConFolio } from '../estados/textos';
import { SIN_CALIFICACIONES } from '../piezas/RankingConSemaforo';
import type { CalificacionRecibida, PedidoEntregado } from './api';

export const TEXTOS_DEL_HISTORIAL_DE_LA_LAVANDERIA = {
  // El historial (historial-lavanderia-E01).
  historial: 'Historial de pedidos',
  cargandoElHistorial: 'Cargando tu historial…',
  // Sin escenario propio: el historial vacío, con un mensaje neutro, como "Mis pedidos".
  sinEntregados: 'Todavía no tienes pedidos entregados.',
  // Las estadísticas (historial-lavanderia-E05): completado es Entregado (design.md, decisión 2).
  estadisticas: 'Estadísticas',
  cargandoLasEstadisticas: 'Cargando tus estadísticas…',
  pedidosDelDia: 'Pedidos completados hoy',
  pedidosDeLaSemana: 'Pedidos completados esta semana',
  // "Del día" y "de la semana" se cuentan en la hora de la plaza, de lunes a domingo (design.md, decisión 3).
  laSemana: 'La semana va de lunes a domingo.',
  // La calificación (historial-lavanderia-E04 y E08; repartidor-E27).
  calificacionPromedio: 'Calificación promedio',
  sinCalificar: 'Sin calificar',
  sinCalificaciones: SIN_CALIFICACIONES,
} as const;

/** "Calificación: 4 de 5", la de un pedido del historial; sin ella, "Sin calificar". */
export function calificacionRecibidaEnTexto(calificacion: CalificacionRecibida | null): string {
  return calificacion
    ? `Calificación: ${calificacion.estrellas} de 5`
    : TEXTOS_DEL_HISTORIAL_DE_LA_LAVANDERIA.sinCalificar;
}

/** "4.33 de 5", el promedio que da el servidor tal cual; sin calificaciones, "Sin calificaciones". */
export function promedioEnTexto(promedio: number | null): string {
  return promedio === null ? TEXTOS_DEL_HISTORIAL_DE_LA_LAVANDERIA.sinCalificaciones : `${promedio} de 5`;
}

/** "Entregado el jueves 3 de diciembre": la fecha de la plaza que da el servidor, sin pasarla a la zona del teléfono. */
export function entregadoEl(fecha: string): string {
  return `Entregado el ${fechaEnTexto(fecha)}`;
}

/**
 * Lo que lee el lector de pantalla en cada pedido, todo junto: "Pedido 7KQ2M9XA, entregado el jueves 3 de diciembre.
 * Calificación: 4 de 5. La ropa llegó limpia."
 */
export function pedidoEntregadoParaLeer({ folio, fecha, calificacion }: PedidoEntregado): string {
  return [
    `${pedidoConFolio(folio)}, entregado el ${fechaEnTexto(fecha)}.`,
    `${calificacionRecibidaEnTexto(calificacion)}.`,
    calificacion?.comentario ?? null,
  ]
    .filter(Boolean)
    .join(' ');
}
