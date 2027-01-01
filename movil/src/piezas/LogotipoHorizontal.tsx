// El logotipo horizontal, símbolo y palabra: la imagen oficial, sin deformarse (C-361). En la bienvenida va grande y es el
// título de la pantalla (bienvenida-E09); en la cabeza de un módulo va chico, y el título es el del módulo (base-E16;
// C-362). El lector de pantalla dice el nombre de la app que da la configuración (base-E09). Su archivo es de nombre neutro
// (../contenido/logotipo.ts, C-237).
import { Image } from 'react-native';

import { nombreDeLaApp } from '../configuracion/entorno';
import { LOGOTIPO_HORIZONTAL, PROPORCION_DEL_HORIZONTAL } from '../contenido/logotipo';
import { espaciado } from '../tema/theme';

// Lo ancho; en la bienvenida, con el margen del panel de por medio en un teléfono angosto.
const ANCHO = { titulo: 4 * espaciado[8], cabeza: 2 * espaciado[8] } as const;

export function LogotipoHorizontal({ tamano = 'titulo' }: { tamano?: keyof typeof ANCHO }) {
  const ancho = ANCHO[tamano];
  return (
    <Image
      source={LOGOTIPO_HORIZONTAL}
      resizeMode="contain"
      accessible
      accessibilityRole={tamano === 'titulo' ? 'header' : 'image'}
      accessibilityLabel={nombreDeLaApp()}
      testID="logotipo-horizontal"
      style={{
        alignSelf: 'flex-start',
        width: ancho,
        maxWidth: '100%',
        // Escrito, y no con aspectRatio: la imagen trae el alto de su archivo y ese ganaría.
        height: ancho / PROPORCION_DEL_HORIZONTAL,
      }}
    />
  );
}
