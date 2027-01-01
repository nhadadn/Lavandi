// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, requisito "Gestión de
// repartidores en la app": administracion-app-E19 (la lista y la ficha), E20 (dar de alta en una plaza), E21 (suspender y
// levantar la suspensión) y E22 (dar de baja), con E03 (cada entrada abre su pantalla dentro de la app), E05 (el 401 en
// cada pantalla) y E12 (el 404 y el 409). Tareas 6.1 y 6.2 de openspec/changes/administracion-en-la-app/tasks.md. Y el
// requisito "Las pantallas del Módulo D con el lenguaje del tablero": administracion-app-E78, la lista con la Propuesta
// 07 (P7-08), tarea 24.8.
//
// El Módulo D #2 pide "Alta, baja, suspensión y edición de socios repartidores" (NSV-2026-001-v8.pdf:19:ANEXO A,
// Sección A.3), y el Módulo C #1, que "El alta, validación y autorización del repartidor corresponden a EL CLIENTE"
// (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3). Arthur decidió que la administración lo hace en la app (C-247); cómo, lo
// decide ADR-0022 (decisiones 9 y 11). Las reglas son las del panel (repartidor-E05 a E07 y E31): la app muestra los
// botones que el servidor dice que el estado permite y no decide ninguno.
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado de la
// administración (__tests__/apoyo/administracion.ts) y los repartidores del contrato de RepartidoresController
// (__tests__/apoyo/administracion/repartidores.ts).
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { MENSAJES } from '../../src/acceso/mensajes';
import { leerToken } from '../../src/sesion/almacen';
import { color } from '../../src/tema/theme';
import {
  abrirLaAppConLaAdministracion,
  PLATAFORMAS,
  respuesta,
  RUTA_DEL_INICIO,
  usarElServidorDeLaAdministracion,
  type Plataforma,
} from '../apoyo/administracion';
import { consultasDeLosIndicadores } from '../apoyo/administracion/indicadores';
import {
  accionesMandadas,
  ACTIVO,
  ACTIVO_6,
  ACTIVO_7,
  comoSale,
  consultas,
  consultasDeLasEntregas,
  DE_BAJA,
  NO_EXISTE,
  OTRO_PENDIENTE,
  PENDIENTE,
  PLAZAS,
  QUE_NO_EXISTE,
  SIETE_REPARTIDORES,
  SUSPENDIDO,
  transicionNoPermitida,
  usarLasEntregas,
  usarLosRepartidores,
  type RepartidorGuardado,
} from '../apoyo/administracion/repartidores';
import { laSeccion } from '../apoyo/administracion/tablero';
import { DialogoDeLaApp, type BotonDelDialogo } from '../../src/piezas/dialogoDeLaApp';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaAdministracion('administracion-repartidores');
const repartidores = usarLosRepartidores(servidor);

const RUTA_DE_LA_LISTA = '/administracion/repartidores';
const DURANGO = PLAZAS[0].nombre;
const TORREON = PLAZAS[1].nombre;

let dialogo: jest.SpyInstance;

beforeEach(() => {
  // El diálogo puede ser ya una simulación que guarda las llamadas de todo el archivo.
  dialogo = jest.spyOn(DialogoDeLaApp, 'alert').mockImplementation(() => {});
  dialogo.mockClear();
});

function rutaDeLaFicha(repartidor: Pick<RepartidorGuardado, 'id_publico'>): string {
  return `${RUTA_DE_LA_LISTA}/${repartidor.id_publico}`;
}

async function abrirLaLista(plataforma: Plataforma) {
  await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LA_LISTA);
  await screen.findByRole('link', { name: /^Repartidor de prueba 1,/ });
}

async function abrirLaFicha(plataforma: Plataforma, repartidor: RepartidorGuardado) {
  await abrirLaAppConLaAdministracion(plataforma, rutaDeLaFicha(repartidor));
  await screen.findByRole('header', { name: repartidor.nombre as string });
}

/** Lo que dice cada fila de la lista, como la lee el lector de pantalla, en su orden. */
function filasDeLaLista(): string[] {
  return screen.getAllByRole('link').map((fila) => fila.props.accessibilityLabel as string);
}

/** La tarjeta de un repartidor por dar de alta (administracion-app-E78). */
function tarjetaDe(repartidor: RepartidorGuardado) {
  return screen.getByTestId(`pendiente-${repartidor.id_publico}`);
}

/** La fila de un repartidor de los demás grupos (administracion-app-E78). */
function filaDe(repartidor: RepartidorGuardado) {
  return screen.getByTestId(`repartidor-${repartidor.id_publico}`);
}

/** Los repartidores en el orden en que se ven, de arriba abajo, por su id_publico: los de las tarjetas y los de las filas. */
function repartidoresEnOrden(): string[] {
  return screen
    .getAllByTestId(/^(pendiente|repartidor)-[0-9a-z]+$/)
    .map((elemento) => (elemento.props.testID as string).replace(/^(pendiente|repartidor)-/, ''));
}

/** Los títulos de los grupos, como los lee el lector de pantalla, en su orden. */
function gruposEnOrden(): string[] {
  return screen.getAllByTestId(/^grupo-[a-z]+$/).map((grupo) => grupo.props.accessibilityLabel as string);
}

/** Los botones fijos abajo de la ficha, en su orden. */
function botonesDeLaFicha(): string[] {
  return within(screen.getByTestId('acciones'))
    .getAllByRole('button')
    .map((boton) => within(boton).getByText(/.+/).props.children as string);
}

function botonDeLaFicha(nombre: string) {
  return within(screen.getByTestId('acciones')).getByRole('button', { name: nombre });
}

/** El título, el texto y los botones del último diálogo de confirmación. */
function ultimoDialogo(): { titulo: string; texto: string | undefined; botones: BotonDelDialogo[] } {
  const [titulo, texto, botones] = dialogo.mock.calls[dialogo.mock.calls.length - 1] as [
    string,
    string | undefined,
    BotonDelDialogo[],
  ];
  return { titulo, texto, botones };
}

async function tocar(botones: BotonDelDialogo[], texto: string) {
  const boton = botones.find((opcion) => opcion.text === texto);
  expect(boton).toBeDefined();
  await act(async () => {
    boton?.onPress?.();
  });
}

/** Toca el botón de la ficha y confirma en el diálogo; devuelve el título y el texto del diálogo. */
async function hacerYConfirmar(boton: string, confirmacion = boton) {
  await fireEvent.press(botonDeLaFicha(boton));
  const { titulo, texto, botones } = ultimoDialogo();
  await tocar(botones, confirmacion);
  return { titulo, texto };
}

/** Elige la plaza del alta en la hoja del Selector, con las plazas que dio el servidor. */
async function elegirPlaza(nombre: string) {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Plaza para el alta' })).toBeEnabled());
  await fireEvent.press(screen.getByRole('button', { name: 'Plaza para el alta' }));
  await fireEvent.press(within(screen.getByTestId('hoja-plaza')).getByRole('radio', { name: nombre }));
}

describe('administracion-app-E03: cada entrada abre su pantalla dentro de la app', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E03 — (%s) "Repartidores" del inicio abre la lista, una fila abre su ficha y "Regresar" vuelve a la lista, que se pide de nuevo',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
      await screen.findByRole('header', { name: 'Administración' });
      // El inicio pide la misma lista para su conteo de pendientes (administracion-app-E03).
      await waitFor(() => expect(consultas(servidor(), RUTA_DE_LA_LISTA)).toBe(1));

      // La tarjeta de Repartidores en el mosaico del tablero, con su renglón de estado o sin él.
      await fireEvent.press(screen.getByRole('link', { name: laSeccion('Repartidores') }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LA_LISTA));
      expect(await screen.findByRole('header', { name: 'Repartidores' })).toBeOnTheScreen();
      await fireEvent.press(await screen.findByRole('link', { name: /^Repartidor de prueba 1,/ }));

      await waitFor(() => expect(screen).toHavePathname(rutaDeLaFicha(ACTIVO)));
      expect(await screen.findByRole('header', { name: ACTIVO.nombre as string })).toBeOnTheScreen();
      expect(consultas(servidor(), rutaDeLaFicha(ACTIVO))).toBe(1);
      expect(consultas(servidor(), RUTA_DE_LA_LISTA)).toBe(2);

      await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LA_LISTA));
      await waitFor(() => expect(consultas(servidor(), RUTA_DE_LA_LISTA)).toBe(3));
    },
  );
});

describe('administracion-app-E19: la lista y la ficha de los repartidores', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E19 — (%s) la lista trae a todos, pendientes sin plaza, activos, suspendidos y de baja, con su nombre, su estado y su plaza o "Sin plaza"; los pendientes, primero',
    async (plataforma) => {
      await abrirLaLista(plataforma);

      // Los pendientes, primero, cada uno en su tarjeta de "Por dar de alta" (administracion-app-E78); los demás, en su
      // fila, que se toca.
      expect(repartidoresEnOrden()).toEqual(
        [PENDIENTE, OTRO_PENDIENTE, ACTIVO, SUSPENDIDO, DE_BAJA].map(({ id_publico }) => id_publico),
      );
      for (const pendiente of [PENDIENTE, OTRO_PENDIENTE]) {
        expect(within(tarjetaDe(pendiente)).getByText(pendiente.nombre as string)).toBeOnTheScreen();
        expect(within(tarjetaDe(pendiente)).getByText('Pendiente')).toBeOnTheScreen();
        expect(within(tarjetaDe(pendiente)).getByText('Sin plaza')).toBeOnTheScreen();
      }
      expect(filasDeLaLista()).toEqual([
        `${ACTIVO.nombre}, Activo, ${DURANGO}`,
        `${SUSPENDIDO.nombre}, Suspendido, ${TORREON}`,
        `${DE_BAJA.nombre}, Dado de baja, ${DURANGO}`,
      ]);
      // Lo mismo, a la vista: el nombre, la insignia y la plaza.
      const suspendido = screen.getByRole('link', { name: /^Repartidor de prueba 2,/ });
      expect(within(suspendido).getByText(SUSPENDIDO.nombre as string)).toBeOnTheScreen();
      expect(within(suspendido).getByText('Suspendido')).toBeOnTheScreen();
      expect(within(suspendido).getByText(TORREON)).toBeOnTheScreen();
      // La lista no pide las fichas: pide la lista y, para las entregas de cada fila, los indicadores de socios
      // (administracion-app-E78).
      await waitFor(() =>
        expect(
          servidor()
            .peticiones()
            .filter(({ ruta }) => ruta.startsWith('/administracion'))
            .map(({ metodo, ruta }) => `${metodo} ${ruta}`)
            .sort(),
        ).toEqual([`GET ${RUTA_DE_LA_LISTA}`, 'GET /administracion/indicadores/socios'].sort()),
      );
    },
  );

  const FICHAS: [RepartidorGuardado, string, string[]][] = [
    [PENDIENTE, 'Pendiente', ['Elige una plaza para darlo de alta', 'Editar', 'Dar de baja']],
    [ACTIVO, 'Activo', ['Editar', 'Suspender', 'Dar de baja']],
    [SUSPENDIDO, 'Suspendido', ['Levantar la suspensión', 'Editar', 'Dar de baja']],
    [DE_BAJA, 'Dado de baja', ['Editar']],
  ];

  test.each(
    PLATAFORMAS.flatMap((plataforma) =>
      FICHAS.map(([repartidor, estado, botones]) => [plataforma, estado, repartidor, botones] as const),
    ),
  )(
    'administracion-app-E19 — (%s) la ficha de uno %s trae su nombre, su teléfono, su correo, su foto y su tipo de vehículo, y solo los botones que su estado permite',
    async (plataforma, estado, repartidor, botones) => {
      await abrirLaFicha(plataforma, repartidor);

      expect(screen.getByRole('header', { name: 'Repartidor' })).toBeOnTheScreen();
      expect(screen.getByText(estado)).toBeOnTheScreen();
      expect(screen.getByText(repartidor.plaza?.nombre ?? 'Sin plaza')).toBeOnTheScreen();
      expect(screen.getByLabelText(`Teléfono: ${repartidor.telefono}`)).toBeOnTheScreen();
      expect(screen.getByLabelText(`Correo: ${repartidor.correo}`)).toBeOnTheScreen();
      expect(screen.getByLabelText(`Tipo de vehículo: ${repartidor.tipo_vehiculo}`)).toBeOnTheScreen();
      // La foto se anuncia "Foto de perfil", como en las imágenes 15 a 19; sin foto, el círculo lleva el ícono de persona y no se
      // anuncia.
      if (repartidor.foto) {
        expect(screen.getByLabelText('Foto de perfil').props.source).toEqual({ uri: repartidor.foto.url });
      } else {
        expect(screen.queryByLabelText('Foto de perfil')).not.toBeOnTheScreen();
        expect(screen.getByTestId('sin-foto', { includeHiddenElements: true })).not.toBeEmptyElement();
        expect(screen.queryByTestId('sin-foto')).toBeNull();
      }
      expect(botonesDeLaFicha()).toEqual(botones);
      // Su posición no sale (DD-077), y la ficha no pide más que al repartidor y, si se puede dar de alta, las plazas.
      expect(
        servidor()
          .peticiones()
          .filter(({ ruta }) => ruta.startsWith('/administracion'))
          .map(({ metodo, ruta }) => `${metodo} ${ruta}`)
          .sort(),
      ).toEqual(
        [`GET ${rutaDeLaFicha(repartidor)}`, ...(repartidor.estado === 'pendiente' ? ['GET /administracion/plazas'] : [])].sort(),
      );
    },
  );

  test.each([
    ['ios', ACTIVO, '4.5 de 5'],
    ['android', PENDIENTE, 'Sin calificaciones'],
  ] as const)(
    'repartidor-E27 — (%s) la ficha dice la calificación promedio que le dieron los usuarios, como la da el servidor; sin ninguna, "Sin calificaciones" (C-200)',
    async (plataforma, repartidor, promedio) => {
      await abrirLaFicha(plataforma, repartidor);

      expect(screen.getByLabelText(`Calificación promedio: ${promedio}`)).toBeOnTheScreen();
    },
  );

  test('administracion-app-E19 — los botones salen de las transiciones que da el servidor, no del estado: la app no decide ninguna regla', async () => {
    servidor().interceptar = ({ metodo, ruta }) =>
      metodo === 'GET' && ruta === rutaDeLaFicha(ACTIVO)
        ? respuesta(200, { repartidor: { ...comoSale(ACTIVO), transiciones: ['dar_de_baja'] } })
        : undefined;

    await abrirLaFicha('android', ACTIVO);

    expect(screen.getByText('Activo')).toBeOnTheScreen();
    expect(botonesDeLaFicha()).toEqual(['Editar', 'Dar de baja']);
  });

  test('administracion-app-E19 — sin ningún repartidor, la lista lo dice como el panel con su tabla vacía', async () => {
    servidor().interceptar = ({ metodo, ruta }) =>
      metodo === 'GET' && ruta === RUTA_DE_LA_LISTA ? respuesta(200, { repartidores: [] }) : undefined;

    await abrirLaAppConLaAdministracion('android', RUTA_DE_LA_LISTA);

    expect(await screen.findByText('No se encontraron registros')).toBeOnTheScreen();
    expect(screen.queryAllByRole('link')).toEqual([]);
  });

  test('administracion-app-E19 — sin conexión, la lista lo dice con el mensaje de la app y "Intentar de nuevo" la vuelve a pedir', async () => {
    servidor().interceptar = ({ metodo, ruta }) => {
      if (metodo === 'GET' && ruta === RUTA_DE_LA_LISTA) {
        throw new TypeError('Network request failed');
      }
      return undefined;
    };
    await abrirLaAppConLaAdministracion('ios', RUTA_DE_LA_LISTA);

    expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
    expect(screen.queryAllByRole('link')).toEqual([]);

    servidor().interceptar = null;
    await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

    expect(await screen.findByRole('link', { name: /^Repartidor de prueba 1,/ })).toBeOnTheScreen();
    expect(tarjetaDe(PENDIENTE)).toBeOnTheScreen();
    expect(screen.queryByText(MENSAJES.sinConexion)).not.toBeOnTheScreen();
  });
});

describe('administracion-app-E20: dar de alta a un repartidor en una plaza', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E20 — (%s) elige la plaza de las que da el servidor, el botón la nombra, lo confirma y la ficha lo muestra activo en esa plaza',
    async (plataforma) => {
      await abrirLaFicha(plataforma, PENDIENTE);

      await waitFor(() => expect(screen.getByRole('button', { name: 'Plaza para el alta' })).toBeEnabled());
      await fireEvent.press(screen.getByRole('button', { name: 'Plaza para el alta' }));
      const opciones = within(screen.getByTestId('hoja-plaza'))
        .getAllByRole('radio')
        .map((opcion) => opcion.props.accessibilityLabel as string);
      expect(opciones).toEqual(PLAZAS.map(({ nombre }) => nombre));
      await fireEvent.press(within(screen.getByTestId('hoja-plaza')).getByRole('radio', { name: DURANGO }));

      const { titulo, texto } = await hacerYConfirmar(`Dar de alta en ${DURANGO}`, 'Dar de alta');

      expect(titulo).toBe('Dar de alta al repartidor');
      expect(texto).toBe(
        `Queda activo en ${DURANGO} y ve los pedidos que se le asignen en ella. La validación de sus datos ocurre fuera de la plataforma.`,
      );
      await waitFor(() => expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']));
      expect(screen.getByText('Activo')).toBeOnTheScreen();
      expect(screen.getByText(DURANGO)).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Plaza para el alta' })).not.toBeOnTheScreen();
      expect(accionesMandadas(servidor())).toEqual([
        { metodo: 'POST', ruta: `${rutaDeLaFicha(PENDIENTE)}/alta`, cuerpo: { plaza: DURANGO } },
      ]);
      expect(repartidores().de(PENDIENTE.id_publico)).toMatchObject({ estado: 'activo', plaza: { nombre: DURANGO } });
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E20 — (%s) sin plaza elegida, el botón del alta no se puede tocar y dice qué falta, y la app no lo manda',
    async (plataforma) => {
      await abrirLaFicha(plataforma, PENDIENTE);
      await waitFor(() => expect(screen.getByRole('button', { name: 'Plaza para el alta' })).toBeEnabled());

      const alta = botonDeLaFicha('Elige una plaza para darlo de alta');
      expect(alta).toBeDisabled();
      await fireEvent.press(alta);

      expect(dialogo).not.toHaveBeenCalled();
      expect(accionesMandadas(servidor())).toEqual([]);
      expect(repartidores().de(PENDIENTE.id_publico).estado).toBe('pendiente');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E20 — (%s) sin conexión, las plazas lo dicen con el mensaje de la app y "Intentar de nuevo" las vuelve a pedir',
    async (plataforma) => {
      servidor().interceptar = ({ metodo, ruta }) => {
        if (metodo === 'GET' && ruta === '/administracion/plazas') {
          throw new TypeError('Network request failed');
        }
        return undefined;
      };
      await abrirLaFicha(plataforma, PENDIENTE);

      expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Plaza para el alta' })).toBeDisabled();

      servidor().interceptar = null;
      await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

      await elegirPlaza(DURANGO);
      expect(screen.queryByText(MENSAJES.sinConexion)).not.toBeOnTheScreen();
      expect(botonDeLaFicha(`Dar de alta en ${DURANGO}`)).toBeEnabled();
      expect(consultas(servidor(), '/administracion/plazas')).toBe(2);
    },
  );

  test('administracion-app-E20 — con "Cancelar" no manda nada y sigue pendiente', async () => {
    await abrirLaFicha('android', PENDIENTE);
    await elegirPlaza(TORREON);

    await hacerYConfirmar(`Dar de alta en ${TORREON}`, 'Cancelar');

    expect(accionesMandadas(servidor())).toEqual([]);
    expect(screen.getByText('Pendiente')).toBeOnTheScreen();
    expect(botonDeLaFicha(`Dar de alta en ${TORREON}`)).toBeEnabled();
  });

  test('administracion-app-E20 — si el servidor la rechaza con 422, su error va junto a la plaza y nada cambia', async () => {
    await abrirLaFicha('ios', PENDIENTE);
    await elegirPlaza(TORREON);
    // Mientras tanto, la plaza deja de estar entre las del alta.
    repartidores().plazas = [{ nombre: DURANGO }];

    await hacerYConfirmar(`Dar de alta en ${TORREON}`, 'Dar de alta');

    expect(
      await within(screen.getByTestId('campo-plaza')).findByText('Esa plaza no está entre las del alta.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Pendiente')).toBeOnTheScreen();
    expect(repartidores().de(PENDIENTE.id_publico)).toMatchObject({ estado: 'pendiente', plaza: null });
  });
});

describe('administracion-app-E21: suspender a un repartidor y levantar la suspensión', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E21 — (%s) lo suspende con su confirmación y la ficha lo muestra suspendido; al levantar la suspensión, vuelve a activo',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVO);

      const suspension = await hacerYConfirmar('Suspender');

      expect(suspension).toEqual({
        titulo: 'Suspender al repartidor',
        // La lectura provisional de DD-104: no entra y sus pedidos en curso quedan para reasignar.
        texto:
          'Mientras esté suspendido, no entra a la app ni ve pedidos, y se cierran sus sesiones abiertas. Sus pedidos en curso se quedan, marcados para reasignar en el monitoreo.',
      });
      await waitFor(() => expect(botonesDeLaFicha()).toEqual(['Levantar la suspensión', 'Editar', 'Dar de baja']));
      expect(screen.getByText('Suspendido')).toBeOnTheScreen();
      expect(
        screen.getByText(
          'Al levantar la suspensión, vuelve a estar activo, en su misma plaza: vuelve a entrar a la app y recupera sus pedidos.',
        ),
      ).toBeOnTheScreen();
      expect(repartidores().de(ACTIVO.id_publico).estado).toBe('suspendido');

      const levantamiento = await hacerYConfirmar('Levantar la suspensión');

      expect(levantamiento).toEqual({
        titulo: 'Levantar la suspensión',
        texto: 'El repartidor vuelve a estar activo, en su misma plaza: vuelve a entrar a la app y recupera sus pedidos.',
      });
      await waitFor(() => expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']));
      expect(screen.getByText('Activo')).toBeOnTheScreen();
      expect(screen.getByText(DURANGO)).toBeOnTheScreen();
      expect(accionesMandadas(servidor())).toEqual([
        { metodo: 'POST', ruta: `${rutaDeLaFicha(ACTIVO)}/suspension`, cuerpo: undefined },
        { metodo: 'DELETE', ruta: `${rutaDeLaFicha(ACTIVO)}/suspension`, cuerpo: undefined },
      ]);
    },
  );

  test('administracion-app-E21 — con "Cancelar" no lo suspende', async () => {
    await abrirLaFicha('ios', ACTIVO);

    await hacerYConfirmar('Suspender', 'Cancelar');

    expect(accionesMandadas(servidor())).toEqual([]);
    expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
  });
});

describe('administracion-app-E22: dar de baja a un repartidor', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E22 y repartidor-E07 — (%s) uno activo queda de baja, en su plaza, y su ficha ya no ofrece ninguna acción de estado',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVO);

      const baja = await hacerYConfirmar('Dar de baja');

      expect(baja).toEqual({
        titulo: 'Dar de baja al repartidor',
        texto:
          'Ya no podrá iniciar sesión y se cierran sus sesiones abiertas. Sus pedidos en curso se quedan, marcados para reasignar en el monitoreo. Sus entregas completadas se quedan en la base. La baja no se deshace desde la app.',
      });
      await waitFor(() => expect(botonesDeLaFicha()).toEqual(['Editar']));
      expect(screen.getByText('Dado de baja')).toBeOnTheScreen();
      expect(screen.getByText(DURANGO)).toBeOnTheScreen();
      expect(accionesMandadas(servidor())).toEqual([
        { metodo: 'POST', ruta: `${rutaDeLaFicha(ACTIVO)}/baja`, cuerpo: undefined },
      ]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E22 y repartidor-E31 — (%s) uno pendiente que nunca se dio de alta queda de baja sin plaza, y su ficha ya no ofrece ninguna acción de estado',
    async (plataforma) => {
      await abrirLaFicha(plataforma, PENDIENTE);

      await hacerYConfirmar('Dar de baja');

      await waitFor(() => expect(botonesDeLaFicha()).toEqual(['Editar']));
      expect(screen.getByText('Dado de baja')).toBeOnTheScreen();
      expect(screen.getByText('Sin plaza')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Plaza para el alta' })).not.toBeOnTheScreen();
      expect(repartidores().de(PENDIENTE.id_publico)).toMatchObject({ estado: 'baja', plaza: null });
    },
  );
});

describe('administracion-app-E12: un registro que no existe y una acción que ya no se puede', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E12 — (%s) la ficha de un repartidor que no existe dice el mensaje del 404, sin datos ni botones',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, `${RUTA_DE_LA_LISTA}/${QUE_NO_EXISTE}`);

      expect(await screen.findByText(NO_EXISTE)).toBeOnTheScreen();
      expect(screen.queryByTestId('acciones')).not.toBeOnTheScreen();
      expect(screen.queryByTestId('datos-del-repartidor')).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Intentar de nuevo' })).not.toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E12 — (%s) si otra sesión ya lo suspendió, el 409 muestra el mensaje del servidor, nada cambia y la app vuelve a pedir la ficha',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVO);
      // Otra sesión lo suspende mientras la ficha está abierta.
      repartidores().cambiar(ACTIVO.id_publico, { estado: 'suspendido' });

      await hacerYConfirmar('Suspender');

      expect(await screen.findByText(transicionNoPermitida('suspendido', 'suspender'))).toBeOnTheScreen();
      await waitFor(() => expect(botonesDeLaFicha()).toEqual(['Levantar la suspensión', 'Editar', 'Dar de baja']));
      expect(screen.getByText('Suspendido')).toBeOnTheScreen();
      expect(consultas(servidor(), rutaDeLaFicha(ACTIVO))).toBe(2);
      expect(repartidores().de(ACTIVO.id_publico).estado).toBe('suspendido');
    },
  );
});

describe('administracion-app-E78: los pendientes primero y las entregas del mes (P7-08)', () => {
  const entregas = usarLasEntregas(servidor);
  const NOTA_DEL_ALTA =
    'La validación de sus datos ocurre fuera de la plataforma. En su ficha eliges la plaza del alta.';

  beforeEach(() => {
    // Los siete de P7-08, del más nuevo al más viejo, como los da la ruta.
    repartidores().poner(SIETE_REPARTIDORES);
  });

  /** Abre la lista y espera a que lleguen los repartidores y sus entregas del mes. */
  async function abrirConLasEntregas(plataforma: Plataforma) {
    await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LA_LISTA);
    await within(await screen.findByTestId(`repartidor-${ACTIVO_7.id_publico}`)).findByText(/en lo que va de/);
  }

  /**
   * Deja que la app termine de leer lo que ya llegó, como la respuesta de una consulta que falló y que no cambia nada a la
   * vista (los relojes de expo-router en pruebas son falsos).
   */
  async function asentar() {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
  }

  /** Las partes de la pantalla, de arriba abajo: el resumen, los grupos, la nota del alta, las tarjetas y las filas. */
  function partesEnOrden(): string[] {
    return screen
      .getAllByTestId(/^(resumen-por-estado|grupo-[a-z]+|nota-del-alta|pendiente-[0-9a-z]+|repartidor-[0-9a-z]+)$/)
      .map((parte) => parte.props.testID as string);
  }

  test.each(PLATAFORMAS)(
    'administracion-app-E78 — (%s) arriba, "7 repartidores" y la insignia de cada estado con su cuenta: cuántos trae la respuesta y cuántos de cada estado',
    async (plataforma) => {
      await abrirConLasEntregas(plataforma);

      const resumen = screen.getByTestId('resumen-por-estado');
      expect(within(resumen).getByText('7 repartidores')).toBeOnTheScreen();
      expect(
        within(resumen).getByLabelText(
          'Cuántos hay en cada estado. Pendiente: 2; Activo: 3; Suspendido: 1; Dado de baja: 1',
        ),
      ).toBeOnTheScreen();
      // Cada insignia, con el nombre y el tono de su estado, como las de las filas.
      for (const [estado, texto, tono] of [
        ['pendiente', 'Pendiente 2', color.estado.atencion],
        ['activo', 'Activo 3', color.estado.exito],
        ['suspendido', 'Suspendido 1', color.estado.error],
        ['baja', 'Dado de baja 1', color.semantico.texto_suave],
      ] as const) {
        expect(within(screen.getByTestId(`resumen-por-estado-estado-${estado}`)).getByText(texto)).toHaveStyle({
          color: tono,
        });
      }
      // El resumen va arriba de todo.
      expect(partesEnOrden()[0]).toBe('resumen-por-estado');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E78 — (%s) primero "Por dar de alta", con su cuenta y su nota, y una tarjeta por pendiente, en el orden de la ruta, con su nombre, su insignia, "Sin plaza" y "Revisar y dar de alta"',
    async (plataforma) => {
      await abrirConLasEntregas(plataforma);

      expect(gruposEnOrden()[0]).toBe('Por dar de alta: 2');
      expect(screen.getByText(NOTA_DEL_ALTA)).toBeOnTheScreen();
      expect(partesEnOrden().slice(0, 5)).toEqual([
        'resumen-por-estado',
        'grupo-pendiente',
        'nota-del-alta',
        `pendiente-${OTRO_PENDIENTE.id_publico}`,
        `pendiente-${PENDIENTE.id_publico}`,
      ]);
      for (const pendiente of [OTRO_PENDIENTE, PENDIENTE]) {
        const tarjeta = tarjetaDe(pendiente);
        // El borde ámbar de la tarjeta, el de atención, el mismo tono que su insignia.
        expect(tarjeta).toHaveStyle({ borderColor: color.estado.atencion });
        expect(within(tarjeta).getByText(pendiente.nombre as string)).toBeOnTheScreen();
        expect(within(tarjeta).getByText('Pendiente')).toHaveStyle({ color: color.estado.atencion });
        expect(within(tarjeta).getByText('Sin plaza')).toBeOnTheScreen();
        expect(within(tarjeta).getByRole('button', { name: 'Revisar y dar de alta' })).toBeEnabled();
        // Un pendiente no sale en las entregas (EntregasPorRepartidor.php:19-21): su tarjeta no lleva esa línea.
        expect(within(tarjeta).queryByText(/en lo que va de/)).not.toBeOnTheScreen();
      }
      // Los pendientes no van en las filas que se tocan.
      expect(filasDeLaLista().filter((fila) => fila.includes('Pendiente'))).toEqual([]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E78 — (%s) "Revisar y dar de alta" abre su ficha, donde se elige la plaza (administracion-app-E20): la lista no da de alta',
    async (plataforma) => {
      await abrirConLasEntregas(plataforma);

      await fireEvent.press(within(tarjetaDe(PENDIENTE)).getByRole('button', { name: 'Revisar y dar de alta' }));

      await waitFor(() => expect(screen).toHavePathname(rutaDeLaFicha(PENDIENTE)));
      expect(await screen.findByRole('header', { name: PENDIENTE.nombre as string })).toBeOnTheScreen();
      await waitFor(() => expect(screen.getByRole('button', { name: 'Plaza para el alta' })).toBeEnabled());
      expect(accionesMandadas(servidor())).toEqual([]);
      expect(repartidores().de(PENDIENTE.id_publico)).toMatchObject({ estado: 'pendiente', plaza: null });
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E78 — (%s) después "Activos", "Suspendidos" y "Dados de baja", cada uno con su cuenta y, dentro, en el orden de la ruta; cada fila con sus entregas del mes, por id_publico, y el mes de rango.desde',
    async (plataforma) => {
      await abrirConLasEntregas(plataforma);

      expect(gruposEnOrden()).toEqual(['Por dar de alta: 2', 'Activos: 3', 'Suspendidos: 1', 'Dados de baja: 1']);
      expect(partesEnOrden().slice(5)).toEqual([
        'grupo-activo',
        `repartidor-${ACTIVO_7.id_publico}`,
        `repartidor-${ACTIVO_6.id_publico}`,
        `repartidor-${ACTIVO.id_publico}`,
        'grupo-suspendido',
        `repartidor-${SUSPENDIDO.id_publico}`,
        'grupo-baja',
        `repartidor-${DE_BAJA.id_publico}`,
      ]);
      // Las entregas de cada uno, por su id_publico, aunque la respuesta los dé de más a menos. El de baja no viene en
      // ella: su fila va sin esa línea.
      expect(filasDeLaLista()).toEqual([
        `${ACTIVO_7.nombre}, Activo, ${DURANGO}, 6 entregas en lo que va de noviembre`,
        `${ACTIVO_6.nombre}, Activo, ${TORREON}, 5 entregas en lo que va de noviembre`,
        `${ACTIVO.nombre}, Activo, ${DURANGO}, 9 entregas en lo que va de noviembre`,
        `${SUSPENDIDO.nombre}, Suspendido, ${TORREON}, 2 entregas en lo que va de noviembre`,
        `${DE_BAJA.nombre}, Dado de baja, ${DURANGO}`,
      ]);
      expect(within(filaDe(ACTIVO_7)).getByText('6 entregas en lo que va de noviembre')).toHaveStyle({
        color: color.semantico.texto_suave,
      });
      expect(within(filaDe(ACTIVO_7)).getByText('Activo')).toHaveStyle({ color: color.estado.exito });
      expect(within(filaDe(ACTIVO_7)).getByText(DURANGO)).toBeOnTheScreen();
      expect(within(filaDe(DE_BAJA)).queryByText(/en lo que va de/)).not.toBeOnTheScreen();
      // Las entregas, de GET indicadores/socios sin parámetros: el rango que da la ruta, el mes en curso hasta hoy.
      expect(consultasDeLosIndicadores(servidor())).toEqual([{ categoria: 'socios', filtros: {} }]);
    },
  );

  test('administracion-app-E78 — con una, "1 entrega"; el mes es el de rango.desde de la respuesta, no el del teléfono; se cruzan por id_publico, no por nombre, y un repartidor que no viene en ella va sin esa línea', async () => {
    entregas().entregas = [
      // En la respuesta, el activo trae otro nombre que en la lista, con su id_publico: sus entregas son las suyas.
      [{ ...ACTIVO, nombre: 'Nombre anterior' }, 9],
      [SUSPENDIDO, 1],
    ];
    entregas().rango = {
      desde: '2026-03-01',
      hasta: '2026-03-31',
      granularidad: 'dia',
      descripcion: 'Del 01/03/2026 al 31/03/2026, por día',
    };

    await abrirLaAppConLaAdministracion('android', RUTA_DE_LA_LISTA);

    expect(
      await within(await screen.findByTestId(`repartidor-${SUSPENDIDO.id_publico}`)).findByText(
        '1 entrega en lo que va de marzo',
      ),
    ).toBeOnTheScreen();
    expect(within(filaDe(ACTIVO)).getByText('9 entregas en lo que va de marzo')).toBeOnTheScreen();
    for (const sinEntregas of [ACTIVO_7, ACTIVO_6, DE_BAJA]) {
      expect(within(filaDe(sinEntregas)).queryByText(/en lo que va de/)).not.toBeOnTheScreen();
    }
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E78 — (%s) si la consulta de las entregas falla, las filas van sin esa línea y la lista sigue, sin mensaje de error',
    async (plataforma) => {
      servidor().interceptar = ({ metodo, ruta }) =>
        metodo === 'GET' && ruta === '/administracion/indicadores/socios'
          ? respuesta(500, { message: 'Server Error' })
          : undefined;

      await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LA_LISTA);
      await screen.findByTestId(`repartidor-${ACTIVO_7.id_publico}`);
      await waitFor(() => expect(consultasDeLasEntregas(servidor())).toBe(1));
      await asentar();

      expect(screen.queryByText(/en lo que va de/)).not.toBeOnTheScreen();
      expect(filasDeLaLista()).toEqual([
        `${ACTIVO_7.nombre}, Activo, ${DURANGO}`,
        `${ACTIVO_6.nombre}, Activo, ${TORREON}`,
        `${ACTIVO.nombre}, Activo, ${DURANGO}`,
        `${SUSPENDIDO.nombre}, Suspendido, ${TORREON}`,
        `${DE_BAJA.nombre}, Dado de baja, ${DURANGO}`,
      ]);
      expect(within(screen.getByTestId('resumen-por-estado')).getByText('7 repartidores')).toBeOnTheScreen();
      expect(gruposEnOrden()).toEqual(['Por dar de alta: 2', 'Activos: 3', 'Suspendidos: 1', 'Dados de baja: 1']);
      expect(screen.queryByText(MENSAJES.servidor)).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Intentar de nuevo' })).not.toBeOnTheScreen();
    },
  );

  test('administracion-app-E78 — sin conexión para las entregas, lo mismo: las filas sin esa línea', async () => {
    servidor().interceptar = ({ metodo, ruta }) => {
      if (metodo === 'GET' && ruta === '/administracion/indicadores/socios') {
        throw new TypeError('Network request failed');
      }
      return undefined;
    };

    await abrirLaAppConLaAdministracion('ios', RUTA_DE_LA_LISTA);
    await screen.findByTestId(`repartidor-${ACTIVO_7.id_publico}`);
    await waitFor(() => expect(consultasDeLasEntregas(servidor())).toBe(1));
    await asentar();

    expect(screen.queryByText(/en lo que va de/)).not.toBeOnTheScreen();
    expect(screen.queryByText(MENSAJES.sinConexion)).not.toBeOnTheScreen();
    expect(filaDe(ACTIVO)).toBeOnTheScreen();
  });

  test('administracion-app-E78 — sin conexión al abrir, fallan la lista y las entregas: "Intentar de nuevo" pide las dos y las filas traen sus entregas sin salir de la pantalla', async () => {
    servidor().interceptar = ({ metodo, ruta }) => {
      if (metodo === 'GET' && (ruta === RUTA_DE_LA_LISTA || ruta === '/administracion/indicadores/socios')) {
        throw new TypeError('Network request failed');
      }
      return undefined;
    };

    await abrirLaAppConLaAdministracion('android', RUTA_DE_LA_LISTA);
    expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
    await waitFor(() => expect(consultasDeLasEntregas(servidor())).toBe(1));
    await asentar();

    servidor().interceptar = null;
    await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

    expect(
      await within(await screen.findByTestId(`repartidor-${ACTIVO.id_publico}`)).findByText(
        '9 entregas en lo que va de noviembre',
      ),
    ).toBeOnTheScreen();
    expect(within(filaDe(ACTIVO_7)).getByText('6 entregas en lo que va de noviembre')).toBeOnTheScreen();
    expect(consultasDeLasEntregas(servidor())).toBe(2);
    expect(screen.queryByText(MENSAJES.sinConexion)).not.toBeOnTheScreen();
  });

  test('administracion-app-E78 — al volver de una ficha se piden otra vez, y si esa consulta falla, las filas quedan sin esa línea', async () => {
    await abrirConLasEntregas('android');
    expect(within(filaDe(ACTIVO)).getByText('9 entregas en lo que va de noviembre')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('link', { name: /^Repartidor de prueba 1,/ }));
    await waitFor(() => expect(screen).toHavePathname(rutaDeLaFicha(ACTIVO)));
    await screen.findByRole('header', { name: ACTIVO.nombre as string });
    servidor().interceptar = ({ metodo, ruta }) =>
      metodo === 'GET' && ruta === '/administracion/indicadores/socios'
        ? respuesta(500, { message: 'Server Error' })
        : undefined;

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LA_LISTA));
    await waitFor(() => expect(consultasDeLasEntregas(servidor())).toBe(2));
    await waitFor(() => expect(screen.queryByText(/en lo que va de/)).not.toBeOnTheScreen());
    expect(filaDe(ACTIVO)).toBeOnTheScreen();
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E78 — (%s) sin pendientes no va "Por dar de alta" (imagen 62 de la Propuesta 06), y un estado sin repartidores no lleva insignia ni grupo',
    async (plataforma) => {
      repartidores().poner([ACTIVO_7, ACTIVO_6, DE_BAJA, ACTIVO]);

      await abrirConLasEntregas(plataforma);

      const resumen = screen.getByTestId('resumen-por-estado');
      expect(within(resumen).getByText('4 repartidores')).toBeOnTheScreen();
      expect(within(resumen).getByLabelText('Cuántos hay en cada estado. Activo: 3; Dado de baja: 1')).toBeOnTheScreen();
      expect(screen.queryByTestId('resumen-por-estado-estado-pendiente')).not.toBeOnTheScreen();
      expect(screen.queryByTestId('resumen-por-estado-estado-suspendido')).not.toBeOnTheScreen();
      expect(gruposEnOrden()).toEqual(['Activos: 3', 'Dados de baja: 1']);
      expect(screen.queryByText(NOTA_DEL_ALTA)).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Revisar y dar de alta' })).not.toBeOnTheScreen();
    },
  );

  test('administracion-app-E78 — con uno solo, "1 repartidor", y solo su insignia y su grupo', async () => {
    repartidores().poner([PENDIENTE]);

    await abrirLaAppConLaAdministracion('ios', RUTA_DE_LA_LISTA);

    const resumen = await screen.findByTestId('resumen-por-estado');
    expect(within(resumen).getByText('1 repartidor')).toBeOnTheScreen();
    expect(within(resumen).getByLabelText('Cuántos hay en cada estado. Pendiente: 1')).toBeOnTheScreen();
    expect(gruposEnOrden()).toEqual(['Por dar de alta: 1']);
    expect(tarjetaDe(PENDIENTE)).toBeOnTheScreen();
    expect(screen.queryAllByRole('link')).toEqual([]);
  });
});

describe('administracion-app-E05: la sesión vence o se revoca', () => {
  async function esperarElInicioDeSesion() {
    await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
    expect(await screen.findByLabelText('Contraseña')).toBeOnTheScreen();
    await expect(leerToken()).resolves.toBeNull();
  }

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) con el token vencido, la lista recibe 401 y la app vuelve al inicio de sesión',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
      await screen.findByRole('header', { name: 'Administración' });
      servidor().vencerLaSesion();

      await fireEvent.press(screen.getByRole('link', { name: laSeccion('Repartidores') }));

      await esperarElInicioDeSesion();
      expect(servidor().peticiones()).toContainEqual(expect.objectContaining({ metodo: 'GET', ruta: RUTA_DE_LA_LISTA }));
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) con el token vencido, la ficha recibe 401 y la app vuelve al inicio de sesión',
    async (plataforma) => {
      await abrirLaLista(plataforma);
      servidor().vencerLaSesion();

      await fireEvent.press(screen.getByRole('link', { name: /^Repartidor de prueba 1,/ }));

      await esperarElInicioDeSesion();
      expect(servidor().peticiones()).toContainEqual(
        expect.objectContaining({ metodo: 'GET', ruta: rutaDeLaFicha(ACTIVO) }),
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) con el token vencido, una acción de la ficha recibe 401, nada cambia y la app vuelve al inicio de sesión',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVO);
      servidor().vencerLaSesion();

      await hacerYConfirmar('Suspender');

      await esperarElInicioDeSesion();
      expect(accionesMandadas(servidor())).toEqual([
        { metodo: 'POST', ruta: `${rutaDeLaFicha(ACTIVO)}/suspension`, cuerpo: undefined },
      ]);
      expect(repartidores().de(ACTIVO.id_publico).estado).toBe('activo');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E05 y administracion-app-E78 — (%s) si las entregas del mes de la lista reciben 401, la app vuelve al inicio de sesión: van por el cliente del módulo',
    async (plataforma) => {
      servidor().interceptar = ({ metodo, ruta }) =>
        metodo === 'GET' && ruta === '/administracion/indicadores/socios'
          ? respuesta(401, { message: 'Unauthenticated.' })
          : undefined;

      await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LA_LISTA);

      await esperarElInicioDeSesion();
      expect(consultasDeLasEntregas(servidor())).toBe(1);
    },
  );
});
