// Spec: openspec/changes/registro-e-inicio-de-sesion/specs/registro/spec.md, registro-E35, y
// openspec/changes/repartidor/specs/repartidor/spec.md, repartidor-E04. La entrada de cada papel (C-256; A8 de la
// auditoría del 2026-12-07; C-354): al registrarse, la persona elige "¿Qué quieres hacer?". "Pedir" es el registro del
// usuario (Módulo A), "Repartir" el del repartidor (Módulo C) y "Unir mi lavandería" el del socio lavandería (Módulo B;
// alta-lavanderias-E40, en alta-lavanderias/entrada.test.tsx). Cambiar de uno a otro no apila pantallas: "atrás" vuelve
// al inicio de sesión.
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, sin sesión, con el servidor
// simulado del repartidor (__tests__/apoyo/repartidor.ts). Los textos son los del archivo de textos de la entrada.
import { userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { act, screen, waitFor } from 'expo-router/testing-library';

import { TEXTOS_DE_LA_ENTRADA as TEXTOS } from '../../src/acceso/textos';
import { abrirLaAppSinSesion, PLATAFORMAS, RUTA_DEL_REGISTRO, usarElServidorDelRepartidor } from '../apoyo/repartidor';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

usarElServidorDelRepartidor('registro-eleccion');

/** Desde el inicio de sesión, "Regístrate" abre el registro encima. */
async function abrirElRegistroDesdeElInicioDeSesion(plataforma: (typeof PLATAFORMAS)[number]) {
  await abrirLaAppSinSesion(plataforma, '/inicio-de-sesion');
  await userEvent.setup().press(await screen.findByRole('link', { name: '¿No tienes cuenta? Regístrate' }));
  await waitFor(() => expect(screen).toHavePathname('/registro'));
}

describe('registro-E35 y repartidor-E04: el registro pregunta "¿Qué quieres hacer?"', () => {
  test.each(PLATAFORMAS)(
    'registro-E35 — (%s) el registro abre con la pregunta, "Pedir" elegida, y las tres opciones',
    async (plataforma) => {
      await abrirElRegistroDesdeElInicioDeSesion(plataforma);

      expect(await screen.findByText(TEXTOS.queQuieresHacer)).toBeOnTheScreen();
      expect(screen.getByRole('tab', { name: TEXTOS.pedir, selected: true })).toBeOnTheScreen();
      expect(screen.getByRole('tab', { name: TEXTOS.repartir, selected: false })).toBeOnTheScreen();
      expect(screen.getByRole('tab', { name: TEXTOS.unir, selected: false })).toBeOnTheScreen();
      expect(screen.getAllByRole('tab')).toHaveLength(3);
      expect(screen.getByRole('header', { name: 'Crea tu cuenta' })).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'repartidor-E04 — (%s) "Repartir" lleva al registro del repartidor, con su pestaña elegida, y "atrás" vuelve al inicio de sesión',
    async (plataforma) => {
      await abrirElRegistroDesdeElInicioDeSesion(plataforma);

      await userEvent.setup().press(screen.getByRole('tab', { name: TEXTOS.repartir }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_REGISTRO));
      expect(await screen.findByRole('header', { name: 'Registro de repartidor' })).toBeOnTheScreen();
      expect(screen.getByRole('tab', { name: TEXTOS.repartir, selected: true })).toBeOnTheScreen();
      expect(screen.getByLabelText('Tipo de vehículo')).toBeOnTheScreen();

      // Cambiar de registro no apila: debajo sigue el inicio de sesión.
      await act(() => router.back());
      expect(screen).toHavePathname('/inicio-de-sesion');
      expect(router.canGoBack()).toBe(false);
    },
  );

  test('registro-E35 — desde el registro del repartidor, "Pedir" vuelve al registro del usuario sin apilarlo', async () => {
    const persona = userEvent.setup();
    await abrirElRegistroDesdeElInicioDeSesion('android');
    await persona.press(screen.getByRole('tab', { name: TEXTOS.repartir }));
    await screen.findByRole('header', { name: 'Registro de repartidor' });

    await persona.press(screen.getByRole('tab', { name: TEXTOS.pedir }));

    await waitFor(() => expect(screen).toHavePathname('/registro'));
    expect(await screen.findByRole('header', { name: 'Crea tu cuenta' })).toBeOnTheScreen();
    await act(() => router.back());
    expect(screen).toHavePathname('/inicio-de-sesion');
  });

  test('registro-E35 — tocar la pestaña de la pantalla abierta no hace nada', async () => {
    await abrirElRegistroDesdeElInicioDeSesion('ios');

    await userEvent.setup().press(screen.getByRole('tab', { name: TEXTOS.pedir }));

    expect(screen).toHavePathname('/registro');
    expect(router.canGoBack()).toBe(true);
  });
});
