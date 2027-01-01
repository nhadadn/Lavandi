// Invitar socio lavandería, el alta del socio desde la administración en la app (NSV-2026-001-v8.pdf:19:ANEXO A,
// Sección A.3, Módulo D #1, "Alta, baja, suspensión y edición de socios."; C-256; administracion-app-E82; lectura
// provisional de DD-053). Se abre con "Invitar socio lavandería" en la lista de lavanderías. Lleva el correo del socio y,
// si se quiere, su nombre; "Mandar invitación" los manda como se escribieron (POST /api/administracion/lavanderias/
// invitaciones). El servidor crea la cuenta de socio lavandería y le manda el correo con el enlace para crear su
// contraseña; con ella, el socio entra a la app y registra su lavandería, que aparece en la lista como pendiente
// (alta-lavanderias-E04 y E32). Si el correo ya es de un socio, le vuelve a mandar el enlace (alta-lavanderias-E34).
//
// La app no valida por su cuenta: el error de cada campo es el del servidor, junto a su campo. Con la invitación
// mandada, la pantalla lo dice, vacía los campos para mandar otra y ofrece volver a la lista. Con un 401, el cliente de la
// administración ya volvió al inicio de sesión (administracion-app-E05).
//
// Las propuestas de los mocks no la dibujan: se arma como "Escribir aviso" (app/administracion/avisos/nuevo.tsx), con
// los campos arriba y el botón fijo abajo, y con los textos de la acción del panel.
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { CONTRATO_DE_LA_INVITACION } from '../../../src/administracion/lavanderias/api';
import {
  invitacionMandada,
  TEXTOS_DE_LAS_LAVANDERIAS as TEXTOS,
} from '../../../src/administracion/lavanderias/textos';
import { useInvitacionDeSocio } from '../../../src/administracion/lavanderias/useInvitacionDeSocio';
import { RUTAS_DE_LAS_SECCIONES } from '../../../src/administracion/rutas';
import { useRegresar } from '../../../src/navegacion/regresar';
import { Boton } from '../../../src/piezas/Boton';
import { CampoDeTexto } from '../../../src/piezas/CampoDeTexto';
import { Grupo } from '../../../src/piezas/Grupo';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { letra } from '../../../src/tema/letra';
import { color, tipografia } from '../../../src/tema/theme';

export default function InvitarSocio() {
  const regresar = useRegresar(RUTAS_DE_LAS_SECCIONES.lavanderias);
  const envio = useInvitacionDeSocio();
  const [correo, setCorreo] = useState('');
  const [nombre, setNombre] = useState('');

  function vaciar() {
    setCorreo('');
    setNombre('');
  }

  return (
    <Pantalla
      desplazable
      encabezado={{ titulo: TEXTOS.invitarSocio, alRegresar: regresar }}
      acciones={
        <>
          <MensajeDeError texto={envio.aviso} />
          <Boton ocupado={envio.enviando} onPress={() => envio.mandar({ correo, nombre }, vaciar)}>
            {TEXTOS.mandarInvitacion}
          </Boton>
          <Boton variante="secundario" onPress={regresar}>
            {TEXTOS.volverALasLavanderias}
          </Boton>
        </>
      }
    >
      <Parrafo alineacion="inicio">{TEXTOS.queHaceLaInvitacion}</Parrafo>
      <Grupo>
        <CampoDeTexto
          nombre={CONTRATO_DE_LA_INVITACION.correo}
          etiqueta={TEXTOS.correoDelSocio}
          tipo="correo"
          valor={correo}
          alCambiar={setCorreo}
          error={envio.errorDe(CONTRATO_DE_LA_INVITACION.correo)}
        />
        <CampoDeTexto
          nombre={CONTRATO_DE_LA_INVITACION.nombre}
          etiqueta={TEXTOS.nombreDelSocio}
          valor={nombre}
          alCambiar={setNombre}
          error={envio.errorDe(CONTRATO_DE_LA_INVITACION.nombre)}
        />
      </Grupo>
      {envio.mandada ? (
        <Text accessibilityRole="alert" style={[estilos.mandada, letra('cuerpo', 'semifuerte')]}>
          {invitacionMandada(envio.mandada)}
        </Text>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  mandada: {
    color: color.estado.exito,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.normal,
  },
});
