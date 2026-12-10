// Los textos del monitoreo de pedidos de la administración (F-D04; administracion-app-E28 a E30 y E80), juntos para
// revisarlos en un solo lugar. Son los de P7-10 de la Propuesta 7 (C-249) y, donde no cambia, los de las imágenes 25 a 27
// de la Propuesta 06; el estado vacío es el del monitoreo del panel de respaldo ("No hay pedidos activos.",
// servidor/app/Filament/Pages/MonitoreoDePedidos.php:84), y el del mapa que no se monta, el de la búsqueda de lavanderías
// (src/cercanas/textos.ts), para que la app diga lo mismo en todos sus mapas. Los nombres de los estados, las plazas y
// las etiquetas de los marcadores llegan del servidor. Ninguno trae el nombre del producto ni el dominio (CLAUDE.md §5;
// administracion-app-E03).
import { MENSAJES } from '../../acceso/mensajes';
import { diaCorto } from '../../agenda/textos';
import { TEXTOS as TEXTOS_DE_LAS_CERCANAS } from '../../cercanas/textos';
import { pedidoConFolio } from '../../estados/textos';
import { CADA_CUANTO_SE_CONSULTA_MS } from '../../estados/useConsultaPeriodica';
import { porConfirmar } from '../MarcaPorConfirmar';
import type { FallaDeLaAdministracion } from '../api';
import { TEXTOS_DE_LA_ADMINISTRACION } from '../textos';
import type { MarcadorDelMonitoreo, PedidoDelMonitoreo, TipoDeMarcador, VentanaDelMonitoreo } from './api';

export const TEXTOS_DEL_MONITOREO = {
  // El nombre de su entrada en el inicio del módulo, para que el inicio y el encabezado digan lo mismo.
  titulo: TEXTOS_DE_LA_ADMINISTRACION.secciones.monitoreo,
  cargando: 'Cargando los pedidos activos…',
  sinPedidos: 'No hay pedidos activos.',
  // Los dos conteos del resumen (P7-10), con la regla de "Ahora" del tablero (administracion-app-E68).
  porEstado: 'Por estado',
  porPlaza: 'Por plaza',
  // Lo que cuentan las barras, que abre su anuncio: "Pedidos activos por estado. Confirmado: 2; …" (P7-10).
  pedidosActivosPorEstado: 'Pedidos activos por estado',
  // El título del horario (P7-10).
  recolecciones: 'Recolecciones',
  // En el pedido rechazado, antes de su marca (P7-10).
  quePasaConEl: 'Qué pasa con él:',
  // Bajo el mapa, lo que dice cada letra (imagen 25).
  leyenda: 'R: recolección · E: entrega en otra dirección',
  // Para el lector de pantalla, como en la imagen 25.
  elMapa: 'Mapa con los pedidos activos: R en la recolección y E en la entrega',
  // Solo en una compilación de Android sin la llave del mapa (imagen 26; src/cercanas/mapa.ts).
  mapaNoDisponible: TEXTOS_DE_LAS_CERCANAS.mapaNoDisponible,
  intentarDeNuevo: 'Intentar de nuevo',
  // La letra de cada marcador, como en el mapa del panel.
  letras: { recoleccion: 'R', entrega: 'E' } satisfies Record<TipoDeMarcador, string>,
} as const;

/**
 * Las DD que espera el pedido rechazado que sigue activo para saber qué pasa con él: el rechazo de la lavandería (DD-103)
 * y la política de cancelación (DD-016) (administracion-app-E66 y E80;
 * servidor/app/Http/Controllers/Api/Administracion/MonitoreoController.php:92).
 */
export const DDS_DEL_RECHAZADO = ['DD-103', 'DD-016'] as const;

/** Cada cuánto se pone al día, con los segundos de la consulta periódica (ADR-0007): "se pone al día cada 30 s". */
const SE_PONE_AL_DIA = `se pone al día cada ${CADA_CUANTO_SE_CONSULTA_MS / 1000} s`;

/** Bajo el total: "Todas las plazas · se pone al día cada 30 s" (P7-10; imagen 27). */
export function resumenDelMonitoreo(): string {
  return `Todas las plazas · ${SE_PONE_AL_DIA}`;
}

/** Lo que sigue al total en grande, que concuerda con él: "pedido activo" con uno; si no, "pedidos activos" (P7-10). */
export function pedidosActivos(cuantos: number): string {
  return cuantos === 1 ? 'pedido activo' : 'pedidos activos';
}

/** "24/11/2026": el día de la recolección, AAAA-MM-DD como lo da el servidor, en el orden de la imagen 25. */
function fechaCorta(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

/**
 * El encabezado de un día del horario, con el día de la semana abreviado de la agenda y su punto: "mié. 25/11/2026"; el
 * del día del teléfono, con "· hoy": "jue. 26/11/2026 · hoy" (P7-10). El día de la semana sale de la fecha, sin la zona
 * del teléfono (src/agenda/fechas.ts).
 */
export function fechaDelHorario(fecha: string, esHoy: boolean): string {
  const dia = `${diaCorto(fecha)}. ${fechaCorta(fecha)}`;
  return esHoy ? `${dia} · hoy` : dia;
}

/** Bajo la hora en que empieza la recolección, la hora en que termina: "a 10:00" (P7-10). */
export function hastaLas(horaFin: string): string {
  return `a ${horaFin}`;
}

/** La línea de la hora del teléfono en el horario: "Ahora · 10:42" (P7-10). */
export function ahoraALas(hora: string): string {
  return `Ahora · ${hora}`;
}

/**
 * Lo que lee el lector de pantalla en una fila del horario, en el orden de la vista: "Recolección de 09:00 a 10:00.
 * Pedido 7K2M9QXA, En proceso, Plaza de prueba Durango"; el rechazado sigue con su marca: ". Qué pasa con él: Por
 * confirmar · DD-103, DD-016".
 */
export function filaDelHorarioParaLeer(
  { folio, estado, plaza, ventana }: PedidoDelMonitoreo,
  conLaMarcaDelRechazado: boolean,
): string {
  const fila = `${recoleccionParaLeer(ventana)}. ${[pedidoConFolio(folio), estado.nombre, plaza].join(', ')}`;
  return conLaMarcaDelRechazado
    ? `${fila}. ${TEXTOS_DEL_MONITOREO.quePasaConEl} ${porConfirmar(DDS_DEL_RECHAZADO)}`
    : fila;
}

/** "Recolección de 09:00 a 10:00": la recolección del pedido en la hora de su plaza, como la dice el horario. */
function recoleccionParaLeer({ hora_inicio, hora_fin }: VentanaDelMonitoreo): string {
  return `Recolección de ${hora_inicio} ${hastaLas(hora_fin)}`;
}

/** "En proceso · Recolección": el estado del pedido y qué punto marca, el renglón del medio al tocar el marcador. */
export function estadoYEtiqueta({ estado, etiqueta }: Pick<MarcadorDelMonitoreo, 'estado' | 'etiqueta'>): string {
  return `${estado} · ${etiqueta}`;
}

/**
 * Lo que lee el lector de pantalla en un marcador, porque la letra sola no dice qué es: "Pedido 7K2M9QXA, En proceso,
 * Recolección, Plaza de prueba Durango".
 */
export function marcadorParaLeer({ folio, estado, etiqueta, plaza }: MarcadorDelMonitoreo): string {
  return [pedidoConFolio(folio), estado, etiqueta, plaza].join(', ');
}

/**
 * El mensaje de una consulta que no salió, sin escenario propio: los mensajes generales de la app, como las demás
 * listas. El 401 no llega aquí: el cliente de la administración ya abrió el inicio de sesión.
 */
export function mensajeDelMonitoreo(falla: FallaDeLaAdministracion): string {
  return falla.motivo === 'sin-conexion' ? MENSAJES.sinConexion : MENSAJES.servidor;
}
