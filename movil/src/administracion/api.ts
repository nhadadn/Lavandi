// El cliente de la API de la administración (ADR-0022, decisión 7; design.md, sección 3): todas sus rutas van bajo
// /api/administracion, con el token de la sesión. Lo usan todas las pantallas del módulo, cada una con el contrato de su
// ruta en su propia carpeta de src/administracion/. Va sobre el cliente mínimo de la app (src/configuracion/api.ts) y,
// como las demás consultas, nunca lanza: devuelve un Resultado.
//
// Lo que agrega para la administración:
// - un 401 de cualquier ruta (el token venció, o se revocó al cerrar la sesión o al crear una contraseña nueva) borra la
//   sesión del teléfono y abre el inicio de sesión como primera pantalla, como "Cerrar sesión" (administracion-app-E05;
//   ADR-0018, decisión 1). Lo hace con useSalidaPorSesionVencida(), la misma salida que ahora usa toda la app por
//   src/sesion/VigilanteDeLaSesion.tsx (A12 de la auditoría del 2026-12-07): la sesión se cierra una sola vez;
// - un 409, la acción que otra sesión ya hizo, sale como conflicto, con el mensaje del servidor (design.md, sección 3);
// - un 404, el registro que no existe (ADR-0019, decisión 3), sale como que no existe, con el mensaje del servidor;
// - un 422 sale con el error de cada campo, como en el resto de la app.
import { useCallback } from 'react';

import { pedirConEstado, type Falla, type Peticion, type ResultadoConEstado } from '../configuracion/api';
import { useSesion } from '../sesion/ProveedorDeSesion';
import { useSalidaPorSesionVencida } from '../sesion/useSalidaPorSesionVencida';

export type { ErroresPorCampo } from '../configuracion/api';

/** El prefijo de las rutas de la administración en la API: /api/administracion/… */
export const PREFIJO_DE_LA_ADMINISTRACION = 'administracion';

/** Por qué no salió una petición: las fallas generales de la app, el conflicto (409) y el registro que no existe (404). */
export type FallaDeLaAdministracion =
  | Falla
  | { ok: false; motivo: 'conflicto'; mensaje?: string }
  | { ok: false; motivo: 'no-existe'; mensaje?: string };

export type ResultadoDeLaAdministracion<T> = { ok: true; datos: T } | FallaDeLaAdministracion;

/** Una petición a la administración: la de siempre, sin el token, que lo pone el cliente. */
export type PeticionALaAdministracion = Omit<Peticion, 'token'>;

/**
 * Pide una ruta de la administración, como "lavanderias" o "lavanderias/<id_publico>/suspension", sin el prefijo. Sin
 * petición, es un GET.
 */
export type PedirALaAdministracion = <T>(
  ruta: string,
  peticion?: PeticionALaAdministracion,
) => Promise<ResultadoDeLaAdministracion<T>>;

/**
 * El cliente de la administración para una pantalla del módulo, con la sesión abierta. La función que devuelve no cambia
 * mientras siga la misma sesión, así que sirve para armar la consulta periódica (src/estados/useConsultaPeriodica.ts).
 * Con un 401 entrega la falla "sin-sesion" después de borrar la sesión y abrir el inicio de sesión: la pantalla ya no se
 * ve y no tiene nada que mostrar.
 */
export function useApiDeLaAdministracion(): PedirALaAdministracion {
  const { token } = useSesion();
  // Un 401 cierra la sesión solo si llegó con el token de la sesión abierta, y una vez: no la cierra otra consulta que
  // recibe el 401 a la vez, ni uno que llega tarde, cuando la sesión ya se cerró o ya es otra (ProveedorDeSesion,
  // cerrarVencida()).
  const salir = useSalidaPorSesionVencida();

  const pedir = useCallback(
    async <T>(
      ruta: string,
      peticion: PeticionALaAdministracion = { metodo: 'GET' },
    ): Promise<ResultadoDeLaAdministracion<T>> => {
      // Las pantallas del módulo solo se ven con sesión (app/_layout.tsx); sin token no hay a quién preguntar.
      if (!token) {
        return { ok: false, motivo: 'sin-sesion' };
      }
      const resultado = await pedirConElToken<T>(token, ruta, peticion);
      if (!resultado.ok && resultado.motivo === 'sin-sesion') {
        await salir(token);
      }
      return resultado;
    },
    [token, salir],
  );

  return pedir;
}

/**
 * La petición a una ruta de la administración con ese token, leída como la lee el cliente del módulo: el 409 y el 404
 * con su propio motivo. No hace nada con la sesión: un 401 sale como "sin-sesion" y lo atiende quien llama, como
 * useApiDeLaAdministracion(). Nunca lanza.
 */
export async function pedirConElToken<T>(
  token: string,
  ruta: string,
  peticion: PeticionALaAdministracion = { metodo: 'GET' },
): Promise<ResultadoDeLaAdministracion<T>> {
  const respuesta = await pedirConEstado<T>(`${PREFIJO_DE_LA_ADMINISTRACION}/${ruta.replace(/^\/+/, '')}`, {
    ...peticion,
    token,
  });
  return conLasFallasDeLaAdministracion(respuesta);
}

// El 409 y el 404 con su propio motivo, cada uno con el mensaje del servidor; lo demás, como lo leyó el cliente de la app.
function conLasFallasDeLaAdministracion<T>({
  resultado,
  estado,
}: ResultadoConEstado<T>): ResultadoDeLaAdministracion<T> {
  if (resultado.ok) {
    return resultado;
  }
  const mensaje = 'mensaje' in resultado ? resultado.mensaje : undefined;
  if (estado === 409) {
    return { ok: false, motivo: 'conflicto', mensaje };
  }
  if (estado === 404) {
    return { ok: false, motivo: 'no-existe', mensaje };
  }
  return resultado;
}
