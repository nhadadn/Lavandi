// Spec: openspec/changes/pedidos-de-la-lavanderia/specs/pedidos-lavanderia/spec.md, pedidos-lavanderia-E04, y
// openspec/changes/repartidor/specs/repartidor/spec.md, repartidor-E43 (tarea 4.10 de repartidor). Lo mínimo para
// atender el pedido (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2; :18, Módulo C #2; :20, los datos
// personales solo a quien atiende el pedido): la lavandería que aceptó el pedido ve el cliente con su teléfono y "Llamar",
// y las dos direcciones con "Abrir en el mapa"; antes de aceptarlo, nada. El repartidor que aceptó su oferta ve el
// contacto, y sus direcciones llevan "Abrir en el mapa"; antes de aceptarla, nada. El mapa es el de Apple en iPhone y la
// app de mapas del teléfono en Android. Se abre la app real con el servidor simulado de cada módulo.
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import {
  abrirLaAppConSesion as abrirComoLavanderia,
  CLIENTE_DE_PRUEBA,
  NUEVO,
  OTRO,
  PLATAFORMAS,
  RECOGIDA_DE_PRUEBA,
  RUTA_DE_LOS_PEDIDOS as PEDIDOS_DE_LA_LAVANDERIA,
  usarElServidorDeLaLavanderia,
} from '../apoyo/lavanderia';
import {
  abrirLaAppConSesion as abrirComoRepartidor,
  CLIENTE_DEL_PEDIDO,
  PRIMERO,
  RUTA_DE_LOS_PEDIDOS as PEDIDOS_DEL_REPARTIDOR,
  SEGUNDO,
  usarElServidorDelRepartidor,
} from '../apoyo/repartidor';

jest.setTimeout(60_000);

let abiertas: string[] = [];

beforeEach(() => {
  abiertas = [];
  jest.spyOn(Linking, 'openURL').mockImplementation(async (enlace: string) => {
    abiertas.push(enlace);
  });
});

function tarjeta(id: string) {
  return within(screen.getByTestId(`pedido-${id}`));
}

describe('pedidos-lavanderia-E04: la lavandería ve al cliente y sus direcciones desde que acepta', () => {
  const lavanderia = usarElServidorDeLaLavanderia('lavanderia-datos-del-cliente');

  test.each(PLATAFORMAS)(
    'pedidos-lavanderia-E04 — (%s) el pedido aceptado muestra el cliente, su teléfono, la recogida con referencias y "Abrir en el mapa"; el que espera respuesta, nada del cliente',
    async (plataforma) => {
      lavanderia().poner('confirmado', NUEVO);
      lavanderia().poner('aceptado', OTRO);
      await abrirComoLavanderia(plataforma, PEDIDOS_DE_LA_LAVANDERIA);
      await screen.findByTestId(`pedido-${OTRO.id_publico}`);

      // Por aceptar: nada del cliente ni de sus direcciones.
      expect(tarjeta(NUEVO.id_publico).queryByText(CLIENTE_DE_PRUEBA.nombre)).not.toBeOnTheScreen();
      expect(tarjeta(NUEVO.id_publico).queryByText(CLIENTE_DE_PRUEBA.telefono)).not.toBeOnTheScreen();
      expect(tarjeta(NUEVO.id_publico).queryByRole('link', { name: /Abrir en el mapa/ })).not.toBeOnTheScreen();

      // Aceptado: el cliente, su teléfono y la recogida completa.
      const aceptado = tarjeta(OTRO.id_publico);
      expect(aceptado.getByText(CLIENTE_DE_PRUEBA.nombre)).toBeOnTheScreen();
      expect(aceptado.getByText(CLIENTE_DE_PRUEBA.telefono)).toBeOnTheScreen();
      expect(aceptado.getByText('Calle de prueba 10, Centro')).toBeOnTheScreen();
      expect(aceptado.getByText('Durango · Portón gris')).toBeOnTheScreen();
      expect(aceptado.getByText('Entregar en: La misma de la recogida')).toBeOnTheScreen();

      await fireEvent.press(aceptado.getByRole('link', { name: 'Abrir en el mapa: Recoger en' }));
      await fireEvent.press(aceptado.getByRole('link', { name: `Llamar a ${CLIENTE_DE_PRUEBA.nombre}` }));

      const punto = `${RECOGIDA_DE_PRUEBA.latitud},${RECOGIDA_DE_PRUEBA.longitud}`;
      expect(abiertas).toEqual([
        plataforma === 'ios'
          ? `maps://?ll=${punto}&q=${encodeURIComponent(punto)}`
          : `geo:${punto}?q=${encodeURIComponent(punto)}`,
        `tel:${CLIENTE_DE_PRUEBA.telefono}`,
      ]);
    },
  );

  test('pedidos-lavanderia-E04 — al aceptar el pedido, la tarjeta ya trae al cliente', async () => {
    lavanderia().poner('confirmado', NUEVO);
    await abrirComoLavanderia('android', PEDIDOS_DE_LA_LAVANDERIA);
    await screen.findByTestId(`pedido-${NUEVO.id_publico}`);
    expect(tarjeta(NUEVO.id_publico).queryByText(CLIENTE_DE_PRUEBA.nombre)).not.toBeOnTheScreen();

    await fireEvent.press(tarjeta(NUEVO.id_publico).getByRole('button', { name: 'Aceptar' }));
    await fireEvent.press(await screen.findByRole('radio', { name: '17:00' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aceptar pedido' }));
    await waitFor(() => expect(screen).toHavePathname(PEDIDOS_DE_LA_LAVANDERIA));

    expect(await tarjeta(NUEVO.id_publico).findByText(CLIENTE_DE_PRUEBA.nombre)).toBeOnTheScreen();
  });
});

describe('repartidor-E43: el repartidor que aceptó ve el contacto del cliente y abre sus direcciones en el mapa', () => {
  const repartidor = usarElServidorDelRepartidor('repartidor-datos-del-cliente');

  test.each(PLATAFORMAS)(
    'repartidor-E43 — (%s) en el pedido que aceptó, el cliente con "Llamar" y "Abrir en el mapa" en cada dirección; en el que se le ofrece, nada del cliente',
    async (plataforma) => {
      repartidor().poner('aceptado', PRIMERO, 'aceptado');
      repartidor().ofrecer(SEGUNDO);
      await abrirComoRepartidor(plataforma, PEDIDOS_DEL_REPARTIDOR);
      await screen.findByTestId(`pedido-${PRIMERO.id_publico}`);

      const ofrecido = tarjeta(SEGUNDO.id_publico);
      expect(ofrecido.queryByText(CLIENTE_DEL_PEDIDO.nombre)).not.toBeOnTheScreen();
      expect(ofrecido.queryByRole('link', { name: /Abrir en el mapa/ })).not.toBeOnTheScreen();

      const aceptado = tarjeta(PRIMERO.id_publico);
      expect(aceptado.getByText(CLIENTE_DEL_PEDIDO.nombre)).toBeOnTheScreen();
      expect(aceptado.getByText(CLIENTE_DEL_PEDIDO.telefono)).toBeOnTheScreen();
      await fireEvent.press(aceptado.getByRole('link', { name: 'Abrir en el mapa: Recoger en' }));
      await fireEvent.press(aceptado.getByRole('link', { name: `Llamar a ${CLIENTE_DEL_PEDIDO.nombre}` }));

      const punto = `${PRIMERO.recogida.latitud},${PRIMERO.recogida.longitud}`;
      expect(abiertas).toEqual([
        plataforma === 'ios'
          ? `maps://?ll=${punto}&q=${encodeURIComponent(punto)}`
          : `geo:${punto}?q=${encodeURIComponent(punto)}`,
        `tel:${CLIENTE_DEL_PEDIDO.telefono}`,
      ]);
    },
  );
});
