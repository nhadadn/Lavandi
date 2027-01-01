// theme.ts frente a su fuente (vault/arquitectura/adr/ADR-0013-adaptador-de-tokens.md): que nadie lo edite a mano, que
// los pares de contraste del design system sigan cumpliendo después de generar y que ningún color se escriba fuera de él.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { luzDeFondo } from '../../src/piezas/Ambiente';
import { tema } from '../../src/tema/theme';

const RAIZ = path.resolve(__dirname, '..', '..');
const TOKENS = path.resolve(RAIZ, '..', 'vault', 'design-system', 'tokens.json');
const THEME = path.join(RAIZ, 'src', 'tema', 'theme.ts');
const SCRIPT = path.resolve(RAIZ, '..', 'herramientas', 'tokens', 'generar.js');

describe('ADR-0013: theme.ts corresponde a tokens.json', () => {
  test('ADR-0013 — theme.ts es exactamente lo que genera tokens.json (si falla, corre `npm run tokens`)', () => {
    // Se genera aparte, con node, y se compara: la prueba no reescribe el theme.ts que revisa.
    const carpeta = mkdtempSync(path.join(os.tmpdir(), 'tema-'));
    try {
      const destino = path.join(carpeta, 'theme.ts');
      const corrida = spawnSync(process.execPath, [SCRIPT, TOKENS, destino], { encoding: 'utf8' });
      expect(corrida.stderr).toBe('');

      // En Windows, git puede dejar el archivo con fin de línea \r\n: no es una edición.
      const actual = readFileSync(THEME, 'utf8').replace(/\r\n/g, '\n');
      expect(actual).toBe(readFileSync(destino, 'utf8'));
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });
});

// Los pares de vault/design-system/design-system.md ("Resultados completos", modo claro), más Agua Profundo sobre
// Hueso (accion / fondo), el de 4.51:1 que cita el ADR-0013. El umbral sale de los tokens de accesibilidad.
type Umbral = 'contraste_minimo_texto_normal' | 'contraste_minimo_componente';
const { semantico, estado, pedido } = tema.color;
const PARES: [string, string, string, Umbral][] = [
  ['texto', semantico.texto, 'fondo', 'contraste_minimo_texto_normal'],
  ['texto', semantico.texto, 'superficie', 'contraste_minimo_texto_normal'],
  ['texto', semantico.texto, 'superficie_elevada', 'contraste_minimo_texto_normal'],
  ['texto_suave', semantico.texto_suave, 'superficie', 'contraste_minimo_texto_normal'],
  ['texto_suave', semantico.texto_suave, 'fondo', 'contraste_minimo_texto_normal'],
  ['texto_deshabilitado', semantico.texto_deshabilitado, 'superficie', 'contraste_minimo_componente'],
  ['accion_texto', semantico.accion_texto, 'accion', 'contraste_minimo_texto_normal'],
  ['accion', semantico.accion, 'superficie', 'contraste_minimo_texto_normal'],
  ['accion', semantico.accion, 'fondo', 'contraste_minimo_texto_normal'],
  ['borde_fuerte', semantico.borde_fuerte, 'superficie', 'contraste_minimo_componente'],
  ['foco', semantico.foco, 'superficie', 'contraste_minimo_componente'],
  ['estado exito', estado.exito, 'superficie', 'contraste_minimo_texto_normal'],
  ['estado atencion', estado.atencion, 'superficie', 'contraste_minimo_texto_normal'],
  ['estado error', estado.error, 'superficie', 'contraste_minimo_texto_normal'],
  ['estado informacion', estado.informacion, 'superficie', 'contraste_minimo_texto_normal'],
  ['pedido confirmado', pedido.confirmado, 'superficie', 'contraste_minimo_texto_normal'],
  ['pedido recolectado', pedido.recolectado, 'superficie', 'contraste_minimo_texto_normal'],
  ['pedido en_proceso', pedido.en_proceso, 'superficie', 'contraste_minimo_texto_normal'],
  ['pedido listo', pedido.listo, 'superficie', 'contraste_minimo_texto_normal'],
  ['pedido entregado', pedido.entregado, 'superficie', 'contraste_minimo_texto_normal'],
];

// Luminancia relativa y razón de contraste de WCAG 2.1.
function luminancia(hex: string): number {
  const canales = [1, 3, 5].map((inicio) => parseInt(hex.slice(inicio, inicio + 2), 16) / 255);
  const [r, g, b] = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (oscura + 0.05);
}

describe('ADR-0013: los pares de contraste del design system cumplen con el tema generado', () => {
  test.each(PARES)('ADR-0013 — %s (%s) sobre %s cumple %s', (_nombre, color, fondo, umbral) => {
    const sobre = semantico[fondo as keyof typeof semantico];

    expect(contraste(color, sobre)).toBeGreaterThanOrEqual(tema.accesibilidad[umbral]);
  });
});

// La adenda del 2026-12-29 (C-362): el texto sobre el panel translúcido y sobre el botón con relieve. El panel deja ver
// lo que tiene debajo, así que se mide en su peor caso: encima de negro.
describe('ADR-0013: el texto se lee sobre el panel translúcido y sobre el botón principal', () => {
  const NEGRO = '#000000';

  // El color que se ve al poner uno con transparencia (#RRGGBBAA) encima de otro.
  function encima(conAlfa: string, fondo: string): string {
    const alfa = parseInt(conAlfa.slice(7, 9), 16) / 255;
    const canales = [1, 3, 5].map((i) =>
      Math.round(parseInt(conAlfa.slice(i, i + 2), 16) * alfa + parseInt(fondo.slice(i, i + 2), 16) * (1 - alfa)),
    );
    return `#${canales.map((canal) => canal.toString(16).padStart(2, '0')).join('')}`;
  }

  test.each([
    ['texto', semantico.texto],
    ['texto_suave', semantico.texto_suave],
  ])('ADR-0013 — %s sobre el panel cumple aun con negro debajo', (_nombre, tono) => {
    const panel = encima(tema.color.translucido.panel, NEGRO);

    expect(contraste(tono, panel)).toBeGreaterThanOrEqual(tema.accesibilidad.contraste_minimo_texto_normal);
  });

  // Los enlaces y el nombre del módulo usan accion_hover: accion es para rellenos y para texto sobre una tarjeta.
  test.each([
    ['texto', semantico.texto],
    ['texto_suave', semantico.texto_suave],
    ['accion_hover', semantico.accion_hover],
    ['error', tema.color.estado.error],
    ['exito', tema.color.estado.exito],
    ['atencion', tema.color.estado.atencion],
  ])('base-E16 — %s cumple sobre el centro de cada mancha de la luz de fondo', (_nombre, tono) => {
    // En la luz con tono, solo se lee encima el texto común; el estado va en letra muy grande.
    const comunes: string[] = [semantico.texto, semantico.texto_suave, semantico.accion_hover];
    const luces = [luzDeFondo(), ...(comunes.includes(tono) ? Object.values(tema.color.pedido).map((estado) => luzDeFondo(estado)) : [])];
    const manchas = luces.flatMap((luz) => luz.match(/#[0-9A-Fa-f]{8} 0%/g) ?? []).map((mancha) => mancha.slice(0, 9));

    expect(manchas.length).toBeGreaterThanOrEqual(2);
    for (const mancha of manchas) {
      expect(contraste(tono, encima(mancha, semantico.fondo))).toBeGreaterThanOrEqual(
        tema.accesibilidad.contraste_minimo_texto_normal,
      );
    }
  });

  // "Tu pedido" (estados-E36): el nombre del estado, de 44, va sobre la luz de su propio color. Es texto grande: 3:1.
  test.each(Object.entries(tema.color.pedido))(
    'base-E16 — el nombre del estado %s, en grande, cumple sobre la luz de su color',
    (_estado, tono) => {
      const [centro] = luzDeFondo(tono).match(/#[0-9A-Fa-f]{8}/) ?? [];

      expect(tema.tipografia.escala.despliegue_mayor).toBeGreaterThanOrEqual(24);
      expect(contraste(tono, encima(centro as string, semantico.fondo))).toBeGreaterThanOrEqual(
        tema.accesibilidad.contraste_minimo_texto_grande,
      );
    },
  );

  test('ADR-0013 — el texto del botón principal cumple en los dos extremos de su degradado', () => {
    const extremos = tema.degradado.accion.match(/#[0-9A-Fa-f]{6}/g) ?? [];

    expect(extremos).toHaveLength(2);
    for (const extremo of extremos) {
      expect(contraste(semantico.accion_texto, extremo)).toBeGreaterThanOrEqual(
        tema.accesibilidad.contraste_minimo_texto_normal,
      );
    }
  });
});

describe('ADR-0013: ningún color se escribe a mano fuera de theme.ts', () => {
  test('ADR-0013 — el código de la app no trae colores sueltos', () => {
    const archivos = archivosDeCodigo().filter((archivo) => path.resolve(archivo) !== path.resolve(THEME));
    expect(archivos.length).toBeGreaterThan(0);

    // Textos con un hexadecimal ('#FFF') o una función de color de CSS ('rgba(…)'), y propiedades de color con un
    // texto literal (color: 'red', tintColor="red").
    const colorSuelto = /['"`]\s*(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?)\()|color\s*[:=]\s*\{?\s*['"`]/i;
    const hallazgos = archivos.filter((archivo) => colorSuelto.test(readFileSync(archivo, 'utf8')));
    expect(hallazgos).toEqual([]);
  });
});

// El código de las pantallas: la entrada, el componente raíz, app/ y src/. Queda fuera app.config.ts: el fondo de su
// ícono adaptable (#E6F4FE) es el marcador neutro de la plantilla de Expo, que espera a la marca junto con el ícono
// (openspec/changes/base-tecnica/design.md, pregunta abierta 3), y no es un color del design system.
function archivosDeCodigo(): string[] {
  const raiz = ['index.ts', 'App.tsx']
    .map((archivo) => path.join(RAIZ, archivo))
    .filter((archivo) => existsSync(archivo));
  return [...raiz, ...recorrer(path.join(RAIZ, 'app')), ...recorrer(path.join(RAIZ, 'src'))];
}

function recorrer(carpeta: string): string[] {
  if (!existsSync(carpeta)) {
    return [];
  }
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = path.join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) {
      return recorrer(ruta);
    }
    return /\.(ts|tsx|js|jsx)$/.test(nombre) ? [ruta] : [];
  });
}
