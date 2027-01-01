// Spec: openspec/changes/lavanderias-cercanas/specs/cercanas/spec.md, cercanas-E12, cercanas-E14 y cercanas-E15
// (tarea 3.1), y cercanas-E23 y cercanas-E26 (tarea 3.3). La pantalla principal: un pin por lavandería, su tarjeta
// (componente 1 de vault/design-system/componentes.md) y el paso al perfil; el estado vacío, distinto fuera de la zona
// de servicio y en la zona sin lavanderías (C-293); y "Pedido nuevo", que abre la lista para elegir lavandería.
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android. El mapa, el permiso y el GPS son
// las simulaciones de __mocks__/, y el servidor va simulado. El estado de disponibilidad de la tarjeta es cercanas-E13,
// que espera a DD-083 y DD-078 (tarea 3.2).
import path from 'node:path';

import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import * as SecureStore from 'expo-secure-store';
import { Platform, StyleSheet } from 'react-native';
import * as Mapas from 'react-native-maps';

import { marcarBienvenidaVista } from '../../src/bienvenida/vista';
import { comprobarInstalacion } from '../../src/instalacion/marca';
import { guardarToken } from '../../src/sesion/almacen';
import { fraseDelEstado } from '../../src/estados/textos';
import { color, tipografia } from '../../src/tema/theme';
import { DialogoDeLaApp, type BotonDelDialogo } from '../../src/piezas/dialogoDeLaApp';
import { botonDeCerrarSesion } from '../apoyo/perfil';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const APP = path.resolve(__dirname, '..', '..', 'app');
const BASE = 'http://api.prueba.invalid/cercanas-pantalla';
const TOKEN = 'token-cercanas-pantalla';
const USUARIO = { id_publico: '01JD0000000000000000000000', correo: 'persona@ejemplo.com', rol: 'usuario' };
const UBICACION = { latitude: 24.0277, longitude: -104.6532 };
const CONSULTA = `${BASE}/lavanderias/cercanas?latitud=24.0277&longitud=-104.6532`;

// Tres lavanderías de prueba, como las que devuelve la consulta.
const UNO = {
  id_publico: '01JD00000000000000000000C1',
  nombre: 'Lavandería de prueba uno',
  latitud: 24.031,
  longitud: -104.661,
  distancia_metros: 800,
  calificacion_promedio: 4.5,
  numero_de_calificaciones: 3,
};
const DOS = {
  id_publico: '01JD00000000000000000000C2',
  nombre: 'Lavandería de prueba dos',
  latitud: 24.021,
  longitud: -104.641,
  distancia_metros: 1200,
  calificacion_promedio: 4.8,
  numero_de_calificaciones: 12,
};
const TRES = {
  id_publico: '01JD00000000000000000000C3',
  nombre: 'Lavandería de prueba tres',
  latitud: 24.041,
  longitud: -104.671,
  distancia_metros: 2700,
  calificacion_promedio: null,
  numero_de_calificaciones: 0,
};
const TRES_LAVANDERIAS = [UNO, DOS, TRES];
const PLATAFORMAS = ['ios', 'android'] as const;
type Plataforma = (typeof PLATAFORMAS)[number];

// Las simulaciones de __mocks__/, la misma instancia que importa la app.
const { fitToCoordinates } = (Mapas as unknown as typeof import('../../__mocks__/react-native-maps')).__referenciaDelMapa;
const almacen = SecureStore as unknown as { __vaciar(): void };
const gps = Location as unknown as typeof import('../../__mocks__/expo-location');
const configuracionDeLaApp = Constants.expoConfig as { extra?: Record<string, unknown> };

const direccionOriginal = process.env.EXPO_PUBLIC_API_URL;
const nombreOriginal = process.env.EXPO_PUBLIC_NOMBRE_APP;
const fetchOriginal = global.fetch;
let fetchFalso: jest.Mock;

function respuesta(status: number, cuerpo: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => cuerpo };
}

// El servidor falso: reconoce el token, revoca la sesión al cerrarla y contesta la consulta con la lista que se le dé
// y, si se le da, con si el punto está en la zona de servicio (C-293).
function servidor(lavanderias: unknown[], enZonaDeServicio?: boolean) {
  fetchFalso.mockImplementation(async (url: string, opciones: RequestInit = {}) => {
    const ruta = url.slice(BASE.length);
    if (ruta === '/cuenta') {
      return respuesta(200, { usuario: USUARIO });
    }
    if (ruta === '/sesion' && opciones.method === 'DELETE') {
      return respuesta(204, undefined);
    }
    if (ruta.startsWith('/lavanderias/cercanas')) {
      return respuesta(
        200,
        enZonaDeServicio === undefined ? { lavanderias } : { lavanderias, en_zona_de_servicio: enZonaDeServicio },
      );
    }
    if (ruta === '/pedidos') {
      return respuesta(200, { pedidos: pedidosDeLaPersona, seguimiento: LOS_CINCO });
    }
    throw new Error(`El servidor falso no esperaba ${ruta}`);
  });
}

// Los pedidos de la persona, como los da GET /api/pedidos (cercanas-E28).
let pedidosDeLaPersona: unknown[] = [];
const LOS_CINCO = [
  { codigo: 'confirmado', nombre: 'Confirmado' },
  { codigo: 'recolectado', nombre: 'Recolectado' },
  { codigo: 'en_proceso', nombre: 'En proceso' },
  { codigo: 'listo', nombre: 'Listo' },
  { codigo: 'entregado', nombre: 'Entregado' },
];

function pedidoDeLaPersona(numero: number, codigo: string, nombre: string) {
  return {
    id_publico: `01jd8x6m3v2c9q4w5e7r8t0h0${numero}`,
    folio: `FOLIO00${numero}`,
    fecha: '2026-12-03',
    lavanderia: { id_publico: UNO.id_publico, nombre: UNO.nombre },
    estado: { codigo, nombre, visible_usuario: true },
  };
}

function consultasDeCercanas(): string[] {
  return fetchFalso.mock.calls.map(([url]: [string]) => url).filter((url: string) => url.includes('/lavanderias/'));
}

// La persona que ya inició sesión y dio el permiso de ubicación abre la app en la pantalla principal, en un iPhone o en
// un Android. Por omisión, el Android es una compilación con la llave de Google Maps (cercanas-E02).
async function abrirLaPantallaPrincipal(
  plataforma: Plataforma,
  lavanderias: unknown[] = TRES_LAVANDERIAS,
  { conLlaveDeMapas = true, enZonaDeServicio }: { conLlaveDeMapas?: boolean; enZonaDeServicio?: boolean } = {},
) {
  jest.replaceProperty(Platform, 'OS', plataforma);
  configuracionDeLaApp.extra = { mapaDeGoogleEnAndroid: conLlaveDeMapas };
  gps.__permiso(gps.PermissionStatus.GRANTED);
  gps.__ubicacion(UBICACION);
  servidor(lavanderias, enZonaDeServicio);
  await comprobarInstalacion();
  await marcarBienvenidaVista();
  await guardarToken(TOKEN);
  await renderRouter(APP, { initialUrl: '/inicio' });
  await waitFor(() => expect(consultasDeCercanas()).toHaveLength(1));
}

beforeEach(() => {
  pedidosDeLaPersona = [];
  almacen.__vaciar();
  gps.__reiniciar();
  process.env.EXPO_PUBLIC_API_URL = BASE;
  process.env.EXPO_PUBLIC_NOMBRE_APP = 'Nombre de prueba cercanas';
  fetchFalso = jest.fn();
  global.fetch = fetchFalso as unknown as typeof fetch;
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
  delete configuracionDeLaApp.extra;
  jest.restoreAllMocks();
});

// UX-02 de la reauditoría del 2026-12-08: la falla de la búsqueda tiene salida.
describe('base-E13: "Intentar de nuevo" en la pantalla principal', () => {
  test('base-E13 — si la consulta no llega, "Intentar de nuevo" la vuelve a pedir y pinta las lavanderías', async () => {
    let falla = true;
    jest.replaceProperty(Platform, 'OS', 'ios');
    gps.__permiso(gps.PermissionStatus.GRANTED);
    gps.__ubicacion(UBICACION);
    servidor(TRES_LAVANDERIAS);
    const normal = fetchFalso.getMockImplementation()!;
    fetchFalso.mockImplementation(async (url: string, opciones?: RequestInit) => {
      if (falla && url.includes('/lavanderias/cercanas')) {
        throw new TypeError('Network request failed');
      }
      return normal(url, opciones);
    });
    await comprobarInstalacion();
    await marcarBienvenidaVista();
    await guardarToken(TOKEN);
    await renderRouter(APP, { initialUrl: '/inicio' });
    await screen.findByText('No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.');

    falla = false;
    await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

    expect(await screen.findByTestId(`pin-${UNO.id_publico}`)).toBeOnTheScreen();
    expect(consultasDeCercanas()).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Intentar de nuevo' })).not.toBeOnTheScreen();
  });

  test('base-E13 — si el teléfono no da su ubicación, "Intentar de nuevo" la vuelve a pedir y busca con ella', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    configuracionDeLaApp.extra = { mapaDeGoogleEnAndroid: true };
    gps.__permiso(gps.PermissionStatus.GRANTED);
    gps.__ubicacion(new Error('Location services are disabled.'));
    servidor(TRES_LAVANDERIAS);
    await comprobarInstalacion();
    await marcarBienvenidaVista();
    await guardarToken(TOKEN);
    await renderRouter(APP, { initialUrl: '/inicio' });
    const aviso = await screen.findByTestId('aviso-de-la-busqueda');
    expect(within(aviso).getByText('No pudimos obtener tu ubicación. Revisa que esté activada.')).toBeOnTheScreen();
    expect(consultasDeCercanas()).toHaveLength(0);
    // base-E16: sin mapa que tapar, la hoja no pone otra luz encima de la de la pantalla (se veía un corte).
    expect(screen.getAllByTestId('luz', { includeHiddenElements: true })).toHaveLength(1);

    gps.__ubicacion(UBICACION);
    await fireEvent.press(within(aviso).getByRole('button', { name: 'Intentar de nuevo' }));

    expect(await screen.findByTestId(`pin-${UNO.id_publico}`)).toBeOnTheScreen();
    expect(consultasDeCercanas()).toEqual([CONSULTA]);
  });
});

describe('cercanas-E12: del pin al perfil', () => {
  test.each(PLATAFORMAS)('cercanas-E12 — (%s) hay un pin por lavandería, cada uno en su ubicación', async (plataforma) => {
    await abrirLaPantallaPrincipal(plataforma);

    const mapa = await screen.findByTestId('mapa');
    for (const lavanderia of TRES_LAVANDERIAS) {
      const pin = within(mapa).getByTestId(`pin-${lavanderia.id_publico}`);
      expect(pin.props.coordinate).toEqual({ latitude: lavanderia.latitud, longitude: lavanderia.longitud });
    }
    expect(within(mapa).getAllByTestId(/^pin-/)).toHaveLength(3);
    // Debajo, la tarjeta de cada una; ninguna elegida hasta tocar su pin.
    expect(screen.getAllByTestId(/^tarjeta-/)).toHaveLength(3);
    expect(screen.queryByRole('button', { selected: true })).toBeNull();
    expect(screen.getByText('3 lavanderías cerca de ti. Toca un pin.')).toBeOnTheScreen();
  });

  test.each(PLATAFORMAS)(
    'cercanas-E12 — (%s) al tocar un pin se elige la tarjeta de esa lavandería, con su nombre, distancia y calificación',
    async (plataforma) => {
      await abrirLaPantallaPrincipal(plataforma);

      await fireEvent.press(await screen.findByTestId(`pin-${DOS.id_publico}`));

      const tarjeta = await screen.findByTestId(`tarjeta-${DOS.id_publico}`);
      expect(tarjeta).toBeSelected();
      expect(within(tarjeta).getByText(DOS.nombre)).toBeOnTheScreen();
      expect(within(tarjeta).getByText('A 1.2 km')).toBeOnTheScreen();
      expect(within(tarjeta).getByText('4.8', { includeHiddenElements: true })).toBeOnTheScreen();
      expect(tarjeta).toHaveProp('accessibilityLabel', `${DOS.nombre}. A 1.2 km · Calificación 4.8`);
    },
  );

  test('cercanas-E12 — al tocar otro pin, la elegida pasa a esa lavandería', async () => {
    await abrirLaPantallaPrincipal('ios');

    await fireEvent.press(await screen.findByTestId(`pin-${DOS.id_publico}`));
    await fireEvent.press(screen.getByTestId(`pin-${UNO.id_publico}`));

    const tarjeta = await screen.findByTestId(`tarjeta-${UNO.id_publico}`);
    expect(tarjeta).toBeSelected();
    expect(screen.getByTestId(`tarjeta-${DOS.id_publico}`)).not.toBeSelected();
  });

  test('cercanas-E12 — la distancia de menos de un kilómetro va en metros', async () => {
    await abrirLaPantallaPrincipal('ios');

    await fireEvent.press(await screen.findByTestId(`pin-${UNO.id_publico}`));

    expect(await screen.findByText('A 800 m')).toBeOnTheScreen();
  });

  test('cercanas-E12 — una lavandería sin calificaciones lo dice, sin promedio', async () => {
    await abrirLaPantallaPrincipal('ios');

    await fireEvent.press(await screen.findByTestId(`pin-${TRES.id_publico}`));

    const tarjeta = await screen.findByTestId(`tarjeta-${TRES.id_publico}`);
    expect(within(tarjeta).getByText('A 2.7 km · Aún sin calificaciones')).toBeOnTheScreen();
  });

  test.each(PLATAFORMAS)('cercanas-E12 — (%s) al tocar la tarjeta se abre el perfil de esa lavandería', async (plataforma) => {
    await abrirLaPantallaPrincipal(plataforma);
    await fireEvent.press(await screen.findByTestId(`pin-${DOS.id_publico}`));

    await fireEvent.press(await screen.findByRole('button', { name: new RegExp(DOS.nombre) }));

    await waitFor(() => expect(screen).toHavePathname(`/lavanderias/${DOS.id_publico}`));
  });

  test('cercanas-E12 — con una sola lavandería, la pantalla lo dice en singular', async () => {
    await abrirLaPantallaPrincipal('ios', [UNO]);

    expect(await screen.findByText('1 lavandería cerca de ti. Toca el pin.')).toBeOnTheScreen();
  });
});

// C-293: en Torreón, sin lavanderías de su zona, la app decía "7 lavanderías cerca de ti" con una de Durango a 212.9
// km. Ahora el servidor solo da las de la plaza cuya zona contiene el punto, y dice si el punto está en zona.
describe('cercanas-E14, cercanas-E23 y cercanas-E26: no hay lavanderías cercanas', () => {
  test.each(PLATAFORMAS)(
    'cercanas-E14 y cercanas-E23 — (%s) fuera de la zona de servicio, la app dice que no hay servicio cerca, con el mapa a la vista',
    async (plataforma) => {
      await abrirLaPantallaPrincipal(plataforma, [], { enZonaDeServicio: false });

      expect(await screen.findByText('No hay servicio cerca de ti todavía.')).toBeOnTheScreen();
      expect(screen.queryByText(/lavanderías cerca de ti/)).not.toBeOnTheScreen();
      const mapa = screen.getByTestId('mapa');
      expect(within(mapa).queryAllByTestId(/^pin-/)).toHaveLength(0);
    },
  );

  test.each(PLATAFORMAS)(
    'cercanas-E26 — (%s) en la zona de servicio, sin lavanderías todavía, la app lo dice con otro texto',
    async (plataforma) => {
      await abrirLaPantallaPrincipal(plataforma, [], { enZonaDeServicio: true });

      expect(await screen.findByText('Aún no hay lavanderías en tu zona.')).toBeOnTheScreen();
      expect(screen.queryByText('No hay servicio cerca de ti todavía.')).not.toBeOnTheScreen();
    },
  );

  test('cercanas-E14 — si el servidor no dice si el punto está en zona, la lista vacía dice que no hay servicio cerca', async () => {
    await abrirLaPantallaPrincipal('ios', []);

    expect(await screen.findByText('No hay servicio cerca de ti todavía.')).toBeOnTheScreen();
  });

  test('cercanas-E08 — en la zona, con lavanderías, la pantalla dice cuántas hay, igual que antes', async () => {
    await abrirLaPantallaPrincipal('ios', TRES_LAVANDERIAS, { enZonaDeServicio: true });

    expect(await screen.findByText('3 lavanderías cerca de ti. Toca un pin.')).toBeOnTheScreen();
  });

  test('cercanas-E14 y cercanas-E23 — la lista de "Pedido nuevo" fuera de zona dice lo mismo, sin filtros', async () => {
    await abrirLaPantallaPrincipal('ios', [], { enZonaDeServicio: false });

    await fireEvent.press(await screen.findByRole('button', { name: 'Pedido nuevo' }));

    await waitFor(() => expect(screen).toHavePathname('/lavanderias'));
    expect(await screen.findByText('No hay servicio cerca de ti todavía.')).toBeOnTheScreen();
    expect(screen.queryByTestId('filtros')).not.toBeOnTheScreen();
    // Con el mismo punto: el servidor la limita igual.
    expect(consultasDeCercanas()).toEqual([CONSULTA, CONSULTA]);
  });

  test('cercanas-E26 — la lista de "Pedido nuevo" en la zona sin lavanderías dice lo mismo que la pantalla principal', async () => {
    await abrirLaPantallaPrincipal('ios', [], { enZonaDeServicio: true });

    await fireEvent.press(await screen.findByRole('button', { name: 'Pedido nuevo' }));

    await waitFor(() => expect(screen).toHavePathname('/lavanderias'));
    expect(await screen.findByText('Aún no hay lavanderías en tu zona.')).toBeOnTheScreen();
  });
});

describe('cercanas-E15: "Pedido nuevo" lleva a elegir lavandería', () => {
  test.each(PLATAFORMAS)(
    'cercanas-E15 — (%s) "Pedido nuevo" abre la lista de lavanderías cercanas para elegir una',
    async (plataforma) => {
      await abrirLaPantallaPrincipal(plataforma);

      await fireEvent.press(await screen.findByRole('button', { name: 'Pedido nuevo' }));

      await waitFor(() => expect(screen).toHavePathname('/lavanderias'));
      expect(await screen.findByRole('header', { name: 'Elige tu lavandería' })).toBeOnTheScreen();
      for (const lavanderia of TRES_LAVANDERIAS) {
        expect(await screen.findByTestId(`tarjeta-${lavanderia.id_publico}`)).toBeOnTheScreen();
      }
      // La lista consulta con el mismo punto de la pantalla principal, sin volver a leer la ubicación.
      expect(consultasDeCercanas()).toEqual([CONSULTA, CONSULTA]);
      expect(gps.getCurrentPositionAsync).toHaveBeenCalledTimes(1);
    },
  );

  test.each(PLATAFORMAS)('cercanas-E15 — (%s) en la lista, tocar una lavandería abre su perfil', async (plataforma) => {
    await abrirLaPantallaPrincipal(plataforma);
    await fireEvent.press(await screen.findByRole('button', { name: 'Pedido nuevo' }));

    await fireEvent.press(await screen.findByTestId(`tarjeta-${TRES.id_publico}`));

    await waitFor(() => expect(screen).toHavePathname(`/lavanderias/${TRES.id_publico}`));
  });

  test('cercanas-E15 — "Regresar" en la lista vuelve a la pantalla principal', async () => {
    await abrirLaPantallaPrincipal('ios');
    await fireEvent.press(await screen.findByRole('button', { name: 'Pedido nuevo' }));
    await waitFor(() => expect(screen).toHavePathname('/lavanderias'));

    await fireEvent.press(await screen.findByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(screen).toHavePathname('/inicio'));
  });
});

// Mientras la llave no exista (C-290), el mapa es el alterno (ADR-0009, adenda del 2026-12-14). La compilación para la
// aceptación lleva la llave (RN-29).
describe('cercanas-E02: en Android sin la llave de Google Maps, el mapa alterno', () => {
  test('cercanas-E02 — con el alterno, la pantalla dice cuántas hay, tocar un marcador elige su tarjeta y "Pedido nuevo" abre la lista', async () => {
    await abrirLaPantallaPrincipal('android', TRES_LAVANDERIAS, { conLlaveDeMapas: false });

    const mapa = await screen.findByTestId('mapa');
    expect(mapa.props.source.html).toContain('leaflet');
    expect(screen.queryByTestId('mapa-no-disponible')).not.toBeOnTheScreen();
    expect(await screen.findByText('3 lavanderías cerca de ti. Toca un pin.')).toBeOnTheScreen();

    await act(async () => {
      fireEvent(mapa, 'message', { nativeEvent: { data: JSON.stringify({ tipo: 'tocado', id: DOS.id_publico }) } });
    });
    expect(await screen.findByTestId(`tarjeta-${DOS.id_publico}`)).toBeSelected();

    await fireEvent.press(screen.getByRole('button', { name: 'Pedido nuevo' }));

    expect(await screen.findByTestId(`tarjeta-${UNO.id_publico}`)).toBeOnTheScreen();
  });
});

describe('cercanas-E28: el pedido en curso, la barra inferior y el botón que centra el mapa', () => {
  test.each(PLATAFORMAS)(
    'cercanas-E28 — (%s) el pedido en curso más reciente va arriba con su barra de avance y abre su seguimiento; los terminados no salen',
    async (plataforma) => {
      pedidosDeLaPersona = [
        pedidoDeLaPersona(1, 'entregado', 'Entregado'),
        pedidoDeLaPersona(2, 'recolectado', 'Recolectado'),
        pedidoDeLaPersona(3, 'confirmado', 'Confirmado'),
      ];
      await abrirLaPantallaPrincipal(plataforma);

      const enCurso = await screen.findByTestId(/^en-curso-/);
      expect(within(enCurso).getByText('Pedido FOLIO002')).toBeOnTheScreen();
      const oculta = { includeHiddenElements: true };
      expect(within(enCurso).getAllByTestId(/^tramo-/, oculta)).toHaveLength(5);
      expect(within(enCurso).getByTestId('tramo-confirmado', oculta)).toHaveStyle({ backgroundColor: color.semantico.accion });
      expect(within(enCurso).getByTestId('tramo-listo', oculta)).toHaveStyle({ backgroundColor: color.semantico.borde });
      expect(screen.getByRole('link', { name: 'Ver tus 2 pedidos en curso' })).toBeOnTheScreen();

      await fireEvent.press(enCurso);
      await waitFor(() => expect(screen).toHavePathname('/pedido/seguimiento/01jd8x6m3v2c9q4w5e7r8t0h02'));
    },
  );

  test('cercanas-E28 — sin pedidos en curso, la pantalla empieza en "Pedido nuevo"', async () => {
    pedidosDeLaPersona = [pedidoDeLaPersona(1, 'entregado', 'Entregado')];
    await abrirLaPantallaPrincipal('android');
    await waitFor(() => expect(fetchFalso.mock.calls.map(([url]) => url)).toContain(`${BASE}/pedidos`));

    expect(await screen.findByRole('button', { name: 'Pedido nuevo' })).toBeOnTheScreen();
    expect(screen.queryByTestId(/^en-curso-/)).toBeNull();
  });

  test('cercanas-E28 — la barra inferior abre cada pantalla, dice en cuál está y regresa a Inicio', async () => {
    await abrirLaPantallaPrincipal('android');
    const entrada = (nombre: string) => screen.findByRole('link', { name: nombre });
    expect(await entrada('Inicio')).toBeSelected();

    await fireEvent.press(await entrada('Mis pedidos'));
    await waitFor(() => expect(screen).toHavePathname('/pedidos'));
    expect(await entrada('Mis pedidos')).toBeSelected();
    await fireEvent.press(await entrada('Mi perfil'));
    await waitFor(() => expect(screen).toHavePathname('/perfil'));
    await fireEvent.press(await entrada('Ayuda'));
    await waitFor(() => expect(screen).toHavePathname('/ayuda'));
    await fireEvent.press(await entrada('Inicio'));
    await waitFor(() => expect(screen).toHavePathname('/inicio'));
  });

  test('cercanas-E28 — "Centrar el mapa" y regresar a la pantalla vuelven a encuadrar a la persona y sus lavanderías', async () => {
    await abrirLaPantallaPrincipal('ios');
    await screen.findByTestId(`pin-${UNO.id_publico}`);
    await act(async () => {
      fireEvent(screen.getByTestId('mapa'), 'mapReady');
    });
    const encuadres = () => fitToCoordinates.mock.calls.length;
    const alAbrir = encuadres();
    expect(alAbrir).toBeGreaterThan(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Centrar el mapa' }));
    expect(encuadres()).toBe(alAbrir + 1);

    await fireEvent.press(screen.getByRole('link', { name: 'Mis pedidos' }));
    await waitFor(() => expect(screen).toHavePathname('/pedidos'));
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await waitFor(() => expect(encuadres()).toBe(alAbrir + 2));
  });
});

// La foto principal de cada lavandería (C-362): la da el servidor en la misma consulta, firmada y con vencimiento.
describe('cercanas-E29: la foto de la lavandería en su tarjeta', () => {
  const CON_FOTO = { ...UNO, foto: { url: 'https://fotos.prueba.invalid/uno.jpg?firma=x', vence_en: '2026-12-29T18:00:00Z' } };
  const OCULTA = { includeHiddenElements: true };

  test.each(PLATAFORMAS)('cercanas-E29 — (%s) la tarjeta lleva la foto que da el servidor; sin foto, el dibujo', async (plataforma) => {
    await abrirLaPantallaPrincipal(plataforma, [CON_FOTO, { ...DOS, foto: null }]);

    const conFoto = within(await screen.findByTestId(`tarjeta-${UNO.id_publico}`));
    expect(conFoto.getByTestId('foto-de-la-tarjeta', OCULTA).props.source).toEqual({ uri: CON_FOTO.foto.url });
    const sinFoto = within(screen.getByTestId(`tarjeta-${DOS.id_publico}`));
    expect(sinFoto.queryByTestId('foto-de-la-tarjeta', OCULTA)).toBeNull();
    expect(sinFoto.getByTestId('sin-foto', OCULTA)).toBeTruthy();
  });

  test('cercanas-E29 — si la foto no carga, por ejemplo porque venció, queda el dibujo y no un hueco', async () => {
    await abrirLaPantallaPrincipal('android', [CON_FOTO]);
    const tarjeta = within(await screen.findByTestId(`tarjeta-${UNO.id_publico}`));

    await act(async () => {
      fireEvent(tarjeta.getByTestId('foto-de-la-tarjeta', OCULTA), 'error');
    });

    expect(tarjeta.queryByTestId('foto-de-la-tarjeta', OCULTA)).toBeNull();
    expect(tarjeta.getByTestId('sin-foto', OCULTA)).toBeTruthy();
  });

  test('cercanas-E29 — un servidor que todavía no manda la foto se lee igual que uno sin fotos', async () => {
    await abrirLaPantallaPrincipal('android', [UNO]);

    const tarjeta = within(await screen.findByTestId(`tarjeta-${UNO.id_publico}`));
    expect(tarjeta.getByTestId('sin-foto', OCULTA)).toBeTruthy();
  });
});

// La muestra que aprobó Arthur el 2026-12-29 (C-362).
describe('cercanas-E30: el pedido en curso manda y el mapa llega hasta arriba', () => {
  test('cercanas-E30 — el estado del pedido es lo más grande de su tarjeta, con su color y su frase, y la barra no repite los nombres', async () => {
    pedidosDeLaPersona = [pedidoDeLaPersona(2, 'recolectado', 'Recolectado')];
    await abrirLaPantallaPrincipal('android');

    const enCurso = within(await screen.findByTestId(/^en-curso-/));
    expect(enCurso.getByText('Recolectado')).toHaveStyle({
      color: color.pedido.recolectado,
      fontSize: tipografia.escala.titulo_mayor,
    });
    expect(enCurso.getByText(fraseDelEstado('recolectado') as string)).toBeOnTheScreen();
    // El lector de pantalla también la dice.
    expect(screen.getByRole('button', { name: new RegExp(`Recolectado. ${fraseDelEstado('recolectado')}$`) })).toBeOnTheScreen();
    expect(enCurso.queryByText('En proceso', { includeHiddenElements: true })).toBeNull();
  });

  test('cercanas-E30 — el mapa empieza en la orilla de arriba y la hoja se encima sin tapar su crédito', async () => {
    await abrirLaPantallaPrincipal('android');

    const mapa = await screen.findByTestId('mapa');
    const encimada = -(StyleSheet.flatten(screen.getByTestId('hoja-de-inicio').props.style).marginTop as number);
    expect(encimada).toBeGreaterThan(0);
    expect(mapa.props.mapPadding.bottom).toBeGreaterThanOrEqual(encimada);
    expect(screen.getByTestId('velo', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('registro-E13 y registro-E11 con la pantalla principal', () => {
  // "Cerrar sesión" pide confirmarlo, como en los demás módulos (M1 de la auditoría del 2026-12-07; C-263).
  test('registro-E13 y M1 — "Cerrar sesión" está en el perfil, pide confirmarlo y lleva al inicio de sesión', async () => {
    const dialogo = jest.spyOn(DialogoDeLaApp, 'alert').mockImplementation(() => {});
    await abrirLaPantallaPrincipal('ios');

    await fireEvent.press(await botonDeCerrarSesion());

    const [titulo, , botones] = dialogo.mock.calls[dialogo.mock.calls.length - 1] as [string, unknown, BotonDelDialogo[]];
    expect(titulo).toBe('¿Cerrar sesión?');
    expect(botones.map(({ text, style }) => [text, style])).toEqual([
      ['Cancelar', 'cancel'],
      ['Cerrar sesión', 'destructive'],
    ]);
    botones.find(({ text }) => text === 'Cerrar sesión')?.onPress?.();

    await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
  });

  test('M1 — si no lo confirma, sigue en el perfil con su sesión', async () => {
    const dialogo = jest.spyOn(DialogoDeLaApp, 'alert').mockImplementation(() => {});
    await abrirLaPantallaPrincipal('android');

    await fireEvent.press(await botonDeCerrarSesion());
    const [, , botones] = dialogo.mock.calls[dialogo.mock.calls.length - 1] as [string, unknown, BotonDelDialogo[]];
    botones.find(({ text }) => text === 'Cancelar')?.onPress?.();

    expect(screen).toHavePathname('/perfil');
  });

  test.each(['/lavanderias', `/lavanderias/${UNO.id_publico}`])(
    'registro-E11 — sin sesión, abrir %s lleva al inicio de sesión sin consultar lavanderías',
    async (ruta) => {
      servidor(TRES_LAVANDERIAS);
      await comprobarInstalacion();
      await marcarBienvenidaVista();

      await renderRouter(APP, { initialUrl: ruta });

      await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
      expect(consultasDeCercanas()).toEqual([]);
    },
  );
});
