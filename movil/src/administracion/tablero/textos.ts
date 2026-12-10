// Los textos del tablero del inicio de la administración (P7-01 a P7-05 de la Propuesta 7; C-249; design.md del cambio
// administracion-en-la-app, sección 5, "El tablero del inicio" y "Los textos nuevos"), juntos para revisarlos en un solo
// lugar. Son los de la maqueta y, donde la maqueta no dibuja la parte, los de la tabla "Cada parte, mientras llega y si
// falla" del design.md, con el patrón de las que sí dibuja. Los que ya dicen otras pantallas se toman de ellas, para
// que la app diga lo mismo en todas: el título y las secciones (../textos.ts), los del monitoreo
// (../monitoreo/textos.ts), "No se pudo cargar esta cifra." de la ficha de la lavandería y los mensajes de cada falla
// (src/acceso/mensajes.ts, con mensajeDeLaAdministracion()).
//
// Los que llevan una cuenta concuerdan con ella: "1 pago confirmado" y "N pagos confirmados"; "Repartidor por dar de
// alta" y "Repartidores por dar de alta"; y los demás títulos de "Para atender". Ninguno trae el nombre del producto ni
// el dominio (CLAUDE.md §5; administracion-app-E03). El mes sale de la respuesta y la hora del teléfono, con las
// funciones de ../fechas.ts.
import { CADA_CUANTO_SE_CONSULTA_MS } from '../../estados/useConsultaPeriodica';
import { DECISIONES, TEXTOS_DE_LAS_LAVANDERIAS } from '../lavanderias/textos';
import { DD_DE_LOS_INDICADORES } from '../indicadores/textos';
import { DDS_DEL_RECHAZADO, pedidosActivos, TEXTOS_DEL_MONITOREO } from '../monitoreo/textos';
import { TEXTOS_DE_LA_ADMINISTRACION } from '../textos';

/** Cada cuánto se pone al día el monitoreo del tablero, en segundos (ADR-0007; ADR-0022, decisión 12). */
const SEGUNDOS = CADA_CUANTO_SE_CONSULTA_MS / 1000;

/** Las DD que espera la cifra de usuarios activos, como las dice su marca: "DD-111". */
const DDS_DE_USUARIOS = DD_DE_LOS_INDICADORES.queActividadCuenta.join(', ');

export const TEXTOS_DEL_TABLERO = {
  // El encabezado (EncabezadoDelTablero; P7-01 y P7-02).
  titulo: TEXTOS_DE_LA_ADMINISTRACION.titulo,
  actualizar: 'Actualizar',
  todasLasPlazas: 'Todas las plazas',
  consultando: 'Consultando todas las plazas…',
  // Las cuatro tarjetas (administracion-app-E64).
  pedidosActivos: 'Pedidos activos',
  ahoraEnTodasLasPlazas: 'Ahora, en todas las plazas',
  sePoneAlDia: `Se pone al día cada ${SEGUNDOS} s`,
  pedidos: 'Pedidos',
  ingresos: TEXTOS_DE_LA_ADMINISTRACION.secciones.ingresos,
  usuariosActivos: 'Usuarios activos',
  sinCifraDeUsuarios: 'Sin cifra hasta que se defina qué actividad cuenta.',
  // Lo que lee el lector de pantalla en la tarjeta de usuarios activos, como la maqueta (P7-01).
  usuariosActivosParaLeer: `Usuarios activos: sin cifra. Qué actividad cuenta: por confirmar, ${DDS_DE_USUARIOS}`,
  // Mientras llega cada tarjeta (P7-02; la de pedidos activos, la del monitoreo) y si falla (P7-03).
  cargandoLosPedidosActivos: TEXTOS_DEL_MONITOREO.cargando,
  cargandoLosPedidosDelMes: 'Cargando los pedidos del mes…',
  cargandoLosIngresos: 'Cargando los ingresos…',
  noSePudoCargarEstaCifra: TEXTOS_DE_LAS_LAVANDERIAS.noSePudoCargarEstaCifra,
  intentarDeNuevo: TEXTOS_DEL_MONITOREO.intentarDeNuevo,
  // Provisional: adónde lleva cada tarjeta y cada renglón de "Para atender", para el lector de pantalla. La maqueta no
  // los escribe; son textos nuevos de la app, como los de la ficha de la lavandería (../lavanderias/textos.ts), y
  // esperan que Arthur los apruebe (design.md, sección 5, «Lo que se decide aquí», punto 26).
  abreElMonitoreo: 'Abre el monitoreo de pedidos',
  abreLosIndicadores: 'Abre los indicadores de operaciones',
  abreLosIngresos: 'Abre los ingresos',
  // "Para atender" y "Esperan una decisión" (ListaParaAtender; administracion-app-E65 a E67).
  paraAtender: 'Para atender',
  esperanUnaDecision: 'Esperan una decisión',
  nadaQueAtender: 'Nada que atender por ahora',
  revisandoLosRepartidores: 'Revisando los repartidores…',
  revisandoLasComisiones: 'Revisando las comisiones…',
  revisandoLasLavanderias: 'Revisando las lavanderías…',
  revisandoLosPedidosActivos: 'Revisando los pedidos activos…',
  noSePudieronRevisarLosRepartidores: 'No se pudieron revisar los repartidores',
  noSePudieronRevisarLasComisiones: 'No se pudieron revisar las comisiones',
  noSePudieronRevisarLasLavanderias: 'No se pudieron revisar las lavanderías',
  noSePudieronRevisarLosPedidosActivos: 'No se pudieron revisar los pedidos activos',
  sinLosPedidosActivos: 'Sin los pedidos activos: no se revisaron los rechazados.',
  // Provisional, como los de las tarjetas: adónde lleva cada renglón.
  abreLosRepartidores: 'Abre los repartidores',
  abreLasComisiones: 'Abre las comisiones',
  abreLaFicha: 'Abre la ficha de la lavandería',
  abreLasLavanderias: 'Abre las lavanderías',
  // "Ahora" (administracion-app-E68).
  ahora: 'Ahora',
  verElMapa: 'Ver el mapa',
  pedidosActivosPorEstado: TEXTOS_DEL_MONITOREO.pedidosActivosPorEstado,
  sinPedidos: TEXTOS_DEL_MONITOREO.sinPedidos,
  sePoneAlDiaConLaTarjeta: `Se pone al día cada ${SEGUNDOS} s, con la tarjeta de arriba.`,
  noSePudieronCargarLosPedidosActivos: 'No se pudieron cargar los pedidos activos.',
} as const;

/** Las DD que espera cada renglón de "Esperan una decisión" y la tarjeta de usuarios activos. */
export const DDS_DEL_TABLERO = {
  /** El alta de una lavandería (administracion-app-E17 y E66). */
  lavanderiaPendiente: [DECISIONES.alta],
  /** Qué pasa con el pedido rechazado que sigue activo (administracion-app-E66). */
  pedidoRechazado: DDS_DEL_RECHAZADO,
  /** Qué actividad cuenta para los usuarios activos (administracion-app-E64 y E74). */
  usuariosActivos: DD_DE_LOS_INDICADORES.queActividadCuenta,
} as const;

/** "Todas las plazas · al día a las 10:42", con la hora del teléfono en que llegó la última respuesta (P7-01). */
export function alDiaALas(hora: string): string {
  return `${TEXTOS_DEL_TABLERO.todasLasPlazas} · al día a las ${hora}`;
}

/** "Sin poner al día desde las 10:41": la cifra se quedó la de esa hora (P7-04; administracion-app-E72). */
export function sinPonerAlDiaDesde(hora: string): string {
  return `Sin poner al día desde las ${hora}`;
}

/** "Noviembre, hasta hoy": el mes en curso de la respuesta, al principio de la frase (P7-01). */
export function hastaHoy(mes: string): string {
  return `${mes}, hasta hoy`;
}

/** "31 pagos confirmados"; con uno, "1 pago confirmado" (administracion-app-E64). */
export function pagosConfirmados(cuantos: number): string {
  return cuantos === 1 ? '1 pago confirmado' : `${cuantos} pagos confirmados`;
}

/** "Noviembre, hasta hoy · 31 pagos confirmados": el detalle de la tarjeta de Ingresos (P7-01). */
export function detalleDeLosIngresos(mes: string, pagos: number): string {
  return `${hastaHoy(mes)} · ${pagosConfirmados(pagos)}`;
}

/** Lo que lee el lector de pantalla en "Pedidos activos": "Pedidos activos ahora: 9, en todas las plazas" (P7-01). */
export function pedidosActivosParaLeer(cifra: string): string {
  return `Pedidos activos ahora: ${cifra}, en todas las plazas`;
}

/**
 * Lo que lee el lector de pantalla en "Pedidos", con cada cifra de la comparación: "Pedidos de noviembre 2026, hasta
 * hoy: 31. Octubre 2026: 24." (administracion-app-E64). El periodo en curso va como lo escribe la respuesta; el
 * anterior, al principio de su frase, con mayúscula.
 */
export function pedidosParaLeer(periodo: string, cifra: string, anterior: string, cifraAnterior: string): string {
  return `${TEXTOS_DEL_TABLERO.pedidos} de ${periodo}, hasta hoy: ${cifra}. ${anterior}: ${cifraAnterior}.`;
}

/** "noviembre 2026, hasta hoy": el periodo en curso de la comparación, para el lector de pantalla. */
export function periodoHastaHoy(periodo: string): string {
  return `${periodo}, hasta hoy`;
}

/** "Ingresos de noviembre, hasta hoy: $7,750.00, 31 pagos confirmados" (P7-01). */
export function ingresosParaLeer(mes: string, total: string, pagos: number): string {
  return `${TEXTOS_DEL_TABLERO.ingresos} de ${mes}, hasta hoy: ${total}, ${pagosConfirmados(pagos)}`;
}

/**
 * Hasta dos nombres o folios: "A", "A y B"; con más, "A, B y N más" (P7-01; design.md, sección 5, «Lo que se decide
 * aquí», punto 5). Los nombra en el orden de la respuesta; la cuenta de los demás es cuántos quedan de la lista.
 */
export function hastaDos(nombres: readonly string[]): string {
  if (nombres.length <= 2) {
    return nombres.join(' y ');
  }
  return `${nombres[0]}, ${nombres[1]} y ${nombres.length - 2} más`;
}

/** "B3V7N1QS · Plaza de prueba Durango": el folio del pedido rechazado y su plaza (P7-01). */
export function folioYPlaza(folio: string, plaza: string): string {
  return `${folio} · ${plaza}`;
}

/**
 * Los títulos de "Para atender" y de "Esperan una decisión", que concuerdan con su cuenta (administracion-app-E65 y
 * E66).
 */
export const TITULOS_PARA_ATENDER = {
  repartidores: (cuantos: number) => (cuantos === 1 ? 'Repartidor por dar de alta' : 'Repartidores por dar de alta'),
  sinComision: (cuantas: number) =>
    cuantas === 1 ? 'Lavandería sin comisión que le aplique' : 'Lavanderías sin comisión que les aplique',
  lavanderiasPendientes: (cuantas: number) =>
    cuantas === 1 ? 'Lavandería pendiente de alta' : 'Lavanderías pendientes de alta',
  pedidosRechazados: (cuantos: number) =>
    cuantos === 1 ? 'Pedido rechazado que sigue activo' : 'Pedidos rechazados que siguen activos',
} as const;

/**
 * Lo que lee el lector de pantalla en una tarjeta del mosaico con su renglón de estado, como la maqueta (P7-01):
 * "Repartidores: 2 pendientes de alta"; con uno, "Repartidores: 1 pendiente de alta".
 */
export function repartidoresParaLeer(cuantos: number): string {
  const pendientes = cuantos === 1 ? 'pendiente' : 'pendientes';
  return `${TEXTOS_DE_LA_ADMINISTRACION.secciones.repartidores}: ${cuantos} ${pendientes} de alta`;
}

/** "Monitoreo de pedidos: 9 pedidos activos"; con uno, "1 pedido activo" (P7-01). */
export function monitoreoParaLeer(cuantos: number): string {
  return `${TEXTOS_DE_LA_ADMINISTRACION.secciones.monitoreo}: ${cuantos} ${pedidosActivos(cuantos)}`;
}
