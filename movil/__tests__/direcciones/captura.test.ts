// Spec: openspec/changes/direcciones/specs/direcciones/spec.md, direcciones-E22, E25, E27 y E28 (tareas 3.4 y 6.2). La
// regla con la que la sugerencia llena la dirección nueva, en src/direcciones/captura.ts: el pin manda, y lo que la
// persona corrige después de moverlo se respeta hasta que lo vuelva a mover (C-291); elegir una sugerencia de la calle
// hace lo mismo (C-292).
import type { SugerenciaDeDireccion } from '../../src/direcciones/api';
import {
  CAPTURA_INICIAL,
  conElCodigoPostal,
  elegirElLugar,
  empezarAElegir,
  escribir,
  llenarConLaSugerencia,
  marcarEscrito,
  municipioDelCodigoPostal,
  olvidarLoEscrito,
  type Captura,
} from '../../src/direcciones/captura';

const TORREON = { codigo: '05035', nombre: 'Torreón', estado: { codigo: '05', nombre: 'Coahuila de Zaragoza' } };

const SUGERENCIA: SugerenciaDeDireccion = {
  calle: 'Avenida de prueba',
  numero_exterior: '123',
  colonia: 'Colonia de prueba',
  codigo_postal: '27000',
  municipio: TORREON,
  latitud: null,
  longitud: null,
  fuente: 'openstreetmap',
};

const LUGAR = { id_lugar: 'W1', sesion: '6f1c2a9e-3b7d-4c5e-9a1f-2d8b7e4c6a10' };

const VACIA: SugerenciaDeDireccion = {
  calle: null,
  numero_exterior: null,
  colonia: null,
  codigo_postal: null,
  municipio: null,
  latitud: null,
  longitud: null,
  fuente: null,
};

describe('direcciones-E25: la sugerencia llena la dirección', () => {
  test('direcciones-E25 — llena la calle, el número, la colonia, el código postal y el municipio, y anota qué llenó y de dónde salió', () => {
    const llena = llenarConLaSugerencia(CAPTURA_INICIAL, SUGERENCIA);

    expect(llena.senas).toEqual({
      calle: 'Avenida de prueba',
      numero_exterior: '123',
      numero_interior: '',
      codigo_postal: '27000',
      colonia: 'Colonia de prueba',
      referencias: '',
    });
    expect(llena.municipio).toEqual({ codigo: '05035', texto: 'Torreón, Coahuila de Zaragoza', porLaApp: true });
    expect(llena.sugerida).toEqual({
      fuente: 'openstreetmap',
      campos: ['calle', 'numero_exterior', 'colonia', 'codigo_postal', 'municipio'],
    });
  });

  test('direcciones-E25 — si llena la colonia, quita la elegida de la lista anterior y la deja escrita', () => {
    const conLista: Captura = { ...CAPTURA_INICIAL, coloniaDeLaLista: '3', formaDeLaColonia: 'de-la-lista' };

    const llena = llenarConLaSugerencia(conLista, SUGERENCIA);

    expect(llena.coloniaDeLaLista).toBeNull();
    expect(llena.formaDeLaColonia).toBe('segun-lo-escrito');
  });
});

describe('direcciones-E27: una sugerencia vacía no cambia nada', () => {
  test('direcciones-E27 — sin fuente, todo se queda como estaba', () => {
    const escrita = escribir(CAPTURA_INICIAL, 'calle', 'Mi calle');

    expect(llenarConLaSugerencia(escrita, VACIA)).toBe(escrita);
  });
});

describe('direcciones-E19: otro código postal quita lo que la app puso con el anterior', () => {
  const llena = llenarConLaSugerencia(CAPTURA_INICIAL, SUGERENCIA);

  test('direcciones-E19 — al cambiar un código postal completo se quitan la colonia y el municipio que puso la app', () => {
    for (const codigo of ['34000', '2700', '']) {
      const cambiada = conElCodigoPostal(llena, codigo);

      expect(cambiada.senas).toMatchObject({ calle: 'Avenida de prueba', codigo_postal: codigo, colonia: '' });
      expect(cambiada.municipio).toBeNull();
    }
  });

  test('direcciones-E19 — lo que escribió o eligió la persona se queda, y escribir el mismo código postal no quita nada', () => {
    const escrita = marcarEscrito(
      { ...escribir(llena, 'colonia', 'Mi colonia'), municipio: { codigo: '10005', texto: 'Durango, Durango', porLaApp: false } },
      'municipio',
    );

    const cambiada = conElCodigoPostal(escrita, '34000');

    expect(cambiada.senas.colonia).toBe('Mi colonia');
    expect(cambiada.municipio?.codigo).toBe('10005');
    expect(conElCodigoPostal(llena, '27000')).toMatchObject({ senas: llena.senas, municipio: llena.municipio });
  });

  test('direcciones-E19 — completar un código postal no quita el municipio que ya trajo la sugerencia', () => {
    const sinCodigo = llenarConLaSugerencia(CAPTURA_INICIAL, { ...SUGERENCIA, codigo_postal: null });

    expect(conElCodigoPostal(conElCodigoPostal(sinCodigo, '2'), '27000').municipio?.codigo).toBe('05035');
  });

  test('direcciones-E19 — el municipio sale de las colonias si es uno solo, la persona escribió el código y no eligió otro', () => {
    const colonia = (codigo: string) => ({ nombre: 'Una', tipo: 'Colonia', municipio: { codigo, nombre: codigo } });
    const escrita = conElCodigoPostal(CAPTURA_INICIAL, '27000');

    expect(municipioDelCodigoPostal(escrita, [colonia('05035'), colonia('05035')])?.codigo).toBe('05035');
    expect(municipioDelCodigoPostal(escrita, [colonia('05035'), colonia('05017')])).toBeNull();
    expect(municipioDelCodigoPostal(escrita, [])).toBeNull();
    // El código postal que llenó la sugerencia ya trajo su municipio.
    expect(municipioDelCodigoPostal(llena, [colonia('10005')])).toBeNull();
  });
});

describe('direcciones-E28: el pin manda, y lo corregido después se respeta hasta moverlo', () => {
  test('direcciones-E28 — lo que la persona escribió o eligió después de mover el pin se queda; lo demás se llena', () => {
    let captura = escribir(CAPTURA_INICIAL, 'calle', 'Mi calle');
    captura = escribir(captura, 'numero_exterior', '');
    captura = marcarEscrito({ ...captura, municipio: { codigo: '10005', texto: 'Durango, Durango', porLaApp: false } }, 'municipio');

    const llena = llenarConLaSugerencia(captura, SUGERENCIA);

    expect(llena.senas.calle).toBe('Mi calle');
    // Lo borrado también es de la persona.
    expect(llena.senas.numero_exterior).toBe('');
    expect(llena.municipio?.codigo).toBe('10005');
    expect(llena.senas.colonia).toBe('Colonia de prueba');
    expect(llena.sugerida?.campos).toEqual(['colonia', 'codigo_postal']);
  });

  test('direcciones-E28 — al mover el pin, lo escrito se olvida y la sugerencia llena todo, también lo que trae vacío', () => {
    const corregida = escribir(llenarConLaSugerencia(CAPTURA_INICIAL, SUGERENCIA), 'calle', 'Mi calle');

    const otra = llenarConLaSugerencia(olvidarLoEscrito(corregida), {
      ...SUGERENCIA,
      calle: 'Otra calle',
      numero_exterior: null,
      municipio: null,
    });

    expect(otra.senas.calle).toBe('Otra calle');
    expect(otra.senas.numero_exterior).toBe('');
    expect(otra.municipio).toBeNull();
  });

  test('direcciones-E22 — elegir una sugerencia de la calle olvida lo escrito y llena todo, menos lo que la persona corrigió desde que la tocó; con su punto, queda el lugar', () => {
    const escrita = escribir(escribir(CAPTURA_INICIAL, 'numero_exterior', '99'), 'colonia', 'Colonia escrita');
    const tocada = escribir(empezarAElegir(escrita, 'Avenida de prueba'), 'colonia', 'Mi colonia');
    expect(tocada.senas.calle).toBe('Avenida de prueba');

    const elegida = elegirElLugar(tocada, { ...SUGERENCIA, latitud: 25.5, longitud: -103.4 }, LUGAR);

    expect(elegida.senas.numero_exterior).toBe('123');
    expect(elegida.senas.colonia).toBe('Mi colonia');
    expect(elegida.lugar).toEqual({ ...LUGAR, calle: 'Avenida de prueba' });
  });

  test('direcciones-E23 — al tocar una sugerencia se quita lo de otra dirección que no escribió la persona, por si sus señas no llegan', () => {
    const deOtra = llenarConLaSugerencia(CAPTURA_INICIAL, SUGERENCIA);

    const tocada = empezarAElegir(escribir(deOtra, 'numero_exterior', '99'), 'Calle nueva');

    expect(tocada.senas).toMatchObject({ calle: 'Calle nueva', numero_exterior: '99', colonia: '', codigo_postal: '' });
    expect(tocada.municipio).toBeNull();
    // El municipio que puso el código postal que escribió la persona es suyo.
    const conSuCodigo = { ...conElCodigoPostal(CAPTURA_INICIAL, '27000'), municipio: deOtra.municipio };
    expect(empezarAElegir(conSuCodigo, 'Calle nueva').municipio?.codigo).toBe('05035');
  });

  test('direcciones-E22 — si la persona escribe otro código postal mientras llegan las señas, su municipio no lo pisa la sugerencia', () => {
    const tocada = conElCodigoPostal(empezarAElegir(CAPTURA_INICIAL, 'Avenida de prueba'), '34000');
    const conSuMunicipio = { ...tocada, municipio: { codigo: '10005', texto: 'Durango, Durango', porLaApp: true } };

    expect(elegirElLugar(conSuMunicipio, SUGERENCIA, LUGAR)).toMatchObject({
      senas: { codigo_postal: '34000' },
      municipio: { codigo: '10005' },
    });
    expect(elegirElLugar(tocada, SUGERENCIA, LUGAR).municipio?.codigo).toBe('05035');
  });

  test('direcciones-E22 — sin punto, o si la persona cambió la calle mientras llegaban sus señas, no queda el lugar; y cambiar la calle después lo quita', () => {
    const tocada = empezarAElegir(CAPTURA_INICIAL, 'Avenida de prueba');

    expect(elegirElLugar(tocada, SUGERENCIA, LUGAR).lugar).toBeNull();
    expect(elegirElLugar(escribir(tocada, 'calle', 'Otra'), { ...SUGERENCIA, latitud: 25.5, longitud: -103.4 }, LUGAR).lugar).toBeNull();

    const conLugar = elegirElLugar(tocada, { ...SUGERENCIA, latitud: 25.5, longitud: -103.4 }, LUGAR);
    expect(escribir(conLugar, 'numero_exterior', '125').lugar).not.toBeNull();
    expect(escribir(conLugar, 'calle', 'Avenida de prueba Norte').lugar).toBeNull();
  });

  test('direcciones-E22 — si después el pin cambia la calle del lugar elegido, el lugar se quita', () => {
    const tocada = empezarAElegir(CAPTURA_INICIAL, 'Avenida de prueba');
    const conLugar = elegirElLugar(tocada, { ...SUGERENCIA, latitud: 25.5, longitud: -103.4 }, LUGAR);

    expect(llenarConLaSugerencia(olvidarLoEscrito(conLugar), SUGERENCIA).lugar).not.toBeNull();
    expect(llenarConLaSugerencia(olvidarLoEscrito(conLugar), { ...SUGERENCIA, calle: 'Calle del pin' }).lugar).toBeNull();
  });

  test('direcciones-E28 — el número interior y las referencias nunca se sugieren', () => {
    let captura = escribir(CAPTURA_INICIAL, 'numero_interior', '4');
    captura = olvidarLoEscrito(escribir(captura, 'referencias', 'Portón gris'));

    const llena = llenarConLaSugerencia(captura, SUGERENCIA);

    expect(llena.senas.numero_interior).toBe('4');
    expect(llena.senas.referencias).toBe('Portón gris');
  });
});
