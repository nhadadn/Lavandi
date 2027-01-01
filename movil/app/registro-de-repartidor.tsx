// El registro del repartidor, del Módulo C (openspec/changes/repartidor, repartidor-E01 y E02;
// NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo C #1: "Registro del repartidor con nombre, teléfono, correo, foto de
// perfil y tipo de vehículo"). Va sin sesión. La persona escribe sus datos y su contraseña (ADR-0005: correo y contraseña
// para todos los roles), toma su foto o la elige de su galería, y envía: la app comprime la foto con los parámetros de
// configuración (ADR-0006) y manda el registro en multipart (POST /api/repartidor/registro). Los cinco datos son
// obligatorios (design.md, lectura 4): el servidor dice cuál falta o no vale, y la app lo muestra junto a su campo.
//
// Con el registro guardado, el servidor abre la sesión, como el registro del usuario, y la app entra al módulo del
// repartidor, que muestra que su registro espera la autorización (app/repartidor/espera.tsx): el alta corresponde a EL
// CLIENTE, en el panel (repartidor-E05). Mientras manda, el botón se bloquea. Sin conexión, sin escenario propio: los
// mensajes generales de la app, y lo escrito se queda.
//
// La persona llega aquí desde el registro, con la elección "¿Qué quieres hacer?" (C-256; repartidor-E04 y
// registro-E35; src/acceso/EleccionDeRegistro.tsx): este es el registro de "Repartir", y "Pedir" lo cambia por el del
// usuario sin apilarlo. Es la lectura provisional de DD-053; la DD sigue abierta. "Regresar" vuelve a la pantalla que
// abrió el registro, o lleva al inicio de sesión si no hay ninguna. Con la sesión abierta no se ve (app/_layout.tsx).
//
// La composición es la de la imagen c01-registro de la Propuesta 04: el título, "Tus datos" con la foto de perfil arriba,
// y "Enviar registro". La contraseña no está en el mock: la pide ADR-0005. No tiene componente en el design system
// (design.md, Open Questions): se arma con las piezas y los tokens (ADR-0013).
import { EleccionDeRegistro } from '../src/acceso/EleccionDeRegistro';
import { useEntrada } from '../src/acceso/useEntrada';
import { useRegresar } from '../src/navegacion/regresar';
import { Boton } from '../src/piezas/Boton';
import { FallaConReintento } from '../src/piezas/FallaConReintento';
import { Pantalla } from '../src/piezas/Pantalla';
import { Parrafo } from '../src/piezas/Parrafo';
import { TituloDeSeccion } from '../src/piezas/TituloDeSeccion';
import { CAMPOS_DEL_REGISTRO, registrarRepartidor } from '../src/repartidor/api';
import { FormularioDelRepartidor, useDatosDelRepartidor } from '../src/repartidor/FormularioDelRepartidor';
import { TEXTOS_DEL_REPARTIDOR as TEXTOS } from '../src/repartidor/textos';

export default function RegistroDelRepartidor() {
  const regresar = useRegresar('/inicio-de-sesion');
  const { enviando, sinConexion, errorGeneral, errorDe, entrarCon } = useEntrada(CAMPOS_DEL_REGISTRO);
  const [datos, setDatos] = useDatosDelRepartidor();

  function enviar() {
    if (enviando) {
      return;
    }
    void entrarCon(() => registrarRepartidor(datos));
  }

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS.registro, alRegresar: regresar }}>
      <EleccionDeRegistro elegida="repartir" />
      <Parrafo alineacion="inicio">{TEXTOS.queSigue}</Parrafo>
      <TituloDeSeccion>{TEXTOS.tusDatos}</TituloDeSeccion>
      <FormularioDelRepartidor
        datos={datos}
        alCambiar={setDatos}
        errorDe={errorDe}
        enviando={enviando}
        laFoto={TEXTOS.tuFotoDePerfil}
      />
      <FallaConReintento texto={errorGeneral} alReintentar={sinConexion ? enviar : undefined} />
      <Boton ocupado={enviando} onPress={enviar}>
        {TEXTOS.enviarRegistro}
      </Boton>
    </Pantalla>
  );
}
