// Las rutas del Módulo B (ADR-0017): la pantalla de pedidos de la lavandería (pedidos-lavanderia-E03) y, por el
// id_publico del pedido, aceptarlo con su hora (pedidos-lavanderia-E24), rechazarlo (E12 y E13) y su recolección con
// fotos (estados-E25).
import type { Href } from 'expo-router';

export const RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA: Href = '/lavanderia/pedidos';

/** La recolección de un pedido, con las fotos de lo que recolecta (C-263; estados-E25). */
export function rutaDeLaRecoleccion(idPublico: string): Href {
  return { pathname: '/lavanderia/pedidos/recoleccion/[id]', params: { id: idPublico } };
}

/** La asignación de un pedido a uno de sus repartidores (C-260; repartidor-E41). */
export function rutaDeLaAsignacion(idPublico: string): Href {
  return { pathname: '/lavanderia/pedidos/asignacion/[id]', params: { id: idPublico } };
}

/** La asignación de varios pedidos a un repartidor (repartidor-E55). */
export const RUTA_DE_LA_ASIGNACION_DE_VARIOS: Href = '/lavanderia/pedidos/asignacion/varios';

/** Aceptar un pedido, con el día y la hora en que estará lista la ropa (pedidos-lavanderia-E24). */
export function rutaDeLaAceptacion(idPublico: string): Href {
  return { pathname: '/lavanderia/pedidos/aceptacion/[id]', params: { id: idPublico } };
}

/** El rechazo de un pedido, con su motivo obligatorio. */
export function rutaDelRechazo(idPublico: string): Href {
  return { pathname: '/lavanderia/pedidos/rechazo/[id]', params: { id: idPublico } };
}
