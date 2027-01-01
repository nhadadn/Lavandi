// La opción de WhatsApp Business en "Ayuda" (perfil-usuario-E09 y E10), como la tarjeta "Escríbenos por WhatsApp" de la
// imagen a16-soporte de la Propuesta 04: el título, el texto y "Abrir WhatsApp", que abre el chat con el número de la
// configuración del servidor. Sin número, el botón dice "WhatsApp no disponible", no se puede tocar y no abre ningún
// enlace; el texto debajo lo explica, así el aspecto apagado no es la única señal (design system, reglas transversales).
//
// Del mock no entran el ícono de WhatsApp, que es una marca de otro y la app no tiene librería de íconos, ni la etiqueta
// "Número pendiente": sin número, la opción ya lo dice. No es uno de los seis componentes del design system: se arma
// con las piezas y los tokens (ADR-0013). Si el número no llega: el mensaje general de la app, "Intentar de nuevo"
// (base-E13) y la opción no disponible.
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { ConReintento } from '../configuracion/reintento';

import { mensajeDeLaFalla } from '../cercanas/textos';
import { Boton } from '../piezas/Boton';
import { FallaConReintento } from '../piezas/FallaConReintento';
import { MensajeDeError } from '../piezas/MensajeDeError';
import { TituloDeSeccion } from '../piezas/TituloDeSeccion';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import { TEXTOS_DEL_PERFIL_DE_USUARIO as TEXTOS } from './textos';
import { enlaceDelSoporte, type EstadoDelSoporte } from './useSoporte';
import { abrirWhatsApp } from './whatsapp';

export function SoporteWhatsApp({ soporte }: { soporte: ConReintento<EstadoDelSoporte> }) {
  const [noSeAbrio, setNoSeAbrio] = useState(false);
  const enlace = enlaceDelSoporte(soporte);

  async function abrir(conEnlace: string) {
    setNoSeAbrio(false);
    setNoSeAbrio(!(await abrirWhatsApp(conEnlace)));
  }

  return (
    <View style={estilos.tarjeta} testID="soporte-whatsapp">
      <TituloDeSeccion>{TEXTOS.tituloDeWhatsApp}</TituloDeSeccion>
      <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{TEXTOS.textoDeWhatsApp}</Text>
      {soporte.fase === 'cargando' ? (
        <View style={estilos.fila}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{TEXTOS.buscandoElNumero}</Text>
        </View>
      ) : enlace ? (
        <Boton onPress={() => abrir(enlace)}>{TEXTOS.abrirWhatsApp}</Boton>
      ) : (
        <Boton deshabilitado onPress={() => {}}>
          {TEXTOS.whatsAppNoDisponible}
        </Boton>
      )}
      {soporte.fase === 'listo' && !enlace ? (
        <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{TEXTOS.sinNumero}</Text>
      ) : null}
      {soporte.fase === 'error' ? (
        <FallaConReintento texto={mensajeDeLaFalla(soporte.falla)} alReintentar={soporte.reintentar} />
      ) : null}
      {noSeAbrio ? <MensajeDeError texto={TEXTOS.noSeAbrioWhatsApp} /> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  texto: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
});
