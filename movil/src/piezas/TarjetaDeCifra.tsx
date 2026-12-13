// La tarjeta de una cifra (design.md del cambio administracion-en-la-app, sección 5, "Las piezas nuevas";
// administracion-app-E64 y E70 a E72): la .kpi de P7-01 a P7-05 de la Propuesta 7 de la administración (C-249), y las de
// la ficha de la lavandería de P7-07 (administracion-app-E77) y del global de Comisiones (administracion-app-E81). No es
// TarjetaDeCifras, que es una lista de renglones.
//
// - Arriba, la etiqueta y, a su derecha, la marca de lo que espera una DD, si la lleva, y "›" si abre algo, en una
//   cabecera del mismo alto con "›", con la marca o sin nada, como la .kpi-cab de P7-01: así la cifra, el esqueleto y el
//   mensaje de error de dos tarjetas de un renglón empiezan a la misma altura, y al llegar la cifra no salta nada.
//   Debajo, la cifra grande y el detalle, o lo que va en su renglón (el semáforo y el lugar de la Calificación de P7-07);
//   después, lo que lleva dentro (ComparacionDePeriodos, un botón); al fondo, el pie, para que dos tarjetas medias de un
//   renglón lo pongan a la misma altura.
// - Dos anchos: la media llena la mitad de un renglón de dos; la ancha, el renglón, con la cifra en un renglón que se
//   encoge si no cabe (numberOfLines 1 con adjustsFontSizeToFit).
// - Cuatro estados: con cifra; cargando, con un Esqueleto en el lugar de la cifra y su texto para el lector de pantalla;
//   error, con su mensaje en el color de error e "Intentar de nuevo"; y cifra vieja, que deja la cifra y pone en el lugar
//   del pie desde cuándo no se pone al día, en ámbar. Cargando y con error no lleva "›" ni se toca (P7-02 y P7-03).
// - Con "›", se toca toda: un enlace de al menos 112 de alto que se anuncia con la cifra y el detalle y dice adónde
//   lleva. Lo que lleva dentro y lo que va en el renglón del detalle no se leen aparte, como la .comp aria-hidden de
//   P7-01: sus cifras van en el anuncio de la tarjeta. Sin "›", no se toca: la cifra, el detalle y la etiqueta se leen en
//   un solo anuncio, y lo que lleva dentro, como un botón, se lee y se toca aparte.
// - Con la marca o con algo en el renglón del detalle, el anuncio llega escrito: el tipo lo exige, porque "etiqueta:
//   cifra. detalle" no dice lo que espera la marca ni lo que dice ese renglón.
// - La flecha es el carácter "›", como la de FilaDeLavanderia: la app no tiene una librería de íconos.
//
// No trae cifras ni textos propios: la cifra, ya escrita, y cada texto, también los de sus estados, llegan por
// propiedades. Lo que espera una DD llega como hijo (MarcaPorConfirmar): las piezas no importan nada del módulo de la
// administración. No es uno de los seis componentes del design system: se arma con las vistas de React Native y los
// tokens, sin librería (ADR-0013; ADR-0022, alternativa 5).
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Enlace } from './Enlace';
import { Esqueleto, type BloqueDelEsqueleto } from './Esqueleto';
import { MensajeDeError } from './MensajeDeError';
import { escalaDeTitular, letra } from '../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../tema/theme';

/** media: la mitad de un renglón de dos; ancha: todo el renglón. */
export type AnchoDeLaTarjeta = 'media' | 'ancha';

/** En qué va la cifra de la tarjeta. */
export type EstadoDeLaCifra =
  /** La cifra de la última respuesta. */
  | { tipo: 'con-cifra' }
  /** Mientras llega: el esqueleto y su texto para el lector de pantalla. */
  | { tipo: 'cargando'; paraLeer: string }
  /** Si falló: el mensaje y el enlace que vuelve a pedirla. */
  | { tipo: 'error'; mensaje: string; intentarDeNuevo: string; alIntentarDeNuevo: () => void }
  /** Si la última consulta falló pero hay una anterior: la cifra anterior y desde cuándo no se pone al día. */
  | { tipo: 'vieja'; aviso: string };

interface LoDeLaTarjeta {
  /** Lo que cuenta la tarjeta, arriba: "Pedidos activos". */
  etiqueta: string;
  ancho?: AnchoDeLaTarjeta;
  /** La cifra, ya escrita: "9", "$7,750.00". Sin ella, la tarjeta va sin cifra, como la de usuarios activos. */
  cifra?: string;
  /** Lo que sigue a la cifra en el mismo renglón, en la letra de cuerpo: "de 5". */
  unidad?: string;
  /** La cifra es una palabra, como "Propio": va en la letra de título, menor que la de las cifras (P7-07). */
  cifraEnPalabra?: boolean;
  /** Lo que dice la cifra, debajo: "Ahora, en todas las plazas". */
  detalle?: string;
  /** La nota del fondo: "Se pone al día cada 30 s". Con la cifra vieja, en su lugar va el aviso. */
  pie?: string;
  /** Lo que abre al tocarla: con él lleva "›" y se toca toda; sin él, no se toca. */
  abre?: {
    /** Adónde lleva, para el lector de pantalla: "Abre el monitoreo". */
    destino: string;
    alTocar: () => void;
  };
  /**
   * Lo que va bajo el detalle: ComparacionDePeriodos, un botón. Con "›" no se lee aparte: sus cifras van en el anuncio.
   */
  children?: ReactNode;
  estado?: EstadoDeLaCifra;
  testID?: string;
}

/**
 * Lo que lee el lector de pantalla, si no basta "etiqueta: cifra. detalle": el que lleva cada cifra de lo que va dentro
 * ("Pedidos de noviembre 2026, hasta hoy: 31. Octubre 2026: 24.") o lo que espera la marca. Con la marca o con algo en
 * el renglón del detalle es obligatorio: sin él, el lector de pantalla no diría "Por confirmar · DD-NNN" ni el semáforo.
 */
type ElAnuncio =
  | { marca?: undefined; enLugarDelDetalle?: undefined; anuncio?: string }
  | {
      /** La marca de lo que espera una DD, a la derecha de la etiqueta. */
      marca?: ReactNode;
      /**
       * Lo que va en el renglón del detalle, en lugar de él, en fila: el semáforo y "lugar 1" de la Calificación de
       * P7-07, que van en la .kpi-sub, junto a la cifra. Con él, el detalle no va.
       */
      enLugarDelDetalle?: ReactNode;
      anuncio: string;
    };

type Propiedades = LoDeLaTarjeta & ElAnuncio;

/** El alto de la cabecera: 30, el de la .kpi-cab de P7-01, el mismo con "›", con la marca o sin nada, en cada estado. */
export const ALTO_DE_LA_CABECERA = tipografia.escala.titulo_mayor;

/** El alto mínimo de la tarjeta media y de la que se toca: 112, como la .kpi de P7-01. */
export const ALTO_MINIMO_DE_LA_TARJETA = espaciado[8] + espaciado[7];

// Los bloques del esqueleto de P7-02, cada uno del alto de la letra cuyo lugar guarda: en la media, la cifra, el detalle
// y lo que lleva dentro; en la ancha, la cifra y el detalle.
const BLOQUES_DEL_ESQUELETO: Record<AnchoDeLaTarjeta, readonly BloqueDelEsqueleto[]> = {
  media: [
    { ancho: '60%', alto: tipografia.escala.titulo_mayor },
    { ancho: '86%', alto: tipografia.escala.menor },
    { ancho: '52%', alto: tipografia.escala.menor },
  ],
  ancha: [
    { ancho: '40%', alto: tipografia.escala.titulo_mayor },
    { ancho: '62%', alto: tipografia.escala.menor },
  ],
};

export function TarjetaDeCifra({
  etiqueta,
  ancho = 'media',
  cifra,
  unidad,
  cifraEnPalabra = false,
  detalle,
  enLugarDelDetalle,
  pie,
  anuncio,
  abre,
  marca,
  children,
  estado = { tipo: 'con-cifra' },
  testID = 'tarjeta-de-cifra',
}: Propiedades) {
  // Cargando y con error no se toca: no hay cifra que abrir (P7-02 y P7-03).
  const seToca = abre !== undefined && (estado.tipo === 'con-cifra' || estado.tipo === 'vieja');
  const aviso = estado.tipo === 'vieja' ? estado.aviso : undefined;
  // "Pedidos activos: 9. Ahora, en todas las plazas"; sin cifra, la etiqueta y el detalle.
  const laCifra = cifra === undefined ? null : [cifra, unidad].filter(Boolean).join(' ');
  const resumen =
    anuncio ?? [laCifra === null ? etiqueta : `${etiqueta}: ${laCifra}`, detalle].filter(Boolean).join('. ');

  const estiloDeLaTarjeta = [
    estilos.tarjeta,
    ancho === 'media' ? estilos.media : estilos.ancha,
    ancho === 'media' || seToca ? estilos.altoMinimo : null,
  ];

  const cabecera = (
    <View style={estilos.cabecera} testID={`${testID}-cabecera`}>
      <Text style={[estilos.etiqueta, letra('cuerpo', 'semifuerte')]}>{etiqueta}</Text>
      {marca ? (
        <View style={estilos.marca} testID={`${testID}-marca`}>
          {marca}
        </View>
      ) : null}
      {seToca ? (
        <Text style={estilos.flecha} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          ›
        </Text>
      ) : null}
    </View>
  );

  const cifraYDetalle = (
    <>
      {cifra === undefined ? null : (
        <Text
          testID={`${testID}-cifra`}
          numberOfLines={ancho === 'ancha' ? 1 : undefined}
          adjustsFontSizeToFit={ancho === 'ancha' ? true : undefined}
          style={[estilos.cifra, letra('titulares', 'fuerte'), cifraEnPalabra ? estilos.palabra : estilos.numero]}
        >
          {cifra}
          {unidad ? (
            <>
              {' '}
              <Text style={estilos.unidad}>{unidad}</Text>
            </>
          ) : null}
        </Text>
      )}
      {enLugarDelDetalle ? (
        // Lo dice el anuncio, que con él es obligatorio: no se lee aparte.
        <View
          style={estilos.enFila}
          testID={`${testID}-en-lugar-del-detalle`}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {enLugarDelDetalle}
        </View>
      ) : detalle ? (
        <Text style={[estilos.detalle, letra('cuerpo', 'regular'), cifra === undefined ? estilos.sinCifra : null]}>
          {detalle}
        </Text>
      ) : null}
    </>
  );

  if (estado.tipo === 'cargando') {
    return (
      <View style={estiloDeLaTarjeta} testID={testID}>
        {cabecera}
        <View style={estilos.esqueleto}>
          <Esqueleto
            paraLeer={estado.paraLeer}
            bloques={BLOQUES_DEL_ESQUELETO[ancho]}
            testID={`${testID}-esqueleto`}
          />
        </View>
      </View>
    );
  }

  if (estado.tipo === 'error') {
    return (
      <View style={estiloDeLaTarjeta} testID={testID}>
        {cabecera}
        <View style={estilos.error}>
          <MensajeDeError texto={estado.mensaje} />
        </View>
        <View style={estilos.alFondo}>
          <Enlace texto={estado.intentarDeNuevo} alTocar={estado.alIntentarDeNuevo} />
        </View>
      </View>
    );
  }

  const nota = aviso ? (
    <Text style={[estilos.pie, estilos.aviso, letra('cuerpo', 'semifuerte')]}>{aviso}</Text>
  ) : pie ? (
    <Text style={[estilos.pie, estilos.suave, letra('cuerpo', 'regular')]}>{pie}</Text>
  ) : null;

  if (seToca) {
    // Lo que va dentro no se lee aparte, como la .comp aria-hidden de P7-01: en Android, una pieza accesible dentro del
    // enlace (la imagen de ComparacionDePeriodos) sería una segunda parada que repite las cifras del anuncio.
    return (
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={[resumen, aviso].filter(Boolean).join('. ')}
        accessibilityHint={abre.destino}
        onPress={abre.alTocar}
        testID={testID}
        style={({ pressed }) => [estiloDeLaTarjeta, pressed && estilos.presionada]}
      >
        {cabecera}
        {cifraYDetalle}
        {children ? (
          <View
            style={estilos.dentro}
            testID={`${testID}-dentro`}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {children}
          </View>
        ) : null}
        {nota}
      </Pressable>
    );
  }

  return (
    <View style={estiloDeLaTarjeta} testID={testID}>
      <View accessible accessibilityLabel={resumen}>
        {cabecera}
        {cifraYDetalle}
      </View>
      {children ? (
        <View style={estilos.dentro} testID={`${testID}-dentro`}>
          {children}
        </View>
      ) : null}
      {nota}
    </View>
  );
}

// Las medidas de la .kpi de P7-01 en la escala de tokens.json: doce arriba y abajo, dieciséis a la izquierda y ocho a la
// derecha, donde la flecha ya deja su aire; la cabecera de 30, con ocho entre sus partes; cuatro sobre la cifra; ocho
// sobre lo que lleva dentro y sobre el pie, y entre las partes del renglón del detalle.
const estilos = StyleSheet.create({
  tarjeta: {
    paddingTop: espaciado[3],
    paddingBottom: espaciado[3],
    paddingLeft: espaciado[4],
    paddingRight: espaciado[2],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
  },
  media: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  ancha: {
    alignSelf: 'stretch',
  },
  altoMinimo: {
    minHeight: ALTO_MINIMO_DE_LA_TARJETA,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaciado[2],
    minHeight: ALTO_DE_LA_CABECERA,
  },
  etiqueta: {
    flexShrink: 1,
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  marca: {
    flexShrink: 1,
  },
  // Del alto de su letra, como la .chev (24px/1): no pasa del alto de la cabecera ni depende de la letra del sistema.
  flecha: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.titulo,
    lineHeight: tipografia.escala.titulo,
  },
  // Los números tabulares, para que las cifras no bailen (design system, reglas transversales).
  cifra: {
    marginTop: espaciado[1],
    color: color.semantico.texto,
    fontVariant: ['tabular-nums'],
  },
  numero: escalaDeTitular(tipografia.escala.titulo_mayor),
  palabra: escalaDeTitular(tipografia.escala.titulo),
  // La unidad hereda la letra de la cifra, a la medida del cuerpo y sin apretar, como el "de 5" de P7-07.
  unidad: {
    fontSize: tipografia.escala.cuerpo,
    letterSpacing: tipografia.espaciado_letra.normal,
  },
  detalle: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  sinCifra: {
    marginTop: espaciado[1],
  },
  // En fila y, si no cabe, en otro renglón, como la .kpi-sub de la Calificación de P7-07.
  enFila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: espaciado[2],
  },
  dentro: {
    marginTop: espaciado[2],
    gap: espaciado[1],
  },
  pie: {
    marginTop: 'auto',
    paddingTop: espaciado[2],
    fontSize: tipografia.escala.menor,
  },
  suave: {
    color: color.semantico.texto_suave,
  },
  aviso: {
    color: color.estado.atencion,
  },
  esqueleto: {
    marginTop: espaciado[2],
  },
  error: {
    marginTop: espaciado[2],
  },
  alFondo: {
    marginTop: 'auto',
  },
});
