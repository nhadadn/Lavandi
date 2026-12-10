// Las tres pantallas informativas, en orden (bienvenida-E03), con su título, texto e ilustración del archivo de
// contenido (bienvenida-E05). Al avanzar desde la tercera, la app recuerda que ya las vio (bienvenida-E02) y abre el
// inicio de sesión, que ofrece registrarse o iniciar sesión (bienvenida-E04, C-237), como primera pantalla: "atrás" ya
// no vuelve a las informativas (DD-131, punto 3, por delegación, C-236). Una ruta por informativa, para que el regreso
// de Android vuelva a la anterior. Sin "Saltar": no tiene cita (C-225).
//
// El aspecto es el de las imágenes a01-informativas de la Propuesta 04 de los mocks (tarea 1.3, C-230): la ilustración,
// el título y el texto al centro, y abajo los puntos de avance y, en una fila, "Atrás" y "Continuar". "Atrás" vuelve a
// la informativa anterior, o a la bienvenida desde la primera; el botón dice "Continuar" y no "Siguiente" (B10 de la
// auditoría del 2026-12-07; C-263). Del mock no entran el encabezado con "Saltar", la marca "Texto provisional" ni, en
// la tercera, "Crear cuenta" y "Ya tengo cuenta": aquí la tercera sigue al inicio de sesión, como dice bienvenida-E04.
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { marcarBienvenidaVista } from '../../src/bienvenida/vista';
import { contenidoDeBienvenida } from '../../src/contenido/bienvenida';
import { useAbrirComoPrimera, useRegresar } from '../../src/navegacion/regresar';
import { Boton } from '../../src/piezas/Boton';
import { ATRAS } from '../../src/piezas/Encabezado';
import { Ilustracion } from '../../src/piezas/Ilustracion';
import { Pantalla } from '../../src/piezas/Pantalla';
import { Presentacion } from '../../src/piezas/Presentacion';
import { PuntosDeAvance } from '../../src/piezas/PuntosDeAvance';
import { espaciado } from '../../src/tema/theme';

export default function Informativa() {
  const router = useRouter();
  const abrirComoPrimera = useAbrirComoPrimera();
  const { numero } = useLocalSearchParams<{ numero: string }>();
  const { informativas, botones } = contenidoDeBienvenida;
  const posicion = Number(numero);
  const informativa = Number.isInteger(posicion) ? informativas[posicion - 1] : undefined;
  // La anterior, o la bienvenida desde la primera, si se abrió sin pantalla anterior.
  const regresar = useRegresar(posicion > 1 ? `/informativa/${posicion - 1}` : '/bienvenida');

  // Un número que no corresponde a ninguna informativa vuelve al arranque, que decide a dónde llevar a la persona.
  if (!informativa) {
    return <Redirect href="/" />;
  }

  async function avanzar() {
    if (posicion < informativas.length) {
      router.push(`/informativa/${posicion + 1}`);
      return;
    }
    await marcarBienvenidaVista();
    abrirComoPrimera('/inicio-de-sesion');
  }

  return (
    <Pantalla
      testID={`informativa-${posicion}`}
      justificar="center"
      acciones={
        <>
          <PuntosDeAvance total={informativas.length} actual={posicion} />
          <View style={estilos.botones}>
            <Boton variante="secundario" onPress={regresar}>
              {ATRAS}
            </Boton>
            <View style={estilos.crece}>
              <Boton onPress={avanzar}>{botones.continuar}</Boton>
            </View>
          </View>
        </>
      }
    >
      <Ilustracion fuente={informativa.ilustracion} />
      <Presentacion titulo={informativa.titulo} texto={informativa.texto} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  // "Atrás" a su medida y "Continuar" con lo que queda, en una fila.
  botones: {
    flexDirection: 'row',
    gap: espaciado[2],
  },
  crece: {
    flex: 1,
  },
});
