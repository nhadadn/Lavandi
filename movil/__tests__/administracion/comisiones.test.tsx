// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, requisito "Comisiones en la
// app": administracion-app-E32 (el porcentaje global y el de cada lavandería), E33 (fijar el global y el propio, y quitar
// el propio) y E34 (un porcentaje fuera de rango), con E03 (cada entrada abre su pantalla dentro de la app) y E05 (el 401
// en cada pantalla). Tareas 12.1 y 12.2 de openspec/changes/administracion-en-la-app/tasks.md. La comisión de los socios
// repartidores, administracion-app-E35, está bloqueada por DD-019 (tarea 22.5): aquí solo se prueba que su lugar se ve
// en ámbar, sin cifra ni botón.
//
// Y del requisito "Las pantallas del Módulo D con el lenguaje del tablero", administracion-app-E81 (tarea 24.11): el
// global en una TarjetaDeCifra ancha, sin "›", que se fija dentro de ella, y arriba de "Por lavandería" el grupo "Sin
// comisión que les aplique", con su cuenta, con el cruce de GET comisiones con GET lavanderias de
// src/administracion/comisiones/sinComision.ts; si GET lavanderias falla, sin ese grupo. La pantalla pide las dos rutas
// al abrirse: donde una prueba cuenta las peticiones, cuenta también la de las lavanderías. Sin su manejador, GET
// lavanderias responde como un servidor sin lavanderías (__tests__/apoyo/administracion.ts): el cruce no da ninguna y la
// pantalla va como antes, todas en "Por lavandería". Lo que la Propuesta 7 no dibuja (un grupo sin ninguna no sale, y la
// pantalla espera las dos respuestas antes de pintarse) es de design.md, sección 5, «Lo que se decide aquí», 20 a 22.
//
// El Módulo D #5 pide "Porcentaje de comisión por socio o global." (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3). Arthur
// decidió que la administración lo hace en la app (C-247); cómo, lo decide ADR-0022 (decisiones 9 y 11). Las reglas son
// las del panel (administracion-E11 a E13): la app no propone ningún porcentaje, manda el que se escribe y muestra lo que
// responde el servidor. La composición y los textos son los de las imágenes 28 a 30, 67 y 68 de la Propuesta 06 (C-248).
//
// Se abre la app real, con las rutas de movil/app/ (ADR-0017), en iPhone y en Android, con el servidor simulado de la
// administración (__tests__/apoyo/administracion.ts) y las comisiones del contrato de ComisionesController
// (__tests__/apoyo/administracion/comisiones.ts); en administracion-app-E81, también las lavanderías con su estado, con
// el manejador del contrato de LavanderiasController (__tests__/apoyo/administracion/lavanderias.ts).
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { MENSAJES } from '../../src/acceso/mensajes';
import { leerRol, leerToken } from '../../src/sesion/almacen';
import {
  abrirLaAppConLaAdministracion,
  PLATAFORMAS,
  respuesta,
  RUTA_DEL_INICIO,
  TOKEN_DE_LA_ADMINISTRACION,
  usarElServidorDeLaAdministracion,
  type Plataforma,
} from '../apoyo/administracion';
import {
  ACTIVA_SIN_PROPIO,
  AHORA,
  cambiosMandados,
  CON_SU_ESTADO,
  conPropio,
  consultas,
  DE_TORREON,
  DURANGO_CENTRO,
  GLOBAL,
  MENSAJES_DEL_PORCENTAJE,
  NO_EXISTE,
  SIN_GLOBAL,
  SIN_NINGUNO,
  UNA_SIN_COMISION,
  usarLasComisiones,
  type ComisionesGuardadas,
  type LavanderiaGuardada,
} from '../apoyo/administracion/comisiones';
import {
  DE_BAJA,
  LavanderiasDelServidor,
  PENDIENTE,
  RUTA_DE_LAS_LAVANDERIAS,
  SUSPENDIDA,
} from '../apoyo/administracion/lavanderias';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(60_000);

const servidor = usarElServidorDeLaAdministracion('administracion-comisiones');
const comisiones = usarLasComisiones(servidor);

const RUTA_DE_LAS_COMISIONES = '/administracion/comisiones';

let dialogo: jest.SpyInstance;

beforeEach(() => {
  // Alert.alert puede ser ya una simulación de react-native que guarda las llamadas de todo el archivo.
  dialogo = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  dialogo.mockClear();
});

/** Deja en el servidor esas comisiones, en lugar de las de siempre, antes de abrir la app. */
function guardarEnElServidor({ global, lavanderias }: ComisionesGuardadas) {
  comisiones().guardadas.global = global === null ? null : { ...global };
  comisiones().guardadas.lavanderias.splice(0, Infinity, ...lavanderias.map((lavanderia) => ({ ...lavanderia })));
}

/** La tarjeta del global: una TarjetaDeCifra, con su testID (administracion-app-E81). */
const TARJETA_DEL_GLOBAL = 'comision-global';

async function abrirLasComisiones(plataforma: Plataforma) {
  await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LAS_COMISIONES);
  await screen.findByTestId(TARJETA_DEL_GLOBAL);
}

function tarjetaDelGlobal() {
  return within(screen.getByTestId(TARJETA_DEL_GLOBAL));
}

function tarjetaDe(lavanderia: Pick<LavanderiaGuardada, 'id_publico'>) {
  return within(screen.getByTestId(`comision-${lavanderia.id_publico}`));
}

/** Los textos de la tarjeta de una lavandería, en su orden: el nombre, la plaza y qué le aplica. */
function textosDe(lavanderia: Pick<LavanderiaGuardada, 'id_publico'>): string[] {
  return tarjetaDe(lavanderia)
    .getAllByText(/.+/)
    .map((texto) => texto.props.children as string);
}

/** El nombre de cada lavandería de la lista, en su orden. */
function nombresDeLaLista(): string[] {
  return screen
    .getAllByTestId(/^comision-[0-9a-z]{26}$/)
    .map((tarjeta) => within(tarjeta).getAllByText(/.+/)[0].props.children as string);
}

/** Los grupos de la lista, en su orden: "sin-comision" (administracion-app-E81) y "por-lavanderia". */
function gruposDeLaLista(): string[] {
  return screen
    .getAllByTestId(/^comisiones-(sin-comision|por-lavanderia)$/)
    .map((grupo) => (grupo.props.testID as string).replace(/^comisiones-/, ''));
}

/** El nombre de cada lavandería de ese grupo, en su orden. */
function nombresDelGrupo(grupo: 'sin-comision' | 'por-lavanderia'): string[] {
  return within(screen.getByTestId(`comisiones-${grupo}`))
    .getAllByTestId(/^comision-[0-9a-z]{26}$/)
    .map((tarjeta) => within(tarjeta).getAllByText(/.+/)[0].props.children as string);
}

/**
 * Las veces que la app pidió la lista de las lavanderías, con su consulta: "GET /administracion/lavanderias". Con
 * `desde`, solo las que pidió después de esa petición: servidor().peticiones().length tomado antes de un toque.
 */
function listasPedidas(desde = 0): string[] {
  return servidor()
    .peticiones()
    .slice(desde)
    .filter(({ ruta }) => ruta === RUTA_DE_LAS_LAVANDERIAS || ruta.startsWith(`${RUTA_DE_LAS_LAVANDERIAS}?`))
    .map(({ metodo, ruta }) => `${metodo} ${ruta}`);
}

/** Cuántas veces la app pidió las comisiones después de esa petición, como consultas() desde ahí. */
function consultasDesde(desde: number): number {
  return servidor()
    .peticiones()
    .slice(desde)
    .filter(({ metodo, ruta }) => metodo === 'GET' && ruta === RUTA_DE_LAS_COMISIONES).length;
}

function enlace(accion: string, lavanderia: Pick<LavanderiaGuardada, 'nombre'>) {
  return screen.getByRole('link', { name: `${accion} de ${lavanderia.nombre}` });
}

/** El título, el texto y los botones del último diálogo de confirmación. */
function ultimoDialogo(): { titulo: string; texto: string | undefined; botones: AlertButton[] } {
  const [titulo, texto, botones] = dialogo.mock.calls[dialogo.mock.calls.length - 1] as [
    string,
    string | undefined,
    AlertButton[],
  ];
  return { titulo, texto, botones };
}

async function tocar(botones: AlertButton[], texto: string) {
  const boton = botones.find((opcion) => opcion.text === texto);
  expect(boton).toBeDefined();
  await act(async () => {
    boton?.onPress?.();
  });
}

/**
 * Escribe el porcentaje en el campo abierto y toca "Guardar". El global, además, confirma el cambio con "Cambiar" (M4 de
 * la auditoría del 2026-12-07; C-263).
 */
async function escribirYGuardar(etiqueta: string, porcentaje: string) {
  await fireEvent.changeText(screen.getByLabelText(etiqueta), porcentaje);
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
  if (etiqueta === 'Porcentaje') {
    const { titulo, botones } = ultimoDialogo();
    expect(titulo).toBe('¿Cambiar el porcentaje global?');
    await tocar(botones, 'Cambiar');
  }
}

describe('administracion-app-E03: cada entrada abre su pantalla dentro de la app', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E03 — (%s) "Comisiones" del inicio abre la pantalla, que pide las comisiones, y "Regresar" vuelve al inicio',
    async (plataforma) => {
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DEL_INICIO);
      await screen.findByRole('header', { name: 'Administración' });
      // Solo cuenta lo que se pide al tocar "Comisiones": el inicio pide lo suyo al abrirse.
      const antes = servidor().peticiones().length;

      await fireEvent.press(screen.getByRole('link', { name: 'Comisiones' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DE_LAS_COMISIONES));
      expect(await screen.findByRole('header', { name: 'Comisiones' })).toBeOnTheScreen();
      expect(await screen.findByTestId(TARJETA_DEL_GLOBAL)).toBeOnTheScreen();
      // La tarjeta del global se anuncia con su etiqueta, en uno solo con lo que dice.
      expect(screen.getByLabelText(/^Porcentaje global/)).toBeOnTheScreen();
      expect(consultasDesde(antes)).toBe(1);
      expect(listasPedidas(antes)).toEqual([`GET ${RUTA_DE_LAS_LAVANDERIAS}`]);

      await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

      await waitFor(() => expect(screen).toHavePathname(RUTA_DEL_INICIO));
      expect(screen.getByRole('header', { name: 'Administración' })).toBeOnTheScreen();
    },
  );
});

describe('administracion-app-E32: el porcentaje global y el de cada lavandería', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E32 — (%s) con un global guardado, una lavandería con propio y otra sin él, en plazas distintas: el global y desde cuándo rige, y cada una con el que le aplica y de dónde sale',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      expect(tarjetaDelGlobal().getByText('12.50 %')).toBeOnTheScreen();
      // En UTC, como el panel: el global no es de ninguna plaza.
      expect(tarjetaDelGlobal().getByText('Vigente desde 01/12/2026 12:00 UTC')).toBeOnTheScreen();
      expect(tarjetaDelGlobal().getByRole('button', { name: 'Fijar porcentaje' })).toBeOnTheScreen();
      expect(screen.getByRole('header', { name: 'Por lavandería' })).toBeOnTheScreen();
      // Todas, de todas las plazas, en el orden en que las da el servidor: por nombre.
      expect(nombresDeLaLista()).toEqual([DE_TORREON.nombre, DURANGO_CENTRO.nombre]);
      expect(textosDe(DURANGO_CENTRO)).toEqual([
        DURANGO_CENTRO.nombre,
        'Plaza de prueba Durango',
        'Propio: 7.25 % · le aplica el propio',
        'Fijar porcentaje propio',
        'Quitar porcentaje propio',
      ]);
      expect(textosDe(DE_TORREON)).toEqual([
        DE_TORREON.nombre,
        'Plaza de prueba Torreón',
        'Sin porcentaje propio · le aplica el global: 12.50 %',
        'Fijar porcentaje propio',
      ]);
      expect(enlace('Quitar porcentaje propio', DURANGO_CENTRO)).toBeOnTheScreen();
      expect(screen.queryByRole('link', { name: `Quitar porcentaje propio de ${DE_TORREON.nombre}` })).toBeNull();
      // Ningún campo abierto: nada se escribe hasta que la administración lo pide.
      expect(screen.queryByLabelText('Porcentaje')).toBeNull();
      // Las comisiones, y la lista de las lavanderías, sin búsqueda, para el grupo de administracion-app-E81.
      expect(servidor().peticiones().filter(({ ruta }) => ruta.startsWith('/administracion'))).toEqual([
        expect.objectContaining({ metodo: 'GET', ruta: RUTA_DE_LAS_COMISIONES }),
        expect.objectContaining({ metodo: 'GET', ruta: RUTA_DE_LAS_LAVANDERIAS }),
      ]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E32 — (%s) sin porcentaje global guardado, la pantalla dice que no hay y no muestra ningún número del global',
    async (plataforma) => {
      guardarEnElServidor(SIN_GLOBAL);

      await abrirLasComisiones(plataforma);

      expect(tarjetaDelGlobal().getByText('Sin porcentaje')).toBeOnTheScreen();
      expect(tarjetaDelGlobal().queryByText(/^Vigente desde/)).toBeNull();
      expect(tarjetaDelGlobal().queryAllByText(/\d/)).toEqual([]);
      expect(tarjetaDelGlobal().getByRole('button', { name: 'Fijar porcentaje' })).toBeOnTheScreen();
      expect(textosDe(DE_TORREON)).toContain('Sin porcentaje propio · no le aplica ninguno: falta el global');
      // La de propio sigue con el suyo.
      expect(textosDe(DURANGO_CENTRO)).toContain('Propio: 7.25 % · le aplica el propio');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E32 — (%s) sin ningún porcentaje guardado, ni global ni propio, la pantalla no muestra ningún porcentaje',
    async (plataforma) => {
      guardarEnElServidor(SIN_NINGUNO);

      await abrirLasComisiones(plataforma);

      expect(tarjetaDelGlobal().getByText('Sin porcentaje')).toBeOnTheScreen();
      expect(screen.queryAllByText(/%/)).toEqual([]);
      for (const lavanderia of SIN_NINGUNO.lavanderias) {
        expect(textosDe(lavanderia)).toContain('Sin porcentaje propio · no le aplica ninguno: falta el global');
      }
      expect(screen.queryByRole('link', { name: /^Quitar porcentaje propio/ })).toBeNull();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E32 — (%s) sin ninguna lavandería, "Por lavandería" dice que no hay y la tarjeta del global sigue igual',
    async (plataforma) => {
      guardarEnElServidor({ global: GLOBAL, lavanderias: [] });

      await abrirLasComisiones(plataforma);

      expect(tarjetaDelGlobal().getByText('12.50 %')).toBeOnTheScreen();
      expect(tarjetaDelGlobal().getByText('Vigente desde 01/12/2026 12:00 UTC')).toBeOnTheScreen();
      expect(tarjetaDelGlobal().getByRole('button', { name: 'Fijar porcentaje' })).toBeOnTheScreen();
      expect(screen.queryAllByTestId(/^comision-[0-9a-z]{26}$/)).toEqual([]);
      // El aviso va justo debajo del título "Por lavandería".
      expect(screen.getByRole('header', { name: 'Por lavandería' })).toBeOnTheScreen();
      const textos = screen.getAllByText(/.+/).map((texto) => texto.props.children as string);
      expect(textos.indexOf('No hay lavanderías.')).toBe(textos.indexOf('Por lavandería') + 1);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E32 — (%s) si las comisiones no llegan, la pantalla lo dice e "Intentar de nuevo" las vuelve a pedir',
    async (plataforma) => {
      servidor().interceptar = ({ ruta }) => {
        if (ruta === RUTA_DE_LAS_COMISIONES) {
          throw new TypeError('Network request failed');
        }
        return undefined;
      };
      await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LAS_COMISIONES);

      expect(await screen.findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
      expect(screen.queryByTestId(TARJETA_DEL_GLOBAL)).toBeNull();

      servidor().interceptar = null;
      await fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

      expect(await screen.findByTestId(TARJETA_DEL_GLOBAL)).toBeOnTheScreen();
      expect(screen.queryByText(MENSAJES.sinConexion)).toBeNull();
      // "Intentar de nuevo" vuelve a pedir las dos rutas (design.md, sección 5, «Lo que se decide aquí», 22).
      expect(consultas(servidor())).toBe(2);
      expect(listasPedidas()).toHaveLength(2);
    },
  );
});

describe('administracion-app-E33: fijar el porcentaje global y el propio, y quitar el propio', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) "Fijar porcentaje" abre el campo vacío, aunque haya uno vigente; al guardar, la app manda PUT comisiones/global y muestra el global nuevo y el que aplica a cada lavandería',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));

      // La app no propone ningún número: los captura EL CLIENTE.
      expect(screen.getByLabelText('Porcentaje').props.value).toBe('');
      expect(tarjetaDelGlobal().queryByRole('button', { name: 'Fijar porcentaje' })).toBeNull();
      await escribirYGuardar('Porcentaje', '15');

      await waitFor(() => expect(tarjetaDelGlobal().getByText('15.00 %')).toBeOnTheScreen());
      expect(cambiosMandados(servidor())).toEqual([
        { metodo: 'PUT', ruta: `${RUTA_DE_LAS_COMISIONES}/global`, cuerpo: { porcentaje: '15' } },
      ]);
      expect(tarjetaDelGlobal().getByText('Vigente desde 03/12/2026 18:45 UTC')).toBeOnTheScreen();
      expect(textosDe(DE_TORREON)).toContain('Sin porcentaje propio · le aplica el global: 15.00 %');
      // La de propio sigue con el suyo: el propio prevalece sobre el global.
      expect(textosDe(DURANGO_CENTRO)).toContain('Propio: 7.25 % · le aplica el propio');
      // El formulario se cierra y la pantalla no vuelve a consultar: la respuesta ya trae las comisiones nuevas.
      expect(screen.queryByLabelText('Porcentaje')).toBeNull();
      expect(tarjetaDelGlobal().getByRole('button', { name: 'Fijar porcentaje' })).toBeOnTheScreen();
      expect(consultas(servidor())).toBe(1);
      expect(listasPedidas()).toHaveLength(1);
      expect(comisiones().guardadas.global).toEqual({ porcentaje: '15.00', vigente_desde: AHORA });
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) sin global, fijarlo lo pone y a la lavandería sin propio le empieza a aplicar',
    async (plataforma) => {
      guardarEnElServidor(SIN_GLOBAL);
      await abrirLasComisiones(plataforma);

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
      await escribirYGuardar('Porcentaje', '10.5');

      await waitFor(() => expect(tarjetaDelGlobal().getByText('10.50 %')).toBeOnTheScreen());
      expect(tarjetaDelGlobal().queryByText('Sin porcentaje')).toBeNull();
      expect(tarjetaDelGlobal().getByText(/^Vigente desde /)).toBeOnTheScreen();
      expect(textosDe(DE_TORREON)).toContain('Sin porcentaje propio · le aplica el global: 10.50 %');
    },
  );

  test.each(PLATAFORMAS)('administracion-app-E33 — (%s) "Cancelar" cierra el campo sin mandar nada', async (plataforma) => {
    await abrirLasComisiones(plataforma);

    await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
    await fireEvent.changeText(screen.getByLabelText('Porcentaje'), '20');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByLabelText('Porcentaje')).toBeNull();
    expect(tarjetaDelGlobal().getByText('12.50 %')).toBeOnTheScreen();
    expect(cambiosMandados(servidor())).toEqual([]);
    // Al abrirlo otra vez, empieza vacío.
    await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
    expect(screen.getByLabelText('Porcentaje').props.value).toBe('');
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) "Fijar porcentaje propio" abre en su tarjeta lo que hace y el campo vacío; al guardar, la app manda PUT comisiones/lavanderias/{id} y la lavandería pasa a su propio',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(enlace('Fijar porcentaje propio', DE_TORREON));

      expect(textosDe(DE_TORREON)).toEqual([
        DE_TORREON.nombre,
        'Plaza de prueba Torreón',
        'Le aplica a esta lavandería en lugar del global. El anterior queda como historial.',
        'Porcentaje propio',
        'Guardar',
        'Cancelar',
      ]);
      expect(screen.getByLabelText('Porcentaje propio').props.value).toBe('');
      // Un formulario a la vez: el global sigue con su botón y la otra lavandería, con sus enlaces.
      expect(tarjetaDelGlobal().getByRole('button', { name: 'Fijar porcentaje' })).toBeOnTheScreen();
      expect(enlace('Fijar porcentaje propio', DURANGO_CENTRO)).toBeOnTheScreen();

      await escribirYGuardar('Porcentaje propio', '8.5');

      await waitFor(() => expect(textosDe(DE_TORREON)).toContain('Propio: 8.50 % · le aplica el propio'));
      expect(cambiosMandados(servidor())).toEqual([
        {
          metodo: 'PUT',
          ruta: `${RUTA_DE_LAS_COMISIONES}/lavanderias/${DE_TORREON.id_publico}`,
          cuerpo: { porcentaje: '8.5' },
        },
      ]);
      expect(enlace('Quitar porcentaje propio', DE_TORREON)).toBeOnTheScreen();
      expect(screen.queryByLabelText('Porcentaje propio')).toBeNull();
      // El global no cambia.
      expect(tarjetaDelGlobal().getByText('12.50 %')).toBeOnTheScreen();
      expect(comisiones().de(DE_TORREON.id_publico).propio).toBe('8.50');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) abrir el campo de otra tarjeta cierra el que estaba abierto, sin mandar nada',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
      await fireEvent.changeText(screen.getByLabelText('Porcentaje'), '30');
      await fireEvent.press(enlace('Fijar porcentaje propio', DURANGO_CENTRO));

      expect(screen.queryByLabelText('Porcentaje')).toBeNull();
      expect(screen.getByLabelText('Porcentaje propio').props.value).toBe('');
      expect(tarjetaDelGlobal().getByRole('button', { name: 'Fijar porcentaje' })).toBeOnTheScreen();
      expect(cambiosMandados(servidor())).toEqual([]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) "Quitar porcentaje propio" pide confirmarlo con el texto del panel; al confirmar, la app manda DELETE y a la lavandería le vuelve a aplicar el global',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(enlace('Quitar porcentaje propio', DURANGO_CENTRO));

      const { titulo, texto, botones } = ultimoDialogo();
      expect(titulo).toBe('Quitar el porcentaje propio');
      expect(texto).toBe('A la lavandería le vuelve a aplicar el porcentaje global. El propio queda como historial.');
      expect(botones.map(({ text, style }) => [text, style])).toEqual([
        ['Cancelar', 'cancel'],
        ['Quitar', undefined],
      ]);
      // Hasta confirmar, nada sale.
      expect(cambiosMandados(servidor())).toEqual([]);

      await tocar(botones, 'Quitar');

      await waitFor(() =>
        expect(textosDe(DURANGO_CENTRO)).toContain('Sin porcentaje propio · le aplica el global: 12.50 %'),
      );
      expect(cambiosMandados(servidor())).toEqual([
        {
          metodo: 'DELETE',
          ruta: `${RUTA_DE_LAS_COMISIONES}/lavanderias/${DURANGO_CENTRO.id_publico}`,
          cuerpo: undefined,
        },
      ]);
      expect(screen.queryByRole('link', { name: `Quitar porcentaje propio de ${DURANGO_CENTRO.nombre}` })).toBeNull();
      expect(enlace('Fijar porcentaje propio', DURANGO_CENTRO)).toBeOnTheScreen();
      expect(consultas(servidor())).toBe(1);
      expect(listasPedidas()).toHaveLength(1);
      expect(comisiones().de(DURANGO_CENTRO.id_publico).propio).toBeNull();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) si no confirma quitar el propio, no se manda nada y sigue con el suyo',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(enlace('Quitar porcentaje propio', DURANGO_CENTRO));
      await tocar(ultimoDialogo().botones, 'Cancelar');

      expect(cambiosMandados(servidor())).toEqual([]);
      expect(textosDe(DURANGO_CENTRO)).toContain('Propio: 7.25 % · le aplica el propio');
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) si la lavandería ya no existe al quitar su propio, su tarjeta dice el mensaje del servidor',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);
      // Otra sesión la borró mientras la pantalla estaba abierta.
      comisiones().guardadas.lavanderias.splice(
        comisiones().guardadas.lavanderias.findIndex(({ id_publico }) => id_publico === DURANGO_CENTRO.id_publico),
        1,
      );

      await fireEvent.press(enlace('Quitar porcentaje propio', DURANGO_CENTRO));
      await tocar(ultimoDialogo().botones, 'Quitar');

      expect(await tarjetaDe(DURANGO_CENTRO).findByText(NO_EXISTE)).toBeOnTheScreen();
      await expect(leerToken()).resolves.toBe(TOKEN_DE_LA_ADMINISTRACION);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) con dos cambios en camino, la pantalla se queda con la respuesta del último que se mandó, aunque la del primero llegue después',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);
      // El servidor fija el porcentaje en cuanto le llega, pero su respuesta tarda.
      let soltarLaRespuesta: () => void = () => {};
      servidor().interceptar = (peticion) => {
        if (peticion.metodo !== 'PUT') {
          return undefined;
        }
        const contestada = comisiones().manejador(peticion);
        return new Promise((resolver) => {
          soltarLaRespuesta = () => resolver(contestada);
        });
      };

      await fireEvent.press(enlace('Fijar porcentaje propio', DE_TORREON));
      await escribirYGuardar('Porcentaje propio', '8.5');
      await waitFor(() => expect(cambiosMandados(servidor())).toHaveLength(1));
      // Mientras se guarda, la administración quita el propio de otra lavandería, y esa respuesta llega primero, con los
      // dos cambios.
      await fireEvent.press(enlace('Quitar porcentaje propio', DURANGO_CENTRO));
      await tocar(ultimoDialogo().botones, 'Quitar');
      await waitFor(() =>
        expect(textosDe(DURANGO_CENTRO)).toContain('Sin porcentaje propio · le aplica el global: 12.50 %'),
      );

      // Llega la respuesta del porcentaje, que no trae el propio quitado: el formulario se cierra y la pantalla no la
      // pinta.
      await act(async () => {
        soltarLaRespuesta();
      });

      await waitFor(() => expect(screen.queryByLabelText('Porcentaje propio')).toBeNull());
      expect(textosDe(DURANGO_CENTRO)).toContain('Sin porcentaje propio · le aplica el global: 12.50 %');
      expect(textosDe(DE_TORREON)).toContain('Propio: 8.50 % · le aplica el propio');
      expect(cambiosMandados(servidor()).map(({ metodo }) => metodo)).toEqual(['PUT', 'DELETE']);
      expect(comisiones().de(DE_TORREON.id_publico).propio).toBe('8.50');
      expect(comisiones().de(DURANGO_CENTRO.id_publico).propio).toBeNull();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E33 — (%s) sin conexión al guardar, el campo sigue abierto con lo escrito y el mensaje de la app',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);
      servidor().interceptar = ({ metodo }) => {
        if (metodo === 'PUT') {
          throw new TypeError('Network request failed');
        }
        return undefined;
      };

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
      await escribirYGuardar('Porcentaje', '15');

      expect(await tarjetaDelGlobal().findByText(MENSAJES.sinConexion)).toBeOnTheScreen();
      expect(screen.getByLabelText('Porcentaje').props.value).toBe('15');
      expect(tarjetaDelGlobal().getByText('12.50 %')).toBeOnTheScreen();
    },
  );
});

describe('M4: el cambio del global pide confirmación con el anterior y el nuevo', () => {
  test.each(PLATAFORMAS)(
    'M4 — (%s) al guardar el global, la app pregunta "De 12.50 % a 15 %." y, con "Cancelar", no manda nada',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
      await fireEvent.changeText(screen.getByLabelText('Porcentaje'), ' 15 ');
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));

      const { titulo, texto, botones } = ultimoDialogo();
      expect(titulo).toBe('¿Cambiar el porcentaje global?');
      expect(texto).toBe('De 12.50 % a 15 %. Aplica a toda lavandería, de cualquier plaza, que no tenga porcentaje propio.');
      expect(botones.map(({ text, style }) => [text, style])).toEqual([
        ['Cancelar', 'cancel'],
        ['Cambiar', undefined],
      ]);
      await tocar(botones, 'Cancelar');

      expect(cambiosMandados(servidor())).toEqual([]);
      expect(tarjetaDelGlobal().getByText('12.50 %')).toBeOnTheScreen();
      // El campo sigue abierto con lo escrito.
      expect(screen.getByLabelText('Porcentaje').props.value).toBe(' 15 ');
    },
  );

  test('M4 — sin global, la confirmación dice en cuánto queda', async () => {
    guardarEnElServidor(SIN_GLOBAL);
    await abrirLasComisiones('android');

    await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
    await fireEvent.changeText(screen.getByLabelText('Porcentaje'), '20');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(ultimoDialogo().texto).toBe(
      'Queda en 20 %. Aplica a toda lavandería, de cualquier plaza, que no tenga porcentaje propio.',
    );
  });

  test('M4 — el porcentaje propio no pide confirmación', async () => {
    await abrirLasComisiones('android');
    dialogo.mockClear();

    await fireEvent.press(enlace('Fijar porcentaje propio', DURANGO_CENTRO));
    await escribirYGuardar('Porcentaje propio', '8.5');

    await waitFor(() => expect(cambiosMandados(servidor())).toHaveLength(1));
    expect(dialogo).not.toHaveBeenCalled();
  });
});

describe('administracion-app-E34: un porcentaje fuera de rango', () => {
  test.each(PLATAFORMAS.flatMap((plataforma) => [[plataforma, '120'] as const, [plataforma, '-1'] as const]))(
    'administracion-app-E34 — (%s) el global %s: el servidor responde 422 con el mensaje de administracion-E13, la app lo muestra junto al campo y el global vigente no cambia',
    async (plataforma, porcentaje) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
      await escribirYGuardar('Porcentaje', porcentaje);

      const campo = within(await screen.findByTestId('campo-porcentaje'));
      expect(await campo.findByRole('alert')).toHaveTextContent(MENSAJES_DEL_PORCENTAJE.between);
      expect(screen.getByLabelText('Porcentaje').props.value).toBe(porcentaje);
      // El mensaje va solo junto al campo, no repetido arriba.
      expect(screen.getAllByText(MENSAJES_DEL_PORCENTAJE.between)).toHaveLength(1);
      // El vigente sigue a la vista, igual, y en el servidor no cambió.
      expect(tarjetaDelGlobal().getByText('12.50 %')).toBeOnTheScreen();
      expect(tarjetaDelGlobal().getByText('Vigente desde 01/12/2026 12:00 UTC')).toBeOnTheScreen();
      expect(textosDe(DE_TORREON)).toContain('Sin porcentaje propio · le aplica el global: 12.50 %');
      expect(comisiones().guardadas.global).toEqual(GLOBAL);
      expect(cambiosMandados(servidor())).toEqual([
        { metodo: 'PUT', ruta: `${RUTA_DE_LAS_COMISIONES}/global`, cuerpo: { porcentaje } },
      ]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E34 — (%s) el propio fuera de rango: el 422 va junto a su campo y, al cancelar, la lavandería sigue con el suyo',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(enlace('Fijar porcentaje propio', DURANGO_CENTRO));
      await escribirYGuardar('Porcentaje propio', '101');

      const campo = within(await screen.findByTestId('campo-porcentaje'));
      expect(await campo.findByRole('alert')).toHaveTextContent(MENSAJES_DEL_PORCENTAJE.between);
      expect(comisiones().de(DURANGO_CENTRO.id_publico).propio).toBe('7.25');

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(textosDe(DURANGO_CENTRO)).toContain('Propio: 7.25 % · le aplica el propio');
      expect(screen.queryByText(MENSAJES_DEL_PORCENTAJE.between)).toBeNull();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E34 — (%s) después del 422, con un porcentaje que vale, se guarda y el error se va',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
      await escribirYGuardar('Porcentaje', '120');
      await screen.findByText(MENSAJES_DEL_PORCENTAJE.between);

      await escribirYGuardar('Porcentaje', '100');

      await waitFor(() => expect(tarjetaDelGlobal().getByText('100.00 %')).toBeOnTheScreen());
      expect(screen.queryByText(MENSAJES_DEL_PORCENTAJE.between)).toBeNull();
      expect(screen.queryByLabelText('Porcentaje')).toBeNull();
    },
  );
});

describe('administracion-app-E81: el global en su tarjeta de cifra y primero las lavanderías sin comisión que les aplique', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E81 — (%s) sin global, el global va en una tarjeta ancha de cifra, sin "›" y sin ningún número: "Sin porcentaje", y "Fijar porcentaje" debajo',
    async (plataforma) => {
      guardarEnElServidor(SIN_GLOBAL);

      await abrirLasComisiones(plataforma);

      // Una TarjetaDeCifra ancha, que llena el renglón, con "Sin porcentaje" en el lugar de la cifra.
      expect(screen.getByTestId(TARJETA_DEL_GLOBAL)).toHaveStyle({ alignSelf: 'stretch' });
      expect(tarjetaDelGlobal().getByTestId(`${TARJETA_DEL_GLOBAL}-cabecera`)).toHaveTextContent('Porcentaje global');
      expect(tarjetaDelGlobal().getByTestId(`${TARJETA_DEL_GLOBAL}-cifra`)).toHaveTextContent('Sin porcentaje');
      expect(tarjetaDelGlobal().queryAllByText(/\d/)).toEqual([]);
      // Sin "›": no abre nada ni se toca. Se anuncia en uno solo, con su etiqueta y lo que dice.
      expect(tarjetaDelGlobal().queryByText('›')).toBeNull();
      expect(screen.queryByRole('link', { name: /Porcentaje global/ })).toBeNull();
      expect(screen.getByLabelText('Porcentaje global: Sin porcentaje')).toBeOnTheScreen();
      // "Fijar porcentaje", debajo de la cifra, dentro de la tarjeta.
      const dentro = within(screen.getByTestId(`${TARJETA_DEL_GLOBAL}-dentro`));
      expect(dentro.getByRole('button', { name: 'Fijar porcentaje' })).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E81 — (%s) con global, la tarjeta lleva su porcentaje y desde cuándo rige, y el porcentaje se fija dentro de ella',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      expect(tarjetaDelGlobal().getByTestId(`${TARJETA_DEL_GLOBAL}-cifra`)).toHaveTextContent('12.50 %');
      expect(
        screen.getByLabelText('Porcentaje global: 12.50 %. Vigente desde 01/12/2026 12:00 UTC'),
      ).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));

      // El campo, vacío, y "Guardar" y "Cancelar", dentro de la misma tarjeta, debajo de la cifra, como la imagen 29.
      const dentro = within(screen.getByTestId(`${TARJETA_DEL_GLOBAL}-dentro`));
      expect(dentro.getByLabelText('Porcentaje').props.value).toBe('');
      expect(dentro.getByRole('button', { name: 'Guardar' })).toBeOnTheScreen();
      expect(dentro.getByRole('button', { name: 'Cancelar' })).toBeOnTheScreen();
      expect(tarjetaDelGlobal().getByTestId(`${TARJETA_DEL_GLOBAL}-cifra`)).toHaveTextContent('12.50 %');
      await escribirYGuardar('Porcentaje', '15');

      await waitFor(() =>
        expect(tarjetaDelGlobal().getByTestId(`${TARJETA_DEL_GLOBAL}-cifra`)).toHaveTextContent('15.00 %'),
      );
      expect(tarjetaDelGlobal().getByText('Vigente desde 03/12/2026 18:45 UTC')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Porcentaje')).toBeNull();
      expect(tarjetaDelGlobal().getByRole('button', { name: 'Fijar porcentaje' })).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E81 — (%s) una activa sin propio y sin global, otra de baja sin propio y las demás con el suyo: arriba de "Por lavandería", "Sin comisión que les aplique" con su cuenta y la activa; la de baja sigue en "Por lavandería"',
    async (plataforma) => {
      guardarEnElServidor(UNA_SIN_COMISION);
      new LavanderiasDelServidor(servidor(), CON_SU_ESTADO);

      await abrirLasComisiones(plataforma);

      expect(gruposDeLaLista()).toEqual(['sin-comision', 'por-lavanderia']);
      // El título del grupo con su cuenta, que se anuncia como un solo encabezado.
      expect(screen.getByRole('header', { name: 'Sin comisión que les aplique: 1' })).toBeOnTheScreen();
      expect(screen.getByTestId('titulo-sin-comision-cuenta')).toHaveTextContent('1');
      expect(nombresDelGrupo('sin-comision')).toEqual([DE_TORREON.nombre]);
      expect(textosDe(DE_TORREON)).toEqual([
        DE_TORREON.nombre,
        'Plaza de prueba Torreón',
        'Sin porcentaje propio · no le aplica ninguno: falta el global',
        'Fijar porcentaje propio',
      ]);
      // Las demás, por nombre, en el orden de GET comisiones, también la de baja, aunque no le aplique ninguna.
      expect(within(screen.getByTestId('comisiones-por-lavanderia')).getByRole('header', { name: 'Por lavandería' }))
        .toBeOnTheScreen();
      expect(nombresDelGrupo('por-lavanderia')).toEqual([
        DURANGO_CENTRO.nombre,
        PENDIENTE.datos.nombre,
        DE_BAJA.datos.nombre,
        SUSPENDIDA.datos.nombre,
      ]);
      expect(textosDe({ id_publico: DE_BAJA.datos.id_publico })).toContain(
        'Sin porcentaje propio · no le aplica ninguno: falta el global',
      );
      // Una consulta de cada ruta, la de las lavanderías sin búsqueda, para que traiga todas.
      expect(consultas(servidor())).toBe(1);
      expect(listasPedidas()).toEqual([`GET ${RUTA_DE_LAS_LAVANDERIAS}`]);
      // La comisión de los repartidores sigue al final.
      expect(screen.getByTestId('comision-de-los-repartidores')).toBeOnTheScreen();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E81 — (%s) la pendiente y la suspendida sin propio también van en el grupo; la de baja, nunca',
    async (plataforma) => {
      guardarEnElServidor({
        global: null,
        lavanderias: CON_SU_ESTADO.map((lavanderia) => conPropio(lavanderia, null)),
      });
      new LavanderiasDelServidor(servidor(), CON_SU_ESTADO);

      await abrirLasComisiones(plataforma);

      expect(screen.getByRole('header', { name: 'Sin comisión que les aplique: 4' })).toBeOnTheScreen();
      expect(nombresDelGrupo('sin-comision')).toEqual([
        DE_TORREON.nombre,
        DURANGO_CENTRO.nombre,
        PENDIENTE.datos.nombre,
        SUSPENDIDA.datos.nombre,
      ]);
      expect(nombresDelGrupo('por-lavanderia')).toEqual([DE_BAJA.datos.nombre]);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E81 — (%s) al fijarle un propio a la del grupo pasa a "Por lavandería" y el grupo se va; al quitárselo, con su confirmación, vuelve, sin otra consulta',
    async (plataforma) => {
      guardarEnElServidor(UNA_SIN_COMISION);
      new LavanderiasDelServidor(servidor(), CON_SU_ESTADO);
      await abrirLasComisiones(plataforma);

      await fireEvent.press(enlace('Fijar porcentaje propio', DE_TORREON));
      await escribirYGuardar('Porcentaje propio', '8.5');

      await waitFor(() => expect(textosDe(DE_TORREON)).toContain('Propio: 8.50 % · le aplica el propio'));
      expect(screen.queryByTestId('comisiones-sin-comision')).toBeNull();
      expect(screen.queryByRole('header', { name: /^Sin comisión que les aplique/ })).toBeNull();
      expect(nombresDelGrupo('por-lavanderia')).toEqual([
        DE_TORREON.nombre,
        DURANGO_CENTRO.nombre,
        PENDIENTE.datos.nombre,
        DE_BAJA.datos.nombre,
        SUSPENDIDA.datos.nombre,
      ]);

      await fireEvent.press(enlace('Quitar porcentaje propio', DE_TORREON));
      const { titulo, botones } = ultimoDialogo();
      expect(titulo).toBe('Quitar el porcentaje propio');
      await tocar(botones, 'Quitar');

      await waitFor(() => expect(nombresDelGrupo('sin-comision')).toEqual([DE_TORREON.nombre]));
      expect(screen.getByRole('header', { name: 'Sin comisión que les aplique: 1' })).toBeOnTheScreen();
      expect(cambiosMandados(servidor()).map(({ metodo }) => metodo)).toEqual(['PUT', 'DELETE']);
      // Cada acción responde las comisiones; el estado de cada lavandería es el que ya llegó.
      expect(consultas(servidor())).toBe(1);
      expect(listasPedidas()).toHaveLength(1);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E81 — (%s) si GET lavanderias falla, la pantalla va sin ese grupo, con todas en "Por lavandería", por nombre',
    async (plataforma) => {
      guardarEnElServidor(UNA_SIN_COMISION);
      new LavanderiasDelServidor(servidor(), CON_SU_ESTADO);
      servidor().interceptar = ({ ruta }) => {
        if (ruta === RUTA_DE_LAS_LAVANDERIAS) {
          throw new TypeError('Network request failed');
        }
        return undefined;
      };

      await abrirLasComisiones(plataforma);

      expect(gruposDeLaLista()).toEqual(['por-lavanderia']);
      expect(screen.queryByRole('header', { name: /^Sin comisión que les aplique/ })).toBeNull();
      expect(nombresDelGrupo('por-lavanderia')).toEqual([
        DE_TORREON.nombre,
        DURANGO_CENTRO.nombre,
        PENDIENTE.datos.nombre,
        DE_BAJA.datos.nombre,
        SUSPENDIDA.datos.nombre,
      ]);
      // Lo demás sigue: el global y lo que le aplica a cada una, sin ningún mensaje de error.
      expect(tarjetaDelGlobal().getByText('Sin porcentaje')).toBeOnTheScreen();
      expect(textosDe(DE_TORREON)).toContain('Sin porcentaje propio · no le aplica ninguno: falta el global');
      expect(screen.queryByText(MENSAJES.sinConexion)).toBeNull();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E81 — (%s) si GET lavanderias llega después de las comisiones, la pantalla sigue cargando hasta que llega y sale de una vez con el grupo',
    async (plataforma) => {
      guardarEnElServidor(UNA_SIN_COMISION);
      new LavanderiasDelServidor(servidor(), CON_SU_ESTADO);
      // El servidor contesta la lista de las lavanderías como siempre, pero su respuesta espera hasta que la prueba la
      // suelta; las comisiones llegan en cuanto se piden.
      let soltar: () => void = () => undefined;
      const espera = new Promise<void>((resolver) => {
        soltar = resolver;
      });
      const comoElServidor = servidor().fetch.getMockImplementation() as (
        url: string,
        opciones?: RequestInit,
      ) => Promise<unknown>;
      servidor().fetch.mockImplementation(async (url: string, opciones?: RequestInit) => {
        if (url.endsWith(RUTA_DE_LAS_LAVANDERIAS)) {
          await espera;
        }
        return comoElServidor(url, opciones);
      });

      await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LAS_COMISIONES);
      await waitFor(() => expect(consultas(servidor())).toBe(1));
      await waitFor(() => expect(listasPedidas()).toHaveLength(1));
      // Las comisiones ya llegaron a la app: su respuesta está resuelta y la app tuvo tiempo de leerla (los relojes de
      // expo-router en pruebas son falsos).
      const deLasComisiones = servidor().fetch.mock.calls.findIndex(([url]: [string]) =>
        url.endsWith(RUTA_DE_LAS_COMISIONES),
      );
      await act(async () => {
        await servidor().fetch.mock.results[deLasComisiones].value;
        await jest.advanceTimersByTimeAsync(0);
      });

      // Mientras la otra no llega, ni el global ni ninguna lavandería: solo "Cargando las comisiones…".
      expect(screen.getByText('Cargando las comisiones…')).toBeOnTheScreen();
      expect(screen.queryByTestId(TARJETA_DEL_GLOBAL)).toBeNull();
      expect(screen.queryAllByTestId(/^comision-[0-9a-z]{26}$/)).toEqual([]);

      await act(async () => {
        soltar();
      });

      // Al llegar, la primera vez que se pinta ya va con el grupo: ninguna lavandería cambia de lugar.
      expect(await screen.findByTestId(TARJETA_DEL_GLOBAL)).toBeOnTheScreen();
      expect(gruposDeLaLista()).toEqual(['sin-comision', 'por-lavanderia']);
      expect(nombresDelGrupo('sin-comision')).toEqual([DE_TORREON.nombre]);
      expect(screen.getByRole('header', { name: 'Sin comisión que les aplique: 1' })).toBeOnTheScreen();
      expect(screen.queryByText('Cargando las comisiones…')).toBeNull();
      expect(consultas(servidor())).toBe(1);
      expect(listasPedidas()).toHaveLength(1);
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E81 — (%s) si todas van en el grupo, no queda ninguna en "Por lavandería" y ese título no sale',
    async (plataforma) => {
      guardarEnElServidor({ global: null, lavanderias: [conPropio(ACTIVA_SIN_PROPIO, null)] });
      new LavanderiasDelServidor(servidor(), [ACTIVA_SIN_PROPIO]);

      await abrirLasComisiones(plataforma);

      expect(gruposDeLaLista()).toEqual(['sin-comision']);
      expect(nombresDelGrupo('sin-comision')).toEqual([DE_TORREON.nombre]);
      expect(screen.queryByRole('header', { name: 'Por lavandería' })).toBeNull();
      expect(screen.queryByText('No hay lavanderías.')).toBeNull();
    },
  );
});

describe('administracion-app-E35 (bloqueado por DD-019): la comisión de los socios repartidores solo tiene su lugar', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E35 — (%s) al final de la pantalla, en ámbar, "Todavía no está definido", sin cifra ni botón',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);

      const espera = within(screen.getByTestId('comision-de-los-repartidores'));
      expect(espera.getAllByText(/.+/).map((texto) => texto.props.children)).toEqual([
        'Comisión de los socios repartidores',
        'Todavía no está definido',
      ]);
      expect(espera.queryAllByRole('button')).toEqual([]);
      expect(espera.queryAllByRole('link')).toEqual([]);
      expect(espera.queryAllByText(/%/)).toEqual([]);
    },
  );
});

describe('administracion-app-E05: la sesión vence o se revoca en la pantalla de comisiones', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) con un 401 al pedir las comisiones, la app borra la sesión del teléfono y abre el inicio de sesión',
    async (plataforma) => {
      // El token se revoca entre la consulta de la cuenta y la de las comisiones.
      servidor().interceptar = ({ ruta }) =>
        ruta === RUTA_DE_LAS_COMISIONES ? respuesta(401, { message: 'Unauthenticated.' }) : undefined;

      await abrirLaAppConLaAdministracion(plataforma, RUTA_DE_LAS_COMISIONES);

      await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
      expect(await screen.findByLabelText('Contraseña')).toBeOnTheScreen();
      await expect(leerToken()).resolves.toBeNull();
      await expect(leerRol()).resolves.toBeNull();
    },
  );

  test.each(PLATAFORMAS)(
    'administracion-app-E05 — (%s) con el token vencido al guardar un porcentaje, la app borra la sesión y abre el inicio de sesión, sin cambiar nada',
    async (plataforma) => {
      await abrirLasComisiones(plataforma);
      servidor().vencerLaSesion();

      await fireEvent.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));
      await escribirYGuardar('Porcentaje', '15');

      await waitFor(() => expect(screen).toHavePathname('/inicio-de-sesion'));
      expect(await screen.findByLabelText('Contraseña')).toBeOnTheScreen();
      await expect(leerToken()).resolves.toBeNull();
      expect(comisiones().guardadas.global).toEqual(GLOBAL);
      // "Atrás" ya no vuelve a la pantalla del módulo.
      expect(screen.queryByTestId(TARJETA_DEL_GLOBAL)).toBeNull();
    },
  );
});

