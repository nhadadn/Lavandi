// Spec: openspec/changes/estados-del-pedido/specs/estados/spec.md, estados-E27 (tarea 5.2), y
// openspec/changes/pedidos-de-la-lavanderia/specs/pedidos-lavanderia/spec.md, pedidos-lavanderia-E19. En la tarjeta del
// pedido de la lavandería, "Aceptar" y los botones de En proceso, Listo y En proceso de entrega dicen la acción y piden
// confirmación con el folio del pedido, con el diálogo de la app (src/piezas/confirmar.ts), antes de mandar el
// cambio; con "Cancelar" no pasa nada. "Marcar como recolectado" no la pide aparte: abre la pantalla de sus fotos, que ya
// es su confirmación (estados-E25).
//
// Es el hallazgo A2 de la auditoría de la app del 2026-12-07 (vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md,
// rama del reporte al cliente), que Arthur pidió arreglar (C-263). Se abre la app real con la sesión de una cuenta de
// socio lavandería, en iPhone y en Android, con el servidor simulado (__tests__/apoyo/lavanderia.ts) y el diálogo de
// la app simulado (__tests__/apoyo/dialogos.ts).
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { dialogosDeLosPedidos, responderLosDialogos } from '../apoyo/dialogos';
import {
  abrirLaAppConSesion,
  NUEVO,
  PLATAFORMAS,
  RUTA_DE_LOS_PEDIDOS,
  usarElServidorDeLaLavanderia,
  type CodigoOperativo,
  type Plataforma,
} from '../apoyo/lavanderia';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaLavanderia('estados-confirmaciones');

function tarjeta() {
  return within(screen.getByTestId(`pedido-${NUEVO.id_publico}`));
}

async function abrirElPedidoEn(codigo: CodigoOperativo, plataforma: Plataforma = 'android') {
  servidor().poner(codigo, NUEVO);
  await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);
  await screen.findByTestId(`pedido-${NUEVO.id_publico}`);
}

describe('estados-E27: los botones de la lavandería, con la acción y su confirmación', () => {
  test.each(PLATAFORMAS)(
    'estados-E27 — (%s) "Marcar como listo" pregunta con el folio y, al confirmarlo, marca el pedido',
    async (plataforma) => {
      await abrirElPedidoEn('en_proceso', plataforma);

      await fireEvent.press(tarjeta().getByRole('button', { name: 'Marcar como listo' }));

      expect(dialogosDeLosPedidos()).toEqual([
        {
          titulo: '¿Marcar el pedido 7KQ2M9XA como listo?',
          texto: 'Este cambio no se puede deshacer.',
          botones: ['Cancelar', 'Marcar como listo'],
        },
      ]);
      await waitFor(() => expect(servidor().estadoDe(NUEVO)).toBe('listo'));
    },
  );

  test.each([
    ['recolectado', 'Marcar como en proceso', '¿Marcar el pedido 7KQ2M9XA como en proceso?'],
    ['listo', 'Marcar como en proceso de entrega', '¿Marcar el pedido 7KQ2M9XA como en proceso de entrega?'],
  ] as const)('estados-E27 — en "%s", "%s" pregunta "%s"', async (codigo, boton, pregunta) => {
    await abrirElPedidoEn(codigo);

    await fireEvent.press(tarjeta().getByRole('button', { name: boton }));

    expect(dialogosDeLosPedidos().map(({ titulo }) => titulo)).toEqual([pregunta]);
  });

  test('estados-E27 — con "Cancelar" no manda nada y el pedido sigue en En proceso', async () => {
    await abrirElPedidoEn('en_proceso', 'ios');
    responderLosDialogos('cancelar');

    await fireEvent.press(tarjeta().getByRole('button', { name: 'Marcar como listo' }));

    expect(servidor().acciones()).toEqual([]);
    expect(servidor().estadoDe(NUEVO)).toBe('en_proceso');
    expect(tarjeta().getByRole('button', { name: 'Marcar como listo' })).toBeEnabled();
  });

  test('estados-E27 — "Marcar como recolectado" no pregunta: abre la pantalla de sus fotos', async () => {
    await abrirElPedidoEn('aceptado');

    await fireEvent.press(tarjeta().getByRole('button', { name: 'Marcar como recolectado' }));

    await waitFor(() => expect(screen).toHavePathname(`${RUTA_DE_LOS_PEDIDOS}/recoleccion/${NUEVO.id_publico}`));
    expect(dialogosDeLosPedidos()).toEqual([]);
    expect(servidor().acciones()).toEqual([]);
  });
});

describe('pedidos-lavanderia-E19: Aceptar tiene su propia pantalla, que es su confirmación', () => {
  test.each(PLATAFORMAS)(
    'pedidos-lavanderia-E19 — (%s) "Aceptar" no manda nada ni pregunta: abre la pantalla que pide cuándo estará lista la ropa',
    async (plataforma) => {
      await abrirElPedidoEn('confirmado', plataforma);

      await fireEvent.press(tarjeta().getByRole('button', { name: 'Aceptar' }));

      await waitFor(() => expect(screen).toHavePathname(`${RUTA_DE_LOS_PEDIDOS}/aceptacion/${NUEVO.id_publico}`));
      expect(within(screen.getByTestId(`pedido-${NUEVO.id_publico}`)).getByText('Pedido 7KQ2M9XA')).toBeOnTheScreen();
      expect(dialogosDeLosPedidos()).toEqual([]);
      expect(servidor().acciones()).toEqual([]);
    },
  );

  test('pedidos-lavanderia-E19 — "Atrás" vuelve a la lista sin mandar nada, aunque ya eligiera la hora, y el pedido sigue esperando su respuesta', async () => {
    await abrirElPedidoEn('confirmado', 'ios');
    await fireEvent.press(tarjeta().getByRole('button', { name: 'Aceptar' }));
    await fireEvent.press(await screen.findByRole('radio', { name: '17:00' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LOS_PEDIDOS));
    expect(servidor().acciones()).toEqual([]);
    expect(servidor().estadoDe(NUEVO)).toBe('confirmado');
    expect(tarjeta().getByRole('button', { name: 'Aceptar' })).toBeEnabled();
  });
});
