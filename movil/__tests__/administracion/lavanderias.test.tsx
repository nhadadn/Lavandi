// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, requisito "Gestión de
// lavanderías en la app": administracion-app-E13 (la lista y la ficha), E15 (suspender y levantar la suspensión) y E16
// (dar de baja), con E17 y E18 todavía en espera de DD-053 y DD-104; del requisito "Una sola fuente de cada regla", E12
// (el 404 y el 409); y del requisito "La administración inicia sesión en la app", E03 (la entrada a Lavanderías desde el
// inicio del módulo) y E05 (la sesión vence en estas pantallas). Tareas 4.1 y 4.2. El contrato: "Alta, baja, suspensión
// y edición de socios." (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1). Las reglas son las del panel, en
// EstadoDeLaLavanderia; las prueba el servidor (servidor/tests/Feature/AdministracionEnLaApp/LavanderiasTest.php). Aquí,
// que la app muestra lo que da el servidor, ofrece solo las transiciones que trae la respuesta y no decide nada.
//
// Con la Propuesta 07 (C-249), del requisito "Las pantallas del Módulo D con el lenguaje del tablero": E75 (el resumen
// y los grupos por estado de la lista), E76 (la calificación de cada fila) y E77 (la ficha, con la foto principal, sus
// tarjetas de cifra y cada dato en su tarjeta); tareas 24.6 y 24.7. Las acciones, sus confirmaciones, el 409 y DD-104 no
// cambian: sus pruebas (E13, E15, E16, E12 y E18) siguen probando lo mismo.
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado de la
// administración (__tests__/apoyo/administracion.ts) y sus lavanderías (__tests__/apoyo/administracion/lavanderias.ts).
// Las consultas cruzadas de E76 y E77 las contestan los apoyos de los indicadores y de las comisiones; sin ellos, el
// servidor simulado las responde como un servidor sin datos (design.md, sección 6). La edición (E14) está en
// edicion-de-lavanderia.test.tsx.
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { leerRol, leerToken } from '../../src/sesion/almacen';
import {
  abrirLaAppConLaAdministracion,
  copia,
  PLATAFORMAS,
  respuesta,
  RUTA_DEL_INICIO,
  usarElServidorDeLaAdministracion,
  type Plataforma,
} from '../apoyo/administracion';
import { ComisionesDelServidor, consultas as consultasDeLasComisiones, GLOBAL } from '../apoyo/administracion/comisiones';
import {
  consultasDeLosIndicadores,
  IndicadoresDelServidor,
  RUTA_DE_LOS_INDICADORES,
} from '../apoyo/administracion/indicadores';
import {
  ACTIVA,
  comisionGuardadaDe,
  DE_BAJA,
  fichaDe,
  filaDelRanking,
  fotosDePrueba,
  LAS_CINCO,
  LavanderiasDelServidor,
  NO_EXISTE_LA_LAVANDERIA,
  OTRA_ACTIVA,
  PENDIENTE,
  PLAZA_DURANGO,
  PLAZA_TORREON,
  RANKING_DE_LAS_CINCO,
  RUTA_DE_LAS_LAVANDERIAS,
  rutaDe,
  sociosConElRanking,
  SUSPENDIDA,
  transicionNoPermitida,
  type LavanderiaDelServidor,
} from '../apoyo/administracion/lavanderias';
import { PETICIONES_DEL_TABLERO } from '../apoyo/administracion/tablero';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaAdministracion('administracion-lavanderias');
let lavanderias: LavanderiasDelServidor;
let dialogo: jest.SpyInstance;

beforeEach(() => {
  lavanderias = new LavanderiasDelServidor(servidor());
  // Alert.alert puede ser ya una simulación de react-native que guarda las llamadas de todo el archivo.
  dialogo = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  dialogo.mockClear();
});

/** La ruta de la pantalla de la ficha de una lavandería en la app. */
function fichaEnLaApp(lavanderia: LavanderiaDelServidor | string): string {
  return rutaDe(lavanderia);
}

/** Abre la app con la sesión de la administración y, desde el inicio, Lavanderías, ya con su lista. */
async function abrirLaLista(plataforma: Plataforma) {
  await abrirLaAppConLaAdministracion(plataforma);
  expect(await screen.findByRole('header', { name: 'Administración' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('link', { name: 'Lavanderías' }));
  await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LAS_LAVANDERIAS));
  await screen.findByTestId('lista-de-lavanderias');
}

/** La fila de una lavandería de la lista, por su nombre. */
function fila(lavanderia: LavanderiaDelServidor) {
  return screen.getByTestId(`lavanderia-${lavanderia.datos.id_publico}`);
}

/** Abre la ficha de esa lavandería desde la lista, ya con sus datos. */
async function abrirLaFicha(plataforma: Plataforma, lavanderia: LavanderiaDelServidor) {
  await abrirLaLista(plataforma);
  await fireEvent.press(fila(lavanderia));
  await waitFor(() => expect(screen).toHavePathname(fichaEnLaApp(lavanderia)));
  await screen.findByRole('header', { name: lavanderia.datos.nombre });
}

/** Los nombres de los botones fijos abajo de la ficha, en su orden. */
function botonesDeLaFicha(): string[] {
  return within(screen.getByTestId('acciones'))
    .queryAllByRole('button')
    .map((boton) => within(boton).queryAllByText(/.+/).map((texto) => texto.props.children).join(''));
}

/** Toca un botón de la ficha. */
async function tocar(nombre: string) {
  await fireEvent.press(within(screen.getByTestId('acciones')).getByRole('button', { name: nombre }));
}

/** El diálogo de confirmación que se abrió: su título, su texto y sus botones. */
function ultimoDialogo(): { titulo: string; texto: string | undefined; botones: AlertButton[] } {
  const [titulo, texto, botones] = dialogo.mock.calls[dialogo.mock.calls.length - 1] as [
    string,
    string | undefined,
    AlertButton[],
  ];
  return { titulo, texto, botones };
}

async function responder(texto: string) {
  const boton = ultimoDialogo().botones.find((opcion) => opcion.text === texto);
  expect(boton).toBeDefined();
  await act(async () => {
    boton?.onPress?.();
  });
}

/** La insignia del estado de la ficha dice ese estado. */
async function esperarElEstado(nombre: string) {
  await waitFor(() => expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent(nombre));
}

// --- Las consultas cruzadas de la Propuesta 07 (administracion-app-E76 y E77) ----------------------------------------

/** La ruta de la calificación de cada lavandería: los indicadores de los socios (F-I07). */
const RUTA_DE_LOS_SOCIOS = `${RUTA_DE_LOS_INDICADORES}/socios`;

let indicadores: IndicadoresDelServidor;
let comisiones: ComisionesDelServidor;

/**
 * Las cinco de P7-06 en el servidor, con el ranking de P7-06 en GET indicadores/socios y sus comisiones en GET
 * comisiones, sin global: con su propio, Durango Centro (7.25), Durango Norte (8.00) y la suspendida (6.50); sin él,
 * Lavandería de prueba 1 y la de baja (NOTAS.md de la Propuesta 07, «Datos de prueba»; porcentajes de prueba).
 */
function conLasCinco() {
  lavanderias.lavanderias = LAS_CINCO.map(copia);
  indicadores = new IndicadoresDelServidor();
  indicadores.cambiarSinFiltros('socios', sociosConElRanking(RANKING_DE_LAS_CINCO));
  servidor().agregar(indicadores.manejador);
  comisiones = new ComisionesDelServidor({
    global: null,
    lavanderias: [
      comisionGuardadaDe(ACTIVA, '7.25'),
      comisionGuardadaDe(OTRA_ACTIVA, null),
      comisionGuardadaDe(PENDIENTE, '8.00'),
      comisionGuardadaDe(SUSPENDIDA, '6.50'),
      comisionGuardadaDe(DE_BAJA, null),
    ],
  });
  servidor().agregar(comisiones.manejador);
}

/** Cuántas veces la app pidió la calificación (GET indicadores/socios). */
function consultasDeLosSocios(): number {
  return consultasDeLosIndicadores(servidor()).filter(({ categoria }) => categoria === 'socios').length;
}

/** Una respuesta del servidor que no salió: la app la lee como la falla del servidor. */
const FALLA_DEL_SERVIDOR = () => respuesta(500, { message: 'Server Error' });

/** Lo que dice cada insignia del resumen de la lista, en su orden. */
function insigniasDelResumen(): string[] {
  return within(screen.getByTestId('resumen-por-estado'))
    .getAllByTestId(/^resumen-por-estado-estado-/)
    .map((insignia) => within(insignia).getByText(/.+/).props.children as string);
}

/** Los grupos de la lista, en su orden: su título con su cuenta, como lo anuncia, y el nombre de cada fila. */
function gruposDeLaLista(): { titulo: string; filas: string[] }[] {
  return within(screen.getByTestId('lista-de-lavanderias'))
    .getAllByTestId(/^grupo-/)
    .map((grupo) => ({
      titulo: within(grupo).getByTestId(/^titulo-del-grupo-[a-z]+$/).props.accessibilityLabel as string,
      filas: within(grupo)
        .getAllByRole('button')
        .map((boton) => (boton.props.accessibilityLabel as string).split(', ')[0]),
    }));
}

/** La línea de la calificación de la fila de esa lavandería, o null si la fila va sin ella. */
function lineaDeLaCalificacion(lavanderia: LavanderiaDelServidor): string | null {
  return (within(fila(lavanderia)).queryByTestId('calificacion-de-la-lavanderia')?.props.children as string) ?? null;
}

/** La ficha tiene la composición de P7-07: la foto, las dos tarjetas de cifra y cada dato en su tarjeta. */
function conLaComposicionDeLaFicha() {
  for (const parte of [
    'foto-principal',
    'tarjeta-calificacion',
    'tarjeta-comision',
    'dato-direccion',
    'dato-servicios',
    'dato-ventanas',
    'dato-descripcion-y-fotos',
  ]) {
    expect(screen.getByTestId(parte)).toBeOnTheScreen();
  }
}

/**
 * El semáforo y el lugar van en el renglón del detalle de la tarjeta de la calificación, que el lector de pantalla no
 * lee aparte: los dice el anuncio de la tarjeta (src/piezas/TarjetaDeCifra.tsx). Se buscan también entre los ocultos.
 */
const TAMBIEN_OCULTOS = { includeHiddenElements: true } as const;

/** Espera la cifra de la tarjeta de la calificación o de la comisión, ya llegada. */
async function esperarLaCifra(tarjeta: 'tarjeta-calificacion' | 'tarjeta-comision', texto: string) {
  await waitFor(() => expect(screen.getByTestId(`${tarjeta}-cifra`)).toHaveTextContent(texto));
}

describe('administracion-app-E03: la entrada a Lavanderías', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E03 — (%s) "Lavanderías" del inicio abre su pantalla dentro de la app, y "Regresar" vuelve al inicio',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma);
      expect(await screen.findByRole('header', { name: 'Administración' })).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('link', { name: 'Lavanderías' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LAS_LAVANDERIAS));
      expect(await screen.findByRole('header', { name: 'Lavanderías' })).toBeOnTheScreen();
      expect(await screen.findByTestId('lista-de-lavanderias')).toBeOnTheScreen();
      // Antes, el inicio pidió las seis rutas de su tablero (administracion-app-E03 y E70); la lista pide además la
      // calificación de cada una (administracion-app-E76).
      expect(servidor().peticiones().map(({ metodo, ruta }) => `${metodo} ${ruta}`)).toEqual([
        'GET /cuenta',
        ...PETICIONES_DEL_TABLERO,
        `GET ${RUTA_DE_LAS_LAVANDERIAS}`,
        `GET ${RUTA_DE_LOS_SOCIOS}`,
      ]);

      await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));
    },
  );
});

describe('administracion-app-E13: la lista y la ficha de las lavanderías', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E13 — (%s) ve todas, de las dos plazas y en cualquier estado, cada una con su nombre, su estado y su plaza',
    async (plataforma) => {
      await abrirLaLista(plataforma);

      // En sus grupos por estado (administracion-app-E75) y, dentro de cada uno, por nombre, como las da el servidor.
      expect(
        within(screen.getByTestId('lista-de-lavanderias'))
          .getAllByRole('button')
          .map((boton) => boton.props.accessibilityLabel),
      ).toEqual([
        `Lavandería de prueba Durango Norte, Pendiente, ${PLAZA_DURANGO}`,
        `Lavandería de prueba suspendida, Suspendida, ${PLAZA_TORREON}`,
        `Lavandería de prueba Durango Centro, Activa, ${PLAZA_DURANGO}`,
        `Lavandería de prueba Durango Sur, Dada de baja, ${PLAZA_DURANGO}`,
      ]);
      expect(within(fila(SUSPENDIDA)).getByText('Lavandería de prueba suspendida')).toBeOnTheScreen();
      expect(within(fila(SUSPENDIDA)).getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Suspendida');
      expect(within(fila(SUSPENDIDA)).getByText(PLAZA_TORREON)).toBeOnTheScreen();
      expect(within(fila(DE_BAJA)).getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Dada de baja');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E13 — (%s) la busca por nombre: el servidor recibe el texto y la lista trae solo las que coinciden',
    async (plataforma) => {
      await abrirLaLista(plataforma);

      await fireEvent.changeText(screen.getByLabelText('Buscar por nombre'), 'NORTE');

      await waitFor(() =>
        expect(within(screen.getByTestId('lista-de-lavanderias')).getAllByRole('button')).toHaveLength(1),
      );
      expect(fila(PENDIENTE)).toBeOnTheScreen();
      expect(lavanderias.pedidas()).toContain(`GET ${RUTA_DE_LAS_LAVANDERIAS}?buscar=NORTE`);

      await fireEvent.changeText(screen.getByLabelText('Buscar por nombre'), 'Ninguna así');
      // Texto provisional: la Propuesta 06 no dibuja la búsqueda sin coincidencias (src/administracion/lavanderias/
      // textos.ts). Lo de E13 aquí es que la búsqueda la hace el servidor y la lista se queda sin filas.
      expect(await screen.findByText('Ninguna lavandería tiene ese nombre.')).toBeOnTheScreen();
      expect(screen.queryByTestId('lista-de-lavanderias')).not.toBeOnTheScreen();
      expect(lavanderias.pedidas()).toContain(`GET ${RUTA_DE_LAS_LAVANDERIAS}?buscar=Ninguna%20as%C3%AD`);

      // Sin texto, otra vez todas.
      await fireEvent.changeText(screen.getByLabelText('Buscar por nombre'), '');
      await waitFor(() =>
        expect(within(screen.getByTestId('lista-de-lavanderias')).getAllByRole('button')).toHaveLength(4),
      );
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E13 — (%s) si la lista no llega, la pantalla lo dice y ofrece intentar de nuevo',
    async (plataforma) => {
      let caida = true;
      servidor().interceptar = ({ ruta }) => {
        if (caida && ruta === RUTA_DE_LAS_LAVANDERIAS) {
          throw new TypeError('Network request failed');
        }
        return undefined;
      };
      await abrirLaAppConLaAdministracion(plataforma);
      await fireEvent.press(await screen.findByRole('link', { name: 'Lavanderías' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.',
      );
      caida = false;
      await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

      expect(await screen.findByTestId('lista-de-lavanderias')).toBeOnTheScreen();
      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E13 — (%s) al abrir una ve su ficha, con sus datos editables, su estado, su plaza y solo las acciones que su estado permite',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);

      expect(screen.getByRole('header', { name: 'Lavandería' })).toBeOnTheScreen();
      expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Activa');
      expect(screen.getByText(PLAZA_DURANGO)).toBeOnTheScreen();
      expect(screen.getByTestId('dato-direccion')).toHaveTextContent(
        'Dirección' + 'Calle de Prueba 100, Zona Centro, C. P. 34000, Durango, Durango',
      );
      // Cada dato en su tarjeta (administracion-app-E77): los servicios en una tabla, las ventanas bajo los siete días y
      // las fotos en miniatura.
      expect(screen.getByTestId('dato-servicios')).toHaveTextContent(
        'Servicios y precios' + 'Lavado estándar' + '$18.50 por kilo',
      );
      expect(within(screen.getByTestId('dato-ventanas')).getByText('Horario de recolección')).toBeOnTheScreen();
      expect(within(screen.getByTestId('dato-ventanas')).getByText('Lunes, de 09:00 a 11:00')).toBeOnTheScreen();
      expect(screen.getByTestId('dato-descripcion-y-fotos')).toHaveTextContent('Descripción y fotos' + 'Texto de prueba.');
      expect(screen.getByLabelText('2 fotos')).toBeOnTheScreen();
      // "Editar" y solo las transiciones de una activa: suspender y dar de baja.
      expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
      // La del tablero del inicio (administracion-app-E70), la de la lista y la de la ficha.
      expect(lavanderias.pedidas()).toEqual([
        `GET ${RUTA_DE_LAS_LAVANDERIAS}`,
        `GET ${RUTA_DE_LAS_LAVANDERIAS}`,
        `GET ${rutaDe(ACTIVA)}`,
      ]);

      await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LAS_LAVANDERIAS));
    },
  );

  test('administracion-app-E13 — la ficha junta en un renglón los días seguidos con las mismas horas, como la imagen 07: "Lunes a sábado, de 09:00 a 18:00"', async () => {
    // Las ventanas de una hora de ese día, de una hora a otra, como las da el servidor.
    const horas = (dia: number, desde: number, hasta: number) =>
      Array.from({ length: hasta - desde }, (_, cual) => ({
        dia_semana: dia,
        hora_inicio: `${String(desde + cual).padStart(2, '0')}:00`,
        hora_fin: `${String(desde + cual + 1).padStart(2, '0')}:00`,
      }));
    lavanderias.de(ACTIVA.datos.id_publico).datos.ventanas = [
      ...[1, 2, 3, 4, 5, 6].flatMap((dia) => horas(dia, 9, 18)),
      ...horas(7, 10, 12),
      ...horas(7, 16, 18),
    ];

    await abrirLaFicha('android', ACTIVA);

    expect(within(screen.getByTestId('dato-ventanas')).getByText(/^Lunes/).props.children).toBe(
      'Lunes a sábado, de 09:00 a 18:00\nDomingo, de 10:00 a 12:00 y de 16:00 a 18:00',
    );
  });

  test('administracion-app-E13 — cada estado ofrece solo las acciones que trae la respuesta: pendiente, suspendida y de baja', async () => {
    await abrirLaFicha('ios', PENDIENTE);
    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Pendiente');
    // La principal es darla de alta (administracion-app-E17).
    expect(botonesDeLaFicha()).toEqual(['Dar de alta', 'Editar', 'Suspender', 'Dar de baja']);

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await fireEvent.press(await screen.findByTestId(`lavanderia-${SUSPENDIDA.datos.id_publico}`));
    await screen.findByRole('header', { name: SUSPENDIDA.datos.nombre });
    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Suspendida');
    expect(screen.getByText(PLAZA_TORREON)).toBeOnTheScreen();
    // La principal es levantar la suspensión; "Editar" y "Dar de baja", secundarias.
    expect(botonesDeLaFicha()).toEqual(['Levantar la suspensión', 'Editar', 'Dar de baja']);
    expect(
      screen.getByText(
        'Al levantar la suspensión, la lavandería recupera el estado que tenía: activa si ya tenía alta, pendiente si no.',
      ),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await fireEvent.press(await screen.findByTestId(`lavanderia-${DE_BAJA.datos.id_publico}`));
    await screen.findByRole('header', { name: DE_BAJA.datos.nombre });
    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Dada de baja');
    // De baja, ninguna acción de estado: solo "Editar", como el panel.
    expect(botonesDeLaFicha()).toEqual(['Editar']);
    expect(
      screen.getByText('Ninguna acción de estado sale de la baja. Sus datos y sus pedidos pasados se quedan.'),
    ).toBeOnTheScreen();
  });

  test('administracion-app-E13 — la ficha no decide sus botones: ofrece las transiciones que trae la respuesta, aunque su estado diga otra cosa', async () => {
    servidor().interceptar = ({ metodo, ruta }) =>
      metodo === 'GET' && ruta === rutaDe(ACTIVA)
        ? respuesta(200, { lavanderia: { ...fichaDe(ACTIVA), transiciones: ['dar_de_baja'] } })
        : undefined;
    await abrirLaFicha('android', ACTIVA);

    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Activa');
    expect(botonesDeLaFicha()).toEqual(['Editar', 'Dar de baja']);
  });
});

describe('administracion-app-E15: suspender una lavandería y levantar la suspensión', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E15 — (%s) suspende una activa con su confirmación: queda suspendida con solo sus acciones; al levantar la suspensión vuelve a activa',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);

      await tocar('Suspender');
      expect(ultimoDialogo().titulo).toBe('Suspender la lavandería');
      expect(ultimoDialogo().texto).toBe(
        'Mientras esté suspendida, no aparece a los usuarios ni recibe pedidos nuevos. Lo que pasa con sus pedidos en curso todavía no está definido.',
      );
      // Suspender va en rojo (B9 de la auditoría del 2026-12-07).
      expect(ultimoDialogo().botones.map(({ text, style }) => [text, style])).toEqual([
        ['Cancelar', 'cancel'],
        ['Suspender', 'destructive'],
      ]);
      await responder('Suspender');

      await esperarElEstado('Suspendida');
      expect(lavanderias.envios(ACTIVA)).toEqual([
        { metodo: 'POST', ruta: `${rutaDe(ACTIVA)}/suspension`, multipart: false, cuerpo: undefined },
      ]);
      expect(lavanderias.de(ACTIVA.datos.id_publico).estado).toBe('suspendida');
      expect(botonesDeLaFicha()).toEqual(['Levantar la suspensión', 'Editar', 'Dar de baja']);

      await tocar('Levantar la suspensión');
      expect(ultimoDialogo().titulo).toBe('Levantar la suspensión');
      expect(ultimoDialogo().texto).toBe(
        'La lavandería recupera el estado que tenía: activa si ya tenía alta, pendiente si no.',
      );
      await responder('Levantar la suspensión');

      await esperarElEstado('Activa');
      expect(lavanderias.envios(ACTIVA).map(({ metodo, ruta }) => `${metodo} ${ruta}`)).toEqual([
        `POST ${rutaDe(ACTIVA)}/suspension`,
        `DELETE ${rutaDe(ACTIVA)}/suspension`,
      ]);
      expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
    },
  );

  test('administracion-app-E15 — una pendiente suspendida recupera su estado: vuelve a pendiente al levantar la suspensión', async () => {
    await abrirLaFicha('android', PENDIENTE);

    await tocar('Suspender');
    await responder('Suspender');
    await esperarElEstado('Suspendida');
    await tocar('Levantar la suspensión');
    await responder('Levantar la suspensión');

    await esperarElEstado('Pendiente');
    expect(botonesDeLaFicha()).toEqual(['Dar de alta', 'Editar', 'Suspender', 'Dar de baja']);
  });

  test.each(PLATAFORMAS)('administracion-app-E15 — (%s) si no lo confirma, nada cambia', async (plataforma) => {
    await abrirLaFicha(plataforma, ACTIVA);

    await tocar('Suspender');
    await responder('Cancelar');

    expect(lavanderias.envios(ACTIVA)).toEqual([]);
    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Activa');
    expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
  });

  test('administracion-app-E15 — mientras se manda, los botones se bloquean: un doble toque manda un solo cambio', async () => {
    await abrirLaFicha('ios', ACTIVA);
    let soltar: () => void = () => {};
    servidor().interceptar = ({ metodo, ruta }) => {
      if (metodo !== 'POST' || ruta !== `${rutaDe(ACTIVA)}/suspension`) {
        return undefined;
      }
      return new Promise((resolver) => {
        const suspendida = { ...ACTIVA, estado: 'suspendida' as const };
        soltar = () => resolver(respuesta(200, { lavanderia: fichaDe(suspendida) }));
      });
    };

    await tocar('Suspender');
    const suspender = ultimoDialogo().botones.find(({ text }) => text === 'Suspender');
    await act(async () => {
      suspender?.onPress?.();
      suspender?.onPress?.();
    });

    expect(lavanderias.envios(ACTIVA)).toHaveLength(1);
    for (const boton of within(screen.getByTestId('acciones')).getAllByRole('button')) {
      expect(boton).toBeDisabled();
    }
    await act(async () => {
      soltar();
    });
    await esperarElEstado('Suspendida');
    expect(lavanderias.envios(ACTIVA)).toHaveLength(1);
  });

  test('administracion-app-E15 — una consulta que salió antes de suspender y llega después no regresa la ficha a su estado viejo', async () => {
    await abrirLaFicha('android', ACTIVA);
    await tocar('Editar');
    await screen.findByLabelText('Nombre');
    // La consulta que la ficha hace al volver a verse se queda en camino, con la lavandería todavía activa.
    const antes = servidor().interceptar;
    let soltar: () => void = () => {};
    servidor().interceptar = (peticion) => {
      if (peticion.metodo !== 'GET' || peticion.ruta !== rutaDe(ACTIVA)) {
        return antes?.(peticion);
      }
      const activa = fichaDe(lavanderias.de(ACTIVA.datos.id_publico));
      return new Promise((resolver) => {
        soltar = () => resolver(respuesta(200, { lavanderia: activa }));
      });
    };
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    // Con la del tablero del inicio (administracion-app-E70).
    await waitFor(() => expect(lavanderias.pedidas()).toHaveLength(5));

    await tocar('Suspender');
    await responder('Suspender');
    await esperarElEstado('Suspendida');
    await act(async () => {
      soltar();
    });

    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Suspendida');
    expect(botonesDeLaFicha()).toEqual(['Levantar la suspensión', 'Editar', 'Dar de baja']);
  });
});

describe('administracion-app-E16: dar de baja una lavandería', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E16 — (%s) la confirmación dice el texto del panel con "desde la app"; queda de baja y su ficha ya no ofrece ninguna acción de estado',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);

      await tocar('Dar de baja');
      expect(ultimoDialogo().titulo).toBe('Dar de baja la lavandería');
      expect(ultimoDialogo().texto).toBe(
        'Deja de aparecer a los usuarios y de recibir pedidos. Sus datos y sus pedidos pasados se quedan en la base. La baja no se deshace desde la app.',
      );
      expect(ultimoDialogo().botones.map(({ text }) => text)).toEqual(['Cancelar', 'Dar de baja']);
      await responder('Dar de baja');

      await esperarElEstado('Dada de baja');
      expect(lavanderias.envios(ACTIVA).map(({ metodo, ruta }) => `${metodo} ${ruta}`)).toEqual([
        `POST ${rutaDe(ACTIVA)}/baja`,
      ]);
      expect(lavanderias.de(ACTIVA.datos.id_publico).estado).toBe('baja');
      // Sus datos se quedan, y ninguna acción sale de la baja: solo "Editar".
      expect(screen.getByRole('header', { name: ACTIVA.datos.nombre })).toBeOnTheScreen();
      expect(screen.getByTestId('dato-direccion')).toHaveTextContent(/Calle de Prueba 100, Zona Centro/);
      expect(botonesDeLaFicha()).toEqual(['Editar']);
      expect(screen.queryByTestId('pedidos-en-curso')).not.toBeOnTheScreen();
    },
  );

  test('administracion-app-E16 — una suspendida también se da de baja', async () => {
    await abrirLaFicha('android', SUSPENDIDA);

    await tocar('Dar de baja');
    await responder('Dar de baja');

    await esperarElEstado('Dada de baja');
    expect(botonesDeLaFicha()).toEqual(['Editar']);
  });
});

describe('administracion-app-E12: un registro que no existe y una acción que ya no se puede', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E12 — (%s) otra sesión la dio de baja: al suspender, el 409 trae el mensaje tal cual arriba de la ficha, que se vuelve a pedir y ya no ofrece acciones de estado',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);
      // Otra sesión la da de baja mientras la ficha está abierta.
      lavanderias.de(ACTIVA.datos.id_publico).estado = 'baja';

      await tocar('Suspender');
      await responder('Suspender');

      const mensaje = transicionNoPermitida('baja', 'suspender');
      expect(mensaje).toBe('Una lavandería en estado baja no se puede suspender.');
      expect(await screen.findByText(mensaje)).toBeOnTheScreen();
      await esperarElEstado('Dada de baja');
      // La primera, la del tablero del inicio (administracion-app-E70).
      expect(lavanderias.pedidas()).toEqual([
        `GET ${RUTA_DE_LAS_LAVANDERIAS}`,
        `GET ${RUTA_DE_LAS_LAVANDERIAS}`,
        `GET ${rutaDe(ACTIVA)}`,
        `POST ${rutaDe(ACTIVA)}/suspension`,
        `GET ${rutaDe(ACTIVA)}`,
      ]);
      expect(botonesDeLaFicha()).toEqual(['Editar']);
      expect(lavanderias.de(ACTIVA.datos.id_publico).estado).toBe('baja');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E12 — (%s) una lavandería que no existe: 404, la pantalla dice el mensaje del servidor y no ofrece ninguna acción',
    async (plataforma) => {
      const inexistente = '01jd8x6m3v2c9q4w5e7r8t0no1';
      await abrirLaAppConLaAdministracion(plataforma, fichaEnLaApp(inexistente));

      expect(await screen.findByText(NO_EXISTE_LA_LAVANDERIA)).toBeOnTheScreen();
      expect(lavanderias.pedidas()).toEqual([`GET ${rutaDe(inexistente)}`]);
      expect(screen.queryByTestId('acciones')).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Intentar de nuevo' })).not.toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E12 — (%s) si la lavandería ya no existe al suspender, el 404 dice el mensaje del servidor una sola vez y la ficha, pedida otra vez, no ofrece acciones',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);
      lavanderias.lavanderias = lavanderias.lavanderias.filter(
        ({ datos }) => datos.id_publico !== ACTIVA.datos.id_publico,
      );

      await tocar('Suspender');
      await responder('Suspender');

      await waitFor(() => expect(screen.queryByTestId('acciones')).not.toBeOnTheScreen());
      expect(screen.getAllByText(NO_EXISTE_LA_LAVANDERIA)).toHaveLength(1);
      expect(lavanderias.pedidas().slice(-2)).toEqual([`POST ${rutaDe(ACTIVA)}/suspension`, `GET ${rutaDe(ACTIVA)}`]);
    },
  );

  test('administracion-app-E12 — el mensaje del 409 se va al volver a la ficha desde la edición, que se pide otra vez', async () => {
    await abrirLaFicha('ios', ACTIVA);
    lavanderias.de(ACTIVA.datos.id_publico).estado = 'baja';
    await tocar('Suspender');
    await responder('Suspender');
    const mensaje = transicionNoPermitida('baja', 'suspender');
    expect(await screen.findByText(mensaje)).toBeOnTheScreen();

    await tocar('Editar');
    await screen.findByLabelText('Nombre');
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(screen).toHavePathname(rutaDe(ACTIVA)));
    await waitFor(() => expect(screen.queryByText(mensaje)).not.toBeOnTheScreen());
    expect(lavanderias.pedidas().slice(-1)).toEqual([`GET ${rutaDe(ACTIVA)}`]);
    expect(botonesDeLaFicha()).toEqual(['Editar']);
  });
});

describe('Lo que la Propuesta 06 no dibuja (textos provisionales, sin escenario)', () => {
  // La lista sin ninguna lavandería no está en la Propuesta 06 ni en un escenario: su texto es nuevo de la app y espera
  // que Arthur lo apruebe en la spec o en una adenda de los mocks (src/administracion/lavanderias/textos.ts).
  test('sin ninguna lavandería, la lista lo dice con su texto provisional', async () => {
    lavanderias.lavanderias = [];
    await abrirLaAppConLaAdministracion('android');
    await fireEvent.press(await screen.findByRole('link', { name: 'Lavanderías' }));

    expect(await screen.findByText('Todavía no hay lavanderías.')).toBeOnTheScreen();
  });
});

// El alta la da la administración (C-256); se construye con el hallazgo A9 de la auditoría del 2026-12-07 (C-263).
describe('administracion-app-E17: el alta de una lavandería', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E17 — (%s) la pendiente ofrece "Dar de alta" con su confirmación: queda activa con solo sus acciones',
    async (plataforma) => {
      await abrirLaLista(plataforma);
      // La lista ya no lleva el alta en espera: el alta va en la ficha de cada pendiente.
      expect(screen.queryByTestId('alta-en-espera')).not.toBeOnTheScreen();

      await fireEvent.press(fila(PENDIENTE));
      await screen.findByRole('header', { name: PENDIENTE.datos.nombre });
      await tocar('Dar de alta');
      expect(ultimoDialogo().titulo).toBe('Dar de alta la lavandería');
      expect(ultimoDialogo().texto).toBe('Queda activa: empieza a aparecer a los usuarios y a recibir pedidos.');
      expect(ultimoDialogo().botones.map(({ text, style }) => [text, style])).toEqual([
        ['Cancelar', 'cancel'],
        ['Dar de alta', undefined],
      ]);
      await responder('Dar de alta');

      await esperarElEstado('Activa');
      expect(lavanderias.envios(PENDIENTE)).toEqual([
        { metodo: 'POST', ruta: `${rutaDe(PENDIENTE)}/alta`, multipart: false, cuerpo: undefined },
      ]);
      expect(lavanderias.de(PENDIENTE.datos.id_publico).estado).toBe('activa');
      expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
    },
  );

  test('administracion-app-E17 — si no lo confirma, nada cambia', async () => {
    await abrirLaFicha('android', PENDIENTE);

    await tocar('Dar de alta');
    await responder('Cancelar');

    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Pendiente');
    expect(lavanderias.envios(PENDIENTE)).toEqual([]);
  });
});

describe('administracion-app-E18 (en espera de DD-104): los pedidos en curso al suspender o dar de baja', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E18 — (%s) la ficha lo marca en ámbar sobre los botones, con su DD, y la confirmación no dice qué pasa con ellos',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);

      const enEspera = within(screen.getByTestId('acciones')).getByTestId('pedidos-en-curso');
      expect(within(enEspera).getByText('Pedidos en curso al suspender o dar de baja')).toBeOnTheScreen();
      expect(within(enEspera).getByText('Todavía no está definido')).toBeOnTheScreen();

      await tocar('Suspender');
      expect(ultimoDialogo().texto).not.toMatch(/DD-104/);
      await responder('Cancelar');
      await tocar('Dar de baja');
      expect(ultimoDialogo().texto).not.toMatch(/DD-104|pedidos en curso/);
      await responder('Cancelar');
    },
  );

  test('administracion-app-E18 — suspendida, solo al dar de baja; pendiente, sin pedidos que esperen, no lo marca', async () => {
    await abrirLaFicha('ios', SUSPENDIDA);
    expect(within(screen.getByTestId('pedidos-en-curso')).getByText('Pedidos en curso al dar de baja')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await fireEvent.press(await screen.findByTestId(`lavanderia-${PENDIENTE.datos.id_publico}`));
    await screen.findByRole('header', { name: PENDIENTE.datos.nombre });
    expect(screen.queryByTestId('pedidos-en-curso')).not.toBeOnTheScreen();
  });
});

describe('administracion-app-E05: la sesión vence en las pantallas de lavanderías', () => {
  async function esperarElInicioDeSesion() {
    await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
    expect(await screen.findByLabelText('Contraseña')).toBeOnTheScreen();
    await expect(leerToken()).resolves.toBeNull();
    await expect(leerRol()).resolves.toBeNull();
  }

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) con el 401 de la lista, la app borra la sesión del teléfono y abre el inicio de sesión',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma);
      await screen.findByRole('header', { name: 'Administración' });
      servidor().vencerLaSesion();

      await fireEvent.press(screen.getByRole('link', { name: 'Lavanderías' }));

      await esperarElInicioDeSesion();
      // La del tablero del inicio, antes de vencer (administracion-app-E70), y la de la lista.
      expect(lavanderias.pedidas()).toEqual([`GET ${RUTA_DE_LAS_LAVANDERIAS}`, `GET ${RUTA_DE_LAS_LAVANDERIAS}`]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) con el 401 de la ficha, la app borra la sesión del teléfono y abre el inicio de sesión',
    async (plataforma) => {
      await abrirLaLista(plataforma);
      servidor().vencerLaSesion();

      await fireEvent.press(fila(ACTIVA));

      await esperarElInicioDeSesion();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) si la sesión vence antes de suspender, nada cambia y la app abre el inicio de sesión',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);
      servidor().vencerLaSesion();

      await tocar('Suspender');
      await responder('Suspender');

      await esperarElInicioDeSesion();
      expect(lavanderias.de(ACTIVA.datos.id_publico).estado).toBe('activa');
    },
  );
});

describe('administracion-app-E75: Lavanderías, el resumen y los grupos por estado (P7-06)', () => {
  beforeEach(conLasCinco);

  test.each(PLATAFORMAS)(
    'administracion-app-E75 — (%s) arriba, "5 lavanderías" "en 2 plazas" y la cuenta de cada estado en su insignia; debajo, la búsqueda y los grupos en su orden, cada uno con su cuenta',
    async (plataforma) => {
      await abrirLaLista(plataforma);

      const resumen = screen.getByTestId('resumen-por-estado');
      // Cuántas trae la respuesta, cuántos plaza.nombre distintos y cuántas de cada estado, con el nombre de su insignia.
      expect(within(resumen).getByText('5 lavanderías')).toBeOnTheScreen();
      expect(within(resumen).getByText('en 2 plazas')).toBeOnTheScreen();
      expect(insigniasDelResumen()).toEqual(['Pendiente 1', 'Suspendida 1', 'Activa 2', 'Dada de baja 1']);
      expect(
        screen.getByLabelText('Cuántas hay en cada estado. Pendiente: 1; Suspendida: 1; Activa: 2; Dada de baja: 1'),
      ).toBeOnTheScreen();
      // El resumen ya no lleva el alta en espera: el alta va en la ficha de cada pendiente (administracion-app-E17).
      expect(within(resumen).queryByTestId('alta-en-espera')).not.toBeOnTheScreen();
      expect(within(resumen).queryByRole('button')).not.toBeOnTheScreen();

      // Debajo, la búsqueda y los grupos: Pendientes, Suspendidas, Activas y Dadas de baja, cada uno con su cuenta y,
      // dentro, por nombre, en el orden de la ruta.
      expect(screen.getByLabelText('Buscar por nombre')).toBeOnTheScreen();
      expect(gruposDeLaLista()).toEqual([
        { titulo: 'Pendientes: 1', filas: ['Lavandería de prueba Durango Norte'] },
        { titulo: 'Suspendidas: 1', filas: ['Lavandería de prueba suspendida'] },
        { titulo: 'Activas: 2', filas: ['Lavandería de prueba 1', 'Lavandería de prueba Durango Centro'] },
        { titulo: 'Dadas de baja: 1', filas: ['Lavandería de prueba Durango Sur'] },
      ]);
      expect(within(screen.getByTestId('titulo-del-grupo-activa')).getByText('Activas')).toBeOnTheScreen();
      expect(screen.getByTestId('titulo-del-grupo-activa-cuenta')).toHaveTextContent('2');

      // Cada fila sigue abriendo su ficha.
      await fireEvent.press(fila(OTRA_ACTIVA));
      await waitFor(() => expect(screen).toHavePathname(rutaDe(OTRA_ACTIVA)));
      expect(await screen.findByRole('header', { name: OTRA_ACTIVA.datos.nombre })).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E75 — (%s) con una búsqueda, el resumen y los grupos cuentan las que trae la respuesta: un estado sin ninguna no lleva insignia ni grupo, y con una, "1 lavandería" y "en 1 plaza"',
    async (plataforma) => {
      await abrirLaLista(plataforma);

      await fireEvent.changeText(screen.getByLabelText('Buscar por nombre'), 'Durango');

      await waitFor(() =>
        expect(within(screen.getByTestId('resumen-por-estado')).getByText('3 lavanderías')).toBeOnTheScreen(),
      );
      expect(lavanderias.pedidas()).toContain(`GET ${RUTA_DE_LAS_LAVANDERIAS}?buscar=Durango`);
      expect(within(screen.getByTestId('resumen-por-estado')).getByText('en 1 plaza')).toBeOnTheScreen();
      // Sin suspendidas en la respuesta: ni su insignia ni su grupo.
      expect(insigniasDelResumen()).toEqual(['Pendiente 1', 'Activa 1', 'Dada de baja 1']);
      expect(screen.queryByTestId('resumen-por-estado-estado-suspendida')).not.toBeOnTheScreen();
      expect(gruposDeLaLista().map(({ titulo }) => titulo)).toEqual(['Pendientes: 1', 'Activas: 1', 'Dadas de baja: 1']);
      expect(screen.queryByTestId('grupo-suspendida')).not.toBeOnTheScreen();

      await fireEvent.changeText(screen.getByLabelText('Buscar por nombre'), 'Norte');

      await waitFor(() =>
        expect(within(screen.getByTestId('resumen-por-estado')).getByText('1 lavandería')).toBeOnTheScreen(),
      );
      expect(within(screen.getByTestId('resumen-por-estado')).getByText('en 1 plaza')).toBeOnTheScreen();
      expect(insigniasDelResumen()).toEqual(['Pendiente 1']);
      expect(gruposDeLaLista()).toEqual([{ titulo: 'Pendientes: 1', filas: ['Lavandería de prueba Durango Norte'] }]);
    },
  );
});

describe('administracion-app-E76: Lavanderías, la calificación de cada una (P7-06)', () => {
  beforeEach(conLasCinco);

  test.each(PLATAFORMAS)(
    'administracion-app-E76 — (%s) cada fila lleva "Calificación: N de 5" o "Sin calificaciones", de su fila del ranking por id_publico, también la de baja, sin el semáforo',
    async (plataforma) => {
      await abrirLaLista(plataforma);

      await waitFor(() => expect(lineaDeLaCalificacion(ACTIVA)).toBe('Calificación: 4.8 de 5'));
      expect(lineaDeLaCalificacion(OTRA_ACTIVA)).toBe('Calificación: 4.2 de 5');
      expect(lineaDeLaCalificacion(SUSPENDIDA)).toBe('Calificación: 3.9 de 5');
      expect(lineaDeLaCalificacion(PENDIENTE)).toBe('Sin calificaciones');
      // La de baja también, porque el ranking la incluye.
      expect(lineaDeLaCalificacion(DE_BAJA)).toBe('Sin calificaciones');
      // El lector de pantalla la dice con la fila.
      expect(fila(ACTIVA).props.accessibilityLabel).toBe(
        `Lavandería de prueba Durango Centro, Activa, ${PLAZA_DURANGO}, Calificación: 4.8 de 5`,
      );
      // Sin el semáforo ni su marca: solo salen en la ficha y en los indicadores.
      expect(screen.queryByText(/^(Verde|Amarillo|Rojo)$/)).not.toBeOnTheScreen();
      expect(screen.queryByText(/DD-114/)).not.toBeOnTheScreen();
      // Una sola consulta, sin filtros: el ranking no depende del rango. La de antes es la del tablero del inicio
      // (administracion-app-E64).
      expect(consultasDeLosIndicadores(servidor())).toEqual([
        { categoria: 'operaciones', filtros: { granularidad: 'mes' } },
        { categoria: 'socios', filtros: {} },
      ]);

      // La búsqueda no la vuelve a pedir: el ranking no depende de ella.
      await fireEvent.changeText(screen.getByLabelText('Buscar por nombre'), 'Centro');
      await waitFor(() => expect(within(screen.getByTestId('lista-de-lavanderias')).getAllByRole('button')).toHaveLength(1));
      expect(lineaDeLaCalificacion(ACTIVA)).toBe('Calificación: 4.8 de 5');
      expect(consultasDeLosSocios()).toBe(1);
    },
  );

  test('administracion-app-E76 — se pide al abrir y al volver, como la lista: al regresar de una ficha, la fila trae la calificación de ahora', async () => {
    await abrirLaLista('ios');
    await waitFor(() => expect(lineaDeLaCalificacion(ACTIVA)).toBe('Calificación: 4.8 de 5'));
    await fireEvent.press(fila(ACTIVA));
    await screen.findByRole('header', { name: ACTIVA.datos.nombre });
    indicadores.cambiarSinFiltros(
      'socios',
      sociosConElRanking([filaDelRanking(ACTIVA, { lugar: 1, promedio: 4.9, semaforo: 'verde' })]),
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    await waitFor(() => expect(lineaDeLaCalificacion(ACTIVA)).toBe('Calificación: 4.9 de 5'));
    // La que ya no viene en el ranking va sin la línea.
    expect(lineaDeLaCalificacion(OTRA_ACTIVA)).toBeNull();
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E76 — (%s) si la consulta de la calificación falla, las filas van sin esa línea y la lista sigue',
    async (plataforma) => {
      servidor().interceptar = ({ ruta }) => (ruta === RUTA_DE_LOS_SOCIOS ? FALLA_DEL_SERVIDOR() : undefined);

      await abrirLaLista(plataforma);
      await waitFor(() => expect(consultasDeLosSocios()).toBe(1));
      await act(async () => {});

      expect(within(screen.getByTestId('lista-de-lavanderias')).getAllByRole('button')).toHaveLength(5);
      expect(screen.queryAllByTestId('calificacion-de-la-lavanderia')).toHaveLength(0);
      expect(within(screen.getByTestId('resumen-por-estado')).getByText('5 lavanderías')).toBeOnTheScreen();
      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
    },
  );

  test('administracion-app-E76 — una lavandería que no viene en el ranking va sin esa línea; las demás la llevan', async () => {
    indicadores.cambiarSinFiltros(
      'socios',
      sociosConElRanking(RANKING_DE_LAS_CINCO.filter(({ id_publico }) => id_publico !== OTRA_ACTIVA.datos.id_publico)),
    );

    await abrirLaLista('android');

    await waitFor(() => expect(lineaDeLaCalificacion(ACTIVA)).toBe('Calificación: 4.8 de 5'));
    expect(lineaDeLaCalificacion(OTRA_ACTIVA)).toBeNull();
    expect(fila(OTRA_ACTIVA).props.accessibilityLabel).toBe(`Lavandería de prueba 1, Activa, ${PLAZA_TORREON}`);
  });
});

describe('administracion-app-E77: la ficha de la lavandería (P7-07)', () => {
  beforeEach(() => {
    conLasCinco();
    // Durango Centro, con tres fotos.
    const { datos } = lavanderias.de(ACTIVA.datos.id_publico);
    datos.fotos = fotosDePrueba(ACTIVA.datos.id_publico, 3);
    datos.foto = datos.fotos[0];
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E77 — (%s) la foto principal con "1 de 3 fotos"; su nombre, su insignia y su plaza; la calificación con el semáforo y su lugar, la comisión, los cortes del semáforo con DD-114 y cada dato en su tarjeta; las acciones no cambian',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);
      const { datos } = lavanderias.de(ACTIVA.datos.id_publico);

      // Arriba, la foto principal, `foto`, con cuántas trae `fotos`; debajo, en la misma tarjeta, su nombre, su insignia
      // y su plaza.
      const foto = screen.getByTestId('foto-principal');
      expect(within(foto).getByLabelText('Foto principal de la lavandería').props.source).toEqual({ uri: datos.fotos[0].url });
      expect(within(foto).getByTestId('foto-principal-letrero')).toHaveTextContent('1 de 3 fotos');
      expect(within(foto).getByRole('header', { name: ACTIVA.datos.nombre })).toBeOnTheScreen();
      expect(within(foto).getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Activa');
      expect(within(foto).getByText(PLAZA_DURANGO)).toBeOnTheScreen();

      // La calificación: el promedio, el semáforo con su texto y el lugar de su fila del ranking.
      await esperarLaCifra('tarjeta-calificacion', '4.8 de 5');
      const calificacion = screen.getByTestId('tarjeta-calificacion');
      expect(within(calificacion).getByText('Calificación')).toBeOnTheScreen();
      expect(within(calificacion).getByTestId('semaforo-de-la-lavanderia', TAMBIEN_OCULTOS)).toHaveTextContent('Verde');
      expect(within(calificacion).getByText('lugar 1', TAMBIEN_OCULTOS)).toBeOnTheScreen();
      expect(calificacion.props.accessibilityLabel).toBe('Calificación: 4.8 de 5, verde, lugar 1 del ranking');
      // La comisión: su propio, con el porcentaje que le aplica.
      await esperarLaCifra('tarjeta-comision', 'Propio');
      expect(within(screen.getByTestId('tarjeta-comision')).getByText('7.25 % · le aplica el propio')).toBeOnTheScreen();
      // Con calificaciones, bajo las dos tarjetas, los cortes del semáforo con su marca.
      expect(screen.getByTestId('cortes-del-semaforo')).toHaveTextContent('Cortes del semáforo' + 'Todavía no está definido');

      // Cada dato en su tarjeta.
      expect(screen.getByTestId('dato-direccion')).toHaveTextContent(
        'Dirección' + 'Calle de Prueba 100, Zona Centro, C. P. 34000, Durango, Durango',
      );
      expect(within(screen.getByTestId('servicio-estandar')).getByText('Lavado estándar')).toBeOnTheScreen();
      expect(within(screen.getByTestId('servicio-estandar')).getByText('$18.50 por kilo')).toBeOnTheScreen();
      // Los siete días: con ventanas, el lunes; los demás, con borde y dicho al lector de pantalla.
      const ventanas = screen.getByTestId('dato-ventanas');
      expect(within(ventanas).getByTestId('dias-de-la-semana-dia-1').props.accessibilityLabel).toBe('lunes');
      expect(within(ventanas).getByTestId('dias-de-la-semana-dia-7').props.accessibilityLabel).toBe(
        'domingo: sin servicio',
      );
      expect(within(ventanas).getByText('Lunes, de 09:00 a 11:00')).toBeOnTheScreen();
      const descripcion = screen.getByTestId('dato-descripcion-y-fotos');
      expect(within(descripcion).getByText('Texto de prueba.')).toBeOnTheScreen();
      expect(within(descripcion).getByLabelText('3 fotos')).toBeOnTheScreen();

      // Las acciones no cambian: "Editar" y solo las de su estado, fijas abajo, con DD-104 sobre ellas.
      expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
      expect(within(screen.getByTestId('acciones')).getByTestId('pedidos-en-curso')).toHaveTextContent(
        'Pedidos en curso al suspender o dar de baja' + 'Todavía no está definido',
      );

      // Las peticiones: la ficha y una de cada consulta cruzada, la calificación sin filtros.
      expect(consultasDeLosIndicadores(servidor()).slice(-1)).toEqual([{ categoria: 'socios', filtros: {} }]);
      // La comisión: la de la ficha, después de la del tablero del inicio (administracion-app-E70).
      expect(consultasDeLasComisiones(servidor())).toBe(2);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E77 — (%s) la tarjeta de la calificación abre los indicadores, en Socios, y la de la comisión, Comisiones',
    async (plataforma) => {
      await abrirLaFicha(plataforma, ACTIVA);
      await esperarLaCifra('tarjeta-calificacion', '4.8 de 5');
      const antes = consultasDeLosIndicadores(servidor()).length;

      await fireEvent.press(screen.getByTestId('tarjeta-calificacion'));

      await waitFor(() => expect(screen).toHavePathname('/administracion/indicadores'));
      expect(screen).toHaveSearchParams({ categoria: 'socios' });
      // Abre en Socios: la pestaña elegida es Socios, con su ranking, y la única consulta que hace es la de Socios, sin
      // pasar por Operaciones.
      await screen.findByTestId('indicador-calificacion-por-lavanderia');
      expect(
        within(screen.getAllByTestId('pestanas')[0]).getByRole('tab', { name: 'Socios', selected: true }),
      ).toBeOnTheScreen();
      expect(consultasDeLosIndicadores(servidor()).slice(antes)).toEqual([{ categoria: 'socios', filtros: {} }]);

      await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
      await waitFor(() => expect(screen).toHavePathname(rutaDe(ACTIVA)));
      await esperarLaCifra('tarjeta-comision', 'Propio');

      await fireEvent.press(screen.getByTestId('tarjeta-comision'));

      await waitFor(() => expect(screen).toHavePathname('/administracion/comisiones'));
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E77 — (%s) sin los cortes del semáforo (DD-114), la calificación va con su promedio y su lugar, sin semáforo, y "Cortes del semáforo" sigue con DD-114',
    async (plataforma) => {
      // Lo que responde el servidor mientras DD-114 no tenga respuesta: semaforo_configurado en false y ninguna fila
      // con color (RankingDeLavanderias).
      indicadores.cambiarSinFiltros(
        'socios',
        sociosConElRanking(
          RANKING_DE_LAS_CINCO.map((fila) => ({ ...fila, semaforo: null, semaforo_texto: null })),
          false,
        ),
      );

      await abrirLaFicha(plataforma, ACTIVA);

      await esperarLaCifra('tarjeta-calificacion', '4.8 de 5');
      const calificacion = screen.getByTestId('tarjeta-calificacion');
      expect(within(calificacion).getByText('lugar 1', TAMBIEN_OCULTOS)).toBeOnTheScreen();
      expect(screen.queryByTestId('semaforo-de-la-lavanderia', TAMBIEN_OCULTOS)).not.toBeOnTheScreen();
      expect(calificacion.props.accessibilityLabel).toBe('Calificación: 4.8 de 5, lugar 1 del ranking');
      expect(screen.getByTestId('cortes-del-semaforo')).toHaveTextContent(
        'Cortes del semáforo' + 'Todavía no está definido',
      );
    },
  );

  test('administracion-app-E77 — la comisión con el global dice "Global" y "· le aplica el global"; sin ninguno, "Ninguno" y "no le aplica ninguno: falta el global"', async () => {
    comisiones.guardadas.global = copia(GLOBAL);
    await abrirLaFicha('android', OTRA_ACTIVA);

    await esperarLaCifra('tarjeta-comision', 'Global');
    expect(within(screen.getByTestId('tarjeta-comision')).getByText('12.50 % · le aplica el global')).toBeOnTheScreen();

    // Sin el global, a la que no tiene propio no le aplica ninguno: se ve al volver a la ficha, que se pide otra vez.
    comisiones.guardadas.global = null;
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await fireEvent.press(await screen.findByTestId(`lavanderia-${OTRA_ACTIVA.datos.id_publico}`));
    await screen.findByRole('header', { name: OTRA_ACTIVA.datos.nombre });

    await esperarLaCifra('tarjeta-comision', 'Ninguno');
    expect(
      within(screen.getByTestId('tarjeta-comision')).getByText('no le aplica ninguno: falta el global'),
    ).toBeOnTheScreen();
  });

  test('administracion-app-E77 — las fichas pendiente, suspendida y de baja tienen la misma composición, con su estado y sus acciones; sin calificaciones, sin semáforo, sin lugar y sin DD-114', async () => {
    // La pendiente: sin calificaciones, con su propio.
    await abrirLaFicha('ios', PENDIENTE);
    conLaComposicionDeLaFicha();
    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Pendiente');
    await waitFor(() =>
      expect(within(screen.getByTestId('tarjeta-calificacion')).getByText('Sin calificaciones')).toBeOnTheScreen(),
    );
    expect(screen.queryByTestId('tarjeta-calificacion-cifra')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('semaforo-de-la-lavanderia', TAMBIEN_OCULTOS)).not.toBeOnTheScreen();
    expect(screen.queryByText(/^lugar /, TAMBIEN_OCULTOS)).not.toBeOnTheScreen();
    expect(screen.queryByTestId('cortes-del-semaforo')).not.toBeOnTheScreen();
    await esperarLaCifra('tarjeta-comision', 'Propio');
    expect(within(screen.getByTestId('tarjeta-comision')).getByText('8.00 % · le aplica el propio')).toBeOnTheScreen();
    expect(botonesDeLaFicha()).toEqual(['Dar de alta', 'Editar', 'Suspender', 'Dar de baja']);
    expect(screen.queryByTestId('pedidos-en-curso')).not.toBeOnTheScreen();

    // La suspendida: 3.9 en rojo, lugar 3, con los cortes del semáforo.
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await fireEvent.press(await screen.findByTestId(`lavanderia-${SUSPENDIDA.datos.id_publico}`));
    await screen.findByRole('header', { name: SUSPENDIDA.datos.nombre });
    conLaComposicionDeLaFicha();
    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Suspendida');
    await esperarLaCifra('tarjeta-calificacion', '3.9 de 5');
    expect(screen.getByTestId('semaforo-de-la-lavanderia', TAMBIEN_OCULTOS)).toHaveTextContent('Rojo');
    expect(within(screen.getByTestId('tarjeta-calificacion')).getByText('lugar 3', TAMBIEN_OCULTOS)).toBeOnTheScreen();
    expect(screen.getByTestId('cortes-del-semaforo')).toBeOnTheScreen();
    await esperarLaCifra('tarjeta-comision', 'Propio');
    expect(botonesDeLaFicha()).toEqual(['Levantar la suspensión', 'Editar', 'Dar de baja']);
    expect(
      screen.getByText(
        'Al levantar la suspensión, la lavandería recupera el estado que tenía: activa si ya tenía alta, pendiente si no.',
      ),
    ).toBeOnTheScreen();

    // La de baja: sin calificaciones y sin comisión que le aplique; solo "Editar".
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await fireEvent.press(await screen.findByTestId(`lavanderia-${DE_BAJA.datos.id_publico}`));
    await screen.findByRole('header', { name: DE_BAJA.datos.nombre });
    conLaComposicionDeLaFicha();
    expect(screen.getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Dada de baja');
    await waitFor(() =>
      expect(within(screen.getByTestId('tarjeta-calificacion')).getByText('Sin calificaciones')).toBeOnTheScreen(),
    );
    expect(screen.queryByTestId('cortes-del-semaforo')).not.toBeOnTheScreen();
    await esperarLaCifra('tarjeta-comision', 'Ninguno');
    expect(botonesDeLaFicha()).toEqual(['Editar']);
    expect(
      screen.getByText('Ninguna acción de estado sale de la baja. Sus datos y sus pedidos pasados se quedan.'),
    ).toBeOnTheScreen();
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E77 — (%s) si la calificación no llega, su tarjeta dice "No se pudo cargar esta cifra." con "Intentar de nuevo", que pide solo su ruta; el resto de la ficha sigue',
    async (plataforma) => {
      let caida = true;
      servidor().interceptar = ({ ruta }) => (caida && ruta === RUTA_DE_LOS_SOCIOS ? FALLA_DEL_SERVIDOR() : undefined);
      await abrirLaFicha(plataforma, ACTIVA);

      await waitFor(() =>
        expect(within(screen.getByTestId('tarjeta-calificacion')).getByRole('alert')).toHaveTextContent(
          'No se pudo cargar esta cifra.',
        ),
      );
      // El resto sigue: la comisión, los datos y las acciones; sin la calificación, sin los cortes del semáforo.
      await esperarLaCifra('tarjeta-comision', 'Propio');
      expect(screen.getByTestId('dato-direccion')).toBeOnTheScreen();
      expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
      expect(screen.queryByTestId('cortes-del-semaforo')).not.toBeOnTheScreen();
      const antes = { socios: consultasDeLosSocios(), comisiones: consultasDeLasComisiones(servidor()) };
      const fichas = lavanderias.pedidas().length;

      caida = false;
      await fireEvent.press(within(screen.getByTestId('tarjeta-calificacion')).getByText('Intentar de nuevo'));

      await esperarLaCifra('tarjeta-calificacion', '4.8 de 5');
      expect(screen.getByTestId('cortes-del-semaforo')).toBeOnTheScreen();
      // Solo su ruta.
      expect(consultasDeLosSocios()).toBe(antes.socios + 1);
      expect(consultasDeLasComisiones(servidor())).toBe(antes.comisiones);
      expect(lavanderias.pedidas()).toHaveLength(fichas);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E77 — (%s) si la comisión no llega, su tarjeta dice "No se pudo cargar esta cifra." con "Intentar de nuevo", que pide solo su ruta; el resto de la ficha sigue',
    async (plataforma) => {
      let caida = true;
      servidor().interceptar = ({ metodo, ruta }) =>
        caida && metodo === 'GET' && ruta === '/administracion/comisiones' ? FALLA_DEL_SERVIDOR() : undefined;
      await abrirLaFicha(plataforma, ACTIVA);

      await waitFor(() =>
        expect(within(screen.getByTestId('tarjeta-comision')).getByRole('alert')).toHaveTextContent(
          'No se pudo cargar esta cifra.',
        ),
      );
      await esperarLaCifra('tarjeta-calificacion', '4.8 de 5');
      expect(screen.getByTestId('dato-servicios')).toBeOnTheScreen();
      expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
      const antes = { socios: consultasDeLosSocios(), comisiones: consultasDeLasComisiones(servidor()) };

      caida = false;
      await fireEvent.press(within(screen.getByTestId('tarjeta-comision')).getByText('Intentar de nuevo'));

      await esperarLaCifra('tarjeta-comision', 'Propio');
      expect(consultasDeLasComisiones(servidor())).toBe(antes.comisiones + 1);
      expect(consultasDeLosSocios()).toBe(antes.socios);
    },
  );

  test('administracion-app-E77 — si su fila no viene en el ranking ni en las comisiones, las dos tarjetas van en su estado de error y lo demás sigue', async () => {
    indicadores.cambiarSinFiltros(
      'socios',
      sociosConElRanking(RANKING_DE_LAS_CINCO.filter(({ id_publico }) => id_publico !== ACTIVA.datos.id_publico)),
    );
    comisiones.guardadas.lavanderias = comisiones.guardadas.lavanderias.filter(
      ({ id_publico }) => id_publico !== ACTIVA.datos.id_publico,
    );

    await abrirLaFicha('ios', ACTIVA);

    for (const tarjeta of ['tarjeta-calificacion', 'tarjeta-comision']) {
      await waitFor(() =>
        expect(within(screen.getByTestId(tarjeta)).getByRole('alert')).toHaveTextContent('No se pudo cargar esta cifra.'),
      );
    }
    expect(screen.getByTestId('dato-ventanas')).toBeOnTheScreen();
    expect(botonesDeLaFicha()).toEqual(['Editar', 'Suspender', 'Dar de baja']);
  });
});

describe('Lo que la Propuesta 07 no dibuja en la ficha (sin escenario propio)', () => {
  beforeEach(conLasCinco);

  // La ruta permite una lavandería sin foto (`foto` null; LavanderiaDelSocioResource.php:78), y la Propuesta 07 no la
  // dibuja: la ficha pone la misma tarjeta sin el lugar de la foto.
  test('sin foto principal, la cabecera es la misma tarjeta sin la foto, con su nombre, su insignia y su plaza', async () => {
    const { datos } = lavanderias.de(ACTIVA.datos.id_publico);
    datos.foto = null;
    datos.fotos = [];

    await abrirLaFicha('android', ACTIVA);

    expect(screen.queryByTestId('foto-principal')).not.toBeOnTheScreen();
    const cabecera = screen.getByTestId('cabecera-sin-foto');
    expect(within(cabecera).getByRole('header', { name: ACTIVA.datos.nombre })).toBeOnTheScreen();
    expect(within(cabecera).getByTestId('estado-de-la-lavanderia')).toHaveTextContent('Activa');
    expect(within(screen.getByTestId('dato-descripcion-y-fotos')).getByText('Sin fotos')).toBeOnTheScreen();
  });

  // Mientras llegan, cada tarjeta guarda su lugar con su esqueleto, con un texto provisional para el lector de pantalla
  // (src/administracion/lavanderias/textos.ts).
  test('mientras llegan la calificación y la comisión, cada tarjeta lleva su esqueleto con su texto', async () => {
    const soltar: (() => void)[] = [];
    servidor().interceptar = ({ metodo, ruta }) =>
      metodo === 'GET' && (ruta === RUTA_DE_LOS_SOCIOS || ruta === '/administracion/comisiones')
        ? new Promise((resolver) => soltar.push(() => resolver(FALLA_DEL_SERVIDOR())))
        : undefined;

    await abrirLaFicha('ios', ACTIVA);

    // Las comisiones del tablero del inicio (administracion-app-E70), la calificación de la lista, y la calificación y
    // la comisión de la ficha.
    await waitFor(() => expect(soltar).toHaveLength(4));
    expect(screen.getByTestId('tarjeta-calificacion-esqueleto').props.accessibilityLabel).toBe(
      'Cargando la calificación…',
    );
    expect(screen.getByTestId('tarjeta-comision-esqueleto').props.accessibilityLabel).toBe('Cargando la comisión…');
    await act(async () => {
      soltar.forEach((una) => una());
    });
  });
});
