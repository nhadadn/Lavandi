// La salida de la app cuando el servidor ya no reconoce la sesión (un 401): la cierra como "Cerrar sesión" y abre el
// inicio de sesión como primera pantalla (registro-E13; administracion-app-E05; A12 de la auditoría del 2026-12-07,
// C-263). La usan src/sesion/VigilanteDeLaSesion.tsx, para toda la app, y el cliente de la administración
// (src/administracion/api.ts). La sesión se cierra una sola vez: lo decide ProveedorDeSesion con cerrarVencida().
import { useCallback } from 'react';

import { useAbrirComoPrimera } from '../navegacion/regresar';
import { useSesion } from './ProveedorDeSesion';

/** Cierra la sesión de ese token, si sigue abierta, y abre el inicio de sesión. La función no cambia con la sesión. */
export function useSalidaPorSesionVencida(): (token: string) => Promise<void> {
  const { cerrarVencida } = useSesion();
  const abrirComoPrimera = useAbrirComoPrimera();

  return useCallback(
    async (token: string) => {
      if (await cerrarVencida(token)) {
        // Se vacía la pila: "atrás" ya no regresa a las pantallas de la sesión que venció.
        abrirComoPrimera('/inicio-de-sesion');
      }
    },
    [cerrarVencida, abrirComoPrimera],
  );
}
