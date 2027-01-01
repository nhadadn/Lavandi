// Las secciones del tablero del inicio (design.md del cambio administracion-en-la-app, sección 5, "El tablero del
// inicio", paso 4, y "Las piezas nuevas"; tarea 24.12; administracion-app-E03), como el .mosaico de P7-01 a P7-05 de la
// Propuesta 7 (C-249):
//
// - cada grupo con su título (TituloDeSeccion), en el orden que recibe: "Gestión" y "Estado del negocio";
// - sus secciones en dos columnas, en su orden, cada una una tarjeta solo de texto de al menos 76 con "›", que se toca
//   toda y abre su pantalla dentro de la app;
// - un renglón de estado solo donde administracion-app-E03 pide un conteo, con el punto y su texto en su color, nunca
//   un número suelto ("2 por dar de alta", "9 activos"); el lector de pantalla lee la tarjeta con su renglón
//   ("Repartidores: 2 pendientes de alta"). Sin renglón, la tarjeta se lee con el nombre de su sección.
//
// No consulta ni cuenta nada: los renglones llegan ya escritos (app/administracion/index.tsx). Se arma con Pressable y
// los tokens, sin librería ni íconos (ADR-0013; ADR-0022, alternativa 5); la flecha es el carácter "›", como la de
// FilaDeLavanderia. Las medidas de la maqueta que tokens.json no tiene van con la más cercana (design.md, sección 5, «Lo
// que se decide aquí», punto 14): el alto de 76, sesenta y cuatro más doce, exacto; los rellenos de 10, 6 y 14 de la
// .mos, que empatan, a 12, 8 y 16, los mismos de la tarjeta de cifra; ocho entre las tarjetas, como la maqueta; los 6
// entre el texto y la flecha y entre el punto y su texto, que empatan entre 4 y 8, a 8, como entre el giro y su texto
// del encabezado; el punto de 8; y los 2 entre el nombre y el renglón, que empatan entre 0 y 4, juntos.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TituloDeSeccion } from '../../piezas/TituloDeSeccion';
import { escalaDeTitular, letra } from '../../tema/letra';
import { TARJETA } from '../../piezas/tarjeta';
import { color, espaciado, radio, tipografia } from '../../tema/theme';
import type { Seccion } from '../rutas';
import { TEXTOS_DE_LA_ADMINISTRACION } from '../textos';

/** El renglón de estado de una tarjeta: su texto, su color y cómo lee la tarjeta el lector de pantalla. */
export interface RenglonDeEstado {
  /** "2 por dar de alta". */
  texto: string;
  /** Un color de estado de theme.ts, tal cual. */
  tono: string;
  /** "Repartidores: 2 pendientes de alta". */
  paraLeer: string;
}

export interface GrupoDeSecciones {
  titulo: string;
  secciones: readonly Seccion[];
}

interface Propiedades {
  grupos: readonly GrupoDeSecciones[];
  /** Los renglones de estado, solo de las secciones que llevan uno. */
  renglones: Partial<Record<Seccion, RenglonDeEstado>>;
  alAbrir: (seccion: Seccion) => void;
}

/** El alto mínimo de cada tarjeta: 76, como la .mos. */
const ALTO_MINIMO = espaciado[8] + espaciado[3];

/** El lado del punto del renglón de estado: 8, como el .punto. */
const LADO_DEL_PUNTO = espaciado[2];

export function MosaicoDeSecciones({ grupos, renglones, alAbrir }: Propiedades) {
  return (
    <>
      {grupos.map(({ titulo, secciones }) => (
        <View key={titulo} style={estilos.grupo} testID={`grupo-${titulo}`}>
          <TituloDeSeccion>{titulo}</TituloDeSeccion>
          <View style={estilos.mosaico}>
            {deDosEnDos(secciones).map((par) => (
              <View key={par.join('-')} style={estilos.renglon}>
                {par.map((seccion) => (
                  <Tarjeta
                    key={seccion}
                    seccion={seccion}
                    renglon={renglones[seccion]}
                    alTocar={() => alAbrir(seccion)}
                  />
                ))}
                {/* Con un número impar, la última va sola en su columna, de media anchura. */}
                {par.length === 1 ? <View style={[estilos.tarjeta, estilos.hueco]} testID="hueco" /> : null}
              </View>
            ))}
          </View>
        </View>
      ))}
    </>
  );
}

/** Las secciones de dos en dos, en su orden: cada par es un renglón del mosaico. */
function deDosEnDos(secciones: readonly Seccion[]): Seccion[][] {
  const pares: Seccion[][] = [];
  for (let indice = 0; indice < secciones.length; indice += 2) {
    pares.push(secciones.slice(indice, indice + 2));
  }
  return pares;
}

function Tarjeta({
  seccion,
  renglon,
  alTocar,
}: {
  seccion: Seccion;
  renglon: RenglonDeEstado | undefined;
  alTocar: () => void;
}) {
  const nombre = TEXTOS_DE_LA_ADMINISTRACION.secciones[seccion];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={renglon?.paraLeer ?? nombre}
      onPress={alTocar}
      testID={`seccion-${seccion}`}
      style={({ pressed }) => [estilos.tarjeta, estilos.conBorde, pressed && estilos.presionada]}
    >
      <View style={estilos.textos}>
        <Text style={[estilos.nombre, letra('titulares', 'fuerte')]}>{nombre}</Text>
        {renglon ? (
          <View style={estilos.estado} testID={`renglon-de-estado-${seccion}`}>
            <View style={[estilos.punto, { backgroundColor: renglon.tono }]} />
            <Text style={[estilos.textoDelEstado, { color: renglon.tono }, letra('cuerpo', 'semifuerte')]}>
              {renglon.texto}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={estilos.flecha} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        ›
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    gap: espaciado[2],
  },
  mosaico: {
    gap: espaciado[2],
  },
  renglon: {
    flexDirection: 'row',
    gap: espaciado[2],
  },
  tarjeta: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  // Lo mismo que ocupan los márgenes y el borde de una tarjeta: sin esto, la que va sola sale más ancha que su columna.
  hueco: {
    paddingLeft: espaciado[4] + TARJETA.borderWidth,
    paddingRight: espaciado[2] + TARJETA.borderWidth,
  },
  conBorde: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
    minHeight: ALTO_MINIMO,
    paddingVertical: espaciado[3],
    paddingLeft: espaciado[4],
    paddingRight: espaciado[2],
    ...TARJETA,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  nombre: {
    color: color.semantico.texto,
    ...escalaDeTitular(tipografia.escala.cuerpo),
  },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  punto: {
    width: LADO_DEL_PUNTO,
    height: LADO_DEL_PUNTO,
    borderRadius: radio.pildora,
  },
  textoDelEstado: {
    flexShrink: 1,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  // Del alto de su letra, como la .chev (24px/1).
  flecha: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.titulo,
    lineHeight: tipografia.escala.titulo,
  },
});
