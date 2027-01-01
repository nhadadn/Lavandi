// La barra inferior del Módulo A, como en la Propuesta 04 (a03-principal-mapa y a13-historial; cercanas-E28; C-329):
// Inicio, Pedidos, Ayuda y Perfil, cada una con su ícono. Va en esas cuatro pantallas. La elegida se distingue por el
// color, por la letra fuerte y por la marca de su ícono, y se anuncia como seleccionada. Flota: es una píldora translúcida
// con su sombra, y el contenido se desvanece detrás de ella (base-E15; C-362). También va en "Tu pedido", una pantalla de
// adentro de Pedidos: ahí la elegida sí se toca, y abre la suya. Desde Inicio, las demás se abren encima, para que "atrás"
// regrese a él; entre ellas, una toma el lugar de la otra.
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { letra } from '../tema/letra';
import { accesibilidad, alto, color, elevacion, espaciado, grosor, radio, tipografia } from '../tema/theme';
import { Icono, type NombreDeIcono } from './Icono';

type Entrada = 'inicio' | 'pedidos' | 'ayuda' | 'perfil';

const ENTRADAS: { clave: Entrada; texto: string; paraLeer: string; icono: NombreDeIcono; ruta: Href }[] = [
  { clave: 'inicio', texto: 'Inicio', paraLeer: 'Inicio', icono: 'inicio', ruta: '/inicio' },
  { clave: 'pedidos', texto: 'Pedidos', paraLeer: 'Mis pedidos', icono: 'pedido', ruta: '/pedidos' },
  { clave: 'ayuda', texto: 'Ayuda', paraLeer: 'Ayuda', icono: 'pregunta', ruta: '/ayuda' },
  { clave: 'perfil', texto: 'Perfil', paraLeer: 'Mi perfil', icono: 'persona', ruta: '/perfil' },
];

/** Cuánto se encima la barra en el final del contenido, que ahí se desvanece: la pantalla deja ese lugar libre. */
export const SOBRE_EL_CONTENIDO = espaciado[5];

interface Propiedades {
  actual: Entrada;
  /** Si la pantalla es la de la entrada elegida; en una de adentro, como "Tu pedido", tocarla abre la suya. */
  enSuPantalla?: boolean;
}

export function BarraInferior({ actual, enSuPantalla = true }: Propiedades) {
  const router = useRouter();

  function abrir(clave: Entrada, ruta: Href) {
    if (clave === actual && enSuPantalla) {
      return;
    }
    if (actual === 'inicio') {
      router.push(ruta);
    } else {
      // Si la pantalla ya está en la pila regresa a ella; si no, toma el lugar de la actual.
      router.dismissTo(ruta);
    }
  }

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} pointerEvents="box-none" style={estilos.barra} testID="barra-inferior">
      <View
        testID="desvanecido"
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={estilos.desvanecido}
      />
      <View style={estilos.pildora} testID="barra-flotante">
        {ENTRADAS.map(({ clave, texto, paraLeer, icono, ruta }) => {
          const esLaActual = clave === actual;
          const tono = esLaActual ? color.semantico.accion_hover : color.semantico.texto_suave;
          return (
            <Pressable
              key={clave}
              role="link"
              accessibilityLabel={paraLeer}
              accessibilityState={{ selected: esLaActual }}
              onPress={() => abrir(clave, ruta)}
              style={({ pressed }) => [estilos.entrada, pressed ? estilos.presionada : null]}
            >
              <View testID={`marca-${clave}`} style={[estilos.marca, esLaActual ? estilos.marcaElegida : null]}>
                <Icono nombre={icono} tamano={espaciado[5]} tono={tono} />
              </View>
              <Text style={[estilos.texto, letra('cuerpo', esLaActual ? 'fuerte' : 'regular'), { color: tono }]}>{texto}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const FONDO = color.semantico.fondo;

const estilos = StyleSheet.create({
  barra: {
    marginTop: -SOBRE_EL_CONTENIDO,
    paddingTop: espaciado[2],
    paddingBottom: espaciado[2],
    paddingHorizontal: espaciado[4],
  },
  desvanecido: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundImage: `linear-gradient(180deg, ${FONDO}00 0%, ${FONDO} 60%)`,
  },
  pildora: {
    flexDirection: 'row',
    minHeight: alto.barra_inferior,
    paddingHorizontal: espaciado[2],
    borderWidth: grosor.control,
    borderColor: color.translucido.borde,
    borderRadius: radio.pildora,
    backgroundColor: color.translucido.panel,
    boxShadow: elevacion.panel,
  },
  entrada: {
    flex: 1,
    minHeight: accesibilidad.area_tactil_minima_dp,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaciado[1] / 2,
    paddingVertical: espaciado[1],
    borderRadius: radio.pildora,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  // El ícono de cada entrada mide lo mismo con marca o sin ella, para que nada salte al cambiar.
  marca: {
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[1] / 2,
    borderRadius: radio.pildora,
  },
  marcaElegida: {
    backgroundColor: color.semantico.ilustracion_fondo,
  },
  texto: {
    fontSize: tipografia.escala.micro,
  },
});
