// El mapa alterno (ADR-0009, adenda del 2026-12-14; C-290): la página de pagina.ts en un WebView, para Android cuando
// la compilación no trae la llave de Google Maps. Lo eligen los mapas de la app con mapaDeLaApp() (src/cercanas/mapa.ts);
// en iPhone, y en Android con la llave, nunca se monta.
//
// - La página se arma una sola vez, con la vista con que abre, como initialRegion del mapa nativo: cambiar la vista
//   después no la vuelve a cargar. Las figuras y el encuadre se le mandan cuando la página avisa que está lista, y otra
//   vez cuando cambian, sin volver a crear el mapa (presupuesto-de-mapas.md).
// - El encuadre se aplica una vez por firma, y solo con puntos: el que lo usa decide cuándo vuelve a encuadrar
//   cambiando la firma.
// - Los mensajes de la página se leen con leerMensaje: uno que no es de los suyos se descarta. Quien recibe un id lo
//   compara con los suyos antes de usarlo.
// - El WebView solo muestra la página: un enlace, como el de la atribución, se abre en el navegador del teléfono
//   (originWhitelist), y no hay ventanas nuevas, archivos, geolocalización ni contenido sin cifrar.
// - La app se identifica ante las teselas con su nombre y su versión de la configuración (app.config.ts), como pide la
//   política de OpenStreetMap (grado E, SIN VERIFICAR); ninguno es un literal (CLAUDE.md §5).
// - Si Leaflet no llega (sin internet) o el WebView se cae, dice que no pudo cargar el mapa y deja intentarlo de nuevo.
import Constants from 'expo-constants';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import type { Punto } from '../cercanas/api';
import { Enlace } from '../piezas/Enlace';
import { letra } from '../tema/letra';
import { color, espaciado, tipografia } from '../tema/theme';
import {
  jsonSeguro,
  leerMensaje,
  paginaDelMapaAlterno,
  type Encuadre,
  type FiguraDelMapa,
  type Vista,
} from './pagina';
import { TEXTOS_DEL_MAPA_ALTERNO as TEXTOS } from './textos';

// Lo único que el WebView carga dentro: la página, que no tiene dirección (about:blank). Lo demás, al navegador.
const SOLO_LA_PAGINA = ['about:blank'];

interface Propiedades {
  testID: string;
  /** Lo que dice el lector de pantalla del mapa. */
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  /** La caja con la que abre; sin ella, el mundo entero. Solo cuenta al abrir. */
  vista?: Vista;
  /** Lo que tapa abajo lo que se encima en el mapa, en px (cercanas-E30). Solo cuenta al abrir. */
  tapadoAbajo?: number;
  figuras?: FiguraDelMapa[];
  /** Se encuadra una vez por firma, cuando hay puntos. */
  encuadre?: Encuadre & { firma: string };
  /** Al soltar el mapa, con su centro. */
  alMover?: (centro: Punto) => void;
  /** Al tocar un marcador, con su id. */
  alTocar?: (id: string) => void;
  /** Al tocar el mapa fuera de los marcadores. */
  alTocarFuera?: () => void;
}

/**
 * "Nombre-de-la-app/1.0.0 (Android)": el nombre de la configuración, con solo letras sin acento, números, punto y guion,
 * que es lo que cabe en el encabezado; lo demás se vuelve guion.
 */
function agenteDeLaApp(): string | undefined {
  const nombre = Constants.expoConfig?.name?.trim();
  if (!nombre) {
    return undefined;
  }
  const producto = nombre.replace(/[^A-Za-z0-9.-]+/g, '-');
  return `${producto}/${Constants.expoConfig?.version ?? '0'} (Android)`;
}

export function MapaAlterno({
  testID,
  accessibilityLabel,
  style,
  vista,
  tapadoAbajo,
  figuras,
  encuadre,
  alMover,
  alTocar,
  alTocarFuera,
}: Propiedades) {
  // Con ComponentRef: los tipos de la librería no aceptan useRef<WebView> como ref con los de React 19.
  const webView = useRef<ComponentRef<typeof WebView>>(null);
  const [pagina] = useState(() => paginaDelMapaAlterno({ etiqueta: accessibilityLabel, vista, tapadoAbajo }));
  // Cada intento monta otro WebView, que vuelve a cargar la página.
  const [intento, setIntento] = useState(0);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'falla'>('cargando');
  const encuadrado = useRef<string | null>(null);

  const figurasEnJson = figuras ? jsonSeguro(figuras) : null;
  const encuadreEnJson = encuadre && encuadre.puntos.length > 0 ? jsonSeguro(encuadre) : null;

  useEffect(() => {
    if (estado === 'listo' && figurasEnJson !== null) {
      webView.current?.injectJavaScript(`window.__mapa && window.__mapa.poner(${figurasEnJson}); true;`);
    }
  }, [estado, figurasEnJson]);

  useEffect(() => {
    if (estado !== 'listo' || encuadreEnJson === null || encuadre === undefined || encuadrado.current === encuadre.firma) {
      return;
    }
    encuadrado.current = encuadre.firma;
    webView.current?.injectJavaScript(`window.__mapa && window.__mapa.encuadrar(${encuadreEnJson}); true;`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- el JSON del encuadre lleva su firma
  }, [estado, encuadreEnJson]);

  function alRecibir({ nativeEvent }: WebViewMessageEvent) {
    const mensaje = leerMensaje(nativeEvent.data);
    switch (mensaje?.tipo) {
      case 'listo':
        setEstado('listo');
        break;
      case 'falla':
        setEstado('falla');
        break;
      case 'movido':
        alMover?.({ latitud: mensaje.latitud, longitud: mensaje.longitud });
        break;
      case 'tocado':
        alTocar?.(mensaje.id);
        break;
      case 'fuera':
        alTocarFuera?.();
        break;
    }
  }

  function intentarDeNuevo() {
    encuadrado.current = null;
    setEstado('cargando');
    setIntento((anterior) => anterior + 1);
  }

  if (estado === 'falla') {
    return (
      <View style={[style, estilos.sinMapa]} testID="mapa-sin-conexion">
        <Text style={[estilos.aviso, letra('cuerpo', 'regular')]}>{TEXTOS.sinConexion}</Text>
        <Enlace texto={TEXTOS.intentarDeNuevo} alTocar={intentarDeNuevo} alinear="centro" menor />
      </View>
    );
  }

  return (
    <View style={style}>
      <WebView
        key={intento}
        ref={webView}
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        style={estilos.pagina}
        source={{ html: pagina }}
        originWhitelist={SOLO_LA_PAGINA}
        onMessage={alRecibir}
        onError={() => setEstado('falla')}
        onRenderProcessGone={() => setEstado('falla')}
        userAgent={agenteDeLaApp()}
        javaScriptEnabled
        domStorageEnabled={false}
        geolocationEnabled={false}
        allowFileAccess={false}
        setSupportMultipleWindows={false}
        mixedContentMode="never"
        // Dentro de una pantalla que se desplaza, arrastrar el mapa mueve el mapa y no la pantalla.
        nestedScrollEnabled
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: {
    flex: 1,
    backgroundColor: color.semantico.superficie_hundida,
  },
  sinMapa: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaciado[1],
    padding: espaciado[4],
    backgroundColor: color.semantico.superficie_hundida,
  },
  // Al tamaño del cuerpo, como las demás notas de los mapas (M18 de la auditoría del 2026-12-07).
  aviso: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
    textAlign: 'center',
  },
});
