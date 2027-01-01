// Spec: openspec/changes/lavanderias-cercanas/specs/cercanas/spec.md, cercanas-E27 (P11 de la auditoría del
// 2026-12-15; E12 de la prueba como cliente nuevo): el mapa de inicio encuadra a la persona y sus lavanderías más
// cercanas, las primeras N de la configuración, y cada pin dice el nombre de su lavandería. En los dos mapas: el nativo
// (la simulación de __mocks__/react-native-maps.tsx, con su ref) y el alterno (la de __mocks__/react-native-webview.tsx).
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as Mapas from 'react-native-maps';
import * as WebView from 'react-native-webview';

import type { LavanderiaCercana } from '../../src/cercanas/api';
import { encuadreDeLasCercanas, lavanderiasAEncuadrar } from '../../src/cercanas/encuadre';
import { MapaDeLavanderias } from '../../src/cercanas/MapaDeLavanderias';
import { paginaDelMapaAlterno, type FiguraDelMapa } from '../../src/mapa-alterno/pagina';

const mapas = Mapas as unknown as typeof import('../../__mocks__/react-native-maps');
const webView = WebView as unknown as typeof import('../../__mocks__/react-native-webview');
const { fitToCoordinates } = mapas.__referenciaDelMapa;
const { injectJavaScript } = webView.__referenciaDelWebView;
const configuracionDeLaApp = Constants.expoConfig as { extra?: Record<string, unknown> };

const CENTRO = { latitud: 25.5428, longitud: -103.4068 };

function lavanderia(numero: number, distancia: number, latitud: number, longitud: number): LavanderiaCercana {
  return {
    id_publico: `01JD00000000000000000000E${numero}`,
    nombre: `Lavandería de prueba ${numero}`,
    latitud,
    longitud,
    distancia_metros: distancia,
    calificacion_promedio: null,
    numero_de_calificaciones: 0,
    foto: null,
  };
}

// En desorden a propósito: el encuadre las toma por su distancia.
const LEJANA = lavanderia(3, 9_000, 25.56, -103.5);
const CERCANA = lavanderia(1, 1_200, 25.53, -103.42);
const MEDIA = lavanderia(2, 4_500, 25.57, -103.38);
const LAVANDERIAS = [LEJANA, CERCANA, MEDIA];

const variableOriginal = process.env.EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR;

function enAndroid({ conLlave }: { conLlave: boolean }) {
  jest.replaceProperty(Platform, 'OS', 'android');
  configuracionDeLaApp.extra = { mapaDeGoogleEnAndroid: conLlave };
}

function encuadrados(): string[] {
  return injectJavaScript.mock.calls
    .map(([codigo]: [string]) => codigo)
    .filter((codigo) => codigo.includes('__mapa.encuadrar('));
}

function puntosDelEncuadre(codigo: string): [number, number][] {
  return JSON.parse(codigo.slice(codigo.indexOf('encuadrar(') + 'encuadrar('.length, codigo.lastIndexOf('); true;')))
    .puntos;
}

function ultimasFiguras(): FiguraDelMapa[] {
  const poner = injectJavaScript.mock.calls.map(([codigo]: [string]) => codigo).filter((c) => c.includes('poner('));
  const codigo = poner.at(-1) ?? '';
  return JSON.parse(codigo.slice(codigo.indexOf('poner(') + 'poner('.length, codigo.lastIndexOf('); true;')));
}

async function laPaginaEstaLista() {
  await act(async () => {
    fireEvent(screen.getByTestId('mapa'), 'message', { nativeEvent: { data: JSON.stringify({ tipo: 'listo' }) } });
  });
}

beforeEach(() => {
  mapas.__reiniciar();
  webView.__reiniciar();
  delete process.env.EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR;
});

afterEach(() => {
  delete configuracionDeLaApp.extra;
  if (variableOriginal === undefined) {
    delete process.env.EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR;
  } else {
    process.env.EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR = variableOriginal;
  }
  jest.restoreAllMocks();
});

describe('cercanas-E27: cuántas lavanderías encuadra el mapa', () => {
  test('cercanas-E27 — sin la variable, las cinco más cercanas', () => {
    expect(lavanderiasAEncuadrar()).toBe(5);
  });

  test('cercanas-E27 — con la variable, las que diga', () => {
    process.env.EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR = '2';

    expect(lavanderiasAEncuadrar()).toBe(2);
  });

  test.each(['0', '-1', 'dos', '1.5'])('cercanas-E27 — con "%s", falla en vez de inventar otro valor', (valor) => {
    process.env.EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR = valor;

    expect(() => lavanderiasAEncuadrar()).toThrow('EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR');
  });

  test('cercanas-E27 — encuadra a la persona y a las N más cercanas por su distancia, no por el orden de la lista', () => {
    const { puntos } = encuadreDeLasCercanas(CENTRO, LAVANDERIAS, 2);

    expect(puntos).toEqual([
      CENTRO,
      { latitud: CERCANA.latitud, longitud: CERCANA.longitud },
      { latitud: MEDIA.latitud, longitud: MEDIA.longitud },
    ]);
  });
});

describe('cercanas-E27: el mapa nativo', () => {
  test('cercanas-E27 — cuando el mapa está listo, encuadra a la persona y a sus lavanderías más cercanas', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    process.env.EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR = '2';
    await render(<MapaDeLavanderias centro={CENTRO} lavanderias={LAVANDERIAS} alElegir={jest.fn()} />);
    expect(fitToCoordinates).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent(screen.getByTestId('mapa'), 'mapReady');
    });

    expect(fitToCoordinates).toHaveBeenCalledTimes(1);
    expect(fitToCoordinates.mock.calls[0][0]).toEqual([
      { latitude: CENTRO.latitud, longitude: CENTRO.longitud },
      { latitude: CERCANA.latitud, longitude: CERCANA.longitud },
      { latitude: MEDIA.latitud, longitude: MEDIA.longitud },
    ]);
  });

  test('cercanas-E27 — vuelve a encuadrar solo si cambian las lavanderías que entran, y sin lavanderías no encuadra', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { rerender } = await render(<MapaDeLavanderias centro={CENTRO} lavanderias={[]} alElegir={jest.fn()} />);
    await act(async () => {
      fireEvent(screen.getByTestId('mapa'), 'mapReady');
    });
    expect(fitToCoordinates).not.toHaveBeenCalled();

    await rerender(<MapaDeLavanderias centro={CENTRO} lavanderias={LAVANDERIAS} alElegir={jest.fn()} />);
    await rerender(<MapaDeLavanderias centro={CENTRO} lavanderias={[...LAVANDERIAS]} alElegir={jest.fn()} />);

    expect(fitToCoordinates).toHaveBeenCalledTimes(1);
  });

  test('cercanas-E27 — cada pin lleva el nombre de su lavandería, que el mapa muestra al tocarlo', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');

    await render(<MapaDeLavanderias centro={CENTRO} lavanderias={LAVANDERIAS} alElegir={jest.fn()} />);

    for (const una of LAVANDERIAS) {
      expect(screen.getByTestId(`pin-${una.id_publico}`).props.title).toBe(una.nombre);
    }
  });
});

describe('cercanas-E27: el mapa alterno', () => {
  test('cercanas-E27 — cuando la página está lista, encuadra a la persona y a sus lavanderías más cercanas', async () => {
    enAndroid({ conLlave: false });
    process.env.EXPO_PUBLIC_MAPA_LAVANDERIAS_A_ENCUADRAR = '1';

    await render(<MapaDeLavanderias centro={CENTRO} lavanderias={LAVANDERIAS} alElegir={jest.fn()} />);
    await laPaginaEstaLista();

    expect(encuadrados()).toHaveLength(1);
    expect(puntosDelEncuadre(encuadrados()[0])).toEqual([
      [CENTRO.latitud, CENTRO.longitud],
      [CERCANA.latitud, CERCANA.longitud],
    ]);
  });

  // Visto en el teléfono el 2026-12-15: con un letrero en cada pin, los de las lavanderías cercanas se enciman y tapan el
  // mapa.
  test('cercanas-E27 — sin lavandería elegida, ningún marcador lleva letrero, y el lector de pantalla dice el nombre de cada uno', async () => {
    enAndroid({ conLlave: false });

    await render(<MapaDeLavanderias centro={CENTRO} lavanderias={LAVANDERIAS} alElegir={jest.fn()} />);
    await laPaginaEstaLista();

    const marcadores = ultimasFiguras().filter((figura) => figura.tipo === 'marcador');
    expect(marcadores.map((figura) => figura.titulo)).toEqual([undefined, undefined, undefined]);
    expect(marcadores.map((figura) => figura.etiqueta)).toEqual([LEJANA.nombre, CERCANA.nombre, MEDIA.nombre]);
  });

  test('cercanas-E27 — al tocar un marcador, solo el de esa lavandería lleva su nombre en un letrero y va hueco', async () => {
    enAndroid({ conLlave: false });
    const alElegir = jest.fn();
    const { rerender } = await render(
      <MapaDeLavanderias centro={CENTRO} lavanderias={LAVANDERIAS} alElegir={alElegir} />,
    );
    await laPaginaEstaLista();

    await act(async () => {
      fireEvent(screen.getByTestId('mapa'), 'message', {
        nativeEvent: { data: JSON.stringify({ tipo: 'tocado', id: MEDIA.id_publico }) },
      });
    });
    expect(alElegir).toHaveBeenCalledWith(MEDIA.id_publico);
    // La pantalla principal guarda la elegida y se la pasa al mapa.
    await rerender(
      <MapaDeLavanderias centro={CENTRO} lavanderias={LAVANDERIAS} alElegir={alElegir} elegida={MEDIA.id_publico} />,
    );

    const marcadores = ultimasFiguras().filter((figura) => figura.tipo === 'marcador');
    expect(marcadores.map((figura) => [figura.titulo, figura.relleno])).toEqual([
      [undefined, 'lleno'],
      [undefined, 'lleno'],
      [MEDIA.nombre, 'hueco'],
    ]);
    expect(marcadores.map((figura) => figura.etiqueta)).toEqual([LEJANA.nombre, CERCANA.nombre, MEDIA.nombre]);
  });

  test('cercanas-E27 — la página pone el letrero como texto, encima del marcador, y lo esconde del lector de pantalla', () => {
    const pagina = paginaDelMapaAlterno({ etiqueta: 'Mapa de prueba' });

    expect(pagina).toContain('titulo.textContent = figura.titulo');
    expect(pagina).toContain("permanent: true, direction: 'top'");
    expect(pagina).toContain("titulo.setAttribute('aria-hidden', 'true')");
  });
});

// La hoja de la pantalla principal se encima en el final del mapa (C-362): el crédito de OpenStreetMap, que su política
// pide a la vista, y los pines quedan arriba de lo que tapa.
describe('cercanas-E30: lo que la hoja tapa del mapa', () => {
  test('cercanas-E30 — la página sube la atribución lo que tapa la hoja, y sin nada encima no la mueve', () => {
    expect(paginaDelMapaAlterno({ etiqueta: 'Mapa de prueba', tapadoAbajo: 32 })).toContain('.leaflet-bottom { bottom: 32px; }');
    expect(paginaDelMapaAlterno({ etiqueta: 'Mapa de prueba' })).toContain('.leaflet-bottom { bottom: 0px; }');
  });

  test('cercanas-E30 — el encuadre deja arriba de la hoja los puntos de abajo', async () => {
    enAndroid({ conLlave: false });
    await render(<MapaDeLavanderias centro={CENTRO} lavanderias={[lavanderia(1, 800, 25.55, -103.41)]} alElegir={() => {}} tapadoAbajo={32} />);
    await laPaginaEstaLista();

    expect(encuadrados().at(-1)).toContain('"tapadoAbajo":32');
    expect(paginaDelMapaAlterno({ etiqueta: 'Mapa de prueba' })).toContain('encuadre.margen + (encuadre.tapadoAbajo || 0)');
  });
});
