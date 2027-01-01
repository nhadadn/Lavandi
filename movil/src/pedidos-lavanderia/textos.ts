// Los textos de los pedidos de la lavandería (openspec/changes/pedidos-de-la-lavanderia), juntos para revisarlos en un
// solo lugar. Los nombres de los estados y de los botones no viven aquí: llegan del servidor (estado.nombre y
// siguiente.boton).
import { fechaEnTexto, ventanaEnTexto } from '../agenda/textos';
import type { HoraLista } from '../estados/horaLista';
import type { PedidoDeLaLavanderia } from './api';

export const TEXTOS_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA = {
  modulo: 'Lavandería',
  titulo: 'Pedidos activos',
  cargando: 'Cargando tus pedidos…',
  // La lista vacía: un mensaje neutro, como "Mis pedidos".
  sinPedidos: 'No tienes pedidos activos.',
  // Los filtros (pedidos-lavanderia-E23) y lo que dice cada uno sin pedidos.
  filtros: {
    todos: 'Todos',
    nuevos: 'Nuevos',
    'sin-repartidor': 'Falta repartidor',
    'en-proceso': 'En proceso',
    rechazados: 'Rechazados',
    cancelados: 'Cancelados',
  },
  sinPedidosEnElFiltro: {
    todos: 'No tienes pedidos activos.',
    nuevos: 'No tienes pedidos nuevos.',
    'sin-repartidor': 'Todos tus pedidos ya tienen repartidor.',
    'en-proceso': 'No tienes pedidos en proceso.',
    rechazados: 'No has rechazado ningún pedido.',
    cancelados: 'Ningún cliente ha cancelado.',
  },
  // Las respuestas de la tarjeta (pedidos-lavanderia-E03), con la nota del componente 4 del design system.
  aceptar: 'Aceptar',
  rechazar: 'Rechazar',
  notaDelRechazo: 'Si rechazas, se te pedirá el motivo.',
  // Aceptar con el día y la hora en que estará lista la ropa (pedidos-lavanderia-E19 y E24 a E26). Sin ellos, el botón no
  // se puede tocar y dice qué falta, como el del rechazo.
  tituloDeLaAceptacion: 'Aceptar pedido',
  cuandoEstaraLista: '¿Cuándo estará lista la ropa?',
  laVeraQuienPidio: 'Quien hizo el pedido verá este día y esta hora. Después de aceptar no se pueden cambiar.',
  aceptarPedido: 'Aceptar pedido',
  eligeLaHora: 'Elige el día y la hora',
  // El rechazo (pedidos-lavanderia-E12 y E13), con los textos de la imagen b02-rechazo de la Propuesta 04. Sin motivo,
  // el botón no se puede tocar y dice qué falta, como "Elige una ventana" en la agenda (agenda-E08).
  tituloDelRechazo: 'Rechazar pedido',
  motivo: 'Motivo del rechazo',
  rechazarPedido: 'Rechazar pedido',
  escribeElMotivo: 'Escribe el motivo',
  // El 409 sin mensaje del servidor: el pedido ya cambió (pedidos-lavanderia-E08; estados-E05 y E09). El servidor manda
  // el suyo: "El pedido ya fue respondido." o "Ese no es el paso siguiente del pedido.".
  yaCambio: 'El pedido ya cambió. Revisa cómo está.',
} as const;

/** "Recolección jueves 3 de diciembre, 11:00 – 12:00": la fecha y la ventana en la hora de la plaza, como las da el servidor. */
export function recoleccionEnTexto({ ventana }: Pick<PedidoDeLaLavanderia, 'ventana'>): string {
  return `Recolección ${fechaEnTexto(ventana.fecha)}, ${ventanaEnTexto(ventana)}`;
}

/** "Lista para el viernes 4 de diciembre, 17:00": lo que prometió la lavandería, en la hora de la plaza (E28). */
export function listaParaEl({ fecha, hora }: HoraLista): string {
  return `Lista para el ${fechaEnTexto(fecha)}, ${hora}`;
}

/** "Lavado estándar": los servicios del pedido. */
export function servicioEnTexto({ servicios }: Pick<PedidoDeLaLavanderia, 'servicios'>): string {
  return servicios.map(({ nombre }) => nombre).join(', ');
}

/**
 * "Lleva: 2 × Pantalones · Mezclilla, 1 × Cobertor · Matrimonial · 3.5 kg": lo que la persona dijo que lleva, para saber
 * qué se recoge (C-298 y C-299). null si no dijo nada, como un pedido de antes de las prendas.
 */
export function loQueLleva({ lleva }: Pick<PedidoDeLaLavanderia, 'lleva'>): string | null {
  const prendas = lleva.prendas.map(({ nombre, variante, piezas }) => `${piezas} × ${variante ? `${nombre} · ${variante}` : nombre}`);
  const kilos = lleva.kilos ? [`${Number(lleva.kilos)} kg`] : [];
  const partes = [prendas.join(', '), ...kilos].filter(Boolean);
  return partes.length > 0 ? `Lleva: ${partes.join(' · ')}` : null;
}
