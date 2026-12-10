// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, requisito "El tablero del
// inicio" (administracion-app-E64 a E68 y E70 a E73), con E03 (el inicio es un tablero) y E05 (el 401). Tareas 24.12 a
// 24.15 de tasks.md; design.md, sección 5, "El tablero del inicio".
//
// El contrato pide un panel que "muestra datos reales de pedidos y usuarios activos" (NSV-2026-001-v8.pdf:21:ANEXO A,
// Sección A.4.3) y el estado del negocio en pantalla sin exportar nada (NSV-2026-001-v8.pdf:22:ANEXO A, Sección A.5).
// Que el inicio sea un tablero lo decidió Arthur (C-249); su composición es la de P7-01 a P7-05 de la Propuesta 7, y cómo
// se construye, la adenda del 2026-11-26 de ADR-0022. Nada de eso viene del contrato.
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado de la
// administración (__tests__/apoyo/administracion.ts) y las seis rutas del tablero (__tests__/apoyo/administracion/
// tablero.ts), con los datos de la Propuesta 7. El reloj del teléfono es el de la prueba: el jueves 26 de noviembre de
// 2026 a las 10:42, como la maqueta, para que la hora de "al día a las" no dependa de la máquina.
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { AccessibilityInfo, AppState, type AppStateStatus, type NativeEventSubscription } from 'react-native';

import { MENSAJES } from '../../src/acceso/mensajes';
import { leerToken } from '../../src/sesion/almacen';
import { color } from '../../src/tema/theme';
import {
  abrirLaAppConLaAdministracion,
  PLATAFORMAS,
  RUTA_DEL_INICIO,
  usarElServidorDeLaAdministracion,
  type Plataforma,
} from '../apoyo/administracion';
import { conPropio, UNA_SIN_COMISION } from '../apoyo/administracion/comisiones';
import { LavanderiasDelServidor, PENDIENTE as LAVANDERIA_PENDIENTE } from '../apoyo/administracion/lavanderias';
import { RECOLECCIONES_DE_P7_10, type PedidoGuardado } from '../apoyo/administracion/monitoreo';
import { ACTIVO_6, ACTIVO_7, OTRO_PENDIENTE, SIETE_REPARTIDORES } from '../apoyo/administracion/repartidores';
import { HOY_EN_NOVIEMBRE, INGRESOS_DEL_MES_EN_CURSO } from '../apoyo/administracion/reportes-financieros';
import {
  DATOS_DE_P7_01,
  laSeccion,
  PARTES_DEL_TABLERO,
  pedidosDelMes,
  PETICIONES_DEL_TABLERO,
  usarElTablero,
  type ParteDelTablero,
} from '../apoyo/administracion/tablero';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

// ADR-0007: cada 30 segundos.
const TREINTA_SEGUNDOS = 30_000;

const servidor = usarElServidorDeLaAdministracion('administracion-tablero');
const tablero = usarElTablero(servidor);

// Los oyentes de AppState que registró la app, para mandarla al fondo y traerla al frente.
let oyentesDeLaApp: ((estado: AppStateStatus) => void)[] = [];

beforeEach(() => {
  jest.useFakeTimers({ now: HOY_EN_NOVIEMBRE });
  oyentesDeLaApp = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_tipo, oyente) => {
    oyentesDeLaApp.push(oyente as (estado: AppStateStatus) => void);
    return {
      remove: () => {
        oyentesDeLaApp = oyentesDeLaApp.filter((otro) => otro !== oyente);
      },
    } as NativeEventSubscription;
  });
});

afterEach(() => {
  jest.useRealTimers();
});

// --- Cómo se abre y se lee --------------------------------------------------------------------------------------------

/** "Todas las plazas · al día a las 10:42": el encabezado con la hora de la maqueta. */
const AL_DIA_A_LAS_10_42 = 'Todas las plazas · al día a las 10:42';

async function abrirElTablero(plataforma: Plataforma) {
  await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
  await screen.findByRole('header', { name: 'Administración' });
}

/** Abre el tablero y espera a que lleguen las seis respuestas. */
async function abrirElTableroCompleto(plataforma: Plataforma) {
  await abrirElTablero(plataforma);
  await waitFor(() => expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent(AL_DIA_A_LAS_10_42));
}

/**
 * Para leer lo que va dentro de una tarjeta que se toca, como la comparación de Pedidos: no se lee aparte, porque sus
 * cifras van en el anuncio de la tarjeta (src/piezas/TarjetaDeCifra.tsx).
 */
const CON_LO_OCULTO = { includeHiddenElements: true } as const;

/** Avanza el reloj de la prueba y deja que lleguen las respuestas. */
async function pasan(milisegundos: number) {
  await act(() => jest.advanceTimersByTimeAsync(milisegundos));
}

async function mandarLaAppA(estado: AppStateStatus) {
  await act(async () => {
    for (const oyente of [...oyentesDeLaApp]) {
      oyente(estado);
    }
  });
}

/** Suelta las respuestas retenidas de esas rutas. */
async function soltar(...partes: ParteDelTablero[]) {
  await act(async () => {
    tablero().soltar(...partes);
  });
}

/** Los textos de una parte, en su orden, unidos con " · "; con ocultos, también los que el lector de pantalla no lee. */
function textosDe(parte: ReturnType<typeof screen.getByTestId>, ocultos = false): string {
  return within(parte)
    .getAllByText(/.+/, { includeHiddenElements: ocultos })
    .map((texto) => textoDe(texto.props.children))
    .join(' · ');
}

/** Lo que dice un texto, con sus partes juntas: la cifra de una tarjeta va con su unidad, si la lleva. */
function textoDe(hijos: unknown): string {
  return [hijos]
    .flat()
    .filter((parte) => typeof parte === 'string' || typeof parte === 'number')
    .join('');
}

/** Cuántas veces se pidió cada ruta del tablero. */
function consultasDeCadaRuta(): Record<ParteDelTablero, number> {
  return Object.fromEntries(PARTES_DEL_TABLERO.map((parte) => [parte, tablero().consultas(parte)])) as Record<
    ParteDelTablero,
    number
  >;
}

/** Cada ruta del tablero pedida esas veces. */
function todasPedidas(veces: number): Record<ParteDelTablero, number> {
  return Object.fromEntries(PARTES_DEL_TABLERO.map((parte) => [parte, veces])) as Record<ParteDelTablero, number>;
}

/** El testID de un renglón de "Para atender", sin sus partes. */
const RENGLON_PARA_ATENDER = /^atender-(repartidores|comisiones|lavanderias-pendientes|pedidos-rechazados)$/;

/** Los renglones de "Para atender", en su orden: arriba, lo que se resuelve; en "Esperan una decisión", lo demás. */
function renglonesParaAtender(): { seResuelve: string[]; esperan: string[] } {
  const esperan = screen.queryByTestId('esperan-una-decision');
  const deEspera = esperan ? within(esperan).queryAllByTestId(RENGLON_PARA_ATENDER) : [];
  return {
    seResuelve: within(screen.getByTestId('para-atender'))
      .queryAllByTestId(RENGLON_PARA_ATENDER)
      .filter((renglon) => !deEspera.includes(renglon))
      .map((renglon) => renglon.props.testID as string),
    esperan: deEspera.map((renglon) => renglon.props.testID as string),
  };
}

/** Cada renglón de "Pedidos activos por estado" de "Ahora", en su orden, con su nombre y su cifra: "Confirmado 2". */
function porEstadoEnAhora(): string[] {
  return within(within(screen.getByTestId('ahora')).getByTestId('por-estado'))
    .getAllByTestId(/^por-estado-renglon-/)
    .map((renglon) => textosDe(renglon).replace(' · ', ' '));
}

/** Los pedidos de P7-01 sin ese folio. */
function sinElPedido(folio: string): PedidoGuardado[] {
  return RECOLECCIONES_DE_P7_10.filter((pedido) => pedido.folio !== folio);
}

/** El pedido de P7-01 con ese folio. */
function elPedido(folio: string): PedidoGuardado {
  const pedido = RECOLECCIONES_DE_P7_10.find((uno) => uno.folio === folio);
  if (!pedido) {
    throw new Error(`No hay un pedido ${folio} en P7-10`);
  }
  return pedido;
}

// El rechazado de P7-01 y otros dos, de prueba, para los títulos que concuerdan con la cuenta.
const RECHAZADO = elPedido('B3V7N1QS');
const OTRO_RECHAZADO: PedidoGuardado = { ...elPedido('R6T3N8VB'), estado: 'rechazado' };
const TERCER_RECHAZADO: PedidoGuardado = { ...elPedido('H5M2X8WC'), estado: 'rechazado' };

// --- administracion-app-E64 ------------------------------------------------------------------------------------------

describe('administracion-app-E64: cómo va el negocio, en cuatro tarjetas', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E64 — (%s) las cuatro tarjetas con sus cifras, sus meses de la respuesta y sus anuncios; Usuarios activos sin cifra, sin "›" y sin consultar indicadores/usuarios',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);

      // En su orden: Pedidos activos y Pedidos, de media anchura, en un renglón; Ingresos y Usuarios activos, anchas.
      expect(
        within(screen.getByTestId('como-va-el-negocio'))
          .getAllByTestId(/^tarjeta-(pedidos-activos|pedidos|ingresos|usuarios-activos)$/)
          .map((tarjeta) => tarjeta.props.testID as string),
      ).toEqual(['tarjeta-pedidos-activos', 'tarjeta-pedidos', 'tarjeta-ingresos', 'tarjeta-usuarios-activos']);

      // Pedidos activos: cuántos pedidos trae GET monitoreo.
      expect(textosDe(screen.getByTestId('tarjeta-pedidos-activos'))).toBe(
        'Pedidos activos · 9 · Ahora, en todas las plazas · Se pone al día cada 30 s',
      );
      expect(screen.getByRole('link', { name: 'Pedidos activos ahora: 9, en todas las plazas' })).toHaveProp(
        'accessibilityHint',
        'Abre el monitoreo de pedidos',
      );

      // Pedidos: pedidos y pedidos_anterior del periodo, con su mes; dos barras, la del mes en curso sin relleno.
      expect(textosDe(screen.getByTestId('tarjeta-pedidos'))).toBe('Pedidos · 31 · Noviembre, hasta hoy');
      expect(textosDe(screen.getByTestId('comparacion-de-los-pedidos', CON_LO_OCULTO), true)).toBe('nov. · 31 · oct. · 24');
      expect(screen.getByTestId('comparacion-de-los-pedidos-barra-en-curso', CON_LO_OCULTO)).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderColor: color.semantico.accion,
      });
      expect(screen.getByTestId('comparacion-de-los-pedidos-barra-anterior', CON_LO_OCULTO)).toHaveStyle({
        backgroundColor: color.semantico.accion,
      });
      // Sin diferencia ni porcentaje.
      expect(screen.queryByText(/%/)).not.toBeOnTheScreen();
      expect(
        screen.getByRole('link', { name: 'Pedidos de noviembre 2026, hasta hoy: 31. Octubre 2026: 24.' }),
      ).toHaveProp('accessibilityHint', 'Abre los indicadores de operaciones');

      // Ingresos: total.ingresos_texto y total.pagos, con el mes de rango.desde, en un renglón que se encoge.
      expect(textosDe(screen.getByTestId('tarjeta-ingresos'))).toBe(
        'Ingresos · $7,750.00 · Noviembre, hasta hoy · 31 pagos confirmados',
      );
      expect(screen.getByTestId('tarjeta-ingresos-cifra')).toHaveProp('numberOfLines', 1);
      expect(screen.getByTestId('tarjeta-ingresos-cifra')).toHaveProp('adjustsFontSizeToFit', true);
      expect(
        screen.getByRole('link', { name: 'Ingresos de noviembre, hasta hoy: $7,750.00, 31 pagos confirmados' }),
      ).toHaveProp('accessibilityHint', 'Abre los ingresos');

      // Usuarios activos: sin cifra, con su marca, sin "›" y sin abrir nada.
      const usuarios = screen.getByTestId('tarjeta-usuarios-activos');
      expect(textosDe(usuarios, true)).toBe(
        'Usuarios activos · Todavía no está definido · Sin cifra hasta que se defina qué actividad cuenta.',
      );
      expect(screen.queryByTestId('tarjeta-usuarios-activos-cifra')).not.toBeOnTheScreen();
      expect(within(usuarios).queryByRole('link')).not.toBeOnTheScreen();
      expect(screen.queryByRole('link', { name: /^Usuarios activos/ })).not.toBeOnTheScreen();
      expect(
        within(usuarios).getByLabelText(
          'Usuarios activos: sin cifra. Qué actividad cuenta: todavía no está definido.',
        ),
      ).toBeOnTheScreen();
      // El tablero no consulta indicadores/usuarios.
      expect(servidor().peticiones().some(({ ruta }) => ruta.startsWith('/administracion/indicadores/usuarios'))).toBe(
        false,
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E64 — (%s) el mes de cada tarjeta sale de la respuesta y no del teléfono; con un solo pago, "1 pago confirmado"',
    async (plataforma) => {
      // El teléfono sigue en noviembre de 2026; el servidor responde marzo de 2027, con un pago.
      tablero().poner('ingresos', INGRESOS_DEL_MES_EN_CURSO);
      tablero().poner(
        'operaciones',
        pedidosDelMes(1, 0, {
          inicio: '2027-03-01',
          periodo: 'marzo 2027',
          periodoAnterior: 'febrero 2027',
          hasta: '2027-03-31',
        }),
      );

      await abrirElTableroCompleto(plataforma);

      expect(textosDe(screen.getByTestId('tarjeta-pedidos'))).toBe('Pedidos · 1 · Marzo, hasta hoy');
      expect(textosDe(screen.getByTestId('comparacion-de-los-pedidos', CON_LO_OCULTO), true)).toBe('mar. · 1 · feb. · 0');
      // Un mes anterior en cero lleva su raya, no una barra.
      expect(screen.getByTestId('comparacion-de-los-pedidos-raya-anterior', CON_LO_OCULTO)).toBeOnTheScreen();
      expect(screen.getByRole('link', { name: 'Pedidos de marzo 2027, hasta hoy: 1. Febrero 2027: 0.' })).toBeOnTheScreen();
      expect(textosDe(screen.getByTestId('tarjeta-ingresos'))).toBe(
        'Ingresos · $150.00 · Marzo, hasta hoy · 1 pago confirmado',
      );
      expect(
        screen.getByRole('link', { name: 'Ingresos de marzo, hasta hoy: $150.00, 1 pago confirmado' }),
      ).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E64 — (%s) "Pedidos activos" abre el monitoreo; "Pedidos", los indicadores en Operaciones; "Ingresos", los ingresos',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);

      await fireEvent.press(screen.getByRole('link', { name: /^Pedidos activos ahora: 9/ }));
      await waitFor(() => expect(screen).toHavePathname('/administracion/monitoreo'));
      await fireEvent.press(await screen.findByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));

      await fireEvent.press(await screen.findByRole('link', { name: /^Pedidos de noviembre 2026/ }));
      await waitFor(() => expect(screen).toHavePathname('/administracion/indicadores'));
      expect(await screen.findByRole('tab', { name: 'Operaciones', selected: true })).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));

      await fireEvent.press(await screen.findByRole('link', { name: /^Ingresos de noviembre/ }));
      await waitFor(() => expect(screen).toHavePathname('/administracion/ingresos'));
    },
  );
});

// --- administracion-app-E65 ------------------------------------------------------------------------------------------

describe('administracion-app-E65: Para atender, lo que la administración resuelve', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E65 — (%s) primero los repartidores por dar de alta, la lavandería pendiente de alta y después la lavandería sin comisión que le aplique; la de baja no cuenta; cada uno abre donde se resuelve',
    async (plataforma) => {
      // Para abrir la ficha de la pendiente, las lavanderías con sus fichas en el servidor simulado.
      new LavanderiasDelServidor(servidor(), [...DATOS_DE_P7_01.lavanderias]);
      await abrirElTableroCompleto(plataforma);

      // El título va sin cuenta.
      expect(screen.getByRole('header', { name: 'Para atender' })).toBeOnTheScreen();
      // La pendiente de alta ya no espera una decisión: el alta la da la administración (administracion-app-E17; C-256;
      // A9 de la auditoría del 2026-12-07).
      expect(renglonesParaAtender().seResuelve).toEqual([
        'atender-repartidores',
        'atender-lavanderias-pendientes',
        'atender-comisiones',
      ]);
      expect(textosDe(screen.getByTestId('atender-lavanderias-pendientes'))).toBe(
        '1 · Lavandería pendiente de alta · Lavandería de prueba Durango Norte',
      );
      expect(screen.getByTestId('atender-lavanderias-pendientes-cuadro')).toHaveStyle({
        backgroundColor: color.semantico.accion,
      });

      // Los de estado pendiente de GET repartidores, en el orden de la respuesta.
      expect(textosDe(screen.getByTestId('atender-repartidores'))).toBe(
        '2 · Repartidores por dar de alta · Repartidor de prueba 4 y Repartidor de prueba 3',
      );
      expect(screen.getByTestId('atender-repartidores-cuadro')).toHaveStyle({
        backgroundColor: color.semantico.accion,
      });
      expect(screen.getByTestId('atender-repartidores-cuenta')).toHaveStyle({ color: color.semantico.accion_texto });
      // Las de aplica null que no están de baja: la de baja, también sin porcentaje, no cuenta.
      expect(textosDe(screen.getByTestId('atender-comisiones'))).toBe(
        '1 · Lavandería sin comisión que le aplique · Lavandería de prueba 1',
      );
      expect(screen.queryByText(/Lavandería de prueba Durango Sur/)).not.toBeOnTheScreen();
      // Ninguno resuelve nada desde el tablero: no llevan botones.
      expect(within(screen.getByTestId('para-atender')).queryAllByRole('button')).toEqual([]);

      const repartidores = screen.getByRole('link', {
        name: 'Repartidores por dar de alta: 2. Repartidor de prueba 4 y Repartidor de prueba 3',
      });
      expect(repartidores).toHaveProp('accessibilityHint', 'Abre los repartidores');
      await fireEvent.press(repartidores);
      await waitFor(() => expect(screen).toHavePathname('/administracion/repartidores'));
      await fireEvent.press(await screen.findByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));

      await fireEvent.press(
        await screen.findByRole('link', { name: 'Lavandería sin comisión que le aplique: 1. Lavandería de prueba 1' }),
      );
      await waitFor(() => expect(screen).toHavePathname('/administracion/comisiones'));
      await fireEvent.press(await screen.findByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));

      // La pendiente abre su ficha, donde se le da de alta.
      const pendiente = await screen.findByRole('link', {
        name: 'Lavandería pendiente de alta: 1. Lavandería de prueba Durango Norte',
      });
      expect(pendiente).toHaveProp('accessibilityHint', 'Abre la ficha de la lavandería');
      await fireEvent.press(pendiente);
      await waitFor(() =>
        expect(screen).toHavePathname(`/administracion/lavanderias/${LAVANDERIA_PENDIENTE.datos.id_publico}`),
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E65 — (%s) sin porcentaje global, pero con uno propio en cada lavandería que no está de baja, el renglón de las comisiones no sale',
    async (plataforma) => {
      tablero().poner('comisiones', {
        global: null,
        lavanderias: UNA_SIN_COMISION.lavanderias.map((lavanderia) =>
          lavanderia.nombre === 'Lavandería de prueba 1' ? { ...lavanderia, propio: '6.00' } : lavanderia,
        ),
      });

      await abrirElTableroCompleto(plataforma);

      expect(renglonesParaAtender().seResuelve).toEqual(['atender-repartidores', 'atender-lavanderias-pendientes']);
      expect(screen.queryByText(/sin comisión/)).not.toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E65 — (%s) cada renglón nombra hasta dos, con más "A, B y N más", y su título concuerda con la cuenta',
    async (plataforma) => {
      // Un solo repartidor pendiente y dos lavanderías sin comisión.
      tablero().poner(
        'repartidores',
        SIETE_REPARTIDORES.filter(({ id_publico: id }) => id !== OTRO_PENDIENTE.id_publico),
      );
      tablero().poner('comisiones', {
        global: null,
        lavanderias: UNA_SIN_COMISION.lavanderias.map((lavanderia) =>
          lavanderia.nombre === LAVANDERIA_PENDIENTE.datos.nombre ? { ...lavanderia, propio: null } : lavanderia,
        ),
      });
      await abrirElTableroCompleto(plataforma);

      expect(textosDe(screen.getByTestId('atender-repartidores'))).toBe(
        '1 · Repartidor por dar de alta · Repartidor de prueba 3',
      );
      expect(textosDe(screen.getByTestId('atender-comisiones'))).toBe(
        '2 · Lavanderías sin comisión que les aplique · Lavandería de prueba 1 y Lavandería de prueba Durango Norte',
      );

      // Cuatro repartidores pendientes y tres lavanderías sin comisión.
      await screen.unmount();
      tablero().poner(
        'repartidores',
        SIETE_REPARTIDORES.map((repartidor) =>
          repartidor.id_publico === ACTIVO_7.id_publico || repartidor.id_publico === ACTIVO_6.id_publico
            ? { ...repartidor, estado: 'pendiente' as const, plaza: null }
            : repartidor,
        ),
      );
      tablero().poner('comisiones', {
        global: null,
        lavanderias: UNA_SIN_COMISION.lavanderias.map((lavanderia) =>
          lavanderia.nombre === 'Lavandería de prueba Durango Centro' ? lavanderia : { ...lavanderia, propio: null },
        ),
      });
      await abrirElTableroCompleto(plataforma);

      expect(textosDe(screen.getByTestId('atender-repartidores'))).toBe(
        '4 · Repartidores por dar de alta · Repartidor de prueba 7, Repartidor de prueba 6 y 2 más',
      );
      expect(textosDe(screen.getByTestId('atender-comisiones'))).toBe(
        '3 · Lavanderías sin comisión que les aplique · Lavandería de prueba 1, Lavandería de prueba Durango Norte y 1 más',
      );
    },
  );
});

// --- administracion-app-E66 ------------------------------------------------------------------------------------------

describe('administracion-app-E66: Esperan una decisión', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E66 — (%s) el pedido rechazado que sigue activo, sin el número de sus DD, que abre el monitoreo; la lavandería pendiente ya no espera una decisión',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);

      const esperan = screen.getByTestId('esperan-una-decision');
      // Se lee como encabezado, para saltar a él (design.md, sección 5, «Lo que se decide aquí», punto 27).
      expect(within(esperan).getByRole('header', { name: 'Esperan una decisión' })).toBeOnTheScreen();
      expect(renglonesParaAtender().esperan).toEqual(['atender-pedidos-rechazados']);
      expect(textosDe(screen.getByTestId('atender-pedidos-rechazados'))).toBe(
        '1 · Pedido rechazado que sigue activo · B3V7N1QS · Plaza de prueba Durango · Todavía no está definido',
      );
      // La cuenta en un cuadro con borde ámbar, sin relleno.
      expect(screen.getByTestId('atender-pedidos-rechazados-cuadro')).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderColor: color.estado.atencion,
      });
      expect(screen.getByTestId('atender-pedidos-rechazados-cuenta')).toHaveStyle({ color: color.estado.atencion });
      // Ninguno ofrece una acción.
      expect(within(esperan).queryAllByRole('button')).toEqual([]);

      const rechazado = screen.getByRole('link', {
        name: 'Pedido rechazado que sigue activo: 1. B3V7N1QS · Plaza de prueba Durango. Todavía no está definido',
      });
      expect(rechazado).toHaveProp('accessibilityHint', 'Abre el monitoreo de pedidos');
      await fireEvent.press(rechazado);
      await waitFor(() => expect(screen).toHavePathname('/administracion/monitoreo'));
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E66 — (%s) los títulos concuerdan con la cuenta, cada renglón nombra hasta dos, y con más de una pendiente abre Lavanderías',
    async (plataforma) => {
      const otraPendiente = DATOS_DE_P7_01.lavanderias.find(({ estado }) => estado === 'suspendida');
      tablero().poner(
        'lavanderias',
        DATOS_DE_P7_01.lavanderias.map((lavanderia) =>
          lavanderia === otraPendiente ? { ...lavanderia, estado: 'pendiente' as const } : lavanderia,
        ),
      );
      tablero().poner('pedidos', [
        ...RECOLECCIONES_DE_P7_10.filter(({ folio }) => folio !== OTRO_RECHAZADO.folio),
        OTRO_RECHAZADO,
      ]);
      await abrirElTableroCompleto(plataforma);

      expect(textosDe(screen.getByTestId('atender-lavanderias-pendientes'))).toBe(
        '2 · Lavanderías pendientes de alta · Lavandería de prueba Durango Norte y Lavandería de prueba suspendida',
      );
      expect(textosDe(screen.getByTestId('atender-pedidos-rechazados'))).toBe(
        '2 · Pedidos rechazados que siguen activos · B3V7N1QS · Plaza de prueba Durango y R6T3N8VB · Plaza de prueba Durango · Todavía no está definido',
      );
      expect(screen.getByRole('link', { name: /^Lavanderías pendientes de alta: 2\./ })).toHaveProp(
        'accessibilityHint',
        'Abre las lavanderías',
      );

      await screen.unmount();
      tablero().poner('pedidos', [
        ...RECOLECCIONES_DE_P7_10.filter(({ folio }) => folio !== OTRO_RECHAZADO.folio && folio !== TERCER_RECHAZADO.folio),
        OTRO_RECHAZADO,
        TERCER_RECHAZADO,
      ]);
      await abrirElTableroCompleto(plataforma);

      expect(textosDe(screen.getByTestId('atender-pedidos-rechazados'))).toBe(
        '3 · Pedidos rechazados que siguen activos · B3V7N1QS · Plaza de prueba Durango, R6T3N8VB · Plaza de prueba Durango y 1 más · Todavía no está definido',
      );

      await fireEvent.press(screen.getByRole('link', { name: /^Lavanderías pendientes de alta: 2\./ }));
      await waitFor(() => expect(screen).toHavePathname('/administracion/lavanderias'));
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E66 — (%s) sin nada que espere una decisión, "Esperan una decisión" no sale',
    async (plataforma) => {
      tablero().poner(
        'lavanderias',
        DATOS_DE_P7_01.lavanderias.filter(({ estado }) => estado !== 'pendiente'),
      );
      tablero().poner('pedidos', sinElPedido(RECHAZADO.folio));

      await abrirElTableroCompleto(plataforma);

      expect(screen.queryByTestId('esperan-una-decision')).not.toBeOnTheScreen();
      expect(screen.queryByText('Esperan una decisión')).not.toBeOnTheScreen();
      expect(renglonesParaAtender().seResuelve).toEqual(['atender-repartidores', 'atender-comisiones']);
    },
  );
});

// --- administracion-app-E67 ------------------------------------------------------------------------------------------

describe('administracion-app-E67: nada que atender por ahora', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E67 — (%s) sin repartidores pendientes y con una comisión para cada lavandería que no está de baja, "Nada que atender por ahora"; "Esperan una decisión" sigue y Repartidores va sin renglón',
    async (plataforma) => {
      tablero().poner(
        'repartidores',
        SIETE_REPARTIDORES.filter(({ estado }) => estado !== 'pendiente'),
      );
      // Ni lavanderías pendientes de alta, que también se resuelven aquí (administracion-app-E17).
      tablero().poner(
        'lavanderias',
        DATOS_DE_P7_01.lavanderias.filter(({ estado }) => estado !== 'pendiente'),
      );
      tablero().poner('comisiones', {
        global: null,
        lavanderias: DATOS_DE_P7_01.lavanderias.map((lavanderia) =>
          conPropio(lavanderia, lavanderia.estado === 'baja' ? null : '7.00'),
        ),
      });

      await abrirElTableroCompleto(plataforma);

      const nada = screen.getByTestId('nada-que-atender');
      // Sin cuadro ni "›".
      expect(textosDe(nada, true)).toBe('Nada que atender por ahora');
      expect(within(nada).queryByRole('link')).not.toBeOnTheScreen();
      expect(renglonesParaAtender()).toEqual({
        seResuelve: [],
        esperan: ['atender-pedidos-rechazados'],
      });
      expect(screen.queryByTestId('renglon-de-estado-repartidores')).not.toBeOnTheScreen();
      expect(screen.getByRole('link', { name: 'Repartidores' })).toBeOnTheScreen();
    },
  );
});

// --- administracion-app-E68 ------------------------------------------------------------------------------------------

describe('administracion-app-E68: Ahora, los pedidos activos por estado y por plaza', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E68 — (%s) por estado, en el orden de "estados", con el rechazado aparte y en neutro; por plaza; "Ver el mapa" y su pie',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);
      const ahora = screen.getByTestId('ahora');

      expect(within(ahora).getByRole('header', { name: 'Ahora' })).toBeOnTheScreen();
      expect(within(ahora).getByText('Pedidos activos por estado')).toBeOnTheScreen();
      expect(porEstadoEnAhora()).toEqual([
        'Confirmado 2',
        'Aceptado 1',
        'Recolectado 1',
        'En proceso 2',
        'Listo 1',
        'En proceso de entrega 1',
        'Rechazado 1',
      ]);
      // El rechazado va aparte, bajo una línea, en neutro, no en el color de error.
      const partes = within(within(ahora).getByTestId('por-estado'))
        .getAllByTestId(/^por-estado-(renglon-|linea-de-aparte)/)
        .map((parte) => parte.props.testID as string);
      expect(partes.slice(-2)).toEqual(['por-estado-linea-de-aparte', 'por-estado-renglon-rechazado']);
      expect(within(ahora).getByTestId('por-estado-barra-rechazado')).toHaveStyle({
        backgroundColor: color.semantico.borde_fuerte,
      });
      expect(within(ahora).getByTestId('por-estado-barra-confirmado')).toHaveStyle({
        backgroundColor: color.semantico.accion,
      });
      expect(within(ahora).getByTestId('por-estado')).toHaveProp(
        'accessibilityLabel',
        'Pedidos activos por estado. Confirmado: 2; Aceptado: 1; Recolectado: 1; En proceso: 2; Listo: 1; En proceso de entrega: 1; Rechazado: 1',
      );
      expect(textosDe(within(ahora).getByTestId('por-plaza'))).toBe(
        'Por plaza · Plaza de prueba Durango · 5 · Plaza de prueba Torreón · 4',
      );
      expect(within(ahora).getByTestId('ahora-pie')).toHaveTextContent(
        'Se pone al día cada 30 s, con la tarjeta de arriba.',
      );

      await fireEvent.press(within(ahora).getByRole('link', { name: 'Ver el mapa' }));
      await waitFor(() => expect(screen).toHavePathname('/administracion/monitoreo'));
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E68 — (%s) un estado sin pedidos va con su raya y su 0; sin pedidos activos, "No hay pedidos activos."',
    async (plataforma) => {
      tablero().poner('pedidos', sinElPedido('H5M2X8WC'));
      await abrirElTableroCompleto(plataforma);

      expect(porEstadoEnAhora()[1]).toBe('Aceptado 0');
      expect(screen.getByTestId('por-estado-raya-aceptado')).toBeOnTheScreen();
      expect(screen.queryByTestId('por-estado-barra-aceptado')).not.toBeOnTheScreen();

      await screen.unmount();
      tablero().poner('pedidos', []);
      await abrirElTableroCompleto(plataforma);

      const ahora = screen.getByTestId('ahora');
      expect(within(ahora).getByTestId('ahora-sin-pedidos')).toHaveTextContent('No hay pedidos activos.');
      expect(within(ahora).queryByTestId('por-estado')).not.toBeOnTheScreen();
      expect(within(ahora).queryByTestId('por-plaza')).not.toBeOnTheScreen();
      expect(screen.getByTestId('tarjeta-pedidos-activos-cifra')).toHaveTextContent('0');
      expect(screen.getByTestId('renglon-de-estado-monitoreo')).toHaveTextContent('0 activos');
      expect(screen.queryByTestId('atender-pedidos-rechazados')).not.toBeOnTheScreen();
    },
  );
});

// --- administracion-app-E70 ------------------------------------------------------------------------------------------

describe('administracion-app-E70: mientras carga, cada parte llega por su cuenta', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E70 — (%s) se piden las seis a la vez y ninguna más; "Consultando todas las plazas…" con "Actualizar" deshabilitado; cada parte guarda su lugar y se pinta cuando llega la suya',
    async (plataforma) => {
      tablero().retener(...PARTES_DEL_TABLERO);
      await abrirElTablero(plataforma);

      // Las seis, sin que haya llegado ninguna respuesta, y ninguna más.
      await waitFor(() => expect(tablero().pedidas()).toEqual(PETICIONES_DEL_TABLERO));
      expect(servidor().peticiones().map(({ metodo, ruta }) => `${metodo} ${ruta}`)).toEqual([
        'GET /cuenta',
        ...PETICIONES_DEL_TABLERO,
      ]);

      expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent('Consultando todas las plazas…');
      expect(screen.getByTestId('consultando-el-tablero')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Actualizar' })).toBeDisabled();
      // Las tarjetas guardan su lugar con su esqueleto y su texto para el lector de pantalla.
      expect(screen.getByTestId('tarjeta-pedidos-activos-esqueleto')).toHaveProp(
        'accessibilityLabel',
        'Cargando los pedidos activos…',
      );
      expect(screen.getByTestId('tarjeta-pedidos-esqueleto')).toHaveProp(
        'accessibilityLabel',
        'Cargando los pedidos del mes…',
      );
      expect(screen.getByTestId('tarjeta-ingresos-esqueleto')).toHaveProp('accessibilityLabel', 'Cargando los ingresos…');
      // Cada "Revisando…" en el bloque donde va a quedar su renglón.
      expect(renglonesParaAtender()).toEqual({
        seResuelve: ['atender-repartidores', 'atender-lavanderias-pendientes', 'atender-comisiones'],
        esperan: ['atender-pedidos-rechazados'],
      });
      expect(screen.getByTestId('atender-repartidores')).toHaveProp('accessibilityLabel', 'Revisando los repartidores…');
      expect(screen.getByTestId('atender-comisiones')).toHaveProp('accessibilityLabel', 'Revisando las comisiones…');
      expect(screen.getByTestId('atender-lavanderias-pendientes')).toHaveProp(
        'accessibilityLabel',
        'Revisando las lavanderías…',
      );
      expect(screen.getByTestId('atender-pedidos-rechazados')).toHaveProp(
        'accessibilityLabel',
        'Revisando los pedidos activos…',
      );
      expect(screen.getByTestId('ahora-esqueleto')).toHaveProp('accessibilityLabel', 'Cargando los pedidos activos…');
      // Usuarios activos no espera nada.
      expect(within(screen.getByTestId('tarjeta-usuarios-activos')).getByText(
        'Sin cifra hasta que se defina qué actividad cuenta.',
      )).toBeOnTheScreen();
      expect(screen.queryByTestId(/^renglon-de-estado-/)).not.toBeOnTheScreen();

      // Llega GET lavanderias: la lavandería pendiente; las comisiones siguen revisándose, porque necesitan las dos.
      await soltar('lavanderias');
      await waitFor(() =>
        expect(textosDe(screen.getByTestId('atender-lavanderias-pendientes'))).toMatch(/^1 · Lavandería pendiente/),
      );
      expect(screen.getByTestId('atender-comisiones')).toHaveProp('accessibilityLabel', 'Revisando las comisiones…');
      expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent('Consultando todas las plazas…');

      // Llega GET monitoreo: la tarjeta, el rechazado, "Ahora" y el renglón de Monitoreo de pedidos.
      await soltar('monitoreo');
      await waitFor(() => expect(screen.getByTestId('tarjeta-pedidos-activos-cifra')).toHaveTextContent('9'));
      expect(textosDe(screen.getByTestId('atender-pedidos-rechazados'))).toMatch(/^1 · Pedido rechazado/);
      expect(porEstadoEnAhora()).toHaveLength(7);
      expect(screen.getByTestId('renglon-de-estado-monitoreo')).toHaveTextContent('9 activos');
      expect(screen.getByTestId('tarjeta-pedidos-esqueleto')).toBeOnTheScreen();
      expect(screen.getByTestId('tarjeta-ingresos-esqueleto')).toBeOnTheScreen();

      await soltar('comisiones');
      await waitFor(() => expect(textosDe(screen.getByTestId('atender-comisiones'))).toMatch(/^1 · Lavandería sin/));
      await soltar('ingresos', 'operaciones');
      await waitFor(() => expect(screen.getByTestId('tarjeta-ingresos-cifra')).toHaveTextContent('$7,750.00'));
      expect(screen.getByTestId('tarjeta-pedidos-cifra')).toHaveTextContent('31');
      expect(screen.getByRole('button', { name: 'Actualizar' })).toBeDisabled();

      // La última: el encabezado ya dice desde cuándo está al día, y "Actualizar" vuelve.
      await soltar('repartidores');
      await waitFor(() => expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent(AL_DIA_A_LAS_10_42));
      expect(screen.queryByTestId('consultando-el-tablero')).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled();
      expect(screen.getByTestId('renglon-de-estado-repartidores')).toHaveTextContent('2 por dar de alta');
      // Y ninguna ruta más.
      expect(consultasDeCadaRuta()).toEqual(todasPedidas(1));
    },
  );
});

// --- administracion-app-E71 ------------------------------------------------------------------------------------------

describe('administracion-app-E71: una parte que no carga no detiene a las demás', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E71 — (%s) con GET monitoreo y GET comisiones que fallan, cada parte dice su error en su lugar, las demás siguen, y cada "Intentar de nuevo" pide solo su ruta',
    async (plataforma) => {
      tablero().fallar('monitoreo', 500);
      tablero().fallar('comisiones', 500);

      await abrirElTableroCompleto(plataforma);

      // La tarjeta de pedidos activos.
      const activos = screen.getByTestId('tarjeta-pedidos-activos');
      expect(textosDe(activos)).toBe('Pedidos activos · No se pudo cargar esta cifra. · Intentar de nuevo');
      // El renglón de las comisiones, con el mensaje de la app para esa falla.
      expect(textosDe(screen.getByTestId('atender-comisiones'))).toBe(
        `No se pudieron revisar las comisiones · ${MENSAJES.servidor} · Intentar de nuevo`,
      );
      // Bajo "Esperan una decisión", para que la falta del renglón no se lea como que no hay ninguno.
      expect(textosDe(screen.getByTestId('atender-pedidos-rechazados'))).toBe(
        'No se pudieron revisar los pedidos activos · Sin los pedidos activos: no se revisaron los rechazados. · Intentar de nuevo',
      );
      expect(renglonesParaAtender().esperan).toEqual(['atender-pedidos-rechazados']);
      // "Ahora", y Monitoreo de pedidos sin renglón.
      expect(textosDe(screen.getByTestId('ahora-tarjeta'))).toBe(
        'No se pudieron cargar los pedidos activos. · Intentar de nuevo',
      );
      expect(screen.queryByTestId('renglon-de-estado-monitoreo')).not.toBeOnTheScreen();
      expect(screen.getByRole('link', { name: 'Monitoreo de pedidos' })).toBeOnTheScreen();
      // Las demás siguen con sus cifras.
      expect(screen.getByTestId('tarjeta-pedidos-cifra')).toHaveTextContent('31');
      expect(screen.getByTestId('tarjeta-ingresos-cifra')).toHaveTextContent('$7,750.00');
      expect(textosDe(screen.getByTestId('atender-repartidores'))).toMatch(/^2 · Repartidores por dar de alta/);
      expect(textosDe(screen.getByTestId('atender-lavanderias-pendientes'))).toMatch(/^1 · Lavandería pendiente/);
      expect(screen.getByTestId('renglon-de-estado-repartidores')).toHaveTextContent('2 por dar de alta');

      // "Intentar de nuevo" de las comisiones pide solo GET comisiones.
      tablero().fallar('comisiones', null);
      await fireEvent.press(within(screen.getByTestId('atender-comisiones')).getByRole('link', { name: 'Intentar de nuevo' }));
      await waitFor(() => expect(textosDe(screen.getByTestId('atender-comisiones'))).toMatch(/^1 · Lavandería sin/));
      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), comisiones: 2 });

      // El de la tarjeta pide solo GET monitoreo, y con él vuelven el rechazado, "Ahora" y el renglón.
      tablero().fallar('monitoreo', null);
      await fireEvent.press(within(activos).getByRole('link', { name: 'Intentar de nuevo' }));
      await waitFor(() => expect(screen.getByTestId('tarjeta-pedidos-activos-cifra')).toHaveTextContent('9'));
      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), comisiones: 2, monitoreo: 2 });
      expect(textosDe(screen.getByTestId('atender-pedidos-rechazados'))).toMatch(/^1 · Pedido rechazado/);
      expect(porEstadoEnAhora()).toHaveLength(7);
      expect(screen.getByTestId('renglon-de-estado-monitoreo')).toHaveTextContent('9 activos');
    },
  );

  // Los tres lugares donde el monitoreo dice su error con "Intentar de nuevo" (la tabla "Cada parte, mientras llega y si
  // falla" del design.md): los tres piden GET monitoreo y vuelven a contar sus 30 s.
  const LUGARES_DEL_MONITOREO = [
    ['la tarjeta de pedidos activos', 'tarjeta-pedidos-activos'],
    ['el renglón del pedido rechazado', 'atender-pedidos-rechazados'],
    ['"Ahora"', 'ahora-tarjeta'],
  ] as const;

  test.each(
    PLATAFORMAS.flatMap((plataforma) =>
      LUGARES_DEL_MONITOREO.map(([lugar, testID]) => [plataforma, lugar, testID] as const),
    ),
  )(
    'administracion-app-E71 — (%s) "Intentar de nuevo" del monitoreo, en %s, pide solo GET monitoreo y vuelve a contar sus 30 s desde ahí',
    async (plataforma, _lugar, testID) => {
      tablero().fallar('monitoreo', 500);
      await abrirElTableroCompleto(plataforma);
      await pasan(20_000);
      expect(tablero().consultas('monitoreo')).toBe(1);

      tablero().fallar('monitoreo', null);
      await fireEvent.press(within(screen.getByTestId(testID)).getByRole('link', { name: 'Intentar de nuevo' }));
      await waitFor(() => expect(screen.getByTestId('tarjeta-pedidos-activos-cifra')).toHaveTextContent('9'));
      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), monitoreo: 2 });

      // Sin el reinicio, la siguiente habría salido a los 30 s de abrir; sale a los 30 s de tocarlo.
      await pasan(20_000);
      expect(tablero().consultas('monitoreo')).toBe(2);
      await pasan(10_000);
      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), monitoreo: 3 });
    },
  );

  // Cada ruta que falla sola: dónde dice su error y qué "Intentar de nuevo" la pide.
  const CADA_RUTA: readonly {
    parte: ParteDelTablero;
    errores: Record<string, string>;
    intentar: string;
    llega: { testID: string; texto: RegExp };
  }[] = [
    {
      parte: 'ingresos',
      errores: { 'tarjeta-ingresos': 'Ingresos · No se pudo cargar esta cifra. · Intentar de nuevo' },
      intentar: 'tarjeta-ingresos',
      llega: { testID: 'tarjeta-ingresos-cifra', texto: /^\$7,750\.00$/ },
    },
    {
      parte: 'operaciones',
      errores: { 'tarjeta-pedidos': 'Pedidos · No se pudo cargar esta cifra. · Intentar de nuevo' },
      intentar: 'tarjeta-pedidos',
      llega: { testID: 'tarjeta-pedidos-cifra', texto: /^31$/ },
    },
    {
      parte: 'repartidores',
      errores: {
        'atender-repartidores': `No se pudieron revisar los repartidores · ${MENSAJES.servidor} · Intentar de nuevo`,
      },
      intentar: 'atender-repartidores',
      llega: { testID: 'renglon-de-estado-repartidores', texto: /^2 por dar de alta$/ },
    },
    {
      parte: 'lavanderias',
      errores: {
        'atender-lavanderias-pendientes': `No se pudieron revisar las lavanderías · ${MENSAJES.servidor} · Intentar de nuevo`,
        // El renglón de las comisiones necesita las dos respuestas.
        'atender-comisiones': `No se pudieron revisar las comisiones · ${MENSAJES.servidor} · Intentar de nuevo`,
      },
      intentar: 'atender-comisiones',
      llega: { testID: 'atender-lavanderias-pendientes-cuenta', texto: /^1$/ },
    },
    {
      parte: 'comisiones',
      errores: {
        'atender-comisiones': `No se pudieron revisar las comisiones · ${MENSAJES.servidor} · Intentar de nuevo`,
      },
      intentar: 'atender-comisiones',
      llega: { testID: 'atender-comisiones-cuenta', texto: /^1$/ },
    },
  ];

  test.each(PLATAFORMAS.flatMap((plataforma) => CADA_RUTA.map((caso) => [plataforma, caso.parte, caso] as const)))(
    'administracion-app-E71 — (%s) si GET %s falla sola, su error va en su lugar, las demás siguen, y su "Intentar de nuevo" pide solo esa ruta',
    async (plataforma, parte, { errores, intentar, llega }) => {
      tablero().fallar(parte, 500);

      await abrirElTableroCompleto(plataforma);

      for (const [testID, texto] of Object.entries(errores)) {
        expect(textosDe(screen.getByTestId(testID))).toBe(texto);
      }
      // Las demás siguen: la tarjeta de pedidos activos y "Ahora", con sus cifras.
      expect(screen.getByTestId('tarjeta-pedidos-activos-cifra')).toHaveTextContent('9');
      expect(porEstadoEnAhora()).toHaveLength(7);

      tablero().fallar(parte, null);
      await fireEvent.press(within(screen.getByTestId(intentar)).getByRole('link', { name: 'Intentar de nuevo' }));

      await waitFor(() => expect(screen.getByTestId(llega.testID)).toHaveTextContent(llega.texto));
      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), [parte]: 2 });
      expect(screen.queryByText(MENSAJES.servidor)).not.toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E71 — (%s) si fallan las seis, cada tarjeta dice su error, y el encabezado, sin ninguna respuesta que decir, queda en "Todas las plazas", sin hora, con "Actualizar"',
    async (plataforma) => {
      for (const parte of PARTES_DEL_TABLERO) {
        tablero().fallar(parte, 500);
      }

      await abrirElTablero(plataforma);

      // design.md, sección 5, «Lo que se decide aquí», punto 24.
      await waitFor(() => expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled());
      expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent(/^Todas las plazas$/);
      expect(screen.queryByTestId('consultando-el-tablero')).not.toBeOnTheScreen();
      for (const [testID, etiqueta] of [
        ['tarjeta-pedidos-activos', 'Pedidos activos'],
        ['tarjeta-pedidos', 'Pedidos'],
        ['tarjeta-ingresos', 'Ingresos'],
      ] as const) {
        expect(textosDe(screen.getByTestId(testID))).toBe(`${etiqueta} · No se pudo cargar esta cifra. · Intentar de nuevo`);
      }
      expect(consultasDeCadaRuta()).toEqual(todasPedidas(1));
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E71 y administracion-app-E73 — (%s) una parte que no es el monitoreo y falla con "Actualizar", después de haber tenido cifra, guarda la que tenía mientras llega y luego dice su error en su lugar, sin la cifra vieja',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);
      tablero().fallar('ingresos', 500);
      tablero().retener('ingresos');

      await fireEvent.press(screen.getByRole('button', { name: 'Actualizar' }));

      // Mientras llega, se queda la que tenía (design.md, sección 5, «Lo que se decide aquí», punto 25).
      await waitFor(() => expect(consultasDeCadaRuta()).toEqual(todasPedidas(2)));
      expect(screen.getByTestId('tarjeta-ingresos-cifra')).toHaveTextContent('$7,750.00');

      await soltar('ingresos');

      await waitFor(() => expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled());
      expect(textosDe(screen.getByTestId('tarjeta-ingresos'))).toBe(
        'Ingresos · No se pudo cargar esta cifra. · Intentar de nuevo',
      );
      expect(screen.queryByText('$7,750.00')).not.toBeOnTheScreen();
      // "Sin poner al día desde las HH:MM" es solo del monitoreo.
      expect(screen.queryByText(/^Sin poner al día/)).not.toBeOnTheScreen();
      expect(screen.getByTestId('tarjeta-pedidos-activos-cifra')).toHaveTextContent('9');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E71 — (%s) sin conexión, el renglón dice el mensaje de la app para esa falla',
    async (plataforma) => {
      tablero().fallar('repartidores', 'sin-conexion');

      await abrirElTableroCompleto(plataforma);

      expect(textosDe(screen.getByTestId('atender-repartidores'))).toBe(
        `No se pudieron revisar los repartidores · ${MENSAJES.sinConexion} · Intentar de nuevo`,
      );
      expect(screen.queryByTestId('renglon-de-estado-repartidores')).not.toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E71 y administracion-app-E05 — (%s) con un 401 de una de las seis, el cliente del módulo borra la sesión y vuelve al inicio de sesión',
    async (plataforma) => {
      tablero().fallar('ingresos', 401);

      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);

      await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
      expect(await screen.findByLabelText('Contraseña')).toBeOnTheScreen();
      await expect(leerToken()).resolves.toBeNull();
    },
  );
});

// --- administracion-app-E72 ------------------------------------------------------------------------------------------

describe('administracion-app-E72: solo el monitoreo se pone al día solo', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E72 — (%s) cada 30 s pide solo GET monitoreo y pone al día la tarjeta, el rechazado, "Ahora" y el renglón de Monitoreo de pedidos; el encabezado dice la hora de la última respuesta',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);
      // Mientras, el rechazado y otro pedido dejan de estar activos.
      tablero().poner('pedidos', sinElPedido(RECHAZADO.folio).filter(({ folio }) => folio !== 'T7Q4K9ZE'));

      await pasan(TREINTA_SEGUNDOS);

      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), monitoreo: 2 });
      await waitFor(() => expect(screen.getByTestId('tarjeta-pedidos-activos-cifra')).toHaveTextContent('7'));
      expect(screen.queryByTestId('atender-pedidos-rechazados')).not.toBeOnTheScreen();
      expect(porEstadoEnAhora()).toEqual([
        'Confirmado 1',
        'Aceptado 1',
        'Recolectado 1',
        'En proceso 2',
        'Listo 1',
        'En proceso de entrega 1',
        'Rechazado 0',
      ]);
      expect(screen.getByTestId('renglon-de-estado-monitoreo')).toHaveTextContent('7 activos');
      expect(screen.getByRole('link', { name: 'Monitoreo de pedidos: 7 pedidos activos' })).toBeOnTheScreen();

      // La siguiente llega a las 10:43: el encabezado lo dice. Las otras cinco no se piden con el tiempo.
      await pasan(TREINTA_SEGUNDOS);
      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), monitoreo: 3 });
      await waitFor(() =>
        expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent('Todas las plazas · al día a las 10:43'),
      );
      await pasan(3 * TREINTA_SEGUNDOS);
      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), monitoreo: 6 });
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E72 — (%s) si una consulta de cada 30 s falla, se quedan las cifras con "Sin poner al día desde las HH:MM" en ámbar, en la tarjeta y al pie de "Ahora"; la siguiente que llega lo quita',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);
      tablero().fallar('monitoreo', 500);

      await pasan(TREINTA_SEGUNDOS);

      const activos = screen.getByTestId('tarjeta-pedidos-activos');
      await waitFor(() => expect(within(activos).getByText('Sin poner al día desde las 10:42')).toBeOnTheScreen());
      expect(within(activos).getByText('Sin poner al día desde las 10:42')).toHaveStyle({
        color: color.estado.atencion,
      });
      expect(screen.getByTestId('tarjeta-pedidos-activos-cifra')).toHaveTextContent('9');
      expect(within(activos).queryByText('Se pone al día cada 30 s')).not.toBeOnTheScreen();
      expect(screen.getByTestId('ahora-pie')).toHaveTextContent('Sin poner al día desde las 10:42');
      expect(screen.getByTestId('ahora-pie')).toHaveStyle({ color: color.estado.atencion });
      // Lo demás que sale de la misma respuesta sigue con las cifras de la última.
      expect(porEstadoEnAhora()).toHaveLength(7);
      expect(textosDe(screen.getByTestId('atender-pedidos-rechazados'))).toMatch(/^1 · Pedido rechazado/);
      expect(screen.getByTestId('renglon-de-estado-monitoreo')).toHaveTextContent('9 activos');
      // Sin el error completo, y el encabezado con la hora de la última respuesta que se pintó.
      expect(screen.queryByText('No se pudo cargar esta cifra.')).not.toBeOnTheScreen();
      expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent(AL_DIA_A_LAS_10_42);

      tablero().fallar('monitoreo', null);
      await pasan(TREINTA_SEGUNDOS);

      await waitFor(() => expect(within(activos).getByText('Se pone al día cada 30 s')).toBeOnTheScreen());
      expect(screen.queryByText(/^Sin poner al día/)).not.toBeOnTheScreen();
      expect(screen.getByTestId('ahora-pie')).toHaveTextContent('Se pone al día cada 30 s, con la tarjeta de arriba.');
      expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent('Todas las plazas · al día a las 10:43');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E72 y administracion-app-E73 — (%s) con otra pantalla encima deja de consultar; al volver pide las seis y vuelve a contar 30 s',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);
      await pasan(20_000);

      await fireEvent.press(screen.getByRole('link', { name: laSeccion('Comisiones') }));
      await waitFor(() => expect(screen).toHavePathname('/administracion/comisiones'));
      await screen.findByRole('header', { name: 'Comisiones' });
      const conComisiones = consultasDeCadaRuta();
      await pasan(3 * TREINTA_SEGUNDOS);
      // Comisiones no pide el monitoreo, y el tablero, debajo, tampoco.
      expect(consultasDeCadaRuta()).toEqual(conComisiones);
      expect(conComisiones.monitoreo).toBe(1);

      await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));
      await waitFor(() =>
        expect(consultasDeCadaRuta()).toEqual({
          ...conComisiones,
          monitoreo: 2,
          ingresos: 2,
          operaciones: 2,
          repartidores: 2,
          lavanderias: conComisiones.lavanderias + 1,
          comisiones: conComisiones.comisiones + 1,
        }),
      );

      // Los 30 s cuentan desde que volvió.
      await pasan(20_000);
      expect(tablero().consultas('monitoreo')).toBe(2);
      await pasan(10_000);
      expect(tablero().consultas('monitoreo')).toBe(3);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E72 — (%s) con la app al fondo deja de consultar, y al traerla al frente pide el monitoreo de inmediato, y nada más',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);

      await mandarLaAppA('background');
      await pasan(3 * TREINTA_SEGUNDOS);
      expect(consultasDeCadaRuta()).toEqual(todasPedidas(1));

      await mandarLaAppA('active');
      await waitFor(() => expect(tablero().consultas('monitoreo')).toBe(2));
      expect(consultasDeCadaRuta()).toEqual({ ...todasPedidas(1), monitoreo: 2 });
    },
  );
});

// --- administracion-app-E73 ------------------------------------------------------------------------------------------

describe('administracion-app-E73: Actualizar y volver al tablero', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E73 — (%s) "Actualizar" pide las seis, deshabilitado mientras consulta, y cada parte se pone al día cuando llega la suya',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);
      tablero().poner('operaciones', pedidosDelMes(32, 24));
      tablero().poner('repartidores', SIETE_REPARTIDORES.filter(({ estado }) => estado !== 'pendiente'));
      tablero().retener('ingresos');

      await fireEvent.press(screen.getByRole('button', { name: 'Actualizar' }));

      await waitFor(() => expect(consultasDeCadaRuta()).toEqual(todasPedidas(2)));
      expect(tablero().pedidas().slice(-6)).toEqual(PETICIONES_DEL_TABLERO);
      expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent('Consultando todas las plazas…');
      expect(screen.getByRole('button', { name: 'Actualizar' })).toBeDisabled();
      // Las que llegaron ya se pusieron al día; la que falta se queda con su cifra mientras llega la suya.
      await waitFor(() => expect(screen.getByTestId('tarjeta-pedidos-cifra')).toHaveTextContent('32'));
      expect(screen.queryByTestId('atender-repartidores')).not.toBeOnTheScreen();
      expect(screen.getByTestId('tarjeta-ingresos-cifra')).toHaveTextContent('$7,750.00');

      await soltar('ingresos');
      await waitFor(() => expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled());
      expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent(AL_DIA_A_LAS_10_42);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E73 — (%s) "Actualizar" vuelve a contar los 30 s del monitoreo desde ahí',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);
      await pasan(20_000);

      await fireEvent.press(screen.getByRole('button', { name: 'Actualizar' }));
      await waitFor(() => expect(tablero().consultas('monitoreo')).toBe(2));

      // Sin "Actualizar", la siguiente habría salido a los 30 s de abrir; sale a los 30 s de tocarlo.
      await pasan(20_000);
      expect(tablero().consultas('monitoreo')).toBe(2);
      await pasan(10_000);
      expect(tablero().consultas('monitoreo')).toBe(3);
      expect(tablero().consultas('ingresos')).toBe(2);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E73 y administracion-app-E70 — (%s) el encabezado dice sin mover el foco que consulta y cuándo quedó al día: en iPhone se lo anuncia a VoiceOver al empezar y al terminar cada ronda, y no cada 30 s; en Android lo lee la región viva',
    async (plataforma) => {
      // El apoyo ya lo deja sin lector de pantalla; aquí se cuentan solo los anuncios de esta prueba.
      const anuncio = jest.mocked(AccessibilityInfo.announceForAccessibilityWithOptions);
      anuncio.mockClear();
      tablero().retener('ingresos');
      await abrirElTablero(plataforma);
      await waitFor(() => expect(tablero().pedidas()).toEqual(PETICIONES_DEL_TABLERO));
      expect(screen.getByTestId('al-dia-del-tablero')).toHaveProp('accessibilityLiveRegion', 'polite');
      // Al abrir, "Consultando todas las plazas…" no se anuncia: VoiceOver ya lee la pantalla nueva.
      expect(anuncio).not.toHaveBeenCalled();

      await soltar('ingresos');
      await waitFor(() => expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent(AL_DIA_A_LAS_10_42));

      // La consulta de cada 30 s no es una ronda: el encabezado cambia de hora sin anunciarse.
      await pasan(2 * TREINTA_SEGUNDOS);
      await waitFor(() =>
        expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent('Todas las plazas · al día a las 10:43'),
      );
      const alAbrir = plataforma === 'ios' ? [[AL_DIA_A_LAS_10_42, { queue: true }]] : [];
      expect(anuncio.mock.calls).toEqual(alAbrir);

      tablero().retener('ingresos');
      await fireEvent.press(screen.getByRole('button', { name: 'Actualizar' }));
      await waitFor(() => expect(screen.getByTestId('al-dia-del-tablero')).toHaveTextContent('Consultando todas las plazas…'));
      await soltar('ingresos');
      await waitFor(() => expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled());

      expect(anuncio.mock.calls).toEqual(
        plataforma === 'ios'
          ? [
              ...alAbrir,
              ['Consultando todas las plazas…', { queue: true }],
              ['Todas las plazas · al día a las 10:43', { queue: true }],
            ]
          : [],
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E73 — (%s) jalar la pantalla hacia abajo no actualiza nada: el botón es la única forma',
    async (plataforma) => {
      await abrirElTableroCompleto(plataforma);

      // Ninguna vista del tablero lleva el control de jalar para actualizar.
      let nodo = screen.getByTestId('contenido').parent;
      while (nodo) {
        expect(nodo.props.refreshControl).toBeUndefined();
        nodo = nodo.parent;
      }
      expect(consultasDeCadaRuta()).toEqual(todasPedidas(1));
    },
  );
});
