// La foto principal arriba de una ficha (design.md, sección 5, «Las piezas nuevas»; ADR-0022, adenda del 2026-11-26),
// con la forma de la Propuesta 07 (.hero de P7-07): en una tarjeta, la foto a todo lo ancho con "1 de N fotos" en un
// letrero y, debajo, lo que la pantalla pone (el nombre, la insignia y la plaza). La usa la ficha de la lavandería
// (administracion-app-E77), con `foto` de GET lavanderias/{id}, la primera de `fotos`, y cuántas trae `fotos`.
//
// - El letrero va en la superficie, con el texto y el borde de los tokens, tal cual, sin opacidad (NOTAS.md de la
//   Propuesta 07, falla 20).
// - Su texto concuerda con la cuenta: "1 de 3 fotos", "1 de 1 foto".
// - Mientras la foto llega, su lugar va en el color hundido. Es la imagen de la lavandería: el único color que no sale
//   de theme.ts.
// - La foto se anuncia al lector de pantalla con lo que la pantalla le da ("Foto principal de la lavandería").
// - Siempre lleva foto, y con ella `fotos` trae al menos una: `foto` es la primera de `fotos`
//   (servidor/app/Http/Resources/LavanderiaDelSocioResource.php:78). La ruta permite `foto = null`; esta pieza no tiene
//   un estado sin foto, y qué pone entonces la ficha lo decide la tarea 24.7.
// - Cada parte lleva delante el testID de la pieza ("foto-principal-letrero").
//
// No trae fotos propias: la dirección llega por propiedades, del servidor. No es uno de los seis componentes del design
// system: se arma con la imagen de React Native y los tokens (ADR-0013).
import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../tema/theme';

interface Propiedades {
  /** La dirección de la foto principal, como la da el servidor. */
  url: string;
  /** Cuántas fotos tiene, la principal incluida. */
  fotos: number;
  /** Lo que lee el lector de pantalla de la foto. */
  paraLeer: string;
  /** Lo que va bajo la foto, en la misma tarjeta. */
  children?: ReactNode;
  testID?: string;
}

// El alto de la foto, el de P7-07: 120.
const ALTO_DE_LA_FOTO = espaciado[8] + espaciado[7] + espaciado[2];

/** "1 de 3 fotos": la principal es la primera; con una sola, "1 de 1 foto". */
function letreroDe(fotos: number): string {
  return `1 de ${fotos} ${fotos === 1 ? 'foto' : 'fotos'}`;
}

export function FotoPrincipal({ url, fotos, paraLeer, children, testID = 'foto-principal' }: Propiedades) {
  return (
    <View style={estilos.tarjeta} testID={testID}>
      <View style={estilos.area} testID={`${testID}-area`}>
        <Image
          accessible
          accessibilityRole="image"
          accessibilityLabel={paraLeer}
          source={{ uri: url }}
          resizeMode="cover"
          style={estilos.foto}
        />
        <View style={estilos.letrero} testID={`${testID}-letrero`}>
          <Text style={[estilos.textoDelLetrero, letra('cuerpo', 'semifuerte')]}>{letreroDe(fotos)}</Text>
        </View>
      </View>
      {children ? <View style={estilos.debajo}>{children}</View> : null}
    </View>
  );
}

// Las medidas del .hero de P7-07: el letrero a doce de la orilla de abajo y de la derecha (diez en la maqueta), con el
// relleno de InsigniaDeEstado, cuatro arriba y abajo y doce a los lados (dos y diez en la maqueta), y lo de abajo con
// doce arriba y dieciséis a los lados y abajo, tal cual. Diez y dos no están en tokens.json.
const estilos = StyleSheet.create({
  tarjeta: {
    overflow: 'hidden',
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
  },
  area: {
    height: ALTO_DE_LA_FOTO,
    backgroundColor: color.semantico.superficie_hundida,
  },
  foto: {
    width: '100%',
    height: '100%',
  },
  letrero: {
    position: 'absolute',
    right: espaciado[3],
    bottom: espaciado[3],
    paddingHorizontal: espaciado[3],
    paddingVertical: espaciado[1],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.superficie,
  },
  textoDelLetrero: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
  debajo: {
    gap: espaciado[2],
    paddingTop: espaciado[3],
    paddingHorizontal: espaciado[4],
    paddingBottom: espaciado[4],
  },
});
