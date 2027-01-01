// Spec: openspec/changes/base-tecnica/specs/base/spec.md, escenarios base-E14 y base-E15 (C-362; ADR-0013, adenda
// del 2026-12-29): la luz de fondo, el panel translúcido, el regreso sobre una foto, el botón principal con relieve y la
// barra inferior que flota. Cada color y cada medida sale de theme.ts: las pruebas comparan contra el tema.
import { render, screen, userEvent, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { StyleSheet, Text } from 'react-native';

import { Ambiente } from '../../src/piezas/Ambiente';
import { BarraInferior } from '../../src/piezas/BarraInferior';
import { Boton } from '../../src/piezas/Boton';
import { CampoDeTexto } from '../../src/piezas/CampoDeTexto';
import { Encabezado } from '../../src/piezas/Encabezado';
import { Panel } from '../../src/piezas/Panel';
import { Pantalla } from '../../src/piezas/Pantalla';
import { letra } from '../../src/tema/letra';
import { tema } from '../../src/tema/theme';

jest.setTimeout(60_000);

const { accesibilidad, alto, color, degradado, elevacion, espaciado, radio } = tema;
const OCULTOS = { includeHiddenElements: true };

function estiloPlano(elemento: { props: { style?: unknown } }): Record<string, unknown> {
  return (StyleSheet.flatten(elemento.props.style as never) ?? {}) as Record<string, unknown>;
}

describe('base-E14: la luz de fondo y el panel', () => {
  test('base-E14 — la luz lleva los azules de la marca, cubre toda la pantalla, no recibe toques y no la lee el lector', async () => {
    await render(<Ambiente />);

    expect(screen.queryByTestId('luz')).not.toBeOnTheScreen();
    const luz = screen.getByTestId('luz', OCULTOS);
    expect(luz.props.pointerEvents ?? estiloPlano(luz).pointerEvents).toBe('none');
    expect(luz).toHaveStyle({ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 });
    expect(estiloPlano(luz).backgroundImage).toContain('radial-gradient');
    expect(estiloPlano(luz).backgroundImage).toContain(color.semantico.ilustracion_fondo);
  });

  test('base-E14 — con el tono de un estado, la luz toma su color', async () => {
    await render(<Ambiente tono={color.pedido.en_proceso} />);

    expect(estiloPlano(screen.getByTestId('luz', OCULTOS)).backgroundImage).toContain(color.pedido.en_proceso);
  });

  test('base-E14 — el panel es translúcido, con su orilla, su sombra y la esquina grande', async () => {
    await render(
      <Panel testID="panel-de-prueba">
        <Text>Contenido</Text>
      </Panel>,
    );

    expect(screen.getByTestId('panel-de-prueba')).toHaveStyle({
      backgroundColor: color.translucido.panel,
      borderColor: color.translucido.borde,
      borderRadius: radio.panel,
      boxShadow: elevacion.panel,
      padding: espaciado[5],
    });
  });

  test('base-E14 — la pantalla pone su fondo detrás de todo; la que llega hasta arriba no deja el margen de la hora', async () => {
    await render(
      <Pantalla testID="pantalla" hastaArriba fondo={<Ambiente />}>
        <Text>Contenido</Text>
      </Pantalla>,
    );

    // El fondo cubre la pantalla completa, hasta debajo de la barra del sistema, y es lo primero: lo demás va encima.
    const detras = screen.getByTestId('pantalla').children[0] as ReturnType<typeof screen.getByTestId>;
    expect(detras).toHaveStyle({ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 });
    expect(within(detras).getByTestId('luz', OCULTOS)).toBeTruthy();
    expect(screen.getByTestId('pantalla').props.edges).not.toMatchObject({ top: 'additive' });
    // Detrás de la hora y la batería va un velo, para que se lean encima de una foto o del mapa.
    expect(estiloPlano(screen.getByTestId('velo', OCULTOS)).backgroundImage).toContain(color.translucido.velo);
  });

  test('base-E14 — el encabezado sobre la luz no lleva la superficie, y el regreso va en su propia píldora con "Atrás"', async () => {
    const alRegresar = jest.fn();
    const usuario = userEvent.setup();
    await render(<Encabezado titulo="Tu pedido" alRegresar={alRegresar} />);

    expect(estiloPlano(screen.getByTestId('encabezado')).backgroundColor).toBeUndefined();
    const regresar = screen.getByRole('button', { name: 'Atrás' });
    // Opaca: donde flota sobre el contenido, lo que pasa por debajo no se le encima a la palabra.
    expect(regresar).toHaveStyle({ backgroundColor: color.semantico.superficie, borderRadius: radio.pildora });
    expect(estiloPlano(regresar).minHeight).toBeGreaterThanOrEqual(accesibilidad.area_tactil_minima_dp);
    expect(screen.getByText('Atrás', OCULTOS)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Tu pedido' })).toBeOnTheScreen();
    await usuario.press(regresar);
    expect(alRegresar).toHaveBeenCalledTimes(1);
  });

  test('base-E14 — sin título, el encabezado lleva solo el regreso: el nombre lo dice la pantalla', async () => {
    await render(<Encabezado alRegresar={() => {}} />);

    expect(screen.queryByRole('header')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Atrás' })).toBeOnTheScreen();
  });

  test('base-E14 — el botón principal lleva el relieve y su sombra; apagado, no', async () => {
    await render(
      <>
        <Boton onPress={() => {}}>Pedir</Boton>
        <Boton onPress={() => {}} deshabilitado>
          Falta algo
        </Boton>
        <Boton onPress={() => {}} variante="secundario">
          Otra cosa
        </Boton>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Pedir' })).toHaveStyle({
      backgroundColor: color.semantico.accion,
      backgroundImage: degradado.accion,
      boxShadow: elevacion.accion,
      minHeight: alto.boton_principal,
    });
    for (const nombre of ['Falta algo', 'Otra cosa']) {
      const estilo = estiloPlano(screen.getByRole('button', { name: nombre }));
      expect(estilo.backgroundImage).toBeUndefined();
      expect(estilo.boxShadow).toBeUndefined();
    }
  });

  test('base-E14 — los campos llevan la esquina suave', async () => {
    await render(<CampoDeTexto nombre="correo" etiqueta="Correo" valor="" alCambiar={() => {}} />);

    expect(screen.getByLabelText('Correo')).toHaveStyle({ borderRadius: radio.mayor });
  });
});

describe('base-E15: la barra inferior flota sobre el contenido', () => {
  function abrir(actual: 'inicio' | 'pedidos', enSuPantalla?: boolean) {
    const ConBarra = () => (
      <Pantalla desplazable barra={<BarraInferior actual={actual} enSuPantalla={enSuPantalla} />}>
        <Text>Contenido</Text>
      </Pantalla>
    );
    const Otra = () => <Text>Otra pantalla</Text>;
    return renderRouter({ index: ConBarra, pedidos: Otra, inicio: Otra, ayuda: Otra, perfil: Otra }, { initialUrl: '/' });
  }

  test('base-E15 — es una píldora con su sombra, y la elegida lleva su ícono en una marca con el azul claro', async () => {
    await abrir('inicio');

    expect(screen.getByTestId('barra-flotante')).toHaveStyle({
      backgroundColor: color.translucido.panel,
      borderRadius: radio.pildora,
      boxShadow: elevacion.panel,
      minHeight: alto.barra_inferior,
    });
    expect(screen.getByTestId('marca-inicio', OCULTOS)).toHaveStyle({ backgroundColor: color.semantico.ilustracion_fondo });
    expect(estiloPlano(screen.getByTestId('marca-pedidos', OCULTOS)).backgroundColor).toBeUndefined();
    // La elegida también se distingue por su color y su letra fuerte.
    expect(screen.getByText('Inicio')).toHaveStyle({ color: color.semantico.accion_hover, ...letra('cuerpo', 'fuerte') });
    expect(screen.getByText('Pedidos')).toHaveStyle({ color: color.semantico.texto_suave, ...letra('cuerpo', 'regular') });
    for (const nombre of ['Inicio', 'Mis pedidos', 'Ayuda', 'Mi perfil']) {
      expect(estiloPlano(screen.getByRole('link', { name: nombre })).minHeight).toBeGreaterThanOrEqual(
        accesibilidad.area_tactil_minima_dp,
      );
    }
  });

  test('base-E15 — el contenido deja libre el alto de la barra, para que nada se quede debajo de ella', async () => {
    await abrir('inicio');

    expect(estiloPlano(screen.getByTestId('contenido')).paddingBottom).toBeGreaterThan(espaciado[5]);
  });

  test('base-E15 — el contenido se desvanece detrás de la barra, hasta el color del fondo', async () => {
    await abrir('inicio');

    const desvanecido = estiloPlano(screen.getByTestId('desvanecido', OCULTOS)).backgroundImage as unknown as string;
    expect(desvanecido).toContain(`${color.semantico.fondo}00 0%`);
    expect(desvanecido).toContain(`${color.semantico.fondo} 60%`);
  });

  test('base-E15 — en una pantalla de adentro, como "Tu pedido", la elegida sí abre su pantalla', async () => {
    const usuario = userEvent.setup();
    await abrir('pedidos', false);

    const pedidos = screen.getByRole('link', { name: 'Mis pedidos' });
    expect(pedidos).toBeSelected();
    await usuario.press(pedidos);

    expect(screen).toHavePathname('/pedidos');
  });
});
