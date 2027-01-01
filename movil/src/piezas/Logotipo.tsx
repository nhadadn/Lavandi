// El logotipo arriba y al centro, como en la imagen a02-inicio-sesion de la Propuesta 04 (C-230), más grande que en ella,
// como en la muestra que aprobó Arthur (registro-E41; C-362).
// La imagen es la del archivo de nombre neutro (../contenido/logotipo.ts, C-237) y su texto alternativo es el nombre de
// la app que da la configuración (base-E09).
import { Image, StyleSheet } from 'react-native';

import { nombreDeLaApp } from '../configuracion/entorno';
import { LOGOTIPO } from '../contenido/logotipo';
import { espaciado } from '../tema/theme';

export function Logotipo() {
  return (
    <Image
      source={LOGOTIPO}
      resizeMode="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel={nombreDeLaApp()}
      testID="logotipo"
      style={estilos.logotipo}
    />
  );
}

const LADO = 1.5 * espaciado[8];

const estilos = StyleSheet.create({
  logotipo: {
    alignSelf: 'center',
    width: LADO,
    height: LADO,
  },
});
