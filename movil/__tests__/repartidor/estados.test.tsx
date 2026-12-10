// Spec: openspec/changes/repartidor/specs/repartidor/spec.md, repartidor-E19 y repartidor-E20 (tarea 2.4). El
// repartidor mueve el pedido que aceptó con los botones Recolectado → En tránsito → Entregado, en ese orden
// (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo C #3; componente 5 del design system). La tarjeta ofrece un solo
// botón, el del paso siguiente que da el servidor en "siguiente", y lo manda con POST
// /api/repartidor/pedidos/{id_publico}/estado; nunca uno de un salto ni de un regreso, y ninguno antes de aceptar. Entre
// Recolectado y Listo le toca a la lavandería (Módulo B #3): ahí el repartidor no tiene botón. Si ese ya no es el paso
// siguiente (409), el pedido no cambia: la app muestra el mensaje del servidor y vuelve a consultar. Recolectado y
// Entregado abren su propia pantalla, con sus fotos (repartidor-E32 y E23): lo de la tarjeta se prueba aquí con En
// tránsito, y lo de la recolección en recoleccion.test.tsx.
//
// Cómo ve el usuario estos estados espera DD-022 y DD-140 (repartidor-E22). Se abre la app real con la sesión de una
// cuenta de repartidor activo, en iPhone y en Android, con el servidor simulado (__tests__/apoyo/repartidor.ts) y los
// temporizadores falsos de Jest, para que la consulta cada 30 segundos traiga lo que marca la lavandería.
import * as ImagePicker from 'expo-image-picker';
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { AppState, type NativeEventSubscription } from 'react-native';

import { MENSAJES } from '../../src/acceso/mensajes';
import {
  abrirLaAppConSesion,
  pedidoDelRepartidor,
  PLATAFORMAS,
  PRIMERO,
  respuesta,
  RUTA_DE_LOS_PEDIDOS,
  SEGUNDO,
  usarElServidorDelRepartidor,
  type DatosDelPedido,
  type Plataforma,
} from '../apoyo/repartidor';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

// ADR-0007: cada 30 segundos.
const TREINTA_SEGUNDOS = 30_000;

const servidor = usarElServidorDelRepartidor('modulo-c-estados');

// La simulación de __mocks__/, la misma instancia que importa la app.
const camara = ImagePicker as unknown as typeof import('../../__mocks__/expo-image-picker');

const ESTADO_DEL_PRIMERO = `/repartidor/pedidos/${PRIMERO.id_publico}/estado`;

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(AppState, 'addEventListener').mockImplementation(
    () => ({ remove: () => {} }) as NativeEventSubscription,
  );
});

afterEach(() => {
  jest.useRealTimers();
});

/** Avanza el reloj falso y deja que lleguen las respuestas. */
async function pasan(milisegundos: number) {
  await act(() => jest.advanceTimersByTimeAsync(milisegundos));
}

function tarjeta(pedido: DatosDelPedido) {
  return within(screen.getByTestId(`pedido-${pedido.id_publico}`));
}

function estadoDe(pedido: DatosDelPedido) {
  return within(tarjeta(pedido).getByTestId('estado-del-pedido'));
}

/** Los botones que ofrece la tarjeta, por su nombre. */
function botones(pedido: DatosDelPedido): string[] {
  return tarjeta(pedido)
    .queryAllByRole('button')
    .map((boton) => boton.props.accessibilityLabel ?? within(boton).queryAllByText(/.+/)[0]?.props.children);
}

async function abrirLosPedidos(plataforma: Plataforma) {
  await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);
  await screen.findByTestId(`pedido-${PRIMERO.id_publico}`);
}

async function tocar(pedido: DatosDelPedido, boton: string) {
  await fireEvent.press(tarjeta(pedido).getByRole('button', { name: boton }));
}

/**
 * Marca Recolectado: el botón de la tarjeta abre la recolección, que pide las fotos de lo que recolecta (C-257,
 * repartidor-E32 a E34); aquí, con una foto de la cámara y "Terminar".
 */
async function marcarRecolectado(pedido: DatosDelPedido) {
  await tocar(pedido, 'Marcar como recolectado');
  await waitFor(() => expect(screen).toHavePathname(`${RUTA_DE_LOS_PEDIDOS}/recoleccion/${pedido.id_publico}`));
  camara.__fotoDeLaCamara({ uri: 'file:///camara/recoleccion.jpg', width: 3024, height: 4032 });
  await fireEvent.press(await screen.findByRole('button', { name: 'Tomar foto' }));
  await screen.findByLabelText('Foto 1 de lo que recolectas');
  await fireEvent.press(screen.getByRole('button', { name: 'Terminar' }));
  await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
}

/**
 * Marca Entregado: el botón de la tarjeta abre la entrega, que pide la foto de la entrega (C-263, repartidor-E23 y E24);
 * aquí, con una foto de la cámara y "Marcar entregado".
 */
async function marcarEntregado(pedido: DatosDelPedido) {
  await tocar(pedido, 'Marcar como entregado');
  await waitFor(() => expect(screen).toHavePathname(`${RUTA_DE_LOS_PEDIDOS}/entrega/${pedido.id_publico}`));
  camara.__fotoDeLaCamara({ uri: 'file:///camara/entrega.jpg', width: 3024, height: 4032 });
  await fireEvent.press(await screen.findByRole('button', { name: 'Tomar foto' }));
  await screen.findByLabelText('La foto de la evidencia');
  await fireEvent.press(await screen.findByRole('button', { name: 'Marcar entregado' }));
  await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
}

describe('repartidor-E19: el repartidor avanza el pedido en orden', () => {
  test.each(PLATAFORMAS)(
    'repartidor-E19 — (%s) marca Recolectado, luego En tránsito y luego Entregado, y el pedido pasa por los tres en ese orden',
    async (plataforma) => {
      servidor().poner('aceptado', PRIMERO);
      await abrirLosPedidos(plataforma);
      expect(botones(PRIMERO)).toEqual(['Marcar como recolectado']);

      await marcarRecolectado(PRIMERO);

      await waitFor(() => expect(estadoDe(PRIMERO).getByText('Recolectado')).toBeOnTheScreen());
      // Entre Recolectado y Listo le toca a la lavandería: el repartidor no tiene botón.
      expect(botones(PRIMERO)).toEqual([]);
      expect(servidor().estadoDe(PRIMERO)).toBe('recolectado');

      // La lavandería marca En proceso y Listo; la consulta cada 30 segundos lo trae.
      servidor().poner('listo', PRIMERO);
      await pasan(TREINTA_SEGUNDOS);
      await waitFor(() => expect(botones(PRIMERO)).toEqual(['Marcar como en tránsito']));

      await tocar(PRIMERO, 'Marcar como en tránsito');

      await waitFor(() => expect(estadoDe(PRIMERO).getByText('En tránsito')).toBeOnTheScreen());
      expect(botones(PRIMERO)).toEqual(['Marcar como entregado']);
      expect(servidor().estadoDe(PRIMERO)).toBe('en_entrega');

      await marcarEntregado(PRIMERO);

      await waitFor(() => expect(servidor().estadoDe(PRIMERO)).toBe('entregado'));
      // Entregado ya no está en curso: sale de su lista y va a su historial (repartidor-E25).
      await waitFor(() => expect(screen.queryByTestId(`pedido-${PRIMERO.id_publico}`)).not.toBeOnTheScreen());
      expect(servidor().acciones().map(({ ruta, cuerpo }) => ({ ruta, estado: (cuerpo as { estado: string }).estado })))
        .toEqual([
          { ruta: ESTADO_DEL_PRIMERO, estado: 'recolectado' },
          { ruta: ESTADO_DEL_PRIMERO, estado: 'en_entrega' },
          { ruta: ESTADO_DEL_PRIMERO, estado: 'entregado' },
        ]);
    },
  );

  test.each(PLATAFORMAS)(
    'repartidor-E19 — (%s) si la lavandería ya marcó En proceso de entrega, su botón siguiente es Entregado',
    async (plataforma) => {
      servidor().poner('en_entrega', PRIMERO);

      await abrirLosPedidos(plataforma);

      expect(estadoDe(PRIMERO).getByText('En tránsito')).toBeOnTheScreen();
      expect(botones(PRIMERO)).toEqual(['Marcar como entregado']);
    },
  );

  test.each(PLATAFORMAS)(
    'repartidor-E19 — (%s) mientras manda, la tarjeta se bloquea: un doble toque marca una sola vez',
    async (plataforma) => {
      servidor().poner('listo', PRIMERO);
      await abrirLosPedidos(plataforma);
      let soltar: () => void = () => {};
      servidor().interceptar = ({ metodo, ruta }) => {
        if (metodo !== 'POST' || ruta !== ESTADO_DEL_PRIMERO) {
          return undefined;
        }
        return new Promise((resolver) => {
          soltar = () => {
            servidor().poner('en_entrega', PRIMERO);
            servidor().interceptar = null;
            resolver(respuesta(200, { pedido: pedidoDelRepartidor('en_entrega', 'aceptado', PRIMERO) }));
          };
        });
      };

      await tocar(PRIMERO, 'Marcar como en tránsito');
      await tocar(PRIMERO, 'Marcar como en tránsito');

      expect(servidor().acciones()).toHaveLength(1);
      expect(tarjeta(PRIMERO).getByRole('button', { name: 'Marcar como en tránsito' })).toBeDisabled();

      await act(async () => soltar());

      await waitFor(() => expect(estadoDe(PRIMERO).getByText('En tránsito')).toBeOnTheScreen());
      expect(servidor().acciones()).toHaveLength(1);
    },
  );
});

describe('repartidor-E20: no se salta, no se retrocede y no se mueve antes de aceptar', () => {
  test.each(PLATAFORMAS)(
    'repartidor-E20 — (%s) sin aceptar no hay botón de estado: solo Aceptar y Rechazar',
    async (plataforma) => {
      servidor().ofrecer(PRIMERO, 'aceptado');

      await abrirLosPedidos(plataforma);

      expect(botones(PRIMERO)).toEqual(['Rechazar', 'Aceptar']);
    },
  );

  test('repartidor-E20 — en Recolectado, En proceso y Listo no hay botón de un salto ni de un regreso', async () => {
    servidor().poner('recolectado', PRIMERO);
    servidor().poner('en_proceso', SEGUNDO);

    await abrirLosPedidos('android');

    expect(botones(PRIMERO)).toEqual([]);
    expect(botones(SEGUNDO)).toEqual([]);
    expect(tarjeta(PRIMERO).queryByRole('button', { name: 'Marcar como entregado' })).not.toBeOnTheScreen();
    expect(tarjeta(PRIMERO).queryByRole('button', { name: 'Marcar como en tránsito' })).not.toBeOnTheScreen();
  });

  test.each(PLATAFORMAS)(
    'repartidor-E20 — (%s) si ese ya no es el paso siguiente, muestra el mensaje del servidor, el pedido no cambia y lo vuelve a consultar',
    async (plataforma) => {
      servidor().poner('listo', PRIMERO);
      await abrirLosPedidos(plataforma);
      // Mientras tanto, la lavandería ya marcó En proceso de entrega, el mismo paso que En tránsito.
      servidor().poner('en_entrega', PRIMERO);

      await tocar(PRIMERO, 'Marcar como en tránsito');

      expect(await screen.findByText('Ese no es el paso siguiente del pedido.')).toBeOnTheScreen();
      await waitFor(() => expect(botones(PRIMERO)).toEqual(['Marcar como entregado']));
      expect(estadoDe(PRIMERO).getByText('En tránsito')).toBeOnTheScreen();
      expect(servidor().estadoDe(PRIMERO)).toBe('en_entrega');
      expect(servidor().acciones()).toHaveLength(1);
    },
  );

  test('repartidor-E20 — si su oferta sigue sin aceptar, muestra "Primero acepta el pedido." y vuelve a ofrecer Aceptar', async () => {
    servidor().poner('listo', PRIMERO);
    await abrirLosPedidos('ios');
    servidor().poner('listo', PRIMERO, 'ofrecido');

    await tocar(PRIMERO, 'Marcar como en tránsito');

    expect(await screen.findByText('Primero acepta el pedido.')).toBeOnTheScreen();
    await waitFor(() => expect(botones(PRIMERO)).toEqual(['Rechazar', 'Aceptar']));
    expect(servidor().estadoDe(PRIMERO)).toBe('listo');
  });

  // Sin escenario propio: sin conexión, los mensajes generales de la app, y el pedido sigue igual.
  test('repartidor-E20 — sin conexión, lo dice con el mensaje general y el botón sigue a la mano', async () => {
    servidor().poner('listo', PRIMERO);
    await abrirLosPedidos('android');
    servidor().interceptar = ({ metodo }) => {
      if (metodo === 'POST') {
        throw new TypeError('Network request failed');
      }
      return undefined;
    };

    await tocar(PRIMERO, 'Marcar como en tránsito');

    expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
    expect(tarjeta(PRIMERO).getByRole('button', { name: 'Marcar como en tránsito' })).toBeEnabled();
    expect(servidor().estadoDe(PRIMERO)).toBe('listo');
  });
});
