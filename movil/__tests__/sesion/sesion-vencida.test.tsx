// Con la sesión revocada o vencida, la app común lleva al inicio de sesión, como ya lo hacía la administración
// (administracion-app-E05): un 401 de cualquier pantalla del usuario, de la lavandería o del repartidor borra la sesión
// del teléfono y abre el inicio de sesión como primera pantalla (registro-E13; ADR-0018, decisión 1; hallazgo A12 de la
// auditoría del 2026-12-07, C-263). Un 401 que llega con otro token, el de una sesión que ya no es la abierta, no la
// cierra.
//
// Auditoría: vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md, A12
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado de la
// lavandería (__tests__/apoyo/lavanderia.ts), que también tiene la cuenta del usuario.
import { renderHook } from '@testing-library/react-native';
import { act, screen, waitFor } from 'expo-router/testing-library';

import { MENSAJES } from '../../src/acceso/mensajes';
import { pedir } from '../../src/configuracion/api';
import { borrarToken, leerRol, leerToken } from '../../src/sesion/almacen';
import { ProveedorDeSesion, useSesion } from '../../src/sesion/ProveedorDeSesion';
import {
  abrirLaAppConSesion,
  CUENTAS,
  PLATAFORMAS,
  prepararElTelefonoConSesion,
  respuesta,
  RUTA_DE_LOS_PEDIDOS,
  TOKEN,
  usarElServidorDeLaLavanderia,
} from '../apoyo/lavanderia';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaLavanderia('sesion-vencida');

/** Las peticiones para revocar un token: "DELETE /sesion Bearer <token>". */
function revocaciones(): string[] {
  return servidor()
    .peticiones()
    .filter(({ metodo, ruta }) => metodo === 'DELETE' && ruta === '/sesion')
    .map(({ autorizacion }) => `DELETE /sesion ${autorizacion}`);
}

/** La sesión se revoca en el servidor después de abrir la app: GET /cuenta pasa, y todo lo demás responde 401. */
function revocarDespuesDeEntrar() {
  servidor().interceptar = ({ metodo, ruta }) =>
    (metodo === 'GET' && ruta === '/cuenta') || (metodo === 'DELETE' && ruta === '/sesion')
      ? undefined
      : respuesta(401, { message: 'Unauthenticated.' });
}

async function esperarElInicioDeSesion() {
  await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
  expect(await screen.findByLabelText('Contraseña')).toBeOnTheScreen();
  await expect(leerToken()).resolves.toBeNull();
  await expect(leerRol()).resolves.toBeNull();
}

describe('A12: con la sesión revocada, la app común lleva al inicio de sesión', () => {
  test.each(PLATAFORMAS)(
    'A12 — (%s) la lavandería: el 401 de sus pedidos borra la sesión del teléfono y abre el inicio de sesión',
    async (plataforma) => {
      revocarDespuesDeEntrar();

      await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);

      await esperarElInicioDeSesion();
      // La revoca una sola vez, aunque varias consultas reciban el 401.
      expect(revocaciones()).toEqual([`DELETE /sesion Bearer ${TOKEN}`]);
      // "Atrás" ya no vuelve a sus pedidos.
      expect(screen.queryByRole('header', { name: 'Pedidos activos' })).not.toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'A12 — (%s) el usuario: el 401 de "Mis pedidos" borra la sesión del teléfono y abre el inicio de sesión',
    async (plataforma) => {
      servidor().cuenta = CUENTAS.usuario;
      revocarDespuesDeEntrar();

      await abrirLaAppConSesion(plataforma, '/pedidos');

      await esperarElInicioDeSesion();
      expect(revocaciones()).toEqual([`DELETE /sesion Bearer ${TOKEN}`]);
    },
  );
});

describe('registro-E42: la app dice por qué cerró la sesión', () => {
  test.each(PLATAFORMAS)(
    'registro-E42 — (%s) al volver a abrirla con la sesión pasada de su tope sin uso, pide entrar otra vez y lo dice',
    async (plataforma) => {
      servidor().interceptar = () => respuesta(401, { message: 'Unauthenticated.' });

      await abrirLaAppConSesion(plataforma);

      await esperarElInicioDeSesion();
      expect(await screen.findByText(MENSAJES.sesionCerrada)).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)('registro-E42 — (%s) con la app abierta, también lo dice', async (plataforma) => {
    revocarDespuesDeEntrar();

    await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);

    await esperarElInicioDeSesion();
    expect(await screen.findByText(MENSAJES.sesionCerrada)).toBeOnTheScreen();
  });

  test('registro-E42 — sin una sesión guardada, el inicio de sesión no dice que se cerró', async () => {
    await prepararElTelefonoConSesion('android');
    await borrarToken();
    const { result } = await renderHook(() => useSesion(), { wrapper: ProveedorDeSesion });

    await waitFor(() => expect(result.current.estado).toBe('sin-sesion'));
    expect(result.current.aviso).toBeNull();
  });

  test('registro-E42 — si la persona cierra su sesión, no sale el aviso', async () => {
    await prepararElTelefonoConSesion('android');
    const { result } = await renderHook(() => useSesion(), { wrapper: ProveedorDeSesion });
    await waitFor(() => expect(result.current.estado).toBe('con-sesion'));

    await act(() => result.current.cerrar());

    expect(result.current.estado).toBe('sin-sesion');
    expect(result.current.aviso).toBeNull();
  });
});

describe('A12: solo un 401 con el token de la sesión abierta la cierra', () => {
  test('A12 — un 401 de una petición con otro token no cierra la sesión abierta', async () => {
    await prepararElTelefonoConSesion('android');
    const { result } = await renderHook(() => useSesion(), { wrapper: ProveedorDeSesion });
    await waitFor(() => expect(result.current.estado).toBe('con-sesion'));
    servidor().interceptar = () => respuesta(401, { message: 'Unauthenticated.' });

    await act(async () => {
      await pedir('lavanderia/pedidos', { metodo: 'GET', token: 'token-de-una-sesion-anterior' });
    });
    let cerrada = false;
    await act(async () => {
      cerrada = await result.current.cerrarVencida('token-de-una-sesion-anterior');
    });

    expect(cerrada).toBe(false);
    expect(result.current.estado).toBe('con-sesion');
    await expect(leerToken()).resolves.toBe(TOKEN);
  });

  test('A12 — con el token de la sesión abierta la cierra una sola vez', async () => {
    await prepararElTelefonoConSesion('ios');
    const { result } = await renderHook(() => useSesion(), { wrapper: ProveedorDeSesion });
    await waitFor(() => expect(result.current.estado).toBe('con-sesion'));

    const cerradas: boolean[] = [];
    await act(async () => {
      cerradas.push(...(await Promise.all([result.current.cerrarVencida(TOKEN), result.current.cerrarVencida(TOKEN)])));
    });

    expect(cerradas).toEqual([true, false]);
    expect(result.current.estado).toBe('sin-sesion');
    await expect(leerToken()).resolves.toBeNull();
  });
});
