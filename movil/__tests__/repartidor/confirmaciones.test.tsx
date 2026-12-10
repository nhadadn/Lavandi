// Spec: openspec/changes/repartidor/specs/repartidor/spec.md, repartidor-E37 (tarea 2.11). En la tarjeta del pedido,
// "Aceptar" y "Marcar como en tránsito" dicen la acción y piden confirmación con el folio del pedido, con el diálogo del
// sistema (src/piezas/confirmar.ts), antes de mandar el cambio; con "Cancelar" no pasa nada. "Marcar como recolectado" y
// "Marcar como entregado" no la piden aparte: abren la pantalla de sus fotos, que ya es su confirmación (repartidor-E32
// y E23).
//
// Es el hallazgo M2 de la auditoría de la app del 2026-12-07 (vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md,
// rama del reporte al cliente), que Arthur pidió arreglar (C-263). Se abre la app real con la sesión de una cuenta de
// repartidor activo, en iPhone y en Android, con el servidor simulado (__tests__/apoyo/repartidor.ts) y el diálogo del
// sistema simulado (__tests__/apoyo/dialogos.ts).
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { dialogosDeLosPedidos, responderLosDialogos } from '../apoyo/dialogos';
import {
  abrirLaAppConSesion,
  PLATAFORMAS,
  PRIMERO,
  RUTA_DE_LOS_PEDIDOS,
  usarElServidorDelRepartidor,
  type DatosDelPedido,
  type Plataforma,
} from '../apoyo/repartidor';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDelRepartidor('modulo-c-confirmaciones');

function tarjeta(pedido: DatosDelPedido) {
  return within(screen.getByTestId(`pedido-${pedido.id_publico}`));
}

async function abrirLosPedidos(plataforma: Plataforma) {
  await abrirLaAppConSesion(plataforma, RUTA_DE_LOS_PEDIDOS);
  await screen.findByTestId(`pedido-${PRIMERO.id_publico}`);
}

describe('repartidor-E37: Aceptar y En tránsito, con la acción y su confirmación', () => {
  test.each(PLATAFORMAS)(
    'repartidor-E37 — (%s) "Aceptar" pregunta con el folio y, al confirmarlo, acepta la oferta',
    async (plataforma) => {
      servidor().ofrecer(PRIMERO, 'aceptado');
      await abrirLosPedidos(plataforma);

      await fireEvent.press(tarjeta(PRIMERO).getByRole('button', { name: 'Aceptar' }));

      expect(dialogosDeLosPedidos()).toEqual([
        {
          titulo: '¿Aceptar el pedido 7KQ2M9XA?',
          texto: 'Este cambio no se puede deshacer.',
          botones: ['Cancelar', 'Aceptar'],
        },
      ]);
      await waitFor(() => expect(servidor().ofertaDe(PRIMERO)).toBe('aceptado'));
      expect(servidor().acciones()).toEqual([
        { ruta: `/repartidor/pedidos/${PRIMERO.id_publico}/aceptar`, cuerpo: undefined, multipart: false },
      ]);
    },
  );

  test('repartidor-E37 — con "Cancelar", "Aceptar" no manda nada y la oferta sigue esperando su respuesta', async () => {
    servidor().ofrecer(PRIMERO, 'aceptado');
    await abrirLosPedidos('android');
    responderLosDialogos('cancelar');

    await fireEvent.press(tarjeta(PRIMERO).getByRole('button', { name: 'Aceptar' }));

    expect(dialogosDeLosPedidos()).toHaveLength(1);
    expect(servidor().acciones()).toEqual([]);
    expect(servidor().ofertaDe(PRIMERO)).toBe('ofrecido');
    expect(tarjeta(PRIMERO).getByRole('button', { name: 'Aceptar' })).toBeEnabled();
  });

  test.each(PLATAFORMAS)(
    'repartidor-E37 — (%s) "Marcar como en tránsito" pregunta con el folio y, al confirmarlo, marca el pedido',
    async (plataforma) => {
      servidor().poner('listo', PRIMERO);
      await abrirLosPedidos(plataforma);

      await fireEvent.press(tarjeta(PRIMERO).getByRole('button', { name: 'Marcar como en tránsito' }));

      expect(dialogosDeLosPedidos()).toEqual([
        {
          titulo: '¿Marcar el pedido 7KQ2M9XA como en tránsito?',
          texto: 'Este cambio no se puede deshacer.',
          botones: ['Cancelar', 'Marcar como en tránsito'],
        },
      ]);
      await waitFor(() => expect(servidor().estadoDe(PRIMERO)).toBe('en_entrega'));
    },
  );

  test('repartidor-E37 — con "Cancelar", En tránsito no manda nada y el pedido sigue en Listo', async () => {
    servidor().poner('listo', PRIMERO);
    await abrirLosPedidos('ios');
    responderLosDialogos('cancelar');

    await fireEvent.press(tarjeta(PRIMERO).getByRole('button', { name: 'Marcar como en tránsito' }));

    expect(servidor().acciones()).toEqual([]);
    expect(servidor().estadoDe(PRIMERO)).toBe('listo');
    expect(tarjeta(PRIMERO).getByRole('button', { name: 'Marcar como en tránsito' })).toBeEnabled();
  });

  test.each([
    ['aceptado', 'Marcar como recolectado', 'recoleccion'],
    ['en_entrega', 'Marcar como entregado', 'entrega'],
  ] as const)(
    'repartidor-E37 — en "%s", "%s" no pregunta: abre la pantalla de sus fotos, que es su confirmación',
    async (codigo, boton, pantalla) => {
      servidor().poner(codigo, PRIMERO);
      await abrirLosPedidos('android');

      await fireEvent.press(tarjeta(PRIMERO).getByRole('button', { name: boton }));

      await waitFor(() => expect(screen).toHavePathname(`${RUTA_DE_LOS_PEDIDOS}/${pantalla}/${PRIMERO.id_publico}`));
      expect(dialogosDeLosPedidos()).toEqual([]);
      expect(servidor().acciones()).toEqual([]);
    },
  );
});
