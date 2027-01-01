// La pantalla principal del Módulo A (openspec/changes/lavanderias-cercanas): a donde llega la persona al entrar.
// Pide la ubicación solo mientras se usa, con su texto (cercanas-E03); con ella consulta las lavanderías cercanas y
// centra el mapa (cercanas-E04); pinta un pin y una tarjeta por lavandería, y la tarjeta abre el perfil (cercanas-E12);
// sin lavanderías lo dice, distinto si el punto está fuera de la zona de servicio o en ella sin lavanderías todavía
// (cercanas-E14, E23 y E26; C-293); y "Pedido nuevo" abre la lista para elegir lavandería (cercanas-E15).
//
// La composición es la de la imagen a03-principal-mapa de la Propuesta 04 (cercanas-E28; C-329): el mapa de orilla a
// orilla con el botón que lo centra; encima, una hoja con el pedido en curso y su barra de avance, "Pedido nuevo" y las
// lavanderías en tarjetas que se recorren de lado; y abajo, la barra con Inicio, Pedidos, Ayuda y Perfil. Tocar un pin
// lleva a su tarjeta. El mapa vuelve a encuadrar al regresar a la pantalla. Del mock no entran: "Filtrar" (los filtros de
// cercanas-E21 viven en la lista que abre "Pedido nuevo"), la campana y la búsqueda por nombre (DD-136), "Recoger en"
// (direcciones) y el estado de disponibilidad de la tarjeta (cercanas-E13, DD-083 y DD-078).
//
// Desde el 2026-12-29 (cercanas-E29 y E30; C-362), el mapa empieza en la orilla de arriba del teléfono, la hoja se encima
// en su final, que se desvanece en la luz de la marca, el estado del pedido es lo más grande y cada lavandería lleva su
// foto. El crédito del mapa queda arriba de lo que tapa la hoja.
//
// "Cerrar sesión" (registro-E13) está en el perfil.
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisoDeLaBusqueda } from '../src/cercanas/AvisoDeLaBusqueda';
import { MapaDeLavanderias } from '../src/cercanas/MapaDeLavanderias';
import { rutaDeLaLista, rutaDelPerfil } from '../src/cercanas/rutas';
import { TarjetaConFoto } from '../src/cercanas/TarjetaConFoto';
import { mensajeDeLaFalla, resumenDeLasCercanas, TEXTOS, verPedidosEnCurso } from '../src/cercanas/textos';
import { useLavanderiasCercanas } from '../src/cercanas/useLavanderiasCercanas';
import { PedidoEnCurso } from '../src/historial/PedidoEnCurso';
import { RUTA_DEL_HISTORIAL, rutaDelSeguimiento } from '../src/historial/rutas';
import { usePedidosEnCurso } from '../src/historial/usePedidosEnCurso';
import { Ambiente } from '../src/piezas/Ambiente';
import { BarraInferior, SOBRE_EL_CONTENIDO } from '../src/piezas/BarraInferior';
import { Boton } from '../src/piezas/Boton';
import { Enlace } from '../src/piezas/Enlace';
import { FallaConReintento } from '../src/piezas/FallaConReintento';
import { Icono } from '../src/piezas/Icono';
import { Pantalla } from '../src/piezas/Pantalla';
import { TituloDeSeccion } from '../src/piezas/TituloDeSeccion';
import { letra } from '../src/tema/letra';
import { accesibilidad, color, elevacion, espaciado, radio, tipografia } from '../src/tema/theme';

// Cada tarjeta deja ver el principio de la siguiente, para que se note que se recorren.
const PARTE_DEL_ANCHO = 0.66;
const ANCHO_MAXIMO_DE_LA_TARJETA = 300;

// Cuánto se encima la hoja en el final del mapa.
const SOBRE_EL_MAPA = espaciado[6];

export default function Inicio() {
  const router = useRouter();
  const { width: ancho } = useWindowDimensions();
  const { estado, permitir, reintentar } = useLavanderiasCercanas();
  const enCurso = usePedidosEnCurso();
  // La lavandería del pin que se tocó, por su id_publico.
  const [elegida, setElegida] = useState<string | null>(null);
  const [vez, setVez] = useState(0);
  const tarjetas = useRef<ComponentRef<typeof ScrollView>>(null);

  // Al regresar de otra pantalla, el mapa vuelve a encuadrar, por si se quedó lejos.
  const yaSeVio = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (yaSeVio.current) {
        setVez((anterior) => anterior + 1);
      }
      yaSeVio.current = true;
    }, []),
  );

  const lavanderias = estado.fase === 'lista' ? estado.lavanderias : [];
  const punto = 'punto' in estado ? estado.punto : null;
  const anchoDeLaTarjeta =
    lavanderias.length === 1
      ? ancho - 2 * espaciado[4]
      : Math.min(ancho * PARTE_DEL_ANCHO, ANCHO_MAXIMO_DE_LA_TARJETA);

  function elegir(idPublico: string) {
    setElegida(idPublico);
    const lugar = lavanderias.findIndex((lavanderia) => lavanderia.id_publico === idPublico);
    tarjetas.current?.scrollTo({ x: lugar * (anchoDeLaTarjeta + espaciado[3]), animated: true });
  }

  return (
    <Pantalla alBorde hastaArriba barra={<BarraInferior actual="inicio" />}>
      <View style={estilos.mapa}>
        {punto ? (
          <>
            <MapaDeLavanderias
              centro={punto}
              lavanderias={lavanderias}
              alElegir={elegir}
              elegida={elegida}
              vez={vez}
              tapadoAbajo={SOBRE_EL_MAPA}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={TEXTOS.centrarElMapa}
              onPress={() => setVez((anterior) => anterior + 1)}
              style={({ pressed }) => [estilos.centrar, pressed ? estilos.presionado : null]}
            >
              <Icono nombre="centrar" tamano={espaciado[5]} />
            </Pressable>
          </>
        ) : (
          <SafeAreaView edges={['top']} style={estilos.aviso}>
            <AvisoDeLaBusqueda estado={estado} permitir={permitir} reintentar={reintentar} />
          </SafeAreaView>
        )}
      </View>
      <View style={estilos.hoja} testID="hoja-de-inicio">
        {/* Solo tapa al mapa: sin él, la luz de la pantalla ya está debajo y dos luces encimadas dejan un corte. */}
        {punto ? (
          <>
            <View style={estilos.desvanecido} pointerEvents="none" />
            <View style={estilos.fondoDeLaHoja} pointerEvents="none">
              <Ambiente />
            </View>
          </>
        ) : null}
        <ScrollView testID="hoja" contentContainerStyle={estilos.contenido}>
          {enCurso.length > 0 ? (
            <PedidoEnCurso
              pedido={enCurso[0]}
              alTocar={() => router.push(rutaDelSeguimiento(enCurso[0].id_publico))}
            />
          ) : null}
          {enCurso.length > 1 ? (
            <Enlace texto={verPedidosEnCurso(enCurso.length)} alTocar={() => router.push(RUTA_DEL_HISTORIAL)} />
          ) : null}
          <Boton icono="mas" onPress={() => router.push(rutaDeLaLista(punto))}>
            {TEXTOS.pedidoNuevo}
          </Boton>
          <View>
            <TituloDeSeccion>{TEXTOS.titulo}</TituloDeSeccion>
            {estado.fase === 'lista' ? (
              <Text style={[estilos.resumen, letra('cuerpo', 'regular')]}>
                {resumenDeLasCercanas(lavanderias.length, estado.enZonaDeServicio)}
              </Text>
            ) : null}
          </View>
          {estado.fase === 'error' ? (
            <FallaConReintento texto={mensajeDeLaFalla(estado.falla)} alReintentar={reintentar} />
          ) : null}
          {lavanderias.length > 0 ? (
            <ScrollView
              ref={tarjetas}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={estilos.carrusel}
              contentContainerStyle={estilos.tarjetas}
              testID="tarjetas-de-las-lavanderias"
            >
              {lavanderias.map((lavanderia) => (
                <View key={lavanderia.id_publico} style={{ width: anchoDeLaTarjeta }}>
                  <TarjetaConFoto
                    lavanderia={lavanderia}
                    elegida={lavanderia.id_publico === elegida}
                    alTocar={() => router.push(rutaDelPerfil(lavanderia.id_publico))}
                  />
                </View>
              ))}
            </ScrollView>
          ) : null}
        </ScrollView>
      </View>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  // El mapa, o el aviso en su lugar, ocupa el alto que deja la hoja, y sigue un poco debajo de ella.
  mapa: {
    flex: 1,
  },
  aviso: {
    flex: 1,
    paddingBottom: SOBRE_EL_MAPA,
  },
  centrar: {
    position: 'absolute',
    right: espaciado[4],
    bottom: SOBRE_EL_MAPA + espaciado[5],
    width: accesibilidad.area_tactil_minima_dp,
    height: accesibilidad.area_tactil_minima_dp,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.superficie,
    boxShadow: elevacion.panel,
  },
  presionado: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  // Se encima en el final del mapa, que ahí se desvanece; el crédito de OpenStreetMap, que debe verse, va arriba de esa
  // parte (tapadoAbajo). Hasta dos tercios del alto: el mapa siempre se ve, y si el contenido no cabe, la hoja se desplaza.
  hoja: {
    maxHeight: '66%',
    marginTop: -SOBRE_EL_MAPA,
  },
  desvanecido: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    height: SOBRE_EL_MAPA,
    backgroundImage: `linear-gradient(180deg, ${color.semantico.fondo}00 0%, ${color.semantico.fondo} 100%)`,
  },
  fondoDeLaHoja: {
    position: 'absolute',
    top: SOBRE_EL_MAPA,
    right: 0,
    // Sigue debajo de la barra inferior, para que la luz no se corte donde termina la hoja.
    bottom: -2 * espaciado[8],
    left: 0,
    overflow: 'hidden',
    backgroundColor: color.semantico.fondo,
  },
  contenido: {
    gap: espaciado[4],
    paddingTop: espaciado[1],
    paddingHorizontal: espaciado[4],
    paddingBottom: espaciado[4] + SOBRE_EL_CONTENIDO,
  },
  resumen: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  // Las tarjetas llegan a las orillas de la hoja y empiezan en su margen.
  carrusel: {
    marginHorizontal: -espaciado[4],
  },
  // Con aire abajo, para que la sombra no se corte.
  tarjetas: {
    gap: espaciado[3],
    paddingHorizontal: espaciado[4],
    paddingBottom: espaciado[3],
  },
});
