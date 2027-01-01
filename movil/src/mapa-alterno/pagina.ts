// La página del mapa alterno (ADR-0009, adenda del 2026-12-14; C-290): Leaflet con las teselas de OpenStreetMap dentro
// de un WebView, para Android mientras la compilación no traiga la llave de Google Maps (src/cercanas/mapa.ts). Es
// provisional: la compilación para la aceptación lleva la llave y usa el mapa de Google (RN-29).
//
// - Leaflet llega del CDN con su versión fija y la huella SRI de sus dos archivos, así que el WebView no ejecuta otro
//   archivo que el revisado. Las huellas se calcularon el 2026-12-14 sobre los archivos de jsDelivr y de unpkg, que
//   dieron las mismas.
// - Las teselas son las de OpenStreetMap, sin llave, con su atribución visible abajo a la derecha. Su política de uso
//   (grado E, operations.osmfoundation.org/policies/tiles/, consultada el 2026-12-14, SIN VERIFICAR) pide la atribución
//   a la vista, una app que se identifique en el User-Agent (MapaAlterno.tsx), respetar la caché del HTTP y no descargar
//   teselas de más: el mapa solo pide las que se ven.
// - Ningún dato entra a la página como HTML. Lo que viene del servidor (nombres, colores, ids) viaja como JSON escapado
//   (jsonSeguro) y la página lo pone con textContent o como atributo; el único HTML es la atribución, que es constante.
// - Mover el mapa no consulta nada: sin geocodificación (ADR-0009; presupuesto-de-mapas.md, decisiones 3 y 4).
//
// La página habla con la app con mensajes en JSON (MensajeDelMapa) y la app le habla con __mapa.poner y
// __mapa.encuadrar, inyectados. Colores y medidas de theme.ts (ADR-0013), por la capa semántica.
import { accesibilidad, color, espaciado, grosor, radio, tipografia } from '../tema/theme';

/** Leaflet 1.9.4 (BSD-2-Clause), con la huella SHA-256 de cada archivo. */
export const LEAFLET = {
  version: '1.9.4',
  js: {
    url: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
    integridad: 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=',
  },
  css: {
    url: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css',
    integridad: 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=',
  },
} as const;

/**
 * La página de derechos de OpenStreetMap, a la que lleva su atribución: la de las teselas y la de las señas que sugiere
 * el servidor con sus datos (src/direcciones/textos.ts; C-291).
 */
export const DERECHOS_DE_OPENSTREETMAP = 'https://www.openstreetmap.org/copyright';

/** Las teselas de OpenStreetMap: la dirección que pide su política, su acercamiento máximo y su atribución. */
export const TESELAS = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  acercamientoMaximo: 19,
  atribucion: `&copy; <a href="${DERECHOS_DE_OPENSTREETMAP}">colaboradores de OpenStreetMap</a>`,
} as const;

/** Un punto como [latitud, longitud], el orden de Leaflet. */
export type Coordenada = [number, number];

/** La caja con la que abre el mapa, en grados. */
export interface Vista {
  sur: number;
  oeste: number;
  norte: number;
  este: number;
}

/**
 * Lo que dibuja el mapa:
 * - marcador: un círculo que se toca, lleno con el color de acción o hueco con su borde, con o sin letra, y con o sin
 *   título: un letrero fijo encima, como el nombre de la lavandería elegida en el mapa de inicio (cercanas-E27);
 * - circulo: un círculo con su radio en metros, que no se toca;
 * - poligono: una figura con sus contornos, el primero por fuera y los demás sus huecos, que no se toca;
 * - letrero: unos renglones sobre la superficie, centrados en su punto, que no se tocan;
 * - ubicacion: el punto de la persona, como el que pintan los mapas nativos con showsUserLocation, debajo de los
 *   marcadores y que no se toca.
 */
export type FiguraDelMapa =
  | {
      tipo: 'marcador';
      id: string;
      punto: Coordenada;
      /** Lo que dice el lector de pantalla. */
      etiqueta: string;
      letra?: string;
      /** El letrero que va fijo encima del marcador, a la vista. */
      titulo?: string;
      relleno: 'lleno' | 'hueco';
    }
  | { tipo: 'circulo'; punto: Coordenada; radioEnMetros: number; color: string; opacidad: number }
  | { tipo: 'poligono'; contornos: Coordenada[][]; color: string; opacidad: number }
  | { tipo: 'letrero'; punto: Coordenada; etiqueta: string; renglones: { texto: string; cifra?: boolean }[] }
  | { tipo: 'ubicacion'; punto: Coordenada; etiqueta: string };

/** Encuadrar unos puntos: con uno solo, la caja de `abarcaConUno` grados alrededor de él. */
export interface Encuadre {
  puntos: Coordenada[];
  abarcaConUno: number;
  /** El margen entre los puntos de las orillas y el borde del mapa. */
  margen: number;
  /** Lo que tapa abajo lo que se encima en el mapa: los puntos quedan arriba de eso (cercanas-E30). */
  tapadoAbajo?: number;
}

/** Lo que la página le dice a la app. */
export type MensajeDelMapa =
  | { tipo: 'listo' }
  | { tipo: 'falla' }
  | { tipo: 'movido'; latitud: number; longitud: number }
  | { tipo: 'tocado'; id: string }
  | { tipo: 'fuera' };

// Lo que jsonSeguro escapa. Los separadores van por su código, para no dejar en el archivo caracteres que no se ven.
const QUE_SE_ESCAPA = new RegExp(`[<>&${String.fromCharCode(0x2028, 0x2029)}]`, 'g');

/**
 * Un valor como JSON que se puede poner dentro de <script> o de un JavaScript inyectado: <, >, & y los separadores de
 * línea U+2028 y U+2029 van escapados, así que un texto con "</script>" no cierra la etiqueta. En JSON solo aparecen
 * dentro de las cadenas, donde el escape \uXXXX vale lo mismo.
 */
export function jsonSeguro(valor: unknown): string {
  return (JSON.stringify(valor) ?? 'null').replace(
    QUE_SE_ESCAPA,
    (caracter) => `\\u${caracter.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

/** La caja de `abarca` grados alrededor de un punto. */
export function vistaAlrededorDe([latitud, longitud]: Coordenada, abarca: number): Vista {
  const mitad = abarca / 2;
  return { sur: latitud - mitad, oeste: longitud - mitad, norte: latitud + mitad, este: longitud + mitad };
}

/** Lee un mensaje de la página. Uno que no es de los que manda la página se descarta. */
export function leerMensaje(datos: string): MensajeDelMapa | null {
  let valor: unknown;
  try {
    valor = JSON.parse(datos);
  } catch {
    return null;
  }
  if (typeof valor !== 'object' || valor === null) {
    return null;
  }
  const mensaje = valor as Record<string, unknown>;
  switch (mensaje.tipo) {
    case 'listo':
    case 'falla':
    case 'fuera':
      return { tipo: mensaje.tipo };
    case 'movido':
      return Number.isFinite(mensaje.latitud) && Number.isFinite(mensaje.longitud)
        ? { tipo: 'movido', latitud: mensaje.latitud as number, longitud: mensaje.longitud as number }
        : null;
    case 'tocado':
      return typeof mensaje.id === 'string' ? { tipo: 'tocado', id: mensaje.id } : null;
    default:
      return null;
  }
}

// Las medidas de las figuras: el marcador, el del monitoreo (espaciado[6]), dentro de un área que se toca de al menos el
// mínimo de accesibilidad; la orilla de los círculos y las zonas, la del mapa nativo (2 × grosor.control).
const MEDIDA_DEL_MARCADOR = espaciado[6];
const AREA_DEL_MARCADOR = accesibilidad.area_tactil_minima_dp;
const ORILLA = 2 * grosor.control;
// El punto de la persona: más chico que un marcador, con el color de información y un halo, para no confundirlo con una
// lavandería.
const MEDIDA_DE_LA_UBICACION = espaciado[4];
const HALO_DE_LA_UBICACION = espaciado[1];

// La hoja de estilos de la página: el mapa ocupa todo el WebView, con el fondo del marco mientras llegan las teselas.
const ESTILOS = `
html, body, #mapa { height: 100%; margin: 0; padding: 0; }
body, #mapa { background: ${color.semantico.superficie_hundida}; font-family: sans-serif; }
.icono { display: flex; align-items: center; justify-content: center; background: transparent; border: 0; }
.marcador { box-sizing: border-box; width: ${MEDIDA_DEL_MARCADOR}px; height: ${MEDIDA_DEL_MARCADOR}px;
  border-radius: ${radio.pildora}px; border: ${ORILLA}px solid; display: flex; align-items: center;
  justify-content: center; font-size: ${tipografia.escala.menor}px; font-weight: ${tipografia.peso.fuerte}; }
.lleno { background: ${color.semantico.accion}; border-color: ${color.semantico.superficie};
  color: ${color.semantico.accion_texto}; }
.hueco { background: ${color.semantico.superficie}; border-color: ${color.semantico.accion};
  color: ${color.semantico.accion}; }
.letrero { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; text-align: center;
  min-width: ${espaciado[5]}px; padding: 0 ${espaciado[1]}px; border-radius: ${radio.medio}px;
  border: ${grosor.control}px solid ${color.semantico.borde_fuerte}; background: ${color.semantico.superficie};
  color: ${color.semantico.texto}; font-size: ${tipografia.escala.menor}px; font-weight: ${tipografia.peso.semifuerte}; }
.letrero .cifra { font-size: ${tipografia.escala.cuerpo}px; font-weight: ${tipografia.peso.fuerte}; }
.leaflet-tooltip.titulo { padding: 0 ${espaciado[1]}px; border-radius: ${radio.medio}px;
  border: ${grosor.control}px solid ${color.semantico.borde_fuerte}; background: ${color.semantico.superficie};
  color: ${color.semantico.texto}; box-shadow: none; font-size: ${tipografia.escala.micro}px;
  font-weight: ${tipografia.peso.semifuerte}; }
.leaflet-tooltip-top.titulo:before { border-top-color: ${color.semantico.borde_fuerte}; }
.ubicacion { box-sizing: border-box; width: ${MEDIDA_DE_LA_UBICACION}px; height: ${MEDIDA_DE_LA_UBICACION}px;
  border-radius: ${radio.pildora}px; border: ${ORILLA}px solid ${color.semantico.superficie};
  background: ${color.estado.informacion};
  box-shadow: 0 0 0 ${HALO_DE_LA_UBICACION}px ${color.estado.informacion}40; }
`;

// El código de la página. Corre en el WebView: es JavaScript sin TypeScript, que solo usa Leaflet y el DOM.
const CODIGO = `
(function () {
  var datos = JSON.parse(document.getElementById('datos').textContent);
  function avisar(mensaje) {
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(mensaje)); }
  }
  // Sin Leaflet (sin internet, o un archivo que no es el de la huella), la app dice que no hay mapa.
  if (typeof L === 'undefined') { avisar({ tipo: 'falla' }); return; }

  var contenedor = document.getElementById('mapa');
  contenedor.setAttribute('aria-label', datos.etiqueta);
  var mapa = L.map(contenedor, { zoomControl: false, attributionControl: false });
  L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(mapa);
  L.control.zoom({ position: 'bottomleft', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
  L.tileLayer(datos.teselas.url, { maxZoom: datos.teselas.maximo, attribution: datos.teselas.atribucion }).addTo(mapa);
  var capa = L.layerGroup().addTo(mapa);

  function caja(punto, abarca) {
    var mitad = abarca / 2;
    return L.latLngBounds([punto[0] - mitad, punto[1] - mitad], [punto[0] + mitad, punto[1] + mitad]);
  }

  function marcador(figura) {
    var circulo = document.createElement('div');
    circulo.className = 'marcador ' + (figura.relleno === 'hueco' ? 'hueco' : 'lleno');
    if (figura.letra) { circulo.textContent = figura.letra; }
    var icono = L.divIcon({ html: circulo, className: 'icono', iconSize: [datos.area, datos.area] });
    var punto = L.marker(figura.punto, { icon: icono, keyboard: true });
    // El título va fijo encima, como texto: textContent y nunca HTML.
    if (figura.titulo) {
      var titulo = document.createElement('span');
      titulo.textContent = figura.titulo;
      // El lector de pantalla ya lo lee en la etiqueta del marcador.
      titulo.setAttribute('aria-hidden', 'true');
      punto.bindTooltip(titulo, { permanent: true, direction: 'top', offset: [0, -datos.medida / 2],
        className: 'titulo', interactive: false });
    }
    punto.on('add', function () { punto.getElement().setAttribute('aria-label', figura.etiqueta); });
    punto.on('click', function () { avisar({ tipo: 'tocado', id: figura.id }); });
    return punto;
  }

  function letrero(figura) {
    var tarjeta = document.createElement('div');
    tarjeta.className = 'letrero';
    tarjeta.setAttribute('role', 'img');
    tarjeta.setAttribute('aria-label', figura.etiqueta);
    figura.renglones.forEach(function (renglon) {
      var linea = document.createElement('div');
      if (renglon.cifra) { linea.className = 'cifra'; }
      linea.textContent = renglon.texto;
      tarjeta.appendChild(linea);
    });
    var icono = L.divIcon({ html: tarjeta, className: 'icono', iconSize: null });
    return L.marker(figura.punto, { icon: icono, interactive: false, keyboard: false });
  }

  // Debajo de los marcadores, para que un pin encima de la persona se pueda tocar.
  function ubicacion(figura) {
    var punto = document.createElement('div');
    punto.className = 'ubicacion';
    punto.setAttribute('role', 'img');
    punto.setAttribute('aria-label', figura.etiqueta);
    var icono = L.divIcon({ html: punto, className: 'icono', iconSize: [datos.area, datos.area] });
    return L.marker(figura.punto, { icon: icono, interactive: false, keyboard: false, zIndexOffset: -1000 });
  }

  function figuraEnElMapa(figura) {
    var trazo = { color: datos.orilla.color, weight: datos.orilla.grosor, opacity: 1, interactive: false };
    switch (figura.tipo) {
      case 'marcador': return marcador(figura);
      case 'letrero': return letrero(figura);
      case 'ubicacion': return ubicacion(figura);
      case 'circulo':
        return L.circle(figura.punto, L.extend({ radius: figura.radioEnMetros, fillColor: figura.color,
          fillOpacity: figura.opacidad }, trazo));
      case 'poligono':
        return L.polygon(figura.contornos, L.extend({ fillColor: figura.color, fillOpacity: figura.opacidad }, trazo));
      default: return null;
    }
  }

  function poner(figuras) {
    capa.clearLayers();
    figuras.forEach(function (figura) {
      var enElMapa = figuraEnElMapa(figura);
      if (enElMapa) { capa.addLayer(enElMapa); }
    });
  }

  function encuadrar(encuadre) {
    if (encuadre.puntos.length === 1) {
      mapa.fitBounds(caja(encuadre.puntos[0], encuadre.abarcaConUno));
    } else if (encuadre.puntos.length > 1) {
      mapa.fitBounds(L.latLngBounds(encuadre.puntos), {
        paddingTopLeft: [encuadre.margen, encuadre.margen],
        paddingBottomRight: [encuadre.margen, encuadre.margen + (encuadre.tapadoAbajo || 0)]
      });
    }
  }

  // La vista con la que abre, como initialRegion: sin ella, el mundo entero. Se pone cuando el mapa ya tiene tamaño, y
  // solo después se escuchan los movimientos: abrir no cuenta como mover.
  function abrir() {
    if (datos.vista) {
      mapa.fitBounds([[datos.vista.sur, datos.vista.oeste], [datos.vista.norte, datos.vista.este]]);
    } else {
      mapa.fitWorld();
    }
    mapa.on('moveend', function () {
      var centro = mapa.getCenter();
      avisar({ tipo: 'movido', latitud: centro.lat, longitud: centro.lng });
    });
    mapa.on('click', function () { avisar({ tipo: 'fuera' }); });
    window.__mapa = { poner: poner, encuadrar: encuadrar };
    avisar({ tipo: 'listo' });
  }

  function conTamano() {
    var tamano = mapa.getSize();
    return tamano.x > 0 && tamano.y > 0;
  }
  if (conTamano()) {
    abrir();
  } else {
    var esperar = function () {
      mapa.invalidateSize();
      if (conTamano()) { window.removeEventListener('resize', esperar); abrir(); }
    };
    window.addEventListener('resize', esperar);
  }
})();
`;

/** Lo que la página necesita al abrir: cómo se anuncia y la caja con la que abre, si la hay. */
export interface AperturaDelMapa {
  etiqueta: string;
  vista?: Vista;
  /** Lo que tapa abajo lo que se encima en el mapa, en px: la atribución sube hasta quedar a la vista (cercanas-E30). */
  tapadoAbajo?: number;
}

/** La página completa del mapa alterno, con sus datos escapados. */
export function paginaDelMapaAlterno({ etiqueta, vista, tapadoAbajo = 0 }: AperturaDelMapa): string {
  const datos = {
    etiqueta,
    vista: vista ?? null,
    teselas: { url: TESELAS.url, maximo: TESELAS.acercamientoMaximo, atribucion: TESELAS.atribucion },
    area: AREA_DEL_MARCADOR,
    medida: MEDIDA_DEL_MARCADOR,
    orilla: { color: color.semantico.superficie, grosor: ORILLA },
  };
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${LEAFLET.css.url}" integrity="${LEAFLET.css.integridad}" crossorigin="anonymous">
<style>${ESTILOS}.leaflet-bottom { bottom: ${tapadoAbajo}px; }</style>
</head>
<body>
<div id="mapa" role="application"></div>
<script type="application/json" id="datos">${jsonSeguro(datos)}</script>
<script src="${LEAFLET.js.url}" integrity="${LEAFLET.js.integridad}" crossorigin="anonymous"></script>
<script>${CODIGO}</script>
</body>
</html>`;
}
