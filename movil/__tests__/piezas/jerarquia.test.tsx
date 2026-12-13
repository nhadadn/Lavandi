// Spec: openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md, administracion-app-E68, E75,
// E77, E78, E79, E80 y E81 (tareas 24.3 y 24.4). Las piezas con las que el tablero y las pantallas del Módulo D ganan
// jerarquía con el lenguaje de la Propuesta 07 de la administración (C-249; design.md, sección 5, «Las piezas nuevas»):
// - BarrasHorizontales: los pedidos activos por estado de "Ahora" y del monitoreo, con el rechazado aparte (P7-01 y
//   P7-10), y cada periodo de Ingresos en cuatro columnas, con el de hoy sin relleno (P7-09);
// - ResumenPorEstado y TituloDeGrupo: el resumen y los grupos de Lavanderías y Repartidores (P7-06 y P7-08), y el grupo
//   de Comisiones;
// - TarjetaDePendiente: los repartidores por dar de alta (P7-08);
// - FotoPrincipal y DiasDeLaSemana: la ficha de la lavandería (P7-07).
//
// Estos escenarios los cumplen del todo sus pantallas (tareas 24.6 a 24.14), con las cifras del servidor: aquí se prueban
// las piezas, con datos de la prueba. Ninguna pieza trae cifras propias. Jest no mide: las cifras reciben el ancho que
// daría el teléfono con el evento de layout. Cada color y cada medida sale de theme.ts (ADR-0013): las pruebas comparan
// contra el tema, no contra números. Ninguna de estas piezas lee la plataforma: las pruebas que corren en iPhone y en
// Android solo comprueban que las dos dan lo mismo, no un comportamiento propio de cada una.
import { fireEvent, render, screen, userEvent, within } from '@testing-library/react-native';
import { Platform, StyleSheet, Text } from 'react-native';

import {
  BarrasHorizontales,
  type RenglonConCuenta,
  type RenglonDeBarras,
} from '../../src/piezas/BarrasHorizontales';
import { DiasDeLaSemana } from '../../src/piezas/DiasDeLaSemana';
import { FotoPrincipal } from '../../src/piezas/FotoPrincipal';
import { ResumenPorEstado, type EstadoDelResumen } from '../../src/piezas/ResumenPorEstado';
import { TarjetaDePendiente } from '../../src/piezas/TarjetaDePendiente';
import { TituloDeGrupo } from '../../src/piezas/TituloDeGrupo';
import { letra } from '../../src/tema/letra';
import { tema } from '../../src/tema/theme';

// La primera pantalla tarda más mientras Jest prepara el entorno.
jest.setTimeout(30_000);

const { accesibilidad, color, espaciado, grosor, radio, tipografia } = tema;
const PLATAFORMAS = ['ios', 'android'] as const;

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

afterEach(() => {
  jest.restoreAllMocks();
});

// Los pedidos activos por estado, como los contaría la pantalla con `estados` de GET monitoreo (administracion-app-E68 y
// E69): un estado sin pedidos lleva su 0; el rechazado va aparte.
const POR_ESTADO: RenglonDeBarras[] = [
  { clave: 'confirmado', etiqueta: 'Confirmado', valor: 2 },
  { clave: 'aceptado', etiqueta: 'Aceptado', valor: 1 },
  { clave: 'recolectado', etiqueta: 'Recolectado', valor: 0 },
  { clave: 'en_proceso', etiqueta: 'En proceso', valor: 4 },
];
const RECHAZADO: RenglonDeBarras[] = [{ clave: 'rechazado', etiqueta: 'Rechazado', valor: 1 }];

// Tres días de Ingresos, del más reciente al más antiguo, como los daría `periodos` de GET ingresos
// (administracion-app-E79): el de hoy, en curso; uno sin pagos.
const CADA_DIA: RenglonConCuenta[] = [
  {
    clave: '2026-11-26',
    etiqueta: 'jue. 26/11/2026',
    detalle: 'hoy, en curso',
    enCurso: true,
    valor: 250,
    texto: '$250.00',
    cuenta: 1,
    cuentaParaLeer: '1 pago',
  },
  {
    clave: '2026-11-25',
    etiqueta: 'mié. 25/11/2026',
    valor: 500,
    texto: '$500.00',
    cuenta: 2,
    cuentaParaLeer: '2 pagos',
  },
  {
    clave: '2026-11-24',
    etiqueta: 'mar. 24/11/2026',
    valor: 0,
    texto: '$0.00',
    cuenta: 0,
    cuentaParaLeer: '0 pagos',
  },
];
const COLUMNAS = { etiqueta: 'Periodo', cuenta: 'Pagos', cifra: 'Ingresos' };

describe('administracion-app-E68 y administracion-app-E80 (tarea 24.3): las barras horizontales de los pedidos activos por estado', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E68 — (%s) un renglón por estado, con su nombre, una barra del color de acción y su cifra, en el orden que llegan',
    async (plataforma) => {
      jest.replaceProperty(Platform, 'OS', plataforma);
      await render(<BarrasHorizontales titulo="Pedidos activos por estado" renglones={POR_ESTADO} />);

      expect(
        enOrden(['Confirmado', '2', 'Aceptado', '1', 'Recolectado', '0', 'En proceso', '4']),
      ).toEqual(['Confirmado', '2', 'Aceptado', '1', 'Recolectado', '0', 'En proceso', '4']);
      for (const { clave, etiqueta, valor } of POR_ESTADO) {
        const renglon = within(screen.getByTestId(`barras-horizontales-renglon-${clave}`));
        expect(renglon.getByText(etiqueta)).toHaveStyle({
          color: color.semantico.texto,
          fontSize: tipografia.escala.cuerpo,
        });
        expect(renglon.getByText(String(valor))).toHaveStyle({
          color: color.semantico.texto,
          fontSize: tipografia.escala.cuerpo,
          textAlign: 'right',
          fontVariant: ['tabular-nums'],
          ...letra('cuerpo', 'fuerte'),
        });
      }
      // Un solo color: el de acción, en cada barra.
      for (const clave of ['confirmado', 'aceptado', 'en_proceso']) {
        expect(screen.getByTestId(`barras-horizontales-barra-${clave}`)).toHaveStyle({
          backgroundColor: color.semantico.accion,
          height: espaciado[3],
          borderTopRightRadius: radio.chico,
          borderBottomRightRadius: radio.chico,
        });
      }
    },
  );

  test('administracion-app-E68 — el largo de cada barra es su cifra frente a la mayor de la lista', async () => {
    await render(<BarrasHorizontales titulo="Pedidos activos por estado" renglones={POR_ESTADO} />);

    expect(screen.getByTestId('barras-horizontales-barra-en_proceso')).toHaveStyle({ width: '100%' });
    expect(screen.getByTestId('barras-horizontales-barra-confirmado')).toHaveStyle({ width: '50%' });
    expect(screen.getByTestId('barras-horizontales-barra-aceptado')).toHaveStyle({ width: '25%' });
    // La pista de cada barra mide lo mismo en todos los renglones: crece hasta llenar el suyo.
    for (const { clave } of POR_ESTADO) {
      expect(screen.getByTestId(`barras-horizontales-pista-${clave}`)).toHaveStyle({ flex: 1, height: espaciado[3] });
    }
  });

  test('administracion-app-E68 — un estado sin pedidos no dibuja barra: deja una raya en el neutro y su 0 escrito', async () => {
    await render(<BarrasHorizontales titulo="Pedidos activos por estado" renglones={POR_ESTADO} />);

    expect(screen.queryByTestId('barras-horizontales-barra-recolectado')).not.toBeOnTheScreen();
    expect(screen.getByTestId('barras-horizontales-raya-recolectado')).toHaveStyle({
      width: grosor.control * 2,
      height: espaciado[3],
      backgroundColor: color.semantico.borde_fuerte,
    });
    expect(within(screen.getByTestId('barras-horizontales-renglon-recolectado')).getByText('0')).toBeOnTheScreen();
    // Ninguna otra lleva raya.
    expect(screen.queryByTestId('barras-horizontales-raya-confirmado')).not.toBeOnTheScreen();
  });

  test('administracion-app-E68 — todo en cero no rompe el dibujo: cada renglón lleva su raya', async () => {
    await render(
      <BarrasHorizontales
        titulo="Pedidos activos por estado"
        renglones={POR_ESTADO.map((renglon) => ({ ...renglon, valor: 0 }))}
      />,
    );

    for (const { clave } of POR_ESTADO) {
      expect(screen.getByTestId(`barras-horizontales-raya-${clave}`)).toBeOnTheScreen();
      expect(screen.queryByTestId(`barras-horizontales-barra-${clave}`)).not.toBeOnTheScreen();
    }
  });

  test.each(PLATAFORMAS)(
    'administracion-app-E68 — (%s) el rechazado va aparte, bajo una línea, con la barra en el neutro y nunca en el color de error',
    async (plataforma) => {
      jest.replaceProperty(Platform, 'OS', plataforma);
      await render(
        <BarrasHorizontales titulo="Pedidos activos por estado" renglones={POR_ESTADO} aparte={RECHAZADO} />,
      );

      // La línea va después del último estado y antes del rechazado.
      expect(enOrden(['#barras-horizontales-renglon-en_proceso', '#barras-horizontales-linea-de-aparte', '#barras-horizontales-renglon-rechazado'])).toEqual([
        '#barras-horizontales-renglon-en_proceso',
        '#barras-horizontales-linea-de-aparte',
        '#barras-horizontales-renglon-rechazado',
      ]);
      expect(screen.getByTestId('barras-horizontales-linea-de-aparte')).toHaveStyle({
        height: grosor.control,
        backgroundColor: color.semantico.borde,
      });
      const barra = screen.getByTestId('barras-horizontales-barra-rechazado');
      expect(barra).toHaveStyle({ backgroundColor: color.semantico.borde_fuerte });
      expect(estiloPlano(barra).backgroundColor).not.toBe(color.estado.error);
      // Su nombre y su cifra van en el texto de los demás, no en el de error.
      const renglon = within(screen.getByTestId('barras-horizontales-renglon-rechazado'));
      expect(renglon.getByText('Rechazado')).toHaveStyle({ color: color.semantico.texto });
      expect(renglon.getByText('1')).toHaveStyle({ color: color.semantico.texto });
      // Su largo se mide frente a la mayor de toda la lista: 1 de 4.
      expect(barra).toHaveStyle({ width: '25%' });
    },
  );

  test('administracion-app-E68 — el largo se mide frente a la mayor también si es la de aparte', async () => {
    await render(
      <BarrasHorizontales
        titulo="Pedidos activos por estado"
        renglones={[{ clave: 'confirmado', etiqueta: 'Confirmado', valor: 1 }]}
        aparte={[{ clave: 'rechazado', etiqueta: 'Rechazado', valor: 2 }]}
      />,
    );

    expect(screen.getByTestId('barras-horizontales-barra-rechazado')).toHaveStyle({ width: '100%' });
    expect(screen.getByTestId('barras-horizontales-barra-confirmado')).toHaveStyle({ width: '50%' });
  });

  test('administracion-app-E68 — cada parte lleva delante el testID de la pieza: dos barras en la misma pantalla no chocan', async () => {
    await render(
      <>
        <BarrasHorizontales
          titulo="Pedidos activos por estado"
          renglones={POR_ESTADO}
          aparte={RECHAZADO}
          testID="por-estado"
        />
        <BarrasHorizontales
          titulo="Por plaza"
          renglones={[{ clave: 'confirmado', etiqueta: 'Plaza de prueba', valor: 3 }]}
          testID="por-plaza"
        />
      </>,
    );

    expect(within(screen.getByTestId('por-estado-renglon-confirmado')).getByText('Confirmado')).toBeOnTheScreen();
    expect(within(screen.getByTestId('por-plaza-renglon-confirmado')).getByText('Plaza de prueba')).toBeOnTheScreen();
    expect(screen.getByTestId('por-estado-linea-de-aparte')).toBeOnTheScreen();
    expect(screen.queryByTestId('por-plaza-linea-de-aparte')).not.toBeOnTheScreen();
  });

  test('administracion-app-E68 — sin aparte no hay línea', async () => {
    await render(<BarrasHorizontales titulo="Pedidos activos por estado" renglones={POR_ESTADO} />);

    expect(screen.queryByTestId('barras-horizontales-linea-de-aparte')).not.toBeOnTheScreen();
  });

  test('administracion-app-E68 — se anuncia como una imagen con cada estado y su cifra, en el orden de la vista, el rechazado al final', async () => {
    await render(
      <BarrasHorizontales titulo="Pedidos activos por estado" renglones={POR_ESTADO} aparte={RECHAZADO} />,
    );

    expect(
      screen.getByRole('image', {
        name: 'Pedidos activos por estado. Confirmado: 2; Aceptado: 1; Recolectado: 0; En proceso: 4; Rechazado: 1',
      }),
    ).toBeOnTheScreen();
  });

  test('administracion-app-E80 — la misma pieza da "Por estado" en el monitoreo: el nombre de cada uno a la mitad del renglón, y la cifra a la derecha', async () => {
    await render(
      <BarrasHorizontales titulo="Pedidos activos por estado" renglones={POR_ESTADO} aparte={RECHAZADO} />,
    );

    for (const { clave, etiqueta } of [...POR_ESTADO, ...RECHAZADO]) {
      const renglon = screen.getByTestId(`barras-horizontales-renglon-${clave}`);
      expect(renglon).toHaveStyle({ flexDirection: 'row', alignItems: 'center', gap: espaciado[2] });
      expect(estiloPlano(renglon).minHeight).toBeGreaterThanOrEqual(espaciado[5]);
      expect(within(renglon).getByText(etiqueta)).toBeOnTheScreen();
      expect(screen.getByTestId(`barras-horizontales-nombre-${clave}`)).toHaveStyle({ width: '50%' });
    }
  });

  test('administracion-app-E68 — cada cifra tiene un solo ancho, el de la más ancha, así todas las barras miden sobre el mismo largo', async () => {
    await render(
      <BarrasHorizontales titulo="Pedidos activos por estado" renglones={POR_ESTADO} aparte={RECHAZADO} />,
    );

    for (const { clave } of [...POR_ESTADO, ...RECHAZADO]) {
      expect(screen.getByTestId(`barras-horizontales-cifra-${clave}`)).toHaveStyle({ minWidth: espaciado[5] });
    }

    // Una cifra más ancha, como la mide el teléfono con la letra agrandada: las demás toman su ancho.
    const ancha = espaciado[5] + 20;
    await fireEvent(screen.getByTestId('barras-horizontales-cifra-en_proceso'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: ancha, height: 24 } },
    });
    for (const { clave } of [...POR_ESTADO, ...RECHAZADO]) {
      expect(screen.getByTestId(`barras-horizontales-cifra-${clave}`)).toHaveStyle({ minWidth: ancha });
    }

    // Al ponerse al día con una más angosta, no se encoge: las barras no bailan.
    await fireEvent(screen.getByTestId('barras-horizontales-cifra-en_proceso'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: espaciado[5], height: 24 } },
    });
    expect(screen.getByTestId('barras-horizontales-cifra-confirmado')).toHaveStyle({ minWidth: ancha });
  });
});

describe('administracion-app-E79 (tarea 24.3): las barras horizontales de cuatro columnas de Ingresos', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E79 — (%s) los títulos de las columnas arriba y, en cada periodo, su nombre, su barra, sus pagos y sus ingresos',
    async (plataforma) => {
      jest.replaceProperty(Platform, 'OS', plataforma);
      await render(<BarrasHorizontales titulo="Ingresos por día" renglones={CADA_DIA} columnas={COLUMNAS} />);

      const titulos = screen.getByTestId('barras-horizontales-titulos-de-las-columnas', { includeHiddenElements: true });
      expect(titulos).toHaveStyle({
        borderBottomWidth: grosor.control,
        borderBottomColor: color.semantico.borde,
      });
      for (const titulo of ['Periodo', 'Pagos', 'Ingresos']) {
        expect(within(titulos).getByText(titulo, { includeHiddenElements: true })).toHaveStyle({
          color: color.semantico.texto_suave,
          fontSize: tipografia.escala.menor,
          ...letra('cuerpo', 'semifuerte'),
        });
      }
      // La fila de los títulos no se anuncia sola: lo dice el anuncio de cada periodo.
      expect(titulos).toHaveProp('importantForAccessibility', 'no-hide-descendants');

      expect(
        enOrden(['jue. 26/11/2026', '#barras-horizontales-barra-2026-11-26', '1', '$250.00', 'mié. 25/11/2026', '#barras-horizontales-barra-2026-11-25', '2', '$500.00']),
      ).toEqual(['jue. 26/11/2026', '#barras-horizontales-barra-2026-11-26', '1', '$250.00', 'mié. 25/11/2026', '#barras-horizontales-barra-2026-11-25', '2', '$500.00']);

      // El periodo, en poco más de un tercio del renglón, como en P7-09.
      for (const { clave } of CADA_DIA) {
        expect(screen.getByTestId(`barras-horizontales-nombre-${clave}`)).toHaveStyle({ width: '35%' });
      }
      const dia = within(screen.getByTestId('barras-horizontales-renglon-2026-11-25'));
      expect(dia.getByText('mié. 25/11/2026')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.menor,
      });
      expect(dia.getByText('2')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.menor,
        textAlign: 'right',
        fontVariant: ['tabular-nums'],
      });
      expect(dia.getByText('$500.00')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.menor,
        textAlign: 'right',
        fontVariant: ['tabular-nums'],
        ...letra('cuerpo', 'semifuerte'),
      });
    },
  );

  test('administracion-app-E79 — el periodo en curso lleva la barra sin relleno, solo con el borde del color de acción, y lo dice con palabras', async () => {
    await render(<BarrasHorizontales titulo="Ingresos por día" renglones={CADA_DIA} columnas={COLUMNAS} />);

    const hoy = screen.getByTestId('barras-horizontales-barra-2026-11-26');
    expect(hoy).toHaveStyle({
      backgroundColor: color.semantico.superficie,
      borderWidth: grosor.control * 2,
      borderColor: color.semantico.accion,
      width: '50%',
    });
    // Sin borde punteado, que en Android falla.
    expect(estiloPlano(hoy).borderStyle).toBeUndefined();
    expect(within(screen.getByTestId('barras-horizontales-renglon-2026-11-26')).getByText('hoy, en curso')).toHaveStyle({
      color: color.semantico.texto_suave,
      fontSize: tipografia.escala.menor,
    });

    // Los demás, llenos.
    expect(screen.getByTestId('barras-horizontales-barra-2026-11-25')).toHaveStyle({
      backgroundColor: color.semantico.accion,
      width: '100%',
    });
    expect(estiloPlano(screen.getByTestId('barras-horizontales-barra-2026-11-25')).borderWidth).toBeUndefined();
  });

  test('administracion-app-E79 — un día sin pagos lleva su raya, su 0 y "$0.00"', async () => {
    await render(<BarrasHorizontales titulo="Ingresos por día" renglones={CADA_DIA} columnas={COLUMNAS} />);

    const dia = within(screen.getByTestId('barras-horizontales-renglon-2026-11-24'));
    expect(screen.getByTestId('barras-horizontales-raya-2026-11-24')).toHaveStyle({ backgroundColor: color.semantico.borde_fuerte });
    expect(screen.queryByTestId('barras-horizontales-barra-2026-11-24')).not.toBeOnTheScreen();
    expect(dia.getByText('0')).toBeOnTheScreen();
    expect(dia.getByText('$0.00')).toBeOnTheScreen();
  });

  test('administracion-app-E79 — una línea entre periodos, y ninguna arriba del primero, que ya lleva la de los títulos', async () => {
    await render(<BarrasHorizontales titulo="Ingresos por día" renglones={CADA_DIA} columnas={COLUMNAS} />);

    expect(estiloPlano(screen.getByTestId('barras-horizontales-renglon-2026-11-26')).borderTopWidth).toBeUndefined();
    for (const clave of ['2026-11-25', '2026-11-24']) {
      expect(screen.getByTestId(`barras-horizontales-renglon-${clave}`)).toHaveStyle({
        borderTopWidth: grosor.control,
        borderTopColor: color.semantico.borde,
      });
    }
    for (const { clave } of CADA_DIA) {
      expect(estiloPlano(screen.getByTestId(`barras-horizontales-renglon-${clave}`)).minHeight).toBeGreaterThanOrEqual(espaciado[6]);
    }
  });

  test('administracion-app-E79 — el lector de pantalla lee cada periodo en el orden de la vista, con su ingreso y sus pagos', async () => {
    await render(<BarrasHorizontales titulo="Ingresos por día" renglones={CADA_DIA} columnas={COLUMNAS} />);

    expect(
      screen.getByRole('image', {
        name:
          'Ingresos por día. jue. 26/11/2026: $250.00, 1 pago; mié. 25/11/2026: $500.00, 2 pagos; ' +
          'mar. 24/11/2026: $0.00, 0 pagos',
      }),
    ).toBeOnTheScreen();
  });

  test('administracion-app-E79 — las columnas de pagos y de ingresos tienen un solo ancho, con su título, el de su cifra más ancha', async () => {
    await render(<BarrasHorizontales titulo="Ingresos por día" renglones={CADA_DIA} columnas={COLUMNAS} />);

    const minimoDeLaCuenta = numeroDe(estiloPlano(screen.getByTestId('barras-horizontales-cuenta-2026-11-26')).minWidth);
    const minimoDeLaCifra = numeroDe(estiloPlano(screen.getByTestId('barras-horizontales-cifra-2026-11-26')).minWidth);

    const ancha = minimoDeLaCifra + 24;
    await fireEvent(screen.getByTestId('barras-horizontales-cifra-2026-11-25'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: ancha, height: 20 } },
    });

    for (const { clave } of CADA_DIA) {
      expect(screen.getByTestId(`barras-horizontales-cifra-${clave}`)).toHaveStyle({ minWidth: ancha });
      // La otra columna no cambia.
      expect(screen.getByTestId(`barras-horizontales-cuenta-${clave}`)).toHaveStyle({ minWidth: minimoDeLaCuenta });
    }
    expect(screen.getByTestId('barras-horizontales-titulo-cifra', { includeHiddenElements: true })).toHaveStyle({ minWidth: ancha });
  });
});

function numeroDe(valor: unknown): number {
  expect(typeof valor).toBe('number');
  return valor as number;
}

// Las lavanderías por estado, como las contaría la pantalla con `estado` de GET lavanderias (administracion-app-E75),
// con el tono de su insignia; una suspendida sin ninguna.
const LAVANDERIAS_POR_ESTADO: EstadoDelResumen[] = [
  { codigo: 'pendiente', nombre: 'Pendiente', cuenta: 1, tono: color.estado.atencion },
  { codigo: 'suspendida', nombre: 'Suspendida', cuenta: 0, tono: color.estado.error },
  { codigo: 'activa', nombre: 'Activa', cuenta: 2, tono: color.estado.exito },
  { codigo: 'baja', nombre: 'Dada de baja', cuenta: 1, tono: color.semantico.texto_suave },
];

describe('administracion-app-E75 y administracion-app-E78 (tarea 24.3): el resumen por estado', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E75 — (%s) el total en grande, lo que le sigue en el tono suave y una insignia por estado con su cuenta, en el tono que recibe',
    async (plataforma) => {
      jest.replaceProperty(Platform, 'OS', plataforma);
      await render(
        <ResumenPorEstado
          total="4 lavanderías"
          detalle="en 2 plazas"
          queCuentan="Cuántas hay en cada estado"
          estados={LAVANDERIAS_POR_ESTADO}
        />,
      );

      expect(screen.getByText('4 lavanderías')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.titulo,
        ...letra('titulares', 'fuerte'),
      });
      expect(screen.getByText('en 2 plazas')).toHaveStyle({
        color: color.semantico.texto_suave,
        fontSize: tipografia.escala.cuerpo,
      });
      expect(screen.getByLabelText('4 lavanderías en 2 plazas')).toBeOnTheScreen();

      expect(enOrden(['Pendiente 1', 'Activa 2', 'Dada de baja 1'])).toEqual(['Pendiente 1', 'Activa 2', 'Dada de baja 1']);
      expect(screen.getByText('Pendiente 1')).toHaveStyle({ color: color.estado.atencion });
      expect(screen.getByTestId('resumen-por-estado-estado-pendiente')).toHaveStyle({ borderColor: color.estado.atencion });
      expect(screen.getByText('Activa 2')).toHaveStyle({ color: color.estado.exito });
      expect(screen.getByText('Dada de baja 1')).toHaveStyle({ color: color.semantico.texto_suave });

      // El relleno, el de TarjetaDePendiente: las dos tarjetas de P7-08 llevan el mismo.
      expect(screen.getByTestId('resumen-por-estado')).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderWidth: grosor.control,
        borderColor: color.semantico.borde,
        borderRadius: radio.grande,
        padding: espaciado[4],
        gap: espaciado[3],
      });
    },
  );

  test('administracion-app-E75 — un estado sin ninguna no lleva insignia', async () => {
    await render(
      <ResumenPorEstado
        total="4 lavanderías"
        detalle="en 2 plazas"
        queCuentan="Cuántas hay en cada estado"
        estados={LAVANDERIAS_POR_ESTADO}
      />,
    );

    expect(screen.queryByText(/Suspendida/)).not.toBeOnTheScreen();
    expect(screen.queryByTestId('resumen-por-estado-estado-suspendida')).not.toBeOnTheScreen();
  });

  test('administracion-app-E75 — las insignias se anuncian juntas, con lo que cuentan y la cuenta de cada estado', async () => {
    await render(
      <ResumenPorEstado
        total="4 lavanderías"
        detalle="en 2 plazas"
        queCuentan="Cuántas hay en cada estado"
        estados={LAVANDERIAS_POR_ESTADO}
      />,
    );

    expect(
      screen.getByLabelText('Cuántas hay en cada estado. Pendiente: 1; Activa: 2; Dada de baja: 1'),
    ).toBeOnTheScreen();
  });

  test('administracion-app-E75 — lo que va dentro del resumen, como el alta en espera, va debajo de las insignias y bajo una línea', async () => {
    await render(
      <ResumenPorEstado
        total="4 lavanderías"
        detalle="en 2 plazas"
        queCuentan="Cuántas hay en cada estado"
        estados={LAVANDERIAS_POR_ESTADO}
      >
        <Text>Lo que va dentro</Text>
      </ResumenPorEstado>,
    );

    expect(enOrden(['Dada de baja 1', '#resumen-por-estado-linea', 'Lo que va dentro'])).toEqual([
      'Dada de baja 1',
      '#resumen-por-estado-linea',
      'Lo que va dentro',
    ]);
    expect(screen.getByTestId('resumen-por-estado-linea')).toHaveStyle({
      height: grosor.control,
      backgroundColor: color.semantico.borde,
    });
  });

  test('administracion-app-E78 — sin detalle ni nada dentro, solo el total y las insignias, sin línea', async () => {
    await render(
      <ResumenPorEstado
        total="7 repartidores"
        queCuentan="Cuántos hay en cada estado"
        estados={[
          { codigo: 'pendiente', nombre: 'Pendiente', cuenta: 2, tono: color.estado.atencion },
          { codigo: 'activo', nombre: 'Activo', cuenta: 3, tono: color.estado.exito },
          { codigo: 'suspendido', nombre: 'Suspendido', cuenta: 1, tono: color.estado.error },
          { codigo: 'baja', nombre: 'Dado de baja', cuenta: 1, tono: color.semantico.texto_suave },
        ]}
      />,
    );

    expect(screen.getByText('7 repartidores')).toBeOnTheScreen();
    expect(screen.getByLabelText('7 repartidores')).toBeOnTheScreen();
    expect(screen.queryByTestId('resumen-por-estado-linea')).not.toBeOnTheScreen();
    expect(
      screen.getByLabelText('Cuántos hay en cada estado. Pendiente: 2; Activo: 3; Suspendido: 1; Dado de baja: 1'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Suspendido 1')).toHaveStyle({ color: color.estado.error });
  });
});

describe('administracion-app-E75, administracion-app-E78 y administracion-app-E81 (tarea 24.3): el título del grupo con su cuenta', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E75 — (%s) el título del grupo, el de TituloDeSeccion, con su cuenta en una píldora hundida',
    async (plataforma) => {
      jest.replaceProperty(Platform, 'OS', plataforma);
      await render(<TituloDeGrupo titulo="Activas" cuenta={2} />);

      // El título es el de TituloDeSeccion, sin cambiarlo.
      expect(screen.getByText('Activas')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.titulo_menor,
        fontWeight: tipografia.peso.fuerte,
      });
      expect(screen.getByTestId('titulo-de-grupo-cuenta')).toHaveStyle({
        backgroundColor: color.semantico.superficie_hundida,
        borderRadius: radio.pildora,
        minWidth: espaciado[5],
        alignItems: 'center',
      });
      expect(screen.getByText('2')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.menor,
        fontVariant: ['tabular-nums'],
        ...letra('cuerpo', 'fuerte'),
      });
      expect(enOrden(['Activas', '#titulo-de-grupo-cuenta', '2'])).toEqual(['Activas', '#titulo-de-grupo-cuenta', '2']);
    },
  );

  test('administracion-app-E78 — se anuncia como un encabezado con su título y su cuenta', async () => {
    await render(<TituloDeGrupo titulo="Por dar de alta" cuenta={2} />);

    expect(screen.getByRole('header', { name: 'Por dar de alta: 2' })).toBeOnTheScreen();
  });

  test('administracion-app-E75 — con varios grupos en la lista, cada cuenta lleva delante el testID de su grupo', async () => {
    await render(
      <>
        <TituloDeGrupo titulo="Pendientes" cuenta={1} testID="grupo-pendiente" />
        <TituloDeGrupo titulo="Activas" cuenta={2} testID="grupo-activa" />
      </>,
    );

    expect(within(screen.getByTestId('grupo-pendiente-cuenta')).getByText('1')).toBeOnTheScreen();
    expect(within(screen.getByTestId('grupo-activa-cuenta')).getByText('2')).toBeOnTheScreen();
  });

  test('administracion-app-E81 — el grupo de Comisiones lleva su cuenta como los demás', async () => {
    await render(<TituloDeGrupo titulo="Sin comisión que les aplique" cuenta={1} />);

    expect(screen.getByRole('header', { name: 'Sin comisión que les aplique: 1' })).toBeOnTheScreen();
    expect(within(screen.getByTestId('titulo-de-grupo-cuenta')).getByText('1')).toBeOnTheScreen();
  });
});

describe('administracion-app-E78 (tarea 24.4): la tarjeta de un pendiente', () => {
  const PENDIENTE = { codigo: 'pendiente', nombre: 'Pendiente', tono: color.estado.atencion };

  test.each(PLATAFORMAS)(
    'administracion-app-E78 — (%s) borde ámbar a la izquierda, su nombre, su insignia, su detalle y el botón secundario',
    async (plataforma) => {
      jest.replaceProperty(Platform, 'OS', plataforma);
      await render(
        <TarjetaDePendiente
          nombre="Repartidor de prueba 4"
          estado={PENDIENTE}
          detalle="Sin plaza"
          accion="Revisar y dar de alta"
          alTocar={() => {}}
        />,
      );

      expect(screen.getByTestId('tarjeta-de-pendiente')).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderWidth: grosor.control,
        borderColor: color.semantico.borde,
        borderLeftWidth: espaciado[1],
        borderLeftColor: color.estado.atencion,
        borderRadius: radio.grande,
        padding: espaciado[4],
        gap: espaciado[3],
      });
      expect(screen.getByText('Repartidor de prueba 4')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.cuerpo,
        ...letra('titulares', 'fuerte'),
      });
      expect(screen.getByText('Pendiente')).toHaveStyle({ color: color.estado.atencion });
      expect(screen.getByText('Sin plaza')).toHaveStyle({
        color: color.semantico.texto_suave,
        fontSize: tipografia.escala.menor,
      });
      expect(enOrden(['Repartidor de prueba 4', 'Pendiente', 'Sin plaza', 'Revisar y dar de alta'])).toEqual([
        'Repartidor de prueba 4',
        'Pendiente',
        'Sin plaza',
        'Revisar y dar de alta',
      ]);

      // El botón es el secundario de la app, de 44 pt o más.
      const boton = screen.getByRole('button', { name: 'Revisar y dar de alta' });
      expect(estiloPlano(boton).minHeight).toBeGreaterThanOrEqual(accesibilidad.area_tactil_minima_pt_ios);
      expect(boton).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderColor: color.semantico.borde_fuerte,
      });
    },
  );

  test('administracion-app-E78 — el botón avisa al tocarlo, y el lector de pantalla lee lo que la pantalla le dé', async () => {
    const alTocar = jest.fn();
    const usuario = userEvent.setup();
    await render(
      <TarjetaDePendiente
        nombre="Repartidor de prueba 3"
        estado={PENDIENTE}
        detalle="Sin plaza"
        accion="Revisar y dar de alta"
        accionParaLeer="Anuncio de la prueba"
        alTocar={alTocar}
      />,
    );

    await usuario.press(screen.getByRole('button', { name: 'Anuncio de la prueba' }));

    expect(alTocar).toHaveBeenCalledTimes(1);
  });
});

describe('administracion-app-E77 (tarea 24.4): la foto principal de la ficha', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E77 — (%s) la foto arriba, con "1 de N fotos" en un letrero de superficie, con texto y borde',
    async (plataforma) => {
      jest.replaceProperty(Platform, 'OS', plataforma);
      await render(
        <FotoPrincipal url="file:///foto-de-prueba.jpg" fotos={3} paraLeer="Foto principal de la lavandería">
          <Text>Lavandería de prueba</Text>
        </FotoPrincipal>,
      );

      const foto = screen.getByRole('image', { name: 'Foto principal de la lavandería' });
      expect(foto.props.source).toEqual({ uri: 'file:///foto-de-prueba.jpg' });
      expect(foto).toHaveProp('resizeMode', 'cover');

      const letrero = screen.getByTestId('foto-principal-letrero');
      expect(letrero).toHaveStyle({
        position: 'absolute',
        backgroundColor: color.semantico.superficie,
        borderWidth: grosor.control,
        borderColor: color.semantico.borde,
        borderRadius: radio.pildora,
      });
      // Sin opacidad: los tokens tal cual.
      expect(estiloPlano(letrero).opacity).toBeUndefined();
      expect(within(letrero).getByText('1 de 3 fotos')).toHaveStyle({
        color: color.semantico.texto,
        fontSize: tipografia.escala.menor,
        ...letra('cuerpo', 'semifuerte'),
      });

      // La tarjeta: la foto arriba y, debajo, lo que recibe.
      expect(screen.getByTestId('foto-principal')).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderWidth: grosor.control,
        borderColor: color.semantico.borde,
        borderRadius: radio.grande,
        overflow: 'hidden',
      });
      expect(enOrden(['#foto-principal-area', '1 de 3 fotos', 'Lavandería de prueba'])).toEqual([
        '#foto-principal-area',
        '1 de 3 fotos',
        'Lavandería de prueba',
      ]);
      // Mientras la foto llega, su lugar va en el color hundido.
      expect(screen.getByTestId('foto-principal-area')).toHaveStyle({
        backgroundColor: color.semantico.superficie_hundida,
      });
    },
  );

  test('administracion-app-E77 — con una sola foto, "1 de 1 foto"', async () => {
    await render(<FotoPrincipal url="file:///foto-de-prueba.jpg" fotos={1} paraLeer="Foto principal" />);

    expect(screen.getByText('1 de 1 foto')).toBeOnTheScreen();
  });
});

describe('administracion-app-E77 (tarea 24.4): los días de la semana de la ficha', () => {
  test.each(PLATAFORMAS)(
    'administracion-app-E77 — (%s) los siete días, de Lu a Do: los que tienen ventanas, llenos del color de acción; los que no, con borde',
    async (plataforma) => {
      jest.replaceProperty(Platform, 'OS', plataforma);
      await render(<DiasDeLaSemana llenos={[1, 2, 3, 4, 5, 6]} sinNada="sin ventanas" />);

      const dias = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
      expect(enOrden(dias)).toEqual(dias);

      for (const dia of ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']) {
        const lleno = screen.getByLabelText(dia);
        expect(lleno).toHaveStyle({
          backgroundColor: color.semantico.accion,
          borderRadius: radio.medio,
          height: espaciado[6] + espaciado[2],
          flex: 1,
        });
        expect(estiloPlano(lleno).borderWidth).toBeUndefined();
      }
      expect(within(screen.getByLabelText('lunes')).getByText('Lu')).toHaveStyle({
        color: color.semantico.accion_texto,
        fontSize: tipografia.escala.menor,
        ...letra('cuerpo', 'fuerte'),
      });

      const domingo = screen.getByLabelText('domingo: sin ventanas');
      expect(domingo).toHaveStyle({
        backgroundColor: color.semantico.superficie,
        borderWidth: grosor.control,
        borderColor: color.semantico.borde_fuerte,
      });
      expect(within(domingo).getByText('Do')).toHaveStyle({
        color: color.semantico.texto_suave,
        fontSize: tipografia.escala.menor,
        ...letra('cuerpo', 'semifuerte'),
      });
    },
  );

  test('administracion-app-E77 — sin ninguno lleno, los siete van con borde y lo dicen', async () => {
    await render(<DiasDeLaSemana llenos={[]} sinNada="sin ventanas" />);

    for (const dia of ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']) {
      expect(screen.getByLabelText(`${dia}: sin ventanas`)).toHaveStyle({ backgroundColor: color.semantico.superficie });
    }
  });

  test('administracion-app-E77 — su texto va debajo de los días, en el texto de la ficha', async () => {
    await render(
      <DiasDeLaSemana llenos={[1, 2, 3, 4, 5, 6]} sinNada="sin ventanas" texto="Lunes a sábado, de 09:00 a 18:00" />,
    );

    expect(enOrden(['Do', 'Lunes a sábado, de 09:00 a 18:00'])).toEqual(['Do', 'Lunes a sábado, de 09:00 a 18:00']);
    expect(screen.getByText('Lunes a sábado, de 09:00 a 18:00')).toHaveStyle({
      color: color.semantico.texto,
      fontSize: tipografia.escala.cuerpo,
    });
  });
});
