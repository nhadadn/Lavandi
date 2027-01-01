// Spec: openspec/changes/estados-del-pedido/specs/estados/spec.md, estados-E02 y estados-E24 (tarea 4.1). El
// seguimiento del pedido en la app del usuario, con el componente 3 del design system (vault/design-system/
// componentes.md): los cinco estados del contrato (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #12), el
// actual con su nombre escrito, los anteriores cumplidos y los siguientes pendientes, y la hora en que el pedido llegó a
// cada estado cumplido y al actual (decisión 25 del acta del 2026-11-20, DD-135 punto 4). Se abre la app real, con las
// rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado con el contrato de
// GET /api/pedidos/{id_publico} (openspec/changes/estados-del-pedido/design.md, "Contrato de la API", y
// servidor/app/Http/Resources/PedidoResource.php).
//
// No entran: lo que ve el usuario con "En proceso de entrega" (estados-E12), el pedido rechazado o cancelado
// (estados-E19 y E20), todos bloqueados, ni la consulta cada 30 segundos (tarea 4.2, consulta-periodica.test.tsx).
import path from 'node:path';

import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import * as SecureStore from 'expo-secure-store';
import { Platform, StyleSheet } from 'react-native';

import { MENSAJES } from '../../src/acceso/mensajes';
import { marcarBienvenidaVista } from '../../src/bienvenida/vista';
import { cuandoEnLaPlaza } from '../../src/estados/seguimiento';
import { luzDeFondo } from '../../src/piezas/Ambiente';
import { colorDelEstado } from '../../src/piezas/InsigniaDeEstado';
import { color, tipografia } from '../../src/tema/theme';
import { comprobarInstalacion } from '../../src/instalacion/marca';
import { guardarToken } from '../../src/sesion/almacen';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

/** Un elemento de la pantalla, como lo devuelven las consultas de la biblioteca de pruebas. */
type Elemento = ReturnType<typeof screen.getByTestId>;

const APP = path.resolve(__dirname, '..', '..', 'app');
const BASE = 'http://api.prueba.invalid/estados-seguimiento';
const TOKEN = 'token-estados-seguimiento';
const USUARIO = { id_publico: '01JD0000000000000000000000', correo: 'persona@ejemplo.com', rol: 'usuario' };
const ID = '01jd8x6m3v2c9q4w5e7r8t0y1z';
const RUTA_DEL_PEDIDO = `/pedidos/${ID}`;
const FOLIO = '7KQ2M9XA';
const LAVANDERIA = 'Lavandería de prueba estados';
const PLATAFORMAS = ['ios', 'android'] as const;
type Plataforma = (typeof PLATAFORMAS)[number];

// Los cinco del contrato, como los da el servidor (estados-E01), con la hora de prueba en que el pedido llega a cada uno.
const CINCO = [
  { codigo: 'confirmado', nombre: 'Confirmado', hora: '09:30' },
  { codigo: 'recolectado', nombre: 'Recolectado', hora: '10:05' },
  { codigo: 'en_proceso', nombre: 'En proceso', hora: '12:40' },
  { codigo: 'listo', nombre: 'Listo', hora: '17:15' },
  { codigo: 'entregado', nombre: 'Entregado', hora: '18:50' },
] as const;

// Un desfase de prueba distinto del de México: la app muestra la hora de la plaza como viene en el texto, sin pasarla a
// la hora del teléfono (estados-E24).
const DESFASE = '+09:00';

/**
 * El pedido como lo devuelve el servidor en ese estado. Los estados hasta el actual traen la hora en que el pedido llegó
 * a ellos; los demás, null (estados-E24). Fuera de los cinco (por_pagar), sin folio y ninguno con hora.
 */
function pedidoEn(codigo: string, { nombre, visible = true }: { nombre?: string; visible?: boolean } = {}) {
  const actual = CINCO.findIndex((paso) => paso.codigo === codigo);
  return {
    id_publico: ID,
    folio: actual === -1 ? null : FOLIO,
    confirmado_en: actual === -1 ? null : '2026-12-03T00:30:00Z',
    estado: { codigo, nombre: nombre ?? CINCO[actual].nombre, visible_usuario: visible },
    seguimiento: CINCO.map((paso, indice) => ({
      codigo: paso.codigo,
      nombre: paso.nombre,
      ocurrido_en: actual !== -1 && indice <= actual ? `2026-12-03T${paso.hora}:00${DESFASE}` : null,
    })),
    lavanderia: { id_publico: '01jd8x6m3v2c9q4w5e7r8t0y1u', nombre: LAVANDERIA },
    zona_horaria: 'Asia/Tokyo',
    monto_estimado: null,
    envio: null,
  };
}

// El pedido que todavía espera su pago: en por_pagar, que el usuario no ve (ADR-0021; C-188).
const POR_PAGAR = pedidoEn('por_pagar', { nombre: 'Por pagar', visible: false });

// La frase de cada uno de los cinco, como la dice estados-E33 (C-309).
const FRASES = {
  confirmado: 'Tu pedido está confirmado. Pasaremos por tu ropa en la hora que elegiste.',
  recolectado: 'Ya recogimos tu ropa. Va camino a la lavandería.',
  en_proceso: 'La lavandería está lavando tu ropa.',
  listo: 'Tu ropa está lista. Pronto sale a entregarse.',
  entregado: 'Entregamos tu ropa. Gracias por tu pedido.',
} as const;

// La simulación de __mocks__/, la misma instancia que importa la app.
const almacen = SecureStore as unknown as { __vaciar(): void };

const direccionOriginal = process.env.EXPO_PUBLIC_API_URL;
const nombreOriginal = process.env.EXPO_PUBLIC_NOMBRE_APP;
const fetchOriginal = global.fetch;
let fetchFalso: jest.Mock;

function respuesta(status: number, cuerpo: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => cuerpo };
}

// El servidor falso: reconoce el token y contesta el pedido de prueba, solo con la sesión.
function servidor(pedido: () => Promise<unknown>) {
  fetchFalso.mockImplementation(async (url: string, opciones: RequestInit = {}) => {
    const ruta = url.slice(BASE.length);
    if (ruta === '/cuenta') {
      return respuesta(200, { usuario: USUARIO });
    }
    if (ruta === RUTA_DEL_PEDIDO) {
      const cabeceras = (opciones.headers ?? {}) as Record<string, string>;
      if (cabeceras.Authorization !== `Bearer ${TOKEN}`) {
        return respuesta(401, { message: 'Unauthenticated.' });
      }
      return pedido();
    }
    throw new Error(`El servidor falso no esperaba ${ruta}`);
  });
}

function conElPedido(cuerpo: unknown) {
  servidor(async () => respuesta(200, { pedido: cuerpo }));
}

/** Cuántas veces la app pidió el pedido al servidor. */
function consultasDelPedido(): number {
  return fetchFalso.mock.calls.filter(([url]: [string]) => url === `${BASE}${RUTA_DEL_PEDIDO}`).length;
}

async function conSesion(plataforma: Plataforma) {
  jest.replaceProperty(Platform, 'OS', plataforma);
  await comprobarInstalacion();
  await marcarBienvenidaVista();
  await guardarToken(TOKEN);
}

// La persona con sesión abre el seguimiento del pedido y espera a que lleguen sus cinco estados.
async function abrirElSeguimiento(plataforma: Plataforma) {
  await conSesion(plataforma);
  await renderRouter(APP, { initialUrl: `/pedido/seguimiento/${ID}` });
  return screen.findByTestId('seguimiento');
}

/** El paso de un estado en el seguimiento. */
function paso(codigo: string): Elemento {
  return screen.getByTestId(`paso-${codigo}`);
}

/** Los textos que se leen en un elemento, cada uno como lo pinta su Text. */
function textosDe(elemento: Elemento): string[] {
  return within(elemento)
    .queryAllByText(/.+/)
    .map((texto) => [texto.props.children].flat().join(''));
}

// Hoy en la plaza es el día de las horas de prueba: las de hoy van sin fecha (estados-E24). renderRouter conserva la
// hora del reloj falso.
const HOY_EN_LA_PLAZA = new Date(`2026-12-03T20:00:00${DESFASE}`);

beforeEach(() => {
  jest.useFakeTimers({ now: HOY_EN_LA_PLAZA });
  almacen.__vaciar();
  process.env.EXPO_PUBLIC_API_URL = BASE;
  // El inicio de sesión lleva el nombre de la app en su logotipo.
  process.env.EXPO_PUBLIC_NOMBRE_APP = 'Nombre de prueba estados-seguimiento';
  fetchFalso = jest.fn();
  global.fetch = fetchFalso as unknown as typeof fetch;
  conElPedido(pedidoEn('confirmado'));
});

afterEach(() => {
  for (const [variable, original] of [
    ['EXPO_PUBLIC_API_URL', direccionOriginal],
    ['EXPO_PUBLIC_NOMBRE_APP', nombreOriginal],
  ] as const) {
    if (original === undefined) {
      delete process.env[variable];
    } else {
      process.env[variable] = original;
    }
  }
  global.fetch = fetchOriginal;
  jest.restoreAllMocks();
});

// Cada estado de los cinco, en cada plataforma.
const CASOS = PLATAFORMAS.flatMap((plataforma) =>
  CINCO.map((estado, actual) => [plataforma, estado.nombre, actual] as const),
);

describe('estados-E02: la pantalla de seguimiento muestra los cinco estados', () => {
  test.each(CASOS)(
    'estados-E02 — (%s) con el pedido en %s, ve el estado actual con su nombre escrito, los anteriores como cumplidos y los siguientes como pendientes',
    async (plataforma, _nombre, actual) => {
      conElPedido(pedidoEn(CINCO[actual].codigo));

      await abrirElSeguimiento(plataforma);

      expect(within(screen.getByTestId('estado-actual')).getByText(CINCO[actual].nombre)).toBeOnTheScreen();
      CINCO.forEach(({ codigo, nombre, hora }, indice) => {
        if (indice < actual) {
          expect(paso(codigo)).toHaveAccessibleName(`${nombre}, cumplido, ${hora}`);
        } else if (indice === actual) {
          expect(paso(codigo)).toHaveAccessibleName(`${nombre}, estado actual, ${hora}`);
        } else {
          expect(paso(codigo)).toHaveAccessibleName(`${nombre}, pendiente`);
        }
      });
    },
  );

  test.each(PLATAFORMAS)('estados-E02 — (%s) los cinco van en el orden del contrato, con los nombres que da el servidor', async (plataforma) => {
    conElPedido(pedidoEn('recolectado'));

    const seguimiento = await abrirElSeguimiento(plataforma);

    const pasos = within(seguimiento).getAllByTestId(/^paso-/);
    expect(pasos.map((elemento) => elemento.props.testID)).toEqual(CINCO.map(({ codigo }) => `paso-${codigo}`));
    CINCO.forEach(({ codigo, nombre }) => expect(within(paso(codigo)).getByText(nombre)).toBeOnTheScreen());
  });

  test.each(PLATAFORMAS)(
    'estados-E02 — (%s) no ve ningún nombre de estado fuera de los cinco: cada texto del seguimiento es uno de los cinco, su hora, "Pendiente", el folio, la lavandería, la frase del estado o cuándo se consultó',
    async (plataforma) => {
      conElPedido(pedidoEn('en_proceso'));

      const seguimiento = await abrirElSeguimiento(plataforma);

      const permitidos = new Set<string>([
        ...CINCO.map(({ nombre }) => nombre),
        ...CINCO.map(({ hora }) => hora),
        'Pendiente',
        `Pedido ${FOLIO}`,
        LAVANDERIA,
        // La frase del estado actual, el título de la lista y cuándo se consultó (estados-E33 y E34; C-309).
        FRASES.en_proceso,
        'Detalle',
        'Actualizado hace 0 s · se consulta cada 30 s',
      ]);
      const textos = textosDe(seguimiento);
      expect(textos.length).toBeGreaterThan(0);
      expect(textos.filter((texto) => !permitidos.has(texto))).toEqual([]);
    },
  );

  test.each(PLATAFORMAS)(
    'estados-E02 — (%s) con el pedido que todavía espera su pago (visible_usuario en false), ningún paso es el actual: los cinco pendientes, sin nombrar su estado',
    async (plataforma) => {
      conElPedido(POR_PAGAR);

      const seguimiento = await abrirElSeguimiento(plataforma);

      CINCO.forEach(({ codigo, nombre }) => expect(paso(codigo)).toHaveAccessibleName(`${nombre}, pendiente`));
      expect(screen.queryByTestId('estado-actual')).not.toBeOnTheScreen();
      expect(screen.queryByText('Por pagar')).not.toBeOnTheScreen();
      // Sin folio todavía: no hay "Pedido …".
      expect(textosDe(seguimiento).filter((texto) => texto.startsWith('Pedido'))).toEqual([]);
    },
  );

  test('estados-E02 — el seguimiento lleva el folio y la lavandería del pedido', async () => {
    conElPedido(pedidoEn('listo'));

    const seguimiento = await abrirElSeguimiento('android');

    expect(within(seguimiento).getByText(`Pedido ${FOLIO}`)).toBeOnTheScreen();
    expect(within(seguimiento).getByText(LAVANDERIA)).toBeOnTheScreen();
  });

  test('estados-E02 — la consulta lleva la sesión y pide el pedido por su id_publico', async () => {
    await abrirElSeguimiento('ios');

    expect(fetchFalso).toHaveBeenCalledWith(
      `${BASE}${RUTA_DEL_PEDIDO}`,
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: `Bearer ${TOKEN}` }),
      }),
    );
    expect(consultasDelPedido()).toBe(1);
  });
});

describe('estados-E24: cada estado cumplido lleva su hora', () => {
  test.each(PLATAFORMAS)(
    'estados-E24 — (%s) los cumplidos y el actual llevan la hora en que el pedido llegó a ellos, en la hora de la plaza tal como la da el servidor; los pendientes no llevan hora',
    async (plataforma) => {
      conElPedido(pedidoEn('en_proceso'));

      await abrirElSeguimiento(plataforma);

      expect(within(paso('confirmado')).getByText('09:30')).toBeOnTheScreen();
      expect(within(paso('recolectado')).getByText('10:05')).toBeOnTheScreen();
      expect(within(paso('en_proceso')).getByText('12:40')).toBeOnTheScreen();
      for (const pendiente of ['listo', 'entregado']) {
        expect(within(paso(pendiente)).getByText('Pendiente')).toBeOnTheScreen();
        expect(within(paso(pendiente)).queryByText(/\d{2}:\d{2}/)).not.toBeOnTheScreen();
      }
    },
  );

  test('estados-E24 — con el pedido que todavía espera su pago, ningún estado lleva hora', async () => {
    conElPedido(POR_PAGAR);

    const seguimiento = await abrirElSeguimiento('ios');

    expect(within(seguimiento).queryByText(/\d{2}:\d{2}/)).not.toBeOnTheScreen();
    expect(within(seguimiento).getAllByText('Pendiente')).toHaveLength(5);
  });
});

// D3 de la prueba como cliente nuevo del 2026-12-15: "Confirmado 01:45" de ayer parecía una hora futura.
describe('estados-E24: la hora lleva su día cuando no es de hoy en la plaza', () => {
  test.each([
    ['hoy', `2026-12-03T23:59:00${DESFASE}`, '09:30'],
    ['ayer', `2026-12-04T01:44:00${DESFASE}`, 'Ayer, 09:30'],
    ['hace días', `2026-12-10T08:00:00${DESFASE}`, '3 de diciembre, 09:30'],
  ])('estados-E24 — si el pedido llegó al estado %s, dice "%s"', (_cuando, ahora, esperado) => {
    expect(cuandoEnLaPlaza(`2026-12-03T09:30:00${DESFASE}`, new Date(ahora))).toBe(esperado);
  });

  test('estados-E24 — hoy es el de la plaza y no el del teléfono: a la 01:00 de la plaza, las 23:00 de ayer dicen "Ayer"', () => {
    // 2026-12-04T01:00 en la plaza (-06:00) es 2026-12-04T07:00Z: en UTC ya también es 4, pero el instante es del 3.
    expect(cuandoEnLaPlaza('2026-12-03T23:00:00-06:00', new Date('2026-12-04T07:00:00Z'))).toBe('Ayer, 23:00');
    // Y a las 23:30 de la plaza del día 3, que en UTC ya es el 4, la hora de las 23:00 es de hoy.
    expect(cuandoEnLaPlaza('2026-12-03T23:00:00-06:00', new Date('2026-12-04T05:30:00Z'))).toBe('23:00');
  });

  test('estados-E24 — en la pantalla, el pedido de ayer dice el día de cada estado cumplido', async () => {
    jest.setSystemTime(new Date(`2026-12-04T01:44:00${DESFASE}`));
    conElPedido(pedidoEn('recolectado'));

    await abrirElSeguimiento('android');

    expect(paso('confirmado')).toHaveAccessibleName('Confirmado, cumplido, Ayer, 09:30');
    expect(within(paso('recolectado')).getByText('Ayer, 10:05')).toBeOnTheScreen();
  });
});

// D4 de la prueba como cliente nuevo del 2026-12-15: después de cancelar, la línea de tiempo decía "Confirmado:
// Pendiente" y la insignia desaparecía.
describe('estados-E20: el seguimiento del pedido cancelado', () => {
  function cancelado(despuesDe: string) {
    const pedido = pedidoEn(despuesDe);
    return {
      ...pedido,
      estado: { codigo: 'cancelado', nombre: 'Cancelado', visible_usuario: false },
      // 01:00 en UTC son las 10:00 en la plaza de prueba (+09:00).
      cancelado_en: '2026-12-03T01:00:00Z',
      cancelacion: null,
      reembolso: null,
    };
  }

  test.each(PLATAFORMAS)(
    'estados-E20 — (%s) muestra los estados que ocurrieron como cumplidos y al final "Cancelado" con su hora, sin "Pendiente"',
    async (plataforma) => {
      conElPedido(cancelado('confirmado'));

      const seguimiento = await abrirElSeguimiento(plataforma);

      expect(paso('confirmado')).toHaveAccessibleName('Confirmado, cumplido, 09:30');
      expect(paso('cancelado')).toHaveAccessibleName('Cancelado, estado actual, 10:00');
      expect(screen.getByTestId('estado-actual')).toHaveTextContent('Cancelado');
      expect(within(seguimiento).queryByText('Pendiente')).not.toBeOnTheScreen();
      for (const noOcurrio of ['recolectado', 'en_proceso', 'listo', 'entregado']) {
        expect(screen.queryByTestId(`paso-${noOcurrio}`)).not.toBeOnTheScreen();
      }
    },
  );

  test('estados-E20 — sin la hora de la cancelación, dice "Cancelado" sin hora', async () => {
    conElPedido({ ...cancelado('confirmado'), cancelado_en: null });

    await abrirElSeguimiento('ios');

    expect(paso('cancelado')).toHaveAccessibleName('Cancelado, estado actual');
  });
});

describe('estados-E02: el encabezado y lo que no llega', () => {
  test('el seguimiento lleva el encabezado "Tu pedido" con "Regresar"; abierto sin pantalla anterior, regresa al inicio', async () => {
    await abrirElSeguimiento('android');

    expect(screen.getByRole('header', { name: 'Tu pedido' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(screen).toHavePathname('/inicio'));
  });

  // Sin escenario propio: si el pedido no llega, la pantalla usa los mensajes generales de la app, como la agenda y el
  // perfil de la lavandería (src/cercanas/textos.ts). Un pedido de otra cuenta responde 404 (estados-E10).
  test.each([
    ['sin conexión', MENSAJES.sinConexion, () => Promise.reject(new TypeError('Network request failed'))],
    ['el pedido no es de la cuenta (404)', MENSAJES.servidor, async () => respuesta(404, { message: 'No existe el pedido.' })],
    [
      'una respuesta fuera del contrato',
      MENSAJES.servidor,
      async () => respuesta(200, { pedido: { id_publico: ID, estado: { codigo: 'confirmado' } } }),
    ],
  ])('si el pedido no llega (%s), lo dice y no pinta el seguimiento', async (_caso, mensaje, contestar) => {
    servidor(contestar);
    await conSesion('ios');

    await renderRouter(APP, { initialUrl: `/pedido/seguimiento/${ID}` });

    expect(await screen.findByText(mensaje)).toBeOnTheScreen();
    expect(screen.queryByTestId('seguimiento')).not.toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Tu pedido' })).toBeOnTheScreen();
  });

  // UX-02 de la reauditoría del 2026-12-08: la falla tiene salida, sin esperar la consulta de los 30 segundos.
  test('base-E13 — si el pedido no llega, "Intentar de nuevo" lo consulta en ese momento y pinta el seguimiento', async () => {
    let falla = true;
    servidor(async () => (falla ? Promise.reject(new TypeError('Network request failed')) : respuesta(200, { pedido: pedidoEn('confirmado') })));
    await conSesion('android');
    await renderRouter(APP, { initialUrl: `/pedido/seguimiento/${ID}` });
    await screen.findByText(MENSAJES.sinConexion);
    const antes = consultasDelPedido();

    falla = false;
    await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

    expect(await screen.findByTestId('seguimiento')).toBeOnTheScreen();
    expect(consultasDelPedido()).toBe(antes + 1);
    expect(screen.queryByText(MENSAJES.sinConexion)).not.toBeOnTheScreen();
  });

  test('registro-E11 — sin sesión, abrir el seguimiento lleva al inicio de sesión sin consultar el pedido', async () => {
    await comprobarInstalacion();
    await marcarBienvenidaVista();

    await renderRouter(APP, { initialUrl: `/pedido/seguimiento/${ID}` });

    await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
    expect(consultasDelPedido()).toBe(0);
  });
});

describe('estados-E33: la barra y la frase del estado actual', () => {
  /** La barra: el lector de pantalla no la lee, así que se busca incluyendo lo oculto. */
  function barra(): Elemento {
    return screen.getByTestId('barra', { includeHiddenElements: true });
  }

  function tramo(codigo: string): Elemento {
    return within(barra()).getByTestId(`tramo-${codigo}`, { includeHiddenElements: true });
  }

  test.each(CASOS)(
    'estados-E33 — (%s) con el pedido en %s, la barra tiene un tramo por estado: los cumplidos en el color de acción, el actual en el suyo y los pendientes en gris',
    async (plataforma, _nombre, actual) => {
      conElPedido(pedidoEn(CINCO[actual].codigo));

      await abrirElSeguimiento(plataforma);

      const tramos = within(barra()).getAllByTestId(/^tramo-/, { includeHiddenElements: true });
      expect(tramos.map((elemento) => elemento.props.testID)).toEqual(CINCO.map(({ codigo }) => `tramo-${codigo}`));
      CINCO.forEach(({ codigo }, indice) => {
        const tono =
          indice < actual ? color.semantico.accion : indice === actual ? colorDelEstado(codigo) : color.semantico.borde;
        expect(tramo(codigo)).toHaveStyle({ backgroundColor: tono });
      });
      // Sin nombres: el estado va escrito en grande arriba, y los cinco, en el detalle (C-362).
      expect(within(barra()).queryByText(/.+/, { includeHiddenElements: true })).toBeNull();
      // La palomita va solo en los cumplidos del detalle.
      expect(screen.queryAllByText('✓', { includeHiddenElements: true })).toHaveLength(actual);
    },
  );

  test.each(CASOS)('estados-E33 — (%s) con el pedido en %s, junto a la barra va la frase de ese estado', async (plataforma, _nombre, actual) => {
    const { codigo } = CINCO[actual];
    conElPedido(pedidoEn(codigo));

    await abrirElSeguimiento(plataforma);

    expect(screen.getByTestId('frase-del-estado')).toHaveTextContent(FRASES[codigo]);
    // Solo la del estado actual.
    Object.values(FRASES)
      .filter((frase) => frase !== FRASES[codigo])
      .forEach((frase) => expect(screen.queryByText(frase)).not.toBeOnTheScreen());
  });

  test.each(PLATAFORMAS)('estados-E33 — (%s) el pedido que espera su pago no lleva frase', async (plataforma) => {
    conElPedido(POR_PAGAR);

    await abrirElSeguimiento(plataforma);

    expect(screen.queryByTestId('frase-del-estado')).not.toBeOnTheScreen();
    CINCO.forEach(({ codigo }) => expect(tramo(codigo)).toHaveStyle({ backgroundColor: color.semantico.borde }));
  });

  test.each(PLATAFORMAS)('estados-E33 — (%s) el lector de pantalla no lee la barra: la lista ya dice lo mismo', async (plataforma) => {
    conElPedido(pedidoEn('recolectado'));

    await abrirElSeguimiento(plataforma);

    expect(screen.queryByTestId('barra')).not.toBeOnTheScreen();
    expect(barra()).toBeTruthy();
    // La lista sí se lee, con su título.
    expect(screen.getByText('Detalle')).toBeOnTheScreen();
    expect(paso('recolectado')).toHaveAccessibleName('Recolectado, estado actual, 10:05');
  });
});

// La muestra que aprobó Arthur el 2026-12-29 (C-362).
describe('estados-E36: el estado se lee de lejos', () => {
  test.each(CASOS)('estados-E36 — (%s) con el pedido en %s, el estado es lo más grande de la pantalla, con su color, y la luz lo toma', async (plataforma, nombre, actual) => {
    const tono = colorDelEstado(CINCO[actual].codigo);
    conElPedido(pedidoEn(CINCO[actual].codigo));

    await abrirElSeguimiento(plataforma);

    expect(within(screen.getByTestId('estado-actual')).getByText(nombre)).toHaveStyle({
      color: tono,
      fontSize: tipografia.escala.despliegue_mayor,
    });
    const luz = screen.getByTestId('luz', { includeHiddenElements: true });
    expect(StyleSheet.flatten(luz.props.style).backgroundImage).toContain(tono);
  });

  test('estados-E36 — con el pedido que espera su pago no se nombra ningún estado, y la luz es la de la marca', async () => {
    conElPedido(POR_PAGAR);

    await abrirElSeguimiento('android');

    expect(screen.queryByTestId('estado-actual')).not.toBeOnTheScreen();
    const luz = screen.getByTestId('luz', { includeHiddenElements: true });
    expect(StyleSheet.flatten(luz.props.style).backgroundImage).toBe(luzDeFondo());
  });

  test('estados-E36 — el detalle va en su panel, y la barra inferior dice Pedidos y abre "Mis pedidos"', async () => {
    await abrirElSeguimiento('android');

    const detalle = within(screen.getByTestId('detalle-del-pedido'));
    expect(detalle.getByRole('header', { name: 'Detalle' })).toBeOnTheScreen();
    expect(detalle.getAllByTestId(/^paso-/)).toHaveLength(5);
    const pedidos = screen.getByRole('link', { name: 'Mis pedidos' });
    expect(pedidos).toBeSelected();
    await fireEvent.press(pedidos);
    await waitFor(() => expect(screen).toHavePathname('/pedidos'));
  });
});

describe('estados-E37: cuándo estará lista la ropa', () => {
  const ESTARA_LISTA = { instante: `2026-12-04T17:00:00${DESFASE}`, fecha: '2026-12-04', hora: '17:00' };

  // Lo que prometió la lavandería al aceptar (Orden de Cambio 3), en la hora de la plaza; ya Listo, vale la hora real.
  test.each(CASOS)('estados-E37 — (%s) con el pedido en %s, se dice solo hasta que llega a Listo', async (plataforma, _nombre, actual) => {
    conElPedido({ ...pedidoEn(CINCO[actual].codigo), estara_lista: ESTARA_LISTA });

    await abrirElSeguimiento(plataforma);

    await screen.findByTestId('estado-actual');
    if (['listo', 'entregado'].includes(CINCO[actual].codigo)) {
      expect(screen.queryByTestId('estara-lista')).not.toBeOnTheScreen();
    } else {
      expect(screen.getByTestId('estara-lista')).toHaveTextContent(
        'La lavandería tendrá lista tu ropa el viernes 4 de diciembre a las 17:00.',
      );
    }
  });

  test.each([
    ['la lavandería todavía no lo acepta', { estara_lista: null }],
    ['el servidor no la manda', {}],
  ])('estados-E37 — si %s, no se dice nada', async (_caso, datos) => {
    conElPedido({ ...pedidoEn('confirmado'), ...datos });

    await abrirElSeguimiento('android');

    await screen.findByTestId('estado-actual');
    expect(screen.queryByTestId('estara-lista')).not.toBeOnTheScreen();
  });

  test('estados-E37 — en un pedido cancelado tampoco se dice', async () => {
    conElPedido({
      ...pedidoEn('confirmado'),
      estado: { codigo: 'cancelado', nombre: 'Cancelado', visible_usuario: false },
      estara_lista: ESTARA_LISTA,
    });

    await abrirElSeguimiento('ios');

    await screen.findByTestId('estado-actual');
    expect(screen.queryByTestId('estara-lista')).not.toBeOnTheScreen();
  });
});

describe('estados-E34: hace cuánto se consultó', () => {
  test.each(PLATAFORMAS)('estados-E34 — (%s) al llegar el pedido dice "Actualizado hace 0 s · se consulta cada 30 s"', async (plataforma) => {
    await abrirElSeguimiento(plataforma);

    expect(screen.getByTestId('actualizado')).toHaveTextContent('Actualizado hace 0 s · se consulta cada 30 s');
  });
});
