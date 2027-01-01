// Pantalla de inicio de sesión (registro-E09, E19, E20 y E26): correo y contraseña, "Continuar con Google" si el
// entorno trae el cliente de Google y la app no corre en Expo Go (base-E11), y "¿Olvidaste tu contraseña?". En iPhone,
// "Continuar con Apple" es la tarea 4.3, bloqueada por DD-069; en Android no se ofrece (ADR-0005).
//
// Es también la oferta de registrarse o iniciar sesión, con "¿No tienes cuenta? Regístrate" (bienvenida-E04, C-237):
// sin sesión, la app llega aquí al terminar las informativas, al abrirse con la bienvenida ya vista y al cerrar la
// sesión. Abierto como primera pantalla es la raíz sin sesión y no tiene "Regresar"; si se llegó desde otra, vuelve a
// ella. "Regístrate" abre el registro encima, para que el regreso de Android y el gesto de iPhone vuelvan aquí (C-236).
//
// A quien llega sin que en el teléfono haya habido nunca una sesión (?nueva=si, src/bienvenida/vista.ts) no le dice
// "Hola de nuevo": lo recibe, le ofrece primero "Crear cuenta" con el botón principal y deja la entrada con su cuenta
// debajo, con el botón secundario (P11 de la auditoría del 2026-12-15; E15 de la prueba como cliente nuevo).
//
// El aspecto es el de la imagen a02-inicio-sesion de la Propuesta 04 de los mocks (tarea 2.3, C-230): encabezado
// con regreso, el logotipo arriba y al centro (su archivo es de nombre neutro: C-237), el saludo con el nombre de la
// configuración, los campos, "¿Olvidaste tu contraseña?" a la derecha, el botón, "o" y Google abajo, con la "G" de Google
// en lugar de la de relleno del mock (DD-133, punto 3). El ojo para ver la contraseña es el de CampoDeTexto (registro-E37;
// C-321). Sin conexión, el mensaje trae "Intentar de nuevo" (registro-E38). Desde el 2026-12-29 (registro-E41; C-362), la
// luz de la marca va detrás, el logotipo y el saludo son más grandes y el formulario va en un panel.
//
// La cuenta de administración inicia sesión aquí, como los otros roles, y entra a su módulo (administracion-app-E02); con
// Google no entra, y el mensaje del servidor va bajo el botón de Google, como en la imagen 02-inicio-de-sesion-google de
// la Propuesta 06 de los mocks (administracion-app-E08). Nada de esta pantalla lleva al panel web (administracion-app-E09).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { iniciarSesion } from '../src/acceso/api';
import { googleDisponible } from '../src/acceso/google';
import { TEXTOS_DE_LA_ENTRADA } from '../src/acceso/textos';
import { useEntrada } from '../src/acceso/useEntrada';
import { PARAMETRO_DE_QUIEN_LLEGA } from '../src/bienvenida/vista';
import { nombreDeLaApp } from '../src/configuracion/entorno';
import { useRegresarSiHayAnterior } from '../src/navegacion/regresar';
import { Boton } from '../src/piezas/Boton';
import { BotonDeGoogle } from '../src/piezas/BotonDeGoogle';
import { CampoDeTexto } from '../src/piezas/CampoDeTexto';
import { Enlace } from '../src/piezas/Enlace';
import { FallaConReintento } from '../src/piezas/FallaConReintento';
import { Logotipo } from '../src/piezas/Logotipo';
import { MensajeDeError } from '../src/piezas/MensajeDeError';
import { Panel } from '../src/piezas/Panel';
import { Pantalla } from '../src/piezas/Pantalla';
import { Presentacion } from '../src/piezas/Presentacion';
import { Separador } from '../src/piezas/Separador';
import { espaciado } from '../src/tema/theme';

export default function InicioDeSesion() {
  const router = useRouter();
  const regresar = useRegresarSiHayAnterior();
  const { enviando, sinConexion, errorGeneral, errorDe, entrarCon, entrarConGoogle } = useEntrada();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const { nueva } = useLocalSearchParams<{ nueva?: string }>();
  const quienLlega = nueva === PARAMETRO_DE_QUIEN_LLEGA.nueva;
  const textos = TEXTOS_DE_LA_ENTRADA;
  const entrar = () => entrarCon(() => iniciarSesion({ correo, password }));
  const registrarse = () => router.push('/registro');

  return (
    <Pantalla desplazable encabezado={{ titulo: 'Iniciar sesión', alRegresar: regresar }}>
      <Logotipo />
      {quienLlega ? (
        <>
          <Presentacion tamano="saludo" titulo={textos.bienvenida} texto={textos.paraQuienLlega(nombreDeLaApp())} />
          <Boton onPress={registrarse}>{textos.crearCuenta}</Boton>
          <Separador texto={textos.oEntra} />
        </>
      ) : (
        <Presentacion tamano="saludo" titulo={textos.holaDeNuevo} texto={textos.paraQuienVuelve(nombreDeLaApp())} />
      )}
      <Panel testID="panel-de-la-entrada">
        <CampoDeTexto
          nombre="correo"
          etiqueta="Correo electrónico"
          tipo="correo"
          valor={correo}
          alCambiar={setCorreo}
          error={errorDe('correo')}
        />
        <CampoDeTexto
          nombre="password"
          etiqueta="Contraseña"
          tipo="contrasena"
          valor={password}
          alCambiar={setPassword}
          error={errorDe('password')}
        />
        <Enlace texto="¿Olvidaste tu contraseña?" alinear="fin" alTocar={() => router.push('/recuperar-contrasena')} />
        <FallaConReintento texto={errorGeneral} alReintentar={sinConexion ? entrar : undefined} />
        <Boton
          variante={quienLlega ? 'secundario' : 'primario'}
          ocupado={enviando}
          onPress={entrar}
        >
          Iniciar sesión
        </Boton>
      </Panel>
      {googleDisponible() ? (
        <>
          <Separador texto="o" />
          <View style={estilos.conGoogle}>
            <BotonDeGoogle onPress={entrarConGoogle} />
            <MensajeDeError texto={errorDe('id_token')} />
          </View>
        </>
      ) : null}
      {quienLlega ? null : (
        <Enlace pregunta="¿No tienes cuenta?" texto="Regístrate" alinear="centro" alTocar={registrarse} />
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  // El botón de Google con su error justo debajo.
  conGoogle: {
    gap: espaciado[1],
  },
});
