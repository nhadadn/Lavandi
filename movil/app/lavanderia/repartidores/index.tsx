// Los repartidores de la lavandería (repartidor-E51; C-320, opción B de DD-152, fuera del contrato): cada uno con su
// vehículo, su teléfono y cómo está, y "Registrar repartidor". Se abre desde sus pedidos. La asignación sigue en cada
// pedido (repartidor-E41). Se vuelve a pedir cada vez que la pantalla se ve, así que el recién registrado aparece.
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useLavanderiaDeLaCuenta } from '../../../src/alta-lavanderias/ProveedorDeLaLavanderia';
import { mensajeDeLaFalla } from '../../../src/cercanas/textos';
import { useLecturaDeLaLavanderia } from '../../../src/historial-lavanderia/useLecturaDeLaLavanderia';
import { useRegresar } from '../../../src/navegacion/regresar';
import { RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA } from '../../../src/pedidos-lavanderia/rutas';
import { Boton } from '../../../src/piezas/Boton';
import { FallaConReintento } from '../../../src/piezas/FallaConReintento';
import { iconoDelVehiculo, Medallon } from '../../../src/piezas/Icono';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { consultarMisRepartidores } from '../../../src/repartidores-lavanderia/api';
import {
  estadoEnTexto,
  RUTA_DEL_REPARTIDOR_NUEVO,
  TEXTOS_DE_LOS_REPARTIDORES as TEXTOS,
} from '../../../src/repartidores-lavanderia/textos';
import { letra } from '../../../src/tema/letra';
import { TARJETA } from '../../../src/piezas/tarjeta';
import { color, espaciado, tipografia } from '../../../src/tema/theme';

export default function MisRepartidores() {
  const router = useRouter();
  const regresar = useRegresar(RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA);
  const { estado: deLaCuenta } = useLavanderiaDeLaCuenta();
  // El módulo solo abre esta pantalla con la lavandería ya leída (app/lavanderia/_layout.tsx).
  const idPublico = deLaCuenta.fase === 'lista' ? (deLaCuenta.lavanderia?.id_publico ?? '') : '';
  const consultar = useCallback((token: string) => consultarMisRepartidores(token, idPublico), [idPublico]);
  const estado = useLecturaDeLaLavanderia(consultar);

  return (
    <Pantalla
      desplazable
      columnaDeLectura
      encabezado={{ titulo: TEXTOS.misRepartidores, alRegresar: regresar }}
      acciones={<Boton icono="agregarPersona" onPress={() => router.push(RUTA_DEL_REPARTIDOR_NUEVO)}>{TEXTOS.registrarRepartidor}</Boton>}
    >
      {estado.fase === 'cargando' ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargando}</Text>
        </View>
      ) : null}
      {estado.fase === 'lista' ? (
        <Parrafo alineacion="inicio">
          {estado.datos.length === 0 ? TEXTOS.sinRepartidores : TEXTOS.explicacion}
        </Parrafo>
      ) : null}
      {estado.fase === 'lista'
        ? estado.datos.map((repartidor) => (
            <View key={repartidor.id_publico} style={estilos.tarjeta} testID={`repartidor-${repartidor.id_publico}`}>
              <Medallon nombre={iconoDelVehiculo(repartidor.tipo_vehiculo)} />
              <View style={estilos.datos}>
              <Text style={[estilos.nombre, letra('cuerpo', 'semifuerte')]}>{repartidor.nombre ?? TEXTOS.sinNombre}</Text>
              <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>
                {[repartidor.tipo_vehiculo, repartidor.telefono].filter(Boolean).join(' · ')}
              </Text>
              <Text style={[estilos.nombre, letra('cuerpo', 'regular')]}>{estadoEnTexto(repartidor.estado)}</Text>
              </View>
            </View>
          ))
        : null}
      <FallaConReintento
        texto={estado.fase === 'error' ? mensajeDeLaFalla(estado.falla) : undefined}
        alReintentar={estado.reintentar}
      />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  datos: {
    flex: 1,
    gap: espaciado[1],
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
});
