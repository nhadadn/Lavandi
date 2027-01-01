// Spec: openspec/changes/alta-de-lavanderias/specs/alta-lavanderias/spec.md, alta-lavanderias-E42 y E43 (C-358). La
// dirección del negocio (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1: "dirección") se escribe con la misma
// ayuda que la del pedido: sugerencias mientras se escribe la calle, y con el código postal, sus colonias para elegir y
// su municipio puesto. En el registro y en el perfil y horarios del socio.
//
// Se abre la app real, con el servidor simulado (__tests__/apoyo/lavanderia.ts). renderRouter usa los relojes falsos de
// Jest: la espera entre teclas avanza sola mientras se espera la lista.
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import {
  abrirLaAppConSesion,
  PLATAFORMAS,
  respuesta,
  usarElServidorDeLaLavanderia,
  type Plataforma,
} from '../apoyo/lavanderia';

jest.setTimeout(60_000);

const servidor = usarElServidorDeLaLavanderia('alta-direccion-asistida');

const EN_TORREON = {
  id_lugar: 'W1',
  principal: 'Avenida de prueba',
  secundario: 'Colonia de Torreón, Torreón, 27000',
  senas: {
    calle: 'Avenida de prueba',
    numero_exterior: null,
    colonia: 'Colonia de Torreón',
    codigo_postal: '27000',
    municipio: { codigo: '05035', nombre: 'Torreón', estado: { codigo: '05', nombre: 'Coahuila de Zaragoza' } },
    latitud: 25.5428,
    longitud: -103.4068,
    fuente: 'openstreetmap',
  },
};

async function abrirElRegistro(plataforma: Plataforma) {
  servidor().lavanderias = [];
  await abrirLaAppConSesion(plataforma);
  await screen.findByRole('header', { name: 'Registrar lavandería' });
  await waitFor(() => expect(municipio()).toBeEnabled());
}

async function abrirElPerfil() {
  await abrirLaAppConSesion('android');
  await fireEvent.press(await screen.findByRole('link', { name: 'Perfil y horarios' }));
  await screen.findByDisplayValue('Lavandería de prueba del socio');
  await waitFor(() => expect(municipio()).toBeEnabled());
}

async function escribir(etiqueta: string, texto: string) {
  await fireEvent.changeText(screen.getByLabelText(etiqueta), texto);
}

const municipio = () => screen.getByRole('button', { name: 'Municipio' });
const colonia = () => screen.getByRole('button', { name: 'Colonia' });

async function elegirColonia(nombre: string) {
  await fireEvent.press(colonia());
  await fireEvent.press(within(screen.getByTestId('hoja-direccion.colonia')).getByRole('radio', { name: nombre }));
}

/** Escribe la calle y toca la primera sugerencia. */
async function elegirLaSugerencia() {
  await escribir('Calle', 'Avenida de pru');
  const lista = await screen.findByTestId('sugerencias-de-la-calle', {}, { timeout: 3000 });
  await fireEvent.press(within(lista).getAllByRole('button')[0]);
}

/** Las direcciones que la app mandó, en el registro o al editar. */
function direccionesEnviadas() {
  return servidor()
    .envios()
    .map(({ cuerpo }) => (cuerpo as { direccion?: unknown }).direccion);
}

async function tocar(boton: string) {
  await fireEvent.press(within(screen.getByTestId('acciones')).getByRole('button', { name: boton }));
}

describe('alta-lavanderias-E42: sugerencias mientras se escribe la calle del negocio', () => {
  test.each(PLATAFORMAS)(
    'alta-lavanderias-E42 — (%s) elegir una llena la calle, la colonia, el código postal y el municipio, y el registro los manda sin el lugar elegido',
    async (plataforma) => {
      servidor().sugerencias = [EN_TORREON];
      await abrirElRegistro(plataforma);

      await escribir('Calle', 'Avenida de pru');
      const lista = await screen.findByTestId('sugerencias-de-la-calle', {}, { timeout: 3000 });
      expect(within(lista).getByText('© colaboradores de OpenStreetMap')).toBeOnTheScreen();
      await fireEvent.press(
        within(lista).getByRole('button', { name: 'Avenida de prueba, Colonia de Torreón, Torreón, 27000' }),
      );

      expect(await screen.findByDisplayValue('Colonia de Torreón')).toBeOnTheScreen();
      expect(screen.getByLabelText('Calle')).toHaveDisplayValue('Avenida de prueba');
      expect(screen.getByLabelText('Código postal')).toHaveDisplayValue('27000');
      expect(municipio()).toHaveAccessibilityValue({ text: 'Torreón, Coahuila de Zaragoza' });
      expect(screen.queryByTestId('sugerencias-de-la-calle')).not.toBeOnTheScreen();
      expect(screen.getByText('Llenamos lo que encontramos; revísalo.')).toBeOnTheScreen();

      await escribir('Número', '50');
      await tocar('Enviar registro');
      await waitFor(() => expect(direccionesEnviadas()).toHaveLength(1));
      expect(direccionesEnviadas()[0]).toEqual({
        calle: 'Avenida de prueba',
        numero: '50',
        colonia: 'Colonia de Torreón',
        codigo_postal: '27000',
        municipio: '05035',
      });
    },
  );

  test('alta-lavanderias-E42 — en el perfil, la sugerencia reemplaza la dirección guardada, con su número si lo trae, y se puede corregir', async () => {
    servidor().sugerencias = [{ ...EN_TORREON, senas: { ...EN_TORREON.senas, numero_exterior: '300' } }];
    await abrirElPerfil();

    await elegirLaSugerencia();

    expect(await screen.findByDisplayValue('Colonia de Torreón')).toBeOnTheScreen();
    expect(screen.getByLabelText('Número')).toHaveDisplayValue('300');
    await escribir('Número', '302');
    await tocar('Guardar cambios');
    await waitFor(() => expect(direccionesEnviadas()).toHaveLength(1));
    expect(direccionesEnviadas()[0]).toEqual({
      calle: 'Avenida de prueba',
      numero: '302',
      colonia: 'Colonia de Torreón',
      codigo_postal: '27000',
      municipio: '05035',
    });
  });

  test('alta-lavanderias-E42 — en el perfil, si las señas de la elegida no llegan, no queda nada de la dirección anterior', async () => {
    servidor().sugerencias = [EN_TORREON];
    await abrirElPerfil();
    servidor().interceptar = ({ ruta }) =>
      ruta.startsWith('/direcciones/sugerencias/elegida') ? respuesta(429, { message: 'Demasiados intentos.' }) : undefined;

    await elegirLaSugerencia();

    await waitFor(() => expect(screen.getByLabelText('Calle')).toHaveDisplayValue('Avenida de prueba'));
    for (const etiqueta of ['Número', 'Código postal', 'Colonia']) {
      expect(screen.getByLabelText(etiqueta)).toHaveDisplayValue('');
    }
    expect(municipio()).toHaveAccessibilityValue({ text: 'Elige el municipio' });
  });

  test('alta-lavanderias-E42 — sin servicio de sugerencias, la calle se escribe como siempre', async () => {
    await abrirElRegistro('android');
    servidor().interceptar = ({ ruta }) =>
      ruta.startsWith('/direcciones/sugerencias?')
        ? respuesta(200, { activo: false, fuente: null, sugerencias: [] })
        : undefined;

    await escribir('Calle', 'Calle escrita');
    await escribir('Código postal', '27000');
    await waitFor(() => expect(municipio()).toHaveAccessibilityValue({ text: 'Torreón, Coahuila de Zaragoza' }));

    expect(screen.queryByTestId('sugerencias-de-la-calle')).not.toBeOnTheScreen();
    expect(screen.getByLabelText('Calle')).toHaveDisplayValue('Calle escrita');
  });
});

describe('alta-lavanderias-E43: el código postal del negocio da sus colonias y su municipio', () => {
  test.each(PLATAFORMAS)(
    'alta-lavanderias-E43 — (%s) con los cinco números, el municipio se pone solo y la colonia se elige de la lista',
    async (plataforma) => {
      await abrirElRegistro(plataforma);

      await escribir('Código postal', '34000');

      await waitFor(() => expect(municipio()).toHaveAccessibilityValue({ text: 'Durango, Durango' }));
      await elegirColonia('Zona Centro, Colonia');
      expect(colonia()).toHaveAccessibilityValue({ text: 'Zona Centro' });

      // Otro código postal cambia el municipio y quita la colonia, que era del anterior.
      await escribir('Código postal', '27000');
      await waitFor(() => expect(municipio()).toHaveAccessibilityValue({ text: 'Torreón, Coahuila de Zaragoza' }));
      expect(colonia()).toHaveAccessibilityValue({ text: 'Elige tu colonia' });
    },
  );

  test('alta-lavanderias-E43 — si su colonia no aparece, o el código postal no está en el catálogo, la escribe', async () => {
    await abrirElRegistro('android');
    await escribir('Código postal', '34000');
    await waitFor(() => expect(colonia()).toBeOnTheScreen());
    await fireEvent.press(colonia());
    await fireEvent.press(
      within(screen.getByTestId('hoja-direccion.colonia')).getByRole('button', { name: 'No aparece mi colonia' }),
    );
    await escribir('Colonia', 'Colonia escrita');
    expect(screen.getByLabelText('Colonia')).toHaveDisplayValue('Colonia escrita');

    await escribir('Código postal', '99999');

    expect(await screen.findByText('No encontramos colonias con ese código postal. Escríbela.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Colonia')).toHaveDisplayValue('Colonia escrita');
    // El municipio era del código postal anterior.
    expect(municipio()).toHaveAccessibilityValue({ text: 'Elige el municipio' });
  });

  test('alta-lavanderias-E43 — en el perfil, abrirlo no cambia la dirección guardada; otro código postal cambia el municipio y quita la colonia', async () => {
    await abrirElPerfil();
    // La colonia guardada se ve escrita, con su lista aparte.
    expect(await screen.findByRole('link', { name: 'Elegir de la lista de colonias' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Colonia')).toHaveDisplayValue('Centro');
    expect(municipio()).toHaveAccessibilityValue({ text: 'Durango, Durango' });

    await escribir('Código postal', '27000');
    await waitFor(() => expect(municipio()).toHaveAccessibilityValue({ text: 'Torreón, Coahuila de Zaragoza' }));
    await elegirColonia('Colonia de Torreón, Colonia');
    await tocar('Guardar cambios');

    await waitFor(() => expect(direccionesEnviadas()).toHaveLength(1));
    expect(direccionesEnviadas()[0]).toMatchObject({
      codigo_postal: '27000',
      colonia: 'Colonia de Torreón',
      municipio: '05035',
    });
  });
});
