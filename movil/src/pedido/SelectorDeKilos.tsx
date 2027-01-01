// Los kilos aproximados de otras prendas, las que no están en la libreta, en el paso del servicio (C-296 y C-298;
// confirmacion-E16): los kilos entre dos botones, "−" y "+", que van de paso en paso sin salir del máximo que dio el
// servidor; desde 0, que es no llevar otras, se sube al mínimo. La ayuda dice cómo calcularlos con una báscula, sin
// suponer cuánto pesa cada prenda.
//
// No es uno de los seis componentes del design system: se arma con los tokens (ADR-0013). Cada botón mide el área
// táctil mínima y se apaga en su extremo; el número se anuncia como un valor que se ajusta, con su texto en kilos y su
// rango contado en pasos, porque Android lo lee en enteros, y el lector de pantalla lo sube o lo baja con sus gestos.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { accesibilidad, color, espaciado, grosor, radio, tipografia } from '../tema/theme';
import { kilosEnTexto, moverKilosDesdeCero, type LimitesDeKilos } from './kilos';
import { TEXTOS_DE_LOS_KILOS } from './textos';

interface Propiedades {
  /** 0 si no lleva otras prendas. */
  kilos: number;
  limites: LimitesDeKilos;
  alCambiar: (kilos: number) => void;
}

export function SelectorDeKilos({ kilos, limites, alCambiar }: Propiedades) {
  const enElMinimo = kilos <= 0;
  const enElMaximo = kilos >= limites.maximo;
  const paso = kilosEnTexto(limites.paso);
  // Android lee el rango como enteros: se anuncia en pasos, con el cero antes del mínimo, y el texto dice los kilos.
  const pasos = Math.round((limites.maximo - limites.minimo) / limites.paso) + 1;
  const pasoActual = kilos <= 0 ? 0 : Math.round((kilos - limites.minimo) / limites.paso) + 1;
  const mover = (direccion: 1 | -1) => alCambiar(moverKilosDesdeCero(kilos, direccion, limites));

  return (
    <View style={estilos.tarjeta} testID="selector-de-kilos">
      <Text style={[estilos.pregunta, letra('cuerpo', 'semifuerte')]}>{TEXTOS_DE_LOS_KILOS.pregunta}</Text>
      <Text style={[estilos.ayuda, letra('cuerpo', 'regular')]}>{TEXTOS_DE_LOS_KILOS.comoCalcular}</Text>
      <View style={estilos.fila}>
        <BotonDeKilos
          simbolo="−"
          paraLeer={TEXTOS_DE_LOS_KILOS.quitar(paso)}
          apagado={enElMinimo}
          alTocar={() => mover(-1)}
        />
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={TEXTOS_DE_LOS_KILOS.kilosQueLlevas}
          accessibilityValue={{ min: 0, max: pasos, now: pasoActual, text: kilosEnTexto(kilos) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'increment' && !enElMaximo) {
              mover(1);
            }
            if (nativeEvent.actionName === 'decrement' && !enElMinimo) {
              mover(-1);
            }
          }}
          style={estilos.valor}
          testID="kilos-elegidos"
        >
          <Text style={[estilos.numero, letra('titulares', 'fuerte')]}>{kilosEnTexto(kilos)}</Text>
        </View>
        <BotonDeKilos
          simbolo="+"
          paraLeer={TEXTOS_DE_LOS_KILOS.agregar(paso)}
          apagado={enElMaximo}
          alTocar={() => mover(1)}
        />
      </View>
      <Text style={[estilos.limites, letra('cuerpo', 'regular')]}>
        {TEXTOS_DE_LOS_KILOS.limites(kilosEnTexto(limites.minimo), kilosEnTexto(limites.maximo))}
      </Text>
    </View>
  );
}

interface PropiedadesDelBoton {
  simbolo: string;
  paraLeer: string;
  apagado: boolean;
  alTocar: () => void;
}

export function BotonDeKilos({ simbolo, paraLeer, apagado, alTocar }: PropiedadesDelBoton) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={paraLeer}
      accessibilityState={{ disabled: apagado }}
      disabled={apagado}
      onPress={alTocar}
      style={({ pressed }) => [estilos.boton, pressed && estilos.presionado, apagado && estilos.apagado]}
    >
      <Text style={[estilos.simbolo, letra('titulares', 'fuerte'), apagado && estilos.simboloApagado]}>{simbolo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  pregunta: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaciado[3],
  },
  valor: {
    flex: 1,
    alignItems: 'center',
  },
  numero: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.titulo,
    fontVariant: ['tabular-nums'],
  },
  boton: {
    width: accesibilidad.area_tactil_minima_dp,
    height: accesibilidad.area_tactil_minima_dp,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: grosor.control,
    borderColor: color.semantico.accion,
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.superficie,
  },
  presionado: {
    backgroundColor: color.semantico.fondo,
  },
  apagado: {
    borderColor: color.semantico.borde,
  },
  simbolo: {
    color: color.semantico.accion,
    fontSize: tipografia.escala.titulo,
    lineHeight: tipografia.escala.titulo * tipografia.interlineado.apretado,
  },
  simboloApagado: {
    color: color.semantico.texto_deshabilitado,
  },
  limites: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    textAlign: 'center',
  },
  ayuda: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
