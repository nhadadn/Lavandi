// Los íconos de la app (C-323; adenda del 2026-12-21 de ADR-0013): un solo juego, MaterialCommunityIcons de
// @expo/vector-icons, y aquí la lista de los que se usan, cada uno con el nombre de lo que significa. Un ícono acompaña a
// un texto, nunca lo sustituye: es adorno y el lector de pantalla no lo lee (design system, reglas transversales).
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { color, radio, tipografia } from '../tema/theme';

type NombreDelJuego = ComponentProps<typeof MaterialCommunityIcons>['name'];

const ICONOS = {
  aceptar: 'check',
  agregarPersona: 'account-plus-outline',
  alerta: 'alert-circle-outline',
  asignado: 'check-circle',
  avanzar: 'arrow-right',
  bicicleta: 'bicycle',
  calendario: 'calendar-check-outline',
  camioneta: 'van-utility',
  carro: 'car',
  centrar: 'crosshairs-gps',
  elegido: 'radiobox-marked',
  estadisticas: 'chart-bar',
  estrella: 'star',
  historial: 'history',
  horarios: 'store-clock-outline',
  inicio: 'home-outline',
  lavanderia: 'storefront-outline',
  mapa: 'map-marker-outline',
  marcado: 'checkbox-marked',
  mas: 'plus',
  moto: 'motorbike',
  pedido: 'basket-outline',
  persona: 'account-outline',
  personas: 'account-group-outline',
  pie: 'walk',
  pregunta: 'help-circle-outline',
  rechazar: 'close',
  reparto: 'truck-delivery-outline',
  salir: 'logout',
  servicio: 'tshirt-crew-outline',
  sinElegir: 'radiobox-blank',
  sinMarcar: 'checkbox-blank-outline',
  reloj: 'clock-outline',
  telefono: 'phone-outline',
} as const satisfies Record<string, NombreDelJuego>;

export type NombreDeIcono = keyof typeof ICONOS;

export function Icono({
  nombre,
  tono = color.semantico.accion,
  tamano = tipografia.escala.cuerpo_grande,
}: {
  nombre: NombreDeIcono;
  tono?: string;
  tamano?: number;
}) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID={`icono-${nombre}`}>
      <MaterialCommunityIcons name={ICONOS[nombre]} size={tamano} color={tono} />
    </View>
  );
}

const LADO_DEL_MEDALLON = 44;

/** El ícono dentro de un círculo del azul claro de la marca: el que abre una tarjeta, una entrada o un diálogo. */
export function Medallon({
  nombre,
  lado = LADO_DEL_MEDALLON,
  tono,
}: {
  nombre: NombreDeIcono;
  lado?: number;
  tono?: string;
}) {
  return (
    <View style={[estilos.medallon, { width: lado, height: lado }]}>
      <Icono nombre={nombre} tamano={lado * 0.55} tono={tono ?? color.semantico.accion_hover} />
    </View>
  );
}

/** El ícono del vehículo del repartidor. Reconoce también los escritos antes de la lista (C-364); si no, el de reparto. */
export function iconoDelVehiculo(vehiculo: string | null): NombreDeIcono {
  const texto = (vehiculo ?? '').toLowerCase();
  if (/moto/.test(texto)) {
    return 'moto';
  }
  if (/bici/.test(texto)) {
    return 'bicicleta';
  }
  if (/camioneta|van\b|pick/.test(texto)) {
    return 'camioneta';
  }
  if (/auto|carro|coche/.test(texto)) {
    return 'carro';
  }
  return /\bpie\b/.test(texto) ? 'pie' : 'reparto';
}

const estilos = StyleSheet.create({
  medallon: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.ilustracion_fondo,
  },
});
