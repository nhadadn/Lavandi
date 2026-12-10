// Spec: openspec/changes/estados-del-pedido/specs/estados/spec.md, estados-E25 (tarea 5.2). Al tocar "Marcar como
// recolectado", el pedido de la lavandería no cambia todavía: la app abre la recolección, la misma del repartidor
// (src/piezas/RecoleccionConFotos.tsx), que pide fotos de lo que recolecta, solo con la cámara. "Terminar" manda
// Recolectado y las fotos juntas, comprimidas, en multipart (POST /api/lavanderia/pedidos/{id_publico}/estado con
// estado=recolectado y fotos[0], fotos[1]…), y solo si el servidor las guardó el pedido pasa a Recolectado. Si algo
// falla, el pedido no cambia y las fotos se quedan.
//
// Lo decidió Arthur el 2026-12-07 (C-263, hallazgo A1 de la auditoría de la app), que con C-257 cierra DD-110. Lo que
// comparte con el repartidor (las miniaturas, quitar, el máximo) lo prueba __tests__/repartidor/recoleccion.test.tsx;
// aquí, lo de la lavandería. Que el servidor rechaza Recolectado sin fotos lo prueba
// servidor/tests/Feature/Estados/FotosAlRecolectarTest.php (estados-E26). Se abre la app real con la sesión de una
// cuenta de socio lavandería, en iPhone y en Android, con el servidor simulado (__tests__/apoyo/lavanderia.ts) y la
// cámara y la compresión simuladas (__mocks__/).
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { MENSAJES } from '../../src/acceso/mensajes';
import { contenidoDelArchivo } from '../apoyo/formulario';
import {
  abrirLaAppConSesion,
  NUEVO,
  PLATAFORMAS,
  respuesta,
  RUTA_DE_LOS_PEDIDOS,
  usarElServidorDeLaLavanderia,
  type Plataforma,
} from '../apoyo/lavanderia';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaLavanderia('estados-recoleccion');

// Las simulaciones de __mocks__/, la misma instancia que importa la app.
const camara = ImagePicker as unknown as typeof import('../../__mocks__/expo-image-picker');
const manipulador = ImageManipulator as unknown as typeof import('../../__mocks__/expo-image-manipulator');

const RUTA_DE_LA_RECOLECCION = `${RUTA_DE_LOS_PEDIDOS}/recoleccion/${NUEVO.id_publico}`;
const ESTADO_DE_NUEVO = `/lavanderia/pedidos/${NUEVO.id_publico}/estado`;

/** Una foto de la cámara, vertical, en su propia dirección. */
function fotoDeLaCamara(nombre: string) {
  return { uri: `file:///camara/${nombre}.jpg`, width: 3024, height: 4032, mimeType: 'image/jpeg' };
}

const BOLSAS = fotoDeLaCamara('bolsas');
const ACERCAMIENTO = fotoDeLaCamara('acercamiento');

/** Abre la lista con el pedido aceptado, toca "Marcar como recolectado" y espera la recolección. */
async function abrirLaRecoleccion(plataforma: Plataforma) {
  servidor().poner('aceptado', NUEVO);
  await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);
  const tarjeta = within(await screen.findByTestId(`pedido-${NUEVO.id_publico}`));
  await fireEvent.press(tarjeta.getByRole('button', { name: 'Marcar como recolectado' }));
  await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LA_RECOLECCION));
  await screen.findByRole('header', { name: 'Recolectar pedido' });
}

async function tomar(foto: ReturnType<typeof fotoDeLaCamara>, lugar: number) {
  camara.__fotoDeLaCamara(foto);
  await fireEvent.press(screen.getByRole('button', { name: lugar === 1 ? 'Tomar foto' : 'Tomar otra foto' }));
  await screen.findByLabelText(`Foto ${lugar} de lo que recolectas`);
}

function archivoDe(foto: ReturnType<typeof fotoDeLaCamara>) {
  return { nombre: 'foto.jpg', tipo: 'image/jpeg', contenido: contenidoDelArchivo(manipulador.__preparada(foto.uri)) };
}

describe('estados-E25: la lavandería toma fotos y el pedido pasa a Recolectado', () => {
  test.each(PLATAFORMAS)(
    'estados-E25 — (%s) "Marcar como recolectado" abre la recolección, solo con la cámara, y el pedido todavía no cambia',
    async (plataforma) => {
      await abrirLaRecoleccion(plataforma);

      const pedido = within(screen.getByTestId(`pedido-${NUEVO.id_publico}`));
      expect(pedido.getByText('Pedido 7KQ2M9XA')).toBeOnTheScreen();
      expect(pedido.queryByRole('button', { name: 'Marcar como recolectado' })).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Tomar foto' })).toBeEnabled();
      expect(screen.queryByRole('button', { name: 'Elegir de la galería' })).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Toma una foto para terminar' })).toBeDisabled();
      expect(screen.getByText('Toma de 1 a 5 fotos.')).toBeOnTheScreen();
      expect(servidor().acciones()).toEqual([]);
      expect(servidor().estadoDe(NUEVO)).toBe('aceptado');
    },
  );

  test.each(PLATAFORMAS)(
    'estados-E25 — (%s) "Terminar" manda Recolectado y las fotos juntas, comprimidas; el pedido queda en Recolectado en su lista',
    async (plataforma) => {
      await abrirLaRecoleccion(plataforma);
      await tomar(BOLSAS, 1);
      await tomar(ACERCAMIENTO, 2);

      await fireEvent.press(screen.getByRole('button', { name: 'Terminar' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
      expect(servidor().acciones()).toEqual([
        { ruta: ESTADO_DE_NUEVO, cuerpo: { estado: 'recolectado', fotos: [archivoDe(BOLSAS), archivoDe(ACERCAMIENTO)] } },
      ]);
      expect(servidor().estadoDe(NUEVO)).toBe('recolectado');
      expect(servidor().fotosDe(NUEVO)).toBe(2);
      expect(camara.launchImageLibraryAsync).not.toHaveBeenCalled();
      const tarjeta = within(screen.getByTestId(`pedido-${NUEVO.id_publico}`));
      expect(within(tarjeta.getByTestId('estado-del-pedido')).getByText('Recolectado')).toBeOnTheScreen();
      expect(tarjeta.getByRole('button', { name: 'Marcar como en proceso' })).toBeOnTheScreen();
    },
  );

  // El repartidor ya lo marcó: Recolectado ya no es el paso siguiente de la lavandería (409).
  test('estados-E25 — si Recolectado ya no es el paso siguiente, dice qué pasó, no guarda nada y las fotos se quedan', async () => {
    await abrirLaRecoleccion('android');
    await tomar(BOLSAS, 1);
    servidor().poner('recolectado', NUEVO);

    await fireEvent.press(screen.getByRole('button', { name: 'Terminar' }));

    expect(await screen.findByText('Ese no es el paso siguiente del pedido.')).toBeOnTheScreen();
    expect(screen).toHavePathname(RUTA_DE_LA_RECOLECCION);
    expect(servidor().fotosDe(NUEVO)).toBe(0);
    expect(screen.getByLabelText('Foto 1 de lo que recolectas')).toBeOnTheScreen();
  });

  test('estados-E25 — sin conexión, lo dice con el mensaje general, el pedido no cambia y las fotos se quedan', async () => {
    await abrirLaRecoleccion('ios');
    await tomar(BOLSAS, 1);
    servidor().interceptar = ({ metodo }) => {
      if (metodo === 'POST') {
        throw new TypeError('Network request failed');
      }
      return undefined;
    };

    await fireEvent.press(screen.getByRole('button', { name: 'Terminar' }));

    expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
    expect(servidor().estadoDe(NUEVO)).toBe('aceptado');
    expect(screen.getByLabelText('Foto 1 de lo que recolectas')).toBeOnTheScreen();
  });

  test('estados-E25 — si el servidor rechaza una foto (422), su error va junto a las fotos y el pedido no cambia', async () => {
    await abrirLaRecoleccion('android');
    await tomar(BOLSAS, 1);
    servidor().interceptar = ({ metodo, ruta }) =>
      metodo === 'POST' && ruta === ESTADO_DE_NUEVO
        ? respuesta(422, {
            message: 'La foto es muy pesada. Toma otra.',
            errors: { 'fotos.0': ['La foto es muy pesada. Toma otra.'] },
          })
        : undefined;

    await fireEvent.press(screen.getByRole('button', { name: 'Terminar' }));

    expect(await within(screen.getByTestId('campo-fotos')).findByRole('alert')).toHaveTextContent(
      'La foto es muy pesada. Toma otra.',
    );
    expect(servidor().estadoDe(NUEVO)).toBe('aceptado');
    expect(screen.getByLabelText('Foto 1 de lo que recolectas')).toBeOnTheScreen();
  });
});
