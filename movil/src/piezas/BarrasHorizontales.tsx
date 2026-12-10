// Las barras horizontales del tablero de la administración y de las pantallas que ganan su jerarquía (design.md,
// sección 5, «Las piezas nuevas»; ADR-0022, alternativa 5, y su adenda del 2026-11-26), con la forma de la Propuesta 07
// de la administración (P7-01, P7-09 y P7-10): un renglón por cosa, con su nombre, una barra de un solo color y su
// cifra. La usan "Ahora" del tablero y el monitoreo, con los pedidos activos por estado (administracion-app-E68 y E80),
// e Ingresos, con cada periodo (administracion-app-E79).
//
// - El largo de cada barra es su cifra frente a la mayor de la lista, también la de los renglones de aparte: así la de
//   aparte nunca pasa del largo de su pista (design.md, sección 5, «Lo que se decide aquí»). Una cifra en 0 no dibuja
//   barra: deja una raya, y su 0 escrito.
// - Los renglones de aparte van bajo una línea, con la barra en el neutro (borde_fuerte): el rechazado, que no va en el
//   color de error mientras DD-103 no diga qué pasa con él (P7-01 y P7-10).
// - Un renglón en curso lleva la barra sin relleno, solo con el borde del color de acción, sin borde punteado, que en
//   Android falla; y su detalle bajo su nombre ("hoy, en curso", P7-09): el periodo en curso se dice también con
//   palabras.
// - Con columnas, son las cuatro de Ingresos: el periodo, la barra, la cuenta (los pagos) y la cifra (los ingresos), con
//   sus títulos arriba y una línea entre periodos (P7-09).
// - Cada columna de cifras tiene un solo ancho, el de su cifra más ancha como la mide el teléfono, así todas las barras
//   miden sobre el mismo largo; no se encoge al ponerse al día, como TablaComparativa. Por eso, una pantalla que cambia
//   lo que mide sin dejar de mostrarla (el rango o la granularidad de Ingresos) la monta con un `key` que cambie con
//   ellos: así las columnas vuelven a medir, y una cifra más angosta no deja la pista más corta de lo necesario.
// - Se anuncia al lector de pantalla como una imagen con cada renglón y su cifra, en el orden de la vista: "Pedidos
//   activos por estado. Confirmado: 2; Aceptado: 1; …" (administracion-app-E68) y "Ingresos por día. jue. 26/11/2026:
//   $250.00, 1 pago; …" (administracion-app-E79).
// - Cada parte lleva delante el testID de la pieza ("barras-horizontales-renglon-confirmado"): en el tablero y en el
//   monitoreo conviven varias piezas, y así ninguna choca con otra.
//
// Las medidas de las maquetas que tokens.json no tiene se arman con los tokens de espaciado (design.md, sección 5, «Lo
// que se decide aquí»); cada una dice abajo la de la maqueta y la que tomó.
//
// No sustituye a GraficaDeBarras, la de columnas de los indicadores, que no cambia. No trae cifras propias: todas llegan
// por propiedades, ya escritas. No es uno de los seis componentes del design system: se arma con las vistas de React
// Native y los tokens, sin librería ni íconos (ADR-0013).
import { useState } from 'react';
import { StyleSheet, Text, View, type DimensionValue, type LayoutChangeEvent } from 'react-native';

import { letra } from '../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../tema/theme';

/** Un renglón: el nombre de la cosa, la cifra que da el largo de su barra y cómo se escribe. */
export interface RenglonDeBarras {
  clave: string;
  /** El nombre de la cosa o el periodo: "Confirmado", "jue. 26/11/2026". */
  etiqueta: string;
  /** La cifra que da el largo de la barra. */
  valor: number;
  /** La cifra como se escribe, si no es el número tal cual: un monto, "$250.00". */
  texto?: string;
  /** El periodo sigue en curso: su barra va sin relleno. */
  enCurso?: boolean;
  /** Una línea bajo el nombre, en el tono suave: "hoy, en curso". */
  detalle?: string;
}

/** Un renglón de las cuatro columnas: con la cuenta de su tercera columna. */
export interface RenglonConCuenta extends RenglonDeBarras {
  /** La cuenta de la tercera columna: los pagos del periodo. */
  cuenta: number;
  /** La cuenta como la lee el lector de pantalla, con la palabra que concuerda con ella: "1 pago", "2 pagos". */
  cuentaParaLeer: string;
}

/** Los títulos de las cuatro columnas, salvo la de la barra, que no lleva: "Periodo", "Pagos" e "Ingresos". */
export interface ColumnasDeLasBarras {
  etiqueta: string;
  cuenta: string;
  cifra: string;
}

interface Comunes {
  /** Lo que cuentan las barras: abre su anuncio. */
  titulo: string;
  testID?: string;
}

type Propiedades =
  | (Comunes & {
      renglones: readonly RenglonDeBarras[];
      /** Los que van aparte, bajo una línea y en el neutro: el rechazado. */
      aparte?: readonly RenglonDeBarras[];
      columnas?: undefined;
    })
  | (Comunes & {
      renglones: readonly RenglonConCuenta[];
      /** Con ellas, las cuatro columnas de Ingresos. */
      columnas: ColumnasDeLasBarras;
      aparte?: undefined;
    });

/** Las columnas de cifras, que miden lo que su cifra más ancha. */
type ColumnaDeCifras = 'cuenta' | 'cifra';

/** El testID de una parte, con el de la pieza delante. */
type Parte = (nombre: string) => string;

// El alto de la barra, el de P7-01 y P7-10: 12. En P7-09 mide 10, que tokens.json no tiene: va de 12, como en las otras.
const ALTO_DE_LA_BARRA = espaciado[3];

// La raya del cero y el borde de la barra sin relleno: 2, como en P7-01 y P7-09, el doble del grosor de control.
const GROSOR_DE_LA_RAYA = grosor.control * 2;

// El ancho del nombre: la mitad del renglón, como en P7-01 y P7-10 (164 de 324); en las cuatro columnas, el del periodo,
// un poco más de un tercio (112 de 324, P7-09). En un teléfono angosto o con la letra agrandada, el nombre se parte en
// renglones y la barra guarda su lugar.
const ANCHO_DEL_NOMBRE: DimensionValue = '50%';
const ANCHO_DEL_PERIODO: DimensionValue = '35%';

// El ancho mínimo de cada columna de cifras. Las maquetas ponen 26 a la cifra de P7-01, y 42 a los pagos y 70 a los
// ingresos de P7-09; aquí van 24, 40 y 72, armados con tokens.
const ANCHO_MINIMO: Record<'sola' | ColumnaDeCifras, number> = {
  sola: espaciado[5],
  cuenta: espaciado[6] + espaciado[2],
  cifra: espaciado[8] + espaciado[2],
};

export function BarrasHorizontales(propiedades: Propiedades) {
  const { testID = 'barras-horizontales' } = propiedades;
  const parte: Parte = (nombre) => `${testID}-${nombre}`;
  const [cifrasMasAnchas, setCifrasMasAnchas] = useState<Partial<Record<ColumnaDeCifras, number>>>({});
  const aparte = propiedades.aparte ?? [];
  const mayor = Math.max(0, ...[...propiedades.renglones, ...aparte].map(({ valor }) => valor));
  const conColumnas = propiedades.columnas !== undefined;

  const anchoDe = (columna: ColumnaDeCifras) =>
    Math.max(conColumnas ? ANCHO_MINIMO[columna] : ANCHO_MINIMO.sola, cifrasMasAnchas[columna] ?? 0);

  function anotarAncho(columna: ColumnaDeCifras) {
    return (evento: LayoutChangeEvent) => {
      const ancho = evento.nativeEvent.layout.width;
      setCifrasMasAnchas((anteriores) =>
        ancho > (anteriores[columna] ?? 0) ? { ...anteriores, [columna]: ancho } : anteriores,
      );
    };
  }

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={anuncioDe(propiedades)} testID={testID}>
      {propiedades.columnas === undefined ? (
        <>
          {propiedades.renglones.map((renglon) => (
            <Renglon
              key={renglon.clave}
              renglon={renglon}
              mayor={mayor}
              parte={parte}
              anchoDeLaCifra={anchoDe('cifra')}
              alMedirLaCifra={anotarAncho('cifra')}
            />
          ))}
          {aparte.length > 0 ? <View style={estilos.linea} testID={parte('linea-de-aparte')} /> : null}
          {aparte.map((renglon) => (
            <Renglon
              key={renglon.clave}
              renglon={renglon}
              mayor={mayor}
              parte={parte}
              aparte
              anchoDeLaCifra={anchoDe('cifra')}
              alMedirLaCifra={anotarAncho('cifra')}
            />
          ))}
        </>
      ) : (
        <>
          <View
            style={[estilos.renglon, estilos.titulos]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID={parte('titulos-de-las-columnas')}
          >
            <Text style={[estilos.titulo, letra('cuerpo', 'semifuerte'), { width: ANCHO_DEL_PERIODO }]}>
              {propiedades.columnas.etiqueta}
            </Text>
            <View style={estilos.sinTitulo} />
            <Text
              testID={parte('titulo-cuenta')}
              onLayout={anotarAncho('cuenta')}
              style={[estilos.titulo, estilos.cifra, letra('cuerpo', 'semifuerte'), { minWidth: anchoDe('cuenta') }]}
            >
              {propiedades.columnas.cuenta}
            </Text>
            <Text
              testID={parte('titulo-cifra')}
              onLayout={anotarAncho('cifra')}
              style={[estilos.titulo, estilos.cifra, letra('cuerpo', 'semifuerte'), { minWidth: anchoDe('cifra') }]}
            >
              {propiedades.columnas.cifra}
            </Text>
          </View>
          {propiedades.renglones.map((renglon, indice) => (
            <RenglonDeCuatroColumnas
              key={renglon.clave}
              renglon={renglon}
              mayor={mayor}
              parte={parte}
              separado={indice > 0}
              anchoDe={anchoDe}
              alMedir={anotarAncho}
            />
          ))}
        </>
      )}
    </View>
  );
}

/** La cifra como se escribe: su texto, o el número tal cual. */
function cifraDe({ valor, texto }: RenglonDeBarras): string {
  return texto ?? String(valor);
}

/** "Pedidos activos por estado. Confirmado: 2; …": lo que cuentan y cada renglón, en el orden de la vista. */
function anuncioDe(propiedades: Propiedades): string {
  const partes =
    propiedades.columnas === undefined
      ? [...propiedades.renglones, ...(propiedades.aparte ?? [])].map(
          (renglon) => `${renglon.etiqueta}: ${cifraDe(renglon)}`,
        )
      : propiedades.renglones.map(
          (renglon) => `${renglon.etiqueta}: ${cifraDe(renglon)}, ${renglon.cuentaParaLeer}`,
        );
  return partes.length > 0 ? `${propiedades.titulo}. ${partes.join('; ')}` : propiedades.titulo;
}

interface PropiedadesDeLaBarra {
  renglon: RenglonDeBarras;
  mayor: number;
  parte: Parte;
  aparte?: boolean;
}

/** La pista de un renglón con su barra, del largo de su cifra frente a la mayor; o la raya, si es 0. */
function Barra({ renglon, mayor, parte, aparte = false }: PropiedadesDeLaBarra) {
  const { clave, valor, enCurso = false } = renglon;
  const tono = aparte ? color.semantico.borde_fuerte : color.semantico.accion;
  return (
    <View style={estilos.pista} testID={parte(`pista-${clave}`)}>
      {valor > 0 && mayor > 0 ? (
        <View
          testID={parte(`barra-${clave}`)}
          style={[
            estilos.barra,
            { width: `${(valor / mayor) * 100}%` },
            enCurso ? [estilos.sinRelleno, { borderColor: tono }] : { backgroundColor: tono },
          ]}
        />
      ) : (
        <View style={estilos.raya} testID={parte(`raya-${clave}`)} />
      )}
    </View>
  );
}

interface PropiedadesDelRenglon extends PropiedadesDeLaBarra {
  anchoDeLaCifra: number;
  alMedirLaCifra: (evento: LayoutChangeEvent) => void;
}

/** Un renglón de P7-01 y P7-10: el nombre, la barra y la cifra. */
function Renglon({ renglon, mayor, parte, aparte, anchoDeLaCifra, alMedirLaCifra }: PropiedadesDelRenglon) {
  return (
    <View style={[estilos.renglon, estilos.deUnaCifra]} testID={parte(`renglon-${renglon.clave}`)}>
      <View style={{ width: ANCHO_DEL_NOMBRE }} testID={parte(`nombre-${renglon.clave}`)}>
        <Text style={[estilos.nombre, letra('cuerpo', 'regular')]}>{renglon.etiqueta}</Text>
        {renglon.detalle ? (
          <Text style={[estilos.detalle, letra('cuerpo', 'regular')]}>{renglon.detalle}</Text>
        ) : null}
      </View>
      <Barra renglon={renglon} mayor={mayor} parte={parte} aparte={aparte} />
      <Text
        testID={parte(`cifra-${renglon.clave}`)}
        onLayout={alMedirLaCifra}
        style={[estilos.cifra, estilos.cifraSola, letra('cuerpo', 'fuerte'), { minWidth: anchoDeLaCifra }]}
      >
        {cifraDe(renglon)}
      </Text>
    </View>
  );
}

interface PropiedadesDelRenglonDeCuatro {
  renglon: RenglonConCuenta;
  mayor: number;
  parte: Parte;
  separado: boolean;
  anchoDe: (columna: ColumnaDeCifras) => number;
  alMedir: (columna: ColumnaDeCifras) => (evento: LayoutChangeEvent) => void;
}

/** Un renglón de P7-09: el periodo con su detalle, la barra, la cuenta y la cifra. */
function RenglonDeCuatroColumnas({ renglon, mayor, parte, separado, anchoDe, alMedir }: PropiedadesDelRenglonDeCuatro) {
  const { clave } = renglon;
  return (
    <View
      style={[estilos.renglon, estilos.deCuatroColumnas, separado && estilos.separado]}
      testID={parte(`renglon-${clave}`)}
    >
      <View style={{ width: ANCHO_DEL_PERIODO }} testID={parte(`nombre-${clave}`)}>
        <Text style={[estilos.periodo, letra('cuerpo', 'regular')]}>{renglon.etiqueta}</Text>
        {renglon.detalle ? (
          <Text style={[estilos.detalle, letra('cuerpo', 'regular')]}>{renglon.detalle}</Text>
        ) : null}
      </View>
      <Barra renglon={renglon} mayor={mayor} parte={parte} />
      <Text
        testID={parte(`cuenta-${clave}`)}
        onLayout={alMedir('cuenta')}
        style={[estilos.cifra, estilos.cifraMenor, letra('cuerpo', 'regular'), { minWidth: anchoDe('cuenta') }]}
      >
        {String(renglon.cuenta)}
      </Text>
      <Text
        testID={parte(`cifra-${clave}`)}
        onLayout={alMedir('cifra')}
        style={[estilos.cifra, estilos.cifraMenor, letra('cuerpo', 'semifuerte'), { minWidth: anchoDe('cifra') }]}
      >
        {cifraDe(renglon)}
      </Text>
    </View>
  );
}

// Las medidas de las maquetas: renglones de al menos 28 (P7-01) y 32 (P7-09), tal cual. Las que tokens.json no tiene:
// - entre columnas, ocho, como en P7-09; P7-01 y P7-10 ponen diez;
// - entre renglones, nada: la maqueta pone dos (.bh-lista), y el alto mínimo de cada renglón ya los separa;
// - la línea de aparte, con ocho arriba y abajo, donde la maqueta pone seis (.bh-sep);
// - en las cuatro columnas, cuatro arriba y abajo en todos los periodos, donde la maqueta solo los pone al de hoy
//   (.bd-hoy): con un nombre de un renglón manda el alto mínimo y no se nota; con dos, ninguno queda pegado a su línea.
const estilos = StyleSheet.create({
  renglon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  deUnaCifra: {
    minHeight: espaciado[5] + espaciado[1],
  },
  deCuatroColumnas: {
    minHeight: espaciado[6],
    paddingVertical: espaciado[1],
  },
  separado: {
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  titulos: {
    paddingBottom: espaciado[1],
    borderBottomWidth: grosor.control,
    borderBottomColor: color.semantico.borde,
  },
  titulo: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  // El lugar de la columna de la barra en la fila de los títulos: crece como la pista.
  sinTitulo: {
    flex: 1,
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.apretado,
  },
  periodo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.apretado,
  },
  detalle: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  // La pista crece hasta llenar el renglón; la barra arranca a la izquierda.
  pista: {
    flex: 1,
    height: ALTO_DE_LA_BARRA,
    flexDirection: 'row',
  },
  barra: {
    height: ALTO_DE_LA_BARRA,
    borderTopRightRadius: radio.chico,
    borderBottomRightRadius: radio.chico,
  },
  sinRelleno: {
    backgroundColor: color.semantico.superficie,
    borderWidth: GROSOR_DE_LA_RAYA,
  },
  raya: {
    width: GROSOR_DE_LA_RAYA,
    height: ALTO_DE_LA_BARRA,
    borderRadius: GROSOR_DE_LA_RAYA / 2,
    backgroundColor: color.semantico.borde_fuerte,
  },
  linea: {
    height: grosor.control,
    marginVertical: espaciado[2],
    backgroundColor: color.semantico.borde,
  },
  // Las cifras a la derecha, con el ancho de su columna, en números tabulares para que no bailen entre renglones
  // (design system, reglas transversales).
  cifra: {
    flexShrink: 0,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  cifraSola: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  cifraMenor: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
});
