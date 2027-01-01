// Spec: openspec/changes/repartidor/specs/repartidor/spec.md, repartidor-E50 a E52. La lavandería ve a sus repartidores
// y registra a uno desde la app; queda pendiente de que la administración lo autorice (C-320, opción B de DD-152; fuera
// del contrato). Se abre la app real con la sesión de una cuenta de socio lavandería y el servidor simulado
// (__tests__/apoyo/lavanderia.ts); las reglas las prueba servidor/tests/Feature/Repartidor/RepartidoresDeLaLavanderiaTest.php.
import * as ImagePicker from 'expo-image-picker';
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { MENSAJES } from '../../src/acceso/mensajes';
import {
  abrirLaAppConSesion,
  LAVANDERIA_DEL_SOCIO,
  PLATAFORMAS,
  respuesta,
  RUTA_DE_LOS_PEDIDOS,
  usarElServidorDeLaLavanderia,
  type Plataforma,
} from '../apoyo/lavanderia';
import { elegirElVehiculo } from '../apoyo/vehiculo';

jest.setTimeout(60_000);

const servidor = usarElServidorDeLaLavanderia('mis-repartidores');
const camara = ImagePicker as unknown as { __fotoDeLaCamara(foto: object): void };

const RUTA = '/lavanderia/repartidores';
const API = `/socio/lavanderias/${LAVANDERIA_DEL_SOCIO.id_publico}/repartidores`;
const DATOS: [string, string, string][] = [
  ['nombre', 'Nombre', 'Dora de prueba'],
  ['telefono', 'Teléfono', '618 123 4567'],
  ['correo', 'Correo electrónico', 'dora@ejemplo.com'],
  ['password', 'Contraseña', 'contrasena-de-prueba'],
];
const VEHICULO = 'Camioneta';

async function abrirMisRepartidores(plataforma: Plataforma = 'android') {
  await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);
  await fireEvent.press(await screen.findByRole('link', { name: 'Mis repartidores' }));
  await waitFor(() => expect(screen).toHavePathname(RUTA));
}

async function abrirElRegistroYLlenarlo(plataforma: Plataforma = 'android') {
  await abrirMisRepartidores(plataforma);
  await fireEvent.press(await screen.findByRole('button', { name: 'Registrar repartidor' }));
  await waitFor(() => expect(screen).toHavePathname(`${RUTA}/nuevo`));
  for (const [, etiqueta, valor] of DATOS) {
    await fireEvent.changeText(screen.getByLabelText(etiqueta), valor);
  }
  await elegirElVehiculo(VEHICULO);
  camara.__fotoDeLaCamara({ uri: 'file:///camara/dora.jpg', width: 3000, height: 4000 });
  await fireEvent.press(screen.getByRole('button', { name: 'Tomar foto' }));
  await screen.findByLabelText('Su foto de perfil');
}

async function enviar() {
  await fireEvent.press(screen.getByRole('button', { name: 'Registrar repartidor' }));
}

test('repartidor-E51 — ve a los suyos con su vehículo, su teléfono y cómo está cada uno', async () => {
  servidor().misRepartidores = [
    { id_publico: 'a', nombre: 'Ana de prueba', telefono: '6180000000', tipo_vehiculo: 'Motocicleta', estado: 'activo' },
    { id_publico: 'b', nombre: 'Beto de prueba', telefono: '6180000001', tipo_vehiculo: 'Auto', estado: 'suspendido' },
  ];
  await abrirMisRepartidores();

  const ana = within(await screen.findByTestId('repartidor-a'));
  expect(ana.getByText('Ana de prueba')).toBeOnTheScreen();
  expect(ana.getByText('Motocicleta · 6180000000')).toBeOnTheScreen();
  expect(ana.getByText('Activo: le puedes asignar pedidos')).toBeOnTheScreen();
  expect(within(screen.getByTestId('repartidor-b')).getByText('Suspendido por la administración')).toBeOnTheScreen();
});

test('repartidor-E51 — sin ninguno, lo dice y ofrece registrar uno', async () => {
  await abrirMisRepartidores();
  expect(await screen.findByText('Todavía no tienes repartidores.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Registrar repartidor' })).toBeEnabled();
});

test.each(PLATAFORMAS)(
  'repartidor-E50 — (%s) registra a uno con sus datos y su foto, vuelve a la lista y sale esperando la autorización',
  async (plataforma) => {
    await abrirElRegistroYLlenarlo(plataforma);
    await enviar();

    await waitFor(() => expect(screen).toHavePathname(RUTA));
    const dora = within(await screen.findByTestId('repartidor-01jd8x6m3v2c9q4w5e7r8t0rp9'));
    expect(dora.getByText('Dora de prueba')).toBeOnTheScreen();
    expect(dora.getByText('Espera la autorización de la administración')).toBeOnTheScreen();

    const envios = servidor().envios();
    expect(envios).toHaveLength(1);
    expect(envios[0]).toMatchObject({
      metodo: 'POST',
      ruta: API,
      multipart: true,
      cuerpo: { ...Object.fromEntries(DATOS.map(([campo, , valor]) => [campo, valor])), tipo_vehiculo: VEHICULO, foto: { tipo: 'image/jpeg' } },
    });
  },
);

test('repartidor-E52 — el error del servidor va junto a su campo y lo escrito se queda', async () => {
  servidor().interceptar = ({ metodo, ruta }) =>
    metodo === 'POST' && ruta === API
      ? respuesta(422, { message: 'x', errors: { correo: ['Ese correo ya tiene una cuenta.'] } })
      : undefined;
  await abrirElRegistroYLlenarlo();
  await enviar();

  expect(await within(screen.getByTestId('campo-correo')).findByText('Ese correo ya tiene una cuenta.')).toBeOnTheScreen();
  expect(screen).toHavePathname(`${RUTA}/nuevo`);
  expect(screen.getByLabelText('Nombre')).toHaveDisplayValue('Dora de prueba');
});

test('repartidor-E50 — sin conexión lo dice, y "Intentar de nuevo" lo manda otra vez', async () => {
  await abrirElRegistroYLlenarlo();
  servidor().interceptar = () => Promise.reject(new TypeError('Network request failed'));
  await enviar();
  expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();

  servidor().interceptar = null;
  await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));
  await waitFor(() => expect(screen).toHavePathname(RUTA));
});
