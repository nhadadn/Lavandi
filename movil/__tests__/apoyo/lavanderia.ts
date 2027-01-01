// Apoyo de las pruebas del Módulo B, lo que ve y hace el socio lavandería: sus pedidos
// (openspec/changes/pedidos-de-la-lavanderia y openspec/changes/estados-del-pedido), su historial y sus estadísticas
// (openspec/changes/historial-de-la-lavanderia) y su lavandería, con el registro y el perfil y horarios
// (openspec/changes/alta-de-lavanderias). No es una prueba: Jest no lo corre como tal (testPathIgnorePatterns en
// package.json). Abre la app real, con las rutas de movil/app/ (ADR-0017), y simula el servidor con el contrato de la
// API de cada cambio: el "Contrato de la API" de sus design.md, el mismo de los comentarios de
// servidor/app/Http/Controllers/Api/PedidosDeLaLavanderiaController.php, HistorialDeLaLavanderiaController.php y
// LavanderiaDelSocioController.php.
import path from 'node:path';

import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { renderRouter } from 'expo-router/testing-library';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { AccessibilityInfo, Dimensions, Platform } from 'react-native';

import { marcarBienvenidaVista } from '../../src/bienvenida/vista';
import { olvidarMunicipios } from '../../src/direcciones/useMunicipios';
import { comprobarInstalacion } from '../../src/instalacion/marca';
import { guardarToken } from '../../src/sesion/almacen';
import {
  esFormulario,
  FormDataDelTelefono,
  leerFormulario,
  partesLeidas,
  type ArchivoDelFormulario,
  type ParteDelFormulario,
} from './formulario';
import { usarLosDialogosDeLosPedidos } from './dialogos';

export const APP = path.resolve(__dirname, '..', '..', 'app');
export const PLATAFORMAS = ['ios', 'android'] as const;
export type Plataforma = (typeof PLATAFORMAS)[number];

/** La pantalla de pedidos de la lavandería, a donde entra su cuenta. */
export const RUTA_DE_LOS_PEDIDOS = '/lavanderia/pedidos';

export const TOKEN = 'token-de-la-lavanderia';

/**
 * Las cuentas como las devuelven GET /api/cuenta y POST /api/sesion (registro-E33): el rol dice a qué módulo entra. La
 * de ningún rol de la app no tiene módulo (administracion-app-E09).
 */
export const CUENTAS = {
  lavanderia: { id_publico: '01JD00000000000000000000LV', correo: 'lavanderia@ejemplo.com', rol: 'lavanderia' },
  usuario: { id_publico: '01JD00000000000000000000US', correo: 'persona@ejemplo.com', rol: 'usuario' },
  administracion: { id_publico: '01JD00000000000000000000AD', correo: 'administracion@ejemplo.com', rol: 'administracion' },
  sinRol: { id_publico: '01JD00000000000000000000SR', correo: 'sin-rol@ejemplo.com', rol: null },
} as const;
export type Cuenta = (typeof CUENTAS)[keyof typeof CUENTAS];

/**
 * Los roles que tienen módulo en la app: con ellos, GET /api/cuenta y DELETE /api/sesion responden, como en el servidor
 * real después de la tarea 1.3 de administracion-en-la-app (autorizar:usuario,lavanderia,repartidor,administracion).
 */
const ROLES_DE_LA_APP: readonly (string | null)[] = ['usuario', 'lavanderia', 'repartidor', 'administracion'];

/** Si la cuenta tiene un rol de la app; si no, la cuenta y la sesión le responden 403 (registro-E33). */
export function usaLaApp(cuenta: { rol: string | null }): boolean {
  return ROLES_DE_LA_APP.includes(cuenta.rol);
}

export type CodigoOperativo =
  | 'confirmado'
  | 'aceptado'
  | 'rechazado'
  | 'cancelado'
  | 'recolectado'
  | 'en_proceso'
  | 'listo'
  | 'en_entrega'
  | 'entregado';

/**
 * Cómo nombra el servidor cada estado operativo para la app de la lavandería, y cada botón por el estado al que lleva
 * (servidor/app/Http/Resources/PedidoDeLaLavanderiaResource.php).
 */
export const NOMBRES: Record<CodigoOperativo, string> = {
  confirmado: 'Por aceptar',
  aceptado: 'Aceptado',
  rechazado: 'Rechazado',
  cancelado: 'Cancelado',
  recolectado: 'Recolectado',
  en_proceso: 'En proceso',
  listo: 'Listo',
  en_entrega: 'En proceso de entrega',
  entregado: 'Entregado',
};

/** El paso siguiente de cada estado (ADR-0021 y su adenda): el único botón que el servidor acepta. */
const SIGUIENTE: Partial<Record<CodigoOperativo, CodigoOperativo>> = {
  aceptado: 'recolectado',
  recolectado: 'en_proceso',
  en_proceso: 'listo',
  listo: 'en_entrega',
};

/** Los cuatro botones de la lavandería (Módulo B #3): lo demás responde 422. */
const BOTONES: CodigoOperativo[] = ['recolectado', 'en_proceso', 'listo', 'en_entrega'];

/**
 * Cuántas fotos de lo que recolecta pide Recolectado, como las da el servidor con su configuración por omisión
 * (servidor/config/fotos.php; estados-E25).
 */
export const FOTOS_DE_LA_RECOLECCION = { minimo: 1, maximo: 5 } as const;

/** Los estados de la lista: el que espera respuesta y los aceptados que aún no llegan a Entregado. */
const ACTIVOS: CodigoOperativo[] = ['confirmado', 'aceptado', 'recolectado', 'en_proceso', 'listo', 'en_entrega'];

/** Lo que distingue a un pedido de otro en las pruebas. */
export interface DatosDelPedido {
  id_publico: string;
  folio: string;
  /** AAAA-MM-DD, el día de la recolección en la hora de la plaza. */
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  servicio: { codigo: string; nombre: string };
  /** Cuándo le llegó a la lavandería; por omisión, el mismo momento para todos. */
  confirmado_en?: string;
  /** Lo que la persona dijo que lleva (C-298 y C-299): sus prendas y los kilos que se esperan. Sin ello, nada. */
  lleva?: { prendas: { nombre: string; variante: string; piezas: number }[]; kilos: string | null };
  /** Cuándo dijo la lavandería, al aceptarlo, que estará lista la ropa (pedidos-lavanderia-E28). Sin ello, nada. */
  estara_lista?: { fecha: string; hora: string };
}

/** Un pedido nuevo de la mañana del jueves 3 de diciembre. */
export const NUEVO: DatosDelPedido = {
  id_publico: '01jd8x6m3v2c9q4w5e7r8t0yb1',
  folio: '7KQ2M9XA',
  fecha: '2026-12-03',
  hora_inicio: '11:00',
  hora_fin: '12:00',
  servicio: { codigo: 'estandar', nombre: 'Lavado estándar' },
};

/** Otro, del viernes 4 de diciembre, con otro servicio. */
export const OTRO: DatosDelPedido = {
  id_publico: '01jd8x6m3v2c9q4w5e7r8t0yb2',
  folio: '3HT8W2QZ',
  fecha: '2026-12-04',
  hora_inicio: '09:00',
  hora_fin: '10:00',
  servicio: { codigo: 'planchado', nombre: 'Planchado' },
};

/** Un tercero, que llega después (pedidos-lavanderia-E05). */
export const TERCERO: DatosDelPedido = {
  id_publico: '01jd8x6m3v2c9q4w5e7r8t0yb3',
  folio: '9PL4X7RB',
  fecha: '2026-12-05',
  hora_inicio: '16:00',
  hora_fin: '17:00',
  servicio: { codigo: 'seco', nombre: 'Lavado en seco' },
};

/** El cliente de los pedidos de prueba, como lo ve la lavandería desde que acepta (pedidos-lavanderia-E04). */
export const CLIENTE_DE_PRUEBA = { nombre: 'Ana de prueba', telefono: '6181234567' } as const;

/** La dirección de recogida de los pedidos de prueba, completa, con su punto (servidor/app/Pedidos/DatosParaAtenderElPedido.php). */
export const RECOGIDA_DE_PRUEBA = {
  alias: 'Casa',
  calle: 'Calle de prueba',
  numero_exterior: '10',
  numero_interior: null,
  colonia: 'Centro',
  codigo_postal: '34000',
  municipio: 'Durango',
  referencias: 'Portón gris',
  latitud: 24.0277,
  longitud: -104.6532,
} as const;

/** Los estados en que la lavandería ve al cliente y sus direcciones: desde que acepta hasta En proceso de entrega. */
const CON_LOS_DATOS_DEL_CLIENTE: CodigoOperativo[] = ['aceptado', 'recolectado', 'en_proceso', 'listo', 'en_entrega'];

/** Los estados en que el pedido se puede asignar a un repartidor (Pedido::ESTADOS_ACTIVOS_DEL_REPARTIDOR). */
const ASIGNABLES: CodigoOperativo[] = ['confirmado', 'aceptado', 'recolectado', 'en_proceso', 'listo', 'en_entrega'];

/** Quién reparte el pedido, como sale en "repartidor" (src/asignacion/api.ts). */
export interface RepartidorDelPedidoDePrueba {
  id_publico: string;
  nombre: string | null;
  asignacion: 'ofrecido' | 'aceptado' | 'rechazado';
  motivo: string | null;
}

/** Un repartidor de la lavandería, como sale en "repartidores" de GET …/repartidores. */
export interface RepartidorDeLaLavanderiaDePrueba {
  id_publico: string;
  nombre: string | null;
  tipo_vehiculo: string;
  lavanderia: string | null;
}

/** Uno de los suyos, como sale en "Mis repartidores" (repartidor-E51). */
export interface RepartidorPropioDePrueba {
  id_publico: string;
  nombre: string;
  telefono: string;
  tipo_vehiculo: string;
  estado: 'pendiente' | 'activo' | 'suspendido';
}

/** Los repartidores de la lavandería de prueba, ligados a ella (C-260). */
export const REPARTIDORES_DE_LA_LAVANDERIA: RepartidorDeLaLavanderiaDePrueba[] = [
  { id_publico: '01jd8x6m3v2c9q4w5e7r8t0rp1', nombre: 'Beto de prueba', tipo_vehiculo: 'Motocicleta', lavanderia: 'Lavandería de prueba del socio' },
  { id_publico: '01jd8x6m3v2c9q4w5e7r8t0rp2', nombre: 'Carla de prueba', tipo_vehiculo: 'Bicicleta', lavanderia: 'Lavandería de prueba del socio' },
];

/**
 * Qué días y horas puede poner la lavandería al aceptarlo, como los da el servidor: desde la hora en punto que sigue a la
 * recolección y hasta siete días después (servidor/app/Pedidos/HoraLista.php; pedidos-lavanderia-E26).
 */
function puedeEstarLista({ fecha, hora_fin: fin }: DatosDelPedido) {
  const hasta = new Date(`${fecha}T00:00:00Z`);
  hasta.setUTCDate(hasta.getUTCDate() + 7);
  return {
    desde: { fecha, hora: `${String(Number(fin.slice(0, 2)) + 1).padStart(2, '0')}:00` },
    hasta: hasta.toISOString().slice(0, 10),
  };
}

/**
 * El pedido en ese estado, como sale en todas las respuestas de la API de la lavandería. Recolectado lleva cuántas fotos
 * pide (estados-E25). Desde que la lavandería lo acepta y mientras lo atiende, el cliente y las dos direcciones
 * (pedidos-lavanderia-E04); y siempre quién lo reparte y si se le puede asignar uno (repartidor-E41 y E42).
 */
export function pedidoEn(
  codigo: CodigoOperativo,
  datos: DatosDelPedido,
  fotosDeLaRecoleccion: { minimo: number; maximo: number } = FOTOS_DE_LA_RECOLECCION,
  repartidor: RepartidorDelPedidoDePrueba | null = null,
) {
  const siguiente = SIGUIENTE[codigo];
  const fotos = siguiente === 'recolectado' ? { fotos: { ...fotosDeLaRecoleccion } } : {};
  const conDatos = CON_LOS_DATOS_DEL_CLIENTE.includes(codigo);
  return {
    id_publico: datos.id_publico,
    folio: datos.folio,
    confirmado_en: datos.confirmado_en ?? '2026-12-01T15:30:00Z',
    estado: { codigo, nombre: NOMBRES[codigo] },
    por_responder: codigo === 'confirmado',
    siguiente: siguiente ? { estado: siguiente, boton: NOMBRES[siguiente], ...fotos } : null,
    servicios: [
      {
        ...datos.servicio,
        unidad: { codigo: 'kg', nombre: 'kilo' },
        cantidad_estimada: datos.lleva?.kilos ?? null,
        cantidad_otras_prendas: null,
      },
    ],
    prendas: datos.lleva?.prendas ?? [],
    zona_horaria: 'America/Mexico_City',
    ventana: {
      inicio: `${datos.fecha}T${datos.hora_inicio}:00-06:00`,
      fin: `${datos.fecha}T${datos.hora_fin}:00-06:00`,
      fecha: datos.fecha,
      hora_inicio: datos.hora_inicio,
      hora_fin: datos.hora_fin,
    },
    estara_lista: datos.estara_lista
      ? { instante: `${datos.estara_lista.fecha}T${datos.estara_lista.hora}:00-06:00`, ...datos.estara_lista }
      : null,
    puede_estar_lista: codigo === 'confirmado' ? puedeEstarLista(datos) : null,
    repartidor: repartidor ? { ...repartidor } : null,
    asignable: ASIGNABLES.includes(codigo),
    cliente: conDatos ? { ...CLIENTE_DE_PRUEBA } : null,
    recogida: conDatos ? { ...RECOGIDA_DE_PRUEBA } : null,
    entrega: conDatos ? { ...RECOGIDA_DE_PRUEBA } : null,
    entrega_en_la_recogida: conDatos ? true : null,
  };
}

/**
 * Cuándo se entregó un pedido, como lo da GET /api/lavanderia/historial: el instante en UTC y su fecha en la hora de la
 * plaza (historial-de-la-lavanderia, design.md, "Contrato de la API").
 */
export interface Entrega {
  entregado_en: string;
  fecha: string;
  /** La que le dio el usuario a la lavandería por ese pedido (historial-lavanderia-E04); sin ella, null. */
  calificacion?: { estrellas: number; comentario: string | null } | null;
  /** Su monto (historial-lavanderia-E03); sin él, el de MONTO_DE_PRUEBA. */
  monto?: { lavado: string; porcentaje: string | null; comision: string; neto: string };
}

/** El monto de un pedido del historial de prueba: $99.00 de lavado con el 20 % de fábrica (C-258). Ficticio. */
export const MONTO_DE_PRUEBA = { lavado: '99.00', porcentaje: '20.00', comision: '19.80', neto: '79.20' };

/** Las estadísticas como las da GET /api/lavanderia/estadisticas; sin calificaciones, el promedio en null y 0. */
export interface EstadisticasDePrueba {
  pedidos_del_dia: number;
  pedidos_de_la_semana: number;
  calificacion_promedio?: number | null;
  numero_de_calificaciones?: number;
  ingreso_total?: string;
  comision_total?: string;
  ingreso_neto?: string;
}

/** Los municipios del territorio como los da GET /api/catalogos/municipios (direcciones-E17). Códigos de prueba. */
export const MUNICIPIOS = [
  { codigo: '05017', nombre: 'Matamoros', estado: { codigo: '05', nombre: 'Coahuila de Zaragoza' } },
  { codigo: '05035', nombre: 'Torreón', estado: { codigo: '05', nombre: 'Coahuila de Zaragoza' } },
  { codigo: '10005', nombre: 'Durango', estado: { codigo: '10', nombre: 'Durango' } },
];

/** Las colonias de dos códigos postales de prueba, cada una con su municipio (direcciones-E19). Otro no tiene. */
const COLONIAS: Record<string, { nombre: string; tipo: string; municipio: { codigo: string; nombre: string } }[]> = {
  '34000': [
    { nombre: 'Zona Centro', tipo: 'Colonia', municipio: { codigo: '10005', nombre: 'Durango' } },
    { nombre: 'Fraccionamiento de prueba', tipo: 'Fraccionamiento', municipio: { codigo: '10005', nombre: 'Durango' } },
  ],
  '27000': [{ nombre: 'Colonia de Torreón', tipo: 'Colonia', municipio: { codigo: '05035', nombre: 'Torreón' } }],
};

/** Una sugerencia de la calle y sus señas, como las da el servidor (direcciones-E21 y E22). */
export interface SugerenciaDePrueba {
  id_lugar: string;
  principal: string;
  secundario: string;
  senas: Record<string, unknown>;
}

/** Los nombres de los tipos de servicio del catálogo del servidor (tipos_servicio). */
const NOMBRES_DE_SERVICIO: Record<string, string> = {
  estandar: 'Lavado estándar',
  planchado: 'Lavado con planchado',
  seco: 'Lavado en seco',
};

/** Una ventana de una hora de la lavandería, como sale en la API: día del 1, el lunes, al 7, y horas de la plaza. */
export interface VentanaDelSocio {
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
}

/** Una foto como sale en la API: solo su URL firmada y cuándo vence. */
export interface FotoDelSocio {
  url: string;
  vence_en: string;
}

/** La lavandería del socio, como sale en todas las respuestas de /api/socio/lavanderias. */
export interface LavanderiaDelSocio {
  id_publico: string;
  nombre: string;
  descripcion: string | null;
  direccion: {
    calle: string;
    numero: string;
    colonia: string;
    codigo_postal: string;
    municipio: { codigo: string; nombre: string; estado: string } | null;
  };
  /** La principal: la primera de fotos. */
  foto: FotoDelSocio | null;
  fotos: FotoDelSocio[];
  maximo_de_fotos: number;
  servicios: { tipo: string; nombre: string; precio: string; unidad: { codigo: string; nombre: string } }[];
  ventanas: VentanaDelSocio[];
}

/** Una foto de prueba ya guardada, con su URL firmada. */
export function fotoGuardada(nombre: string): FotoDelSocio {
  return { url: `https://fotos.prueba.invalid/${nombre}.jpg?firma=1`, vence_en: '2026-12-03T18:00:00Z' };
}

/**
 * La lavandería ya registrada de la cuenta: en Durango, sin descripción, con la foto del registro, el lavado estándar a
 * 18.50 por kilo y los jueves de 10:00 a 11:00. Puede tener hasta cinco fotos, el máximo del servidor por omisión.
 */
export const LAVANDERIA_DEL_SOCIO: LavanderiaDelSocio = {
  id_publico: '01jd8x6m3v2c9q4w5e7r8t0la1',
  nombre: 'Lavandería de prueba del socio',
  descripcion: null,
  direccion: {
    calle: 'Calle de prueba',
    numero: '123',
    colonia: 'Centro',
    codigo_postal: '34000',
    municipio: { codigo: '10005', nombre: 'Durango', estado: 'Durango' },
  },
  foto: fotoGuardada('lavanderia'),
  fotos: [fotoGuardada('lavanderia')],
  maximo_de_fotos: 5,
  servicios: [{ tipo: 'estandar', nombre: 'Lavado estándar', precio: '18.50', unidad: { codigo: 'kg', nombre: 'kilo' } }],
  ventanas: [{ dia_semana: 4, hora_inicio: '10:00', hora_fin: '11:00' }],
};

/** El id_publico que el servidor simulado le da a la lavandería que se registra. */
export const ID_DE_LA_REGISTRADA = '01jd8x6m3v2c9q4w5e7r8t0la2';

/** Una copia que la prueba puede cambiar sin tocar la de las demás. */
export function copia<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}

export function respuesta(status: number, cuerpo?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (cuerpo === undefined) {
        throw new SyntaxError('Respuesta sin cuerpo');
      }
      return cuerpo;
    },
  };
}

export interface Peticion {
  metodo: string;
  ruta: string;
  /**
   * El cuerpo leído: el JSON, o los campos del formulario multipart ya anidados como los lee Laravel
   * ("direccion[calle]" queda en direccion.calle y "servicios[0][tipo]" en servicios[0].tipo), leído como lo manda el
   * teléfono (__tests__/apoyo/formulario.ts): un archivo, con su nombre, su tipo y su contenido.
   */
  cuerpo: unknown;
  /** Si el cuerpo fue un formulario multipart (FormData), como el registro con su foto. */
  multipart: boolean;
  autorizacion: string | null;
}

/**
 * Lo que una prueba pone en lugar de la respuesta normal: si devuelve algo, el servidor contesta eso (una respuesta,
 * una promesa que la prueba suelta cuando quiere, o lanza un error de red); si devuelve undefined, contesta lo normal.
 */
export type Interceptor = (peticion: Peticion) => unknown;

const RUTA_DEL_SOCIO = '/socio/lavanderias';

/** Un día de asueto de la lavandería, como lo da GET /api/socio/lavanderias/{id}/asuetos (agenda-E14). */
export interface AsuetoDePrueba {
  fecha: string;
  nombre: string;
  abre: boolean;
}

/** Los próximos días de asueto de la lavandería de prueba, todos cerrados por omisión (agenda-E14). */
export const ASUETOS_DE_PRUEBA: AsuetoDePrueba[] = [
  { fecha: '2026-12-25', nombre: 'Navidad', abre: false },
  { fecha: '2027-01-01', nombre: 'Año Nuevo', abre: false },
  { fecha: '2027-02-01', nombre: 'Día de la Constitución', abre: false },
];

/** El ancho de la ventana de un celular y el de una tableta en vertical, en dp (C-314 y C-318). */
export const ANCHO_DE_CELULAR = 390;
export const ANCHO_DE_TABLETA = 800;

// La ventana de Jest, antes de que las pruebas de la lavandería la cambien: 750 de ancho.
const VENTANA_ORIGINAL = Dimensions.get('window');

/**
 * Pone la ventana de ese ancho, como la de un celular o la de una tableta en vertical. Se llama antes de abrir la app:
 * las pantallas leen el ancho al dibujarse.
 */
export function ponerElAnchoDeLaPantalla(ancho: number): void {
  const ventana = { ...VENTANA_ORIGINAL, width: ancho, height: ancho === ANCHO_DE_TABLETA ? 1280 : 844 };
  Dimensions.set({ window: ventana, screen: ventana });
}

/** El servidor simulado, con los pedidos y la lavandería de la cuenta, y lo que la app le pidió. */
export class ServidorDeLaLavanderia {
  /** La cuenta de la sesión: la de la lavandería, salvo que la prueba diga otra. */
  cuenta: Cuenta = CUENTAS.lavanderia;
  interceptar: Interceptor | null = null;
  /** Las lavanderías de la cuenta (GET /api/socio/lavanderias): por omisión, la suya ya registrada. */
  lavanderias: LavanderiaDelSocio[] = [copia(LAVANDERIA_DEL_SOCIO)];
  /** Lo que da GET /api/lavanderia/estadisticas. */
  estadisticas: EstadisticasDePrueba = { pedidos_del_dia: 0, pedidos_de_la_semana: 0 };
  /** Los repartidores de la lavandería, los que da GET /api/lavanderia/pedidos/{id}/repartidores (repartidor-E41). */
  repartidores: RepartidorDeLaLavanderiaDePrueba[] = copia(REPARTIDORES_DE_LA_LAVANDERIA);
  /** Los que da GET /api/socio/lavanderias/{id}/repartidores, con su estado (repartidor-E51). */
  misRepartidores: RepartidorPropioDePrueba[] = [];
  /** Quién reparte cada pedido, por su id_publico. */
  readonly asignaciones = new Map<string, RepartidorDelPedidoDePrueba>();
  /** Lo que sugiere el servidor mientras se escribe la calle del negocio (alta-lavanderias-E42): por omisión, nada. */
  sugerencias: SugerenciaDePrueba[] = [];
  /** Los días de asueto de su lavandería (agenda-E14 a E16). */
  asuetos: AsuetoDePrueba[] = copia(ASUETOS_DE_PRUEBA);
  /** Cuántos pedidos activos tiene con recolección cada día: cerrar ese día responde 409 (agenda-E16). */
  readonly pedidosDelDia = new Map<string, number>();
  readonly fetch: jest.Mock;
  private readonly estados = new Map<string, { codigo: CodigoOperativo; datos: DatosDelPedido }>();
  private readonly entregas = new Map<string, Entrega>();
  /** Cuántas fotos de la recolección guardó el servidor de cada pedido (estados-E25). */
  private readonly fotos = new Map<string, number>();

  constructor(private readonly base: string) {
    this.fetch = jest.fn((url: string, opciones: RequestInit = {}) => this.contestar(url, opciones));
  }

  /** Pone un pedido de la lavandería en ese estado; la lista los da en el orden en que se pusieron. */
  poner(codigo: CodigoOperativo, datos: DatosDelPedido): void {
    this.estados.set(datos.id_publico, { codigo, datos });
  }

  /** Pone un pedido de la lavandería en Entregado, con el momento de su entrega (historial-lavanderia-E01). */
  entregar(datos: DatosDelPedido, entrega: Entrega): void {
    this.poner('entregado', datos);
    this.entregas.set(datos.id_publico, entrega);
  }

  /** El estado del pedido en el servidor. */
  estadoDe(datos: DatosDelPedido): CodigoOperativo | undefined {
    return this.estados.get(datos.id_publico)?.codigo;
  }

  /** Cuántas fotos de la recolección guardó el servidor del pedido: 0 si ninguna. */
  fotosDe(datos: DatosDelPedido): number {
    return this.fotos.get(datos.id_publico) ?? 0;
  }

  /** Lo que la app pidió, en orden. */
  peticiones(): Peticion[] {
    return this.fetch.mock.calls.map(([url, opciones]: [string, RequestInit | undefined]) =>
      leer(this.base, url, opciones),
    );
  }

  /** Cuántas veces la app pidió la lista de pedidos. */
  consultasDeLaLista(): number {
    return this.peticiones().filter(({ metodo, ruta }) => metodo === 'GET' && ruta === '/lavanderia/pedidos').length;
  }

  /** Las acciones que la app mandó: "POST /lavanderia/pedidos/<id>/aceptar" y sus cuerpos. */
  acciones(): { ruta: string; cuerpo: unknown }[] {
    return this.peticiones()
      .filter(({ metodo, ruta }) => metodo === 'POST' && ruta.startsWith('/lavanderia/pedidos/'))
      .map(({ ruta, cuerpo }) => ({ ruta, cuerpo }));
  }

  /** Lo que la app mandó al unir una lavandería (alta-lavanderias-E40). */
  registrosDelSocio(): unknown[] {
    return this.peticiones()
      .filter(({ metodo, ruta }) => metodo === 'POST' && ruta === '/socio/registro')
      .map(({ cuerpo }) => cuerpo);
  }

  /** Lo que la app mandó a la lavandería de la cuenta: el registro y sus cambios, con su método y su cuerpo. */
  envios(): Pick<Peticion, 'metodo' | 'ruta' | 'cuerpo' | 'multipart'>[] {
    return this.peticiones()
      .filter(({ metodo, ruta }) => metodo !== 'GET' && ruta.startsWith(RUTA_DEL_SOCIO))
      .map(({ metodo, ruta, cuerpo, multipart }) => ({ metodo, ruta, cuerpo, multipart }));
  }

  private async contestar(url: string, opciones: RequestInit) {
    const peticion = await recibir(this.base, url, opciones);
    const interceptada = this.interceptar?.(peticion);
    if (interceptada !== undefined) {
      return interceptada;
    }
    const { metodo, ruta, cuerpo, autorizacion } = peticion;
    // Pública: quien une su lavandería crea su cuenta y abre su sesión (alta-lavanderias-E40).
    if (metodo === 'POST' && ruta === '/socio/registro') {
      return respuesta(201, { token: TOKEN, usuario: this.cuenta });
    }
    if (metodo === 'POST' && ruta === '/sesion') {
      return respuesta(200, { token: TOKEN, usuario: this.cuenta });
    }
    if (autorizacion !== `Bearer ${TOKEN}`) {
      return respuesta(401, { message: 'Unauthenticated.' });
    }
    // Como el servidor real: la cuenta y el cierre de la sesión son de los cuatro roles de la app, también de la
    // administración (registro-E33; administracion-app-E02 y E04).
    if (metodo === 'GET' && ruta === '/cuenta') {
      return usaLaApp(this.cuenta)
        ? respuesta(200, { usuario: this.cuenta })
        : respuesta(403, { message: 'Esta cuenta no tiene acceso.' });
    }
    if (metodo === 'DELETE' && ruta === '/sesion') {
      return usaLaApp(this.cuenta) ? respuesta(204) : respuesta(403, { message: 'Esta cuenta no tiene acceso.' });
    }
    // La pantalla principal del usuario, a donde entra una cuenta de usuario.
    if (metodo === 'GET' && ruta.startsWith('/lavanderias/cercanas')) {
      return respuesta(200, { lavanderias: [] });
    }
    // El catálogo del territorio para la dirección (direcciones-E17).
    if (metodo === 'GET' && ruta === '/catalogos/municipios') {
      return respuesta(200, { municipios: MUNICIPIOS });
    }
    if (this.cuenta.rol !== 'lavanderia') {
      return respuesta(403, { message: 'Esta cuenta no tiene acceso.' });
    }
    // La ayuda para la dirección del negocio (alta-lavanderias-E42 y E43).
    const deColonias = /^\/codigos-postales\/(\d{5})\/colonias$/.exec(ruta);
    if (metodo === 'GET' && deColonias) {
      return respuesta(200, { codigo_postal: deColonias[1], colonias: COLONIAS[deColonias[1]] ?? [] });
    }
    if (metodo === 'GET' && ruta.startsWith('/direcciones/sugerencias/elegida?')) {
      const id = new URLSearchParams(ruta.split('?')[1]).get('id_lugar');
      return respuesta(200, { sugerencia: this.sugerencias.find(({ id_lugar }) => id_lugar === id)?.senas ?? {} });
    }
    if (metodo === 'GET' && ruta.startsWith('/direcciones/sugerencias?')) {
      return respuesta(200, {
        activo: true,
        fuente: 'openstreetmap',
        sugerencias: this.sugerencias.map(({ id_lugar, principal, secundario }) => ({ id_lugar, principal, secundario })),
      });
    }
    if (ruta.startsWith(RUTA_DEL_SOCIO)) {
      return this.lavanderiaDelSocio(metodo, ruta, cuerpo);
    }
    if (metodo === 'GET' && ruta === '/lavanderia/pedidos') {
      const activos = [...this.estados.values()].filter(({ codigo }) => ACTIVOS.includes(codigo));
      return respuesta(200, { pedidos: activos.map(({ codigo, datos }) => this.comoSale(codigo, datos)) });
    }
    // Los que rechazó y los que su dueño canceló, del último al primero (pedidos-lavanderia-E22).
    if (metodo === 'GET' && ruta === '/lavanderia/pedidos/cerrados') {
      const cerrados = [...this.estados.values()].filter(({ codigo }) => codigo === 'rechazado' || codigo === 'cancelado');
      return respuesta(200, { pedidos: cerrados.reverse().map(({ codigo, datos }) => this.comoSale(codigo, datos)) });
    }
    if (metodo === 'GET' && ruta === '/lavanderia/historial') {
      return respuesta(200, { pedidos: this.historial() });
    }
    if (metodo === 'GET' && ruta === '/lavanderia/estadisticas') {
      return respuesta(200, {
        calificacion_promedio: null,
        numero_de_calificaciones: 0,
        ingreso_total: '0.00',
        comision_total: '0.00',
        ingreso_neto: '0.00',
        ...this.estadisticas,
      });
    }
    const partes = /^\/lavanderia\/pedidos\/([^/]+)(?:\/(aceptar|rechazar|estado|repartidores|asignacion))?$/.exec(ruta);
    const guardado = partes ? this.estados.get(partes[1]) : undefined;
    if (!partes || !guardado) {
      throw new Error(`El servidor falso no esperaba ${metodo} ${ruta}`);
    }
    const accion = partes[2];
    if (metodo === 'GET' && accion === undefined) {
      return respuesta(200, { pedido: this.comoSale(guardado.codigo, guardado.datos) });
    }
    if (metodo === 'GET' && accion === 'repartidores') {
      return respuesta(200, { pedido: this.comoSale(guardado.codigo, guardado.datos), repartidores: copia(this.repartidores) });
    }
    if (metodo === 'POST' && accion === 'asignacion') {
      return this.asignar(guardado, cuerpo);
    }
    if (metodo !== 'POST' || accion === undefined) {
      throw new Error(`El servidor falso no esperaba ${metodo} ${ruta}`);
    }
    return this.responder(accion, guardado, cuerpo);
  }

  /** Quién reparte el pedido en el servidor; null si nunca se asignó. */
  repartidorDe(datos: DatosDelPedido): RepartidorDelPedidoDePrueba | null {
    return this.asignaciones.get(datos.id_publico) ?? null;
  }

  /** El pedido como sale, con quién lo reparte. */
  private comoSale(codigo: CodigoOperativo, datos: DatosDelPedido) {
    return pedidoEn(codigo, datos, FOTOS_DE_LA_RECOLECCION, this.repartidorDe(datos));
  }

  // POST …/asignacion (servidor/app/Http/Controllers/Api/AsignacionDeLaLavanderiaController.php): 422 si no es uno de
  // sus repartidores, 409 si el pedido ya no se asigna; si no, queda ofrecido a él.
  private asignar(guardado: { codigo: CodigoOperativo; datos: DatosDelPedido }, cuerpo: unknown) {
    const id = esObjeto(cuerpo) ? cuerpo.repartidor : undefined;
    const elegido = this.repartidores.find((repartidor) => repartidor.id_publico === id);
    if (!elegido) {
      return error422('repartidor', 'Ese repartidor no se puede asignar a este pedido. Elige otro de la lista.');
    }
    if (!ASIGNABLES.includes(guardado.codigo)) {
      return respuesta(409, { message: 'El pedido ya no se puede asignar.' });
    }
    const actual = this.asignaciones.get(guardado.datos.id_publico);
    if (!actual || actual.id_publico !== elegido.id_publico || actual.asignacion === 'rechazado') {
      this.asignaciones.set(guardado.datos.id_publico, {
        id_publico: elegido.id_publico,
        nombre: elegido.nombre,
        asignacion: 'ofrecido',
        motivo: null,
      });
    }
    return respuesta(200, { pedido: this.comoSale(guardado.codigo, guardado.datos) });
  }

  // Solo los Entregados, de la entrega más reciente a la más antigua (historial-lavanderia-E01).
  private historial() {
    return [...this.estados.values()]
      .filter(({ codigo, datos }) => codigo === 'entregado' && this.entregas.has(datos.id_publico))
      .map(({ datos }) => ({
        id_publico: datos.id_publico,
        folio: datos.folio,
        calificacion: null,
        monto: MONTO_DE_PRUEBA,
        ...this.entregas.get(datos.id_publico)!,
      }))
      .sort((una, otra) => otra.entregado_en.localeCompare(una.entregado_en));
  }

  private responder(
    accion: string,
    guardado: { codigo: CodigoOperativo; datos: DatosDelPedido },
    cuerpo: unknown,
  ) {
    const comoEsta = this.comoSale(guardado.codigo, guardado.datos);
    if (accion === 'rechazar') {
      const motivo = esObjeto(cuerpo) && typeof cuerpo.motivo === 'string' ? cuerpo.motivo.trim() : '';
      if (motivo === '') {
        return respuesta(422, {
          message: 'Escribe el motivo del rechazo.',
          errors: { motivo: ['Escribe el motivo del rechazo.'] },
        });
      }
    }
    // El día y la hora en que estará lista la ropa, obligatorios (servidor/app/Http/Requests/AceptarPedidoRequest.php).
    const { fecha, hora } = esObjeto(cuerpo) ? cuerpo : {};
    if (accion === 'aceptar' && (typeof fecha !== 'string' || typeof hora !== 'string')) {
      return error422('hora', 'Elige el día y la hora en que estará lista la ropa.');
    }
    if (accion === 'estado') {
      const estado = esObjeto(cuerpo) ? cuerpo.estado : undefined;
      if (!BOTONES.includes(estado as CodigoOperativo)) {
        return respuesta(422, {
          message: 'Ese no es un botón de la lavandería.',
          errors: { estado: ['Ese no es un botón de la lavandería.'] },
        });
      }
      // Las fotos de la recolección, de una al máximo, siempre con Recolectado y solo con él
      // (servidor/app/Http/Requests/MarcarPedidoRequest.php; estados-E26). Se validan antes de buscar el pedido.
      const fotos = esObjeto(cuerpo) ? cuerpo.fotos : undefined;
      if (fotos !== undefined && estado !== 'recolectado') {
        return error422('fotos', 'Las fotos de la recolección se toman al marcar Recolectado.');
      }
      if (estado === 'recolectado' && (!Array.isArray(fotos) || fotos.length === 0 || !fotos.every(esObjeto))) {
        return error422('fotos', 'Toma al menos una foto de lo que recolectas.');
      }
      if (Array.isArray(fotos) && fotos.length > FOTOS_DE_LA_RECOLECCION.maximo) {
        return error422('fotos', `Puedes mandar hasta ${FOTOS_DE_LA_RECOLECCION.maximo} fotos de lo que recolectas.`);
      }
      if (estado !== SIGUIENTE[guardado.codigo]) {
        return respuesta(409, { message: 'Ese no es el paso siguiente del pedido.', pedido: comoEsta });
      }
      guardado.codigo = estado as CodigoOperativo;
      // Una evidencia por foto, en el mismo cambio (estados-E25). La respuesta de la lavandería no las trae.
      if (Array.isArray(fotos)) {
        this.fotos.set(guardado.datos.id_publico, fotos.length);
      }
      return respuesta(200, { pedido: this.comoSale(guardado.codigo, guardado.datos) });
    }
    if (guardado.codigo !== 'confirmado') {
      return respuesta(409, { message: 'El pedido ya fue respondido.', pedido: comoEsta });
    }
    guardado.codigo = accion === 'aceptar' ? 'aceptado' : 'rechazado';
    if (accion === 'aceptar') {
      guardado.datos = { ...guardado.datos, estara_lista: { fecha: String(fecha), hora: String(hora) } };
    }
    return respuesta(200, { pedido: this.comoSale(guardado.codigo, guardado.datos) });
  }

  // /api/socio/lavanderias (alta-de-lavanderias, design.md, "El contrato de la API"). Las validaciones las prueba el
  // servidor; aquí, cada prueba pone con interceptar el 422 que necesita.
  private lavanderiaDelSocio(metodo: string, ruta: string, cuerpo: unknown) {
    if (ruta === RUTA_DEL_SOCIO) {
      if (metodo === 'GET') {
        return respuesta(200, { lavanderias: this.lavanderias });
      }
      if (metodo === 'POST') {
        return this.registrar(esObjeto(cuerpo) ? cuerpo : {});
      }
    }
    const [id, seccion, fecha] = ruta.slice(RUTA_DEL_SOCIO.length + 1).split('/');
    const propia = this.lavanderias.find((lavanderia) => lavanderia.id_publico === id);
    if (!propia) {
      return respuesta(404, { message: 'No existe la lavandería.' });
    }
    if (seccion === 'asuetos') {
      return this.asuetosDeLaLavanderia(metodo, fecha, cuerpo);
    }
    if (seccion === 'repartidores') {
      return this.repartidoresDelSocio(metodo, cuerpo);
    }
    // Con foto, la edición llega por POST con _method=PATCH, porque PHP solo lee los archivos de un POST.
    const edicion = metodo === 'PATCH' || (metodo === 'POST' && esObjeto(cuerpo) && cuerpo._method === 'PATCH');
    if (metodo === 'GET') {
      return respuesta(200, { lavanderia: propia });
    }
    if (!edicion || !esObjeto(cuerpo)) {
      throw new Error(`El servidor falso no esperaba ${metodo} ${ruta}`);
    }
    aplicar(propia, cuerpo);
    return respuesta(200, { lavanderia: propia });
  }

  // /api/socio/lavanderias/{id}/repartidores (servidor/app/Http/Controllers/Api/RepartidoresDeLaLavanderiaController.php):
  // la lista, y el registro de uno, que queda pendiente.
  private repartidoresDelSocio(metodo: string, cuerpo: unknown) {
    if (metodo === 'GET') {
      return respuesta(200, { repartidores: copia(this.misRepartidores) });
    }
    if (metodo !== 'POST' || !esObjeto(cuerpo)) {
      throw new Error(`El servidor falso no esperaba ${metodo} …/repartidores`);
    }
    const nuevo: RepartidorPropioDePrueba = {
      id_publico: '01jd8x6m3v2c9q4w5e7r8t0rp9',
      nombre: String(cuerpo.nombre),
      telefono: String(cuerpo.telefono),
      tipo_vehiculo: String(cuerpo.tipo_vehiculo),
      estado: 'pendiente',
    };
    this.misRepartidores.push(nuevo);
    return respuesta(201, { repartidor: copia(nuevo) });
  }

  // /api/socio/lavanderias/{id}/asuetos (servidor/app/Http/Controllers/Api/AsuetosDeLaLavanderiaController.php): la
  // lista de hoy en adelante y abrir o cerrar un día, con sus 422 y el 409 de cerrar un día con pedidos.
  private asuetosDeLaLavanderia(metodo: string, fecha: string | undefined, cuerpo: unknown) {
    if (metodo === 'GET' && fecha === undefined) {
      return respuesta(200, { zona_horaria: 'America/Mexico_City', asuetos: copia(this.asuetos) });
    }
    if (metodo !== 'PUT' || fecha === undefined) {
      throw new Error(`El servidor falso no esperaba ${metodo} …/asuetos`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return error422('fecha', 'La fecha va como AAAA-MM-DD.');
    }
    const abre = esObjeto(cuerpo) ? cuerpo.abre : undefined;
    if (typeof abre !== 'boolean') {
      return error422('abre', 'Di si abres ese día.');
    }
    const asueto = this.asuetos.find((dia) => dia.fecha === fecha);
    if (!asueto) {
      return error422('fecha', 'Ese día no es de asueto.');
    }
    const pedidos = this.pedidosDelDia.get(fecha) ?? 0;
    if (!abre && asueto.abre && pedidos > 0) {
      return respuesta(409, {
        message: `No se puede cerrar: ya tienes ${pedidos} pedido(s) con recolección ese día.`,
        pedidos,
      });
    }
    asueto.abre = abre;
    return respuesta(200, { asueto: copia(asueto) });
  }

  private registrar(cuerpo: Record<string, unknown>) {
    if (this.lavanderias.length > 0) {
      return respuesta(409, { message: 'Esta cuenta ya tiene una lavandería registrada.' });
    }
    const nueva: LavanderiaDelSocio = {
      id_publico: ID_DE_LA_REGISTRADA,
      nombre: '',
      descripcion: null,
      direccion: { calle: '', numero: '', colonia: '', codigo_postal: '', municipio: null },
      foto: null,
      fotos: [],
      maximo_de_fotos: LAVANDERIA_DEL_SOCIO.maximo_de_fotos,
      servicios: [],
      ventanas: [],
    };
    aplicar(nueva, cuerpo);
    this.lavanderias = [nueva];
    return respuesta(201, { lavanderia: nueva });
  }
}

// La foto nueva que subió la app, con su URL firmada.
function fotoSubida(archivo: ArchivoDelFormulario): FotoDelSocio {
  return { url: `https://fotos.prueba.invalid/${encodeURIComponent(archivo.contenido)}?firma=2`, vence_en: '2026-12-03T19:00:00Z' };
}

// Pone en la lavandería lo que llegó, como lo guardaría el servidor: el municipio con su nombre, la foto con su URL
// firmada, la descripción vacía como ninguna, la lista de fotos en su orden (cada una que ya tiene por su lugar en la
// lista anterior, cada nueva con su URL), cada servicio con su nombre y su unidad, y los días como números.
function aplicar(lavanderia: LavanderiaDelSocio, cuerpo: Record<string, unknown>) {
  if (typeof cuerpo.nombre === 'string') {
    lavanderia.nombre = cuerpo.nombre;
  }
  if (typeof cuerpo.descripcion === 'string') {
    lavanderia.descripcion = cuerpo.descripcion.trim() === '' ? null : cuerpo.descripcion;
  }
  if (Array.isArray(cuerpo.fotos)) {
    const anteriores = lavanderia.fotos;
    lavanderia.fotos = (cuerpo.fotos as unknown[]).map((foto) =>
      esObjeto(foto) ? fotoSubida(foto as unknown as ArchivoDelFormulario) : anteriores[Number(foto)],
    );
    lavanderia.foto = lavanderia.fotos[0] ?? null;
  }
  if (esObjeto(cuerpo.direccion)) {
    const direccion = cuerpo.direccion as Record<string, string>;
    const municipio = MUNICIPIOS.find(({ codigo }) => codigo === direccion.municipio);
    lavanderia.direccion = {
      calle: direccion.calle,
      numero: direccion.numero,
      colonia: direccion.colonia,
      codigo_postal: direccion.codigo_postal,
      municipio: municipio ? { codigo: municipio.codigo, nombre: municipio.nombre, estado: municipio.estado.nombre } : null,
    };
  }
  if (esObjeto(cuerpo.foto)) {
    // La foto sola es la principal: reemplaza a la primera de la lista.
    lavanderia.foto = fotoSubida(cuerpo.foto as unknown as ArchivoDelFormulario);
    lavanderia.fotos = [lavanderia.foto, ...lavanderia.fotos.slice(1)];
  }
  if (Array.isArray(cuerpo.servicios)) {
    lavanderia.servicios = (cuerpo.servicios as { tipo: string; precio: string }[]).map(({ tipo, precio }) => ({
      tipo,
      nombre: NOMBRES_DE_SERVICIO[tipo] ?? tipo,
      precio: Number(precio).toFixed(2),
      unidad: { codigo: 'kg', nombre: 'kilo' },
    }));
  }
  if (Array.isArray(cuerpo.ventanas)) {
    lavanderia.ventanas = (cuerpo.ventanas as { dia_semana: string | number; hora_inicio: string; hora_fin: string }[])
      .map(({ dia_semana, hora_inicio, hora_fin }) => ({ dia_semana: Number(dia_semana), hora_inicio, hora_fin }))
      .sort((una, otra) => una.dia_semana - otra.dia_semana || una.hora_inicio.localeCompare(otra.hora_inicio));
  }
}

// Un 422 de un campo, como los de Laravel.
function error422(campo: string, mensaje: string) {
  return respuesta(422, { message: mensaje, errors: { [campo]: [mensaje] } });
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null;
}

// Los campos del formulario anidados como los lee Laravel: "servicios[0][tipo]" queda en servicios[0].tipo.
function anidar(partes: ParteDelFormulario[]): Record<string, unknown> {
  const raiz: Record<string, unknown> = {};
  for (const parte of partes) {
    const valor = 'texto' in parte ? parte.texto : parte.archivo;
    const claves = parte.campo.replace(/\]/g, '').split('[');
    let nodo: Record<string, unknown> = raiz;
    claves.forEach((clave, indice) => {
      if (indice === claves.length - 1) {
        nodo[clave] = valor;
        return;
      }
      if (nodo[clave] === undefined) {
        nodo[clave] = /^\d+$/.test(claves[indice + 1]) ? [] : {};
      }
      nodo = nodo[clave] as Record<string, unknown>;
    });
  }
  return raiz;
}

/**
 * La petición que hizo la app, leída como la lee el servidor: su método, su ruta sin la dirección base, su cuerpo (el
 * JSON o los campos del formulario multipart ya anidados), si fue multipart y su autorización. Un formulario se lee al
 * recibirlo (recibir()); antes, su cuerpo queda sin leer. La usa también el servidor simulado del repartidor
 * (__tests__/apoyo/repartidor.ts).
 */
export function leer(base: string, url: string, opciones: RequestInit = {}): Peticion {
  const cabeceras = (opciones.headers ?? {}) as Record<string, string>;
  const multipart = esFormulario(opciones.body);
  let cuerpo: unknown;
  if (typeof opciones.body === 'string') {
    cuerpo = JSON.parse(opciones.body);
  } else if (esFormulario(opciones.body)) {
    const partes = partesLeidas(opciones.body);
    cuerpo = partes ? anidar(partes) : undefined;
  }
  return {
    metodo: opciones.method ?? 'GET',
    ruta: url.slice(base.length),
    cuerpo,
    multipart,
    autorizacion: cabeceras.Authorization ?? null,
  };
}

/**
 * La petición al llegar al servidor: un formulario multipart se lee como lo manda el teléfono, con expo/fetch
 * (__tests__/apoyo/formulario.ts). Si el teléfono no lo sabe mandar, falla como la petición en el teléfono, y la app
 * dice que no hubo conexión.
 */
export async function recibir(base: string, url: string, opciones: RequestInit = {}): Promise<Peticion> {
  if (esFormulario(opciones.body)) {
    await leerFormulario(opciones.body);
  }
  return leer(base, url, opciones);
}

// Las simulaciones de __mocks__/, la misma instancia que importa la app.
const almacen = SecureStore as unknown as { __vaciar(): void };
const gps = Location as unknown as { __reiniciar(): void };
const camara = ImagePicker as unknown as { __reiniciar(): void };
const manipulador = ImageManipulator as unknown as { __reiniciar(): void };

/** Un servidor simulado de las pruebas: su fetch es el que la app usa durante la prueba. */
export interface ServidorSimulado {
  readonly fetch: jest.Mock;
}

/**
 * Prepara cada prueba del archivo con la app recién abierta en esta instalación y el servidor simulado que da crear()
 * en la dirección base, y deja todo como estaba al terminar. Devuelve el servidor de la prueba en curso. Lo usan el de
 * la lavandería y el de la administración (__tests__/apoyo/administracion.ts).
 */
export function usarElServidorSimulado<Servidor extends ServidorSimulado>(
  nombre: string,
  crear: (base: string) => Servidor,
): () => Servidor {
  const base = `http://api.prueba.invalid/${nombre}`;
  const direccionOriginal = process.env.EXPO_PUBLIC_API_URL;
  const nombreOriginal = process.env.EXPO_PUBLIC_NOMBRE_APP;
  const fetchOriginal = global.fetch;
  const formDataOriginal = global.FormData;
  let servidor: Servidor;

  beforeEach(() => {
    almacen.__vaciar();
    gps.__reiniciar();
    camara.__reiniciar();
    manipulador.__reiniciar();
    // La lista de municipios se pide una vez por sesión de la app: cada prueba abre la app de nuevo.
    olvidarMunicipios();
    process.env.EXPO_PUBLIC_API_URL = base;
    // El inicio de sesión muestra el nombre de la app, que sale de la configuración (base-E09).
    process.env.EXPO_PUBLIC_NOMBRE_APP = `Nombre de prueba ${nombre}`;
    servidor = crear(base);
    global.fetch = servidor.fetch as unknown as typeof fetch;
    // El FormData del teléfono: en Jest, el global es el de Node.
    global.FormData = FormDataDelTelefono;
    // El selector anuncia la elección al lector de pantalla; en Jest no hay lector.
    jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation(() => {});
  });

  afterEach(() => {
    for (const [variable, original] of [
      ['EXPO_PUBLIC_API_URL', direccionOriginal],
      ['EXPO_PUBLIC_NOMBRE_APP', nombreOriginal],
    ] as const) {
      if (original === undefined) {
        delete process.env[variable];
      } else {
        process.env[variable] = original;
      }
    }
    global.fetch = fetchOriginal;
    global.FormData = formDataOriginal;
    jest.restoreAllMocks();
  });

  return () => servidor;
}

/**
 * Prepara cada prueba del archivo con la app recién abierta en esta instalación y el servidor simulado de la lavandería
 * en la dirección base. Devuelve el servidor de la prueba en curso.
 */
export function usarElServidorDeLaLavanderia(nombre: string): () => ServidorDeLaLavanderia {
  const servidor = usarElServidorSimulado(nombre, (base) => new ServidorDeLaLavanderia(base));
  // Las pantallas del Módulo B se acomodan al ancho (C-314): cada prueba empieza en un celular, salvo que diga otra cosa.
  beforeEach(() => ponerElAnchoDeLaPantalla(ANCHO_DE_CELULAR));
  afterEach(() => Dimensions.set({ window: VENTANA_ORIGINAL, screen: VENTANA_ORIGINAL }));
  // Aceptar y los botones piden su confirmación (estados-E27 y pedidos-lavanderia-E19): la persona confirma, salvo que
  // la prueba diga otra cosa.
  usarLosDialogosDeLosPedidos();
  return servidor;
}

/**
 * Deja el teléfono, en esa plataforma, como el de una cuenta que ya entró antes en esta instalación: vio la bienvenida
 * y tiene su token guardado, el de la lavandería si la prueba no dice otro.
 */
export async function prepararElTelefonoConSesion(plataforma: Plataforma, token = TOKEN): Promise<void> {
  jest.replaceProperty(Platform, 'OS', plataforma);
  await comprobarInstalacion();
  await marcarBienvenidaVista();
  await guardarToken(token);
}

/**
 * Abre la app como al tocar su ícono, en esa plataforma, con la sesión guardada de una cuenta que ya entró antes en
 * esta instalación (vio la bienvenida y tiene su token). La cuenta es la del servidor: la de la lavandería, si la
 * prueba no dice otra.
 */
export async function abrirLaAppConSesion(plataforma: Plataforma, ruta = '/', token = TOKEN): Promise<void> {
  await prepararElTelefonoConSesion(plataforma, token);
  await renderRouter(APP, { initialUrl: ruta });
}

/**
 * Abre la app sin sesión, ya vista la bienvenida: llega al inicio de sesión (bienvenida-E04), o a la ruta que diga la
 * prueba, como el registro del repartidor, que todavía no tiene entrada desde la app (DD-053).
 */
export async function abrirLaAppSinSesion(plataforma: Plataforma, ruta = '/'): Promise<void> {
  jest.replaceProperty(Platform, 'OS', plataforma);
  await comprobarInstalacion();
  await marcarBienvenidaVista();
  await renderRouter(APP, { initialUrl: ruta });
}
