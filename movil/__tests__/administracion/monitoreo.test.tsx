// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, requisito "Monitoreo de los
// pedidos activos en la app": administracion-app-E28 (los pedidos activos en la lista y en el mapa) y E29 (el monitoreo
// se pone al día solo), con E03 (cada entrada abre su pantalla dentro de la app) y E05 (el 401 en cada pantalla); y,
// del requisito del tablero, administracion-app-E80 (el monitoreo con la Propuesta 7: el resumen por estado y por plaza
// y las recolecciones como horario). Tareas 10.1 y 24.10 de openspec/changes/administracion-en-la-app/tasks.md. El mapa
// de cada teléfono (E30) está en mapa-del-monitoreo.test.tsx; el pedido cancelado (E31) espera DD-016. Al final, sin
// escenario propio, lo que la pantalla hace como la imagen 05 de la Propuesta 06 y como el mapa del panel.
//
// El Módulo D #4 pide la "Vista en tiempo real de todos los pedidos activos con mapa" (NSV-2026-001-v8.pdf:19:ANEXO A,
// Sección A.3). Arthur decidió que la administración la tiene en la app (C-247); cómo, lo decide ADR-0022 (decisiones 9,
// 12 y 13): la misma respuesta para la lista y el mapa, la consulta cada 30 s de ADR-0007 y el mapa sin provider. Las
// reglas de qué pedido está activo y qué marcadores lleva son las del panel (administracion-E06, E07, E09 y E10): la app
// pinta lo que da el servidor. La composición es la de P7-10 de la Propuesta 7 (C-249; design.md, sección 4, F-D04):
// arriba, cuántos pedidos activos hay, por estado y por plaza; el mapa; y las recolecciones como un horario, con la
// línea de ahora.
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado de la
// administración (__tests__/apoyo/administracion.ts) y el monitoreo del contrato de MonitoreoController
// (__tests__/apoyo/administracion/monitoreo.ts). El mapa es la simulación de __mocks__/react-native-maps.tsx, con la ref
// que lee el encuadre; el ciclo de 30 s y la hora del teléfono corren con los temporizadores falsos de Jest.
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { AppState, type AppStateStatus, type NativeEventSubscription } from 'react-native';
import * as Mapas from 'react-native-maps';

import { MENSAJES } from '../../src/acceso/mensajes';
import { leerToken } from '../../src/sesion/almacen';
import { color, tipografia } from '../../src/tema/theme';
import {
  abrirLaAppConLaAdministracion,
  PLATAFORMAS,
  RUTA_DEL_INICIO,
  usarElServidorDeLaAdministracion,
  type Plataforma,
} from '../apoyo/administracion';
import {
  CONFIRMADO,
  consultasDelMonitoreo,
  EN_PROCESO,
  ENTREGADO,
  RECOLECCIONES_DE_P7_10,
  RECOLECTADO,
  RUTA_DEL_MONITOREO,
  usarElMonitoreo,
  type PedidoGuardado,
} from '../apoyo/administracion/monitoreo';
import { laSeccion } from '../apoyo/administracion/tablero';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

// ADR-0007: cada 30 segundos.
const TREINTA_SEGUNDOS = 30_000;

const servidor = usarElServidorDeLaAdministracion('administracion-monitoreo');
const monitoreo = usarElMonitoreo(servidor);

// La simulación del mapa, la misma instancia que importa la app.
const simulacion = Mapas as unknown as typeof import('../../__mocks__/react-native-maps');

// Lo que app.config.ts le dice a la app sobre la compilación: aquí, con la llave del mapa de Android. Sin ella, en
// mapa-del-monitoreo.test.tsx.
const configuracionDeLaApp = Constants.expoConfig as { extra?: Record<string, unknown> };

// Los oyentes de AppState que registró la app, para mandarla al fondo y traerla al frente.
let oyentesDeLaApp: ((estado: AppStateStatus) => void)[] = [];

beforeEach(() => {
  simulacion.__reiniciar();
  configuracionDeLaApp.extra = { mapaDeGoogleEnAndroid: true };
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
  delete configuracionDeLaApp.extra;
  jest.useRealTimers();
});

async function abrirElMonitoreo(plataforma: Plataforma) {
  await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_MONITOREO);
  await screen.findByRole('header', { name: 'Monitoreo de pedidos' });
}

/** Abre el monitoreo y espera a que llegue la primera respuesta, con la lista. */
async function abrirElMonitoreoConLaLista(plataforma: Plataforma, primero: PedidoGuardado) {
  await abrirElMonitoreo(plataforma);
  await screen.findByTestId(`pedido-${primero.id_publico}`);
}

function consultas(): number {
  return consultasDelMonitoreo(servidor());
}

/** Avanza el reloj falso y deja que lleguen las respuestas. */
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

/** El mapa avisa que ya está listo, como lo hace el nativo al terminar de crearse. */
async function elMapaEstaListo() {
  await fireEvent(screen.getByTestId('mapa'), 'mapReady');
}

/** Los textos de una parte de la pantalla, en su orden, unidos con " · ". */
function textosDe(parte: ReturnType<typeof screen.getByTestId>): string {
  return within(parte)
    .getAllByText(/.+/)
    .map((texto) => texto.props.children as string)
    .join(' · ');
}

/** Lo que dice cada pedido del horario, en su orden: "<hora> · a <hora> · <folio> · <estado> · <plaza>". */
function pedidosDeLaLista(): string[] {
  return screen.getAllByTestId(/^pedido-/).map(textosDe);
}

/**
 * El horario de "Recolecciones", de arriba abajo: el encabezado de cada fecha ("mié. 25/11/2026"), cada pedido y la
 * línea "Ahora · HH:MM".
 */
function elHorario(): string[] {
  return within(screen.getByTestId('horario'))
    .getAllByTestId(/^(fecha-|pedido-|linea-de-ahora$)/)
    .map(textosDe);
}

/** El total en grande del resumen y lo que le sigue: "9 · pedidos activos". */
function elTotal(): string {
  return textosDe(screen.getByTestId('resumen-del-monitoreo-total'));
}

/** Cada renglón de "Por estado", en su orden, con su nombre y su cifra: "Confirmado 2". */
function porEstado(): string[] {
  return within(screen.getByTestId('por-estado'))
    .getAllByTestId(/^por-estado-renglon-/)
    .map((renglon) =>
      within(renglon)
        .getAllByText(/.+/)
        .map((texto) => texto.props.children as string)
        .join(' '),
    );
}

/** Los marcadores del mapa, en su orden, con su letra, su punto y lo que lee el lector de pantalla. */
function marcadoresDelMapa() {
  return within(screen.getByTestId('mapa'))
    .getAllByTestId(/^marcador-/)
    .map((marcador) => ({
      testID: marcador.props.testID as string,
      letra: within(marcador).getByText(/^[RE]$/).props.children as string,
      punto: marcador.props.coordinate as { latitude: number; longitude: number },
      dice: marcador.props.accessibilityLabel as string,
    }));
}

function marcador(pedido: PedidoGuardado, tipo: 'recoleccion' | 'entrega') {
  return screen.getByTestId(`marcador-${pedido.id_publico}-${tipo}`);
}

/** Lo que dice el marcador tocado, arriba del mapa, renglón por renglón. */
function loQueDiceElMarcador(): string[] {
  return within(screen.getByTestId('marcador-elegido'))
    .getAllByText(/.+/)
    .map((texto) => texto.props.children as string);
}

describe('administracion-app-E03: cada entrada abre su pantalla dentro de la app', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E03 — (%s) "Monitoreo de pedidos" del inicio abre el monitoreo y "Regresar" vuelve al inicio',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
      await screen.findByRole('header', { name: 'Administración' });
      // El inicio pide el monitoreo para su tablero (administracion-app-E03 y E70).
      await waitFor(() => expect(consultas()).toBe(1));

      // La tarjeta de Monitoreo de pedidos en el mosaico del tablero, con su renglón de estado o sin él.
      await fireEvent.press(screen.getByRole('link', { name: laSeccion('Monitoreo de pedidos') }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_MONITOREO));
      expect(await screen.findByRole('header', { name: 'Monitoreo de pedidos' })).toBeOnTheScreen();
      expect(await screen.findByTestId(`pedido-${EN_PROCESO.id_publico}`)).toBeOnTheScreen();
      expect(consultas()).toBe(2);

      await fireEvent.press(screen.getByRole('button', { name: 'Regresar' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));
      expect(await screen.findByRole('header', { name: 'Administración' })).toBeOnTheScreen();
      // De vuelta a la vista, el inicio vuelve a pedir su conteo.
      await waitFor(() => expect(consultas()).toBe(3));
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
    'administracion-app-E05 — (%s) con el token vencido, el monitoreo recibe 401 y la app vuelve al inicio de sesión',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
      await screen.findByRole('header', { name: 'Administración' });
      // El conteo del inicio ya llegó, con la sesión todavía viva (administracion-app-E03).
      expect(await screen.findByTestId('renglon-de-estado-monitoreo')).toBeOnTheScreen();
      servidor().vencerLaSesion();

      await fireEvent.press(screen.getByRole('link', { name: laSeccion('Monitoreo de pedidos') }));

      await esperarElInicioDeSesion();
      expect(consultas()).toBe(2);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) si el token vence con el monitoreo abierto, la siguiente consulta recibe 401, la app vuelve al inicio de sesión y deja de consultar',
    async (plataforma) => {
      jest.useFakeTimers();
      await abrirElMonitoreoConLaLista(plataforma, EN_PROCESO);

      servidor().vencerLaSesion();
      await pasan(TREINTA_SEGUNDOS);

      await esperarElInicioDeSesion();
      expect(consultas()).toBe(2);
      await pasan(3 * TREINTA_SEGUNDOS);
      expect(consultas()).toBe(2);
    },
  );
});

describe('administracion-app-E28: los pedidos activos en la lista y en el mapa', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E28 — (%s) la lista trae el Confirmado y el En proceso de dos plazas con su folio, su estado operativo, su plaza y su recolección, y no el Entregado',
    async (plataforma) => {
      await abrirElMonitoreoConLaLista(plataforma, EN_PROCESO);

      expect(elTotal()).toBe('2 · pedidos activos');
      expect(screen.getByText('Todas las plazas · se pone al día cada 30 s')).toBeOnTheScreen();
      expect(screen.getByRole('header', { name: 'Recolecciones' })).toBeOnTheScreen();
      // La fecha de la recolección va en el encabezado de su día (administracion-app-E80).
      expect(pedidosDeLaLista()).toEqual([
        '09:00 · a 10:00 · 7K2M9QXA · En proceso · Plaza de prueba Durango',
        '11:00 · a 12:00 · R6T3N8VB · Confirmado · Plaza de prueba Torreón',
      ]);
      expect(screen.getByTestId('fecha-2026-11-24')).toHaveTextContent(/^mar\. 24\/11\/2026/);
      expect(screen.queryByTestId(`pedido-${ENTREGADO.id_publico}`)).not.toBeOnTheScreen();
      expect(screen.queryByText(/M4P7R2KD/)).not.toBeOnTheScreen();
      // Una sola consulta da la lista y el mapa.
      expect(servidor().peticiones().map(({ metodo, ruta }) => `${metodo} ${ruta}`)).toEqual([
        'GET /cuenta',
        `GET ${RUTA_DEL_MONITOREO}`,
      ]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E28 — (%s) el mapa trae una R en la recolección de cada pedido y una E en la entrega que es en otra dirección, y ningún otro marcador',
    async (plataforma) => {
      await abrirElMonitoreoConLaLista(plataforma, EN_PROCESO);

      expect(marcadoresDelMapa()).toEqual([
        {
          testID: `marcador-${EN_PROCESO.id_publico}-recoleccion`,
          letra: 'R',
          punto: { latitude: EN_PROCESO.recoleccion.latitud, longitude: EN_PROCESO.recoleccion.longitud },
          dice: 'Pedido 7K2M9QXA, En proceso, Recolección, Plaza de prueba Durango',
        },
        {
          testID: `marcador-${EN_PROCESO.id_publico}-entrega`,
          letra: 'E',
          punto: { latitude: EN_PROCESO.entrega?.latitud, longitude: EN_PROCESO.entrega?.longitud },
          dice: 'Pedido 7K2M9QXA, En proceso, Entrega, Plaza de prueba Durango',
        },
        {
          testID: `marcador-${CONFIRMADO.id_publico}-recoleccion`,
          letra: 'R',
          punto: { latitude: CONFIRMADO.recoleccion.latitud, longitude: CONFIRMADO.recoleccion.longitud },
          dice: 'Pedido R6T3N8VB, Confirmado, Recolección y entrega, Plaza de prueba Torreón',
        },
      ]);
      expect(screen.getByText('R: recolección · E: entrega en otra dirección')).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E28 — (%s) al tocar un marcador dice el folio, el estado, si es la recolección o la entrega, y la plaza',
    async (plataforma) => {
      await abrirElMonitoreoConLaLista(plataforma, EN_PROCESO);
      expect(screen.queryByTestId('marcador-elegido')).not.toBeOnTheScreen();

      await fireEvent.press(marcador(EN_PROCESO, 'recoleccion'));
      expect(loQueDiceElMarcador()).toEqual(['Pedido 7K2M9QXA', 'En proceso · Recolección', 'Plaza de prueba Durango']);
      // Lo que dice va encima del mapa, pero no recibe los toques: en el teléfono, los marcadores que quedan debajo se
      // siguen tocando y esa parte del mapa se sigue arrastrando. La simulación no reparte los toques como el nativo, así
      // que se lee la propiedad.
      expect(screen.getByTestId('marcador-elegido')).toHaveProp('pointerEvents', 'none');

      await fireEvent.press(marcador(EN_PROCESO, 'entrega'));
      expect(loQueDiceElMarcador()).toEqual(['Pedido 7K2M9QXA', 'En proceso · Entrega', 'Plaza de prueba Durango']);

      await fireEvent.press(marcador(CONFIRMADO, 'recoleccion'));
      expect(loQueDiceElMarcador()).toEqual([
        'Pedido R6T3N8VB',
        'Confirmado · Recolección y entrega',
        'Plaza de prueba Torreón',
      ]);
    },
  );

  test('administracion-app-E28 — el mapa no muestra la posición de ningún repartidor: cada marcador es de un pedido de la lista', async () => {
    await abrirElMonitoreoConLaLista('android', EN_PROCESO);

    const pedidosDeLaPantalla = screen.getAllByTestId(/^pedido-/).map((tarjeta) => tarjeta.props.testID as string);
    for (const { testID } of marcadoresDelMapa()) {
      const [, pedido, tipo] = /^marcador-(.+)-(recoleccion|entrega)$/.exec(testID) ?? [];
      expect(pedidosDeLaPantalla).toContain(`pedido-${pedido}`);
      expect(['recoleccion', 'entrega']).toContain(tipo);
    }
    expect(screen.queryByText(/repartidor/i)).not.toBeOnTheScreen();
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E28 — (%s) sin pedidos activos, el mapa sin marcadores y "No hay pedidos activos.", como el panel',
    async (plataforma) => {
      monitoreo().poner([ENTREGADO]);

      await abrirElMonitoreo(plataforma);

      expect(await screen.findByText('No hay pedidos activos.')).toBeOnTheScreen();
      expect(elTotal()).toBe('0 · pedidos activos');
      expect(screen.getByText('Todas las plazas · se pone al día cada 30 s')).toBeOnTheScreen();
      expect(screen.getByTestId('mapa')).toBeOnTheScreen();
      expect(within(screen.getByTestId('mapa')).queryAllByTestId(/^marcador-/)).toEqual([]);
      expect(screen.queryByText('R: recolección · E: entrega en otra dirección')).not.toBeOnTheScreen();
      expect(screen.queryByRole('header', { name: 'Recolecciones' })).not.toBeOnTheScreen();
    },
  );

  test('administracion-app-E28 — con un solo pedido activo, dice "1 pedido activo"', async () => {
    monitoreo().poner([CONFIRMADO]);

    await abrirElMonitoreoConLaLista('ios', CONFIRMADO);

    expect(elTotal()).toBe('1 · pedido activo');
    expect(screen.getByLabelText('1 pedido activo')).toBeOnTheScreen();
  });
});

describe('administracion-app-E29: el monitoreo se pone al día solo', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    monitoreo().poner([RECOLECTADO, EN_PROCESO]);
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E29 — (%s) un pedido que pasa de Recolectado a En proceso se ve En proceso en la lista y en el marcador en 30 segundos o menos, sin tocar nada',
    async (plataforma) => {
      await abrirElMonitoreoConLaLista(plataforma, RECOLECTADO);
      expect(within(screen.getByTestId(`pedido-${RECOLECTADO.id_publico}`)).getByText('Recolectado')).toBeOnTheScreen();
      await fireEvent.press(marcador(RECOLECTADO, 'recoleccion'));
      expect(loQueDiceElMarcador()).toContain('Recolectado · Recolección y entrega');

      // La lavandería lo pasa a En proceso.
      monitoreo().cambiar(RECOLECTADO.id_publico, 'en_proceso');
      await pasan(TREINTA_SEGUNDOS);

      expect(consultas()).toBe(2);
      const tarjeta = screen.getByTestId(`pedido-${RECOLECTADO.id_publico}`);
      expect(within(tarjeta).getByText('En proceso')).toBeOnTheScreen();
      expect(within(tarjeta).queryByText('Recolectado')).not.toBeOnTheScreen();
      expect(marcador(RECOLECTADO, 'recoleccion').props.accessibilityLabel).toBe(
        'Pedido W9C4D7PL, En proceso, Recolección y entrega, Plaza de prueba Torreón',
      );
      // El marcador tocado sigue diciendo lo suyo, con sus datos nuevos.
      expect(loQueDiceElMarcador()).toEqual([
        'Pedido W9C4D7PL',
        'En proceso · Recolección y entrega',
        'Plaza de prueba Torreón',
      ]);
    },
  );

  test('administracion-app-E29 — sigue consultando cada 30 segundos mientras la pantalla está visible', async () => {
    await abrirElMonitoreoConLaLista('android', RECOLECTADO);

    await pasan(TREINTA_SEGUNDOS - 1);
    expect(consultas()).toBe(1);
    await pasan(1);
    expect(consultas()).toBe(2);
    await pasan(2 * TREINTA_SEGUNDOS);
    expect(consultas()).toBe(4);
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E29 — (%s) con la app al fondo deja de consultar, y al traerla al frente consulta de inmediato y retoma el ciclo',
    async (plataforma) => {
      await abrirElMonitoreoConLaLista(plataforma, RECOLECTADO);

      await mandarLaAppA('background');
      monitoreo().cambiar(RECOLECTADO.id_publico, 'en_proceso');
      await pasan(3 * TREINTA_SEGUNDOS);
      expect(consultas()).toBe(1);

      await mandarLaAppA('active');

      expect(consultas()).toBe(2);
      await waitFor(() =>
        expect(within(screen.getByTestId(`pedido-${RECOLECTADO.id_publico}`)).getByText('En proceso')).toBeOnTheScreen(),
      );
      await pasan(TREINTA_SEGUNDOS);
      expect(consultas()).toBe(3);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E29 — (%s) con la pantalla cerrada deja de consultar, y al abrirla otra vez consulta de inmediato',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
      await screen.findByRole('header', { name: 'Administración' });
      // El inicio pide el monitoreo para su tablero (administracion-app-E03 y E70).
      await waitFor(() => expect(consultas()).toBe(1));
      await fireEvent.press(screen.getByRole('link', { name: laSeccion('Monitoreo de pedidos') }));
      await screen.findByTestId(`pedido-${RECOLECTADO.id_publico}`);
      expect(consultas()).toBe(2);

      await fireEvent.press(screen.getByRole('button', { name: 'Regresar' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));
      // De vuelta a la vista, el tablero del inicio lo pide de inmediato y cada 30 s (administracion-app-E72 y E73): tres
      // más en 90 s. El monitoreo cerrado, ninguna.
      await waitFor(() => expect(consultas()).toBe(3));
      await pasan(3 * TREINTA_SEGUNDOS);
      expect(consultas()).toBe(6);

      await act(() => router.push(RUTA_DEL_MONITOREO));

      await waitFor(() => expect(consultas()).toBe(7));
      expect(await screen.findByTestId(`pedido-${RECOLECTADO.id_publico}`)).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E29 — (%s) el mapa no se vuelve a crear en cada consulta: cambian sus marcadores, y se encuadra solo la primera vez que hay pedidos',
    async (plataforma) => {
      monitoreo().poner([]);
      await abrirElMonitoreo(plataforma);
      await screen.findByText('No hay pedidos activos.');
      const elMapa = screen.getByTestId('mapa');
      await elMapaEstaListo();
      // Sin pedidos no hay nada que encuadrar.
      expect(simulacion.__referenciaDelMapa.fitToCoordinates).not.toHaveBeenCalled();
      expect(simulacion.__referenciaDelMapa.animateToRegion).not.toHaveBeenCalled();

      // Llegan dos pedidos: se encuadran sus tres marcadores, una vez.
      monitoreo().poner([RECOLECTADO, EN_PROCESO]);
      await pasan(TREINTA_SEGUNDOS);
      await screen.findByTestId(`pedido-${RECOLECTADO.id_publico}`);

      expect(screen.getByTestId('mapa')).toBe(elMapa);
      expect(marcadoresDelMapa().map(({ testID }) => testID)).toEqual([
        `marcador-${RECOLECTADO.id_publico}-recoleccion`,
        `marcador-${EN_PROCESO.id_publico}-recoleccion`,
        `marcador-${EN_PROCESO.id_publico}-entrega`,
      ]);
      expect(simulacion.__referenciaDelMapa.fitToCoordinates).toHaveBeenCalledTimes(1);
      expect(simulacion.__referenciaDelMapa.fitToCoordinates).toHaveBeenCalledWith(
        [
          { latitude: RECOLECTADO.recoleccion.latitud, longitude: RECOLECTADO.recoleccion.longitud },
          { latitude: EN_PROCESO.recoleccion.latitud, longitude: EN_PROCESO.recoleccion.longitud },
          { latitude: EN_PROCESO.entrega?.latitud, longitude: EN_PROCESO.entrega?.longitud },
        ],
        expect.objectContaining({ animated: true }),
      );

      // Las consultas siguientes cambian los marcadores sobre el mismo mapa, sin encuadrar otra vez.
      monitoreo().poner([EN_PROCESO, CONFIRMADO]);
      await pasan(TREINTA_SEGUNDOS);
      await waitFor(() => expect(screen.queryByTestId(`pedido-${RECOLECTADO.id_publico}`)).not.toBeOnTheScreen());
      await pasan(TREINTA_SEGUNDOS);

      expect(consultas()).toBe(4);
      expect(screen.getByTestId('mapa')).toBe(elMapa);
      expect(marcadoresDelMapa().map(({ testID }) => testID)).toEqual([
        `marcador-${EN_PROCESO.id_publico}-recoleccion`,
        `marcador-${EN_PROCESO.id_publico}-entrega`,
        `marcador-${CONFIRMADO.id_publico}-recoleccion`,
      ]);
      expect(simulacion.__referenciaDelMapa.fitToCoordinates).toHaveBeenCalledTimes(1);
      expect(simulacion.__referenciaDelMapa.animateToRegion).not.toHaveBeenCalled();
    },
  );

  test('administracion-app-E29 — si la primera respuesta llega antes de que el mapa esté listo, se encuadra cuando lo está, una sola vez', async () => {
    await abrirElMonitoreoConLaLista('android', RECOLECTADO);
    expect(simulacion.__referenciaDelMapa.fitToCoordinates).not.toHaveBeenCalled();

    await elMapaEstaListo();
    await pasan(TREINTA_SEGUNDOS);

    expect(simulacion.__referenciaDelMapa.fitToCoordinates).toHaveBeenCalledTimes(1);
  });

  test('administracion-app-E29 — el marcador tocado deja de decirse cuando su pedido sale del monitoreo', async () => {
    await abrirElMonitoreoConLaLista('android', RECOLECTADO);
    await fireEvent.press(marcador(RECOLECTADO, 'recoleccion'));
    expect(screen.getByTestId('marcador-elegido')).toBeOnTheScreen();

    monitoreo().cambiar(RECOLECTADO.id_publico, 'entregado');
    await pasan(TREINTA_SEGUNDOS);

    await waitFor(() => expect(screen.queryByTestId(`pedido-${RECOLECTADO.id_publico}`)).not.toBeOnTheScreen());
    expect(screen.queryByTestId('marcador-elegido')).not.toBeOnTheScreen();
  });
});

// La hora de las plazas de prueba: los instantes de la recolección llevan su desfase, -06:00 (pedidoComoSale() de
// __tests__/apoyo/administracion/monitoreo.ts).
const SEIS_HORAS = 6 * 60 * 60 * 1000;

/**
 * El reloj de la prueba en ese momento de la hora de la plaza ("2026-11-26T10:42:00"), con el teléfono en la misma zona,
 * seis horas al oeste de UTC, sea cual sea la del equipo que corre Jest: así "Ahora · 10:42" y "· hoy" no dependen de
 * él. Poner process.env.TZ dentro de una prueba no cambia la zona (reglas-del-tablero.test.ts). Las lecturas en hora
 * local se cambian en el Date de verdad, antes de poner el reloj falso: renderRouter() vuelve a poner los temporizadores
 * falsos con un Date nuevo (node_modules/expo-router/build/testing-library/index.js), que hereda de él.
 */
function elTelefonoALas(fechaYHora: string) {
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
  jest.spyOn(Date.prototype, 'getHours').mockImplementation(function (this: Date) {
    return enLaZona(this).getUTCHours();
  });
  jest.spyOn(Date.prototype, 'getMinutes').mockImplementation(function (this: Date) {
    return enLaZona(this).getUTCMinutes();
  });
  jest.useFakeTimers({ now: new Date(`${fechaYHora}-06:00`) });
}

/** Los pedidos de P7-10 en el servidor simulado y el monitoreo abierto, con su horario. */
async function abrirElMonitoreoDeP7_10(plataforma: Plataforma) {
  monitoreo().poner([...RECOLECCIONES_DE_P7_10]);
  await abrirElMonitoreoConLaLista(plataforma, RECOLECCIONES_DE_P7_10[0]);
}

// Los renglones del horario de P7-10, de la respuesta: el día de ayer, los de hoy y el rechazado con su marca.
const DEL_MIERCOLES = [
  '09:00 · a 10:00 · 7K2M9QXA · En proceso · Plaza de prueba Durango',
  '10:00 · a 11:00 · F2H6J9QD · En proceso de entrega · Plaza de prueba Durango',
  '12:00 · a 13:00 · K4P8T2NB · Listo · Plaza de prueba Torreón',
  '16:00 · a 17:00 · M8C3V5RA · En proceso · Plaza de prueba Torreón',
];
const W9C4D7PK = '09:00 · a 10:00 · W9C4D7PK · Recolectado · Plaza de prueba Torreón';
const R6T3N8VB = '11:00 · a 12:00 · R6T3N8VB · Confirmado · Plaza de prueba Durango';
// El tono de la insignia de cada estado en P7-10, con el token de la variable que usa la maqueta: --p-en-proceso,
// --p-listo (también el En proceso de entrega), --p-recolectado, --atencion (el Confirmado), --accion (el Rechazado) y
// --p-confirmado (el Aceptado).
const TONO_DE_P7_10: Record<string, string> = {
  en_proceso: color.pedido.en_proceso,
  en_entrega: color.pedido.listo,
  listo: color.pedido.listo,
  recolectado: color.pedido.recolectado,
  confirmado: color.estado.atencion,
  rechazado: color.semantico.accion,
  aceptado: color.pedido.confirmado,
};
const DEL_JUEVES_DESDE_LAS_12 = [
  '12:00 · a 13:00 · B3V7N1QS · Rechazado · Plaza de prueba Durango · Qué pasa con él: · Por confirmar · DD-103, DD-016',
  '13:00 · a 14:00 · H5M2X8WC · Aceptado · Plaza de prueba Torreón',
  '16:00 · a 17:00 · T7Q4K9ZE · Confirmado · Plaza de prueba Durango',
];

describe('administracion-app-E80: el monitoreo con el resumen por estado y por plaza y las recolecciones como horario', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E80 — (%s) arriba, 9 en grande, "pedidos activos" y "Todas las plazas · se pone al día cada 30 s"; debajo, "Por estado", con el rechazado aparte en neutro, y "Por plaza"',
    async (plataforma) => {
      elTelefonoALas('2026-11-26T10:42:00');
      await abrirElMonitoreoDeP7_10(plataforma);

      const total = within(screen.getByTestId('resumen-del-monitoreo-total'));
      expect(elTotal()).toBe('9 · pedidos activos');
      expect(total.getByText('9')).toHaveStyle({ fontSize: tipografia.escala.despliegue });
      expect(screen.getByLabelText('9 pedidos activos')).toBeOnTheScreen();
      expect(
        within(screen.getByTestId('resumen-del-monitoreo')).getByText('Todas las plazas · se pone al día cada 30 s'),
      ).toBeOnTheScreen();

      // "Por estado", en el orden de "estados" de la respuesta, con el rechazado aparte, bajo una línea.
      expect(screen.getByText('Por estado')).toBeOnTheScreen();
      expect(porEstado()).toEqual([
        'Confirmado 2',
        'Aceptado 1',
        'Recolectado 1',
        'En proceso 2',
        'Listo 1',
        'En proceso de entrega 1',
        'Rechazado 1',
      ]);
      const partes = within(screen.getByTestId('por-estado'))
        .getAllByTestId(/^por-estado-(renglon-|linea-de-aparte$)/)
        .map((parte) => parte.props.testID as string);
      expect(partes.slice(-2)).toEqual(['por-estado-linea-de-aparte', 'por-estado-renglon-rechazado']);
      // En neutro, no en el color de error, mientras DD-103 no diga qué pasa con él (administracion-app-E68).
      expect(screen.getByTestId('por-estado-barra-rechazado')).toHaveStyle({
        backgroundColor: color.semantico.borde_fuerte,
      });
      expect(screen.getByTestId('por-estado-barra-confirmado')).toHaveStyle({ backgroundColor: color.semantico.accion });
      expect(screen.getByTestId('por-estado')).toHaveProp(
        'accessibilityLabel',
        'Pedidos activos por estado. Confirmado: 2; Aceptado: 1; Recolectado: 1; En proceso: 2; Listo: 1; En proceso de entrega: 1; Rechazado: 1',
      );

      // "Por plaza": los mismos pedidos por su plaza, en el orden en que aparece cada una en la lista.
      expect(textosDe(screen.getByTestId('por-plaza'))).toBe(
        'Por plaza · Plaza de prueba Durango · 5 · Plaza de prueba Torreón · 4',
      );
      expect(screen.getByLabelText('Plaza de prueba Durango: 5')).toBeOnTheScreen();

      // Después, el mapa con su leyenda, y al final el horario.
      const enOrden = screen
        .getAllByTestId(/^(resumen-del-monitoreo|mapa|leyenda-del-mapa|horario)$/)
        .map((parte) => parte.props.testID as string);
      expect(enOrden).toEqual(['resumen-del-monitoreo', 'mapa', 'leyenda-del-mapa', 'horario']);
      expect(screen.getByTestId('leyenda-del-mapa')).toHaveTextContent('R: recolección · E: entrega en otra dirección');
      // El mapa, del alto de P7-10: 192, el más cercano a sus 190 con los tokens de espaciado (design.md, sección 5,
      // «Lo que se decide aquí», punto 14).
      expect(screen.getByTestId('marco-del-mapa')).toHaveStyle({ height: 192 });
    },
  );

  test('administracion-app-E80 — un estado sin pedidos va con su raya y su 0, en su lugar, y el rechazado sin pedidos también', async () => {
    // El En proceso y el Confirmado: los demás estados activos, sin pedidos.
    await abrirElMonitoreoConLaLista('android', EN_PROCESO);

    expect(porEstado()).toEqual([
      'Confirmado 1',
      'Aceptado 0',
      'Recolectado 0',
      'En proceso 1',
      'Listo 0',
      'En proceso de entrega 0',
      'Rechazado 0',
    ]);
    for (const codigo of ['aceptado', 'recolectado', 'listo', 'en_entrega', 'rechazado']) {
      expect(screen.getByTestId(`por-estado-raya-${codigo}`)).toBeOnTheScreen();
      expect(screen.queryByTestId(`por-estado-barra-${codigo}`)).not.toBeOnTheScreen();
    }
    expect(textosDe(screen.getByTestId('por-plaza'))).toBe(
      'Por plaza · Plaza de prueba Durango · 1 · Plaza de prueba Torreón · 1',
    );
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E80 — (%s) "Recolecciones" es un horario en una sola tarjeta: un encabezado por fecha, el del día del teléfono con "· hoy", la hora a la izquierda y el folio, la insignia y la plaza a la derecha, en el orden de la respuesta, con "Ahora · 10:42" entre la última recolección que ya empezó y la primera que no',
    async (plataforma) => {
      elTelefonoALas('2026-11-26T10:42:00');
      await abrirElMonitoreoDeP7_10(plataforma);

      expect(screen.getByRole('header', { name: 'Recolecciones' })).toBeOnTheScreen();
      expect(elHorario()).toEqual([
        'mié. 25/11/2026',
        ...DEL_MIERCOLES,
        'jue. 26/11/2026 · hoy',
        W9C4D7PK,
        'Ahora · 10:42',
        R6T3N8VB,
        ...DEL_JUEVES_DESDE_LAS_12,
      ]);
      // Una sola tarjeta: cada pedido es una fila del horario, no una tarjeta por pedido.
      expect(within(screen.getByTestId('horario')).getAllByTestId(/^pedido-/)).toHaveLength(9);
      expect(screen.getAllByTestId(/^pedido-/)).toHaveLength(9);
      // La hora a la izquierda, en su columna; el folio, la insignia y la plaza a la derecha.
      const fila = within(screen.getByTestId(`pedido-${RECOLECCIONES_DE_P7_10[0].id_publico}`));
      expect(textosDe(fila.getByTestId('hora-del-pedido'))).toBe('09:00 · a 10:00');
      expect(textosDe(fila.getByTestId('datos-del-pedido'))).toBe('7K2M9QXA · En proceso · Plaza de prueba Durango');
      // La insignia cuadrada de su estado operativo, con el tono que dibuja P7-10 en cada una, también la del rechazado.
      for (const pedido of RECOLECCIONES_DE_P7_10) {
        const insignia = within(screen.getByTestId(`pedido-${pedido.id_publico}`)).getByTestId('estado-del-pedido');
        expect(insignia).toHaveStyle({ borderColor: TONO_DE_P7_10[pedido.estado], borderRadius: 4 });
      }
      // Los dos que no llevan el color de su nombre en color.pedido: el rechazado, en --accion, y el Confirmado de la
      // lavandería, en --atencion.
      const insigniaDe = (folio: string) => {
        const pedido = RECOLECCIONES_DE_P7_10.find((otro) => otro.folio === folio);
        return within(screen.getByTestId(`pedido-${pedido?.id_publico}`)).getByTestId('estado-del-pedido');
      };
      expect(insigniaDe('B3V7N1QS')).toHaveStyle({ borderColor: color.semantico.accion });
      expect(insigniaDe('R6T3N8VB')).toHaveStyle({ borderColor: color.estado.atencion });
      // Cada fila se lee en un solo anuncio, con la hora de su recolección.
      expect(
        screen.getByLabelText('Recolección de 09:00 a 10:00. Pedido 7K2M9QXA, En proceso, Plaza de prueba Durango'),
      ).toBeOnTheScreen();
    },
  );

  test('administracion-app-E80 — el pedido rechazado lleva "Qué pasa con él:" y "Por confirmar · DD-103, DD-016", y ningún otro', async () => {
    elTelefonoALas('2026-11-26T10:42:00');
    await abrirElMonitoreoDeP7_10('ios');

    const rechazado = RECOLECCIONES_DE_P7_10.find(({ estado }) => estado === 'rechazado');
    const fila = within(screen.getByTestId(`pedido-${rechazado?.id_publico}`));
    expect(fila.getByText('Qué pasa con él:')).toBeOnTheScreen();
    expect(fila.getByText('Por confirmar · DD-103, DD-016')).toBeOnTheScreen();
    expect(screen.getAllByText('Qué pasa con él:')).toHaveLength(1);
    expect(screen.getAllByText('Por confirmar · DD-103, DD-016')).toHaveLength(1);
    expect(
      screen.getByLabelText(
        'Recolección de 12:00 a 13:00. Pedido B3V7N1QS, Rechazado, Plaza de prueba Durango. Qué pasa con él: Por confirmar · DD-103, DD-016',
      ),
    ).toBeOnTheScreen();
  });

  test('administracion-app-E80 — si ya empezaron todas las recolecciones, "Ahora" va al final', async () => {
    elTelefonoALas('2026-11-26T18:05:00');
    await abrirElMonitoreoDeP7_10('android');

    expect(elHorario()).toEqual([
      'mié. 25/11/2026',
      ...DEL_MIERCOLES,
      'jue. 26/11/2026 · hoy',
      W9C4D7PK,
      R6T3N8VB,
      ...DEL_JUEVES_DESDE_LAS_12,
      'Ahora · 18:05',
    ]);
  });

  test('administracion-app-E80 — si no ha empezado ninguna, "Ahora" va al principio', async () => {
    elTelefonoALas('2026-11-24T20:30:00');
    await abrirElMonitoreoDeP7_10('ios');

    expect(elHorario()).toEqual([
      'Ahora · 20:30',
      'mié. 25/11/2026',
      ...DEL_MIERCOLES,
      'jue. 26/11/2026',
      W9C4D7PK,
      R6T3N8VB,
      ...DEL_JUEVES_DESDE_LAS_12,
    ]);
  });

  test('administracion-app-E80 — si no ha empezado ninguna y la primera es de hoy, "Ahora" va al principio, antes del encabezado de hoy', async () => {
    elTelefonoALas('2026-11-26T08:15:00');
    const deHoy = RECOLECCIONES_DE_P7_10.filter(({ fecha }) => fecha === '2026-11-26');
    monitoreo().poner([...deHoy]);
    await abrirElMonitoreoConLaLista('android', deHoy[0]);

    expect(elHorario()).toEqual([
      'Ahora · 08:15',
      'jue. 26/11/2026 · hoy',
      W9C4D7PK,
      R6T3N8VB,
      ...DEL_JUEVES_DESDE_LAS_12,
    ]);
  });

  test('administracion-app-E80 — si la primera que no ha empezado es la primera de hoy, "Ahora" va bajo el encabezado de hoy, no al final del día anterior', async () => {
    elTelefonoALas('2026-11-26T08:15:00');
    await abrirElMonitoreoDeP7_10('android');

    expect(elHorario()).toEqual([
      'mié. 25/11/2026',
      ...DEL_MIERCOLES,
      'jue. 26/11/2026 · hoy',
      'Ahora · 08:15',
      W9C4D7PK,
      R6T3N8VB,
      ...DEL_JUEVES_DESDE_LAS_12,
    ]);
  });

  test('administracion-app-E80 — si la primera que no ha empezado es de otro día, "Ahora" va antes de su encabezado, al final del día de hoy', async () => {
    elTelefonoALas('2026-11-25T20:30:00');
    await abrirElMonitoreoDeP7_10('ios');

    expect(elHorario()).toEqual([
      'mié. 25/11/2026 · hoy',
      ...DEL_MIERCOLES,
      'Ahora · 20:30',
      'jue. 26/11/2026',
      W9C4D7PK,
      R6T3N8VB,
      ...DEL_JUEVES_DESDE_LAS_12,
    ]);
  });

  test('administracion-app-E80 y administracion-app-E29 — con cada consulta de 30 s, "Ahora" sigue la hora del teléfono y pasa la recolección que empezó', async () => {
    elTelefonoALas('2026-11-26T10:59:45');
    await abrirElMonitoreoDeP7_10('android');
    expect(elHorario().slice(6, 9)).toEqual([W9C4D7PK, 'Ahora · 10:59', R6T3N8VB]);

    await pasan(TREINTA_SEGUNDOS);

    expect(consultas()).toBe(2);
    expect(elHorario().slice(6, 9)).toEqual([W9C4D7PK, R6T3N8VB, 'Ahora · 11:00']);
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E80 — (%s) sin pedidos activos, "0 pedidos activos", sin barras ni horario, y "No hay pedidos activos."',
    async (plataforma) => {
      monitoreo().poner([ENTREGADO]);

      await abrirElMonitoreo(plataforma);

      expect(await screen.findByText('No hay pedidos activos.')).toBeOnTheScreen();
      expect(elTotal()).toBe('0 · pedidos activos');
      expect(screen.getByText('Todas las plazas · se pone al día cada 30 s')).toBeOnTheScreen();
      expect(screen.queryByText('Por estado')).not.toBeOnTheScreen();
      expect(screen.queryByTestId('por-estado')).not.toBeOnTheScreen();
      expect(screen.queryByTestId('por-plaza')).not.toBeOnTheScreen();
      expect(screen.queryByTestId('horario')).not.toBeOnTheScreen();
      expect(screen.queryByRole('header', { name: 'Recolecciones' })).not.toBeOnTheScreen();
      expect(screen.queryByTestId('linea-de-ahora')).not.toBeOnTheScreen();
      // El mapa sigue, sin marcadores ni leyenda (imagen 27 de la Propuesta 6).
      expect(screen.getByTestId('mapa')).toBeOnTheScreen();
      expect(screen.queryByTestId('leyenda-del-mapa')).not.toBeOnTheScreen();
    },
  );

  test('administracion-app-E80 — con un pedido, "1 pedido activo", y al ponerse al día cada 30 s cambian el resumen y el horario', async () => {
    elTelefonoALas('2026-11-26T10:42:00');
    monitoreo().poner([RECOLECCIONES_DE_P7_10[4]]);
    await abrirElMonitoreoConLaLista('ios', RECOLECCIONES_DE_P7_10[4]);
    expect(elTotal()).toBe('1 · pedido activo');
    expect(porEstado()).toContain('Recolectado 1');

    // La lavandería lo pasa a En proceso y llega otro pedido.
    monitoreo().poner([
      { ...RECOLECCIONES_DE_P7_10[4], estado: 'en_proceso' },
      RECOLECCIONES_DE_P7_10[5],
    ]);
    await pasan(TREINTA_SEGUNDOS);

    expect(consultas()).toBe(2);
    expect(elTotal()).toBe('2 · pedidos activos');
    expect(porEstado()).toEqual(expect.arrayContaining(['Recolectado 0', 'En proceso 1', 'Confirmado 1']));
    expect(elHorario()).toEqual([
      'jue. 26/11/2026 · hoy',
      '09:00 · a 10:00 · W9C4D7PK · En proceso · Plaza de prueba Torreón',
      'Ahora · 10:42',
      R6T3N8VB,
    ]);
  });
});

// Lo que la pantalla hace sin un escenario propio en la spec: lo que pasa si la consulta no llega, como la imagen 05 de
// la Propuesta 06, y lo que el mapa hace como el del panel
// (servidor/resources/views/filament/pages/monitoreo-de-pedidos/mapa.blade.php). No cubren ningún escenario.
describe('sin escenario propio: como la imagen 05 de la Propuesta 06 y como el mapa del panel', () => {
  test.each(PLATAFORMAS)(
    'sin escenario (imagen 05 de la Propuesta 06) — (%s) si el monitoreo no llega, lo dice con el mensaje general y "Intentar de nuevo" lo vuelve a pedir',
    async (plataforma) => {
      servidor().interceptar = ({ ruta }) => {
        if (ruta === RUTA_DEL_MONITOREO) {
          throw new TypeError('Network request failed');
        }
        return undefined;
      };

      await abrirElMonitoreo(plataforma);

      expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
      // El mapa sigue montado, sin marcadores.
      expect(screen.getByTestId('mapa')).toBeOnTheScreen();

      servidor().interceptar = null;
      await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

      expect(await screen.findByTestId(`pedido-${EN_PROCESO.id_publico}`)).toBeOnTheScreen();
      expect(screen.queryByText(MENSAJES.sinConexion)).not.toBeOnTheScreen();
      expect(consultas()).toBe(2);
    },
  );

  test('sin escenario (como el mapa del panel) — con un solo marcador, se centra en él en lugar de encuadrar un solo punto', async () => {
    jest.useFakeTimers();
    monitoreo().poner([RECOLECTADO]);
    await abrirElMonitoreoConLaLista('ios', RECOLECTADO);

    await elMapaEstaListo();
    await pasan(TREINTA_SEGUNDOS);

    expect(simulacion.__referenciaDelMapa.fitToCoordinates).not.toHaveBeenCalled();
    expect(simulacion.__referenciaDelMapa.animateToRegion).toHaveBeenCalledTimes(1);
    expect(simulacion.__referenciaDelMapa.animateToRegion).toHaveBeenCalledWith(
      expect.objectContaining({
        latitude: RECOLECTADO.recoleccion.latitud,
        longitude: RECOLECTADO.recoleccion.longitud,
      }),
    );
  });

  test.each(PLATAFORMAS)(
    'sin escenario (como la ventana del marcador del panel, que se cierra) — (%s) tocar el mapa fuera de los marcadores deja de decir el marcador tocado',
    async (plataforma) => {
      await abrirElMonitoreoConLaLista(plataforma, EN_PROCESO);
      await fireEvent.press(marcador(EN_PROCESO, 'recoleccion'));
      expect(screen.getByTestId('marcador-elegido')).toBeOnTheScreen();

      // El toque de un marcador sube al mapa: cada marcador lo detiene (stopPropagation), y si aun así llega, el mapa
      // lo reconoce por su "marker-press" y no cierra nada (node_modules/react-native-maps/src/MapMarker.tsx).
      for (const elemento of within(screen.getByTestId('mapa')).getAllByTestId(/^marcador-/)) {
        expect(elemento).toHaveProp('stopPropagation', true);
      }
      await fireEvent.press(screen.getByTestId('mapa'), { nativeEvent: { action: 'marker-press' } });
      expect(loQueDiceElMarcador()).toEqual(['Pedido 7K2M9QXA', 'En proceso · Recolección', 'Plaza de prueba Durango']);

      await fireEvent.press(screen.getByTestId('mapa'), { nativeEvent: { action: 'press' } });
      expect(screen.queryByTestId('marcador-elegido')).not.toBeOnTheScreen();

      // Otro marcador lo vuelve a decir.
      await fireEvent.press(marcador(CONFIRMADO, 'recoleccion'));
      expect(loQueDiceElMarcador()).toEqual([
        'Pedido R6T3N8VB',
        'Confirmado · Recolección y entrega',
        'Plaza de prueba Torreón',
      ]);
    },
  );
});
