// Las rutas del Módulo B (ADR-0017): la pantalla de pedidos de la lavandería (pedidos-lavanderia-E03), el rechazo de
// un pedido, por su id_publico (pedidos-lavanderia-E12 y E13), y su recolección con fotos (estados-E25).
import type { Href } from 'expo-router';

export const RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA: Href = '/lavanderia/pedidos';

/** La recolección de un pedido, con las fotos de lo que recolecta (C-263; estados-E25). */
export function rutaDeLaRecoleccion(idPublico: string): Href {
  return { pathname: '/lavanderia/pedidos/recoleccion/[id]', params: { id: idPublico } };
}

/** El rechazo de un pedido, con su motivo obligatorio. */
export function rutaDelRechazo(idPublico: string): Href {
  return { pathname: '/lavanderia/pedidos/rechazo/[id]', params: { id: idPublico } };
}
