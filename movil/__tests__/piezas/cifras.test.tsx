// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, administracion-app-E64, E70,
// E71, E72, E77 y E81 (tarea 24.2). Las piezas de cifra del tablero de la administración y de las pantallas que toman su
// lenguaje (design.md del cambio, sección 5, "Las piezas nuevas"), con la forma de la Propuesta 7 de la administración
// (C-249; P7-01 a P7-05 y la tarjeta de la ficha de P7-07):
// - TarjetaDeCifra: etiqueta (con "›" si abre algo), cifra grande y detalle; dos anchos, media y ancha; cuatro estados:
//   con cifra, cargando, error y cifra vieja;
// - ComparacionDePeriodos: dos barras con su periodo y su cifra; la del periodo en curso, solo con el borde; en cero,
//   su raya;
// - Esqueleto: bloques del color hundido, sin animación, con su texto para el lector de pantalla.
//
// Estos escenarios los cumplen del todo el tablero (tareas 24.12 a 24.15), la ficha de la lavandería (24.7) y Comisiones
// (24.11), con las cifras del servidor: aquí se prueban las piezas, con datos de la prueba. Ninguna pieza trae cifras ni
// textos de pantalla propios. Cada color y cada medida sale de theme.ts (ADR-0013): las pruebas comparan contra el tema,
// no contra números.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { fireEvent, render, screen, userEvent, within } from '@testing-library/react-native';
import { Animated, StyleSheet, Text } from 'react-native';

import { MarcaPorConfirmar } from '../../src/administracion/MarcaPorConfirmar';
import { Boton } from '../../src/piezas/Boton';
import { ComparacionDePeriodos, type PeriodoComparado } from '../../src/piezas/ComparacionDePeriodos';
import { Esqueleto } from '../../src/piezas/Esqueleto';
import { InsigniaDeEstado } from '../../src/piezas/InsigniaDeEstado';
import { ALTO_DE_LA_CABECERA, ALTO_MINIMO_DE_LA_TARJETA, TarjetaDeCifra } from '../../src/piezas/TarjetaDeCifra';
import { letra } from '../../src/tema/letra';
import { tema } from '../../src/tema/theme';

// La primera pulsación con userEvent tarda más mientras Jest prepara el entorno.
jest.setTimeout(30_000);

const { accesibilidad, color, espaciado, grosor, radio, tipografia } = tema;

// El testID de la comparación cuando la pantalla no le da otro: el de cada parte lleva el suyo delante.
const COMPARACION = 'comparacion-de-periodos';

afterEach(() => {
  jest.restoreAllMocks();
});

function estiloPlano(elemento: { props: { style?: unknown } }) {
  return StyleSheet.flatten(elemento.props.style as never) ?? {};
}

// El orden de las partes sin depender de medidas: recorre el árbol de arriba abajo, junta los textos y los testID (como
// "#testID") y devuelve las marcas que aparecen en ese orden, hasta la primera que falta o que llega antes de tiempo.
// Vive en cada archivo: aquí, todo lo que está en __tests__/ se corre como test.
interface Nodo {
  props: Record<string, unknown>;
  children: readonly (Nodo | string)[];
}

function enOrden(marcas: readonly string[]): string[] {
  const partes: string[] = [];
  const visitar = (nodo: Nodo | string) => {
    if (typeof nodo === 'string') {
      partes.push(nodo);
      return;
    }
    if (typeof nodo.props.testID === 'string') {
      partes.push(`#${nodo.props.testID}`);
    }
    nodo.children.forEach(visitar);
  };
  visitar(screen.container as unknown as Nodo);

  const encontradas: string[] = [];
  let desde = 0;
  for (const marca of marcas) {
    const indice = partes.indexOf(marca, desde);
    if (indice < 0) {
      break;
    }
    encontradas.push(marca);
    desde = indice + 1;
  }
  return encontradas;
}

// Todos los textos de la pantalla, en orden, también los que no se leen.
function textos(): string[] {
  const partes: string[] = [];
  const visitar = (nodo: Nodo | string) => {
    if (typeof nodo === 'string') {
      partes.push(nodo);
      return;
    }
    nodo.children.forEach(visitar);
  };
  visitar(screen.container as unknown as Nodo);
  return partes;
}

// El largo de una barra, en su porcentaje: el de su width: '…%'.
function porcentaje(elemento: { props: { style?: unknown } }): number {
  const ancho = estiloPlano(elemento).width;
  expect(ancho).toMatch(/^[\d.]+%$/);
  return parseFloat(ancho as string);
}

// Los dos meses de E64: el en curso, sin relleno; el anterior, lleno. Cada cifra llega ya escrita.
const NOVIEMBRE: PeriodoComparado = {
  etiqueta: 'nov.',
  etiquetaCompleta: 'noviembre 2026, hasta hoy',
  valor: 31,
  texto: '31',
};
const OCTUBRE: PeriodoComparado = { etiqueta: 'oct.', etiquetaCompleta: 'octubre 2026', valor: 24, texto: '24' };

const PEDIDOS_ACTIVOS = {
  etiqueta: 'Pedidos activos',
  cifra: '9',
  detalle: 'Ahora, en todas las plazas',
  pie: 'Se pone al día cada 30 s',
} as const;

describe('administracion-app-E64 (tarea 24.2): la tarjeta de cifra, con su cifra', () => {
  test('administracion-app-E64 — la media: la etiqueta con "›", la cifra grande, el detalle y el pie, en ese orden', async () => {
    await render(
      <TarjetaDeCifra {...PEDIDOS_ACTIVOS} abre={{ destino: 'Abre el monitoreo', alTocar: () => {} }} />,
    );

    expect(
      enOrden([
        'Pedidos activos',
        '›',
        '#tarjeta-de-cifra-cifra',
        '9',
        'Ahora, en todas las plazas',
        'Se pone al día cada 30 s',
      ]),
    ).toEqual([
      'Pedidos activos',
      '›',
      '#tarjeta-de-cifra-cifra',
      '9',
      'Ahora, en todas las plazas',
      'Se pone al día cada 30 s',
    ]);
  });

  test('administracion-app-E64 — cada texto con la letra y el color de P7-01; la cifra en números tabulares', async () => {
    await render(
      <TarjetaDeCifra {...PEDIDOS_ACTIVOS} abre={{ destino: 'Abre el monitoreo', alTocar: () => {} }} />,
    );

    expect(screen.getByText('Pedidos activos')).toHaveStyle({
      color: color.semantico.texto,
      fontSize: tipografia.escala.cuerpo,
      ...letra('cuerpo', 'semifuerte'),
    });
    expect(screen.getByTestId('tarjeta-de-cifra-cifra')).toHaveStyle({
      color: color.semantico.texto,
      fontSize: tipografia.escala.titulo_mayor,
      lineHeight: tipografia.escala.titulo_mayor * tipografia.interlineado.apretado,
      letterSpacing: tipografia.escala.titulo_mayor * tipografia.espaciado_letra.titular,
      fontVariant: ['tabular-nums'],
      ...letra('titulares', 'fuerte'),
    });
    for (const suave of ['Ahora, en todas las plazas', 'Se pone al día cada 30 s']) {
      expect(screen.getByText(suave)).toHaveStyle({
        color: color.semantico.texto_suave,
        fontSize: tipografia.escala.menor,
        ...letra('cuerpo', 'regular'),
      });
    }
    // La flecha es el carácter "›", como la de FilaDeLavanderia: adorno, que no se lee.
    expect(screen.getByText('›', { includeHiddenElements: true })).toHaveStyle({
      color: color.semantico.texto_suave,
      fontSize: tipografia.escala.titulo,
    });
    expect(screen.queryByText('›')).not.toBeOnTheScreen();
  });

  test('administracion-app-E64 — la tarjeta es de superficie, con el borde, la esquina y el aire del tema; el pie va al fondo', async () => {
    await render(<TarjetaDeCifra {...PEDIDOS_ACTIVOS} />);

    expect(screen.getByTestId('tarjeta-de-cifra')).toHaveStyle({
      backgroundColor: color.semantico.superficie,
      borderWidth: grosor.control,
      borderColor: color.semantico.borde,
      borderRadius: radio.grande,
      // El aire de la .kpi de P7-01 en la escala del tema: doce arriba y abajo, dieciséis a la izquierda y ocho a la
      // derecha, donde la flecha ya deja el suyo.
      paddingTop: espaciado[3],
      paddingBottom: espaciado[3],
      paddingLeft: espaciado[4],
      paddingRight: espaciado[2],
    });
    // Ocho entre la etiqueta, la marca y "›"; cuatro sobre la cifra.
    expect(screen.getByTestId('tarjeta-de-cifra-cabecera')).toHaveStyle({ gap: espaciado[2] });
    expect(screen.getByTestId('tarjeta-de-cifra-cifra')).toHaveStyle({ marginTop: espaciado[1] });
    // Al fondo, para que el pie de dos tarjetas medias del mismo renglón quede a la misma altura.
    expect(screen.getByText('Se pone al día cada 30 s')).toHaveStyle({
      marginTop: 'auto',
      paddingTop: espaciado[2],
    });
  });

  test('administracion-app-E64 — la media llena la mitad de su renglón y mide al menos 112; su cifra no se encoge', async () => {
    await render(<TarjetaDeCifra {...PEDIDOS_ACTIVOS} ancho="media" />);

    expect(ALTO_MINIMO_DE_LA_TARJETA).toBe(espaciado[8] + espaciado[7]);
    expect(screen.getByTestId('tarjeta-de-cifra')).toHaveStyle({
      flexGrow: 1,
      flexBasis: 0,
      minHeight: ALTO_MINIMO_DE_LA_TARJETA,
    });
    const cifra = screen.getByTestId('tarjeta-de-cifra-cifra');
    expect(cifra.props.numberOfLines).toBeUndefined();
    expect(cifra.props.adjustsFontSizeToFit).toBeFalsy();
  });

  test('administracion-app-E64 — la ancha va a todo lo ancho y pone la cifra en un renglón que se encoge', async () => {
    await render(
      <TarjetaDeCifra
        ancho="ancha"
        etiqueta="Ingresos"
        cifra="$7,750.00"
        detalle="Noviembre, hasta hoy · 31 pagos confirmados"
        abre={{ destino: 'Abre los ingresos', alTocar: () => {} }}
      />,
    );

    const tarjeta = screen.getByTestId('tarjeta-de-cifra');
    expect(tarjeta).toHaveStyle({ alignSelf: 'stretch' });
    expect(estiloPlano(tarjeta).flexGrow).toBeUndefined();
    const cifra = screen.getByTestId('tarjeta-de-cifra-cifra');
    expect(cifra).toHaveTextContent('$7,750.00');
    expect(cifra.props.numberOfLines).toBe(1);
    expect(cifra.props.adjustsFontSizeToFit).toBe(true);
  });

  test('administracion-app-E64 — con "›" se toca toda: se anuncia como enlace con la cifra y el detalle, dice adónde lleva y abre', async () => {
    const alTocar = jest.fn();
    const usuario = userEvent.setup();
    await render(<TarjetaDeCifra {...PEDIDOS_ACTIVOS} abre={{ destino: 'Abre el monitoreo', alTocar }} />);

    const tarjeta = screen.getByRole('link', { name: 'Pedidos activos: 9. Ahora, en todas las plazas' });
    expect(tarjeta.props.accessibilityHint).toBe('Abre el monitoreo');
    expect(tarjeta).toHaveStyle({ minHeight: ALTO_MINIMO_DE_LA_TARJETA });

    await usuario.press(tarjeta);

    expect(alTocar).toHaveBeenCalledTimes(1);
  });

  test('administracion-app-E64 — el anuncio puede llegar ya escrito, con cada cifra de lo que lleva dentro', async () => {
    const anuncio = 'Pedidos de noviembre 2026, hasta hoy: 31. Octubre 2026: 24.';
    await render(
      <TarjetaDeCifra
        etiqueta="Pedidos"
        cifra="31"
        detalle="Noviembre, hasta hoy"
        anuncio={anuncio}
        abre={{ destino: 'Abre los indicadores en Operaciones', alTocar: () => {} }}
      >
        <ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />
      </TarjetaDeCifra>,
    );

    const tarjeta = screen.getByRole('link', { name: anuncio });
    // La comparación va dentro de la tarjeta, bajo el detalle.
    expect(within(tarjeta).getByTestId(COMPARACION, { includeHiddenElements: true })).toBeOnTheScreen();
    expect(enOrden(['31', 'Noviembre, hasta hoy', `#${COMPARACION}`])).toEqual([
      '31',
      'Noviembre, hasta hoy',
      `#${COMPARACION}`,
    ]);
  });

  test('administracion-app-E64 — con "›", lo que lleva dentro no se lee aparte: la comparación no repite en otra parada las cifras del anuncio, como la .comp aria-hidden de P7-01', async () => {
    const anuncio = 'Pedidos de noviembre 2026, hasta hoy: 31. Octubre 2026: 24.';
    await render(
      <TarjetaDeCifra
        etiqueta="Pedidos"
        cifra="31"
        detalle="Noviembre, hasta hoy"
        anuncio={anuncio}
        abre={{ destino: 'Abre los indicadores en Operaciones', alTocar: () => {} }}
      >
        <ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />
      </TarjetaDeCifra>,
    );

    expect(screen.getByRole('link', { name: anuncio })).toBeOnTheScreen();
    // En Android, la imagen accesible dentro del enlace sería una segunda parada de TalkBack: va oculta al lector.
    expect(screen.queryByRole('image')).not.toBeOnTheScreen();
    expect(screen.getByTestId(COMPARACION, { includeHiddenElements: true })).toBeOnTheScreen();
    const dentro = screen.getByTestId('tarjeta-de-cifra-dentro', { includeHiddenElements: true });
    expect(dentro.props.accessibilityElementsHidden).toBe(true);
    expect(dentro.props.importantForAccessibility).toBe('no-hide-descendants');
  });

  test('administracion-app-E64 — sin "›", lo que lleva dentro se lee aparte: la comparación sigue con su rol de imagen y su anuncio', async () => {
    await render(
      <TarjetaDeCifra etiqueta="Pedidos" cifra="31" detalle="Noviembre, hasta hoy">
        <ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />
      </TarjetaDeCifra>,
    );

    expect(
      screen.getByRole('image', { name: 'noviembre 2026, hasta hoy: 31. octubre 2026: 24' }),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Pedidos: 31. Noviembre, hasta hoy')).toBeOnTheScreen();
  });

  test('administracion-app-E64 — sin "›" no se toca: no es enlace ni botón, y su anuncio sigue con la cifra y el detalle', async () => {
    await render(
      <TarjetaDeCifra
        ancho="ancha"
        etiqueta="Ingresos"
        cifra="$7,750.00"
        detalle="Noviembre, hasta hoy · 31 pagos confirmados"
      />,
    );

    expect(screen.queryByRole('link')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    expect(screen.queryByText('›', { includeHiddenElements: true })).not.toBeOnTheScreen();
    expect(screen.getByTestId('tarjeta-de-cifra').props.onPress).toBeUndefined();
    expect(
      screen.getByLabelText('Ingresos: $7,750.00. Noviembre, hasta hoy · 31 pagos confirmados'),
    ).toBeOnTheScreen();
    // La ancha que no se toca mide lo que su contenido, como la .kpi-ancha de P7-01.
    expect(estiloPlano(screen.getByTestId('tarjeta-de-cifra')).minHeight).toBeUndefined();
  });

  test('administracion-app-E64 — la marca llega como hijo, a la derecha de la etiqueta, y la tarjeta va sin cifra', async () => {
    const anuncio = 'Usuarios activos: sin cifra. Qué actividad cuenta: todavía no está definido.';
    await render(
      <TarjetaDeCifra
        ancho="ancha"
        etiqueta="Usuarios activos"
        detalle="Sin cifra hasta que se defina qué actividad cuenta."
        marca={<MarcaPorConfirmar dds={['DD-111']} />}
        anuncio={anuncio}
      />,
    );

    expect(screen.getByLabelText(anuncio)).toBeOnTheScreen();
    expect(screen.queryByTestId('tarjeta-de-cifra-cifra')).not.toBeOnTheScreen();
    expect(screen.queryByRole('link')).not.toBeOnTheScreen();
    expect(screen.queryByText('›', { includeHiddenElements: true })).not.toBeOnTheScreen();
    expect(
      enOrden([
        'Usuarios activos',
        '#tarjeta-de-cifra-marca',
        'Todavía no está definido',
        'Sin cifra hasta que se defina qué actividad cuenta.',
      ]),
    ).toEqual([
      'Usuarios activos',
      '#tarjeta-de-cifra-marca',
      'Todavía no está definido',
      'Sin cifra hasta que se defina qué actividad cuenta.',
    ]);
    // En el renglón de la etiqueta, a la derecha.
    expect(screen.getByTestId('tarjeta-de-cifra-cabecera')).toHaveStyle({
      flexDirection: 'row',
      justifyContent: 'space-between',
    });
  });

  test('administracion-app-E64 — con la marca, el anuncio es obligatorio: la tarjeta dice lo que espera y su DD, también si se toca', async () => {
    // La de Usuarios activos de P7-01, aquí con algo que abrir para probar también la que se toca.
    const anuncio = 'Usuarios activos: sin cifra. Qué actividad cuenta: todavía no está definido.';
    await render(
      <TarjetaDeCifra
        ancho="ancha"
        etiqueta="Usuarios activos"
        detalle="Sin cifra hasta que se defina qué actividad cuenta."
        marca={<MarcaPorConfirmar dds={['DD-111']} />}
        anuncio={anuncio}
        abre={{ destino: 'Abre los usuarios', alTocar: () => {} }}
      />,
    );

    expect(screen.getByRole('link', { name: anuncio })).toBeOnTheScreen();
    expect(within(screen.getByTestId('tarjeta-de-cifra-marca')).getByText('Todavía no está definido')).toBeOnTheScreen();

    // Sin anuncio, una tarjeta con la marca o con algo en el renglón del detalle no compila (npm run tipos): el lector
    // de pantalla no diría lo que espera la marca ni lo que dice ese renglón.
    const sinAnuncio = [
      // @ts-expect-error: con la marca, sin anuncio.
      <TarjetaDeCifra key="marca" etiqueta="Usuarios activos" marca={<MarcaPorConfirmar dds={['DD-111']} />} />,
      // @ts-expect-error: con el renglón del detalle, sin anuncio.
      <TarjetaDeCifra key="renglon" etiqueta="Calificación" cifra="4.8" enLugarDelDetalle={<Text>lugar 1</Text>} />,
    ];
    expect(sinAnuncio).toHaveLength(2);
  });
});

describe('administracion-app-E70 (tarea 24.2): mientras carga, la tarjeta guarda su lugar', () => {
  test('administracion-app-E70 — cargando: la etiqueta y el esqueleto con su texto, sin cifra, sin "›" y sin tocarse', async () => {
    const alTocar = jest.fn();
    await render(
      <TarjetaDeCifra
        etiqueta="Pedidos"
        estado={{ tipo: 'cargando', paraLeer: 'Cargando los pedidos del mes…' }}
        abre={{ destino: 'Abre los indicadores en Operaciones', alTocar }}
      >
        <ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />
      </TarjetaDeCifra>,
    );

    expect(screen.getByText('Pedidos')).toBeOnTheScreen();
    const esqueleto = screen.getByLabelText('Cargando los pedidos del mes…');
    expect(esqueleto.props.accessibilityState).toMatchObject({ busy: true });
    expect(screen.queryByTestId('tarjeta-de-cifra-cifra')).not.toBeOnTheScreen();
    expect(screen.queryByTestId(COMPARACION, { includeHiddenElements: true })).not.toBeOnTheScreen();
    expect(screen.queryByText('›', { includeHiddenElements: true })).not.toBeOnTheScreen();
    expect(screen.queryByRole('link')).not.toBeOnTheScreen();
  });

  test('administracion-app-E70 — la media guarda el lugar de la cifra, del detalle y de lo que lleva; la ancha, de la cifra y del detalle', async () => {
    await render(
      <>
        <TarjetaDeCifra
          etiqueta="Pedidos"
          estado={{ tipo: 'cargando', paraLeer: 'Cargando los pedidos del mes…' }}
          testID="media"
        />
        <TarjetaDeCifra
          ancho="ancha"
          etiqueta="Ingresos"
          estado={{ tipo: 'cargando', paraLeer: 'Cargando los ingresos…' }}
          testID="ancha"
        />
      </>,
    );

    // Cada bloque, del alto de la letra cuyo lugar guarda: la de la cifra y la menor.
    const altos = (prefijo: string) =>
      screen
        .getAllByTestId(new RegExp(`^${prefijo}-esqueleto-bloque-`), { includeHiddenElements: true })
        .map((bloque) => estiloPlano(bloque).height);
    expect(altos('media')).toEqual([
      tipografia.escala.titulo_mayor,
      tipografia.escala.menor,
      tipografia.escala.menor,
    ]);
    expect(altos('ancha')).toEqual([tipografia.escala.titulo_mayor, tipografia.escala.menor]);
  });

  test('administracion-app-E70 — la cabecera mide lo mismo con cifra y "›", cargando, con error, con cifra vieja, sin "›" y con la marca: al llegar la cifra no salta nada', async () => {
    const abre = { destino: 'Abre el monitoreo', alTocar: () => {} };
    await render(
      <>
        <TarjetaDeCifra {...PEDIDOS_ACTIVOS} abre={abre} testID="con-cifra" />
        <TarjetaDeCifra
          etiqueta="Pedidos"
          estado={{ tipo: 'cargando', paraLeer: 'Cargando los pedidos del mes…' }}
          abre={abre}
          testID="cargando"
        />
        <TarjetaDeCifra
          {...PEDIDOS_ACTIVOS}
          estado={{
            tipo: 'error',
            mensaje: 'No se pudo cargar esta cifra.',
            intentarDeNuevo: 'Intentar de nuevo',
            alIntentarDeNuevo: () => {},
          }}
          abre={abre}
          testID="error"
        />
        <TarjetaDeCifra
          {...PEDIDOS_ACTIVOS}
          estado={{ tipo: 'vieja', aviso: 'Sin poner al día desde las 10:41' }}
          abre={abre}
          testID="vieja"
        />
        <TarjetaDeCifra {...PEDIDOS_ACTIVOS} testID="sin-flecha" />
        <TarjetaDeCifra
          ancho="ancha"
          etiqueta="Usuarios activos"
          detalle="Sin cifra hasta que se defina qué actividad cuenta."
          marca={<MarcaPorConfirmar dds={['DD-111']} />}
          anuncio="Usuarios activos: sin cifra. Qué actividad cuenta: todavía no está definido."
          testID="con-marca"
        />
      </>,
    );

    // 30, la .kpi-cab de P7-01 (P7-01 a P7-04 y P7-07): la cifra de una media y el esqueleto o el mensaje de error de
    // la de al lado empiezan a la misma altura.
    expect(ALTO_DE_LA_CABECERA).toBe(tipografia.escala.titulo_mayor);
    for (const caso of ['con-cifra', 'cargando', 'error', 'vieja', 'sin-flecha', 'con-marca']) {
      expect(screen.getByTestId(`${caso}-cabecera`, { includeHiddenElements: true })).toHaveStyle({
        minHeight: ALTO_DE_LA_CABECERA,
        alignItems: 'center',
      });
    }
    // La flecha, del alto de su letra, como la .chev (24px/1): no pasa del alto de la cabecera.
    const flechas = screen.getAllByText('›', { includeHiddenElements: true });
    expect(flechas).toHaveLength(2);
    for (const flecha of flechas) {
      expect(flecha).toHaveStyle({ fontSize: tipografia.escala.titulo, lineHeight: tipografia.escala.titulo });
    }
    expect(tipografia.escala.titulo).toBeLessThanOrEqual(ALTO_DE_LA_CABECERA);
  });
});

describe('administracion-app-E71 (tarea 24.2): si falla, la tarjeta lo dice en su lugar', () => {
  test('administracion-app-E71 — error: el mensaje en el color de error, con "Intentar de nuevo", que llama a su función; sin cifra y sin "›"', async () => {
    const alTocar = jest.fn();
    const alIntentarDeNuevo = jest.fn();
    const usuario = userEvent.setup();
    await render(
      <TarjetaDeCifra
        {...PEDIDOS_ACTIVOS}
        estado={{
          tipo: 'error',
          mensaje: 'No se pudo cargar esta cifra.',
          intentarDeNuevo: 'Intentar de nuevo',
          alIntentarDeNuevo,
        }}
        abre={{ destino: 'Abre el monitoreo', alTocar }}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar esta cifra.');
    // El error, al tamaño del cuerpo, como todos (M18 de la auditoría del 2026-12-07).
    expect(screen.getByText('No se pudo cargar esta cifra.')).toHaveStyle({
      color: color.estado.error,
      fontSize: tipografia.escala.cuerpo,
    });
    expect(screen.getByText('Pedidos activos')).toBeOnTheScreen();
    expect(screen.queryByTestId('tarjeta-de-cifra-cifra')).not.toBeOnTheScreen();
    expect(screen.queryByText('Se pone al día cada 30 s')).not.toBeOnTheScreen();
    expect(screen.queryByText('›', { includeHiddenElements: true })).not.toBeOnTheScreen();

    const intentar = screen.getByRole('link', { name: 'Intentar de nuevo' });
    expect(intentar).toHaveStyle({ minHeight: accesibilidad.area_tactil_minima_dp });
    await usuario.press(intentar);

    expect(alIntentarDeNuevo).toHaveBeenCalledTimes(1);
    expect(alTocar).not.toHaveBeenCalled();
    // Es el único enlace: la tarjeta con error no abre nada.
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});

describe('administracion-app-E72 (tarea 24.2): la cifra vieja', () => {
  test('administracion-app-E72 — la cifra se queda y, en lugar del pie, "Sin poner al día desde las HH:MM" en ámbar', async () => {
    await render(
      <TarjetaDeCifra
        {...PEDIDOS_ACTIVOS}
        estado={{ tipo: 'vieja', aviso: 'Sin poner al día desde las 10:41' }}
        abre={{ destino: 'Abre el monitoreo', alTocar: () => {} }}
      />,
    );

    expect(screen.getByTestId('tarjeta-de-cifra-cifra')).toHaveTextContent('9');
    expect(screen.getByText('Ahora, en todas las plazas')).toBeOnTheScreen();
    expect(screen.queryByText('Se pone al día cada 30 s')).not.toBeOnTheScreen();
    expect(screen.getByText('Sin poner al día desde las 10:41')).toHaveStyle({
      color: color.estado.atencion,
      fontSize: tipografia.escala.menor,
      marginTop: 'auto',
      ...letra('cuerpo', 'semifuerte'),
    });
    // Sigue abriendo su pantalla, y el lector de pantalla también oye desde cuándo no se pone al día.
    expect(
      screen.getByRole('link', {
        name: 'Pedidos activos: 9. Ahora, en todas las plazas. Sin poner al día desde las 10:41',
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText('›', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  test('administracion-app-E72 — sin "›", el aviso también va en ámbar y se lee', async () => {
    await render(
      <TarjetaDeCifra {...PEDIDOS_ACTIVOS} estado={{ tipo: 'vieja', aviso: 'Sin poner al día desde las 10:41' }} />,
    );

    expect(screen.getByText('Sin poner al día desde las 10:41')).toHaveStyle({ color: color.estado.atencion });
    expect(screen.getByLabelText('Pedidos activos: 9. Ahora, en todas las plazas')).toBeOnTheScreen();
  });
});

describe('administracion-app-E77 (tarea 24.2): las tarjetas de la ficha de la lavandería', () => {
  test('administracion-app-E77 — la calificación: la cifra con su unidad en la letra de cuerpo y, en el renglón del detalle, el semáforo y su lugar en fila', async () => {
    await render(
      <TarjetaDeCifra
        etiqueta="Calificación"
        cifra="4.8"
        unidad="de 5"
        anuncio="Calificación: 4.8 de 5, verde, lugar 1 del ranking"
        abre={{ destino: 'Abre los indicadores en Socios', alTocar: () => {} }}
        enLugarDelDetalle={
          <>
            <InsigniaDeEstado codigo="verde" nombre="Verde" tono={color.estado.exito} testID="semaforo" />
            <Text>lugar 1</Text>
          </>
        }
      />,
    );

    expect(screen.getByTestId('tarjeta-de-cifra-cifra')).toHaveTextContent('4.8 de 5');
    expect(screen.getByText('de 5')).toHaveStyle({
      fontSize: tipografia.escala.cuerpo,
      letterSpacing: tipografia.espaciado_letra.normal,
    });
    expect(
      screen.getByRole('link', { name: 'Calificación: 4.8 de 5, verde, lugar 1 del ranking' }),
    ).toBeOnTheScreen();
    expect(
      enOrden(['#tarjeta-de-cifra-cifra', '#tarjeta-de-cifra-en-lugar-del-detalle', '#semaforo', 'lugar 1']),
    ).toEqual(['#tarjeta-de-cifra-cifra', '#tarjeta-de-cifra-en-lugar-del-detalle', '#semaforo', 'lugar 1']);
    // En el renglón de la .kpi-sub de P7-07: en fila y, si no cabe, en otro renglón, junto a la cifra, sin el aire de lo
    // que va dentro.
    const renglon = screen.getByTestId('tarjeta-de-cifra-en-lugar-del-detalle', { includeHiddenElements: true });
    expect(renglon).toHaveStyle({ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: espaciado[2] });
    expect(estiloPlano(renglon).marginTop).toBeUndefined();
    expect(screen.queryByTestId('tarjeta-de-cifra-dentro', { includeHiddenElements: true })).not.toBeOnTheScreen();
    // Lo dice el anuncio de la tarjeta: no se lee aparte.
    expect(screen.queryByText('lugar 1')).not.toBeOnTheScreen();
    expect(screen.getByText('lugar 1', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  test('administracion-app-E77 — sin anuncio escrito, el de la tarjeta lleva la cifra con su unidad', async () => {
    await render(<TarjetaDeCifra etiqueta="Calificación" cifra="4.8" unidad="de 5" />);

    expect(screen.getByLabelText('Calificación: 4.8 de 5')).toBeOnTheScreen();
  });

  test('administracion-app-E77 — la comisión: una palabra en lugar de un número va en la letra de título', async () => {
    await render(
      <TarjetaDeCifra
        etiqueta="Comisión"
        cifra="Propio"
        cifraEnPalabra
        detalle="— % · le aplica el propio"
        abre={{ destino: 'Abre Comisiones', alTocar: () => {} }}
      />,
    );

    expect(screen.getByTestId('tarjeta-de-cifra-cifra')).toHaveStyle({
      fontSize: tipografia.escala.titulo,
      lineHeight: tipografia.escala.titulo * tipografia.interlineado.apretado,
      letterSpacing: tipografia.escala.titulo * tipografia.espaciado_letra.titular,
    });
    expect(
      screen.getByRole('link', { name: 'Comisión: Propio. — % · le aplica el propio' }),
    ).toBeOnTheScreen();
  });
});

describe('administracion-app-E81 (tarea 24.2): el global de Comisiones en una tarjeta ancha', () => {
  test('administracion-app-E81 — sin "›" la tarjeta no se toca, y lo que lleva dentro se toca aparte', async () => {
    const fijar = jest.fn();
    const usuario = userEvent.setup();
    await render(
      <TarjetaDeCifra ancho="ancha" etiqueta="Porcentaje global" cifra="Sin porcentaje" cifraEnPalabra>
        <Boton variante="secundario" onPress={fijar}>
          Fijar porcentaje
        </Boton>
      </TarjetaDeCifra>,
    );

    expect(screen.queryByRole('link')).not.toBeOnTheScreen();
    expect(screen.getByLabelText('Porcentaje global: Sin porcentaje')).toBeOnTheScreen();
    expect(screen.queryByText('›', { includeHiddenElements: true })).not.toBeOnTheScreen();

    await usuario.press(screen.getByRole('button', { name: 'Fijar porcentaje' }));

    expect(fijar).toHaveBeenCalledTimes(1);
  });
});

describe('administracion-app-E64 (tarea 24.2): la comparación de dos periodos', () => {
  // Cada parte de la comparación lleva delante el testID de su pieza.
  const parte = (nombre: string) => `${COMPARACION}-${nombre}`;

  test('administracion-app-E64 — dos renglones, el periodo en curso arriba: cada uno con su periodo, su barra y su cifra en texto', async () => {
    await render(<ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />);

    const orden = ['nov.', `#${parte('barra-en-curso')}`, '31', 'oct.', `#${parte('barra-anterior')}`, '24'];
    expect(enOrden(orden)).toEqual(orden);
    // El periodo en curso, en el color del texto; el anterior, en el suave (P7-01).
    expect(screen.getByText('nov.', { includeHiddenElements: true })).toHaveStyle({
      color: color.semantico.texto,
      fontSize: tipografia.escala.menor,
      ...letra('cuerpo', 'regular'),
    });
    expect(screen.getByText('oct.', { includeHiddenElements: true })).toHaveStyle({
      color: color.semantico.texto_suave,
      fontSize: tipografia.escala.menor,
    });
    for (const cifra of ['31', '24']) {
      expect(screen.getByText(cifra, { includeHiddenElements: true })).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.menor,
        textAlign: 'right',
        fontVariant: ['tabular-nums'],
        ...letra('cuerpo', 'fuerte'),
      });
    }
  });

  // Una sola prueba para iOS y Android: la pieza no pregunta la plataforma, así que el borde sólido es el mismo en las
  // dos (design.md, sección 5: el punteado falla en Android).
  test('administracion-app-E64 — la barra del periodo en curso va sin relleno, solo con el borde sólido del color de acción, igual en iOS y en Android; la del anterior, llena', async () => {
    await render(<ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />);

    const enCurso = screen.getByTestId(parte('barra-en-curso'), { includeHiddenElements: true });
    expect(enCurso).toHaveStyle({
      backgroundColor: color.semantico.superficie,
      borderWidth: 2 * grosor.control,
      borderColor: color.semantico.accion,
      borderStyle: 'solid',
    });
    const anterior = screen.getByTestId(parte('barra-anterior'), { includeHiddenElements: true });
    expect(anterior).toHaveStyle({ backgroundColor: color.semantico.accion });
    expect(estiloPlano(anterior).borderWidth).toBeUndefined();
    // Las dos con la esquina del tema del lado de la cifra, como la .comp-b de P7-01.
    for (const barra of [enCurso, anterior]) {
      expect(barra).toHaveStyle({
        borderTopRightRadius: radio.chico,
        borderBottomRightRadius: radio.chico,
      });
    }
    const codigo = readFileSync(path.join(__dirname, '..', '..', 'src', 'piezas', 'ComparacionDePeriodos.tsx'), 'utf8');
    expect(codigo).not.toMatch(/\bPlatform\b/);
  });

  test('administracion-app-E64 — cada barra mide su cifra frente a la mayor de las dos, en una pista del mismo alto', async () => {
    await render(<ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />);

    expect(porcentaje(screen.getByTestId(parte('barra-en-curso'), { includeHiddenElements: true }))).toBeCloseTo(100);
    expect(porcentaje(screen.getByTestId(parte('barra-anterior'), { includeHiddenElements: true }))).toBeCloseTo(
      (24 / 31) * 100,
    );
    // Con el anterior mayor, el anterior llena su pista.
    await render(
      <ComparacionDePeriodos
        enCurso={{ ...NOVIEMBRE, valor: 12, texto: '12' }}
        anterior={{ ...OCTUBRE, valor: 48, texto: '48' }}
      />,
    );
    expect(porcentaje(screen.getByTestId(parte('barra-en-curso'), { includeHiddenElements: true }))).toBeCloseTo(25);
    expect(porcentaje(screen.getByTestId(parte('barra-anterior'), { includeHiddenElements: true }))).toBeCloseTo(100);
  });

  test('administracion-app-E64 — sin diferencia, porcentaje ni color de juicio: solo los dos periodos y sus cifras', async () => {
    await render(<ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />);

    expect(textos()).toEqual(['nov.', '31', 'oct.', '24']);
    for (const texto of screen.getAllByText(/./, { includeHiddenElements: true })) {
      const tono = estiloPlano(texto).color;
      expect(tono).not.toBe(color.estado.exito);
      expect(tono).not.toBe(color.estado.error);
      expect(tono).not.toBe(color.estado.atencion);
    }
  });

  test('administracion-app-E64 — se anuncia al lector de pantalla como una imagen con cada periodo y su cifra', async () => {
    await render(<ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />);

    expect(
      screen.getByRole('image', { name: 'noviembre 2026, hasta hoy: 31. octubre 2026: 24' }),
    ).toBeOnTheScreen();
  });

  test('administracion-app-E64 — la cifra llega ya escrita, como la cifra grande de la tarjeta: la pieza no la escribe', async () => {
    await render(
      <ComparacionDePeriodos
        enCurso={{ etiqueta: 'nov.', valor: 1234, texto: '1,234' }}
        anterior={{ etiqueta: 'oct.', valor: 980, texto: '980' }}
      />,
    );

    expect(screen.getByText('1,234', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('1234', { includeHiddenElements: true })).not.toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'nov.: 1,234. oct.: 980' })).toBeOnTheScreen();
  });

  test('administracion-app-E64 — una cifra en cero lleva su raya, como la .bh-cero de P7-09 y P7-10, y su 0; los dos en cero no rompen el dibujo', async () => {
    const raya = {
      width: 2 * grosor.control,
      height: espaciado[2] + 2 * grosor.control,
      borderRadius: radio.pildora,
      backgroundColor: color.semantico.borde_fuerte,
    };
    // Al empezar el mes: el en curso en cero, junto al anterior lleno.
    await render(
      <ComparacionDePeriodos enCurso={{ ...NOVIEMBRE, valor: 0, texto: '0' }} anterior={OCTUBRE} />,
    );

    expect(screen.getByTestId(parte('raya-en-curso'), { includeHiddenElements: true })).toHaveStyle(raya);
    expect(screen.queryByTestId(parte('barra-en-curso'), { includeHiddenElements: true })).not.toBeOnTheScreen();
    expect(porcentaje(screen.getByTestId(parte('barra-anterior'), { includeHiddenElements: true }))).toBeCloseTo(100);
    expect(screen.queryByTestId(parte('raya-anterior'), { includeHiddenElements: true })).not.toBeOnTheScreen();
    expect(screen.getByText('0', { includeHiddenElements: true })).toBeOnTheScreen();

    await render(
      <ComparacionDePeriodos
        enCurso={{ etiqueta: 'nov.', valor: 0, texto: '0' }}
        anterior={{ etiqueta: 'oct.', valor: 0, texto: '0' }}
      />,
    );

    for (const renglon of ['en-curso', 'anterior']) {
      expect(screen.getByTestId(parte(`raya-${renglon}`), { includeHiddenElements: true })).toHaveStyle(raya);
      expect(screen.queryByTestId(parte(`barra-${renglon}`), { includeHiddenElements: true })).not.toBeOnTheScreen();
    }
    expect(screen.getByRole('image', { name: 'nov.: 0. oct.: 0' })).toBeOnTheScreen();
  });

  test('administracion-app-E64 — el periodo y la cifra miden lo mismo en los dos renglones, así las dos pistas son del mismo largo', async () => {
    await render(<ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} />);

    const pistas = () => screen.getAllByTestId(new RegExp(`^${parte('pista-')}`), { includeHiddenElements: true });
    expect(pistas()).toHaveLength(2);
    // La pista parte de cero y se encoge: con flexGrow solo, la barra al 100 % la hacía del ancho del renglón y sacaba
    // la cifra de la tarjeta (visto en el emulador de Android, con "oct." en 0).
    for (const pista of pistas()) {
      expect(pista).toHaveStyle({ flex: 1, height: espaciado[2] + 2 * grosor.control });
    }

    // Una cifra más ancha que el mínimo ensancha la columna de las dos.
    const ancha = espaciado[7];
    await fireEvent(screen.getByTestId(parte('cifra-anterior'), { includeHiddenElements: true }), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: ancha, height: tipografia.escala.menor } },
    });
    expect(screen.getByTestId(parte('cifra-en-curso'), { includeHiddenElements: true })).toHaveStyle({
      minWidth: ancha,
    });
    expect(screen.getByTestId(parte('cifra-anterior'), { includeHiddenElements: true })).toHaveStyle({
      minWidth: ancha,
    });

    // Igual el periodo.
    await fireEvent(screen.getByTestId(parte('periodo-en-curso'), { includeHiddenElements: true }), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: ancha, height: tipografia.escala.menor } },
    });
    expect(screen.getByTestId(parte('periodo-anterior'), { includeHiddenElements: true })).toHaveStyle({
      minWidth: ancha,
    });
  });

  test('administracion-app-E64 — dos comparaciones en una pantalla no repiten sus testID: cada parte lleva el de su pieza', async () => {
    await render(
      <>
        <ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} testID="pedidos" />
        <ComparacionDePeriodos enCurso={NOVIEMBRE} anterior={OCTUBRE} testID="otra" />
      </>,
    );

    for (const pieza of ['pedidos', 'otra']) {
      for (const nombre of ['periodo', 'pista', 'barra', 'cifra']) {
        for (const renglon of ['en-curso', 'anterior']) {
          expect(
            screen.getAllByTestId(`${pieza}-${nombre}-${renglon}`, { includeHiddenElements: true }),
          ).toHaveLength(1);
        }
      }
    }
  });
});

describe('administracion-app-E70 (tarea 24.2): el esqueleto', () => {
  const BLOQUES = [
    { ancho: '60%', alto: tipografia.escala.titulo_mayor },
    { ancho: '86%', alto: tipografia.escala.menor },
  ] as const;

  test('administracion-app-E70 — bloques del color hundido, del ancho y del alto que se le piden', async () => {
    await render(<Esqueleto paraLeer="Cargando los ingresos…" bloques={BLOQUES} />);

    BLOQUES.forEach(({ ancho, alto }, indice) => {
      expect(screen.getByTestId(`esqueleto-bloque-${indice}`, { includeHiddenElements: true })).toHaveStyle({
        width: ancho,
        height: alto,
        backgroundColor: color.semantico.superficie_hundida,
        borderRadius: radio.medio,
      });
    });
  });

  test('administracion-app-E70 — sin animación: no pide ninguna ni cambia su opacidad, así respeta el movimiento reducido', async () => {
    const animaciones = [
      jest.spyOn(Animated, 'timing'),
      jest.spyOn(Animated, 'loop'),
      jest.spyOn(Animated, 'spring'),
      jest.spyOn(Animated, 'sequence'),
    ];
    await render(<Esqueleto paraLeer="Cargando los ingresos…" bloques={BLOQUES} />);

    for (const animacion of animaciones) {
      expect(animacion).not.toHaveBeenCalled();
      animacion.mockRestore();
    }
    for (const bloque of screen.getAllByTestId(/^esqueleto-bloque-/, { includeHiddenElements: true })) {
      expect(estiloPlano(bloque).opacity).toBeUndefined();
      expect(estiloPlano(bloque).transform).toBeUndefined();
    }
  });

  test('administracion-app-E70 — se anuncia con su texto, ocupado mientras carga, y sus bloques no se leen', async () => {
    await render(<Esqueleto paraLeer="Cargando los ingresos…" bloques={BLOQUES} />);

    const esqueleto = screen.getByLabelText('Cargando los ingresos…');
    expect(esqueleto.props.accessible).toBe(true);
    expect(esqueleto.props.accessibilityState).toMatchObject({ busy: true });
    expect(textos()).toEqual([]);
  });
});

describe('administracion-app-E64 (tarea 24.2): las piezas no traen nada propio', () => {
  const RAIZ = path.join(__dirname, '..', '..');
  const ARCHIVOS = ['TarjetaDeCifra.tsx', 'ComparacionDePeriodos.tsx', 'Esqueleto.tsx'].map((archivo) =>
    path.join(RAIZ, 'src', 'piezas', archivo),
  );

  function sinComentarios(codigo: string): string {
    return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  }

  test.each(ARCHIVOS.map((archivo) => [path.basename(archivo), archivo]))(
    'administracion-app-E64 — %s no importa nada del módulo de la administración ni trae cifras, colores ni animaciones',
    (_nombre, archivo) => {
      const codigo = sinComentarios(readFileSync(archivo, 'utf8'));
      // Lo que espera una DD llega como hijo: la pieza no importa la marca ni nada del módulo.
      expect(codigo).not.toMatch(/from ['"][^'"]*administracion/);
      // Ningún monto ni periodo escrito: los da el servidor y los escribe la pantalla.
      expect(codigo).not.toMatch(/\$\d/);
      expect(codigo).not.toMatch(/\b(ene|feb|mar|abr|may|jun|jul|ago|sep|sept|oct|nov|dic)\./i);
      // Ningún color fuera de theme.ts, ni con opacidad.
      expect(codigo).not.toMatch(/['"`]#[0-9a-f]{3,8}['"`]/i);
      expect(codigo).not.toMatch(/rgba?\(/i);
      expect(codigo).not.toMatch(/opacity/);
      // Ninguna animación.
      expect(codigo).not.toMatch(/\bAnimated\b/);
    },
  );

  test('administracion-app-E64 — la cifra toma la escala de los titulares de letra.ts, la misma regla que Titulo: ninguna de las dos la copia', () => {
    for (const pieza of ['TarjetaDeCifra.tsx', 'Titulo.tsx']) {
      const codigo = sinComentarios(readFileSync(path.join(RAIZ, 'src', 'piezas', pieza), 'utf8'));
      expect(codigo).toMatch(/import \{[^}]*\bescalaDeTitular\b[^}]*\} from '\.\.\/tema\/letra'/);
      expect(codigo).not.toMatch(/interlineado\.apretado/);
      expect(codigo).not.toMatch(/espaciado_letra\.titular/);
    }
  });
});
