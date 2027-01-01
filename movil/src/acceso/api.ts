// Cliente de la API de acceso: registro, sesión, Google y recuperación de la contraseña
// (openspec/changes/registro-e-inicio-de-sesion). Toda consulta sale de la dirección base del entorno (base-E07).
// Ninguna función lanza: cada una devuelve un Resultado que la pantalla lee.
import { pedir, pedirConEstado, type Falla, type Resultado, type ResultadoConEstado } from '../configuracion/api';

export type { ErroresPorCampo, Falla, Resultado } from '../configuracion/api';

/** La cuenta como la devuelve el servidor. Nunca trae la contraseña (registro-E06). */
export interface Usuario {
  id_publico: string;
  correo: string;
  /** El rol de la cuenta, que dice a qué módulo de la app entra (registro-E33): "usuario", "lavanderia"… */
  rol: string | null;
}

/** Lo que devuelven el registro, el inicio de sesión y Google. */
export interface SesionNueva {
  token: string;
  usuario: Usuario;
}

/**
 * Por qué no se abrió la sesión. Además de las fallas generales, el 403 de una cuenta sin ningún rol de la app: el
 * servidor no le da token (registro-E33) y la pantalla muestra el aviso (administracion-app-E09).
 */
export type FallaDeEntrada = Falla | { ok: false; motivo: 'sin-acceso' };

export type ResultadoDeEntrada<T> = { ok: true; datos: T } | FallaDeEntrada;

export interface Credenciales {
  correo: string;
  password: string;
}

/** Lo que pide el registro: el nombre, obligatorio desde el 2026-12-15 (registro-E36), y las credenciales. */
export interface DatosDelRegistro extends Credenciales {
  nombre: string;
}

/** POST /registro: crea la cuenta con el rol de usuario y abre su sesión (registro-E01, E04 y E36). */
export function registrar({ nombre, ...credenciales }: DatosDelRegistro): Promise<Resultado<SesionNueva>> {
  return pedir<SesionNueva>('registro', { metodo: 'POST', cuerpo: { nombre, ...soloCredenciales(credenciales) } });
}

/** POST /socio/registro: crea la cuenta de quien une su lavandería y abre su sesión (alta-lavanderias-E40). */
export function registrarSocio({ nombre, ...credenciales }: DatosDelRegistro): Promise<Resultado<SesionNueva>> {
  return pedir<SesionNueva>('socio/registro', { metodo: 'POST', cuerpo: { nombre, ...soloCredenciales(credenciales) } });
}

/** POST /sesion: abre la sesión con el correo y la contraseña (registro-E07 y E09). */
export function iniciarSesion(credenciales: Credenciales): Promise<ResultadoDeEntrada<SesionNueva>> {
  return pedirLaSesion('sesion', soloCredenciales(credenciales));
}

/** GET /cuenta: la propia cuenta, con el token (registro-E10 y E11). */
export async function consultarCuenta(token: string): Promise<Resultado<{ usuario: Usuario }>> {
  return (await consultarCuentaConEstado(token)).resultado;
}

/**
 * GET /cuenta, con el código HTTP de la respuesta: el 403 dice que la cuenta no tiene ningún rol de la app
 * (registro-E33).
 */
export function consultarCuentaConEstado(token: string): Promise<ResultadoConEstado<{ usuario: Usuario }>> {
  return pedirConEstado<{ usuario: Usuario }>('cuenta', { metodo: 'GET', token });
}

/**
 * DELETE /sesion: el servidor revoca el token (registro-E12 y E13). Con el token de Firebase que la app registró con la
 * sesión, el servidor además lo borra, y los avisos de la cuenta ya no van a ese teléfono (avisos-E05). Sin él, solo
 * cierra la sesión: es el teléfono sin permiso de avisos.
 */
export function cerrarSesionEnServidor(token: string, tokenDelTelefono?: string): Promise<Resultado<void>> {
  return pedir<void>('sesion', {
    metodo: 'DELETE',
    token,
    ...(tokenDelTelefono ? { cuerpo: { token_fcm: tokenDelTelefono } } : {}),
  });
}

/**
 * POST /sesion/google: el servidor valida el idToken y abre la sesión (registro-E16 y E19). A la cuenta de administración
 * le responde 422 en id_token, sin token: no entra con Google (administracion-app-E08).
 */
export function iniciarSesionConGoogle(idToken: string): Promise<ResultadoDeEntrada<SesionNueva>> {
  return pedirLaSesion('sesion/google', { id_token: idToken });
}

// Una ruta que abre la sesión. Su 403 dice que la cuenta no tiene acceso a la app (registro-E33). Nunca lanza.
async function pedirLaSesion(ruta: string, cuerpo: unknown): Promise<ResultadoDeEntrada<SesionNueva>> {
  const { resultado, estado } = await pedirConEstado<SesionNueva>(ruta, { metodo: 'POST', cuerpo });
  return !resultado.ok && estado === 403 ? { ok: false, motivo: 'sin-acceso' } : resultado;
}

/** POST /contrasena/olvido: pide el enlace de recuperación; la respuesta es la misma exista o no la cuenta (E26). */
export function pedirRecuperacion(correo: string): Promise<Resultado<{ message: string }>> {
  return pedir<{ message: string }>('contrasena/olvido', { metodo: 'POST', cuerpo: { correo } });
}

// Solo el correo y la contraseña: la app nunca manda un rol (registro-E01).
function soloCredenciales({ correo, password }: Credenciales): Credenciales {
  return { correo, password };
}
