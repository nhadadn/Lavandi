// Apoyo de las pruebas del Módulo D en la app, lo que ve y hace la administración
// (openspec/changes/administracion-en-la-app; ADR-0022). No es una prueba: Jest no lo corre como tal
// (testPathIgnorePatterns en package.json). Abre la app real, con las rutas de movil/app/ (ADR-0017), y simula el
// servidor con el contrato de la sesión de design.md, sección 2. La preparación de cada prueba, la apertura de la app,
// las respuestas y la lectura de las peticiones son las del apoyo del Módulo B (__tests__/apoyo/lavanderia.ts).
//
// Lo que responde por su cuenta es la sesión, como el servidor real después de la tarea 1.3:
// - POST /sesion: 200 con el token y la cuenta (administracion-app-E01);
// - POST /sesion/google: 422 en id_token a la cuenta de administración, sin token (administracion-app-E08);
// - GET /cuenta: 200 con la cuenta y su rol;
// - DELETE /sesion: 204, y el token queda revocado (administracion-app-E04);
// - GET /catalogos/municipios: 200 con los municipios del territorio, que la edición de la lavandería ofrece para
//   elegir: el catálogo de municipios es de los cuatro roles (adenda del 2026-11-26 de ADR-0022, decisión 6;
//   administracion-app-E14);
// - 401 a todo con un token que no es el de la sesión, con uno revocado o después de vencerLaSesion()
//   (administracion-app-E05);
// - 403 con solo su mensaje a cualquier ruta de /administracion si la cuenta no es de administración: la prueba le pone
//   la de otro rol (administracion-app-E07).
//
// Las rutas de /administracion de cada función las contestan los manejadores que la prueba registra con agregar(), en
// el orden en que los registró; cada función pone los suyos en __tests__/apoyo/administracion/<función>.ts, con el
// contrato del comentario de su controlador. Una petición que ningún manejador contesta hace fallar la prueba con el
// método y la ruta, salvo las que una pantalla pide de otra función, que sin su manejador responden como un servidor
// sin datos, con la forma de su contrato (design.md, sección 6): las dos que pide el inicio del módulo para sus conteos
// (administracion-app-E03), GET /administracion/repartidores y GET /administracion/monitoreo, este con los estados
// activos (administracion-app-E69); y las que piden el tablero y las consultas cruzadas de las pantallas, GET
// /administracion/indicadores/socios, /administracion/indicadores/operaciones (con o sin granularidad),
// /administracion/ingresos, /administracion/lavanderias y /administracion/comisiones. Los manejadores de la prueba van
// antes: con ellos, la respuesta es la suya.
import { ESTADOS_DEL_MONITOREO } from './administracion/monitoreo';
import {
  abrirLaAppConSesion,
  copia,
  CUENTAS,
  leer,
  MUNICIPIOS,
  prepararElTelefonoConSesion,
  recibir,
  respuesta,
  usarElServidorSimulado,
  type Interceptor,
  type Peticion,
  type Plataforma,
} from './lavanderia';

export {
  abrirLaAppSinSesion,
  APP,
  copia,
  CUENTAS,
  PLATAFORMAS,
  respuesta,
  type Interceptor,
  type Peticion,
  type Plataforma,
} from './lavanderia';

/** El inicio del módulo, a donde entra la cuenta de administración (administracion-app-E02). */
export const RUTA_DEL_INICIO = '/administracion';

export const TOKEN_DE_LA_ADMINISTRACION = 'token-de-la-administracion';

/** La cuenta de administración como la devuelven GET /api/cuenta y POST /api/sesion. */
export const CUENTA_DE_LA_ADMINISTRACION = CUENTAS.administracion;

/** El 422 de POST /api/sesion/google a la administración (design.md, sección 2; administracion-app-E08). */
export const MENSAJE_DE_GOOGLE = 'La administración entra con su correo y su contraseña.';

/** La cuenta de la sesión: la de administración, o la de otro rol para probar el 403 del módulo. */
export interface CuentaDePrueba {
  id_publico: string;
  correo: string;
  rol: string | null;
}

/**
 * Contesta una petición a /administracion de la cuenta de administración: devuelve la respuesta, o undefined si no es
 * suya y le toca al siguiente. La ruta de la petición trae el prefijo: "/administracion/lavanderias".
 */
export type Manejador = (peticion: Peticion) => unknown;

const PREFIJO = '/administracion';

/**
 * Las rutas de los dos renglones de estado del mosaico del tablero (administracion-app-E03), entre las seis que pide el
 * inicio.
 */
export const RUTAS_DE_LOS_CONTEOS = {
  repartidores: `${PREFIJO}/repartidores`,
  monitoreo: `${PREFIJO}/monitoreo`,
} as const;

/** El servidor simulado de la administración, con lo que la app le pidió. */
export class ServidorDeLaAdministracion {
  /** La cuenta de la sesión: la de administración, salvo que la prueba diga otra. */
  cuenta: CuentaDePrueba = CUENTA_DE_LA_ADMINISTRACION;
  interceptar: Interceptor | null = null;
  readonly fetch: jest.Mock;
  private readonly manejadores: Manejador[] = [];
  private readonly revocados = new Set<string>();
  private vencida = false;

  constructor(private readonly base: string) {
    this.fetch = jest.fn((url: string, opciones: RequestInit = {}) => this.contestar(url, opciones));
  }

  /** Suma un manejador de las rutas de /administracion, después de los que ya había. */
  agregar(manejador: Manejador): void {
    this.manejadores.push(manejador);
  }

  /** El token de la sesión vence: desde ahora, todo responde 401 (administracion-app-E05). */
  vencerLaSesion(): void {
    this.vencida = true;
  }

  /** Lo que la app pidió, en orden. */
  peticiones(): Peticion[] {
    return this.fetch.mock.calls.map(([url, opciones]: [string, RequestInit | undefined]) =>
      leer(this.base, url, opciones),
    );
  }

  private async contestar(url: string, opciones: RequestInit) {
    const peticion = await recibir(this.base, url, opciones);
    const interceptada = this.interceptar?.(peticion);
    if (interceptada !== undefined) {
      return interceptada;
    }
    const { metodo, ruta, autorizacion } = peticion;
    if (metodo === 'POST' && ruta === '/sesion') {
      // Una sesión nueva: su token sirve hasta que se revoque o venza.
      this.revocados.delete(TOKEN_DE_LA_ADMINISTRACION);
      this.vencida = false;
      return respuesta(200, { token: TOKEN_DE_LA_ADMINISTRACION, usuario: this.cuenta });
    }
    if (metodo === 'POST' && ruta === '/sesion/google') {
      // Antes de ligar nada: la cuenta queda como estaba (registro-E18 no la alcanza).
      return this.cuenta.rol === 'administracion'
        ? respuesta(422, { message: MENSAJE_DE_GOOGLE, errors: { id_token: [MENSAJE_DE_GOOGLE] } })
        : respuesta(200, { token: TOKEN_DE_LA_ADMINISTRACION, usuario: this.cuenta });
    }
    const token = autorizacion?.replace(/^Bearer /, '') ?? null;
    if (token !== TOKEN_DE_LA_ADMINISTRACION || this.revocados.has(token) || this.vencida) {
      return respuesta(401, { message: 'Unauthenticated.' });
    }
    if (metodo === 'GET' && ruta === '/cuenta') {
      return respuesta(200, { usuario: this.cuenta });
    }
    if (metodo === 'DELETE' && ruta === '/sesion') {
      this.revocados.add(token);
      return respuesta(204);
    }
    if (metodo === 'GET' && ruta === '/catalogos/municipios') {
      return respuesta(200, { municipios: MUNICIPIOS });
    }
    if (ruta !== PREFIJO && !ruta.startsWith(`${PREFIJO}/`)) {
      throw new Error(`El servidor simulado de la administración no esperaba ${metodo} ${ruta}`);
    }
    // El componente de autorización: el módulo es solo de la administración (ADR-0022, decisión 8).
    if (this.cuenta.rol !== 'administracion') {
      return respuesta(403, { message: 'Esta cuenta no tiene acceso.' });
    }
    for (const manejador of this.manejadores) {
      const contestada = manejador(peticion);
      if (contestada !== undefined) {
        return contestada;
      }
    }
    const porOmision = metodo === 'GET' ? respuestaSinDatos(ruta) : undefined;
    if (porOmision !== undefined) {
      return porOmision;
    }
    throw new Error(`El servidor simulado de la administración no esperaba ${metodo} ${ruta}`);
  }
}

// --- Lo que responde un servidor sin datos ---------------------------------------------------------------------------

/** Las rutas que, sin el manejador de su función, responden como un servidor sin datos (design.md, sección 6). */
const RUTAS_SIN_DATOS = {
  ...RUTAS_DE_LOS_CONTEOS,
  lavanderias: `${PREFIJO}/lavanderias`,
  comisiones: `${PREFIJO}/comisiones`,
  ingresos: `${PREFIJO}/ingresos`,
  operaciones: `${PREFIJO}/indicadores/operaciones`,
  socios: `${PREFIJO}/indicadores/socios`,
} as const;

/** "0.00" como lo da el servidor, y su texto, como lo lee el panel (App\Finanzas\Pesos). */
const SIN_INGRESOS = { pagos: 0, ingresos: '0.00', ingresos_texto: '$0.00' };

/**
 * La respuesta de un GET a esa ruta, con su consulta, como la da un servidor sin lavanderías, repartidores, pedidos ni
 * pagos, con la forma de su contrato (servidor/tests/Contratos/administracion/): los dos conteos del inicio
 * (administracion-app-E03), el monitoreo con sus estados activos (administracion-app-E69) y las rutas que piden el
 * tablero y las pantallas de otra función, como la calificación de cada lavandería en su lista. undefined si la ruta no
 * es de ellas, o es la ficha de una lavandería.
 */
function respuestaSinDatos(ruta: string) {
  const [camino, deLaConsulta = ''] = ruta.split('?');
  const consulta = new URLSearchParams(deLaConsulta);
  switch (camino) {
    case RUTAS_SIN_DATOS.repartidores:
      return deLaConsulta === '' ? respuesta(200, { repartidores: [] }) : undefined;
    case RUTAS_SIN_DATOS.monitoreo:
      return deLaConsulta === ''
        ? respuesta(200, { pedidos: [], marcadores: [], estados: copia(ESTADOS_DEL_MONITOREO) })
        : undefined;
    case RUTAS_SIN_DATOS.lavanderias:
      // Con la búsqueda o sin ella.
      return respuesta(200, { lavanderias: [] });
    case RUTAS_SIN_DATOS.comisiones:
      // Sin global vigente y sin lavanderías.
      return deLaConsulta === '' ? respuesta(200, { global: null, lavanderias: [] }) : undefined;
    case RUTAS_SIN_DATOS.ingresos: {
      const rango = rangoDeLaConsulta(consulta);
      return respuesta(200, {
        rango: rangoComoSale(rango),
        total: SIN_INGRESOS,
        periodos: periodosDe(rango).map((inicio) => ({
          inicio: diaComoSale(inicio),
          periodo: etiquetaDe(rango.granularidad, inicio),
          ...SIN_INGRESOS,
        })),
      });
    }
    case RUTAS_SIN_DATOS.operaciones: {
      const rango = rangoDeLaConsulta(consulta);
      return indicadoresSinDatos('operaciones', rango, {
        pedidos_totales: {
          periodos: periodosDe(rango).map((inicio) => ({
            inicio: diaComoSale(inicio),
            periodo: etiquetaDe(rango.granularidad, inicio),
            pedidos: 0,
            periodo_anterior: etiquetaDe(rango.granularidad, anteriorA(rango.granularidad, inicio)),
            pedidos_anterior: 0,
          })),
        },
        pedidos_por_estado: { activos: 0, completados: 0 },
      });
    }
    case RUTAS_SIN_DATOS.socios:
      return indicadoresSinDatos('socios', rangoDeLaConsulta(consulta), {
        // F-I06 espera DD-083 también sin datos; sin los cortes del semáforo, que esperan DD-114.
        activas_frente_a_registradas: { en_espera: ['DD-083'] },
        calificacion_por_lavanderia: { semaforo_configurado: false, lavanderias: [] },
        entregas_por_repartidor: { repartidores: [] },
      });
    default:
      return undefined;
  }
}

/** Una categoría de los indicadores, con el intervalo de indicadores.refresco por omisión del servidor. */
function indicadoresSinDatos(categoria: string, rango: RangoSinDatos, indicadores: Record<string, unknown>) {
  return respuesta(200, { categoria, rango: rangoComoSale(rango), refresco: '30s', indicadores });
}

// El rango de los filtros como App\Indicadores\Rango::deLosFiltros() y sus periodos como App\Indicadores\Granularidad:
// sin fechas, el mes en curso hasta hoy; por semana, de lunes a domingo; por mes, del día 1 al último. Hoy es el día
// del reloj de la prueba. Los días se cuentan en UTC, sin hora, para sumarlos sin horario de verano.

type GranularidadSinDatos = 'dia' | 'semana' | 'mes';

interface RangoSinDatos {
  desde: Date;
  hasta: Date;
  granularidad: GranularidadSinDatos;
}

const GRANULARIDADES_SIN_DATOS: readonly GranularidadSinDatos[] = ['dia', 'semana', 'mes'];

/** Su nombre en la descripción del rango: "por día", como mb_strtolower(Granularidad::nombre()). */
const NOMBRE_DE_LA_GRANULARIDAD: Record<GranularidadSinDatos, string> = { dia: 'día', semana: 'semana', mes: 'mes' };

/** Los días de la semana como los abrevia Carbon en español ("lun."), de domingo a sábado, como getUTCDay(). */
const DIAS_DE_LA_SEMANA = ['dom.', 'lun.', 'mar.', 'mié.', 'jue.', 'vie.', 'sáb.'];

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const UN_DIA_MS = 24 * 60 * 60 * 1000;

function dia(anio: number, mes: number, delMes: number): Date {
  return new Date(Date.UTC(anio, mes, delMes));
}

/** AAAA-MM-DD, como lo lee el servidor; otra cosa es un día no dado. */
function diaDeLaConsulta(valor: string | null): Date | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec((valor ?? '').trim());
  return partes ? dia(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])) : null;
}

function rangoDeLaConsulta(consulta: URLSearchParams): RangoSinDatos {
  const ahora = new Date();
  const hoy = dia(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const granularidad = GRANULARIDADES_SIN_DATOS.find((una) => una === consulta.get('granularidad')) ?? 'dia';
  let desde = diaDeLaConsulta(consulta.get('desde')) ?? dia(hoy.getUTCFullYear(), hoy.getUTCMonth(), 1);
  let hasta = diaDeLaConsulta(consulta.get('hasta')) ?? hoy;
  if (desde > hasta) {
    [desde, hasta] = [hasta, desde];
  }
  const ultimo = inicioDe(granularidad, hasta);
  return {
    desde: inicioDe(granularidad, desde),
    hasta: new Date(siguienteA(granularidad, ultimo).getTime() - UN_DIA_MS),
    granularidad,
  };
}

function inicioDe(granularidad: GranularidadSinDatos, fecha: Date): Date {
  switch (granularidad) {
    case 'dia':
      return fecha;
    case 'semana':
      // El lunes de su semana.
      return new Date(fecha.getTime() - ((fecha.getUTCDay() + 6) % 7) * UN_DIA_MS);
    case 'mes':
      return dia(fecha.getUTCFullYear(), fecha.getUTCMonth(), 1);
  }
}

function siguienteA(granularidad: GranularidadSinDatos, inicio: Date): Date {
  switch (granularidad) {
    case 'dia':
      return new Date(inicio.getTime() + UN_DIA_MS);
    case 'semana':
      return new Date(inicio.getTime() + 7 * UN_DIA_MS);
    case 'mes':
      return dia(inicio.getUTCFullYear(), inicio.getUTCMonth() + 1, 1);
  }
}

function anteriorA(granularidad: GranularidadSinDatos, inicio: Date): Date {
  switch (granularidad) {
    case 'dia':
      return new Date(inicio.getTime() - UN_DIA_MS);
    case 'semana':
      return new Date(inicio.getTime() - 7 * UN_DIA_MS);
    case 'mes':
      return dia(inicio.getUTCFullYear(), inicio.getUTCMonth() - 1, 1);
  }
}

/** El primer día de cada periodo del rango, en orden. */
function periodosDe({ desde, hasta, granularidad }: RangoSinDatos): Date[] {
  const periodos: Date[] = [];
  for (let inicio = desde; inicio <= hasta; inicio = siguienteA(granularidad, inicio)) {
    periodos.push(inicio);
  }
  return periodos;
}

function diaComoSale(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

/** "01/11/2026". */
function diaALaVista(fecha: Date): string {
  const [anio, mes, delMes] = diaComoSale(fecha).split('-');
  return `${delMes}/${mes}/${anio}`;
}

/** Cómo se lee el periodo que empieza ese día: "lun. 30/11/2026", "Semana del 30/11/2026" o "noviembre 2026". */
function etiquetaDe(granularidad: GranularidadSinDatos, inicio: Date): string {
  switch (granularidad) {
    case 'dia':
      return `${DIAS_DE_LA_SEMANA[inicio.getUTCDay()]} ${diaALaVista(inicio)}`;
    case 'semana':
      return `Semana del ${diaALaVista(inicio)}`;
    case 'mes':
      return `${MESES[inicio.getUTCMonth()]} ${inicio.getUTCFullYear()}`;
  }
}

function rangoComoSale({ desde, hasta, granularidad }: RangoSinDatos) {
  return {
    desde: diaComoSale(desde),
    hasta: diaComoSale(hasta),
    granularidad,
    descripcion: `Del ${diaALaVista(desde)} al ${diaALaVista(hasta)}, por ${NOMBRE_DE_LA_GRANULARIDAD[granularidad]}`,
  };
}

/**
 * Prepara cada prueba del archivo con la app recién abierta en esta instalación y el servidor simulado de la
 * administración en la dirección base, como el de la lavandería. Devuelve el servidor de la prueba en curso.
 */
export function usarElServidorDeLaAdministracion(nombre: string): () => ServidorDeLaAdministracion {
  return usarElServidorSimulado(nombre, (base) => new ServidorDeLaAdministracion(base));
}

/**
 * Deja el teléfono, en esa plataforma, como el de la cuenta de administración que ya entró antes en esta instalación:
 * vio la bienvenida y tiene su token guardado.
 */
export async function prepararElTelefonoConLaAdministracion(plataforma: Plataforma): Promise<void> {
  await prepararElTelefonoConSesion(plataforma, TOKEN_DE_LA_ADMINISTRACION);
}

/**
 * Abre la app como al tocar su ícono, en esa plataforma, con la sesión guardada de la cuenta de administración. La cuenta
 * es la del servidor: la de administración, si la prueba no dice otra.
 */
export async function abrirLaAppConLaAdministracion(plataforma: Plataforma, ruta = '/'): Promise<void> {
  await abrirLaAppConSesion(plataforma, ruta, TOKEN_DE_LA_ADMINISTRACION);
}
