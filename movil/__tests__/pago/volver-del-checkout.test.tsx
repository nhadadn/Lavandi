// Spec: openspec/changes/pago/specs/pago/spec.md, pago-E32 y pago-E33 (tarea 7.4). Lo que vio Arthur en su teléfono
// (C-296): al cerrar la página de pago sin pagar, la espera decía "Tu pago sigue en revisión… si elegiste OXXO" aunque
// no se había pagado. Ahora la espera pregunta al servidor qué dice la pasarela de la orden ("espera" en
// GET /api/pagos/{id_publico}) y distingue el pago sin completar, con "Intentar de nuevo", de la ficha de OXXO que espera
// el pago en la tienda. Y la pantalla de pago y la confirmación dicen cuánto se paga: el precio estimado del pedido, el
// monto de su cobro, sin el envío (pago-E32).
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), con el servidor simulado del pago (__tests__/apoyo/pago.ts).
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import {
  abrir,
  limpiarElServidor,
  navegador,
  PEDIDO,
  PLATAFORMAS,
  prepararElServidor,
  RUTA_DE_LA_ESPERA,
  RUTA_DEL_PAGO,
  URL_DEL_CHECKOUT,
  type Plataforma,
  type ServidorDelPago,
} from '../apoyo/pago';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const BASE = 'http://api.prueba.invalid/pago-volver';
const RUTA_DE_LA_CONFIRMACION = `/pedido/confirmacion/${PEDIDO}`;
const CINCO_SEGUNDOS = 5_000;

let servidor: ServidorDelPago;

afterEach(() => {
  limpiarElServidor();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

/** Avanza el reloj falso y deja que lleguen las respuestas. */
async function pasan(milisegundos: number) {
  await act(() => jest.advanceTimersByTimeAsync(milisegundos));
}

async function abrirLaEspera(plataforma: Plataforma) {
  await abrir(plataforma, RUTA_DE_LA_ESPERA);
  await waitFor(() => expect(servidor.consultasDelCobro()).toBe(1));
}

/** El título de la espera, en el contenido de la pantalla (el encabezado dice "Pago"). */
function tituloDelContenido(nombre: string) {
  return within(screen.getByTestId('contenido')).queryByRole('header', { name: nombre });
}

describe('pago-E33: la espera distingue el pago sin completar de la ficha de OXXO', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    servidor = prepararElServidor(BASE);
  });

  test.each(PLATAFORMAS)(
    'pago-E33 — (%s) si la persona cerró la página de pago sin pagar, dice que no se completó el pago, deja de consultar y "Intentar de nuevo" abre la pantalla de pago',
    async (plataforma) => {
      servidor.espera = 'sin_completar';
      await abrirLaEspera(plataforma);

      expect(await screen.findByRole('header', { name: 'No se completó el pago' })).toBeOnTheScreen();
      expect(
        screen.getByText('Cerraste la página de pago antes de terminar. Tu pedido sigue esperando su pago.'),
      ).toBeOnTheScreen();
      expect(tituloDelContenido('Procesando pago')).not.toBeOnTheScreen();
      expect(screen.queryByText(/OXXO/)).not.toBeOnTheScreen();
      expect(screen.queryByText('Tu pago sigue en revisión')).not.toBeOnTheScreen();
      await pasan(CINCO_SEGUNDOS * 4);
      expect(servidor.consultasDelCobro()).toBe(1);

      await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_PAGO));
    },
  );

  test('pago-E33 — sin completar, "Ver mis pedidos" abre la lista, donde el pedido sigue por pagar', async () => {
    servidor.espera = 'sin_completar';
    await abrirLaEspera('android');

    await fireEvent.press(await screen.findByRole('button', { name: 'Ver mis pedidos' }));

    await waitFor(() => expect(screen).toHavePathname('/pedidos'));
  });

  test.each(PLATAFORMAS)(
    'pago-E33 — (%s) si la persona eligió OXXO y su ficha espera el pago, lo dice, deja de consultar, y "Ver mi ficha" la vuelve a abrir y sigue esperando',
    async (plataforma) => {
      servidor.espera = 'pago_en_tienda';
      await abrirLaEspera(plataforma);

      expect(await screen.findByRole('header', { name: 'Tu ficha de OXXO está lista' })).toBeOnTheScreen();
      expect(
        screen.getByText(
          'Paga tu ficha en cualquier tienda OXXO. Tu pedido se confirma cuando recibamos tu pago; mientras tanto queda por pagar en Mis pedidos.',
        ),
      ).toBeOnTheScreen();
      expect(screen.queryByText('No se completó el pago')).not.toBeOnTheScreen();
      await pasan(CINCO_SEGUNDOS * 2);
      expect(servidor.consultasDelCobro()).toBe(1);

      await fireEvent.press(screen.getByRole('button', { name: 'Ver mi ficha' }));

      // El mismo checkout del cobro, que es la página de la ficha; al volver, otra consulta, en la misma espera.
      await waitFor(() => expect(servidor.pedidosDeCheckout()).toEqual([{ pedido: PEDIDO }]));
      expect(navegador.openAuthSessionAsync.mock.calls[0][0]).toBe(URL_DEL_CHECKOUT);
      await waitFor(() => expect(servidor.consultasDelCobro()).toBe(2));
      expect(screen).toHavePathname(RUTA_DE_LA_ESPERA);
      expect(await screen.findByRole('header', { name: 'Tu ficha de OXXO está lista' })).toBeOnTheScreen();
    },
  );

  test('pago-E33 — mientras el pago va en camino, sigue en "Procesando pago" y consulta hasta que el servidor lo da por pagado', async () => {
    servidor.espera = 'pago_en_camino';
    await abrirLaEspera('ios');

    expect(tituloDelContenido('Procesando pago')).toBeOnTheScreen();
    await pasan(CINCO_SEGUNDOS);
    expect(servidor.consultasDelCobro()).toBe(2);
    expect(tituloDelContenido('Procesando pago')).toBeOnTheScreen();

    servidor.cobro = 'pagado';
    await pasan(CINCO_SEGUNDOS);
    await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LA_CONFIRMACION));
  });
});

describe('pago-E32: la pantalla de pago y la confirmación dicen cuánto se paga', () => {
  beforeEach(() => {
    servidor = prepararElServidor(BASE);
  });

  test.each(PLATAFORMAS)(
    'pago-E32 — (%s) "Paga tu pedido" dice el total a pagar, el precio estimado por los kilos y el servicio, que no incluye el envío y cuándo se paga (C-299)',
    async (plataforma) => {
      await abrir(plataforma, RUTA_DEL_PAGO);

      // El total y cuándo se paga, en su tarjeta (base-E16).
      const total = within(within(await screen.findByTestId('lo-que-pagas')).getByTestId('total-a-pagar'));
      expect(total.getByText('Total a pagar')).toBeOnTheScreen();
      expect(total.getByText('$180.00')).toBeOnTheScreen();
      expect(total.getByText('Precio estimado por 10 kg de Lavado estándar. No incluye el envío.')).toBeOnTheScreen();
      expect(
        screen.getByText(
          'Pagas ahora el precio estimado. Después, la lavandería acepta tu pedido y pasamos por tu ropa en el horario que elegiste. No incluye el envío.',
        ),
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Pagar' })).toBeEnabled();
    },
  );

  test('pago-E32 — si el pedido no llega, la pantalla de pago se muestra sin el total y se puede pagar igual', async () => {
    servidor.interceptar = ({ ruta }) => (ruta === `/pedidos/${PEDIDO}` ? Promise.reject(new TypeError('Network request failed')) : undefined);
    await abrir('android', RUTA_DEL_PAGO);

    expect(await screen.findByRole('button', { name: 'Pagar' })).toBeEnabled();
    expect(screen.queryByTestId('total-a-pagar')).not.toBeOnTheScreen();
  });

  test.each(PLATAFORMAS)(
    'pago-E32 — (%s) la confirmación dice lo que se pagó, con los kilos del pedido y sin el envío',
    async (plataforma) => {
      servidor.cobro = 'pagado';
      await abrir(plataforma, RUTA_DE_LA_CONFIRMACION);

      expect(await screen.findByRole('header', { name: '¡Pedido confirmado!' })).toBeOnTheScreen();
      expect(within(screen.getByTestId('dato-kilos')).getByText('10 kg')).toBeOnTheScreen();
      const pagaste = within(screen.getByTestId('renglon-pagaste'));
      expect(pagaste.getByText('Pagaste')).toBeOnTheScreen();
      expect(pagaste.getByText('$180.00')).toBeOnTheScreen();
      expect(pagaste.getByText('Precio estimado por 10 kg de Lavado estándar. No incluye el envío.')).toBeOnTheScreen();
    },
  );
});
