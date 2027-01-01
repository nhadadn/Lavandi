// El mapa alterno de Android sin la llave de Google Maps (ADR-0009, adenda del 2026-12-14; C-290): qué mapa monta cada
// compilación, la página que carga el WebView y lo que la página y la app se dicen. Sin escenario propio en la spec: es
// provisional, y la compilación para la aceptación lleva la llave y usa el mapa de Google (cercanas-E02 y
// direcciones-E05; RN-29).
//
// En Jest no hay WebView, ni Leaflet, ni teselas: el WebView es la simulación de __mocks__/react-native-webview.tsx, y
// lo que la página le dice a la app se simula con su evento "message". Que el mapa se vea, que arrastrarlo avise su
// centro y que tocar un marcador avise su id se revisó con la misma página en un navegador; en el teléfono se prueba con
// el APK sin la llave.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as WebView from 'react-native-webview';

import type { LavanderiaCercana } from '../../src/cercanas/api';
import { mapaDeLaApp } from '../../src/cercanas/mapa';
import { MapaDeLavanderias } from '../../src/cercanas/MapaDeLavanderias';
import { MapaParaMarcar } from '../../src/direcciones/MapaParaMarcar';
import { MapaAlterno } from '../../src/mapa-alterno/MapaAlterno';
import {
  jsonSeguro,
  LEAFLET,
  leerMensaje,
  paginaDelMapaAlterno,
  TESELAS,
  vistaAlrededorDe,
  type FiguraDelMapa,
} from '../../src/mapa-alterno/pagina';

// La simulación, la misma instancia que importa la app.
const simulacion = WebView as unknown as typeof import('../../__mocks__/react-native-webview');
const { injectJavaScript } = simulacion.__referenciaDelWebView;

// Lo que app.config.ts le dice a la app sobre la compilación. En Jest, Constants.expoConfig es un objeto vacío que se
// puede completar.
const configuracionDeLaApp = Constants.expoConfig as { name?: string; version?: string; extra?: Record<string, unknown> };

// Los separadores de línea U+2028 y U+2029, por su código: no se ven en el archivo.
const SEPARADORES = String.fromCharCode(0x2028, 0x2029);

const CENTRO = { latitud: 24.0277, longitud: -104.6532 };
const UNO: LavanderiaCercana = {
  id_publico: '01JD00000000000000000000M1',
  nombre: 'Lavandería de prueba uno',
  latitud: 24.03,
  longitud: -104.66,
  distancia_metros: 800,
  calificacion_promedio: 4.5,
  numero_de_calificaciones: 3,
  foto: null,
};
const DOS: LavanderiaCercana = {
  id_publico: '01JD00000000000000000000M2',
  nombre: 'Lavandería de prueba dos </script><b>',
  latitud: 24.02,
  longitud: -104.64,
  distancia_metros: 1500,
  calificacion_promedio: null,
  numero_de_calificaciones: 0,
  foto: null,
};

function enPlataforma(plataforma: 'ios' | 'android', { conLlave }: { conLlave: boolean }) {
  jest.replaceProperty(Platform, 'OS', plataforma);
  configuracionDeLaApp.extra = { mapaDeGoogleEnAndroid: conLlave };
}

/** La página le dice algo a la app. */
async function laPaginaDice(testID: string, mensaje: unknown) {
  await act(async () => {
    fireEvent(screen.getByTestId(testID), 'message', {
      nativeEvent: { data: typeof mensaje === 'string' ? mensaje : JSON.stringify(mensaje) },
    });
  });
}

/** Lo que la app le inyectó a la página, en orden. */
function inyectado(): string[] {
  return injectJavaScript.mock.calls.map(([codigo]: [string]) => codigo);
}

/** Las figuras de la última vez que la app se las mandó a la página. */
function ultimasFiguras(): FiguraDelMapa[] {
  const poner = inyectado().filter((codigo) => codigo.includes('__mapa.poner('));
  const codigo = poner.at(-1) ?? '';
  return JSON.parse(codigo.slice(codigo.indexOf('poner(') + 'poner('.length, codigo.lastIndexOf('); true;')));
}

beforeEach(() => {
  simulacion.__reiniciar();
});

afterEach(() => {
  delete configuracionDeLaApp.extra;
  delete configuracionDeLaApp.name;
  delete configuracionDeLaApp.version;
  jest.restoreAllMocks();
});

describe('qué mapa monta cada compilación (src/cercanas/mapa.ts)', () => {
  test.each([
    ['ios', true, 'nativo'],
    ['ios', false, 'nativo'],
    ['android', true, 'nativo'],
    ['android', false, 'alterno'],
  ] as const)('en %s, con la llave de Google Maps en %s: el %s', (plataforma, conLlave, esperado) => {
    enPlataforma(plataforma, { conLlave });

    expect(mapaDeLaApp()).toBe(esperado);
  });

  test('en Android, sin nada en la configuración, el alterno: sin la llave, el de Google cerraría la app', () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    expect(mapaDeLaApp()).toBe('alterno');
  });

  test('en iPhone nunca se monta el alterno, aunque la compilación no traiga la llave', async () => {
    enPlataforma('ios', { conLlave: false });

    await render(<MapaDeLavanderias centro={CENTRO} lavanderias={[UNO]} alElegir={jest.fn()} />);

    const mapa = screen.getByTestId('mapa');
    expect(mapa.props.source).toBeUndefined();
    expect(mapa.props.initialRegion).toMatchObject({ latitude: CENTRO.latitud, longitude: CENTRO.longitud });
  });

  test('en Android con la llave, el de Google: la llave llega y Android vuelve a él sin tocar código', async () => {
    enPlataforma('android', { conLlave: true });

    await render(<MapaParaMarcar centro={CENTRO} alMover={jest.fn()} />);

    const mapa = screen.getByTestId('mapa-para-marcar');
    expect(mapa.props.source).toBeUndefined();
    expect(mapa.props.initialRegion).toMatchObject({ latitude: CENTRO.latitud, longitude: CENTRO.longitud });
  });
});

describe('la página del mapa alterno', () => {
  test('los datos van como JSON escapado: un texto con "</script>" no cierra la etiqueta ni se vuelve HTML', () => {
    const texto = `a </script><img src=x onerror=alert(1)> & <!-- b ${SEPARADORES} c`;

    const seguro = jsonSeguro({ texto });

    expect(seguro).not.toMatch(new RegExp(`[<>&${SEPARADORES}]`));
    expect(JSON.parse(seguro)).toEqual({ texto });
  });

  test('Leaflet llega con su versión fija y la huella de sus dos archivos, y las teselas son las de OpenStreetMap por https, con su atribución', () => {
    const pagina = paginaDelMapaAlterno({ etiqueta: 'Mapa de prueba' });

    expect(LEAFLET.version).toBe('1.9.4');
    for (const archivo of [LEAFLET.js, LEAFLET.css]) {
      expect(archivo.url).toContain(`leaflet@${LEAFLET.version}/`);
      expect(archivo.integridad).toMatch(/^sha256-[A-Za-z0-9+/]{43}=$/);
      expect(pagina).toContain(`"${archivo.url}" integrity="${archivo.integridad}" crossorigin="anonymous"`);
    }
    expect(TESELAS.url).toBe('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(TESELAS.atribucion).toContain('OpenStreetMap');
    expect(TESELAS.atribucion).toContain('https://www.openstreetmap.org/copyright');
    // Nada de http sin cifrar en la página.
    expect(pagina).not.toMatch(/http:\/\//);
  });

  test('lo que dice el lector de pantalla del mapa va escapado dentro de los datos: solo cierran sus propias tres etiquetas', () => {
    const pagina = paginaDelMapaAlterno({
      etiqueta: 'Mapa </script><script>alert(1)</script>',
      vista: vistaAlrededorDe([CENTRO.latitud, CENTRO.longitud], 0.005),
    });

    expect(pagina.match(/<script/g)).toHaveLength(3);
    expect(pagina.match(/<\/script>/g)).toHaveLength(3);
    const datos = pagina.slice(pagina.indexOf('id="datos">') + 'id="datos">'.length, pagina.indexOf('</script>'));
    const leidos = JSON.parse(datos);
    expect(leidos.etiqueta).toBe('Mapa </script><script>alert(1)</script>');
    expect(leidos.vista.sur).toBeCloseTo(24.0252, 10);
    expect(leidos.vista.oeste).toBeCloseTo(-104.6557, 10);
    expect(leidos.vista.norte).toBeCloseTo(24.0302, 10);
    expect(leidos.vista.este).toBeCloseTo(-104.6507, 10);
  });

  test('la app solo lee los mensajes que manda la página; los demás se descartan', () => {
    expect(leerMensaje('{"tipo":"listo"}')).toEqual({ tipo: 'listo' });
    expect(leerMensaje('{"tipo":"falla"}')).toEqual({ tipo: 'falla' });
    expect(leerMensaje('{"tipo":"fuera"}')).toEqual({ tipo: 'fuera' });
    expect(leerMensaje('{"tipo":"movido","latitud":24.03,"longitud":-104.65}')).toEqual({
      tipo: 'movido',
      latitud: 24.03,
      longitud: -104.65,
    });
    expect(leerMensaje('{"tipo":"tocado","id":"abc"}')).toEqual({ tipo: 'tocado', id: 'abc' });
    for (const otro of [
      'no es JSON',
      'null',
      '"listo"',
      '{"tipo":"otro"}',
      '{"tipo":"movido","latitud":"24","longitud":-104}',
      '{"tipo":"movido","latitud":null,"longitud":-104}',
      '{"tipo":"tocado","id":7}',
    ]) {
      expect(leerMensaje(otro)).toBeNull();
    }
  });
});

describe('el WebView del mapa alterno', () => {
  const FIGURAS: FiguraDelMapa[] = [
    { tipo: 'marcador', id: 'uno', punto: [24.03, -104.66], etiqueta: 'Uno </script>', relleno: 'lleno' },
  ];

  test('solo muestra la página: los enlaces van al navegador, sin ventanas, archivos, ubicación ni contenido sin cifrar, y se identifica con el nombre de la configuración', async () => {
    configuracionDeLaApp.name = 'Nombre de prueba del mapa';
    configuracionDeLaApp.version = '9.8.7';

    await render(<MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" />);

    const webView = screen.getByTestId('mapa');
    expect(webView.props.source.html).toContain('<!doctype html>');
    expect(webView.props.originWhitelist).toEqual(['about:blank']);
    expect(webView.props.setSupportMultipleWindows).toBe(false);
    expect(webView.props.allowFileAccess).toBe(false);
    expect(webView.props.geolocationEnabled).toBe(false);
    expect(webView.props.mixedContentMode).toBe('never');
    expect(webView.props.nestedScrollEnabled).toBe(true);
    // La política de OpenStreetMap pide que la app se identifique (grado E, SIN VERIFICAR).
    expect(webView.props.userAgent).toBe('Nombre-de-prueba-del-mapa/9.8.7 (Android)');
  });

  test('las figuras se mandan cuando la página está lista, y otra vez solo cuando cambian', async () => {
    const { rerender } = await render(<MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" figuras={FIGURAS} />);
    expect(injectJavaScript).not.toHaveBeenCalled();

    await laPaginaDice('mapa', { tipo: 'listo' });

    expect(injectJavaScript).toHaveBeenCalledTimes(1);
    expect(inyectado()[0]).not.toContain('</script>');
    expect(ultimasFiguras()).toEqual(FIGURAS);

    await rerender(<MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" figuras={[...FIGURAS]} />);
    expect(injectJavaScript).toHaveBeenCalledTimes(1);

    const otras: FiguraDelMapa[] = [
      { tipo: 'marcador', id: 'uno', punto: [24.04, -104.67], etiqueta: 'Uno </script>', relleno: 'lleno' },
    ];
    await rerender(<MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" figuras={otras} />);
    expect(injectJavaScript).toHaveBeenCalledTimes(2);
    expect(ultimasFiguras()).toEqual(otras);
  });

  test('el encuadre se aplica una vez por firma y solo con puntos', async () => {
    const sin = { firma: 'f', puntos: [], abarcaConUno: 0.01, margen: 32 };
    const { rerender } = await render(<MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" encuadre={sin} />);
    await laPaginaDice('mapa', { tipo: 'listo' });
    expect(inyectado().filter((codigo) => codigo.includes('encuadrar('))).toHaveLength(0);

    const con = { ...sin, puntos: [[24.03, -104.66]] as [number, number][] };
    await rerender(<MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" encuadre={con} />);
    await rerender(
      <MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" encuadre={{ ...con, puntos: [[24.05, -104.6]] }} />,
    );
    expect(inyectado().filter((codigo) => codigo.includes('encuadrar('))).toHaveLength(1);

    await rerender(
      <MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" encuadre={{ ...con, firma: 'otra' }} />,
    );
    expect(inyectado().filter((codigo) => codigo.includes('encuadrar('))).toHaveLength(2);
  });

  test('si Leaflet no llega, dice que no pudo cargar el mapa y deja intentarlo de nuevo', async () => {
    await render(<MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" />);

    await laPaginaDice('mapa', { tipo: 'falla' });

    expect(screen.queryByTestId('mapa')).not.toBeOnTheScreen();
    expect(screen.getByTestId('mapa-sin-conexion')).toHaveTextContent(/No pudimos cargar el mapa/);
    await fireEvent.press(screen.getByRole('link', { name: 'Intentar de nuevo' }));
    expect(screen.getByTestId('mapa')).toBeOnTheScreen();
  });

  test('si el WebView se cae, lo dice en lugar de cerrar la app', async () => {
    await render(<MapaAlterno testID="mapa" accessibilityLabel="Mapa de prueba" />);

    await act(async () => {
      fireEvent(screen.getByTestId('mapa'), 'renderProcessGone', { nativeEvent: { didCrash: true } });
    });

    expect(screen.getByTestId('mapa-sin-conexion')).toBeOnTheScreen();
  });
});

describe('el mapa para marcar la dirección, alterno', () => {
  test('el pin queda fijo encima y al soltar el mapa avisa el centro, sin consultar nada', async () => {
    enPlataforma('android', { conLlave: false });
    const alMover = jest.fn();

    await render(<MapaParaMarcar centro={CENTRO} alMover={alMover} />);

    const mapa = screen.getByTestId('mapa-para-marcar');
    expect(mapa.props.source.html).toContain('leaflet');
    expect(mapa.props.accessibilityLabel).toBe('Mapa para marcar tu dirección');
    expect(screen.getByTestId('pin-de-la-direccion', { includeHiddenElements: true })).toBeOnTheScreen();
    // Abre en unas cuadras alrededor del punto, como el nativo.
    const datos = JSON.parse(
      mapa.props.source.html.slice(
        mapa.props.source.html.indexOf('id="datos">') + 'id="datos">'.length,
        mapa.props.source.html.indexOf('</script>'),
      ),
    );
    expect(datos.vista).toEqual(vistaAlrededorDe([CENTRO.latitud, CENTRO.longitud], 0.005));

    await laPaginaDice('mapa-para-marcar', { tipo: 'listo' });
    await laPaginaDice('mapa-para-marcar', { tipo: 'movido', latitud: 24.0301, longitud: -104.6587 });
    await laPaginaDice('mapa-para-marcar', 'basura');

    expect(alMover).toHaveBeenCalledTimes(1);
    expect(alMover).toHaveBeenCalledWith({ latitud: 24.0301, longitud: -104.6587 });
    // Sin figuras ni encuadre, nada que inyectar.
    expect(injectJavaScript).not.toHaveBeenCalled();
  });
});

describe('el mapa de las lavanderías cercanas, alterno', () => {
  test('el punto de la persona en el centro y un marcador por lavandería, con su nombre para el lector de pantalla, y tocarlo la elige', async () => {
    enPlataforma('android', { conLlave: false });
    const alElegir = jest.fn();

    await render(<MapaDeLavanderias centro={CENTRO} lavanderias={[UNO, DOS]} alElegir={alElegir} />);
    await laPaginaDice('mapa', { tipo: 'listo' });

    expect(ultimasFiguras()).toEqual([
      { tipo: 'ubicacion', punto: [CENTRO.latitud, CENTRO.longitud], etiqueta: 'Estás aquí' },
      { tipo: 'marcador', id: UNO.id_publico, punto: [UNO.latitud, UNO.longitud], etiqueta: UNO.nombre, relleno: 'lleno' },
      { tipo: 'marcador', id: DOS.id_publico, punto: [DOS.latitud, DOS.longitud], etiqueta: DOS.nombre, relleno: 'lleno' },
    ]);

    await laPaginaDice('mapa', { tipo: 'tocado', id: DOS.id_publico });
    expect(alElegir).toHaveBeenCalledWith(DOS.id_publico);
  });

  test('un id que no es de una lavandería de la lista no elige nada', async () => {
    enPlataforma('android', { conLlave: false });
    const alElegir = jest.fn();

    await render(<MapaDeLavanderias centro={CENTRO} lavanderias={[UNO]} alElegir={alElegir} />);
    await laPaginaDice('mapa', { tipo: 'listo' });
    await laPaginaDice('mapa', { tipo: 'tocado', id: 'otro' });
    await laPaginaDice('mapa', { tipo: 'fuera' });

    expect(alElegir).not.toHaveBeenCalled();
  });
});
