// La captura de la dirección nueva (app/pedido/direccion-nueva.tsx): lo que lleva escrito el formulario, en un solo
// estado, para que la sugerencia del servidor lo llene sin pisar lo que la persona corrigió (C-291; direcciones-E25 y
// E28). Son funciones puras: la pantalla las usa con el estado anterior, así una respuesta que llega tarde nunca trabaja
// con lo que había antes.
//
// La regla, como la de las apps de viajes y de mapas que pidió Arthur: el pin manda. Cada vez que la persona mueve el
// pin, o pasa de "Escribirla" a "En el mapa", lo escrito se olvida (olvidarLoEscrito) y la sugerencia de ese punto llena
// todos los campos de la dirección: la calle, el número, la colonia, el código postal y el municipio. Lo que la
// sugerencia trae vacío queda vacío, para no quedarse con lo de otro punto. Un campo que la persona escribe, borra o
// elige después de mover el pin se respeta, hasta que lo vuelva a mover. Elegir una sugerencia de la calle en
// "Escribirla" hace lo mismo que mover el pin (C-292; direcciones-E22).
import type {
  ColoniaDelCatalogo,
  FuenteDeLaSugerencia,
  LugarElegido,
  SenasDeLaDireccion,
  SugerenciaDeDireccion,
} from './api';
import { municipioEnTexto } from './textos';

/** El código postal de México son cinco números (direcciones-E20). */
export const LARGO_DEL_CODIGO_POSTAL = 5;

/** Las señas que se escriben. El municipio se elige de la lista: se guarda aparte, con el texto que muestra el campo. */
export type SenasEscritas = Omit<SenasDeLaDireccion, 'municipio'>;

export const SIN_SENAS: SenasEscritas = {
  calle: '',
  numero_exterior: '',
  numero_interior: '',
  codigo_postal: '',
  colonia: '',
  referencias: '',
};

/**
 * El municipio elegido: el código que viaja y el texto que muestra el campo. porLaApp: lo eligió la app, con el código
 * postal o la colonia de la lista (direcciones-E19) o con la sugerencia (direcciones-E25), no la persona; así otro código
 * postal, otra colonia u otra sugerencia lo cambian.
 */
export interface MunicipioElegido {
  codigo: string;
  texto: string;
  porLaApp: boolean;
}

/**
 * Cómo se captura la colonia cuando su código postal trae colonias: de la lista, a mano, o según lo escrito (con la
 * colonia vacía, la lista; con algo escrito antes, a mano, para no esconderlo).
 */
export type FormaDeLaColonia = 'segun-lo-escrito' | 'de-la-lista' | 'a-mano';

/** Los campos que una sugerencia puede llenar. El número interior y las referencias no se sugieren. */
export type CampoSugerible = 'calle' | 'numero_exterior' | 'colonia' | 'codigo_postal' | 'municipio';

const CAMPOS_DE_TEXTO_SUGERIBLES = ['calle', 'numero_exterior', 'colonia', 'codigo_postal'] as const;

export interface Captura {
  senas: SenasEscritas;
  municipio: MunicipioElegido | null;
  /** La clave de la colonia elegida de la lista; null si se escribió a mano o no se eligió. */
  coloniaDeLaLista: string | null;
  formaDeLaColonia: FormaDeLaColonia;
  /** Los campos que escribió, borró o eligió la persona desde que movió el pin por última vez. */
  escritos: CampoSugerible[];
  /** Lo que llenó la última sugerencia, para avisarlo y dar su atribución; null si no llenó nada. */
  sugerida: { fuente: FuenteDeLaSugerencia; campos: CampoSugerible[] } | null;
  /**
   * La sugerencia que eligió la persona al escribir la calle, con la calle que dejó (C-292; direcciones-E22): viaja al
   * guardar, para que el servidor use su punto. Si la persona cambia la calle, se quita.
   */
  lugar: (LugarElegido & { calle: string }) | null;
}

export const CAPTURA_INICIAL: Captura = {
  senas: SIN_SENAS,
  municipio: null,
  coloniaDeLaLista: null,
  formaDeLaColonia: 'segun-lo-escrito',
  escritos: [],
  sugerida: null,
  lugar: null,
};

function esSugerible(campo: string): campo is CampoSugerible {
  return (CAMPOS_DE_TEXTO_SUGERIBLES as readonly string[]).includes(campo) || campo === 'municipio';
}

/** El campo es de la persona: lo escribió, lo borró o lo eligió desde que movió el pin por última vez. */
export function esDeLaPersona(captura: Captura, campo: CampoSugerible): boolean {
  return captura.escritos.includes(campo);
}

/** La persona movió el pin, o pasó al mapa: la sugerencia de ese punto vuelve a llenar todos los campos. */
export function olvidarLoEscrito(captura: Captura): Captura {
  return captura.escritos.length === 0 ? captura : { ...captura, escritos: [] };
}

/** Anota que la persona escribió o eligió el campo. */
export function marcarEscrito(captura: Captura, campo: keyof SenasDeLaDireccion): Captura {
  if (!esSugerible(campo) || captura.escritos.includes(campo)) {
    return captura;
  }
  return { ...captura, escritos: [...captura.escritos, campo] };
}

/** La persona escribe en un campo de texto. Si cambia la calle del lugar que eligió, el lugar se quita (direcciones-E22). */
export function escribir(captura: Captura, campo: keyof SenasEscritas, texto: string): Captura {
  const lugar = campo === 'calle' && captura.lugar && captura.lugar.calle !== texto ? null : captura.lugar;
  return marcarEscrito({ ...captura, senas: { ...captura.senas, [campo]: texto }, lugar }, campo);
}

/**
 * La persona escribe el código postal: solo números, hasta cinco. Si había uno completo y cambia, se quitan la colonia y
 * el municipio que eran de él: la que se eligió de su lista y lo que puso la app; lo que escribió o eligió la persona se
 * queda (direcciones-E19). Sin catálogo que ponga los nuevos (la edición de la administración), no se quita nada. Aunque
 * no cambie, da una captura nueva: así el campo se dibuja otra vez y borra lo que no era número.
 */
export function conElCodigoPostal(captura: Captura, texto: string, conCatalogo = true): Captura {
  const codigo = texto.replace(/\D/g, '').slice(0, LARGO_DEL_CODIGO_POSTAL);
  const siguiente = { ...escribir(captura, 'codigo_postal', codigo) };
  if (codigo === captura.senas.codigo_postal || !conCatalogo) {
    return siguiente;
  }
  const habiaUnoCompleto = captura.senas.codigo_postal.length === LARGO_DEL_CODIGO_POSTAL;
  const quitaLaColonia =
    habiaUnoCompleto && (captura.coloniaDeLaLista !== null || !esDeLaPersona(captura, 'colonia'));
  return {
    ...siguiente,
    senas: { ...siguiente.senas, colonia: quitaLaColonia ? '' : captura.senas.colonia },
    municipio: habiaUnoCompleto && captura.municipio?.porLaApp ? null : captura.municipio,
    coloniaDeLaLista: null,
    formaDeLaColonia: 'segun-lo-escrito',
  };
}

/**
 * El municipio que pone la app con las colonias del código postal que escribió la persona (C-358; direcciones-E19): el
 * de todas, si es uno solo y la persona no eligió otro. null si no hay qué poner. Con el código postal que llenó una
 * sugerencia, o con el que ya estaba guardado, tampoco: su municipio vino con él.
 */
export function municipioDelCodigoPostal(
  captura: Captura,
  colonias: readonly ColoniaDelCatalogo[],
): ColoniaDelCatalogo['municipio'] | null {
  const [primera] = colonias;
  const esDeLaPersonaElMunicipio = captura.municipio !== null && !captura.municipio.porLaApp;
  if (!primera || esDeLaPersonaElMunicipio || !esDeLaPersona(captura, 'codigo_postal')) {
    return null;
  }
  return colonias.every(({ municipio }) => municipio.codigo === primera.municipio.codigo) ? primera.municipio : null;
}

/** La persona elige su colonia de la lista de su código postal: queda con el nombre del catálogo (direcciones-E19). */
export function conLaColoniaDeLaLista(captura: Captura, clave: string, colonia: ColoniaDelCatalogo): Captura {
  return { ...escribir(captura, 'colonia', colonia.nombre), coloniaDeLaLista: clave, formaDeLaColonia: 'de-la-lista' };
}

/** La persona elige el municipio de la lista del territorio (direcciones-E17). */
export function conElMunicipio(captura: Captura, codigo: string, texto: string): Captura {
  return marcarEscrito({ ...captura, municipio: { codigo, texto, porLaApp: false } }, 'municipio');
}

/**
 * La persona toca una sugerencia de la calle (direcciones-E22): como mover el pin, lo escrito se olvida y la calle
 * queda con el texto de la sugerencia mientras llegan sus señas. El lugar anterior se quita, y también lo que no escribió
 * la persona, que es de otra dirección (la guardada o la de otra sugerencia): si las señas no llegan, no se mezclan
 * (direcciones-E23).
 */
export function empezarAElegir(captura: Captura, principal: string): Captura {
  const senas = { ...captura.senas, calle: principal };
  for (const campo of ['numero_exterior', 'colonia', 'codigo_postal'] as const) {
    if (!esDeLaPersona(captura, campo)) {
      senas[campo] = '';
    }
  }
  // El que puso el código postal que escribió la persona es de esa dirección.
  const esSuMunicipio = esDeLaPersona(captura, 'municipio') || esDeLaPersona(captura, 'codigo_postal');
  return {
    ...olvidarLoEscrito(captura),
    senas,
    municipio: esSuMunicipio ? captura.municipio : null,
    lugar: null,
  };
}

/**
 * Llegaron las señas de la sugerencia elegida (direcciones-E22): llenan todos los campos, menos lo que la persona
 * corrigió desde que la tocó. Si trae su punto y la calle no cambió, el lugar queda para guardarla sin geocodificar.
 */
export function elegirElLugar(captura: Captura, sugerencia: SugerenciaDeDireccion, lugar: LugarElegido): Captura {
  const llena = llenarConLaSugerencia(captura, { ...sugerencia, calle: sugerencia.calle ?? captura.senas.calle });
  const conPunto = sugerencia.fuente !== null && sugerencia.latitud !== null && sugerencia.longitud !== null;
  return {
    ...llena,
    lugar: conPunto && !esDeLaPersona(captura, 'calle') ? { ...lugar, calle: llena.senas.calle } : null,
  };
}

/**
 * Llena con la sugerencia todos los campos de la dirección, menos los que la persona corrigió desde que movió el pin
 * (direcciones-E25 y E28). Lo que la sugerencia trae vacío deja vacío el campo, para no quedarse con lo de un punto
 * anterior. Una sugerencia vacía, sin fuente, no cambia nada (direcciones-E27). Si llena la colonia, se escribe: la
 * lista de su código postal se ofrece con "Elegir de la lista".
 */
export function llenarConLaSugerencia(captura: Captura, sugerencia: SugerenciaDeDireccion): Captura {
  if (sugerencia.fuente === null) {
    return captura;
  }
  const senas = { ...captura.senas };
  const campos: CampoSugerible[] = [];
  for (const campo of CAMPOS_DE_TEXTO_SUGERIBLES) {
    if (esDeLaPersona(captura, campo)) {
      continue;
    }
    senas[campo] = sugerencia[campo] ?? '';
    if (senas[campo] !== '') {
      campos.push(campo);
    }
  }
  let municipio = captura.municipio;
  // Si la persona escribió otro código postal mientras llegaban las señas, el municipio que ya puso es el suyo.
  const loPusoSuCodigoPostal = municipio !== null && esDeLaPersona(captura, 'codigo_postal');
  if (!esDeLaPersona(captura, 'municipio') && !loPusoSuCodigoPostal) {
    municipio = sugerencia.municipio
      ? { codigo: sugerencia.municipio.codigo, texto: municipioEnTexto(sugerencia.municipio), porLaApp: true }
      : null;
    if (municipio) {
      campos.push('municipio');
    }
  }
  const llenaLaColonia = !esDeLaPersona(captura, 'colonia');
  return {
    ...captura,
    senas,
    municipio,
    // Si la sugerencia cambió la calle del lugar elegido, ese lugar ya no es el de la dirección (direcciones-E22).
    lugar: captura.lugar && captura.lugar.calle === senas.calle ? captura.lugar : null,
    coloniaDeLaLista: llenaLaColonia ? null : captura.coloniaDeLaLista,
    formaDeLaColonia: llenaLaColonia ? 'segun-lo-escrito' : captura.formaDeLaColonia,
    sugerida: campos.length > 0 ? { fuente: sugerencia.fuente, campos } : null,
  };
}
