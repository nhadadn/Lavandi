// Un campo de varias fotos que solo se toman con la cámara: la persona toma una, la ve en miniatura, puede quitarla y
// tomar otra, hasta el máximo que le dan. Nunca ofrece la galería ni los archivos. Lo usa la recolección del
// repartidor, con las fotos de lo que recolecta (C-257; repartidor-E32 y E33). Cada foto se prepara en el teléfono con
// los parámetros de configuración (src/alta-lavanderias/foto.ts, ADR-0006), como en CampoDeFoto:
//
// - la cámara pide su permiso antes de abrirse; sin él, no se abre y el campo lo dice;
// - cerrar la cámara sin foto no cambia nada;
// - mientras se prepara una, los botones quedan apagados: no se prepara otra encima.
//
// Con el máximo ya no ofrece tomar otra. El error del servidor, o el de la foto en el teléfono, va al final del campo.
// No es uno de los seis componentes del design system: se arma con las piezas y los tokens (ADR-0013), como CampoDeFoto.
import { useState, type Dispatch, type SetStateAction } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { tomarFoto } from '../alta-lavanderias/foto';
import { letra } from '../tema/letra';
import { color, espaciado, radio, tipografia } from '../tema/theme';
import { Boton } from './Boton';

/** Los textos del campo, de la pantalla que lo usa. */
export interface TextosDelCampoDeFotos {
  /** La etiqueta del campo, como la de CampoDeTexto. */
  titulo: string;
  /** Cuántas fotos pide, bajo la etiqueta. */
  cuantas: string;
  /** Lo que lee el lector de pantalla de cada foto, por su lugar, desde 1. */
  laFoto: (lugar: number) => string;
  quitar: string;
  /** Lo que lee el lector de pantalla del botón Quitar de cada foto, por su lugar. */
  quitarLaFoto: (lugar: number) => string;
  tomarFoto: string;
  /** El botón de la cámara cuando ya hay al menos una foto. */
  tomarOtraFoto: string;
  sinPermisoDeLaCamara: string;
  fotoNoPreparada: string;
}

interface Propiedades {
  /** El nombre del campo en la API: une el campo con su error (`campo-<nombre>`). */
  nombre: string;
  textos: TextosDelCampoDeFotos;
  /** Las direcciones de las fotos ya preparadas, en el teléfono, en el orden en que se tomaron. */
  fotos: string[];
  /** Cuántas puede llevar: con ellas, ya no se ofrece tomar otra. */
  maximo: number;
  alCambiar: Dispatch<SetStateAction<string[]>>;
  /** El error del servidor para las fotos. */
  error?: string;
  /** Mientras el formulario se manda: no se toman ni se quitan fotos. */
  deshabilitado?: boolean;
}

// El lado de cada miniatura, con las medidas de tokens.json: caben tres por renglón en un teléfono angosto.
const LADO_DE_LA_MINIATURA = espaciado[8] + espaciado[6];

export function CampoDeFotos({ nombre, textos, fotos, maximo, alCambiar, error, deshabilitado = false }: Propiedades) {
  const [preparando, setPreparando] = useState(false);
  const [errorDeLaFoto, setErrorDeLaFoto] = useState<string | null>(null);

  async function tomar() {
    if (preparando) {
      return;
    }
    setPreparando(true);
    const resultado = await tomarFoto();
    setPreparando(false);
    if (resultado.ok) {
      setErrorDeLaFoto(null);
      // Al final, y nunca más allá del máximo.
      alCambiar((anteriores) => (anteriores.length < maximo ? [...anteriores, resultado.foto.uri] : anteriores));
    } else if (resultado.motivo === 'sin-permiso') {
      setErrorDeLaFoto(textos.sinPermisoDeLaCamara);
    } else if (resultado.motivo === 'no-se-pudo') {
      setErrorDeLaFoto(textos.fotoNoPreparada);
    }
  }

  function quitar(lugar: number) {
    alCambiar((anteriores) => anteriores.filter((_, otro) => otro !== lugar));
  }

  const aviso = errorDeLaFoto ?? error;
  const apagado = deshabilitado || preparando;

  return (
    <View style={estilos.campo} testID={`campo-${nombre}`}>
      <Text style={[estilos.etiqueta, letra('cuerpo', 'semifuerte')]}>{textos.titulo}</Text>
      <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{textos.cuantas}</Text>
      {fotos.length > 0 ? (
        <View style={estilos.miniaturas}>
          {fotos.map((foto, lugar) => (
            <View key={`${lugar}-${foto}`} testID={`foto-${lugar + 1}`} style={estilos.miniatura}>
              <Image
                accessible
                accessibilityRole="image"
                accessibilityLabel={textos.laFoto(lugar + 1)}
                source={{ uri: foto }}
                resizeMode="cover"
                style={estilos.foto}
              />
              <Boton
                variante="secundario"
                paraLeer={textos.quitarLaFoto(lugar + 1)}
                deshabilitado={apagado}
                onPress={() => quitar(lugar)}
              >
                {textos.quitar}
              </Boton>
            </View>
          ))}
        </View>
      ) : null}
      {fotos.length < maximo ? (
        <Boton variante="secundario" ocupado={preparando} deshabilitado={apagado} onPress={() => void tomar()}>
          {fotos.length === 0 ? textos.tomarFoto : textos.tomarOtraFoto}
        </Boton>
      ) : null}
      {aviso ? (
        <Text role="alert" accessibilityLiveRegion="polite" style={[estilos.aviso, letra('cuerpo', 'regular')]}>
          {aviso}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: {
    gap: espaciado[3],
  },
  // La etiqueta de CampoDeTexto.
  etiqueta: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  // Las miniaturas, en renglones; las que no caben bajan al siguiente.
  miniaturas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciado[3],
  },
  miniatura: {
    width: LADO_DE_LA_MINIATURA,
    gap: espaciado[2],
  },
  foto: {
    width: LADO_DE_LA_MINIATURA,
    height: LADO_DE_LA_MINIATURA,
    borderRadius: radio.medio,
    backgroundColor: color.semantico.superficie_hundida,
  },
  aviso: {
    color: color.estado.error,
    fontSize: tipografia.escala.menor,
  },
});
