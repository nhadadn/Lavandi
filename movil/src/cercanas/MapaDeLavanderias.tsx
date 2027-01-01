// El mapa nativo con las lavanderías cercanas (cercanas-E01, E02, E04, E12 y E27). Es react-native-maps sin proveedor
// (ADR-0009): sin provider, la librería usa MapKit en iPhone y Google Maps en Android. No se le pasa provider en ningún
// caso, ni se fija Google en iPhone. Lleva un pin por lavandería, con su nombre, y se abre centrado en el punto de la
// consulta; cuando llegan las lavanderías, encuadra a la persona y a sus lavanderías más cercanas (src/cercanas/
// encuadre.ts), para que no haya que alejar el mapa para verlas.
// Si la compilación de Android no trae la llave de Google Maps, el mapa es el alterno, con un marcador por lavandería
// que al tocarse la elige igual y muestra su nombre en un letrero (src/cercanas/mapa.ts; ADR-0009, adenda del
// 2026-12-14). En lugar de showsUserLocation lleva el punto de la persona en el centro, que es su ubicación
// (cercanas-E04); no la sigue si se mueve.
//
// El nombre de la lavandería, solo en el pin que se toca: en el nativo, el title del Marker, que el mapa muestra al
// tocarlo; en el alterno, un letrero encima del marcador elegido, que además va hueco. Los demás no llevan letrero: con
// varias lavanderías cerca, los letreros de todas se enciman entre sí y tapan el mapa (visto en el teléfono el
// 2026-12-15). El lector de pantalla dice el nombre de cada marcador, elegido o no (su etiqueta).
// El encuadre del nativo espera a que el mapa esté listo (onMapReady), como el del monitoreo: en Android, la librería
// descarta la orden si el mapa de Google todavía no existe.
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import { MapaAlterno } from '../mapa-alterno/MapaAlterno';
import { vistaAlrededorDe, type FiguraDelMapa } from '../mapa-alterno/pagina';
import { TEXTOS_DEL_MAPA_ALTERNO } from '../mapa-alterno/textos';
import { color, espaciado } from '../tema/theme';
import type { LavanderiaCercana, Punto } from './api';
import { encuadreDeLasCercanas, lavanderiasAEncuadrar } from './encuadre';
import { mapaDeLaApp } from './mapa';

// Cuánto abarca el mapa al abrirse, en grados de latitud y de longitud: unos 5 km alrededor del punto. Lo que se
// muestra no cambia la consulta, que hace el servidor.
const ABARCA_EN_GRADOS = 0.05;

// El margen entre los puntos de las orillas y el borde del mapa al encuadrar. Arriba, más: ahí va el letrero de la
// lavandería elegida.
const MARGEN = espaciado[6];
const MARGEN_ARRIBA = espaciado[7];

// Lo que dice el lector de pantalla del mapa.
const ETIQUETA = 'Mapa de lavanderías cercanas';

interface Propiedades {
  centro: Punto;
  lavanderias: LavanderiaCercana[];
  /** Al tocar el pin de una lavandería, con su id_publico. */
  alElegir: (idPublico: string) => void;
  /** La lavandería elegida, por su id_publico, para distinguir su pin. */
  elegida?: string | null;
  /** Cada vez que cambia, el mapa vuelve a encuadrar: "Centrar el mapa" y al regresar a la pantalla (cercanas-E28). */
  vez?: number;
  /** Lo que tapa abajo la hoja que se encima, en px: el crédito y los pines quedan arriba de ella (cercanas-E30). */
  tapadoAbajo?: number;
}

function regionAlrededorDe({ latitud, longitud }: Punto): Region {
  return { latitude: latitud, longitude: longitud, latitudeDelta: ABARCA_EN_GRADOS, longitudeDelta: ABARCA_EN_GRADOS };
}

export function MapaDeLavanderias(propiedades: Propiedades) {
  return mapaDeLaApp() === 'alterno' ? <ElMapaAlterno {...propiedades} /> : <ElMapaNativo {...propiedades} />;
}

function ElMapaAlterno({
  centro,
  lavanderias,
  alElegir,
  elegida = null,
  vez = 0,
  tapadoAbajo = 0,
}: Propiedades) {
  const encuadre = encuadreDeLasCercanas(centro, lavanderias, lavanderiasAEncuadrar());
  const marcadores: FiguraDelMapa[] = [
    { tipo: 'ubicacion', punto: [centro.latitud, centro.longitud], etiqueta: TEXTOS_DEL_MAPA_ALTERNO.estasAqui },
    ...lavanderias.map(
      (lavanderia): FiguraDelMapa => {
        const esLaElegida = lavanderia.id_publico === elegida;
        return {
          tipo: 'marcador',
          id: lavanderia.id_publico,
          punto: [lavanderia.latitud, lavanderia.longitud],
          etiqueta: lavanderia.nombre,
          // El letrero, solo en la elegida: los de todas se enciman.
          ...(esLaElegida ? { titulo: lavanderia.nombre } : {}),
          relleno: esLaElegida ? 'hueco' : 'lleno',
        };
      },
    ),
  ];
  return (
    <MapaAlterno
      testID="mapa"
      style={estilos.mapa}
      vista={vistaAlrededorDe([centro.latitud, centro.longitud], ABARCA_EN_GRADOS)}
      accessibilityLabel={ETIQUETA}
      tapadoAbajo={tapadoAbajo}
      figuras={marcadores}
      // Con la persona sola, la caja con que abre; con lavanderías, la persona y las más cercanas.
      encuadre={{
        firma: `${encuadre.firma}|${vez}`,
        puntos: encuadre.puntos.map(({ latitud, longitud }) => [latitud, longitud]),
        abarcaConUno: ABARCA_EN_GRADOS,
        margen: MARGEN_ARRIBA,
        tapadoAbajo,
      }}
      // Solo se elige una lavandería de la lista: un id que no es de ella se descarta.
      alTocar={(id) => {
        if (lavanderias.some((lavanderia) => lavanderia.id_publico === id)) {
          alElegir(id);
        }
      }}
    />
  );
}

function ElMapaNativo({ centro, lavanderias, alElegir, vez = 0, tapadoAbajo = 0 }: Propiedades) {
  const mapa = useRef<MapView>(null);
  const [listo, setListo] = useState(false);
  const encuadrado = useRef<string | null>(null);
  const encuadre = encuadreDeLasCercanas(centro, lavanderias, lavanderiasAEncuadrar());
  const firma = `${encuadre.firma}|${vez}`;

  useEffect(() => {
    if (!listo || encuadrado.current === firma) {
      return;
    }
    // Con la persona sola no hay nada que encuadrar: se queda la región con que abrió, o regresa a ella si se pide.
    if (encuadre.puntos.length < 2) {
      if (vez > 0) {
        encuadrado.current = firma;
        mapa.current?.animateToRegion(regionAlrededorDe(centro));
      }
      return;
    }
    encuadrado.current = firma;
    mapa.current?.fitToCoordinates(
      encuadre.puntos.map(({ latitud, longitud }) => ({ latitude: latitud, longitude: longitud })),
      { edgePadding: { top: MARGEN_ARRIBA, right: MARGEN, bottom: MARGEN, left: MARGEN }, animated: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la firma cambia cuando cambian los puntos
  }, [listo, firma]);

  return (
    <MapView
      ref={mapa}
      testID="mapa"
      style={estilos.mapa}
      initialRegion={regionAlrededorDe(centro)}
      showsUserLocation
      mapPadding={{ top: 0, right: 0, bottom: tapadoAbajo, left: 0 }}
      accessibilityLabel={ETIQUETA}
      onMapReady={() => setListo(true)}
    >
      {lavanderias.map((lavanderia) => (
        <Marker
          key={lavanderia.id_publico}
          testID={`pin-${lavanderia.id_publico}`}
          coordinate={{ latitude: lavanderia.latitud, longitude: lavanderia.longitud }}
          pinColor={color.semantico.accion}
          title={lavanderia.nombre}
          accessibilityLabel={lavanderia.nombre}
          onPress={() => alElegir(lavanderia.id_publico)}
        />
      ))}
    </MapView>
  );
}

const estilos = StyleSheet.create({
  mapa: {
    flex: 1,
  },
});
