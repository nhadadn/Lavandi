// La confirmación de una acción de la administración (suspender, dar de baja, dar de alta, bloquear, mandar un aviso,
// conciliar…), con el diálogo del sistema de cada teléfono, como "Cerrar sesión" (src/sesion/CerrarSesion.tsx) y
// "Eliminar mi cuenta" (src/perfil-usuario/BorrarCuenta.tsx): el título, el texto, "Cancelar" y el botón de la acción.
// Con "Cancelar" no pasa nada. Es la de toda la app (src/piezas/confirmar.ts), que también usan los botones de los
// pedidos de los socios; aquí solo se le da el "Cancelar" de los textos de la administración.
//
// Lo que quita algo o deja a alguien fuera (suspender, dar de baja, bloquear) lleva el botón en rojo: `destructiva`
// (B9 de la auditoría del 2026-12-07; C-263).
import { confirmar as confirmarEnLaApp, type Confirmacion } from '../piezas/confirmar';
import { TEXTOS_DE_LA_ADMINISTRACION } from './textos';

export type { Confirmacion };

export function confirmar(confirmacion: Confirmacion): void {
  confirmarEnLaApp({ cancelar: TEXTOS_DE_LA_ADMINISTRACION.cancelar, ...confirmacion });
}
