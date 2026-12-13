// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, requisito del tablero del
// inicio: administracion-app-E69 (el monitoreo dice cuáles son sus estados activos) y administracion-app-E68 ("Ahora":
// los pedidos activos por estado y por plaza). Tarea 24.1 de openspec/changes/administracion-en-la-app/tasks.md.
//
// "Ahora" del tablero y "Por estado" y "Por plaza" del monitoreo cuentan las filas de la misma respuesta de GET
// monitoreo (design.md, sección 5, "De qué ruta y campo sale cada cifra"). Qué estados están activos, en qué orden van
// y cómo se llaman lo dice el servidor en "estados" (adenda del 2026-11-26 de ADR-0022, decisión 5): la app los lee
// campo por campo y solo cuenta. Aquí se prueban las dos cosas sin abrir ninguna pantalla: el cliente del monitoreo con la
// respuesta del servidor simulado (__tests__/apoyo/administracion/monitoreo.ts), y la cuenta. La respuesta real, la del
// contrato que escribe el servidor, la lee contratos.test.ts.
//
// Los datos son de prueba, los del escenario E68: las plazas de la imagen 25 de la Propuesta 06 y folios ficticios.
import type { PedirALaAdministracion, ResultadoDeLaAdministracion } from '../../src/administracion/api';
import { consultarElMonitoreo, type Monitoreo } from '../../src/administracion/monitoreo/api';
import { contarLosPedidosActivos } from '../../src/administracion/monitoreo/conteos';
import {
  ESTADOS_DEL_MONITOREO,
  marcadoresComoSalen,
  pedidoComoSale,
  type EstadoOperativo,
  type PedidoGuardado,
} from '../apoyo/administracion/monitoreo';

const DURANGO = 'Plaza de prueba Durango';
const TORREON = 'Plaza de prueba Torreón';

/** Un pedido activo de prueba en ese estado y esa plaza, con su folio de ocho caracteres. */
function pedido(folio: string, estado: EstadoOperativo, plaza: string): PedidoGuardado {
  return {
    id_publico: `01jd8x6m3v2c9q4w5e7r8t${folio.slice(0, 4).toLowerCase()}`,
    folio,
    estado,
    plaza,
    fecha: '2026-11-26',
    hora_inicio: '09:00',
    hora_fin: '10:00',
    recoleccion: { latitud: 24.03, longitud: -104.66 },
    entrega: null,
  };
}

/**
 * Los 9 pedidos activos de administracion-app-E68: 2 Confirmado, 1 Aceptado, 1 Recolectado, 2 En proceso, 1 Listo, 1 En
 * proceso de entrega y 1 Rechazado; 5 de Durango y 4 de Torreón. La lista va en el orden de la recolección, que no es
 * el de los estados ni el de las plazas.
 */
const LOS_NUEVE: PedidoGuardado[] = [
  pedido('B3V7N1QS', 'rechazado', DURANGO),
  pedido('C4W8P2RT', 'en_proceso', TORREON),
  pedido('D5X9Q3SV', 'confirmado', DURANGO),
  pedido('F6Y2R4TW', 'listo', TORREON),
  pedido('G7Z3S5VX', 'confirmado', TORREON),
  pedido('H8A4T6WY', 'aceptado', DURANGO),
  pedido('J9B5V7XZ', 'en_entrega', DURANGO),
  pedido('K2C6W8YA', 'en_proceso', DURANGO),
  pedido('L3D7X9ZB', 'recolectado', TORREON),
];

/** La respuesta de GET monitoreo con esos pedidos, como la da el servidor simulado, con otros estados si se dicen. */
function respuestaCon(pedidos: PedidoGuardado[], estados: unknown = ESTADOS_DEL_MONITOREO) {
  return { pedidos: pedidos.map(pedidoComoSale), marcadores: pedidos.flatMap(marcadoresComoSalen), estados };
}

/** El cliente de la administración, con lo que respondió el servidor. */
function servidorQueResponde(datos: unknown): PedirALaAdministracion {
  return async <T>() => ({ ok: true, datos: datos as T }) as ResultadoDeLaAdministracion<T>;
}

/** La respuesta leída por el cliente del monitoreo, como la recibe la pantalla. */
async function leida(datos: unknown): Promise<Monitoreo> {
  const resultado = await consultarElMonitoreo(servidorQueResponde(datos));
  if (!resultado.ok) {
    throw new Error(`El cliente del monitoreo no leyó la respuesta: ${resultado.motivo}`);
  }
  return resultado.datos;
}

describe('administracion-app-E69: el cliente del monitoreo lee "estados" campo por campo', () => {
  test('administracion-app-E69 — trae cada estado activo con su código y su nombre, en el orden en que llegan, también sin pedidos', async () => {
    expect((await leida(respuestaCon(LOS_NUEVE))).estados).toEqual([
      { codigo: 'confirmado', nombre: 'Confirmado' },
      { codigo: 'aceptado', nombre: 'Aceptado' },
      { codigo: 'rechazado', nombre: 'Rechazado' },
      { codigo: 'recolectado', nombre: 'Recolectado' },
      { codigo: 'en_proceso', nombre: 'En proceso' },
      { codigo: 'listo', nombre: 'Listo' },
      { codigo: 'en_entrega', nombre: 'En proceso de entrega' },
    ]);
    expect((await leida(respuestaCon([]))).estados).toEqual(ESTADOS_DEL_MONITOREO);
  });

  test.each([
    ['sin "estados"', { pedidos: [], marcadores: [] }],
    ['"estados" que no es una lista', respuestaCon([], { confirmado: 'Confirmado' })],
    ['un estado sin su nombre', respuestaCon([], [{ codigo: 'confirmado' }])],
    ['un estado con el código que no es texto', respuestaCon([], [{ codigo: 1, nombre: 'Confirmado' }])],
    ['un estado con el nombre que no es texto', respuestaCon([], [{ codigo: 'confirmado', nombre: null }])],
    ['un estado que no es un objeto', respuestaCon([], ['confirmado'])],
  ])('administracion-app-E69 — %s no es del contrato: cuenta como falla del servidor', async (_caso, datos) => {
    await expect(consultarElMonitoreo(servidorQueResponde(datos))).resolves.toEqual({ ok: false, motivo: 'servidor' });
  });
});

describe('administracion-app-E68: los pedidos activos por estado y por plaza, de una respuesta del monitoreo', () => {
  test('administracion-app-E68 — por estado, un renglón por estado activo en el orden de "estados", con su nombre y su cuenta, y el rechazado aparte', async () => {
    const { porEstado, rechazado } = contarLosPedidosActivos(await leida(respuestaCon(LOS_NUEVE)));

    expect(porEstado).toEqual([
      { codigo: 'confirmado', nombre: 'Confirmado', pedidos: 2 },
      { codigo: 'aceptado', nombre: 'Aceptado', pedidos: 1 },
      { codigo: 'recolectado', nombre: 'Recolectado', pedidos: 1 },
      { codigo: 'en_proceso', nombre: 'En proceso', pedidos: 2 },
      { codigo: 'listo', nombre: 'Listo', pedidos: 1 },
      { codigo: 'en_entrega', nombre: 'En proceso de entrega', pedidos: 1 },
    ]);
    expect(rechazado).toEqual({ codigo: 'rechazado', nombre: 'Rechazado', pedidos: 1 });
  });

  test('administracion-app-E68 — un estado sin pedidos va con su 0, en su lugar; el rechazado sin pedidos, también', async () => {
    const soloDos = [pedido('D5X9Q3SV', 'confirmado', DURANGO), pedido('K2C6W8YA', 'en_proceso', DURANGO)];

    const { porEstado, rechazado } = contarLosPedidosActivos(await leida(respuestaCon(soloDos)));

    expect(porEstado.map(({ nombre, pedidos }) => [nombre, pedidos])).toEqual([
      ['Confirmado', 1],
      ['Aceptado', 0],
      ['Recolectado', 0],
      ['En proceso', 1],
      ['Listo', 0],
      ['En proceso de entrega', 0],
    ]);
    expect(rechazado).toEqual({ codigo: 'rechazado', nombre: 'Rechazado', pedidos: 0 });
  });

  test('administracion-app-E68 — por plaza, cuenta los mismos pedidos por su "plaza", en el orden en que aparece cada plaza en la lista', async () => {
    const { porPlaza } = contarLosPedidosActivos(await leida(respuestaCon(LOS_NUEVE)));

    expect(porPlaza).toEqual([
      { plaza: DURANGO, pedidos: 5 },
      { plaza: TORREON, pedidos: 4 },
    ]);

    // Si la lista empieza por un pedido de Torreón, Torreón va primero: divide la lista, no la ordena.
    const { porPlaza: alReves } = contarLosPedidosActivos(await leida(respuestaCon(LOS_NUEVE.slice(1))));
    expect(alReves).toEqual([
      { plaza: TORREON, pedidos: 4 },
      { plaza: DURANGO, pedidos: 4 },
    ]);
  });

  test('administracion-app-E68 — sin pedidos activos, cada estado con 0, el rechazado con 0 y ninguna plaza', async () => {
    const conteos = contarLosPedidosActivos(await leida(respuestaCon([])));

    expect(conteos.porEstado.map(({ pedidos }) => pedidos)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(conteos.rechazado).toEqual({ codigo: 'rechazado', nombre: 'Rechazado', pedidos: 0 });
    expect(conteos.porPlaza).toEqual([]);
  });

  test('administracion-app-E69 y administracion-app-E68 — solo cuenta: el orden, los nombres y qué estado está activo son los de "estados", no los de la app', async () => {
    // Un servidor que nombrara y ordenara de otra forma, sin el rechazado entre sus activos: la cuenta lo sigue.
    const otrosEstados = [
      { codigo: 'en_proceso', nombre: 'Lavándose' },
      { codigo: 'confirmado', nombre: 'Pagado' },
    ];
    const pedidos = [pedido('D5X9Q3SV', 'confirmado', DURANGO), pedido('K2C6W8YA', 'en_proceso', TORREON)];

    const conteos = contarLosPedidosActivos(await leida(respuestaCon(pedidos, otrosEstados)));

    expect(conteos.porEstado).toEqual([
      { codigo: 'en_proceso', nombre: 'Lavándose', pedidos: 1 },
      { codigo: 'confirmado', nombre: 'Pagado', pedidos: 1 },
    ]);
    expect(conteos.rechazado).toBeNull();
  });
});
