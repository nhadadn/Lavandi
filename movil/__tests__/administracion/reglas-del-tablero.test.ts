// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, requisitos "El tablero del
// inicio" y "Las pantallas del Módulo D con el lenguaje del tablero": las dos reglas que comparten el tablero y las
// pantallas, sin pantalla propia (tarea 24.5 de openspec/changes/administracion-en-la-app/tasks.md; design.md, sección
// 5, "El tablero del inicio").
//
// - El cruce de GET comisiones con GET lavanderias (administracion-app-E65 y E81): las lavanderías con aplica = null
//   cuyo estado, buscado por id_publico en GET lavanderias, no es baja. Lo usan el renglón "Lavandería sin comisión que
//   le aplique" del tablero y el grupo "Sin comisión que les aplique" de Comisiones, que así cuentan las mismas.
// - El mes de una fecha o de un periodo de la respuesta, en las tres formas de la Propuesta 7 ("Noviembre", "noviembre"
//   y "nov."; administracion-app-E64 y E78), y la hora del teléfono en HH:MM, para "al día a las", "Sin poner al día
//   desde las", "Al día a las" y "Ahora ·" (administracion-app-E72, E79 y E80).
//
// Estas reglas no pintan nada: las pantallas que las usan las prueban con la app real, en iPhone y en Android, sobre el
// servidor simulado. Aquí las respuestas pasan por las funciones de consulta de la app, consultarComisiones() y
// consultarLavanderias(), con el contrato de sus controladores, para que el cruce reciba lo mismo que las pantallas.
// Los porcentajes son cifras de prueba, no del negocio: los reales los captura EL CLIENTE.
import type { PedirALaAdministracion, ResultadoDeLaAdministracion } from '../../src/administracion/api';
import { CONTRATO_DE_LAS_COMISIONES, consultarComisiones } from '../../src/administracion/comisiones/api';
import { lavanderiasSinComision } from '../../src/administracion/comisiones/sinComision';
import { conMayuscula, horaDelTelefono, mesDeUnaFecha, mesDeUnPeriodo } from '../../src/administracion/fechas';
import { CONTRATO_DE_LAS_LAVANDERIAS, consultarLavanderias } from '../../src/administracion/lavanderias/api';
import {
  comoSalen,
  DE_TORREON,
  DURANGO_CENTRO,
  GLOBAL,
  type GlobalGuardado,
  type LavanderiaGuardada,
} from '../apoyo/administracion/comisiones';
import {
  DE_BAJA,
  lavanderiaDePrueba,
  PENDIENTE,
  PLAZA_TORREON,
  SUSPENDIDA,
  type LavanderiaDelServidor,
} from '../apoyo/administracion/lavanderias';

// Las lavanderías de la prueba, con los nombres de los seeders. "Lavandería de prueba 1" es la activa sin porcentaje
// propio de administracion-app-E65, y la de Durango Centro, la que tiene el suyo; la pendiente, la suspendida y la de
// baja son las del apoyo de las lavanderías.
const ACTIVA_SIN_PROPIO = lavanderiaDePrueba(DE_TORREON.id_publico, DE_TORREON.nombre, 'activa', PLAZA_TORREON);
const ACTIVA_CON_PROPIO = lavanderiaDePrueba(DURANGO_CENTRO.id_publico, DURANGO_CENTRO.nombre, 'activa');

/** Una lavandería del servidor, como la guardan las comisiones, con su porcentaje propio o sin él. */
function conPropio(lavanderia: LavanderiaDelServidor, propio: string | null): LavanderiaGuardada {
  return {
    id_publico: lavanderia.datos.id_publico,
    nombre: lavanderia.datos.nombre,
    plaza: { nombre: lavanderia.plaza },
    propio,
  };
}

/** La fila de GET lavanderias, como LavanderiasDelServidor la arma con el contrato de la lista. */
function filaDeLaLista({ datos, estado, plaza }: LavanderiaDelServidor) {
  return { id_publico: datos.id_publico, nombre: datos.nombre, estado, plaza: { nombre: plaza } };
}

/**
 * Lee las dos respuestas con las funciones de consulta de la app, como el tablero y Comisiones: GET comisiones con ese
 * global y esos porcentajes, y GET lavanderias con esas filas, en el orden en que vienen.
 */
async function leerLasDos(
  global: GlobalGuardado | null,
  comisiones: LavanderiaGuardada[],
  lista: LavanderiaDelServidor[],
) {
  const respuestas: Record<string, unknown> = {
    [CONTRATO_DE_LAS_COMISIONES.comisiones]: comoSalen({ global, lavanderias: comisiones }),
    [CONTRATO_DE_LAS_LAVANDERIAS.ruta]: { [CONTRATO_DE_LAS_LAVANDERIAS.lista]: lista.map(filaDeLaLista) },
  };
  const pedir: PedirALaAdministracion = async <T>(ruta: string): Promise<ResultadoDeLaAdministracion<T>> => {
    if (!(ruta in respuestas)) {
      throw new Error(`La prueba no contesta ${ruta}`);
    }
    return { ok: true, datos: respuestas[ruta] as T };
  };
  const [deLasComisiones, deLasLavanderias] = await Promise.all([consultarComisiones(pedir), consultarLavanderias(pedir)]);
  if (!deLasComisiones.ok || !deLasLavanderias.ok) {
    throw new Error('Las respuestas de la prueba no son del contrato');
  }
  return { comisiones: deLasComisiones.datos, lavanderias: deLasLavanderias.datos };
}

/** Los nombres de las lavanderías sin comisión que les aplique, en el orden en que salen. */
async function sinComision(
  global: GlobalGuardado | null,
  comisiones: LavanderiaGuardada[],
  lista: LavanderiaDelServidor[],
): Promise<string[]> {
  const leidas = await leerLasDos(global, comisiones, lista);
  return lavanderiasSinComision(leidas.comisiones, leidas.lavanderias).map(({ nombre }) => nombre);
}

describe('administracion-app-E65 y administracion-app-E81: las lavanderías sin comisión que les aplique', () => {
  const TODAS = [ACTIVA_CON_PROPIO, ACTIVA_SIN_PROPIO, PENDIENTE, SUSPENDIDA, DE_BAJA];

  test('cuenta la activa sin propio y sin global, y deja fuera la de baja, también sin propio', async () => {
    // GET comisiones trae todas, en cualquier estado (ComisionesController.php:42): las demás, con su porcentaje propio.
    const nombres = await sinComision(
      null,
      [
        conPropio(ACTIVA_CON_PROPIO, '7.25'),
        conPropio(ACTIVA_SIN_PROPIO, null),
        conPropio(PENDIENTE, '8.00'),
        conPropio(SUSPENDIDA, '9.50'),
        conPropio(DE_BAJA, null),
      ],
      TODAS,
    );

    expect(nombres).toEqual(['Lavandería de prueba 1']);
  });

  test('la pendiente y la suspendida sin comisión también cuentan: solo la de baja se queda fuera', async () => {
    const nombres = await sinComision(
      null,
      [
        conPropio(ACTIVA_CON_PROPIO, '7.25'),
        conPropio(PENDIENTE, null),
        conPropio(SUSPENDIDA, null),
        conPropio(DE_BAJA, null),
      ],
      TODAS,
    );

    expect(nombres).toEqual(['Lavandería de prueba Durango Norte', 'Lavandería de prueba suspendida']);
  });

  test('una que viene en GET comisiones y no en GET lavanderias, porque se borró entre las dos lecturas, no cuenta', async () => {
    const nombres = await sinComision(
      null,
      [conPropio(ACTIVA_CON_PROPIO, '7.25'), conPropio(ACTIVA_SIN_PROPIO, null)],
      [ACTIVA_CON_PROPIO, PENDIENTE, SUSPENDIDA, DE_BAJA],
    );

    expect(nombres).toEqual([]);
  });

  test('sin global, pero con un porcentaje propio en cada una que no está de baja, ninguna', async () => {
    const nombres = await sinComision(
      null,
      [
        conPropio(ACTIVA_CON_PROPIO, '7.25'),
        conPropio(ACTIVA_SIN_PROPIO, '10.00'),
        conPropio(PENDIENTE, '8.00'),
        conPropio(SUSPENDIDA, '9.50'),
        conPropio(DE_BAJA, null),
      ],
      TODAS,
    );

    expect(nombres).toEqual([]);
  });

  test('con global, ninguna: a la que no tiene propio le aplica el global, como lo dice el servidor en "aplica"', async () => {
    const nombres = await sinComision(
      GLOBAL,
      [
        conPropio(ACTIVA_CON_PROPIO, '7.25'),
        conPropio(ACTIVA_SIN_PROPIO, null),
        conPropio(PENDIENTE, null),
        conPropio(DE_BAJA, null),
      ],
      TODAS,
    );

    expect(nombres).toEqual([]);
  });

  test('salen en el orden de GET comisiones, con su fila de esa respuesta, aunque GET lavanderias traiga otro', async () => {
    const leidas = await leerLasDos(
      null,
      [
        conPropio(SUSPENDIDA, null),
        conPropio(ACTIVA_CON_PROPIO, '7.25'),
        conPropio(PENDIENTE, null),
        conPropio(ACTIVA_SIN_PROPIO, null),
      ],
      [...TODAS].reverse(),
    );

    const sin = lavanderiasSinComision(leidas.comisiones, leidas.lavanderias);

    // GET comisiones va por nombre: "Lavandería de prueba 1", la de Durango Centro, la de Durango Norte y la suspendida.
    expect(sin.map(({ nombre }) => nombre)).toEqual([
      'Lavandería de prueba 1',
      'Lavandería de prueba Durango Norte',
      'Lavandería de prueba suspendida',
    ]);
    expect(sin).toEqual(leidas.comisiones.lavanderias.filter(({ aplica }) => aplica === null));
  });
});

/**
 * Un teléfono seis horas al oeste de UTC, sea cual sea la zona del equipo que corre Jest: sus lecturas en hora local
 * salen de la hora en UTC menos seis horas. Poner process.env.TZ dentro de una prueba no cambia la zona: Jest le da a
 * cada archivo una copia de las variables de entorno.
 */
function conElTelefonoAlOesteDeUtc() {
  const SEIS_HORAS = 6 * 60 * 60 * 1000;
  const enLaZona = (instante: Date) => new Date(instante.getTime() - SEIS_HORAS);
  jest.spyOn(Date.prototype, 'getFullYear').mockImplementation(function (this: Date) {
    return enLaZona(this).getUTCFullYear();
  });
  jest.spyOn(Date.prototype, 'getMonth').mockImplementation(function (this: Date) {
    return enLaZona(this).getUTCMonth();
  });
  jest.spyOn(Date.prototype, 'getDate').mockImplementation(function (this: Date) {
    return enLaZona(this).getUTCDate();
  });
  jest.spyOn(Date.prototype, 'getDay').mockImplementation(function (this: Date) {
    return enLaZona(this).getUTCDay();
  });
  jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(SEIS_HORAS / 60_000);
}

describe('administracion-app-E64 y administracion-app-E78: el mes sale de la respuesta, en las tres formas', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const MESES_DEL_ANIO = [
    ['01', 'enero', 'Enero', 'ene.'],
    ['02', 'febrero', 'Febrero', 'feb.'],
    ['03', 'marzo', 'Marzo', 'mar.'],
    ['04', 'abril', 'Abril', 'abr.'],
    ['05', 'mayo', 'Mayo', 'may.'],
    ['06', 'junio', 'Junio', 'jun.'],
    ['07', 'julio', 'Julio', 'jul.'],
    ['08', 'agosto', 'Agosto', 'ago.'],
    ['09', 'septiembre', 'Septiembre', 'sep.'],
    ['10', 'octubre', 'Octubre', 'oct.'],
    ['11', 'noviembre', 'Noviembre', 'nov.'],
    ['12', 'diciembre', 'Diciembre', 'dic.'],
  ] as const;

  test('de rango.desde de noviembre: «Noviembre», «noviembre» y «nov.»', () => {
    expect(mesDeUnaFecha('2026-11-01')).toEqual({ conMayuscula: 'Noviembre', nombre: 'noviembre', abreviado: 'nov.' });
  });

  test('de los periodos del servidor «noviembre 2026» y «octubre 2026», los de la tarjeta de Pedidos', () => {
    expect(mesDeUnPeriodo('noviembre 2026')).toEqual({
      conMayuscula: 'Noviembre',
      nombre: 'noviembre',
      abreviado: 'nov.',
    });
    expect(mesDeUnPeriodo('octubre 2026')).toEqual({ conMayuscula: 'Octubre', nombre: 'octubre', abreviado: 'oct.' });
  });

  test('en enero y en diciembre, de una fecha y de un periodo', () => {
    expect(mesDeUnaFecha('2027-01-01')).toEqual({ conMayuscula: 'Enero', nombre: 'enero', abreviado: 'ene.' });
    expect(mesDeUnaFecha('2026-12-31')).toEqual({ conMayuscula: 'Diciembre', nombre: 'diciembre', abreviado: 'dic.' });
    expect(mesDeUnPeriodo('enero 2027')).toEqual({ conMayuscula: 'Enero', nombre: 'enero', abreviado: 'ene.' });
    expect(mesDeUnPeriodo('diciembre 2026')).toEqual({
      conMayuscula: 'Diciembre',
      nombre: 'diciembre',
      abreviado: 'dic.',
    });
  });

  test.each(MESES_DEL_ANIO)(
    'el mes %s, «%s»: su nombre, con mayúscula y abreviado como el servidor',
    (numero, nombre, conMayuscula, abreviado) => {
      expect(mesDeUnaFecha(`2026-${numero}-15`)).toEqual({ conMayuscula, nombre, abreviado });
      expect(mesDeUnPeriodo(`${nombre} 2026`)).toEqual({ conMayuscula, nombre, abreviado });
    },
  );

  test('el reloj del teléfono no cuenta: con el teléfono ya en enero, la respuesta de noviembre dice noviembre', () => {
    jest.useFakeTimers({ now: new Date(2027, 0, 15, 9, 0) });

    expect(mesDeUnaFecha('2026-11-01')?.conMayuscula).toBe('Noviembre');
    expect(mesDeUnPeriodo('noviembre 2026')?.conMayuscula).toBe('Noviembre');
  });

  test('el primer día y el último del mes se quedan en su mes: se lee del texto, sin la zona del teléfono', () => {
    // Al oeste de UTC, la medianoche en UTC del 1 de noviembre todavía es 31 de octubre. Sin fijar la zona, en una CI en
    // UTC la prueba pasaría aunque el mes se leyera con la del teléfono.
    conElTelefonoAlOesteDeUtc();
    expect(new Date('2026-11-01').getMonth()).toBe(9);

    expect(mesDeUnaFecha('2026-11-01')?.nombre).toBe('noviembre');
    expect(mesDeUnaFecha('2026-11-30')?.nombre).toBe('noviembre');
    expect(mesDeUnaFecha('2026-12-01')?.nombre).toBe('diciembre');
  });

  test('el anuncio de la comparación de Pedidos lleva el periodo completo, con su año: «Octubre 2026»', () => {
    expect(conMayuscula('octubre 2026')).toBe('Octubre 2026');
    expect(conMayuscula('noviembre 2026')).toBe('Noviembre 2026');
  });

  test.each([
    'lun. 30/11/2026',
    'Semana del 30/11/2026',
    'noviembre',
    'brumario 2026',
    '',
    '2026-13-01',
    '2026-00-10',
    '2026-11-01T06:00:00Z',
    '26/11/2026',
  ])('«%s» no es una fecha AAAA-MM-DD ni el periodo de un mes: sin mes', (texto) => {
    expect(mesDeUnaFecha(texto)).toBeNull();
    expect(mesDeUnPeriodo(texto)).toBeNull();
  });
});

describe('administracion-app-E72, administracion-app-E79 y administracion-app-E80: la hora del teléfono, en HH:MM', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test('sin instante, la de ahora, con el reloj de la prueba: «10:42»', () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 26, 10, 42, 30) });

    expect(horaDelTelefono()).toBe('10:42');
  });

  test.each([
    [new Date(2026, 10, 26, 9, 5), '09:05'],
    [new Date(2026, 10, 26, 0, 0), '00:00'],
    [new Date(2026, 10, 26, 23, 59, 59), '23:59'],
  ])('%s, con dos dígitos: «%s»', (instante, hora) => {
    expect(horaDelTelefono(instante)).toBe(hora);
  });

  test('la de una respuesta que llegó antes sigue siendo la suya, para «Sin poner al día desde las»', () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 26, 10, 42) });
    const llegada = new Date();

    jest.advanceTimersByTime(5 * 60 * 1000);

    expect(horaDelTelefono(llegada)).toBe('10:42');
    expect(horaDelTelefono()).toBe('10:47');
  });
});
