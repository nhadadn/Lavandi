// El gancho del tablero del inicio de la administración (tareas 24.12 y 24.15 de
// openspec/changes/administracion-en-la-app/tasks.md; design.md, sección 5, "El tablero del inicio", «Cuándo consulta»;
// ADR-0022, adenda del 2026-11-26, decisiones 2 a 4). Pide las seis rutas que ya existen, con las funciones de consulta
// que ya tiene la app, sin leer ninguna respuesta de otra forma:
//
// - GET monitoreo (consultarElMonitoreo()): la tarjeta de pedidos activos, el renglón del pedido rechazado, "Ahora" y
//   el renglón de Monitoreo de pedidos;
// - GET ingresos sin parámetros (consultarIngresos()): la tarjeta de Ingresos;
// - GET indicadores/operaciones?granularidad=mes (consultarIndicadores() con solo la granularidad): la de Pedidos;
// - GET repartidores (consultarRepartidores()): el renglón de los repartidores por dar de alta y el de Repartidores;
// - GET lavanderias sin búsqueda (consultarLavanderias()): la lavandería pendiente y, con GET comisiones
//   (consultarComisiones()), el renglón de las lavanderías sin comisión que les aplique.
//
// Cuándo consulta:
// - al abrir el tablero y al volver a él (useFocusEffect de expo-router), y con "Actualizar": las seis a la vez, una
//   "ronda". Mientras falta alguna respuesta de la ronda, "consultando" es true: el encabezado dice "Consultando todas
//   las plazas…" y "Actualizar" está deshabilitado (administracion-app-E70 y E73);
// - cada 30 s, solo GET monitoreo, con useConsultaPeriodica (ADR-0007; ADR-0022, decisión 12): mientras el tablero está
//   a la vista y la app al frente; al volver al tablero y con "Actualizar" vuelve a contar 30 s (administracion-app-E72
//   y E73). La consulta de cada 30 s no es una ronda: el encabezado sigue diciendo "al día a las HH:MM", como dice E72
//   (design.md, sección 5, «Lo que se decide aquí», punto 23);
// - "Intentar de nuevo" de una parte pide solo su ruta; el de GET monitoreo reinicia además sus 30 s.
//
// Cada parte guarda su estado por separado (administracion-app-E70 y E71) y se pinta cuando llega su respuesta:
// - la última respuesta que llegó (datos) y por qué no llegó la última consulta (falla). Una parte que falla dice su
//   error en su lugar, aunque antes hubiera llegado otra; al volver a pedirla, vuelve a su lugar de carga. Mientras
//   llega la consulta de una parte que ya tenía cifras, se quedan las que tenía (punto 25).
// - GET monitoreo, además, la hora del teléfono en que llegó su última respuesta: si una consulta falla y había una
//   anterior, se quedan sus cifras con "Sin poner al día desde las HH:MM" (P7-04); el error completo, solo sin ninguna
//   respuesta que mostrar.
// - El tablero guarda la hora del teléfono en que llegó la última respuesta que se pintó: "al día a las HH:MM".
//
// Con un 401, el cliente de la administración ya borró la sesión y abrió el inicio de sesión (administracion-app-E05):
// la falla "sin-sesion" no se pinta. La respuesta de una consulta que ya no es la última, porque salió otra o porque el
// tablero dejó de verse, no se pinta. La app no calcula ninguna cifra: lo que el tablero muestra de cada respuesta lo
// eligen sus partes, contando filas o eligiendo campos.
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useConsultaPeriodica } from '../../estados/useConsultaPeriodica';
import {
  useApiDeLaAdministracion,
  type FallaDeLaAdministracion,
  type PedirALaAdministracion,
  type ResultadoDeLaAdministracion,
} from '../api';
import { consultarComisiones, type Comisiones } from '../comisiones/api';
import { mesDeUnaFecha, mesDeUnPeriodo } from '../fechas';
import {
  AGRUPACIONES,
  consultarIndicadores,
  type FiltrosDeLosIndicadores,
  type PeriodoDePedidos,
} from '../indicadores/api';
import { consultarLavanderias, type LavanderiaEnLaLista } from '../lavanderias/api';
import { consultarElMonitoreo, type Monitoreo } from '../monitoreo/api';
import { consultarRepartidores, type RepartidorEnLaLista } from '../repartidores/api';
import { consultarIngresos, type IngresosDelPeriodo } from '../reportes-financieros/api';

/** Las seis partes del tablero, cada una con su ruta. */
export const PARTES_DEL_TABLERO = [
  'monitoreo',
  'ingresos',
  'operaciones',
  'repartidores',
  'lavanderias',
  'comisiones',
] as const;
export type ParteDelTablero = (typeof PARTES_DEL_TABLERO)[number];

/** Las cinco que no se consultan cada 30 s. */
type ParteSinTiempo = Exclude<ParteDelTablero, 'monitoreo'>;

/** Lo que se sabe de una parte y cómo volver a pedirla. */
export interface ParteConsultada<T> {
  /** Lo último que llegó; null mientras no llega nada o desde que falló. */
  datos: T | null;
  /** Por qué no llegó la última consulta; null si llegó o si todavía no responde. */
  falla: FallaDeLaAdministracion | null;
  /** "Intentar de nuevo": pide solo su ruta. */
  intentarDeNuevo(): void;
}

/** La parte del monitoreo, con la hora del teléfono en que llegó su última respuesta. */
export interface MonitoreoDelTablero extends ParteConsultada<Monitoreo> {
  llegoA: Date | null;
}

export interface ElTablero {
  monitoreo: MonitoreoDelTablero;
  ingresos: ParteConsultada<IngresosDelPeriodo>;
  /** El periodo del mes en curso de F-I01: sus pedidos y los del mes anterior. */
  operaciones: ParteConsultada<PeriodoDePedidos>;
  repartidores: ParteConsultada<RepartidorEnLaLista[]>;
  lavanderias: ParteConsultada<LavanderiaEnLaLista[]>;
  comisiones: ParteConsultada<Comisiones>;
  /** Mientras falta alguna respuesta de las seis que se pidieron a la vez. */
  consultando: boolean;
  /** La hora del teléfono en que llegó la última respuesta que se pintó; null si todavía no llega ninguna. */
  alDiaA: Date | null;
  /** "Actualizar": pide las seis otra vez y vuelve a contar 30 s. */
  actualizar(): void;
}

type Consulta<T> = (pedir: PedirALaAdministracion) => Promise<ResultadoDeLaAdministracion<T>>;

const FUERA_DEL_CONTRATO = { ok: false, motivo: 'servidor' } as const;

/** Solo por mes, sin desde ni hasta: el servidor da el mes en curso hasta hoy (Rango::deLosFiltros()). */
const SOLO_POR_MES: FiltrosDeLosIndicadores = { desde: '', hasta: '', granularidad: 'mes' };

/**
 * GET indicadores/operaciones?granularidad=mes: el primer periodo de pedidos_totales, el mes en curso, con su periodo
 * anterior (IndicadoresController.php:81). Sin él, o si su periodo no es el de un mes, es una respuesta fuera del
 * contrato: la tarjeta no se pinta a medias.
 */
async function consultarLosPedidosDelMes(
  pedir: PedirALaAdministracion,
): Promise<ResultadoDeLaAdministracion<PeriodoDePedidos>> {
  // La agrupación solo la lee la categoría geográfica: aquí va la de omisión.
  const resultado = await consultarIndicadores(pedir, 'operaciones', SOLO_POR_MES, AGRUPACIONES[0]);
  if (!resultado.ok) {
    return resultado;
  }
  const periodo =
    resultado.datos.categoria === 'operaciones' ? resultado.datos.indicadores.pedidos_totales.periodos[0] : undefined;
  return periodo && mesDeUnPeriodo(periodo.periodo) && mesDeUnPeriodo(periodo.periodo_anterior)
    ? { ok: true, datos: periodo }
    : FUERA_DEL_CONTRATO;
}

/** GET ingresos sin parámetros; si su rango no empieza en un día, la tarjeta no tiene de dónde sacar el mes. */
async function consultarLosIngresosDelMes(
  pedir: PedirALaAdministracion,
): Promise<ResultadoDeLaAdministracion<IngresosDelPeriodo>> {
  const resultado = await consultarIngresos(pedir, null);
  return !resultado.ok || mesDeUnaFecha(resultado.datos.rango.desde) ? resultado : FUERA_DEL_CONTRATO;
}

/** GET lavanderias sin búsqueda: todas, para la pendiente y para el cruce con las comisiones. */
function consultarTodasLasLavanderias(pedir: PedirALaAdministracion) {
  return consultarLavanderias(pedir);
}

/** Las consultas de las cinco partes que no se consultan cada 30 s, en el orden de PARTES_DEL_TABLERO. */
const CONSULTAS = {
  ingresos: consultarLosIngresosDelMes,
  operaciones: consultarLosPedidosDelMes,
  repartidores: consultarRepartidores,
  lavanderias: consultarTodasLasLavanderias,
  comisiones: consultarComisiones,
} satisfies { [P in ParteSinTiempo]: Consulta<unknown> };

interface EstadoDeLaParte<T> {
  datos: T | null;
  falla: FallaDeLaAdministracion | null;
}

const SIN_NADA = { datos: null, falla: null };

/**
 * Una parte que no se consulta cada 30 s. consultar() pide su ruta y entrega una promesa que se cumple cuando llega su
 * respuesta (la pinte o no); olvidar() deja sin pintar la que esté en camino. alPintar, estable, recibe la hora en que
 * se pintó cada respuesta que llegó.
 */
function useParte<T>(consulta: Consulta<T>, pedir: PedirALaAdministracion, alPintar: (ahora: Date) => void) {
  const [estado, setEstado] = useState<EstadoDeLaParte<T>>(SIN_NADA);
  // La consulta vigente: cada consulta y cada salida del tablero toman un número nuevo.
  const vigente = useRef(0);

  const consultar = useCallback(async () => {
    const esta = ++vigente.current;
    // Si la última falló, vuelve a su lugar de carga; si tenía cifras, se quedan mientras llega la nueva.
    setEstado((antes) => (antes.falla ? SIN_NADA : antes));
    const resultado = await consulta(pedir);
    if (esta !== vigente.current) {
      return;
    }
    if (resultado.ok) {
      setEstado({ datos: resultado.datos, falla: null });
      alPintar(new Date());
    } else if (resultado.motivo !== 'sin-sesion') {
      setEstado({ datos: null, falla: resultado });
    }
  }, [consulta, pedir, alPintar]);

  const olvidar = useCallback(() => {
    vigente.current++;
  }, []);

  return { estado, consultar, olvidar };
}

/** Lo que va quitando cada parte de las que faltan en la ronda. */
function sinLaParte(pendientes: ReadonlySet<ParteDelTablero>, parte: ParteDelTablero): ReadonlySet<ParteDelTablero> {
  if (!pendientes.has(parte)) {
    return pendientes;
  }
  const quedan = new Set(pendientes);
  quedan.delete(parte);
  return quedan;
}

export function useTablero(): ElTablero {
  // No cambia mientras siga la misma sesión, así que la consulta del monitoreo tampoco: sus 30 s no empiezan de nuevo.
  const pedir = useApiDeLaAdministracion();
  const [alDiaA, setAlDiaA] = useState<Date | null>(null);
  // Al abrir, el tablero ya está consultando las seis.
  const [pendientes, setPendientes] = useState<ReadonlySet<ParteDelTablero>>(() => new Set(PARTES_DEL_TABLERO));
  // La ronda vigente: una respuesta de una ronda anterior no la termina.
  const ronda = useRef(0);

  const terminar = useCallback((parte: ParteDelTablero, deLaRonda: number) => {
    if (deLaRonda === ronda.current) {
      setPendientes((antes) => sinLaParte(antes, parte));
    }
  }, []);

  // --- GET monitoreo, cada 30 s ---------------------------------------------------------------------------------------
  const [monitoreo, setMonitoreo] = useState<EstadoDeLaParte<Monitoreo> & { llegoA: Date | null }>({
    ...SIN_NADA,
    llegoA: null,
  });
  const consultaDelMonitoreo = useCallback(() => consultarElMonitoreo(pedir), [pedir]);
  const alLlegarElMonitoreo = useCallback(
    (resultado: ResultadoDeLaAdministracion<Monitoreo>) => {
      // Llegue lo que llegue, ya no falta: la consulta de la ronda es la primera que se entrega después de empezarla.
      terminar('monitoreo', ronda.current);
      if (resultado.ok) {
        const ahora = new Date();
        setMonitoreo({ datos: resultado.datos, falla: null, llegoA: ahora });
        setAlDiaA(ahora);
      } else if (resultado.motivo !== 'sin-sesion') {
        // Con una respuesta anterior, sus cifras se quedan (P7-04).
        setMonitoreo((antes) => ({ ...antes, falla: resultado }));
      }
    },
    [terminar],
  );
  const reiniciarElMonitoreo = useConsultaPeriodica(consultaDelMonitoreo, alLlegarElMonitoreo);

  // --- Las otras cinco ------------------------------------------------------------------------------------------------
  const alPintar = useCallback((ahora: Date) => setAlDiaA(ahora), []);
  const ingresos = useParte(CONSULTAS.ingresos, pedir, alPintar);
  const operaciones = useParte(CONSULTAS.operaciones, pedir, alPintar);
  const repartidores = useParte(CONSULTAS.repartidores, pedir, alPintar);
  const lavanderias = useParte(CONSULTAS.lavanderias, pedir, alPintar);
  const comisiones = useParte(CONSULTAS.comisiones, pedir, alPintar);
  // Las funciones de cada parte no cambian mientras siga la sesión: la ronda tampoco.
  const consultarIngresos = ingresos.consultar;
  const consultarOperaciones = operaciones.consultar;
  const consultarRepartidores = repartidores.consultar;
  const consultarLavanderias = lavanderias.consultar;
  const consultarComisiones = comisiones.consultar;
  const olvidarIngresos = ingresos.olvidar;
  const olvidarOperaciones = operaciones.olvidar;
  const olvidarRepartidores = repartidores.olvidar;
  const olvidarLavanderias = lavanderias.olvidar;
  const olvidarComisiones = comisiones.olvidar;

  /** Empieza una ronda: las seis faltan, y el monitoreo, sin cifras, vuelve a su lugar de carga. */
  const empezarLaRonda = useCallback(() => {
    const esta = ++ronda.current;
    setPendientes(new Set(PARTES_DEL_TABLERO));
    setMonitoreo((antes) => (antes.datos ? antes : { ...antes, falla: null }));
    const consultas: [ParteSinTiempo, () => Promise<void>][] = [
      ['ingresos', consultarIngresos],
      ['operaciones', consultarOperaciones],
      ['repartidores', consultarRepartidores],
      ['lavanderias', consultarLavanderias],
      ['comisiones', consultarComisiones],
    ];
    for (const [parte, consultar] of consultas) {
      void consultar().then(() => terminar(parte, esta));
    }
  }, [
    terminar,
    consultarIngresos,
    consultarOperaciones,
    consultarRepartidores,
    consultarLavanderias,
    consultarComisiones,
  ]);

  // Al abrir y al volver al tablero: la consulta del monitoreo la hace useConsultaPeriodica al quedar a la vista. Al
  // dejar de verse, lo que esté en camino ya no se pinta.
  useFocusEffect(
    useCallback(() => {
      empezarLaRonda();
      return () => {
        olvidarIngresos();
        olvidarOperaciones();
        olvidarRepartidores();
        olvidarLavanderias();
        olvidarComisiones();
      };
    }, [
      empezarLaRonda,
      olvidarIngresos,
      olvidarOperaciones,
      olvidarRepartidores,
      olvidarLavanderias,
      olvidarComisiones,
    ]),
  );

  // El monitoreo primero, como al abrir.
  const actualizar = useCallback(() => {
    reiniciarElMonitoreo();
    empezarLaRonda();
  }, [empezarLaRonda, reiniciarElMonitoreo]);

  const intentarDeNuevoElMonitoreo = useCallback(() => {
    setMonitoreo((antes) => ({ ...antes, falla: null }));
    reiniciarElMonitoreo();
  }, [reiniciarElMonitoreo]);

  /** La parte como la ve el tablero, con su "Intentar de nuevo". */
  function parte<T>({ estado, consultar }: { estado: EstadoDeLaParte<T>; consultar: () => Promise<void> }) {
    return { ...estado, intentarDeNuevo: () => void consultar() };
  }

  return {
    monitoreo: { ...monitoreo, intentarDeNuevo: intentarDeNuevoElMonitoreo },
    ingresos: parte(ingresos),
    operaciones: parte(operaciones),
    repartidores: parte(repartidores),
    lavanderias: parte(lavanderias),
    comisiones: parte(comisiones),
    consultando: pendientes.size > 0,
    alDiaA,
    actualizar,
  };
}
