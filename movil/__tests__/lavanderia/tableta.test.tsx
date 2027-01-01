// Specs: openspec/changes/pedidos-de-la-lavanderia (pedidos-lavanderia-E20 y E21), alta-de-lavanderias
// (alta-lavanderias-E38) e historial-de-la-lavanderia (historial-lavanderia-E09). El Módulo B se lee bien en tableta y
// en celular (C-314 y C-318; decisión 6 del acta del 2026-12-19): desde 600 dp de ancho, las listas de tarjetas van en
// dos columnas, el rechazo y la recolección ponen el pedido a un lado y lo que se llena al otro, y los formularios y las
// listas de lectura van en una columna centrada de 640 dp como máximo. Más angosta, todo queda como antes. Solo cambia
// la presentación: las tarjetas, los datos y los botones son los mismos (CLAUDE.md §2-bis).
//
// Se abre la app real con la sesión de la cuenta de socio lavandería y el servidor simulado (__tests__/apoyo/lavanderia.ts),
// con la ventana de una tableta en vertical (800 dp) o la de un celular (390 dp). Jest no mide: las pruebas revisan la
// composición que la app arma para cada ancho.
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import {
  abrirLaAppConSesion,
  ANCHO_DE_TABLETA,
  NUEVO,
  OTRO,
  ponerElAnchoDeLaPantalla,
  RUTA_DE_LOS_PEDIDOS,
  TERCERO,
  usarElServidorDeLaLavanderia,
} from '../apoyo/lavanderia';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaLavanderia('tableta');

const COLUMNA_DE_LECTURA = { maxWidth: 640, alignSelf: 'center', width: '100%' } as const;

function enTableta() {
  ponerElAnchoDeLaPantalla(ANCHO_DE_TABLETA);
}

/** La lista con un pedido nuevo por aceptar y dos ya aceptados. */
async function abrirLosPedidos() {
  servidor().poner('confirmado', NUEVO);
  servidor().poner('aceptado', OTRO);
  servidor().poner('aceptado', TERCERO);
  await abrirLaAppConSesion('android', RUTA_DE_LOS_PEDIDOS);
  await screen.findByTestId(`pedido-${TERCERO.id_publico}`);
}

function tarjeta(id: string) {
  return within(screen.getByTestId(`pedido-${id}`));
}

async function abrirElRechazo() {
  await abrirLosPedidos();
  await fireEvent.press(tarjeta(NUEVO.id_publico).getByRole('button', { name: 'Rechazar' }));
  await screen.findByRole('header', { name: 'Rechazar pedido' });
}

async function abrirLaRecoleccion() {
  await abrirLosPedidos();
  await fireEvent.press(tarjeta(OTRO.id_publico).getByRole('button', { name: 'Marcar como recolectado' }));
  await screen.findByRole('header', { name: 'Recolectar pedido' });
}

async function abrirLaAsignacion() {
  await abrirLosPedidos();
  await fireEvent.press(
    tarjeta(OTRO.id_publico).getByRole('link', { name: `Asignar repartidor al pedido ${OTRO.folio}` }),
  );
  await screen.findByRole('header', { name: 'Asignar repartidor' });
}

/** Lo que va en cada lado del par de columnas. */
function lados() {
  const par = screen.getByTestId('par-de-columnas');
  return { par, izquierda: within(screen.getByTestId('columna-izquierda')), derecha: within(screen.getByTestId('columna-derecha')) };
}

describe('pedidos-lavanderia-E20: los pedidos activos en tableta', () => {
  test('pedidos-lavanderia-E20 — las tarjetas van en dos columnas, cada una con sus mismos datos y botones', async () => {
    enTableta();
    await abrirLosPedidos();

    const rejilla = screen.getByTestId('rejilla');
    expect(rejilla).toHaveStyle({ flexDirection: 'row', flexWrap: 'wrap' });
    const celdas = within(rejilla).getAllByTestId('celda');
    expect(celdas).toHaveLength(3);
    for (const celda of celdas) {
      expect(celda).toHaveStyle({ width: '50%' });
    }
    expect(within(celdas[0]).getByTestId(`pedido-${NUEVO.id_publico}`)).toBeOnTheScreen();
    expect(within(celdas[2]).getByTestId(`pedido-${TERCERO.id_publico}`)).toBeOnTheScreen();
    expect(tarjeta(NUEVO.id_publico).getByRole('button', { name: 'Aceptar' })).toBeOnTheScreen();
    expect(tarjeta(NUEVO.id_publico).getByRole('button', { name: 'Rechazar' })).toBeOnTheScreen();
    expect(tarjeta(OTRO.id_publico).getByRole('button', { name: 'Marcar como recolectado' })).toBeOnTheScreen();
    // Las entradas a lo demás del módulo siguen arriba.
    expect(screen.getByRole('link', { name: 'Historial de pedidos' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Perfil y horarios' })).toBeOnTheScreen();
  });

  test('pedidos-lavanderia-E20 — el rechazo pone la tarjeta del pedido de un lado y el motivo del otro', async () => {
    enTableta();
    await abrirElRechazo();

    const { par, izquierda, derecha } = lados();
    expect(par).toHaveStyle({ flexDirection: 'row' });
    expect(izquierda.getByTestId(`pedido-${NUEVO.id_publico}`)).toBeOnTheScreen();
    expect(derecha.getByLabelText('Motivo del rechazo')).toBeOnTheScreen();
    expect(derecha.getByRole('button', { name: 'Escribe el motivo' })).toBeOnTheScreen();
  });

  test('pedidos-lavanderia-E20 — aceptar pone la tarjeta del pedido de un lado y la hora en que estará lista del otro', async () => {
    enTableta();
    await abrirLosPedidos();
    await fireEvent.press(tarjeta(NUEVO.id_publico).getByRole('button', { name: 'Aceptar' }));
    await screen.findByRole('header', { name: '¿Cuándo estará lista la ropa?' });

    const { izquierda, derecha } = lados();
    expect(izquierda.getByTestId(`pedido-${NUEVO.id_publico}`)).toBeOnTheScreen();
    expect(derecha.getByTestId('selector-de-dia-y-hora')).toBeOnTheScreen();
    expect(derecha.getByRole('button', { name: 'Elige el día y la hora' })).toBeOnTheScreen();
  });

  test('pedidos-lavanderia-E20 — la recolección pone la tarjeta del pedido de un lado y las fotos del otro', async () => {
    enTableta();
    await abrirLaRecoleccion();

    const { izquierda, derecha } = lados();
    expect(izquierda.getByTestId(`pedido-${OTRO.id_publico}`)).toBeOnTheScreen();
    expect(derecha.getByRole('button', { name: 'Tomar foto' })).toBeOnTheScreen();
  });

  test('pedidos-lavanderia-E20 — la asignación va en una columna centrada de 640 dp como máximo', async () => {
    enTableta();
    await abrirLaAsignacion();

    expect(screen.getByTestId('contenido')).toHaveStyle(COLUMNA_DE_LECTURA);
  });
});

describe('pedidos-lavanderia-E21: los pedidos activos en celular', () => {
  test('pedidos-lavanderia-E21 — las tarjetas van en una columna, sin la rejilla', async () => {
    await abrirLosPedidos();

    expect(screen.queryByTestId('rejilla')).not.toBeOnTheScreen();
    expect(screen.getByTestId(`pedido-${NUEVO.id_publico}`)).toBeOnTheScreen();
    expect(screen.getByTestId(`pedido-${TERCERO.id_publico}`)).toBeOnTheScreen();
  });

  test('pedidos-lavanderia-E21 — el rechazo y la recolección van en una columna, sin el par de columnas', async () => {
    await abrirElRechazo();
    expect(screen.queryByTestId('par-de-columnas')).not.toBeOnTheScreen();
    expect(screen.getByLabelText('Motivo del rechazo')).toBeOnTheScreen();
  });

  test('pedidos-lavanderia-E21 — la asignación ocupa todo el ancho', async () => {
    await abrirLaAsignacion();
    expect(screen.getByTestId('contenido')).not.toHaveStyle({ maxWidth: 640 });
  });
});

describe('alta-lavanderias-E38: el registro y el perfil en tableta y en celular', () => {
  test('alta-lavanderias-E38 — en tableta, el perfil y horarios y su botón van en una columna de 640 dp', async () => {
    enTableta();
    await abrirLosPedidos();
    await fireEvent.press(screen.getByRole('link', { name: 'Perfil y horarios' }));
    await screen.findByLabelText('Nombre');

    expect(screen.getByTestId('contenido')).toHaveStyle(COLUMNA_DE_LECTURA);
    expect(screen.getByTestId('acciones')).toHaveStyle(COLUMNA_DE_LECTURA);
    expect(within(screen.getByTestId('acciones')).getByRole('button', { name: 'Guardar cambios' })).toBeOnTheScreen();
  });

  test('alta-lavanderias-E38 — en tableta, el registro va en una columna de 640 dp', async () => {
    enTableta();
    servidor().lavanderias = [];
    await abrirLaAppConSesion('android', RUTA_DE_LOS_PEDIDOS);
    await waitFor(() => expect(screen).toHavePathname('/lavanderia/registro'));
    await screen.findByLabelText('Nombre');

    expect(screen.getByTestId('contenido')).toHaveStyle(COLUMNA_DE_LECTURA);
    expect(screen.getByTestId('acciones')).toHaveStyle(COLUMNA_DE_LECTURA);
  });

  test('alta-lavanderias-E38 — en celular, el perfil ocupa todo el ancho', async () => {
    await abrirLosPedidos();
    await fireEvent.press(screen.getByRole('link', { name: 'Perfil y horarios' }));
    await screen.findByLabelText('Nombre');

    expect(screen.getByTestId('contenido')).not.toHaveStyle({ maxWidth: 640 });
    expect(screen.getByTestId('acciones')).not.toHaveStyle({ maxWidth: 640 });
  });
});

describe('historial-lavanderia-E09: el historial y las estadísticas en tableta y en celular', () => {
  function entregarDos() {
    servidor().entregar(NUEVO, { entregado_en: '2026-12-04T01:30:00Z', fecha: '2026-12-03' });
    servidor().entregar(OTRO, { entregado_en: '2026-12-02T17:00:00Z', fecha: '2026-12-02' });
  }

  async function abrir(enlace: string, titulo: string) {
    await abrirLaAppConSesion('android', RUTA_DE_LOS_PEDIDOS);
    await screen.findByRole('header', { name: 'Pedidos activos' });
    await fireEvent.press(screen.getByRole('link', { name: enlace }));
    await screen.findByRole('header', { name: titulo });
  }

  test('historial-lavanderia-E09 — en tableta, los pedidos del historial van en dos columnas', async () => {
    enTableta();
    entregarDos();
    await abrir('Historial de pedidos', 'Historial de pedidos');
    await screen.findByTestId(`entregado-${NUEVO.id_publico}`);

    const celdas = within(screen.getByTestId('rejilla')).getAllByTestId('celda');
    expect(celdas).toHaveLength(2);
    expect(within(celdas[0]).getByTestId(`entregado-${NUEVO.id_publico}`)).toBeOnTheScreen();
    expect(within(celdas[1]).getByTestId(`entregado-${OTRO.id_publico}`)).toBeOnTheScreen();
  });

  test('historial-lavanderia-E09 — en tableta, las estadísticas van en una columna de 640 dp', async () => {
    enTableta();
    await abrir('Estadísticas', 'Estadísticas');
    await screen.findByTestId('pedidos-del-dia');

    expect(screen.getByTestId('contenido')).toHaveStyle(COLUMNA_DE_LECTURA);
  });

  test('historial-lavanderia-E09 — en celular, el historial va en una columna y las estadísticas a todo el ancho', async () => {
    entregarDos();
    await abrir('Historial de pedidos', 'Historial de pedidos');
    await screen.findByTestId(`entregado-${NUEVO.id_publico}`);
    expect(screen.queryByTestId('rejilla')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await fireEvent.press(await screen.findByRole('link', { name: 'Estadísticas' }));
    await screen.findByTestId('pedidos-del-dia');
    expect(screen.getByTestId('contenido')).not.toHaveStyle({ maxWidth: 640 });
  });
});
