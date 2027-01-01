// La ayuda para escribir una dirección, la misma en la dirección nueva del pedido (app/pedido/direccion-nueva.tsx) y en
// la del negocio que registra o edita su socio (src/alta-lavanderias/FormularioDeLaLavanderia.tsx; C-358,
// alta-lavanderias-E42 y E43):
//
// - mientras se escribe la calle, sugerencias del territorio; elegir una llena todos los campos (C-292; direcciones-E21
//   y E22);
// - con los cinco números del código postal, sus colonias para elegir y su municipio puesto (C-238 y C-358;
//   direcciones-E19 y E20);
// - los municipios, de la lista del territorio (direcciones-E17).
//
// Lo escrito vive en la Captura de cada pantalla (captura.ts); aquí están las consultas y lo que cada una le cambia. Los
// campos se dibujan con CamposDelTerritorio.tsx y ListaDeSugerencias.tsx.
import { useState } from 'react';

import { anunciar } from '../piezas/Selector';
import type { ColoniaDelCatalogo, FuenteDeLaSugerencia, LugarSugerido } from './api';
import {
  conElCodigoPostal,
  conElMunicipio,
  conLaColoniaDeLaLista,
  elegirElLugar,
  empezarAElegir,
  escribir,
  municipioDelCodigoPostal,
  type Captura,
  type SenasEscritas,
} from './captura';
import { municipioEnTexto } from './textos';
import { useColonias, type EstadoDeLasColonias } from './useColonias';
import { useMunicipios, type EstadoDeLosMunicipios } from './useMunicipios';
import { useSugerenciasDeCalle } from './useSugerenciasDeCalle';

interface Opciones {
  /** La etiqueta del municipio en la pantalla, para anunciar el que pone la app. */
  etiquetaDelMunicipio: string;
  /** Si mientras se escribe la calle se piden sugerencias. */
  conSugerencias: boolean;
  /** Si con el código postal se piden sus colonias. */
  conColonias?: boolean;
  /** La lavandería del pedido, para ordenar primero lo cercano. */
  lavanderia?: string;
}

export interface DireccionAsistida {
  captura: Captura;
  colonias: EstadoDeLasColonias;
  municipios: EstadoDeLosMunicipios;
  pedirMunicipios: () => void;
  /** Las sugerencias que se ven bajo la calle. */
  lugares: LugarSugerido[];
  fuente: FuenteDeLaSugerencia | null;
  /** Se esperan las señas de la sugerencia elegida. */
  eligiendo: boolean;
  elegirSugerencia: (lugar: LugarSugerido) => Promise<void>;
  escribir: (campo: keyof SenasEscritas, texto: string) => void;
  escribirElCodigoPostal: (texto: string) => void;
  escribirLaColonia: (texto: string) => void;
  elegirLaColonia: (clave: string, colonia: ColoniaDelCatalogo) => void;
  /** "No aparece mi colonia": se escribe a mano, empezando con lo que se buscó (direcciones-E20). */
  escribirlaAMano: (busqueda: string) => void;
  /** De la colonia escrita, otra vez a la lista. */
  elegirDeLaLista: () => void;
  elegirElMunicipio: (codigo: string, texto: string) => void;
}

/** La ayuda sobre la captura de una pantalla; alCambiar recibe el cambio a partir de la captura de ese momento. */
export function useDireccionAsistida(
  captura: Captura,
  alCambiar: (cambio: (anterior: Captura) => Captura) => void,
  { etiquetaDelMunicipio, conSugerencias, conColonias = true, lavanderia }: Opciones,
): DireccionAsistida {
  // Las sugerencias se ven al escribir la calle y se esconden al elegir una o al pasar a otro campo (direcciones-E21).
  const [escribeLaCalle, setEscribeLaCalle] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const { estado: municipios, reintentar } = useMunicipios();
  const sugerencias = useSugerenciasDeCalle(captura.senas.calle, conSugerencias && escribeLaCalle, lavanderia);
  const colonias = useColonias(conColonias ? captura.senas.codigo_postal : '', (llegaron) => {
    const municipio = municipioDelCodigoPostal(captura, llegaron);
    if (municipio) {
      ponerElMunicipio(municipio);
    }
  });

  // El municipio que pone la app, con su estado si está en la lista. Se anuncia si cambia.
  function ponerElMunicipio({ codigo, nombre }: ColoniaDelCatalogo['municipio']) {
    const delCatalogo =
      municipios.fase === 'listos' ? municipios.municipios.find((uno) => uno.codigo === codigo) : undefined;
    const texto = delCatalogo ? municipioEnTexto(delCatalogo) : nombre;
    alCambiar((anterior) => ({ ...anterior, municipio: { codigo, texto, porLaApp: true } }));
    if (captura.municipio?.codigo !== codigo) {
      anunciar(`${etiquetaDelMunicipio}: ${texto}`);
    }
  }

  return {
    captura,
    colonias,
    municipios,
    pedirMunicipios: reintentar,
    lugares: sugerencias.lugares,
    fuente: sugerencias.fuente,
    eligiendo,

    // Llena todos los campos, como mover el pin, y lo que la persona corrija después se respeta (direcciones-E22). Si
    // sus señas no llegan, la calle queda con el texto de la sugerencia.
    async elegirSugerencia(lugar) {
      setEscribeLaCalle(false);
      alCambiar((anterior) => empezarAElegir(anterior, lugar.principal));
      setEligiendo(true);
      const elegida = await sugerencias.elegir(lugar);
      setEligiendo(false);
      if (elegida) {
        alCambiar((anterior) => elegirElLugar(anterior, elegida.sugerencia, elegida.lugar));
      }
    },

    escribir(campo, texto) {
      setEscribeLaCalle(campo === 'calle');
      alCambiar((anterior) => escribir(anterior, campo, texto));
    },

    escribirElCodigoPostal(texto) {
      setEscribeLaCalle(false);
      alCambiar((anterior) => conElCodigoPostal(anterior, texto, conColonias));
    },

    escribirLaColonia(texto) {
      setEscribeLaCalle(false);
      alCambiar((anterior) => ({ ...escribir(anterior, 'colonia', texto), coloniaDeLaLista: null }));
    },

    // Su nombre del catálogo y, si la persona no eligió municipio, el suyo (direcciones-E19).
    elegirLaColonia(clave, colonia) {
      setEscribeLaCalle(false);
      alCambiar((anterior) => conLaColoniaDeLaLista(anterior, clave, colonia));
      if (captura.municipio === null || captura.municipio.porLaApp) {
        ponerElMunicipio(colonia.municipio);
      }
    },

    escribirlaAMano(busqueda) {
      setEscribeLaCalle(false);
      alCambiar((anterior) => ({
        ...(busqueda ? escribir(anterior, 'colonia', busqueda) : anterior),
        formaDeLaColonia: 'a-mano',
        coloniaDeLaLista: null,
      }));
    },

    elegirDeLaLista() {
      alCambiar((anterior) => ({ ...anterior, formaDeLaColonia: 'de-la-lista' }));
    },

    elegirElMunicipio(codigo, texto) {
      setEscribeLaCalle(false);
      alCambiar((anterior) => conElMunicipio(anterior, codigo, texto));
    },
  };
}
