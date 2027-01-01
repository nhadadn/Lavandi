// La tarjeta de lavandería de la pantalla principal (cercanas-E12 y E29; C-362): su foto principal, el nombre, la distancia
// y la calificación. Se toca toda y abre el perfil. Es el componente 1 del design system con la foto que DD-135, punto 2,
// dejaba para cuando el perfil tuviera fotos; la lista "Elige tu lavandería" sigue con la tarjeta sin foto
// (src/piezas/TarjetaDeLavanderia.tsx). Colores y medidas de theme.ts (ADR-0013).
//
// Sin foto, o si no carga porque venció su firma, va un dibujo con el azul claro de la marca: nunca un hueco. El lector de
// pantalla lee el nombre, la distancia y la calificación juntos, y salta la foto.
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icono, Medallon } from '../piezas/Icono';
import { letra } from '../tema/letra';
import { color, elevacion, espaciado, grosor, radio, tipografia } from '../tema/theme';
import type { LavanderiaCercana } from './api';
import { calificacionEnTexto, detalleDeLavanderia, distanciaEnTexto } from './textos';

interface Propiedades {
  lavanderia: LavanderiaCercana;
  alTocar: () => void;
  /** La del pin que se tocó en el mapa: con el borde de la acción (cercanas-E28). */
  elegida: boolean;
}

export function TarjetaConFoto({ lavanderia, alTocar, elegida }: Propiedades) {
  const { id_publico: idPublico, nombre, foto, distancia_metros: metros, calificacion_promedio: promedio } = lavanderia;
  // La que no cargó, por su URL: si la consulta trae otra, se vuelve a intentar.
  const [sinCargar, setSinCargar] = useState<string | null>(null);
  const url = foto && foto.url !== sinCargar ? foto.url : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nombre}. ${detalleDeLavanderia(lavanderia)}`}
      accessibilityState={{ selected: elegida }}
      onPress={alTocar}
      testID={`tarjeta-${idPublico}`}
      style={({ pressed }) => [estilos.tarjeta, elegida && estilos.elegida, pressed && estilos.presionada]}
    >
      <View
        style={estilos.marco}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {url ? (
          <>
            <Image
              source={{ uri: url }}
              resizeMode="cover"
              // En Android, a la medida de la tarjeta: la foto llega de hasta 1600 px y completa gasta mucha memoria.
              resizeMethod="resize"
              onError={() => setSinCargar(url)}
              testID="foto-de-la-tarjeta"
              style={estilos.foto}
            />
            <View style={estilos.medallon}>
              <Medallon nombre="lavanderia" lado={espaciado[6]} />
            </View>
          </>
        ) : (
          <View style={estilos.sinFoto} testID="sin-foto">
            <Icono nombre="lavanderia" tamano={espaciado[7]} tono={color.semantico.accion_hover} />
          </View>
        )}
        {promedio === null ? null : (
          <View style={estilos.calificacion}>
            <Icono nombre="estrella" tamano={tipografia.escala.menor} tono={color.estado.atencion} />
            <Text style={[estilos.promedio, letra('cuerpo', 'fuerte')]}>{promedio.toFixed(1)}</Text>
          </View>
        )}
      </View>
      <View style={estilos.textos}>
        <Text numberOfLines={2} style={[estilos.nombre, letra('titulares', 'fuerte')]}>
          {nombre}
        </Text>
        <Text style={[estilos.distancia, letra('cuerpo', 'regular')]}>
          {promedio === null ? `${distanciaEnTexto(metros)} · ${calificacionEnTexto(null)}` : distanciaEnTexto(metros)}
        </Text>
      </View>
    </Pressable>
  );
}

// El alto de la foto: se ve qué es sin empujar el nombre fuera de la hoja.
const ALTO_DE_LA_FOTO = espaciado[8] + espaciado[7];

const estilos = StyleSheet.create({
  tarjeta: {
    padding: espaciado[2],
    borderWidth: grosor.control,
    borderColor: color.translucido.borde,
    borderRadius: radio.tarjeta,
    backgroundColor: color.semantico.superficie,
    boxShadow: elevacion[2],
  },
  elegida: {
    borderColor: color.semantico.accion,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  marco: {
    height: ALTO_DE_LA_FOTO,
    overflow: 'hidden',
    borderRadius: radio.mayor,
    backgroundColor: color.semantico.ilustracion_fondo,
  },
  foto: {
    width: '100%',
    height: '100%',
  },
  sinFoto: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallon: {
    position: 'absolute',
    top: espaciado[2],
    left: espaciado[2],
  },
  calificacion: {
    position: 'absolute',
    top: espaciado[2],
    right: espaciado[2],
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[1],
    paddingHorizontal: espaciado[2],
    paddingVertical: espaciado[1],
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.superficie,
  },
  promedio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
    fontVariant: ['tabular-nums'],
  },
  textos: {
    gap: espaciado[1],
    padding: espaciado[2],
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    lineHeight: tipografia.escala.cuerpo_grande * tipografia.interlineado.apretado,
  },
  distancia: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
});
