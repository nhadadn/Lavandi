// Spec: openspec/changes/pedidos-de-la-lavanderia/specs/pedidos-lavanderia/spec.md, pedidos-lavanderia-E07 y E24 a E28,
// con la respuesta de la app al 409 de pedidos-lavanderia-E08. La lavandería acepta un pedido que espera su respuesta
// (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2: "Aceptar o rechazar con motivo") y dice el día y la hora en
// que estará lista la ropa (Orden de Cambio 3, punto I, sin firmar al 2026-12-30: C-370): "Aceptar" abre su pantalla, que
// no deja seguir sin elegirlos; al mandarlos (POST /api/lavanderia/pedidos/{id_publico}/aceptar con { fecha, hora }), la
// app vuelve a la lista y la tarjeta se ve aceptada, con la hora y ya sin Aceptar ni Rechazar.
//
// Se abre la app real con la sesión de una cuenta de socio lavandería, en iPhone y en Android, con el servidor simulado
// (__tests__/apoyo/lavanderia.ts), que acepta como el real: solo desde "Por aceptar" y solo con el día y la hora.
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { MENSAJES } from '../../src/acceso/mensajes';
import {
  abrirLaAppConSesion,
  NUEVO,
  OTRO,
  pedidoEn,
  PLATAFORMAS,
  respuesta,
  RUTA_DE_LOS_PEDIDOS,
  usarElServidorDeLaLavanderia,
  type DatosDelPedido,
  type Plataforma,
} from '../apoyo/lavanderia';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaLavanderia('lavanderia-aceptar');

const ACEPTAR_NUEVO = `/lavanderia/pedidos/${NUEVO.id_publico}/aceptar`;
const RUTA_DE_LA_ACEPTACION = `${RUTA_DE_LOS_PEDIDOS}/aceptacion/${NUEVO.id_publico}`;
const LISTA_EL_VIERNES = 'Lista para el viernes 4 de diciembre, 17:00';

function tarjeta(pedido: DatosDelPedido) {
  return within(screen.getByTestId(`pedido-${pedido.id_publico}`));
}

/** La insignia del estado en la tarjeta del pedido. */
function estadoEnLaTarjeta(pedido: DatosDelPedido) {
  return within(tarjeta(pedido).getByTestId('estado-del-pedido'));
}

/** Abre la lista, toca "Aceptar" en el pedido nuevo, del jueves de 11:00 a 12:00, y espera la pantalla de la hora. */
async function abrirLaAceptacion(plataforma: Plataforma) {
  servidor().poner('confirmado', NUEVO);
  servidor().poner('aceptado', OTRO);
  await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);
  await screen.findByTestId(`pedido-${NUEVO.id_publico}`);
  await fireEvent.press(tarjeta(NUEVO).getByRole('button', { name: 'Aceptar' }));
  await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LA_ACEPTACION));
  await screen.findByRole('header', { name: '¿Cuándo estará lista la ropa?' });
}

const elegirElDia = (dia: string) => fireEvent.press(screen.getByRole('button', { name: dia }));
const elegirLaHora = (hora: string) => fireEvent.press(screen.getByRole('radio', { name: hora }));
const mandar = () => fireEvent.press(screen.getByRole('button', { name: 'Aceptar pedido' }));

async function elegirElViernesALasCinco() {
  await elegirElDia('viernes 4 de diciembre');
  await elegirLaHora('17:00');
}

function horasQueSeVen() {
  return screen.getAllByRole('radio').map((opcion) => opcion.props.accessibilityLabel);
}

describe('pedidos-lavanderia-E07 y E24: la lavandería acepta un pedido con el día y la hora en que estará lista la ropa', () => {
  test.each(PLATAFORMAS)(
    'pedidos-lavanderia-E24 — (%s) con el día y la hora, la app los manda y vuelve a la lista con el pedido aceptado y su hora, ya sin Aceptar ni Rechazar',
    async (plataforma) => {
      await abrirLaAceptacion(plataforma);
      // El pedido que se acepta, sin sus botones, y a quién le llega la hora.
      expect(tarjeta(NUEVO).getByText('Pedido 7KQ2M9XA')).toBeOnTheScreen();
      expect(tarjeta(NUEVO).queryByRole('button', { name: 'Rechazar' })).not.toBeOnTheScreen();
      expect(
        screen.getByText('Quien hizo el pedido verá este día y esta hora. Después de aceptar no se pueden cambiar.'),
      ).toBeOnTheScreen();

      await elegirElViernesALasCinco();
      expect(screen.getByTestId('hora-elegida')).toHaveTextContent(LISTA_EL_VIERNES);
      expect(screen.getByRole('radio', { name: '17:00' })).toBeChecked();
      await mandar();

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
      expect(servidor().acciones()).toEqual([{ ruta: ACEPTAR_NUEVO, cuerpo: { fecha: '2026-12-04', hora: '17:00' } }]);
      expect(servidor().estadoDe(NUEVO)).toBe('aceptado');
      expect(estadoEnLaTarjeta(NUEVO).getByText('Aceptado')).toBeOnTheScreen();
      expect(tarjeta(NUEVO).getByTestId('estara-lista')).toHaveTextContent(LISTA_EL_VIERNES);
      expect(tarjeta(NUEVO).queryByRole('button', { name: 'Aceptar' })).not.toBeOnTheScreen();
      expect(tarjeta(NUEVO).queryByRole('button', { name: 'Rechazar' })).not.toBeOnTheScreen();
    },
  );

  test('pedidos-lavanderia-E07 — la tarjeta se ve aceptada con la respuesta del servidor, sin esperar otra consulta', async () => {
    await abrirLaAceptacion('android');
    // La consulta al volver a la lista no llega: la tarjeta se pone al día con el pedido que devolvió el servidor.
    servidor().interceptar = ({ metodo, ruta }) => {
      if (metodo === 'GET' && ruta === '/lavanderia/pedidos') {
        throw new TypeError('Network request failed');
      }
      return undefined;
    };

    await elegirElViernesALasCinco();
    await mandar();

    await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
    expect(estadoEnLaTarjeta(NUEVO).getByText('Aceptado')).toBeOnTheScreen();
    expect(tarjeta(NUEVO).getByTestId('estara-lista')).toHaveTextContent(LISTA_EL_VIERNES);
  });

  test.each(PLATAFORMAS)(
    'pedidos-lavanderia-E07 — (%s) mientras manda, el botón se bloquea: un doble toque manda una sola vez',
    async (plataforma) => {
      await abrirLaAceptacion(plataforma);
      let soltar: () => void = () => {};
      const aceptado = { ...NUEVO, estara_lista: { fecha: '2026-12-04', hora: '17:00' } };
      servidor().interceptar = ({ metodo, ruta }) => {
        if (metodo !== 'POST' || ruta !== ACEPTAR_NUEVO) {
          return undefined;
        }
        return new Promise((resolver) => {
          soltar = () => {
            servidor().poner('aceptado', aceptado);
            resolver(respuesta(200, { pedido: pedidoEn('aceptado', aceptado) }));
          };
        });
      };
      await elegirElViernesALasCinco();

      await mandar();
      await mandar();

      expect(servidor().acciones()).toHaveLength(1);
      expect(screen.getByRole('button', { name: 'Aceptar pedido' })).toBeDisabled();

      soltar();

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
      expect(servidor().acciones()).toHaveLength(1);
    },
  );

  // Sin escenario propio: si la respuesta no llega, el mensaje general de la app; la hora elegida se conserva.
  test('pedidos-lavanderia-E07 — sin conexión lo dice con el mensaje general, conserva la hora y deja intentar otra vez', async () => {
    await abrirLaAceptacion('ios');
    servidor().interceptar = ({ metodo }) => {
      if (metodo === 'POST') {
        throw new TypeError('Network request failed');
      }
      return undefined;
    };
    await elegirElViernesALasCinco();

    await mandar();

    expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
    expect(servidor().estadoDe(NUEVO)).toBe('confirmado');
    expect(screen.getByTestId('hora-elegida')).toHaveTextContent(LISTA_EL_VIERNES);

    servidor().interceptar = null;
    await mandar();

    await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
    expect(servidor().estadoDe(NUEVO)).toBe('aceptado');
  });
});

describe('pedidos-lavanderia-E25: sin el día y la hora no se acepta', () => {
  test.each(PLATAFORMAS)(
    'pedidos-lavanderia-E25 — (%s) al abrir no hay ninguna hora elegida: el botón no se puede tocar y dice qué falta',
    async (plataforma) => {
      await abrirLaAceptacion(plataforma);

      const boton = screen.getByRole('button', { name: 'Elige el día y la hora' });
      expect(boton).toBeDisabled();
      expect(screen.queryByTestId('hora-elegida')).not.toBeOnTheScreen();
      await fireEvent.press(boton);
      expect(servidor().acciones()).toEqual([]);

      // Elegir solo el día tampoco basta.
      await elegirElDia('viernes 4 de diciembre');
      expect(screen.getByRole('button', { name: 'Elige el día y la hora' })).toBeDisabled();
    },
  );
});

describe('pedidos-lavanderia-E26: solo se ofrecen horas que valen', () => {
  test('pedidos-lavanderia-E26 — el día de la recolección ofrece desde la hora en punto que le sigue; los demás, todas; y los días, hasta el que dice el servidor', async () => {
    await abrirLaAceptacion('android');

    const dias = within(screen.getByTestId('dias')).getAllByRole('button');
    expect(dias.map((dia) => dia.props.accessibilityLabel)).toEqual([
      'jueves 3 de diciembre',
      'viernes 4 de diciembre',
      'sábado 5 de diciembre',
      'domingo 6 de diciembre',
      'lunes 7 de diciembre',
      'martes 8 de diciembre',
      'miércoles 9 de diciembre',
      'jueves 10 de diciembre',
    ]);
    // Se recoge de 11:00 a 12:00: ni la mañana ni la madrugada de ese día.
    expect(horasQueSeVen()).toEqual([
      '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00',
    ]);
    expect(screen.queryByText('Mañana')).not.toBeOnTheScreen();
    expect(screen.queryByText('Madrugada')).not.toBeOnTheScreen();

    await elegirElDia('viernes 4 de diciembre');

    expect(horasQueSeVen()).toHaveLength(24);
    expect(new Set(horasQueSeVen()).size).toBe(24);
    expect(screen.getByText('Mañana')).toBeOnTheScreen();
  });

  test('pedidos-lavanderia-E26 — la hora elegida es la de su día: al ver otro, no se marca en él, y se conserva', async () => {
    await abrirLaAceptacion('ios');
    await elegirElViernesALasCinco();

    await elegirElDia('sábado 5 de diciembre');

    expect(screen.getByRole('radio', { name: '17:00' })).not.toBeChecked();
    expect(screen.getByTestId('hora-elegida')).toHaveTextContent(LISTA_EL_VIERNES);
  });

  test('pedidos-lavanderia-E26 — si la hora ya no vale al mandarla, muestra el mensaje del servidor y el pedido sigue esperando', async () => {
    await abrirLaAceptacion('android');
    const mensaje = 'Elige una hora que sea después de la recolección y que no haya pasado.';
    servidor().interceptar = ({ metodo }) =>
      metodo === 'POST' ? respuesta(422, { message: mensaje, errors: { hora: [mensaje] } }) : undefined;
    await elegirLaHora('13:00');

    await mandar();

    expect(await screen.findByText(mensaje)).toBeOnTheScreen();
    expect(screen).toHavePathname(RUTA_DE_LA_ACEPTACION);
    expect(screen.getByRole('button', { name: 'Aceptar pedido' })).toBeEnabled();
  });
});

describe('pedidos-lavanderia-E08 (en la app): el pedido ya fue respondido', () => {
  test.each(PLATAFORMAS)(
    'pedidos-lavanderia-E08 — (%s) si otro teléfono ya lo aceptó, muestra el mensaje del servidor y, al volver, la lista lo trae como está',
    async (plataforma) => {
      await abrirLaAceptacion(plataforma);
      // Mientras tanto, el pedido se aceptó desde otro teléfono de la lavandería, con otra hora.
      servidor().poner('aceptado', { ...NUEVO, estara_lista: { fecha: '2026-12-05', hora: '10:00' } });
      await elegirElViernesALasCinco();

      await mandar();

      expect(await screen.findByText('El pedido ya fue respondido.')).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
      await waitFor(() => expect(estadoEnLaTarjeta(NUEVO).getByText('Aceptado')).toBeOnTheScreen());
      expect(tarjeta(NUEVO).getByTestId('estara-lista')).toHaveTextContent('Lista para el sábado 5 de diciembre, 10:00');
    },
  );

  test('pedidos-lavanderia-E08 — si ya se rechazó, al volver a la lista el pedido ya no está', async () => {
    await abrirLaAceptacion('ios');
    servidor().poner('rechazado', NUEVO);
    await elegirElViernesALasCinco();
    await mandar();
    expect(await screen.findByText('El pedido ya fue respondido.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(screen.queryByTestId(`pedido-${NUEVO.id_publico}`)).not.toBeOnTheScreen());
    expect(screen.getByTestId(`pedido-${OTRO.id_publico}`)).toBeOnTheScreen();
  });
});

describe('pedidos-lavanderia-E28: la lista muestra cuándo prometió tener lista la ropa', () => {
  test.each(PLATAFORMAS)(
    'pedidos-lavanderia-E28 — (%s) la muestra desde que acepta y mientras avanza; por aceptar, o aceptado antes de este cambio, no dice nada',
    async (plataforma) => {
      servidor().poner('confirmado', NUEVO);
      servidor().poner('en_proceso', { ...OTRO, estara_lista: { fecha: '2026-12-05', hora: '09:00' } });
      const deAntes = { ...NUEVO, id_publico: '01jd8x6m3v2c9q4w5e7r8t0yb9', folio: '2AB3C4DE' };
      servidor().poner('aceptado', deAntes);

      await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);

      await screen.findByTestId(`pedido-${OTRO.id_publico}`);
      expect(tarjeta(OTRO).getByTestId('estara-lista')).toHaveTextContent('Lista para el sábado 5 de diciembre, 09:00');
      expect(tarjeta(NUEVO).queryByTestId('estara-lista')).not.toBeOnTheScreen();
      expect(tarjeta(deAntes).queryByTestId('estara-lista')).not.toBeOnTheScreen();
    },
  );
});
