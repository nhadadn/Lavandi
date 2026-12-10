// Los textos de la gestión de lavanderías de la administración (administracion-app-E13 a E16), juntos para revisarlos
// en un solo lugar. Ninguno trae el nombre del producto ni el dominio (CLAUDE.md §5; ADR-0022, decisión 17). Son los de
// las imágenes 06 a 13 y 57 a 61 de la Propuesta 06 de los mocks, que toman los del panel de respaldo para que la app y
// el panel digan lo mismo: los nombres de los estados (servidor/app/Filament/Resources/Lavanderias/Tables/
// LavanderiasTable.php, ESTADOS) y las confirmaciones (servidor/app/Filament/Resources/Lavanderias/Actions/
// AccionesDeEstado.php). La app adapta solo lo que dice design.md, sección 5: "desde la app" en lugar de "desde el
// panel" al dar de baja, y las instrucciones de las fotos y de las ventanas de la edición, que hablan de la lavandería y
// no de tú. Ni la app ni el panel dicen el número de una DD: se queda en el código (M17 de la auditoría del 2026-12-07).
//
// Los errores de cada dato al editar son los del servidor (ReglasDeLaLavanderia); el 409 de un cambio de estado trae el
// mensaje de EstadoDeLaLavanderia tal cual (administracion-app-E12), y el 404, el del servidor. Los que la app ya dice
// en el perfil de la lavandería o en su perfil y horarios se toman de ahí, para que digan lo mismo.
//
// Con la Propuesta 07 (C-249; P7-06 y P7-07; administracion-app-E75 a E77), la lista y la ficha suman los textos de su
// NOTAS.md, «Textos nuevos de la app»: el resumen por estado, los grupos, la calificación de cada fila y las tarjetas de
// la calificación y de la comisión. La comisión dice "Propio", "Global" o "Ninguno" con las frases de Comisiones
// (src/administracion/comisiones/textos.ts; design.md, sección 5, «Lo que se decide aquí», punto 9).
//
// Los marcados "Provisional" son textos nuevos de la app: no salen de una imagen de la Propuesta 06 ni de la 07 ni de
// un escenario. Las propuestas no dibujan la lista sin lavanderías, la búsqueda sin coincidencias, la lista mientras
// carga, una ficha sin servicios, sin ventanas, sin descripción o sin fotos (los estados vacíos de la 06 son los de las
// imágenes 27, 40 y 55), ni las tarjetas de la ficha mientras llegan, ni adónde llevan, para el lector de pantalla.
// Esperan que Arthur los apruebe en la spec o en una adenda de los mocks, como "Todavía no hay descargas." de la 55.
import { MENSAJES } from '../../acceso/mensajes';
import type { LavanderiaDelSocio } from '../../alta-lavanderias/api';
import { nombreDelDia } from '../../alta-lavanderias/formulario';
import type { TextosDeQuienEdita } from '../../alta-lavanderias/FormularioDeLaLavanderia';
import { cuantasVentanas, TEXTOS_DE_LA_LAVANDERIA_DEL_SOCIO } from '../../alta-lavanderias/textos';
import { mensajeDeLaFalla } from '../../cercanas/textos';
import { TEXTOS_DEL_RESUMEN } from '../../pedido/textos';
import { TEXTOS_DEL_PERFIL } from '../../perfil/textos';
import { SIN_CALIFICACIONES } from '../../piezas/RankingConSemaforo';
import type { FallaDeLaAdministracion } from '../api';
import type { ComisionDeLaLavanderia } from '../comisiones/api';
import { porcentajeEnTexto, TEXTOS_DE_LAS_COMISIONES } from '../comisiones/textos';
import type { LavanderiaDelRanking } from '../indicadores/api';
import { calificacionEnTexto } from '../indicadores/textos';
import type { EstadoDeLaLavanderia, Transicion } from './api';

export const TEXTOS_DE_LAS_LAVANDERIAS = {
  // La lista (administracion-app-E13; imágenes 05 y 06). Su título es el de su entrada en el inicio del módulo.
  buscarPorNombre: 'Buscar por nombre',
  /** Provisional: texto nuevo de la app. */
  cargandoLaLista: 'Cargando las lavanderías…',
  /** Provisional: texto nuevo de la app. */
  sinLavanderias: 'Todavía no hay lavanderías.',
  /** Provisional: texto nuevo de la app. */
  sinCoincidencias: 'Ninguna lavandería tiene ese nombre.',
  intentarDeNuevo: TEXTOS_DE_LA_LAVANDERIA_DEL_SOCIO.intentarDeNuevo,
  // El resumen por estado de la lista: lo que cuentan sus insignias, para el lector de pantalla (P7-06).
  cuantasHayEnCadaEstado: 'Cuántas hay en cada estado',
  // La calificación de cada fila, sin el semáforo (administracion-app-E76; P7-06), y la de la ficha sin ninguna
  // (administracion-app-E77): la del ranking de los indicadores, de su pieza (src/piezas/RankingConSemaforo.tsx).
  sinCalificaciones: SIN_CALIFICACIONES,
  // La ficha (administracion-app-E13; imágenes 07, 09, 10 y 11 de la Propuesta 06; P7-07 de la 07).
  lavanderia: TEXTOS_DEL_PERFIL.encabezado,
  cargandoLaFicha: TEXTOS_DEL_PERFIL.cargando,
  fotoPrincipal: 'Foto principal de la lavandería',
  direccion: TEXTOS_DE_LA_LAVANDERIA_DEL_SOCIO.direccion,
  serviciosYPrecios: TEXTOS_DEL_PERFIL.servicios,
  // Sin la palabra "ventana", que es jerga (B11 de la auditoría del 2026-12-07), como el formulario del socio.
  ventanas: TEXTOS_DE_LA_LAVANDERIA_DEL_SOCIO.ventanas,
  // Lo que dice el lector de pantalla tras el nombre de un día sin horario: "domingo: sin servicio" (P7-07).
  sinVentanasEnElDia: 'sin servicio',
  descripcionYFotos: 'Descripción y fotos',
  // Las dos tarjetas de cifra de la ficha (administracion-app-E77; P7-07).
  calificacion: 'Calificación',
  comision: 'Comisión',
  /** De dónde sale la comisión que le aplica, en la cifra de su tarjeta; sin ninguna, "Ninguno". */
  origenes: { propio: 'Propio', global: 'Global' },
  ninguno: 'Ninguno',
  /**
   * La frase de Comisiones para el global, sin su porcentaje detrás (queLeAplica() de src/administracion/comisiones/
   * textos.ts la escribe "le aplica el global: 12.50 %"): en la tarjeta, el porcentaje va delante.
   */
  leAplicaElGlobal: 'le aplica el global',
  // El error de una tarjeta de cifra, como el del tablero (P7-03).
  noSePudoCargarEstaCifra: 'No se pudo cargar esta cifra.',
  /** Provisional: texto nuevo de la app, para el lector de pantalla mientras llega la calificación. */
  cargandoLaCalificacion: 'Cargando la calificación…',
  /** Provisional: texto nuevo de la app, para el lector de pantalla mientras llega la comisión. */
  cargandoLaComision: 'Cargando la comisión…',
  /** Provisional: adónde lleva la tarjeta de la calificación, para el lector de pantalla. */
  abreLosIndicadores: 'Abre los indicadores de los socios',
  /** Provisional: adónde lleva la tarjeta de la comisión, para el lector de pantalla. */
  abreLasComisiones: 'Abre las comisiones',
  /** Provisional: texto nuevo de la app. */
  sinServicios: 'Sin servicios',
  /** Provisional: el del día sin ventanas del perfil y horarios, para la lavandería que no tiene ninguna. */
  sinVentanas: cuantasVentanas(0),
  /** Provisional: texto nuevo de la app. */
  sinDescripcion: 'Sin descripción',
  /** Provisional: texto nuevo de la app. */
  sinFotos: 'Sin fotos',
  editar: 'Editar',
  // Lo que pasa con los pedidos en curso espera DD-104 (administracion-app-E18): la ficha lo marca sobre los botones.
  pedidosEnCursoAlSuspenderODarDeBaja: 'Pedidos en curso al suspender o dar de baja',
  pedidosEnCursoAlDarDeBaja: 'Pedidos en curso al dar de baja',
  alLevantarLaSuspension:
    'Al levantar la suspensión, la lavandería recupera el estado que tenía: activa si ya tenía alta, pendiente si no.',
  deBaja: 'Ninguna acción de estado sale de la baja. Sus datos y sus pedidos pasados se quedan.',
  // La edición (administracion-app-E14; imágenes 12, 60, 13 y 61).
  editarLavanderia: 'Editar lavandería',
  guardarCambios: TEXTOS_DE_LA_LAVANDERIA_DEL_SOCIO.guardarCambios,
  // El lavado en seco espera la unidad que fije DD-010 (alta-lavanderias-E07): sin interruptor (imagen 13).
  lavadoEnSeco: 'Lavado en seco',
  sinLavadoEnSeco: 'La app no lo ofrece mientras no se fije su unidad.',
} as const;

/** Las decisiones que esperan las lavanderías, con su número (vault/meta/deuda/). */
export const DECISIONES = {
  /** Los pedidos en curso al suspender o dar de baja (administracion-app-E18). */
  pedidosEnCurso: 'DD-104',
  /** La unidad del lavado en seco (alta-lavanderias-E07). */
  lavadoEnSeco: 'DD-010',
} as const;

/**
 * "Todavía no está definido": la marca de lo que espera esa decisión. Su número se queda en el código, no en la pantalla
 * (M17 de la auditoría del 2026-12-07; C-263).
 */
export function porConfirmar(dd: string): string {
  return TEXTOS_DEL_RESUMEN.todaviaNoEstaDefinido;
}

/** Cómo se lee cada estado, como en el panel (LavanderiasTable::ESTADOS). */
export const NOMBRES_DE_LOS_ESTADOS: Record<EstadoDeLaLavanderia, string> = {
  pendiente: 'Pendiente',
  activa: 'Activa',
  suspendida: 'Suspendida',
  baja: 'Dada de baja',
};

/**
 * Los grupos de la lista, en su orden: las pendientes primero, después las suspendidas, las activas y las dadas de baja
 * (administracion-app-E75; P7-06). Es también el orden de las insignias del resumen.
 */
export const ORDEN_DE_LOS_GRUPOS: readonly EstadoDeLaLavanderia[] = ['pendiente', 'suspendida', 'activa', 'baja'];

/** El título de cada grupo de la lista (P7-06). */
export const TITULOS_DE_LOS_GRUPOS: Record<EstadoDeLaLavanderia, string> = {
  pendiente: 'Pendientes',
  suspendida: 'Suspendidas',
  activa: 'Activas',
  baja: 'Dadas de baja',
};

/** El total del resumen, que concuerda con su cuenta: "1 lavandería", "5 lavanderías" (administracion-app-E75). */
export function cuantasLavanderias(cuantas: number): string {
  return `${cuantas} ${cuantas === 1 ? 'lavandería' : 'lavanderías'}`;
}

/** En cuántas plazas distintas están, junto al total: "en 1 plaza", "en 2 plazas" (administracion-app-E75). */
export function enCuantasPlazas(cuantas: number): string {
  return `en ${cuantas} ${cuantas === 1 ? 'plaza' : 'plazas'}`;
}

/**
 * La línea de la calificación de una fila de la lista: "Calificación: 4.8 de 5", con el promedio de su fila del
 * ranking escrito como en los indicadores (imagen 46), o "Sin calificaciones" (administracion-app-E76).
 */
export function calificacionDeLaFila(promedio: number | null): string {
  return promedio === null
    ? TEXTOS_DE_LAS_LAVANDERIAS.sinCalificaciones
    : `${TEXTOS_DE_LAS_LAVANDERIAS.calificacion}: ${calificacionEnTexto(promedio)}`;
}

/**
 * La calificación de la tarjeta de la ficha, partida como en P7-07: la cifra grande ("4.8") y lo que le sigue a la
 * medida del cuerpo ("de 5"). Sale entera de calificacionEnTexto() de los indicadores, para que digan lo mismo.
 */
export function calificacionPartida(promedio: number): { cifra: string; unidad: string } {
  const completa = calificacionEnTexto(promedio);
  const espacio = completa.indexOf(' ');
  return { cifra: completa.slice(0, espacio), unidad: completa.slice(espacio + 1) };
}

/** Su lugar en el ranking, junto al semáforo: "lugar 1" (P7-07). */
export function lugarEnTexto(lugar: number): string {
  return `lugar ${lugar}`;
}

/**
 * Lo que lee el lector de pantalla de la tarjeta de la calificación, como la .kpi de P7-07: "Calificación: 4.8 de 5,
 * verde, lugar 1 del ranking". Sin los cortes del semáforo, sin su color; sin calificaciones, solo que no tiene.
 */
export function anuncioDeLaCalificacion({
  promedio,
  semaforo_texto: semaforo,
  lugar,
}: Pick<LavanderiaDelRanking, 'promedio' | 'semaforo_texto' | 'lugar'>): string {
  if (promedio === null) {
    return `${TEXTOS_DE_LAS_LAVANDERIAS.calificacion}: ${TEXTOS_DE_LAS_LAVANDERIAS.sinCalificaciones}`;
  }
  return [
    `${TEXTOS_DE_LAS_LAVANDERIAS.calificacion}: ${calificacionEnTexto(promedio)}`,
    semaforo === null ? null : semaforo.toLocaleLowerCase('es'),
    lugar === null ? null : `${lugarEnTexto(lugar)} del ranking`,
  ]
    .filter(Boolean)
    .join(', ');
}

/**
 * La comisión de la tarjeta de la ficha: de dónde sale, en la cifra ("Propio", "Global" o "Ninguno"), y debajo el
 * porcentaje que le aplica con la frase de Comisiones: "7.25 % · le aplica el propio", "12.50 % · le aplica el global"
 * o "no le aplica ninguno: falta el global" (administracion-app-E77; design.md, sección 5, «Lo que se decide aquí»,
 * punto 9). El porcentaje es el que da el servidor, tal cual.
 */
export function comisionDeLaFicha({ aplica }: Pick<ComisionDeLaLavanderia, 'aplica'>): {
  origen: string;
  detalle: string;
} {
  if (aplica === null) {
    return { origen: TEXTOS_DE_LAS_LAVANDERIAS.ninguno, detalle: TEXTOS_DE_LAS_COMISIONES.noLeAplicaNinguno };
  }
  const frase =
    aplica.origen === 'propio' ? TEXTOS_DE_LAS_COMISIONES.leAplicaElPropio : TEXTOS_DE_LAS_LAVANDERIAS.leAplicaElGlobal;
  return {
    origen: TEXTOS_DE_LAS_LAVANDERIAS.origenes[aplica.origen],
    detalle: `${porcentajeEnTexto(aplica.porcentaje)} · ${frase}`,
  };
}

/**
 * El botón de cada transición y su confirmación con el diálogo del sistema (src/administracion/confirmar.ts): el
 * título, lo que pasa en palabras del dueño y el botón que la hace (imágenes 08, 57 y 59). La de suspender dice, como
 * el panel, que lo que pasa con los pedidos en curso todavía no está definido, sin decir qué pasa ni el número de la
 * DD: eso espera DD-104 (administracion-app-E18). Suspender y dar de baja van en rojo (B9).
 */
export const ACCIONES_DE_ESTADO: Record<
  Transicion,
  { boton: string; titulo: string; texto: string; destructiva?: boolean }
> = {
  // Los del panel (AccionesDeEstado::darDeAlta(); administracion-app-E17).
  dar_de_alta: {
    boton: 'Dar de alta',
    titulo: 'Dar de alta la lavandería',
    texto: 'Queda activa: empieza a aparecer a los usuarios y a recibir pedidos.',
  },
  suspender: {
    destructiva: true,
    boton: 'Suspender',
    titulo: 'Suspender la lavandería',
    texto:
      'Mientras esté suspendida, no aparece a los usuarios ni recibe pedidos nuevos. Lo que pasa con sus pedidos en curso todavía no está definido.',
  },
  levantar_suspension: {
    boton: 'Levantar la suspensión',
    titulo: 'Levantar la suspensión',
    texto: 'La lavandería recupera el estado que tenía: activa si ya tenía alta, pendiente si no.',
  },
  dar_de_baja: {
    destructiva: true,
    boton: 'Dar de baja',
    titulo: 'Dar de baja la lavandería',
    texto:
      'Deja de aparecer a los usuarios y de recibir pedidos. Sus datos y sus pedidos pasados se quedan en la base. La baja no se deshace desde la app.',
  },
};

/**
 * Los textos del formulario de la lavandería que hablan de ella y no de tú, porque la edita la administración
 * (src/alta-lavanderias/FormularioDeLaLavanderia.tsx; imágenes 12, 60 y 61). El máximo de fotos lo da el servidor.
 */
export const TEXTOS_DEL_FORMULARIO: TextosDeQuienEdita = {
  datos: 'Datos de la lavandería',
  fotos: (maximo: number) => `La primera es la principal. Puede tener hasta ${maximo}.`,
  ventanas: 'Elige cada día y marca de qué hora a qué hora puede recolectar la lavandería.',
};

/** El mensaje de una falla del módulo: el del servidor en el 409 y el 404; los generales de la app en lo demás. */
export function mensajeDeLaAdministracion(falla: FallaDeLaAdministracion): string {
  if (falla.motivo === 'conflicto' || falla.motivo === 'no-existe') {
    return falla.mensaje || MENSAJES.servidor;
  }
  return mensajeDeLaFalla(falla);
}

/** "Calle de Prueba 100, Centro, C. P. 34000, Durango, Durango": la dirección en un renglón, sin las partes vacías. */
export function direccionEnTexto({ calle, numero, colonia, codigo_postal, municipio }: LavanderiaDelSocio['direccion']) {
  return [
    `${calle} ${numero}`.trim(),
    colonia,
    codigo_postal ? `C. P. ${codigo_postal}` : '',
    municipio ? [municipio.nombre, municipio.estado].filter(Boolean).join(', ') : '',
  ]
    .filter(Boolean)
    .join(', ');
}

/**
 * Las ventanas como las dice la ficha de las imágenes 07 y 10: "Lunes a sábado, de 09:00 a 18:00". Las de una hora
 * seguidas van en un tramo; los tramos de un día, juntos con "y": "Domingo, de 10:00 a 12:00 y de 16:00 a 18:00"; y los
 * días seguidos con los mismos tramos, en un renglón. Las da el servidor por día y por hora, en la hora de la plaza.
 */
export function ventanasEnTexto(ventanas: LavanderiaDelSocio['ventanas']): string {
  if (ventanas.length === 0) {
    return TEXTOS_DE_LAS_LAVANDERIAS.sinVentanas;
  }
  const ordenadas = [...ventanas].sort(
    (una, otra) => una.dia_semana - otra.dia_semana || una.hora_inicio.localeCompare(otra.hora_inicio),
  );
  const porDia = new Map<number, { hora_inicio: string; hora_fin: string }[]>();
  for (const { dia_semana, hora_inicio, hora_fin } of ordenadas) {
    const delDia = porDia.get(dia_semana) ?? [];
    const ultima = delDia[delDia.length - 1];
    if (ultima && ultima.hora_fin === hora_inicio) {
      ultima.hora_fin = hora_fin;
    } else {
      delDia.push({ hora_inicio, hora_fin });
    }
    porDia.set(dia_semana, delDia);
  }
  // Cada renglón va del primer día al último seguido con los mismos tramos; el Map guarda los días en orden.
  const renglones: { desde: number; hasta: number; tramos: string }[] = [];
  for (const [dia, delDia] of porDia) {
    const tramos = delDia.map(({ hora_inicio, hora_fin }) => `de ${hora_inicio} a ${hora_fin}`).join(' y ');
    const anterior = renglones[renglones.length - 1];
    if (anterior && anterior.hasta === dia - 1 && anterior.tramos === tramos) {
      anterior.hasta = dia;
    } else {
      renglones.push({ desde: dia, hasta: dia, tramos });
    }
  }
  return renglones.map(({ desde, hasta, tramos }) => `${diasEnTexto(desde, hasta)}, ${tramos}`).join('\n');
}

/** "Lunes", o "Lunes a sábado" si son varios días seguidos. */
function diasEnTexto(desde: number, hasta: number): string {
  if (desde === hasta) {
    return nombreDelDia(desde);
  }
  return `${nombreDelDia(desde)} a ${nombreDelDia(hasta).toLocaleLowerCase('es')}`;
}

/** "Lavamos el mismo día.": la descripción de su perfil, o que no tiene. */
export function descripcionEnTexto(descripcion: LavanderiaDelSocio['descripcion']): string {
  return descripcion?.trim() || TEXTOS_DE_LAS_LAVANDERIAS.sinDescripcion;
}

/** "3 fotos": cuántas fotos tiene su perfil, que concuerda con la cuenta, o que no tiene ninguna. */
export function cuantasFotos(cuantas: number): string {
  return cuantas === 0 ? TEXTOS_DE_LAS_LAVANDERIAS.sinFotos : cuantas === 1 ? '1 foto' : `${cuantas} fotos`;
}
