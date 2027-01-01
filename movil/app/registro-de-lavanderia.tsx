// La cuenta de quien une su lavandería, sin sesión (alta-lavanderias-E40 y E41; C-354;
// NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1, "Registro de lavandería"). Pide el nombre, el correo y la
// contraseña. Con la cuenta creada, el servidor abre la sesión y la app entra al Módulo B, que sin lavandería abre su
// registro (app/lavanderia/registro.tsx). La lavandería nace pendiente hasta que la administración la da de alta.
//
// Se llega desde el registro, con la pestaña "Unir mi lavandería" (src/acceso/EleccionDeRegistro.tsx). No ofrece Google:
// la cuenta que nace con Google es de usuario (registro-E16).
import { useState } from 'react';

import { registrarSocio } from '../src/acceso/api';
import { EleccionDeRegistro } from '../src/acceso/EleccionDeRegistro';
import { TEXTOS_DE_LA_ENTRADA as TEXTOS } from '../src/acceso/textos';
import { useEntrada } from '../src/acceso/useEntrada';
import { useRegresar } from '../src/navegacion/regresar';
import { Boton } from '../src/piezas/Boton';
import { CampoDeTexto } from '../src/piezas/CampoDeTexto';
import { Enlace } from '../src/piezas/Enlace';
import { FallaConReintento } from '../src/piezas/FallaConReintento';
import { Panel } from '../src/piezas/Panel';
import { Pantalla } from '../src/piezas/Pantalla';
import { Presentacion } from '../src/piezas/Presentacion';
import { EnlacesLegales } from '../src/textos-legales/EnlacesLegales';

const CAMPOS_DEL_REGISTRO = ['nombre', 'correo', 'password'] as const;

export default function RegistroDeLavanderia() {
  const regresar = useRegresar('/inicio-de-sesion');
  const { enviando, sinConexion, errorGeneral, errorDe, entrarCon } = useEntrada(CAMPOS_DEL_REGISTRO);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');

  const enviar = () => entrarCon(() => registrarSocio({ nombre, correo, password }));

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS.crearCuenta, alRegresar: regresar }}>
      <EleccionDeRegistro elegida="unir" />
      <Presentacion titulo={TEXTOS.uneTuLavanderia} texto={TEXTOS.queSigueAlUnirla} alineacion="inicio" />
      <Panel>
        <CampoDeTexto
          nombre="nombre"
          etiqueta={TEXTOS.nombre}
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
        <EnlacesLegales enLinea />
        <FallaConReintento texto={errorGeneral} alReintentar={sinConexion ? enviar : undefined} />
        <Boton ocupado={enviando} onPress={enviar}>
          {TEXTOS.crearCuentaYSeguir}
        </Boton>
      </Panel>
      <Enlace pregunta="¿Ya tienes cuenta?" texto="Inicia sesión" alinear="centro" alTocar={regresar} />
    </Pantalla>
  );
}
