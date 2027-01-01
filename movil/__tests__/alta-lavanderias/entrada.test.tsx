// Spec: openspec/changes/alta-de-lavanderias/specs/alta-lavanderias/spec.md, alta-lavanderias-E04 (tarea 5.1): cómo
// llega la lavandería a su registro (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1). Con la lectura
// provisional de DD-053 (C-256; la DD sigue abierta): la administración da de alta al socio y le manda el correo con el
// enlace para fijar su contraseña (alta-lavanderias-E32, en el servidor); el socio inicia sesión en la app con su correo
// y esa contraseña, entra al Módulo B por su rol y, sin lavandería, la app le abre el registro de la lavandería.
// También puede crear su cuenta desde el registro, con "Unir mi lavandería" (C-354; alta-lavanderias-E40 y E41).
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado de la
// lavandería (__tests__/apoyo/lavanderia.ts).
import { userEvent } from '@testing-library/react-native';
import { screen, waitFor } from 'expo-router/testing-library';

import { TEXTOS_DE_LA_ENTRADA as TEXTOS } from '../../src/acceso/textos';
import { leerRol } from '../../src/sesion/almacen';
import { abrirLaAppSinSesion, PLATAFORMAS, respuesta, usarElServidorDeLaLavanderia } from '../apoyo/lavanderia';

jest.setTimeout(60_000);

const servidor = usarElServidorDeLaLavanderia('alta-entrada');

const RUTA_DEL_REGISTRO_DE_LA_LAVANDERIA = '/lavanderia/registro';

describe('alta-lavanderias-E04: la lavandería llega a su registro por la entrada', () => {
  test.each(PLATAFORMAS)(
    'alta-lavanderias-E04 — (%s) el socio invitado inicia sesión con la contraseña que fijó y la app le abre el registro de su lavandería',
    async (plataforma) => {
      // La cuenta que creó la administración, todavía sin lavandería.
      servidor().lavanderias = [];
      await abrirLaAppSinSesion(plataforma, '/inicio-de-sesion');
      const persona = userEvent.setup();

      await persona.type(await screen.findByLabelText('Correo electrónico'), 'socio.nuevo@ejemplo.com');
      await persona.type(screen.getByLabelText('Contraseña'), 'contrasena-del-socio');
      await persona.press(screen.getByRole('button', { name: 'Iniciar sesión' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_REGISTRO_DE_LA_LAVANDERIA));
      expect(await screen.findByRole('header', { name: 'Registrar lavandería' })).toBeOnTheScreen();
      await expect(leerRol()).resolves.toBe('lavanderia');
    },
  );
});

/** Desde el registro, la pestaña "Unir mi lavandería". */
async function abrirUnirMiLavanderia(plataforma: (typeof PLATAFORMAS)[number]) {
  await abrirLaAppSinSesion(plataforma, '/registro');
  const persona = userEvent.setup();
  await persona.press(await screen.findByRole('tab', { name: TEXTOS.unir }));
  await waitFor(() => expect(screen).toHavePathname('/registro-de-lavanderia'));
  expect(screen.getByRole('tab', { name: TEXTOS.unir, selected: true })).toBeOnTheScreen();
  return persona;
}

describe('alta-lavanderias-E40: quien tiene una lavandería se une desde el registro', () => {
  test.each(PLATAFORMAS)(
    'alta-lavanderias-E40 — (%s) crea su cuenta y la app le abre el registro de su lavandería',
    async (plataforma) => {
      servidor().lavanderias = [];
      const persona = await abrirUnirMiLavanderia(plataforma);
      expect(screen.getByText(TEXTOS.queSigueAlUnirla)).toBeOnTheScreen();

      await persona.type(screen.getByLabelText(TEXTOS.nombre), 'Ana de prueba');
      await persona.type(screen.getByLabelText('Correo electrónico'), 'socio.nuevo@ejemplo.com');
      await persona.type(screen.getByLabelText('Contraseña'), 'contrasena-del-socio');
      await persona.press(screen.getByRole('button', { name: TEXTOS.crearCuentaYSeguir }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_REGISTRO_DE_LA_LAVANDERIA));
      expect(await screen.findByRole('header', { name: 'Registrar lavandería' })).toBeOnTheScreen();
      await expect(leerRol()).resolves.toBe('lavanderia');
      expect(servidor().registrosDelSocio()).toEqual([
        { nombre: 'Ana de prueba', correo: 'socio.nuevo@ejemplo.com', password: 'contrasena-del-socio' },
      ]);
    },
  );

  test('alta-lavanderias-E40 — "Regresar" vuelve al inicio de sesión sin mandar nada', async () => {
    const persona = await abrirUnirMiLavanderia('android');

    await persona.press(screen.getByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
    expect(servidor().registrosDelSocio()).toEqual([]);
  });
});

describe('alta-lavanderias-E41: un registro que no vale se queda en su pantalla', () => {
  test('alta-lavanderias-E41 — el error del servidor va junto a su campo, lo escrito se queda y no se abre sesión', async () => {
    servidor().interceptar = ({ metodo, ruta }) =>
      metodo === 'POST' && ruta === '/socio/registro'
        ? respuesta(422, { message: 'Ese correo ya tiene una cuenta.', errors: { correo: ['Ese correo ya tiene una cuenta.'] } })
        : undefined;
    const persona = await abrirUnirMiLavanderia('android');
    await persona.type(screen.getByLabelText('Correo electrónico'), 'persona@ejemplo.com');

    await persona.press(screen.getByRole('button', { name: TEXTOS.crearCuentaYSeguir }));

    expect(await screen.findByText('Ese correo ya tiene una cuenta.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Correo electrónico')).toHaveDisplayValue('persona@ejemplo.com');
    expect(screen).toHavePathname('/registro-de-lavanderia');
    await expect(leerRol()).resolves.toBeNull();
  });
});
