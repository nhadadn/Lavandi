// Apoyo de las pruebas del tablero del inicio de la administración (P7-01 a P7-05 de la Propuesta 7; C-249;
// openspec/changes/administracion-en-la-app, design.md, sección 5, "El tablero del inicio"; administracion-app-E03 y
// E64 a E73). No es una prueba: Jest no lo corre como tal (testPathIgnorePatterns en package.json). Es el manejador que
// la prueba registra en el servidor simulado de la administración (__tests__/apoyo/administracion.ts) para las seis
// rutas que pide el tablero, cada una con el contrato del comentario de su controlador
// (servidor/app/Http/Controllers/Api/Administracion/):
//
// - GET /administracion/monitoreo: los pedidos activos, sus marcadores y los estados activos (MonitoreoController);
// - GET /administracion/ingresos, sin parámetros: el mes en curso hasta hoy, por día (IngresosController);
// - GET /administracion/indicadores/operaciones?granularidad=mes: el mes en curso, con su periodo anterior
//   (IndicadoresController.php:81);
// - GET /administracion/repartidores, GET /administracion/lavanderias (sin búsqueda) y GET /administracion/comisiones.
//
// Cada ruta responde lo que la prueba le pone; puede fallar (500, 401 o sin conexión) y puede retener su respuesta
// hasta que la prueba la suelte, para que lleguen a destiempo. Las respuestas se arman con las fábricas de los apoyos
// de cada función, importadas sin editarlos. Los datos son los de la Propuesta 7 (NOTAS.md, «Datos de prueba»), de
// prueba y no del negocio: 9 pedidos activos en dos plazas, 31 pedidos en noviembre y 24 en octubre, 31 pagos que suman
// $7,750.00, los repartidores de prueba 4 y 3 por dar de alta, la Lavandería de prueba 1 sin comisión que le aplique y
// la de Durango Norte pendiente de alta.
import { copia, respuesta, type Peticion, type ServidorDeLaAdministracion } from '../administracion';
import { comoSalen, CON_SU_ESTADO, UNA_SIN_COMISION, type ComisionesGuardadas } from './comisiones';
import { type LavanderiaDelServidor } from './lavanderias';
import {
  ESTADOS_DEL_MONITOREO,
  marcadoresComoSalen,
  pedidoComoSale,
  RECOLECCIONES_DE_P7_10,
  type PedidoGuardado,
} from './monitoreo';
import { enLaLista, SIETE_REPARTIDORES, type RepartidorGuardado } from './repartidores';
import { INGRESOS_DE_NOVIEMBRE, type IngresosDeLaRespuesta } from './reportes-financieros';

/** Las seis rutas del tablero, como las pide la app, en el orden en que las pide (design.md, sección 5). */
export const RUTAS_DEL_TABLERO = {
  monitoreo: '/administracion/monitoreo',
  ingresos: '/administracion/ingresos',
  operaciones: '/administracion/indicadores/operaciones?granularidad=mes',
  repartidores: '/administracion/repartidores',
  lavanderias: '/administracion/lavanderias',
  comisiones: '/administracion/comisiones',
} as const;

export type ParteDelTablero = keyof typeof RUTAS_DEL_TABLERO;

export const PARTES_DEL_TABLERO = Object.keys(RUTAS_DEL_TABLERO) as ParteDelTablero[];

/** Lo que pide el tablero al abrir, al volver y con "Actualizar": "GET <ruta>", en el orden en que lo pide. */
export const PETICIONES_DEL_TABLERO: readonly string[] = PARTES_DEL_TABLERO.map(
  (parte) => `GET ${RUTAS_DEL_TABLERO[parte]}`,
);

/**
 * El nombre accesible de una tarjeta del mosaico: el de su sección, o el de su sección con su renglón de estado
 * ("Repartidores: 2 pendientes de alta"). No es el de un renglón de "Para atender" ni el de una tarjeta de cifra.
 */
export function laSeccion(nombre: string): RegExp {
  return new RegExp(`^${nombre}(: .+)?$`);
}

/** Los pedidos de F-I01 de un mes, por mes, con los del mes anterior, como los da GET indicadores/operaciones. */
export function pedidosDelMes(
  pedidos: number,
  pedidosAnterior: number,
  { inicio, periodo, periodoAnterior, hasta } = {
    inicio: '2026-11-01',
    periodo: 'noviembre 2026',
    periodoAnterior: 'octubre 2026',
    hasta: '2026-11-30',
  },
) {
  const [anio, mes] = inicio.split('-');
  const [, , ultimo] = hasta.split('-');
  return {
    categoria: 'operaciones',
    rango: {
      desde: inicio,
      hasta,
      granularidad: 'mes',
      descripcion: `Del 01/${mes}/${anio} al ${ultimo}/${mes}/${anio}, por mes`,
    },
    refresco: '30s',
    indicadores: {
      pedidos_totales: {
        periodos: [
          { inicio, periodo, pedidos, periodo_anterior: periodoAnterior, pedidos_anterior: pedidosAnterior },
        ],
      },
      pedidos_por_estado: { activos: 0, completados: 0 },
    },
  };
}

/** Lo que guarda el servidor simulado para el tablero, con lo que responde cada ruta. */
export interface DatosDelTablero {
  pedidos: readonly PedidoGuardado[];
  ingresos: IngresosDeLaRespuesta;
  operaciones: ReturnType<typeof pedidosDelMes>;
  repartidores: readonly RepartidorGuardado[];
  lavanderias: readonly LavanderiaDelServidor[];
  comisiones: ComisionesGuardadas;
}

/** Los datos de P7-01 (NOTAS.md, «Datos de prueba»). */
export const DATOS_DE_P7_01: DatosDelTablero = {
  pedidos: RECOLECCIONES_DE_P7_10,
  ingresos: INGRESOS_DE_NOVIEMBRE,
  operaciones: pedidosDelMes(31, 24),
  repartidores: SIETE_REPARTIDORES,
  lavanderias: CON_SU_ESTADO,
  comisiones: UNA_SIN_COMISION,
};

/** Cómo falla una ruta: con el estado que responde el servidor, o sin llegar a él. */
export type FallaDeLaRuta = 500 | 401 | 'sin-conexion';

/** Las seis rutas del tablero en el servidor simulado, con lo que la app les pidió. */
export class TableroDelServidor {
  datos: DatosDelTablero;
  private readonly fallas = new Map<ParteDelTablero, FallaDeLaRuta>();
  private readonly retenidas = new Map<ParteDelTablero, { espera: Promise<void>; soltar: () => void }>();

  constructor(
    private readonly servidor: ServidorDeLaAdministracion,
    datos: DatosDelTablero = DATOS_DE_P7_01,
  ) {
    this.datos = copia(datos);
  }

  /** Cambia lo que responde una ruta desde ahora. */
  poner<Parte extends keyof DatosDelTablero>(parte: Parte, valor: DatosDelTablero[Parte]): void {
    this.datos[parte] = copia(valor);
  }

  /** Desde ahora, la ruta falla así; sin falla, vuelve a responder. */
  fallar(parte: ParteDelTablero, falla: FallaDeLaRuta | null): void {
    if (falla === null) {
      this.fallas.delete(parte);
    } else {
      this.fallas.set(parte, falla);
    }
  }

  /** Desde ahora, la ruta no responde hasta que se suelte: así las respuestas llegan a destiempo. */
  retener(...partes: ParteDelTablero[]): void {
    for (const parte of partes) {
      let soltar = () => {};
      const espera = new Promise<void>((resolver) => {
        soltar = resolver;
      });
      this.retenidas.set(parte, { espera, soltar });
    }
  }

  /** Suelta las respuestas retenidas de esas rutas: las que ya se pidieron llegan, y las que siguen, también. */
  soltar(...partes: ParteDelTablero[]): void {
    for (const parte of partes) {
      this.retenidas.get(parte)?.soltar();
      this.retenidas.delete(parte);
    }
  }

  /** Cuántas veces pidió la app esa ruta. */
  consultas(parte: ParteDelTablero): number {
    return this.pedidas().filter((peticion) => peticion === `GET ${RUTAS_DEL_TABLERO[parte]}`).length;
  }

  /** Lo que la app pidió a las seis rutas del tablero, en orden: "GET <ruta>". */
  pedidas(): string[] {
    const rutas: readonly string[] = Object.values(RUTAS_DEL_TABLERO);
    return this.servidor
      .peticiones()
      .filter(({ metodo, ruta }) => metodo === 'GET' && rutas.includes(ruta))
      .map(({ ruta }) => `GET ${ruta}`);
  }

  /** Contesta las seis rutas del tablero; lo demás, undefined. */
  readonly manejador = ({ metodo, ruta }: Peticion): unknown => {
    const parte = PARTES_DEL_TABLERO.find((una) => RUTAS_DEL_TABLERO[una] === ruta);
    if (metodo !== 'GET' || parte === undefined) {
      return undefined;
    }
    const retenida = this.retenidas.get(parte);
    return retenida ? retenida.espera.then(() => this.contestar(parte)) : this.contestar(parte);
  };

  private contestar(parte: ParteDelTablero) {
    const falla = this.fallas.get(parte);
    if (falla === 'sin-conexion') {
      throw new TypeError('Network request failed');
    }
    if (falla === 500) {
      return respuesta(500, { message: 'Server Error' });
    }
    if (falla === 401) {
      return respuesta(401, { message: 'Unauthenticated.' });
    }
    return respuesta(200, this.cuerpo(parte));
  }

  private cuerpo(parte: ParteDelTablero): unknown {
    const { pedidos, ingresos, operaciones, repartidores, lavanderias, comisiones } = this.datos;
    switch (parte) {
      case 'monitoreo': {
        // Como el servidor: solo los activos, nunca el entregado.
        const activos = pedidos.filter(({ estado }) => estado !== 'entregado');
        return {
          pedidos: activos.map(pedidoComoSale),
          marcadores: activos.flatMap(marcadoresComoSalen),
          estados: copia(ESTADOS_DEL_MONITOREO),
        };
      }
      case 'ingresos':
        return ingresos;
      case 'operaciones':
        return operaciones;
      case 'repartidores':
        return { repartidores: repartidores.map(enLaLista) };
      case 'lavanderias':
        // Por nombre, como LavanderiasController.
        return {
          lavanderias: [...lavanderias]
            .sort((una, otra) => una.datos.nombre.localeCompare(otra.datos.nombre, 'es'))
            .map(({ datos, estado, plaza }) => ({
              id_publico: datos.id_publico,
              nombre: datos.nombre,
              estado,
              plaza: { nombre: plaza },
            })),
        };
      case 'comisiones':
        return comoSalen(comisiones);
    }
  }
}

/**
 * Prepara cada prueba del archivo con las seis rutas del tablero en el servidor simulado de la administración, ya
 * registradas en él, con los datos de P7-01 o los que se le den. Devuelve las de la prueba en curso. Va después de
 * usarElServidorDeLaAdministracion().
 */
export function usarElTablero(
  servidor: () => ServidorDeLaAdministracion,
  datos: DatosDelTablero = DATOS_DE_P7_01,
): () => TableroDelServidor {
  let tablero: TableroDelServidor;
  beforeEach(() => {
    tablero = new TableroDelServidor(servidor(), datos);
    servidor().agregar(tablero.manejador);
  });
  return () => tablero;
}
