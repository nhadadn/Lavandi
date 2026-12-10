// Escucha los 401 de toda la app (alVencerLaSesion(), en src/configuracion/api.ts): con uno, la sesión se revocó o
// venció, así que la cierra y abre el inicio de sesión, en el módulo que sea, como ya lo hacía la administración (A12
// de la auditoría del 2026-12-07; C-263). Sin él, las pantallas del usuario, de la lavandería y del repartidor se
// quedaban con el error general. Va en app/_layout.tsx, junto a las pantallas; no pinta nada.
import { useEffect } from 'react';

import { alVencerLaSesion } from '../configuracion/api';
import { useSalidaPorSesionVencida } from './useSalidaPorSesionVencida';

export function VigilanteDeLaSesion() {
  const salir = useSalidaPorSesionVencida();

  useEffect(() => alVencerLaSesion((token) => void salir(token)), [salir]);

  return null;
}
