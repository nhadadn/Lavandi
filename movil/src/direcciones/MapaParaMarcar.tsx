// El mapa para marcar una dirección (direcciones-E04 y E05): la persona mueve el mapa bajo un pin fijo en el centro, y
// al soltarlo el punto del pin es el centro del mapa. Es react-native-maps sin proveedor (ADR-0009, decisión 1): sin
// provider, la librería usa MapKit en iPhone y Google Maps en Android. No se le pasa provider en ningún caso.
//
// Mover el mapa no consulta nada: sin geocodificación inversa, la calle no se sugiere desde el pin (ADR-0009;
// presupuesto-de-mapas.md, decisiones 3 y 4). Si la compilación de Android no trae la llave de Google Maps, el mapa es
// el alterno, con el mismo pin encima y el mismo aviso al soltarlo (src/cercanas/mapa.ts; ADR-0009, adenda del
// 2026-12-14).
//
// El pin se dibuja encima del mapa con los tokens (ADR-0013): no es un marcador del mapa, porque no se arrastra él, sino
// el mapa debajo. Es adorno: el lector de pantalla anuncia el mapa, y quien no lo usa escribe la dirección.
import MapView, { type Region } from 'react-native-maps';
import { StyleSheet, View } from 'react-native';

import type { Punto } from '../cercanas/api';
import { mapaDeLaApp } from '../cercanas/mapa';
import { MapaAlterno } from '../mapa-alterno/MapaAlterno';
import { vistaAlrededorDe } from '../mapa-alterno/pagina';
import { color, espaciado, grosor, radio } from '../tema/theme';

// Cuánto abarca el mapa al abrirse, en grados de latitud y de longitud: unas cuadras alrededor del punto, para dejar el
// pin sobre una puerta.
const ABARCA_EN_GRADOS = 0.005;

// El pin: una cabeza redonda con un punto y una punta debajo. La punta toca el centro del mapa.
const CABEZA_DEL_PIN = espaciado[5];
const PUNTA_DEL_PIN = espaciado[3];
const ALTO_DEL_PIN = CABEZA_DEL_PIN + PUNTA_DEL_PIN;

// Lo que dice el lector de pantalla del mapa.
const ETIQUETA = 'Mapa para marcar tu dirección';

interface Propiedades {
  /** Dónde se abre el mapa, con el pin. */
  centro: Punto;
  /** Al soltar el mapa, con el punto que quedó bajo el pin. */
  alMover: (punto: Punto) => void;
}

function regionAlrededorDe({ latitud, longitud }: Punto): Region {
  return { latitude: latitud, longitude: longitud, latitudeDelta: ABARCA_EN_GRADOS, longitudeDelta: ABARCA_EN_GRADOS };
}

export function MapaParaMarcar({ centro, alMover }: Propiedades) {
  return (
    <View style={estilos.marco}>
      {mapaDeLaApp() === 'alterno' ? (
        <MapaAlterno
          testID="mapa-para-marcar"
          style={StyleSheet.absoluteFill}
          vista={vistaAlrededorDe([centro.latitud, centro.longitud], ABARCA_EN_GRADOS)}
          accessibilityLabel={ETIQUETA}
          alMover={alMover}
        />
      ) : (
        <MapView
          testID="mapa-para-marcar"
          style={StyleSheet.absoluteFill}
          initialRegion={regionAlrededorDe(centro)}
          showsUserLocation
          accessibilityLabel={ETIQUETA}
          onRegionChangeComplete={({ latitude, longitude }: Region) => alMover({ latitud: latitude, longitud: longitude })}
        />
      )}
      <View
        pointerEvents="none"
        style={estilos.capaDelPin}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View testID="pin-de-la-direccion" style={estilos.pin}>
          <View style={estilos.cabeza}>
            <View style={estilos.punto} />
          </View>
          <View style={estilos.punta} />
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  // El mapa ocupa un cuadro, con la orilla redonda de las tarjetas.
  marco: {
    aspectRatio: 1,
    borderRadius: radio.mayor,
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    overflow: 'hidden',
    backgroundColor: color.semantico.superficie_hundida,
  },
  capaDelPin: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Centrado, el pin sube la mitad de este margen: así su punta queda en el centro del mapa.
  pin: {
    alignItems: 'center',
    marginBottom: ALTO_DEL_PIN,
  },
  cabeza: {
    width: CABEZA_DEL_PIN,
    height: CABEZA_DEL_PIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.accion,
  },
  punto: {
    width: espaciado[2],
    height: espaciado[2],
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.superficie,
  },
  punta: {
    width: grosor.foco,
    height: PUNTA_DEL_PIN,
    backgroundColor: color.semantico.accion,
  },
});
