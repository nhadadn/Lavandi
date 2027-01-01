// Pantalla de registro (registro-E04, E19, E20, E28 y E36): el nombre, el correo y la contraseña, "Continuar con
// Google" si el entorno trae el cliente de Google y la app no corre en Expo Go (base-E11), y los enlaces a los
// documentos legales que dé la configuración, que se abren dentro de la app (src/textos-legales/EnlacesLegales.tsx,
// registro-E28 y textos-legales-E05).
// En iPhone, "Continuar con Apple" es la tarea 4.3, bloqueada por DD-069; en Android no se ofrece (ADR-0005).
//
// Con Google también se inicia sesión: una cuenta de administración que entra por aquí no recibe sesión y ve bajo el
// botón de Google el mismo mensaje que en el inicio de sesión (administracion-app-E08). Nada de esta pantalla lleva al
// panel web (administracion-app-E09).
//
// Arriba, la elección "¿Qué quieres hacer?" (C-256 y C-354; registro-E35): este es el registro de "Pedir", el del
// usuario; "Repartir" lo cambia por el del repartidor y "Unir mi lavandería" por el de la cuenta del socio
// (src/acceso/EleccionDeRegistro.tsx; alta-lavanderias-E40).
//
// El aspecto es el de la imagen a02-registro de la Propuesta 04 de los mocks (tarea 2.3, C-230): encabezado con
// regreso, título grande, subtítulo, Google arriba con la "G" de Google en lugar de la de relleno del mock (DD-133, punto
// 3), "o con tu correo", los campos y el botón a todo lo ancho. El campo "Nombre" del mock entra el 2026-12-15, primero
// y obligatorio (registro-E36; grado D, design.md, decisión del 2026-12-15): la lavandería y el repartidor necesitan saber a quién
// recogen. Del mock no entran la casilla "Acepto…" (registro-E29, bloqueado por DD-080), el botón para ver la contraseña
// ni el texto de ayuda bajo ella: no tienen escenario.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { registrar } from '../src/acceso/api';
import { EleccionDeRegistro } from '../src/acceso/EleccionDeRegistro';
import { googleDisponible } from '../src/acceso/google';
import { TEXTOS_DE_LA_ENTRADA } from '../src/acceso/textos';
import { useEntrada } from '../src/acceso/useEntrada';
import { useRegresar } from '../src/navegacion/regresar';
import { Boton } from '../src/piezas/Boton';
import { BotonDeGoogle } from '../src/piezas/BotonDeGoogle';
import { CampoDeTexto } from '../src/piezas/CampoDeTexto';
import { Enlace } from '../src/piezas/Enlace';
import { FallaConReintento } from '../src/piezas/FallaConReintento';
import { MensajeDeError } from '../src/piezas/MensajeDeError';
import { Panel } from '../src/piezas/Panel';
import { Pantalla } from '../src/piezas/Pantalla';
import { Presentacion } from '../src/piezas/Presentacion';
import { Separador } from '../src/piezas/Separador';
import { espaciado } from '../src/tema/theme';
import { EnlacesLegales } from '../src/textos-legales/EnlacesLegales';

// Los campos del registro, cada uno con su error junto a él: el nombre (registro-E36), el correo, la contraseña y el
// idToken de Google, bajo su botón.
const CAMPOS_DEL_REGISTRO = ['nombre', 'correo', 'password', 'id_token'] as const;

export default function Registro() {
  // "Regresar" y "¿Ya tienes cuenta? Inicia sesión" hacen lo mismo (C-236): vuelven al inicio de sesión que abrió el
  // registro y, si se abrió sin pantalla anterior, lo ponen en su lugar. Así la pila no crece al ir y venir.
  const regresar = useRegresar('/inicio-de-sesion');
  const { enviando, sinConexion, errorGeneral, errorDe, entrarCon, entrarConGoogle } = useEntrada(CAMPOS_DEL_REGISTRO);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');

  const conGoogle = googleDisponible();
  const enviar = () => entrarCon(() => registrar({ nombre, correo, password }));

  return (
    <Pantalla desplazable encabezado={{ titulo: 'Crear cuenta', alRegresar: regresar }}>
      <EleccionDeRegistro elegida="pedir" />
      <Presentacion
        titulo="Crea tu cuenta"
        texto={conGoogle ? 'Con tu correo o con tu cuenta de Google.' : 'Con tu correo.'}
        alineacion="inicio"
      />
      <Panel>
        {conGoogle ? (
          <>
            <View style={estilos.conGoogle}>
              <BotonDeGoogle onPress={entrarConGoogle} />
              <MensajeDeError texto={errorDe('id_token')} />
            </View>
            <Separador texto="o con tu correo" />
          </>
        ) : null}
        <CampoDeTexto
          nombre="nombre"
          etiqueta={TEXTOS_DE_LA_ENTRADA.nombre}
          tipo="nombre"
          valor={nombre}
          alCambiar={setNombre}
          error={errorDe('nombre')}
        />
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
          tipo="contrasena-nueva"
          valor={password}
          alCambiar={setPassword}
          error={errorDe('password')}
        />
        {/* Los dos enlaces legales en una línea, donde el mock pone la casilla. */}
        <EnlacesLegales enLinea />
        <FallaConReintento texto={errorGeneral} alReintentar={sinConexion ? enviar : undefined} />
        <Boton ocupado={enviando} onPress={enviar}>
          Crear cuenta
        </Boton>
      </Panel>
      <Enlace
        pregunta="¿Ya tienes cuenta?"
        texto="Inicia sesión"
        alinear="centro"
        alTocar={regresar}
      />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  // El botón de Google con su error justo debajo.
  conGoogle: {
    gap: espaciado[1],
  },
});
