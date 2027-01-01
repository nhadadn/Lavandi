// La dirección nueva del pedido (openspec/changes/direcciones): se escribe o se marca en el mapa. La abre "Agregar otra
// dirección" en el paso de la dirección, para la recogida o para la entrega (parámetro "para").
//
// - Escrita (direcciones-E01 a E03): calle, número, número interior opcional, colonia, municipio y referencias
//   opcionales (DD-135, punto 6). El servidor la convierte en un punto una sola vez, al guardarla (ADR-0009, decisión
//   4); la app no manda punto. Mientras la persona escribe la calle, la app ofrece sugerencias del territorio en una
//   lista bajo ella, como las apps de viajes y de mapas; elegir una llena todos los campos, y al guardar viaja el lugar
//   elegido para que el servidor use su punto sin geocodificar, si la calle no cambió (C-292; direcciones-E21 a E23,
//   src/direcciones/useDireccionAsistida.ts). Si falta la colonia, el servidor lo dice y la app lo señala junto al campo. Si el
//   servidor no la encuentra, o el servicio que la busca no responde, la app lo dice y ofrece marcarla en el mapa, sin
//   perder lo escrito.
// - El municipio, en las dos formas, se elige de la lista del territorio (direcciones-E17; C-238), que la app pide una
//   vez por sesión, con la pieza Selector (decisión 29 del acta del 2026-11-20). La app manda su código. No hay campo
//   de texto libre: el servidor rechaza un municipio que no es del catálogo, y su error va junto al campo
//   (direcciones-E18). Sin lista, lo dice junto al campo y deja intentarlo de nuevo; la forma del mapa sigue sirviendo,
//   porque ahí el municipio es opcional.
// - El código postal, en las dos formas, antes de la colonia: se pide y no se exige, y son cinco números (direcciones-E20;
//   decisión 29 del acta del 2026-11-20). Con los cinco, la app pide sus colonias y las ofrece en la pieza Selector, con
//   "No aparece mi colonia" para escribirla a mano. Si la persona no había elegido municipio, el código postal pone el
//   suyo, sin esperar la colonia (C-358; direcciones-E19). Elegir una escribe su nombre en la colonia. Sin colonias para ese código postal, lo dice y la
//   colonia se escribe (direcciones-E20). La lista ayuda y no llena sola la colonia, que sigue obligatoria
//   (direcciones-E02). Si la persona cambia el código postal, la colonia que eligió de la lista anterior se quita.
// - En el mapa (direcciones-E04 y E05): el mapa nativo de cada plataforma se abre en la ubicación del teléfono y la
//   persona lo mueve bajo el pin. Cuando el pin se asienta, la app pide al servidor las señas de ese punto y llena la
//   calle, el número, la colonia, el código postal y el municipio (C-291; direcciones-E25 a E28,
//   src/direcciones/useSugerenciaDelPin.ts y captura.ts): el pin manda, así que reemplaza lo escrito antes de moverlo, y
//   respeta lo que la persona corrige después, hasta que lo vuelva a mover. Dice que lo llenó, con la atribución de los
//   datos. La colonia sigue obligatoria, y las demás señas, opcionales. Se guarda con el punto del pin, sin
//   geocodificar. En un Android sin la llave de Google Maps, el mapa es el alterno, con el mismo pin
//   (src/cercanas/mapa.ts). Sin ubicación no hay mapa: lo dice y deja escribir la dirección.
// - En las dos, "Guardar como favorita" pide su nombre, y la favorita aparece después en la lista de favoritas
//   (direcciones-E06). Sin marcarla, la dirección sirve para este pedido y no entra a la lista (direcciones-E08).
// - Al guardarla, la dirección que devolvió el servidor, con su punto, queda en el pedido en curso para la recogida o
//   para la entrega, y la app vuelve al paso de la dirección.
//
// La composición es la del tablero "Dirección nueva" de la Propuesta 5 corregida (C-233) y las imágenes
// a08-direccion-nueva y a08-direccion-mapa de la Propuesta 04, con el código postal que agregó C-238 y las señas
// sugeridas desde el pin que pidió C-291, y las sugerencias de la calle que pidió C-292.
//
// Si no se guardó, lo dice junto al botón, que está fijo abajo: el mensaje de la falla o, si el servidor rechazó campos,
// cuáles revisar. Y como pidió Arthur (C-295), la pantalla se desplaza al primer campo con error, en el orden del
// formulario, y lo enfoca si es de texto; si es una lista, como el municipio, solo lo trae a la vista. El error de cada
// campo sigue junto a él.
//
// Sin conexión o con el servidor caído, sin escenario propio: los mensajes generales de la app.
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type ScrollView, type TextInput } from 'react-native';

import type { Punto } from '../../src/cercanas/api';
import {
  guardarDireccion,
  type DireccionNueva,
  type FallaDelAlta,
  type SenasDeLaDireccion,
  type SugerenciaDeDireccion,
} from '../../src/direcciones/api';
import { AvisoDeLaSugerencia } from '../../src/direcciones/AvisoDeLaSugerencia';
import {
  CAPTURA_INICIAL,
  llenarConLaSugerencia,
  olvidarLoEscrito,
  SIN_SENAS,
  type Captura,
  type SenasEscritas,
} from '../../src/direcciones/captura';
import { CampoDeLaColonia, CampoDelMunicipio } from '../../src/direcciones/CamposDelTerritorio';
import { ListaDeSugerencias } from '../../src/direcciones/ListaDeSugerencias';
import { MapaParaMarcar } from '../../src/direcciones/MapaParaMarcar';
import {
  mensajeDelAlta,
  ofreceElMapa,
  resumenDeLosErrores,
  TEXTOS_DE_DIRECCIONES,
} from '../../src/direcciones/textos';
import { useDireccionAsistida } from '../../src/direcciones/useDireccionAsistida';
import { usePuntoDeInicio } from '../../src/direcciones/usePuntoDeInicio';
import { useSugerenciaDelPin } from '../../src/direcciones/useSugerenciaDelPin';
import { useRegresar } from '../../src/navegacion/regresar';
import { agregarDireccion, usePedidoEnCurso, type ParaQueEsLaDireccion } from '../../src/pedido/pedidoEnCurso';
import { RUTA_DE_LA_DIRECCION } from '../../src/pedido/rutas';
import { Boton } from '../../src/piezas/Boton';
import { CampoDeTexto } from '../../src/piezas/CampoDeTexto';
import { Interruptor } from '../../src/piezas/Interruptor';
import { MensajeDeError } from '../../src/piezas/MensajeDeError';
import { Pantalla } from '../../src/piezas/Pantalla';
import { Pestanas } from '../../src/piezas/Pestanas';
import { TARJETA } from '../../src/piezas/tarjeta';
import { useSesion } from '../../src/sesion/ProveedorDeSesion';
import { letra } from '../../src/tema/letra';
import { color, espaciado, tipografia } from '../../src/tema/theme';

type Forma = 'escrita' | 'mapa';

const FORMAS = [
  { clave: 'escrita', texto: TEXTOS_DE_DIRECCIONES.escribirla },
  { clave: 'mapa', texto: TEXTOS_DE_DIRECCIONES.enElMapa },
] as const;

// Los campos que la pantalla muestra, con el municipio y el nombre de la favorita: el error de cualquiera de ellos va
// junto a él, no arriba del botón.
const CAMPOS_VISIBLES = [...Object.keys(SIN_SENAS), 'municipio', 'alias'];

// Los campos en el orden en que se ven, para llevar la vista al primero con error (C-295).
const ORDEN_DE_LOS_CAMPOS = [
  'calle',
  'numero_exterior',
  'numero_interior',
  'codigo_postal',
  'colonia',
  'municipio',
  'referencias',
  'alias',
] as const;
type CampoDelFormulario = (typeof ORDEN_DE_LOS_CAMPOS)[number];

// Lo que queda arriba del campo al llevarlo a la vista, para que se vea su etiqueta.
const AIRE_ARRIBA_DEL_CAMPO = espaciado[4];

type CampoDeTextoNativo = ComponentRef<typeof TextInput>;

// Los campos de texto de la dirección nueva, para enfocar el primero con error (C-295). El municipio es una lista y no
// se enfoca; la colonia, solo cuando se escribe.
function useCamposDeTexto() {
  return {
    calle: useRef<CampoDeTextoNativo>(null),
    numero_exterior: useRef<CampoDeTextoNativo>(null),
    numero_interior: useRef<CampoDeTextoNativo>(null),
    codigo_postal: useRef<CampoDeTextoNativo>(null),
    colonia: useRef<CampoDeTextoNativo>(null),
    referencias: useRef<CampoDeTextoNativo>(null),
    alias: useRef<CampoDeTextoNativo>(null),
  };
}

// La etiqueta de cada seña en cada forma: en el mapa, solo la colonia es obligatoria (direcciones-E04).
const ETIQUETAS: Record<Forma, Record<keyof SenasDeLaDireccion, string>> = {
  escrita: {
    calle: TEXTOS_DE_DIRECCIONES.calle,
    numero_exterior: TEXTOS_DE_DIRECCIONES.numero,
    numero_interior: TEXTOS_DE_DIRECCIONES.numeroInterior,
    codigo_postal: TEXTOS_DE_DIRECCIONES.codigoPostal,
    colonia: TEXTOS_DE_DIRECCIONES.colonia,
    municipio: TEXTOS_DE_DIRECCIONES.municipio,
    referencias: TEXTOS_DE_DIRECCIONES.referencias,
  },
  mapa: {
    calle: TEXTOS_DE_DIRECCIONES.calleEnElMapa,
    numero_exterior: TEXTOS_DE_DIRECCIONES.numeroEnElMapa,
    numero_interior: TEXTOS_DE_DIRECCIONES.numeroInterior,
    codigo_postal: TEXTOS_DE_DIRECCIONES.codigoPostal,
    colonia: TEXTOS_DE_DIRECCIONES.colonia,
    municipio: TEXTOS_DE_DIRECCIONES.municipioEnElMapa,
    referencias: TEXTOS_DE_DIRECCIONES.referencias,
  },
};

export default function PantallaDeDireccionNueva() {
  const { token } = useSesion();
  const pedido = usePedidoEnCurso();
  const regresar = useRegresar(RUTA_DE_LA_DIRECCION);
  const { para: paraDelEnlace } = useLocalSearchParams<{ para?: string }>();
  const para: ParaQueEsLaDireccion = paraDelEnlace === 'entrega' ? 'entrega' : 'recogida';

  const [forma, setForma] = useState<Forma>('escrita');
  // Las señas, el municipio y la colonia, en un solo estado: la sugerencia del pin los llena sin pisar lo que escribió
  // la persona (src/direcciones/captura.ts).
  const [captura, setCaptura] = useState<Captura>(CAPTURA_INICIAL);
  const { senas, municipio } = captura;
  const [esFavorita, setEsFavorita] = useState(false);
  const [alias, setAlias] = useState('');
  const [falla, setFalla] = useState<FallaDelAlta | null>(null);
  const [guardando, setGuardando] = useState(false);
  // La ubicación se lee la primera vez que se abre el mapa, no antes.
  const [mapaAbierto, setMapaAbierto] = useState(false);
  const inicio = usePuntoDeInicio(mapaAbierto);
  // El punto bajo el pin, si la persona ya movió el mapa; si no, el de inicio.
  const [pinMovido, setPinMovido] = useState<Punto | null>(null);
  // Para llevar la vista al primer campo con error (C-295): el desplazamiento de la pantalla, dónde empiezan los campos,
  // dónde está cada uno dentro de ellos y sus campos de texto.
  const desplazamiento = useRef<ComponentRef<typeof ScrollView>>(null);
  const inicioDeLosCampos = useRef(0);
  const posiciones = useRef<Partial<Record<CampoDelFormulario, number>>>({});
  const camposDeTexto = useCamposDeTexto();
  const pin = pinMovido ?? (inicio.fase === 'listo' ? inicio.punto : null);
  // Las señas del pin llenan lo que la persona no escribió (direcciones-E25 y E28), solo en la forma del mapa.
  const aplicarLaSugerencia = useCallback(
    (sugerencia: SugerenciaDeDireccion) => setCaptura((anterior) => llenarConLaSugerencia(anterior, sugerencia)),
    [],
  );
  const sugerenciaDelPin = useSugerenciaDelPin(forma === 'mapa' ? pin : null, aplicarLaSugerencia);
  // La ayuda para escribirla: las sugerencias bajo la calle, solo en "Escribirla" (direcciones-E21), y las colonias y el
  // municipio del código postal, en las dos formas.
  const asistida = useDireccionAsistida(captura, setCaptura, {
    etiquetaDelMunicipio: ETIQUETAS[forma].municipio,
    conSugerencias: forma === 'escrita',
    lavanderia: pedido?.lavanderia.id_publico,
  });

  if (!pedido) {
    return <Redirect href="/inicio" />;
  }

  // En el mapa, sin punto no hay qué guardar.
  const sePuedeGuardar = forma === 'escrita' || pin !== null;
  const errores = falla?.motivo === 'invalido' ? falla.errores : {};

  // Al pasar al mapa, el pin manda: su sugerencia reemplaza lo escrito (direcciones-E28).
  function cambiarForma(siguiente: Forma) {
    setForma(siguiente);
    setFalla(null);
    if (siguiente === 'mapa') {
      setMapaAbierto(true);
      setCaptura(olvidarLoEscrito);
    }
  }

  // Mover el pin olvida lo que la persona corrigió: la sugerencia del punto nuevo llena todo (direcciones-E28).
  function moverElPin(punto: Punto) {
    setPinMovido(punto);
    setCaptura(olvidarLoEscrito);
  }

  // Lleva la vista al primer campo con error, en el orden del formulario, y lo enfoca si es de texto (C-295).
  function irAlPrimerError(errores: Record<string, string[]>) {
    const primero = ORDEN_DE_LOS_CAMPOS.find((nombre) => (errores[nombre]?.length ?? 0) > 0);
    if (!primero) {
      return;
    }
    const y = inicioDeLosCampos.current + (posiciones.current[primero] ?? 0) - AIRE_ARRIBA_DEL_CAMPO;
    desplazamiento.current?.scrollTo({ y: Math.max(0, y), animated: true });
    if (primero !== 'municipio') {
      camposDeTexto[primero].current?.focus();
    }
  }

  // El campo dentro de los campos, con su lugar anotado para llevar la vista a él.
  function conSuLugar(nombre: CampoDelFormulario, contenido: ReactNode) {
    return (
      <View
        testID={`lugar-${nombre}`}
        onLayout={({ nativeEvent }) => {
          posiciones.current[nombre] = nativeEvent.layout.y;
        }}
      >
        {contenido}
      </View>
    );
  }

  function campo(nombre: keyof SenasEscritas, multilinea = false) {
    return (
      <CampoDeTexto
        referencia={camposDeTexto[nombre]}
        nombre={nombre}
        etiqueta={ETIQUETAS[forma][nombre]}
        valor={senas[nombre]}
        alCambiar={(texto) => asistida.escribir(nombre, texto)}
        error={errores[nombre]?.[0]}
        multilinea={multilinea}
      />
    );
  }

  function nuevaDireccion(): DireccionNueva | null {
    const favorita = { es_favorita: esFavorita, alias };
    const todas = { ...senas, municipio: municipio?.codigo ?? '' };
    if (forma === 'escrita') {
      // El lugar elegido de las sugerencias, si la calle sigue como quedó (direcciones-E22).
      const lugar = captura.lugar ? { id_lugar: captura.lugar.id_lugar, sesion: captura.lugar.sesion } : undefined;
      return { origen: 'escrita', ...todas, ...favorita, ...(lugar ? { lugar } : {}) };
    }
    return pin ? { origen: 'mapa', latitud: pin.latitud, longitud: pin.longitud, ...todas, ...favorita } : null;
  }

  async function guardar() {
    const nueva = nuevaDireccion();
    if (!token || guardando || !nueva) {
      return;
    }
    setGuardando(true);
    setFalla(null);
    const resultado = await guardarDireccion(token, nueva);
    setGuardando(false);
    if (!resultado.ok) {
      setFalla(resultado);
      if (resultado.motivo === 'invalido') {
        irAlPrimerError(resultado.errores);
      }
      return;
    }
    agregarDireccion(resultado.datos, para);
    regresar();
  }

  return (
    <Pantalla
      desplazable
      desplazamiento={desplazamiento}
      encabezado={{ titulo: TEXTOS_DE_DIRECCIONES.tituloDeLaNueva, alRegresar: regresar }}
      acciones={
        sePuedeGuardar ? (
          <>
            {/* Junto al botón, que está fijo abajo: los errores de cada campo pueden quedar fuera de la vista. */}
            {falla ? (
              <MensajeDeError texto={mensajeDelAlta(falla, CAMPOS_VISIBLES) ?? resumenDeLosErrores(errores)} />
            ) : null}
            {falla && forma === 'escrita' && ofreceElMapa(falla) ? (
              <Boton variante="secundario" onPress={() => cambiarForma('mapa')}>
                {TEXTOS_DE_DIRECCIONES.marcarlaEnElMapa}
              </Boton>
            ) : null}
            <Boton onPress={guardar} ocupado={guardando}>
              {TEXTOS_DE_DIRECCIONES.guardar}
            </Boton>
          </>
        ) : undefined
      }
    >
      <Pestanas pestanas={FORMAS} elegida={forma} alElegir={cambiarForma} />
      {forma === 'mapa' ? <ElMapa inicio={inicio} alMover={moverElPin} /> : null}
      {forma === 'mapa' ? (
        <AvisoDeLaSugerencia
          buscando={sugerenciaDelPin.buscando}
          sugerida={captura.sugerida}
          textoAlBuscar={TEXTOS_DE_DIRECCIONES.buscandoLaDireccionDelPin}
        />
      ) : null}
      <View
        style={estilos.campos}
        testID="campos-de-la-direccion"
        onLayout={({ nativeEvent }) => {
          inicioDeLosCampos.current = nativeEvent.layout.y;
        }}
      >
        {conSuLugar('calle', campo('calle'))}
        {forma === 'escrita' ? (
          <>
            <ListaDeSugerencias
              lugares={asistida.lugares}
              fuente={asistida.fuente}
              alElegir={asistida.elegirSugerencia}
            />
            <AvisoDeLaSugerencia
              buscando={asistida.eligiendo}
              sugerida={captura.sugerida}
              textoAlBuscar={TEXTOS_DE_DIRECCIONES.buscandoLaDireccionElegida}
            />
          </>
        ) : null}
        {conSuLugar('numero_exterior', campo('numero_exterior'))}
        {conSuLugar('numero_interior', campo('numero_interior'))}
        {conSuLugar(
          'codigo_postal',
          <CampoDeTexto
            referencia={camposDeTexto.codigo_postal}
            nombre="codigo_postal"
            tipo="codigo-postal"
            etiqueta={ETIQUETAS[forma].codigo_postal}
            valor={senas.codigo_postal}
            alCambiar={asistida.escribirElCodigoPostal}
            error={errores.codigo_postal?.[0]}
          />,
        )}
        {conSuLugar(
          'colonia',
          <CampoDeLaColonia
            referencia={camposDeTexto.colonia}
            nombre="colonia"
            etiqueta={ETIQUETAS[forma].colonia}
            asistida={asistida}
            error={errores.colonia?.[0]}
          />,
        )}
        {conSuLugar(
          'municipio',
          <CampoDelMunicipio
            nombre="municipio"
            etiqueta={ETIQUETAS[forma].municipio}
            asistida={asistida}
            error={errores.municipio?.[0]}
            sinLista={
              forma === 'escrita'
                ? TEXTOS_DE_DIRECCIONES.municipiosNoDisponibles
                : TEXTOS_DE_DIRECCIONES.municipiosNoDisponiblesEnElMapa
            }
          />,
        )}
        {conSuLugar('referencias', campo('referencias', true))}
        <Interruptor
          etiqueta={TEXTOS_DE_DIRECCIONES.guardarComoFavorita}
          valor={esFavorita}
          alCambiar={setEsFavorita}
        />
        {esFavorita
          ? conSuLugar(
              'alias',
              <CampoDeTexto
                referencia={camposDeTexto.alias}
                nombre="alias"
                etiqueta={TEXTOS_DE_DIRECCIONES.nombreDeLaFavorita}
                valor={alias}
                alCambiar={setAlias}
                error={errores.alias?.[0]}
              />,
            )
          : null}
      </View>
    </Pantalla>
  );
}

// El mapa con su instrucción, o lo que se ve mientras se busca la ubicación, o sin ella.
function ElMapa({ inicio, alMover }: { inicio: ReturnType<typeof usePuntoDeInicio>; alMover: (punto: Punto) => void }) {
  switch (inicio.fase) {
    case 'cargando':
      return (
        <View style={estilos.aviso}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{TEXTOS_DE_DIRECCIONES.buscandoTuUbicacion}</Text>
        </View>
      );
    case 'sin-ubicacion':
      return (
        <View style={estilos.aviso}>
          <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{TEXTOS_DE_DIRECCIONES.sinUbicacionParaElMapa}</Text>
        </View>
      );
    case 'listo':
      return (
        <View style={estilos.mapa}>
          <MapaParaMarcar centro={inicio.punto} alMover={alMover} />
          <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{TEXTOS_DE_DIRECCIONES.instruccionDelMapa}</Text>
        </View>
      );
  }
}

const estilos = StyleSheet.create({
  campos: {
    gap: espaciado[4],
    padding: espaciado[4],
    ...TARJETA,
  },
  mapa: {
    gap: espaciado[2],
  },
  aviso: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  texto: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
});
