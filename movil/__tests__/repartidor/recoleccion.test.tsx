// Spec: openspec/changes/repartidor/specs/repartidor/spec.md, repartidor-E32, E33, E34 y E36 (tarea 2.9). Al tocar
// Recolectado, el pedido no cambia todavía: la app abre la recolección, que pide fotos de lo que recolecta, solo con la
// cámara, sin galería ni archivos. El repartidor ve sus miniaturas, puede quitar cualquiera y tomar otra, de una al
// máximo que da el servidor en el paso siguiente; "Terminar" manda Recolectado y las fotos juntas, comprimidas, en
// multipart (POST /api/repartidor/pedidos/{id_publico}/estado con estado=recolectado y fotos[0], fotos[1]…), y solo si
// el servidor las guardó el pedido pasa a Recolectado. Si algo falla, el pedido no cambia y las fotos se quedan.
//
// Lo pidió Arthur el 2026-12-07 (C-257, acta-2026-12-07-stripe-y-papeles.md), que responde DD-110 para la recolección.
// Se abre la app real con la sesión de una cuenta de repartidor activo, en iPhone y en Android, con el servidor simulado
// (__tests__/apoyo/repartidor.ts) y la cámara y la compresión simuladas (__mocks__/). La cámara real y el peso de las
// fotos se prueban en un teléfono real. Que el servidor rechaza Recolectado sin fotos lo prueba
// servidor/tests/Feature/Repartidor/EvidenciaDeRecoleccionTest.php (repartidor-E35).
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { MENSAJES } from '../../src/acceso/mensajes';
import permisosDeLaFoto from '../../src/alta-lavanderias/permisos-de-la-foto.json';
import { COMPRESION_DE_FOTOS } from '../../src/configuracion/fotos';
import { contenidoDelArchivo } from '../apoyo/formulario';
import {
  abrirLaAppConSesion,
  pedidoDelRepartidor,
  PLATAFORMAS,
  PRIMERO,
  respuesta,
  RUTA_DE_LOS_PEDIDOS,
  SEGUNDO,
  usarElServidorDelRepartidor,
  type Plataforma,
} from '../apoyo/repartidor';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDelRepartidor('modulo-c-recoleccion');

// Las simulaciones de __mocks__/, la misma instancia que importa la app.
const camara = ImagePicker as unknown as typeof import('../../__mocks__/expo-image-picker');
const manipulador = ImageManipulator as unknown as typeof import('../../__mocks__/expo-image-manipulator');

const RUTA_DE_LA_RECOLECCION = `${RUTA_DE_LOS_PEDIDOS}/recoleccion/${PRIMERO.id_publico}`;
const ESTADO_DEL_PRIMERO = `/repartidor/pedidos/${PRIMERO.id_publico}/estado`;

/** Una foto de la cámara, vertical y más grande que el lado máximo de la configuración, en su propia dirección. */
function fotoDeLaCamara(nombre: string) {
  return { uri: `file:///camara/${nombre}.jpg`, width: 3024, height: 4032, mimeType: 'image/jpeg' };
}

const BOLSAS = fotoDeLaCamara('bolsas');
const ACERCAMIENTO = fotoDeLaCamara('acercamiento');
const OTRA = fotoDeLaCamara('otra');

/** Abre la lista con el primero aceptado por la lavandería y por él, toca "Recolectado" y espera la recolección. */
async function abrirLaRecoleccion(plataforma: Plataforma) {
  servidor().poner('aceptado', PRIMERO);
  servidor().poner('listo', SEGUNDO);
  await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);
  const tarjeta = within(await screen.findByTestId(`pedido-${PRIMERO.id_publico}`));
  await fireEvent.press(tarjeta.getByRole('button', { name: 'Marcar como recolectado' }));
  await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LA_RECOLECCION));
  await screen.findByRole('header', { name: 'Recolectar pedido' });
}

/** Toma una foto con la cámara y espera su miniatura en ese lugar. */
async function tomar(foto: ReturnType<typeof fotoDeLaCamara>, lugar: number) {
  camara.__fotoDeLaCamara(foto);
  await fireEvent.press(screen.getByRole('button', { name: lugar === 1 ? 'Tomar foto' : 'Tomar otra foto' }));
  await screen.findByLabelText(`Foto ${lugar} de lo que recolectas`);
}

function miniatura(lugar: number) {
  return screen.getByLabelText(`Foto ${lugar} de lo que recolectas`);
}

async function terminar() {
  await fireEvent.press(screen.getByRole('button', { name: 'Terminar' }));
}

/** Lo que debe llegar al servidor de una foto que se tomó: la comprimida, como foto.jpg en JPEG. */
function archivoDe(foto: ReturnType<typeof fotoDeLaCamara>) {
  return { nombre: 'foto.jpg', tipo: 'image/jpeg', contenido: contenidoDelArchivo(manipulador.__preparada(foto.uri)) };
}

describe('repartidor-E32: Recolectado abre la evidencia, solo con la cámara', () => {
  test.each(PLATAFORMAS)(
    'repartidor-E32 — (%s) "Recolectado" abre la recolección con el pedido, sin galería ni archivos, y el pedido todavía no cambia',
    async (plataforma) => {
      await abrirLaRecoleccion(plataforma);

      // El pedido que se recolecta, con la tarjeta del componente 5, sin sus botones.
      const pedido = within(screen.getByTestId(`pedido-${PRIMERO.id_publico}`));
      expect(pedido.getByText('Pedido 7KQ2M9XA')).toBeOnTheScreen();
      expect(pedido.queryByRole('button', { name: 'Marcar como recolectado' })).not.toBeOnTheScreen();
      // Solo la cámara.
      expect(screen.getByRole('button', { name: 'Tomar foto' })).toBeEnabled();
      expect(screen.queryByRole('button', { name: 'Elegir de la galería' })).not.toBeOnTheScreen();
      expect(screen.queryByText(/galer[ií]a|archivo/i)).not.toBeOnTheScreen();
      // Sin fotos no se termina, y el botón dice qué falta.
      expect(screen.getByRole('button', { name: 'Toma una foto para terminar' })).toBeDisabled();
      expect(screen.getByText('Toma de 1 a 5 fotos.')).toBeOnTheScreen();
      // El pedido no cambió.
      expect(servidor().acciones()).toEqual([]);
      expect(servidor().estadoDe(PRIMERO)).toBe('aceptado');
    },
  );

  // El texto llega al Info.plist (alta-lavanderias-E03 lo compara): en iPhone, el permiso dice para qué es la cámara.
  test('repartidor-E32 — en iPhone, el permiso de la cámara dice que también es para las fotos de lo que recolectas', () => {
    expect(permisosDeLaFoto.camara).toMatch(/fotos de lo que recolectas/);
  });

  test('repartidor-E32 — las fotos salen de la cámara: la galería nunca se abre', async () => {
    await abrirLaRecoleccion('ios');

    await tomar(BOLSAS, 1);
    await tomar(ACERCAMIENTO, 2);

    expect(camara.launchCameraAsync).toHaveBeenCalledTimes(2);
    expect(camara.launchImageLibraryAsync).not.toHaveBeenCalled();
  });
});

describe('repartidor-E33: toma una o varias fotos, las ve y puede quitar cualquiera', () => {
  test.each(PLATAFORMAS)(
    'repartidor-E33 — (%s) ve la miniatura de cada foto, quita una y toma otra en su lugar',
    async (plataforma) => {
      await abrirLaRecoleccion(plataforma);

      await tomar(BOLSAS, 1);
      await tomar(ACERCAMIENTO, 2);

      expect(miniatura(1)).toHaveProp('source', { uri: manipulador.__preparada(BOLSAS.uri) });
      expect(miniatura(2)).toHaveProp('source', { uri: manipulador.__preparada(ACERCAMIENTO.uri) });
      expect(screen.getByRole('button', { name: 'Terminar' })).toBeEnabled();

      await fireEvent.press(screen.getByRole('button', { name: 'Quitar la foto 1' }));

      expect(miniatura(1)).toHaveProp('source', { uri: manipulador.__preparada(ACERCAMIENTO.uri) });
      expect(screen.queryByLabelText('Foto 2 de lo que recolectas')).not.toBeOnTheScreen();

      await tomar(OTRA, 2);

      expect(miniatura(2)).toHaveProp('source', { uri: manipulador.__preparada(OTRA.uri) });
    },
  );

  test('repartidor-E33 — con el máximo que da el servidor ya no ofrece tomar otra; al quitar una, vuelve', async () => {
    servidor().fotosDeLaRecoleccion = { minimo: 1, maximo: 2 };
    await abrirLaRecoleccion('android');
    expect(screen.getByText('Toma de 1 a 2 fotos.')).toBeOnTheScreen();

    await tomar(BOLSAS, 1);
    await tomar(ACERCAMIENTO, 2);

    expect(screen.queryByRole('button', { name: 'Tomar otra foto' })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Quitar la foto 2' }));

    expect(screen.getByRole('button', { name: 'Tomar otra foto' })).toBeEnabled();
  });

  test('repartidor-E33 — al quitar la única foto, "Terminar" vuelve a decir qué falta', async () => {
    await abrirLaRecoleccion('ios');
    await tomar(BOLSAS, 1);

    await fireEvent.press(screen.getByRole('button', { name: 'Quitar la foto 1' }));

    expect(screen.getByRole('button', { name: 'Toma una foto para terminar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Tomar foto' })).toBeEnabled();
  });

  test('repartidor-E33 — cada foto se comprime antes de subirla, con el lado máximo y la calidad de la configuración, en JPEG', async () => {
    await abrirLaRecoleccion('ios');

    await tomar(BOLSAS, 1);

    expect(manipulador.__preparaciones()).toEqual([
      {
        fuente: BOLSAS.uri,
        redimension: { height: COMPRESION_DE_FOTOS.ladoMaximoPx },
        guardado: { compress: COMPRESION_DE_FOTOS.calidad, format: 'jpeg' },
        resultado: manipulador.__preparada(BOLSAS.uri),
      },
    ]);
  });

  // Sin escenario propio: sin permiso de la cámara no hay foto, y sin foto no se termina.
  test('repartidor-E33 — sin permiso de la cámara, lo dice y no deja terminar', async () => {
    camara.__respuestaAlPedirLaCamara(camara.PermissionStatus.DENIED);
    await abrirLaRecoleccion('android');

    await fireEvent.press(screen.getByRole('button', { name: 'Tomar foto' }));

    expect(await within(screen.getByTestId('campo-fotos')).findByRole('alert')).toHaveTextContent(
      'Sin permiso de la cámara no podemos tomar la foto. Puedes darlo en los ajustes del teléfono.',
    );
    expect(screen.getByRole('button', { name: 'Toma una foto para terminar' })).toBeDisabled();
  });
});

describe('repartidor-E34: al terminar, las fotos se guardan y el pedido pasa a Recolectado', () => {
  test.each(PLATAFORMAS)(
    'repartidor-E34 — (%s) "Terminar" manda Recolectado y las fotos juntas, comprimidas; el pedido queda en Recolectado en su lista',
    async (plataforma) => {
      await abrirLaRecoleccion(plataforma);
      await tomar(BOLSAS, 1);
      await tomar(ACERCAMIENTO, 2);

      await terminar();

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
      expect(servidor().acciones()).toEqual([
        {
          ruta: ESTADO_DEL_PRIMERO,
          multipart: true,
          cuerpo: { estado: 'recolectado', fotos: [archivoDe(BOLSAS), archivoDe(ACERCAMIENTO)] },
        },
      ]);
      expect(servidor().estadoDe(PRIMERO)).toBe('recolectado');
      // Las fotos quedan ligadas al pedido: el servidor solo dice su tipo y su hora, sin ruta ni URL.
      expect(servidor().evidenciasDe(PRIMERO)).toEqual([
        { tipo: 'recoleccion', tomada_en: expect.any(String) },
        { tipo: 'recoleccion', tomada_en: expect.any(String) },
      ]);
      // Sigue en curso, ya en Recolectado, sin botón: lo que sigue le toca a la lavandería.
      const tarjeta = within(screen.getByTestId(`pedido-${PRIMERO.id_publico}`));
      expect(within(tarjeta.getByTestId('estado-del-pedido')).getByText('Recolectado')).toBeOnTheScreen();
      expect(tarjeta.queryByRole('button', { name: 'Marcar como recolectado' })).not.toBeOnTheScreen();
    },
  );
});

describe('repartidor-E36: si algo falla, el pedido no cambia y las fotos no se pierden', () => {
  // La lavandería ya marcó Recolectado desde su módulo: Recolectado ya no es el paso siguiente del repartidor (409).
  test.each(PLATAFORMAS)(
    'repartidor-E36 — (%s) si Recolectado ya no es el paso siguiente, dice qué pasó, no guarda nada y las fotos se quedan',
    async (plataforma) => {
      await abrirLaRecoleccion(plataforma);
      await tomar(BOLSAS, 1);
      servidor().poner('recolectado', PRIMERO);

      await terminar();

      expect(await screen.findByText('Ese no es el paso siguiente del pedido.')).toBeOnTheScreen();
      expect(screen).toHavePathname(RUTA_DE_LA_RECOLECCION);
      expect(servidor().evidenciasDe(PRIMERO)).toEqual([]);
      expect(miniatura(1)).toHaveProp('source', { uri: manipulador.__preparada(BOLSAS.uri) });
    },
  );

  test('repartidor-E36 — sin conexión, lo dice con el mensaje general, el pedido no cambia y las fotos se quedan para intentarlo otra vez', async () => {
    await abrirLaRecoleccion('ios');
    await tomar(BOLSAS, 1);
    await tomar(ACERCAMIENTO, 2);
    servidor().interceptar = ({ metodo }) => {
      if (metodo === 'POST') {
        throw new TypeError('Network request failed');
      }
      return undefined;
    };

    await terminar();

    expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
    expect(servidor().estadoDe(PRIMERO)).toBe('aceptado');
    expect(miniatura(1)).toBeOnTheScreen();
    expect(miniatura(2)).toBeOnTheScreen();

    // Con la conexión de vuelta, las mismas fotos salen.
    servidor().interceptar = null;
    await terminar();

    await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
    expect(servidor().estadoDe(PRIMERO)).toBe('recolectado');
    expect(servidor().acciones().at(-1)?.cuerpo).toEqual({
      estado: 'recolectado',
      fotos: [archivoDe(BOLSAS), archivoDe(ACERCAMIENTO)],
    });
  });

  test.each(PLATAFORMAS)(
    'repartidor-E36 — (%s) si el servidor rechaza una foto (422), su error va junto a las fotos y el pedido no cambia',
    async (plataforma) => {
      await abrirLaRecoleccion(plataforma);
      await tomar(BOLSAS, 1);
      await tomar(ACERCAMIENTO, 2);
      servidor().interceptar = ({ metodo, ruta }) =>
        metodo === 'POST' && ruta === ESTADO_DEL_PRIMERO
          ? respuesta(422, {
              message: 'La foto es muy pesada. Toma otra.',
              errors: { 'fotos.1': ['La foto es muy pesada. Toma otra.'] },
            })
          : undefined;

      await terminar();

      expect(await within(screen.getByTestId('campo-fotos')).findByRole('alert')).toHaveTextContent(
        'La foto es muy pesada. Toma otra.',
      );
      expect(screen).toHavePathname(RUTA_DE_LA_RECOLECCION);
      expect(servidor().estadoDe(PRIMERO)).toBe('aceptado');
      expect(miniatura(2)).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'repartidor-E36 — (%s) mientras manda, se bloquea: un doble toque recolecta una sola vez y las fotos no cambian',
    async (plataforma) => {
      await abrirLaRecoleccion(plataforma);
      await tomar(BOLSAS, 1);
      let soltar: () => void = () => {};
      servidor().interceptar = ({ metodo, ruta }) => {
        if (metodo !== 'POST' || ruta !== ESTADO_DEL_PRIMERO) {
          return undefined;
        }
        return new Promise((resolver) => {
          soltar = () => {
            servidor().poner('recolectado', PRIMERO);
            servidor().interceptar = null;
            resolver(
              respuesta(200, {
                pedido: pedidoDelRepartidor('recolectado', 'aceptado', PRIMERO, [
                  { tipo: 'recoleccion', tomada_en: '2026-12-03T17:45:00Z' },
                ]),
              }),
            );
          };
        });
      };

      await terminar();
      await terminar();

      expect(servidor().acciones()).toHaveLength(1);
      expect(screen.getByRole('button', { name: 'Terminar' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Tomar otra foto' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Quitar la foto 1' })).toBeDisabled();

      soltar();

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
      expect(servidor().acciones()).toHaveLength(1);
    },
  );

  // Sin escenario propio: "Regresar" vuelve a la lista sin marcar nada.
  test('repartidor-E36 — "Regresar" vuelve a la lista sin marcar Recolectado', async () => {
    await abrirLaRecoleccion('android');
    await tomar(BOLSAS, 1);

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
    expect(servidor().acciones()).toEqual([]);
    expect(servidor().estadoDe(PRIMERO)).toBe('aceptado');
  });

  // Sin escenario propio: abierta sin el pedido en su lista (la lista no ha llegado), no hay qué recolectar.
  test('repartidor-E36 — abierta sin el pedido en su lista, dice que el pedido ya cambió y no ofrece tomar fotos', async () => {
    servidor().poner('aceptado', PRIMERO);

    await abrirLaAppConSesion('ios', RUTA_DE_LA_RECOLECCION);

    expect(await screen.findByText('El pedido ya cambió. Revisa cómo está.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tomar foto' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Terminar' })).not.toBeOnTheScreen();
    expect(servidor().acciones()).toEqual([]);
  });
});
