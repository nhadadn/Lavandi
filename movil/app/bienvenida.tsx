// La bienvenida (bienvenida-E01): el nombre del producto que dice la configuración (base-E09) y el lema y la foto del
// archivo de contenido (bienvenida-E05). Avanza a la primera informativa (bienvenida-E03). Sin "Ya tengo cuenta": no tiene
// cita (C-225).
//
// El aspecto es el de la muestra que aprobó Arthur (bienvenida-E09; C-362): la foto a pantalla completa y, encima, abajo,
// un panel con el logotipo horizontal, el lema y "Comenzar". Antes, el de la imagen a01-bienvenida de la Propuesta 04
// (C-230). La foto es provisional, de uso libre, mientras llega la de EL CLIENTE (DD-081).
import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text } from 'react-native';

import { contenidoDeBienvenida } from '../src/contenido/bienvenida';
import { Boton } from '../src/piezas/Boton';
import { LogotipoHorizontal } from '../src/piezas/LogotipoHorizontal';
import { Panel } from '../src/piezas/Panel';
import { Pantalla } from '../src/piezas/Pantalla';
import { letra } from '../src/tema/letra';
import { color, tipografia } from '../src/tema/theme';

export default function Bienvenida() {
  const router = useRouter();
  const { bienvenida, botones } = contenidoDeBienvenida;

  return (
    <Pantalla
      testID="pantalla-inicial"
      hastaArriba
      fondo={
        <Image
          source={bienvenida.ilustracion}
          resizeMode="cover"
          testID="ilustracion"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={estilos.foto}
        />
      }
      acciones={
        <Panel testID="panel-de-bienvenida">
          <LogotipoHorizontal />
          <Text style={[estilos.lema, letra('cuerpo', 'regular')]}>{bienvenida.lema}</Text>
          <Boton onPress={() => router.push('/informativa/1')}>{botones.comenzar}</Boton>
        </Panel>
      }
    >
      {null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  foto: {
    width: '100%',
    height: '100%',
  },
  lema: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    lineHeight: tipografia.escala.cuerpo_grande * tipografia.interlineado.normal,
    textAlign: 'left',
  },
});
