// Las fotos de evidencia con que un socio marca Recolectado: la lavandería (estados-E25) y el repartidor
// (repartidor-E32 a E36). Lo pidió Arthur el 2026-12-07 (C-257 y C-263, que cierran DD-110): el contrato guarda "las
// evidencias de entrega" (NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3) y no dice nada de la recolección. Las fotos solo
// se toman con la cámara (src/piezas/CampoDeFotos.tsx) y viajan con el botón, en multipart; el servidor las guarda y
// marca el pedido en la misma operación, y sin ellas no lo marca.
//
// Aquí vive lo que comparten los dos módulos: cuántas fotos pide el paso, como lo da el servidor en "siguiente"; cómo
// van en el formulario; dónde viene su error; y los textos de la pantalla.
import type { ErroresPorCampo } from '../configuracion/api';
import { agregarFoto } from '../configuracion/foto-del-formulario';
import { esObjeto } from '../configuracion/lectura';

/** El estado del botón Recolectado, que siempre lleva sus fotos. */
export const ESTADO_RECOLECTADO = 'recolectado';

/** El campo de las fotos en la API: "fotos[0]", "fotos[1]"…; sus errores, en "fotos" o en "fotos.N". */
export const CAMPO_DE_LAS_FOTOS = 'fotos';

/** Cuántas fotos pide el paso, de la configuración del servidor (repartidor-E33). */
export interface FotosDelPaso {
  minimo: number;
  maximo: number;
}

/**
 * Cuántas fotos pide el paso, como las da el servidor en "siguiente.fotos": sin el dato, null (el paso no las pide);
 * con uno fuera del contrato, undefined. El mínimo es de una en adelante y el máximo no es menor que el mínimo.
 */
export function leerFotosDelPaso(datos: unknown): FotosDelPaso | null | undefined {
  if (datos === undefined) {
    return null;
  }
  if (!esObjeto(datos) || !esConteo(datos.minimo) || !esConteo(datos.maximo)) {
    return undefined;
  }
  return datos.minimo >= 1 && datos.maximo >= datos.minimo ? { minimo: datos.minimo, maximo: datos.maximo } : undefined;
}

/** Recolectado en un formulario multipart: el estado y cada foto, ya comprimida, en su lugar. */
export function formularioDeLaRecoleccion(campoDelEstado: string, fotos: { uri: string }[]): FormData {
  const formulario = new FormData();
  formulario.append(campoDelEstado, ESTADO_RECOLECTADO);
  fotos.forEach((foto, lugar) => agregarFoto(formulario, `${CAMPO_DE_LAS_FOTOS}[${lugar}]`, foto));
  return formulario;
}

/** El primer error de las fotos de un 422: el de la lista ("fotos") o el de una de ellas ("fotos.N"). */
export function errorDeLasFotos(errores: ErroresPorCampo): string | undefined {
  const campo = Object.keys(errores).find(
    (uno) => uno === CAMPO_DE_LAS_FOTOS || uno.startsWith(`${CAMPO_DE_LAS_FOTOS}.`),
  );
  return campo ? errores[campo]?.[0] : undefined;
}

// Un conteo: un número entero, cero o más.
function esConteo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= 0;
}

/**
 * Los textos de la recolección, los mismos para la lavandería y el repartidor. Las fotos solo se toman con la cámara;
 * sin permiso, se da en los ajustes del teléfono. Sin fotos, el botón no se puede tocar y dice qué falta, como el
 * rechazo sin motivo.
 */
export const TEXTOS_DE_LA_RECOLECCION = {
  titulo: 'Recolectar pedido',
  paraQue: 'Toma fotos de la ropa que recolectas. Al terminar se guardan y el pedido pasa a Recolectado.',
  fotos: 'Fotos de lo que recolectas',
  tomarFoto: 'Tomar foto',
  tomarOtraFoto: 'Tomar otra foto',
  quitar: 'Quitar',
  sinPermisoDeLaCamara: 'Sin permiso de la cámara no podemos tomar la foto. Puedes darlo en los ajustes del teléfono.',
  fotoNoPreparada: 'No pudimos preparar la foto. Intenta con otra.',
  terminar: 'Terminar',
  // Abierta sin el pedido, o con uno que ya no espera Recolectado: no hay qué recolectar.
  yaCambio: 'El pedido ya cambió. Revisa cómo está.',
} as const;

/** "Toma de 1 a 5 fotos.": cuántas fotos de lo que recolecta pide el servidor. */
export function cuantasFotos({ minimo, maximo }: FotosDelPaso): string {
  if (minimo === maximo) {
    return `Toma ${minimo} ${minimo === 1 ? 'foto' : 'fotos'}.`;
  }
  return `Toma de ${minimo} a ${maximo} fotos.`;
}

/** "Toma una foto para terminar": lo que dice "Terminar" mientras faltan fotos. */
export function faltanFotos(minimo: number): string {
  return minimo === 1 ? 'Toma una foto para terminar' : `Toma ${minimo} fotos para terminar`;
}

/** "Foto 2 de lo que recolectas": lo que lee el lector de pantalla de cada miniatura. */
export function fotoDeLaRecoleccion(lugar: number): string {
  return `Foto ${lugar} de lo que recolectas`;
}

/** "Quitar la foto 2": lo que lee el lector de pantalla del botón Quitar de cada miniatura. */
export function quitarLaFoto(lugar: number): string {
  return `Quitar la foto ${lugar}`;
}
