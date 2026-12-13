// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, requisitos "Reportes
// financieros en la app" y "Las pantallas del Módulo D con el lenguaje del tablero": administracion-app-E37 (los
// ingresos de un periodo) y administracion-app-E79 (el total en grande y cada día), con E03 (la entrada Ingresos del
// inicio abre su pantalla dentro de la app), E05 (el 401 en la pantalla), E39 y E40 (los dos lugares en espera) y E56
// ("Descargar" sigue al final). Tareas 14.1 y 24.9 de openspec/changes/administracion-en-la-app/tasks.md.
//
// El Módulo D #6 pide "Ingresos por periodo, comisiones y conciliación con Conekta" (NSV-2026-001-v8.pdf:19:ANEXO A,
// Sección A.3). Arthur decidió que la administración lo ve en la app (C-247); cómo, lo decide ADR-0022 (decisiones 9 y
// 11). La regla es la del panel (administracion-E17): las cifras, el rango ajustado y sus textos los da el servidor, y la
// app no calcula ninguno. La pantalla es la P7-09 de la Propuesta 7 (C-249; design.md, sección 4, F-D06, "Los ingresos
// con la Propuesta 7"), con la hoja del rango de la imagen 42 de la Propuesta 6 sin "Este mes" ni "Mes anterior". Los
// reembolsos y ajustes (administracion-app-E39; DD-012 y DD-016) y las comisiones del periodo (administracion-app-E40;
// DD-020) solo dejan su lugar, sin cifra ni descarga. No se pone al día sola.
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado de la
// administración (__tests__/apoyo/administracion.ts), los reportes del contrato de IngresosController
// (__tests__/apoyo/administracion/reportes-financieros.ts) y los temporizadores falsos de Jest en todo el archivo, como
// las pruebas de la consulta periódica (__tests__/pedidos-lavanderia/consulta-periodica.test.tsx): así el reloj se
// adelanta para ver que la pantalla no vuelve a pedir nada; el reloj del teléfono queda en el hoy de la Propuesta 7, el
// jueves 26 de noviembre de 2026 a las 10:42, fuera del marzo de 2027 del servidor simulado, salvo en las pruebas que
// ponen otro día, así ninguna depende del día en que corre; y los dos vuelven a ser los reales después de que cada
// prueba cierra la app.
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { MENSAJES } from '../../src/acceso/mensajes';
import { leerToken } from '../../src/sesion/almacen';
import { color, tipografia } from '../../src/tema/theme';
import {
  abrirLaAppConLaAdministracion,
  PLATAFORMAS,
  respuesta,
  RUTA_DEL_INICIO,
  usarElServidorDeLaAdministracion,
  type Plataforma,
} from '../apoyo/administracion';
import {
  ANTES_DEL_PRIMER_PAGO,
  consultasDeLosIngresos,
  HOY_EN_NOVIEMBRE,
  INGRESOS_DE_MARZO_POR_SEMANA,
  INGRESOS_DE_NOVIEMBRE,
  INGRESOS_DE_NOVIEMBRE_ANTES_DEL_PRIMER_PAGO,
  INGRESOS_DE_NOVIEMBRE_POR_SEMANA,
  INGRESOS_DE_OCTUBRE_Y_NOVIEMBRE,
  INGRESOS_DEL_MES_EN_CURSO,
  MARZO_POR_SEMANA,
  NOVIEMBRE_POR_SEMANA,
  OCTUBRE_Y_NOVIEMBRE_POR_MES,
  RUTA_DE_LOS_INGRESOS,
  usarLosReportesFinancieros,
} from '../apoyo/administracion/reportes-financieros';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaAdministracion('administracion-ingresos');
const reportes = usarLosReportesFinancieros(servidor);

// Más que el intervalo de cualquier consulta periódica de la app (30 s, ADR-0007; 5 s, adenda de ADR-0010).
const CINCO_MINUTOS = 5 * 60_000;

// El reloj del teléfono, fijo: con el de la máquina, el día que corre la prueba podría caer en el rango de la respuesta y
// llevar "hoy, en curso" donde la prueba no lo espera.
beforeEach(() => {
  jest.useFakeTimers({ now: HOY_EN_NOVIEMBRE });
});

afterEach(() => {
  jest.useRealTimers();
});

const RUTA_DE_LA_PANTALLA = '/administracion/ingresos';
const FECHA_INVALIDA = 'Escribe la fecha como DD/MM/AAAA.';

/** Lo que dice la tarjeta del rango bajo el rango: la hora del teléfono en que llegó la respuesta (P7-09). */
const AL_DIA_A_LAS = (hora: string) => `Al día a las ${hora}. Esta pantalla no se pone al día sola.`;

const DEL_MAS_RECIENTE = 'Del más reciente al más antiguo.';
const DE_LA_BARRA_DE_HOY = 'La barra de hoy va sin relleno: el día sigue en curso.';

async function abrirLosIngresos(plataforma: Plataforma, descripcion = INGRESOS_DEL_MES_EN_CURSO.rango.descripcion) {
  await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LA_PANTALLA);
  await screen.findByText(descripcion);
}

/**
 * Sin rango elegido, el servidor responde el mes en curso de la Propuesta 7: noviembre hasta el jueves 26, por día, con
 * sus 31 pagos (administracion-app-E79). Con el reloj del teléfono en ese jueves a las 10:42.
 */
async function abrirNoviembre(plataforma: Plataforma) {
  jest.setSystemTime(HOY_EN_NOVIEMBRE);
  servidor().interceptar = ({ metodo, ruta }) =>
    metodo === 'GET' && ruta === RUTA_DE_LOS_INGRESOS ? respuesta(200, INGRESOS_DE_NOVIEMBRE) : undefined;
  await abrirLosIngresos(plataforma, INGRESOS_DE_NOVIEMBRE.rango.descripcion);
}

/** "Ingresos del periodo", el total en grande y sus pagos, como los lee el lector de pantalla. */
function totalDelPeriodo(): string {
  return screen.getByTestId('ingresos-del-periodo').props.accessibilityLabel as string;
}

/** Cada renglón de "Lo que todavía no entra en estas cifras", como lo lee el lector de pantalla, en su orden. */
function loQueTodaviaNoEntra(): string[] {
  return within(screen.getByTestId('lo-que-todavia-no-entra'))
    .getAllByTestId(/^renglon-/)
    .map((renglon) => renglon.props.accessibilityLabel as string);
}

/** El anuncio de las barras de cada periodo: lo que cuentan y cada periodo, en el orden de la vista. */
function anuncioDeCadaPeriodo(): string {
  return within(screen.getByTestId('cada-periodo')).getByRole('image').props.accessibilityLabel as string;
}

/** El primer día de cada periodo, en el orden de la vista. */
function periodosALaVista(): string[] {
  return within(screen.getByTestId('cada-periodo'))
    .getAllByTestId(/^barras-de-cada-periodo-renglon-/)
    .map((renglon) => (renglon.props.testID as string).replace('barras-de-cada-periodo-renglon-', ''));
}

/** Lo que dice el renglón de un periodo, en el orden de la vista: su nombre, su detalle, sus pagos y sus ingresos. */
function textosDelPeriodo(inicio: string): string[] {
  return within(screen.getByTestId(`barras-de-cada-periodo-renglon-${inicio}`))
    .getAllByText(/.+/)
    .map((texto) => texto.props.children as string);
}

/** La barra de un periodo, o null si va con su raya. */
function barraDe(inicio: string) {
  return screen.queryByTestId(`barras-de-cada-periodo-barra-${inicio}`);
}

/** El "hoy, en curso" o el "en curso" de cada periodo que lo lleva. */
function enCurso(): string[] {
  return within(screen.getByTestId('cada-periodo'))
    .queryAllByText(/en curso$/)
    .map((texto) => texto.props.children as string);
}

/** La hoja "Rango y granularidad", abierta con "Cambiar". */
async function abrirLaHoja() {
  await fireEvent.press(screen.getByRole('link', { name: 'Cambiar' }));
  return within(await screen.findByTestId('hoja-del-rango'));
}

/** Aplica en la hoja otro rango, con lo que ya trae y la granularidad, y espera el rango que da el servidor. */
async function aplicar(granularidad: 'Día' | 'Semana' | 'Mes', descripcion: string, desde?: string) {
  const hoja = await abrirLaHoja();
  if (desde !== undefined) {
    await fireEvent.changeText(hoja.getByLabelText('Desde'), desde);
  }
  await fireEvent.press(hoja.getByRole('tab', { name: granularidad }));
  await fireEvent.press(hoja.getByRole('button', { name: 'Aplicar' }));
  await screen.findByText(descripcion);
}

function estiloPlano(elemento: { props: { style?: unknown } }) {
  return StyleSheet.flatten(elemento.props.style as never) ?? {};
}

// El orden de las partes sin depender de medidas: recorre el árbol de arriba abajo, junta los textos y los testID (como
// "#testID") y devuelve las marcas que aparecen en ese orden, hasta la primera que falta o que llega antes de tiempo.
// Vive en cada archivo, como en __tests__/piezas/aspecto.test.tsx.
interface Nodo {
  props: Record<string, unknown>;
  children: readonly (Nodo | string)[];
}

function enOrden(marcas: readonly string[]): string[] {
  const partes: string[] = [];
  const visitar = (nodo: Nodo | string) => {
    if (typeof nodo === 'string') {
      partes.push(nodo);
      return;
    }
    if (typeof nodo.props.testID === 'string') {
      partes.push(`#${nodo.props.testID}`);
    }
    nodo.children.forEach(visitar);
  };
  visitar(screen.container as unknown as Nodo);

  const encontradas: string[] = [];
  let desde = 0;
  for (const marca of marcas) {
    const indice = partes.indexOf(marca, desde);
    if (indice < 0) {
      break;
    }
    encontradas.push(marca);
    desde = indice + 1;
  }
  return encontradas;
}

describe('administracion-app-E03: la entrada Ingresos abre su pantalla dentro de la app', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E03 — (%s) "Ingresos" del inicio abre la pantalla de los ingresos y "Regresar" vuelve al inicio',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
      await screen.findByRole('header', { name: 'Administración' });

      await fireEvent.press(screen.getByRole('link', { name: 'Ingresos' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LA_PANTALLA));
      expect(await screen.findByRole('header', { name: 'Ingresos' })).toBeOnTheScreen();
      expect(await screen.findByText(INGRESOS_DEL_MES_EN_CURSO.rango.descripcion)).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('button', { name: 'Regresar' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));
    },
  );
});

describe('administracion-app-E37: los ingresos de un periodo', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E37 — (%s) sin rango elegido ve el que da el servidor, el mes en curso hasta hoy por día: el total, cuántos pagos son y el ingreso de cada día, con las cifras del servidor',
    async (plataforma) => {
      await abrirLosIngresos(plataforma);

      // Sin rango elegido, la app no manda filtros: el rango es el que da el servidor (Rango::deLosFiltros()).
      expect(consultasDeLosIngresos(servidor())).toEqual([{}]);
      expect(screen.getByText('Del 01/03/2027 al 05/03/2027, por día')).toBeOnTheScreen();
      expect(totalDelPeriodo()).toBe('Ingresos del periodo: $150.00. 1 pago confirmado por la pasarela');
      expect(loQueTodaviaNoEntra()).toEqual([
        'Reembolsos y ajustes: Por confirmar · DD-012, DD-016',
        'Comisiones del periodo: Por confirmar · DD-020',
      ]);
      // Cada día del rango, también los que no tienen pagos, del más reciente al más antiguo.
      expect(anuncioDeCadaPeriodo()).toBe(
        'Ingresos por día. vie. 05/03/2027: $150.00, 1 pago; jue. 04/03/2027: $0.00, 0 pagos; ' +
          'mié. 03/03/2027: $0.00, 0 pagos; mar. 02/03/2027: $0.00, 0 pagos; lun. 01/03/2027: $0.00, 0 pagos',
      );
      // Lo mismo, a la vista: el bloque "Cada día", con sus columnas.
      const bloque = within(screen.getByTestId('cada-periodo'));
      expect(bloque.getByRole('header', { name: 'Cada día' })).toBeOnTheScreen();
      for (const columna of ['Periodo', 'Pagos', 'Ingresos']) {
        expect(bloque.getByText(columna, { includeHiddenElements: true })).toBeOnTheScreen();
      }
      expect(textosDelPeriodo('2027-03-05')).toEqual(['vie. 05/03/2027', '1', '$150.00']);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E37 — (%s) con el rango elegido, marzo por semana, la app pide GET /administracion/ingresos con desde, hasta y granularidad y ve el total, los pagos y el ingreso de cada semana del rango ajustado',
    async (plataforma) => {
      await abrirLosIngresos(plataforma);

      const hoja = await abrirLaHoja();
      await fireEvent.changeText(hoja.getByLabelText('Hasta'), '31032027');
      await fireEvent.press(hoja.getByRole('tab', { name: 'Semana' }));
      await fireEvent.press(hoja.getByRole('button', { name: 'Aplicar' }));

      expect(await screen.findByText(INGRESOS_DE_MARZO_POR_SEMANA.rango.descripcion)).toBeOnTheScreen();
      expect(screen.queryByTestId('hoja-del-rango')).not.toBeOnTheScreen();
      expect(consultasDeLosIngresos(servidor())).toEqual([{}, MARZO_POR_SEMANA]);
      expect(totalDelPeriodo()).toBe('Ingresos del periodo: $350.00. 2 pagos confirmados por la pasarela');
      expect(loQueTodaviaNoEntra()).toEqual([
        'Reembolsos y ajustes: Por confirmar · DD-012, DD-016',
        'Comisiones del periodo: Por confirmar · DD-020',
      ]);
      expect(anuncioDeCadaPeriodo()).toBe(
        'Ingresos por semana. Semana del 29/03/2027: $0.00, 0 pagos; Semana del 22/03/2027: $200.00, 1 pago; ' +
          'Semana del 15/03/2027: $0.00, 0 pagos; Semana del 08/03/2027: $0.00, 0 pagos; ' +
          'Semana del 01/03/2027: $150.00, 1 pago',
      );
      expect(within(screen.getByTestId('cada-periodo')).getByRole('header', { name: 'Cada semana' })).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E37 — (%s) la hoja del rango: las dos fechas con las del rango en uso, "Ver por" con Día, Semana o Mes, cómo se ajusta el rango con los días que dio el servidor, sin "Este mes" ni "Mes anterior"; "Cerrar" no pide nada',
    async (plataforma) => {
      await abrirLosIngresos(plataforma);

      let hoja = await abrirLaHoja();
      expect(hoja.getByRole('header', { name: 'Rango y granularidad' })).toBeOnTheScreen();
      // Sin rango elegido, los campos traen el que usó el servidor.
      expect(hoja.getByLabelText('Desde').props.value).toBe('01/03/2027');
      expect(hoja.getByLabelText('Hasta').props.value).toBe('05/03/2027');
      expect(hoja.getByText('Ver por')).toBeOnTheScreen();
      expect(hoja.getAllByRole('tab').map((pestana) => within(pestana).getByText(/.+/).props.children)).toEqual([
        'Día',
        'Semana',
        'Mes',
      ]);
      expect(hoja.getByRole('tab', { name: 'Día' })).toBeSelected();
      // Los atajos son de los indicadores: administracion-app-E37 no los nombra.
      expect(hoja.queryByText('Este mes')).not.toBeOnTheScreen();
      expect(hoja.queryByText('Mes anterior')).not.toBeOnTheScreen();
      // Cómo se ajusta el rango; sus días, solo los que ya dio el servidor.
      await fireEvent.press(hoja.getByRole('tab', { name: 'Mes' }));
      expect(hoja.getByText('Por mes, el rango se ajusta a meses completos, del día 1 al último día.')).toBeOnTheScreen();

      await fireEvent.press(hoja.getByRole('button', { name: 'Cerrar' }));

      expect(screen.queryByTestId('hoja-del-rango')).not.toBeOnTheScreen();
      expect(consultasDeLosIngresos(servidor())).toEqual([{}]);
      expect(screen.getByText(INGRESOS_DEL_MES_EN_CURSO.rango.descripcion)).toBeOnTheScreen();

      // Con marzo por semana aplicado, la hoja vuelve con lo que se escribió y el rango ajustado que dio el servidor.
      hoja = await abrirLaHoja();
      expect(hoja.getByRole('tab', { name: 'Día' })).toBeSelected();
      await fireEvent.changeText(hoja.getByLabelText('Hasta'), '31/03/2027');
      await fireEvent.press(hoja.getByRole('tab', { name: 'Semana' }));
      expect(
        hoja.getByText('Por semana, el rango se ajusta a semanas completas, de lunes a domingo.'),
      ).toBeOnTheScreen();
      await fireEvent.press(hoja.getByRole('button', { name: 'Aplicar' }));
      await screen.findByText(INGRESOS_DE_MARZO_POR_SEMANA.rango.descripcion);

      hoja = await abrirLaHoja();
      expect(hoja.getByLabelText('Desde').props.value).toBe('01/03/2027');
      expect(hoja.getByLabelText('Hasta').props.value).toBe('31/03/2027');
      expect(hoja.getByRole('tab', { name: 'Semana' })).toBeSelected();
      expect(
        hoja.getByText(
          'Por semana, el rango se ajusta a semanas completas, de lunes a domingo: del 01/03/2027 al 04/04/2027.',
        ),
      ).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E37 — (%s) la hoja no aplica una fecha a medias o que no existe: lo dice junto a su campo y sigue abierta; un campo vacío sí se aplica y el servidor pone el suyo',
    async (plataforma) => {
      await abrirLosIngresos(plataforma);
      // Sin "desde", el servidor pone el día 1 del mes en curso: marzo de 2027, como el resto de las pruebas.
      reportes().responderIngresos({ hasta: '2027-03-31', granularidad: 'semana' }, INGRESOS_DE_MARZO_POR_SEMANA);

      const hoja = await abrirLaHoja();
      await fireEvent.press(hoja.getByRole('tab', { name: 'Semana' }));
      for (const [desde, hasta, conError] of [
        ['01/03/2027', '31/02/2027', 'hasta'],
        ['05/03/202', '31/03/2027', 'desde'],
      ] as const) {
        await fireEvent.changeText(hoja.getByLabelText('Desde'), desde);
        await fireEvent.changeText(hoja.getByLabelText('Hasta'), hasta);
        await fireEvent.press(hoja.getByRole('button', { name: 'Aplicar' }));

        expect(screen.getByTestId('hoja-del-rango')).toBeOnTheScreen();
        expect(within(hoja.getByTestId(`campo-${conError}`)).getByText(FECHA_INVALIDA)).toBeOnTheScreen();
        expect(hoja.getAllByText(FECHA_INVALIDA)).toHaveLength(1);
        expect(consultasDeLosIngresos(servidor())).toEqual([{}]);
      }

      await fireEvent.changeText(hoja.getByLabelText('Desde'), '');
      await fireEvent.press(hoja.getByRole('button', { name: 'Aplicar' }));

      expect(await screen.findByText(INGRESOS_DE_MARZO_POR_SEMANA.rango.descripcion)).toBeOnTheScreen();
      expect(screen.queryByTestId('hoja-del-rango')).not.toBeOnTheScreen();
      expect(consultasDeLosIngresos(servidor())).toEqual([{}, { hasta: '2027-03-31', granularidad: 'semana' }]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E37 — (%s) los reembolsos y ajustes y las comisiones del periodo dejan su lugar con "Por confirmar" y su DD, sin cifra ni descarga',
    async (plataforma) => {
      await abrirLosIngresos(plataforma);

      const reembolsos = within(screen.getByTestId('renglon-reembolsos-y-ajustes'));
      expect(reembolsos.getByText('Reembolsos y ajustes')).toBeOnTheScreen();
      expect(reembolsos.getByText('Por confirmar · DD-012, DD-016')).toBeOnTheScreen();
      expect(reembolsos.queryByText(/\$/)).not.toBeOnTheScreen();
      const comisiones = within(screen.getByTestId('renglon-comisiones-del-periodo'));
      expect(comisiones.getByText('Comisiones del periodo')).toBeOnTheScreen();
      expect(comisiones.getByText('Por confirmar · DD-020')).toBeOnTheScreen();
      expect(comisiones.queryByText(/\$/)).not.toBeOnTheScreen();
      // Ninguno de los dos ofrece su descarga: el único "Descargar" de la pantalla es el de los ingresos (tarea 20.1;
      // administracion-app-E63, en descargas.test.tsx).
      expect(reembolsos.queryByText('Descargar')).not.toBeOnTheScreen();
      expect(comisiones.queryByText('Descargar')).not.toBeOnTheScreen();
      expect(screen.getAllByRole('button', { name: 'Descargar' })).toHaveLength(1);
    },
  );
});

describe('administracion-app-E79: Ingresos, el total en grande y cada día', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) sin rango elegido, el de administracion-app-E37 en su tarjeta con "Cambiar" y la hora en que llegó; "Ingresos del periodo" con el total en grande y "31 pagos confirmados por la pasarela"; "Lo que todavía no entra en estas cifras" sin cifra; "Cada día"; y "Descargar" al final',
    async (plataforma) => {
      await abrirNoviembre(plataforma);

      // El rango de administracion-app-E37, sin filtros: el mismo de la tarjeta de Ingresos del tablero.
      expect(consultasDeLosIngresos(servidor())).toEqual([{}]);
      const rango = within(screen.getByTestId('tarjeta-del-rango'));
      expect(rango.getByText('Del 01/11/2026 al 26/11/2026, por día')).toBeOnTheScreen();
      expect(rango.getByText(AL_DIA_A_LAS('10:42'))).toBeOnTheScreen();
      expect(rango.getByRole('link', { name: 'Cambiar' })).toBeOnTheScreen();

      // El total en grande, con los pagos debajo: total.ingresos_texto y total.pagos.
      const total = within(screen.getByTestId('ingresos-del-periodo'));
      expect(total.getByText('Ingresos del periodo')).toBeOnTheScreen();
      expect(total.getByText('$7,750.00')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.despliegue,
        fontVariant: ['tabular-nums'],
      });
      expect(total.getByText('31 pagos confirmados por la pasarela')).toHaveStyle({
        color: color.semantico.texto_suave,
      });
      expect(totalDelPeriodo()).toBe('Ingresos del periodo: $7,750.00. 31 pagos confirmados por la pasarela');

      // Lo que espera una DD, en su tarjeta, sin cifra (administracion-app-E39 y E40).
      const noEntra = within(screen.getByTestId('lo-que-todavia-no-entra'));
      expect(noEntra.getByText('Lo que todavía no entra en estas cifras')).toBeOnTheScreen();
      expect(loQueTodaviaNoEntra()).toEqual([
        'Reembolsos y ajustes: Por confirmar · DD-012, DD-016',
        'Comisiones del periodo: Por confirmar · DD-020',
      ]);
      expect(noEntra.queryByText(/\$/)).not.toBeOnTheScreen();

      // "Cada día", con su explicación en la letra menor y suave (.menor .suave) y las columnas.
      const bloque = within(screen.getByTestId('cada-periodo'));
      expect(bloque.getByRole('header', { name: 'Cada día' })).toBeOnTheScreen();
      expect(bloque.getByText(`${DEL_MAS_RECIENTE} ${DE_LA_BARRA_DE_HOY}`)).toHaveStyle({
        color: color.semantico.texto_suave,
        fontSize: tipografia.escala.menor,
      });
      for (const columna of ['Periodo', 'Pagos', 'Ingresos']) {
        expect(bloque.getByText(columna, { includeHiddenElements: true })).toBeOnTheScreen();
      }

      // De arriba abajo, en el orden de P7-09: la tarjeta del rango, el total, lo que no entra, cada día y "Descargar".
      const partes = ['#tarjeta-del-rango', '#ingresos-del-periodo', '#lo-que-todavia-no-entra', '#cada-periodo', 'Descargar'];
      expect(enOrden(partes)).toEqual(partes);
      expect(screen.getAllByRole('button', { name: 'Descargar' })).toHaveLength(1);
      // Sin la tabla de la imagen 31.
      expect(screen.queryByTestId('tabla-de-los-periodos')).not.toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) "Cada día" va del más reciente al más antiguo, con su barra del largo de sus ingresos, sus pagos y su ingreso; los días sin pagos, con su raya y "$0.00"; el de hoy, "hoy, en curso" y sin relleno',
    async (plataforma) => {
      await abrirNoviembre(plataforma);

      // Cada periodo de la respuesta, también los días sin pagos, al revés.
      expect(periodosALaVista()).toEqual(INGRESOS_DE_NOVIEMBRE.periodos.map(({ inicio }) => inicio).reverse());
      expect(periodosALaVista()).toHaveLength(26);

      // Hoy, el jueves 26: su nombre, "hoy, en curso", sus pagos y su ingreso; la barra sin relleno, con el borde.
      expect(textosDelPeriodo('2026-11-26')).toEqual(['jue. 26/11/2026', 'hoy, en curso', '1', '$250.00']);
      expect(barraDe('2026-11-26')).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderColor: color.semantico.accion,
        width: '50%',
      });
      expect(enCurso()).toEqual(['hoy, en curso']);

      // Los demás, llenos, del largo de sus ingresos frente al mayor del rango ($500.00).
      expect(textosDelPeriodo('2026-11-24')).toEqual(['mar. 24/11/2026', '2', '$500.00']);
      expect(barraDe('2026-11-24')).toHaveStyle({ backgroundColor: color.semantico.accion, width: '100%' });
      expect(textosDelPeriodo('2026-11-25')).toEqual(['mié. 25/11/2026', '1', '$250.00']);
      expect(barraDe('2026-11-25')).toHaveStyle({ backgroundColor: color.semantico.accion, width: '50%' });
      expect(estiloPlano(barraDe('2026-11-25') as never).borderWidth).toBeUndefined();

      // Los días sin pagos: su raya, su 0 y "$0.00".
      for (const [inicio, nombre] of [
        ['2026-11-13', 'vie. 13/11/2026'],
        ['2026-11-06', 'vie. 06/11/2026'],
        ['2026-11-01', 'dom. 01/11/2026'],
      ]) {
        expect(textosDelPeriodo(inicio)).toEqual([nombre, '0', '$0.00']);
        expect(barraDe(inicio)).not.toBeOnTheScreen();
        expect(screen.getByTestId(`barras-de-cada-periodo-raya-${inicio}`)).toBeOnTheScreen();
      }
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) el lector de pantalla lee cada periodo en el orden de la vista, con su ingreso y "1 pago" o "N pagos"',
    async (plataforma) => {
      await abrirNoviembre(plataforma);

      expect(anuncioDeCadaPeriodo()).toBe(
        'Ingresos por día. jue. 26/11/2026: $250.00, 1 pago; mié. 25/11/2026: $250.00, 1 pago; ' +
          'mar. 24/11/2026: $500.00, 2 pagos; lun. 23/11/2026: $250.00, 1 pago; dom. 22/11/2026: $250.00, 1 pago; ' +
          'sáb. 21/11/2026: $500.00, 2 pagos; vie. 20/11/2026: $250.00, 1 pago; jue. 19/11/2026: $250.00, 1 pago; ' +
          'mié. 18/11/2026: $500.00, 2 pagos; mar. 17/11/2026: $250.00, 1 pago; lun. 16/11/2026: $500.00, 2 pagos; ' +
          'dom. 15/11/2026: $250.00, 1 pago; sáb. 14/11/2026: $500.00, 2 pagos; vie. 13/11/2026: $0.00, 0 pagos; ' +
          'jue. 12/11/2026: $250.00, 1 pago; mié. 11/11/2026: $250.00, 1 pago; mar. 10/11/2026: $500.00, 2 pagos; ' +
          'lun. 09/11/2026: $250.00, 1 pago; dom. 08/11/2026: $500.00, 2 pagos; sáb. 07/11/2026: $250.00, 1 pago; ' +
          'vie. 06/11/2026: $0.00, 0 pagos; jue. 05/11/2026: $250.00, 1 pago; mié. 04/11/2026: $500.00, 2 pagos; ' +
          'mar. 03/11/2026: $250.00, 1 pago; lun. 02/11/2026: $250.00, 1 pago; dom. 01/11/2026: $0.00, 0 pagos',
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) con un solo pago en el periodo, "1 pago confirmado por la pasarela", y el día de hoy en curso',
    async (plataforma) => {
      // Hoy, el viernes 5 de marzo de 2027, el último día del mes en curso del servidor simulado.
      jest.setSystemTime(new Date(2027, 2, 5, 9, 5));
      await abrirLosIngresos(plataforma);

      expect(within(screen.getByTestId('ingresos-del-periodo')).getByText('1 pago confirmado por la pasarela')).toBeOnTheScreen();
      expect(screen.getByText(AL_DIA_A_LAS('09:05'))).toBeOnTheScreen();
      expect(textosDelPeriodo('2027-03-05')).toEqual(['vie. 05/03/2027', 'hoy, en curso', '1', '$150.00']);
      expect(enCurso()).toEqual(['hoy, en curso']);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) hoy antes del primer pago, el día de hoy dice "hoy, en curso" con su raya, su 0 y "$0.00", y la explicación no habla de una barra que no se ve',
    async (plataforma) => {
      jest.setSystemTime(ANTES_DEL_PRIMER_PAGO);
      servidor().interceptar = ({ metodo, ruta }) =>
        metodo === 'GET' && ruta === RUTA_DE_LOS_INGRESOS
          ? respuesta(200, INGRESOS_DE_NOVIEMBRE_ANTES_DEL_PRIMER_PAGO)
          : undefined;
      await abrirLosIngresos(plataforma, INGRESOS_DE_NOVIEMBRE_ANTES_DEL_PRIMER_PAGO.rango.descripcion);

      expect(screen.getByText(AL_DIA_A_LAS('08:15'))).toBeOnTheScreen();
      // Hoy, el viernes 27, en curso y todavía en 0: su raya, no una barra sin relleno.
      expect(textosDelPeriodo('2026-11-27')).toEqual(['vie. 27/11/2026', 'hoy, en curso', '0', '$0.00']);
      expect(enCurso()).toEqual(['hoy, en curso']);
      expect(barraDe('2026-11-27')).not.toBeOnTheScreen();
      expect(screen.getByTestId('barras-de-cada-periodo-raya-2026-11-27')).toBeOnTheScreen();
      // La explicación dice solo lo que se ve (design.md, sección 5, «Lo que se decide aquí», 16).
      const bloque = within(screen.getByTestId('cada-periodo'));
      expect(bloque.getByText(DEL_MAS_RECIENTE)).toBeOnTheScreen();
      expect(bloque.queryByText(new RegExp(DE_LA_BARRA_DE_HOY))).not.toBeOnTheScreen();
      // Los días de antes, con su barra llena, del largo de sus ingresos frente al mayor del rango.
      expect(barraDe('2026-11-26')).toHaveStyle({ backgroundColor: color.semantico.accion, width: '50%' });
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) por día, un rango que ya pasó no lleva ningún día en curso, y la explicación queda en "Del más reciente al más antiguo."',
    async (plataforma) => {
      // El miércoles 10 de marzo de 2027, después del rango del servidor simulado, del 1 al 5 de marzo.
      jest.setSystemTime(new Date(2027, 2, 10, 9, 5));
      await abrirLosIngresos(plataforma);

      const bloque = within(screen.getByTestId('cada-periodo'));
      expect(bloque.getByRole('header', { name: 'Cada día' })).toBeOnTheScreen();
      expect(enCurso()).toEqual([]);
      expect(bloque.getByText(DEL_MAS_RECIENTE)).toBeOnTheScreen();
      expect(bloque.queryByText(new RegExp(DE_LA_BARRA_DE_HOY))).not.toBeOnTheScreen();
      expect(textosDelPeriodo('2027-03-05')).toEqual(['vie. 05/03/2027', '1', '$150.00']);
      expect(barraDe('2027-03-05')).toHaveStyle({ backgroundColor: color.semantico.accion, width: '100%' });
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) por semana, el bloque se llama "Cada semana" y la semana que contiene hoy dice "en curso" y va sin relleno; "Al día a las" es la hora en que llegó la nueva respuesta',
    async (plataforma) => {
      await abrirNoviembre(plataforma);
      reportes().responderIngresos(NOVIEMBRE_POR_SEMANA, INGRESOS_DE_NOVIEMBRE_POR_SEMANA);
      jest.setSystemTime(new Date(2026, 10, 26, 10, 50));

      // La hoja trae los días del rango en uso: solo cambia la granularidad.
      await aplicar('Semana', INGRESOS_DE_NOVIEMBRE_POR_SEMANA.rango.descripcion);

      expect(consultasDeLosIngresos(servidor())).toEqual([{}, NOVIEMBRE_POR_SEMANA]);
      expect(within(screen.getByTestId('tarjeta-del-rango')).getByText(AL_DIA_A_LAS('10:50'))).toBeOnTheScreen();
      expect(totalDelPeriodo()).toBe('Ingresos del periodo: $7,750.00. 31 pagos confirmados por la pasarela');
      const bloque = within(screen.getByTestId('cada-periodo'));
      expect(bloque.getByRole('header', { name: 'Cada semana' })).toBeOnTheScreen();
      expect(bloque.queryByRole('header', { name: 'Cada día' })).not.toBeOnTheScreen();
      // Ninguna barra es la de hoy: la explicación no habla de ella.
      expect(bloque.getByText(DEL_MAS_RECIENTE)).toBeOnTheScreen();
      expect(bloque.queryByText(new RegExp(DE_LA_BARRA_DE_HOY))).not.toBeOnTheScreen();

      expect(periodosALaVista()).toEqual(['2026-11-23', '2026-11-16', '2026-11-09', '2026-11-02', '2026-10-26']);
      expect(textosDelPeriodo('2026-11-23')).toEqual(['Semana del 23/11/2026', 'en curso', '5', '$1,250.00']);
      expect(enCurso()).toEqual(['en curso']);
      expect(barraDe('2026-11-23')).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderColor: color.semantico.accion,
        width: '50%',
      });
      expect(barraDe('2026-11-16')).toHaveStyle({ backgroundColor: color.semantico.accion, width: '100%' });
      expect(textosDelPeriodo('2026-10-26')).toEqual(['Semana del 26/10/2026', '0', '$0.00']);
      expect(anuncioDeCadaPeriodo()).toBe(
        'Ingresos por semana. Semana del 23/11/2026: $1,250.00, 5 pagos; Semana del 16/11/2026: $2,500.00, 10 pagos; ' +
          'Semana del 09/11/2026: $2,000.00, 8 pagos; Semana del 02/11/2026: $2,000.00, 8 pagos; ' +
          'Semana del 26/10/2026: $0.00, 0 pagos',
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) por mes, el bloque se llama "Cada mes" y el mes que contiene hoy dice "en curso" y va sin relleno',
    async (plataforma) => {
      await abrirNoviembre(plataforma);
      reportes().responderIngresos(OCTUBRE_Y_NOVIEMBRE_POR_MES, INGRESOS_DE_OCTUBRE_Y_NOVIEMBRE);

      await aplicar('Mes', INGRESOS_DE_OCTUBRE_Y_NOVIEMBRE.rango.descripcion, '01/10/2026');

      expect(consultasDeLosIngresos(servidor())).toEqual([{}, OCTUBRE_Y_NOVIEMBRE_POR_MES]);
      expect(within(screen.getByTestId('cada-periodo')).getByRole('header', { name: 'Cada mes' })).toBeOnTheScreen();
      expect(periodosALaVista()).toEqual(['2026-11-01', '2026-10-01']);
      expect(textosDelPeriodo('2026-11-01')).toEqual(['noviembre 2026', 'en curso', '31', '$7,750.00']);
      expect(textosDelPeriodo('2026-10-01')).toEqual(['octubre 2026', '24', '$6,000.00']);
      expect(enCurso()).toEqual(['en curso']);
      expect(barraDe('2026-11-01')).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderColor: color.semantico.accion,
        width: '100%',
      });
      expect(barraDe('2026-10-01')).toHaveStyle({ backgroundColor: color.semantico.accion });
      expect(anuncioDeCadaPeriodo()).toBe(
        'Ingresos por mes. noviembre 2026: $7,750.00, 31 pagos; octubre 2026: $6,000.00, 24 pagos',
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) un rango que no llega al día del teléfono no lleva ningún periodo en curso: todas sus barras van llenas',
    async (plataforma) => {
      await abrirNoviembre(plataforma);

      // Marzo de 2027 por semana, meses después del jueves 26 de noviembre de 2026.
      const hoja = await abrirLaHoja();
      await fireEvent.changeText(hoja.getByLabelText('Desde'), '01/03/2027');
      await fireEvent.changeText(hoja.getByLabelText('Hasta'), '31/03/2027');
      await fireEvent.press(hoja.getByRole('tab', { name: 'Semana' }));
      await fireEvent.press(hoja.getByRole('button', { name: 'Aplicar' }));
      await screen.findByText(INGRESOS_DE_MARZO_POR_SEMANA.rango.descripcion);

      expect(enCurso()).toEqual([]);
      expect(within(screen.getByTestId('cada-periodo')).getByText(DEL_MAS_RECIENTE)).toBeOnTheScreen();
      for (const inicio of ['2027-03-01', '2027-03-22']) {
        expect(barraDe(inicio)).toHaveStyle({ backgroundColor: color.semantico.accion });
      }
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) con la pantalla abierta, el tiempo pasa y no se pide nada ni cambia la hora de "Al día a las"',
    async (plataforma) => {
      await abrirNoviembre(plataforma);

      await act(() => jest.advanceTimersByTimeAsync(CINCO_MINUTOS));

      expect(consultasDeLosIngresos(servidor())).toEqual([{}]);
      expect(screen.getByText(AL_DIA_A_LAS('10:42'))).toBeOnTheScreen();
      expect(screen.queryByText(AL_DIA_A_LAS('10:47'))).not.toBeOnTheScreen();
    },
  );
});

// Lo general de la app, sin escenario propio: administracion-app-E37 no habla de la conexión.
describe('los ingresos sin conexión, como el resto de la app', () => {
  test(
    'comportamiento general de la app, sin escenario propio — sin conexión, los ingresos lo dicen y "Intentar de nuevo" los vuelve a pedir',
    async () => {
      let sinConexion = true;
      servidor().interceptar = ({ ruta }) => {
        if (sinConexion && ruta.startsWith(RUTA_DE_LOS_INGRESOS)) {
          throw new TypeError('Network request failed');
        }
        return undefined;
      };
      await abrirLaAppConLaAdministracion('android', RUTA_DE_LA_PANTALLA);

      expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
      sinConexion = false;
      await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

      expect(await screen.findByText(INGRESOS_DEL_MES_EN_CURSO.rango.descripcion)).toBeOnTheScreen();
      expect(screen.queryByText(MENSAJES.sinConexion)).not.toBeOnTheScreen();
    },
  );

  test(
    'comportamiento general de la app, sin escenario propio — mientras llegan, "Cargando los ingresos…" va en la letra del cuerpo, como en las demás pantallas de la administración',
    async () => {
      let soltar = () => {};
      servidor().interceptar = ({ metodo, ruta }) =>
        metodo === 'GET' && ruta === RUTA_DE_LOS_INGRESOS
          ? new Promise((resolver) => {
              soltar = () => resolver(respuesta(200, INGRESOS_DEL_MES_EN_CURSO));
            })
          : undefined;
      await abrirLaAppConLaAdministracion('android', RUTA_DE_LA_PANTALLA);

      expect(await screen.findByText('Cargando los ingresos…')).toHaveStyle({
        color: color.semantico.texto_suave,
        fontSize: tipografia.escala.cuerpo,
      });
      await act(async () => soltar());

      expect(await screen.findByText(INGRESOS_DEL_MES_EN_CURSO.rango.descripcion)).toBeOnTheScreen();
      expect(screen.queryByText('Cargando los ingresos…')).not.toBeOnTheScreen();
    },
  );
});

describe('administracion-app-E37: la pantalla no se pone al día sola', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E37 — (%s) con la pantalla abierta, el tiempo pasa y la app no vuelve a pedir los ingresos, con el rango o sin él',
    async (plataforma) => {
      await abrirLosIngresos(plataforma);

      await act(() => jest.advanceTimersByTimeAsync(CINCO_MINUTOS));
      expect(consultasDeLosIngresos(servidor())).toEqual([{}]);

      const hoja = await abrirLaHoja();
      await fireEvent.changeText(hoja.getByLabelText('Hasta'), '31/03/2027');
      await fireEvent.press(hoja.getByRole('tab', { name: 'Semana' }));
      await fireEvent.press(hoja.getByRole('button', { name: 'Aplicar' }));
      await screen.findByText(INGRESOS_DE_MARZO_POR_SEMANA.rango.descripcion);

      await act(() => jest.advanceTimersByTimeAsync(CINCO_MINUTOS));
      expect(consultasDeLosIngresos(servidor())).toEqual([{}, MARZO_POR_SEMANA]);
    },
  );
});

describe('administracion-app-E05: la sesión vence o se revoca', () => {
  async function esperarElInicioDeSesion() {
    await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
    expect(await screen.findByLabelText('Contraseña')).toBeOnTheScreen();
    await expect(leerToken()).resolves.toBeNull();
  }

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) con el token vencido, los ingresos reciben 401 y la app vuelve al inicio de sesión',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
      await screen.findByRole('header', { name: 'Administración' });
      servidor().vencerLaSesion();

      await fireEvent.press(screen.getByRole('link', { name: 'Ingresos' }));

      await esperarElInicioDeSesion();
      expect(servidor().peticiones()).toContainEqual(
        expect.objectContaining({ metodo: 'GET', ruta: RUTA_DE_LOS_INGRESOS }),
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) si el token vence con la pantalla abierta, el rango nuevo recibe 401 y la app vuelve al inicio de sesión',
    async (plataforma) => {
      await abrirLosIngresos(plataforma);
      servidor().vencerLaSesion();

      const hoja = await abrirLaHoja();
      await fireEvent.press(hoja.getByRole('tab', { name: 'Semana' }));
      await fireEvent.press(hoja.getByRole('button', { name: 'Aplicar' }));

      await esperarElInicioDeSesion();
      expect(consultasDeLosIngresos(servidor())).toEqual([
        {},
        { desde: '2027-03-01', hasta: '2027-03-05', granularidad: 'semana' },
      ]);
    },
  );
});
