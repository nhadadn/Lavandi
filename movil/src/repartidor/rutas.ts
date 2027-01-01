// Las rutas del Módulo C, del socio repartidor (ADR-0017; openspec/changes/repartidor). El registro va fuera del módulo,
// sin sesión (repartidor-E01); se llega a él desde el registro, con la pestaña "Repartir" de "¿Qué quieres
// hacer?" (C-256; repartidor-E04; src/acceso/EleccionDeRegistro.tsx), lectura provisional de DD-053. Lo
// demás solo se ve con la sesión de una cuenta de repartidor: la espera de su alta (repartidor-E03) y, ya dado de alta,
// sus pedidos asignados.
import type { Href } from 'expo-router';

/** El registro del repartidor, sin sesión. */
export const RUTA_DEL_REGISTRO_DEL_REPARTIDOR: Href = '/registro-de-repartidor';

/** La espera de su alta, o de que le quiten la suspensión. */
export const RUTA_DE_LA_ESPERA_DEL_REPARTIDOR: Href = '/repartidor/espera';

/** Sus pedidos asignados, la primera pantalla del módulo. */
export const RUTA_DE_LOS_PEDIDOS_DEL_REPARTIDOR: Href = '/repartidor/pedidos';

/** Su historial de entregas, que se abre desde sus pedidos (repartidor-E25). */
export const RUTA_DEL_HISTORIAL_DEL_REPARTIDOR: Href = '/repartidor/historial';

/** Sus estadísticas, que se abren desde sus pedidos (repartidor-E28). */
export const RUTA_DE_LAS_ESTADISTICAS_DEL_REPARTIDOR: Href = '/repartidor/estadisticas';

/** La recolección de un pedido, con las fotos de lo que recolecta (C-257; repartidor-E32). */
export function rutaDeLaRecoleccion(idPublico: string): Href {
  return { pathname: '/repartidor/pedidos/recoleccion/[id]', params: { id: idPublico } };
}

/** La entrega de un pedido, con su foto de evidencia (repartidor-E23). */
export function rutaDeLaEntrega(idPublico: string): Href {
  return { pathname: '/repartidor/pedidos/entrega/[id]', params: { id: idPublico } };
}

/** El rechazo de un pedido asignado, con su motivo obligatorio (repartidor-E16 y E17). */
export function rutaDelRechazoDelRepartidor(idPublico: string): Href {
  return { pathname: '/repartidor/pedidos/rechazo/[id]', params: { id: idPublico } };
}
