// El encabezado del tablero del inicio (design.md del cambio administracion-en-la-app, sección 5, "El tablero del
// inicio", paso 1 y "Las piezas nuevas"; tarea 24.12; administracion-app-E03, E70, E72 y E73), como la .tab-cab de P7-01
// a P7-05 de la Propuesta 7 (C-249):
//
// - el título "Administración" con Titulo, a la izquierda, sin logotipo ni nombre del producto;
// - a su derecha, "Actualizar", Boton secundario, deshabilitado mientras consulta (P7-02);
// - debajo, "Todas las plazas · al día a las HH:MM", con la hora del teléfono en que llegó la última respuesta que se
//   pintó, o, mientras consulta, el giro y "Consultando todas las plazas…" (P7-02). Antes de que llegue ninguna
//   respuesta y sin consultar, "Todas las plazas", sin hora: no hay una que decir (design.md, sección 5, «Lo que se
//   decide aquí», punto 24).
//
// El renglón se anuncia sin mover el foco, como el role="status" de P7-02. En Android lo hace accessibilityLiveRegion,
// que lee cada cambio del texto; esa propiedad solo existe en Android, así que en iPhone el encabezado se lo anuncia a
// VoiceOver (anunciar() de src/piezas/Selector.tsx) cuando empieza una ronda y cuando termina (punto 23). Al abrir no
// anuncia "Consultando todas las plazas…", como en Android, que solo lee los cambios: VoiceOver ya lee la pantalla
// nueva.
//
// No consulta nada: el estado llega por propiedades (src/administracion/tablero/useTablero.ts). Se arma con las piezas
// y los tokens de la app, sin librería ni íconos (ADR-0013; ADR-0022, alternativa 5). Las medidas de la maqueta que
// tokens.json no tiene van con la más cercana (design.md, sección 5, «Lo que se decide aquí», punto 14): doce entre el
// título y el botón, como la maqueta; el renglón del título, del alto de "Actualizar"; ocho entre el giro y su texto;
// y los 2 entre el renglón del título y el de la hora, que empatan entre 0 y 4, van juntos, como los de "Cada día" de
// Ingresos (punto 19).
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';

import { Boton } from '../../piezas/Boton';
import { anunciar } from '../../piezas/Selector';
import { Titulo } from '../../piezas/Titulo';
import { letra } from '../../tema/letra';
import { color, espaciado, tipografia } from '../../tema/theme';
import { horaDelTelefono } from '../fechas';
import { alDiaALas, TEXTOS_DEL_TABLERO as TEXTOS } from './textos';

interface Propiedades {
  /** Mientras falta alguna respuesta de las ocho que se pidieron a la vez. */
  consultando: boolean;
  /** La hora del teléfono en que llegó la última respuesta que se pintó; null si todavía no llega ninguna. */
  alDiaA: Date | null;
  alActualizar: () => void;
}

export function EncabezadoDelTablero({ consultando, alDiaA, alActualizar }: Propiedades) {
  const alDia = consultando
    ? TEXTOS.consultando
    : alDiaA
      ? alDiaALas(horaDelTelefono(alDiaA))
      : TEXTOS.todasLasPlazas;
  useAnuncioEnIPhone(consultando, alDia);

  return (
    <View style={estilos.encabezado} testID="encabezado-del-tablero">
      <View style={estilos.renglon}>
        <View style={estilos.titulo}>
          <Titulo alineacion="inicio" tamano="mayor">{TEXTOS.titulo}</Titulo>
        </View>
        <View>
          <Boton variante="secundario" deshabilitado={consultando} onPress={alActualizar}>
            {TEXTOS.actualizar}
          </Boton>
        </View>
      </View>
      <View style={estilos.alDia} accessibilityLiveRegion="polite" testID="al-dia-del-tablero">
        {consultando ? (
          <ActivityIndicator color={color.semantico.accion} testID="consultando-el-tablero" />
        ) : null}
        <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{alDia}</Text>
      </View>
    </View>
  );
}

/**
 * En iPhone, anuncia lo que dice el renglón cuando empieza una ronda ("Consultando todas las plazas…") y cuando termina
 * ("Todas las plazas · al día a las 10:42"); en Android ya lo lee accessibilityLiveRegion. La consulta de cada 30 s
 * no es una ronda: no se anuncia.
 */
function useAnuncioEnIPhone(consultando: boolean, alDia: string) {
  const antes = useRef(consultando);
  useEffect(() => {
    if (antes.current === consultando) {
      return;
    }
    antes.current = consultando;
    if (Platform.OS === 'ios') {
      anunciar(alDia);
    }
  }, [consultando, alDia]);
}

const estilos = StyleSheet.create({
  encabezado: {
    gap: espaciado[0],
  },
  renglon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaciado[3],
  },
  titulo: {
    flex: 1,
    minWidth: 0,
  },
  alDia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  texto: {
    flexShrink: 1,
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
