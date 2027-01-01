// La colonia y el municipio de una dirección, con el catálogo del territorio: los mismos campos en la dirección nueva del
// pedido y en la del negocio (C-358). Lo que cada uno le cambia a lo escrito está en useDireccionAsistida.ts.
//
// - La colonia, de la lista de su código postal con "No aparece mi colonia", o escrita, con lo que diga el catálogo de
//   ese código postal (direcciones-E19 y E20).
// - El municipio, solo de la lista del territorio (direcciones-E17): sin lista, lo dice y deja pedirla otra vez.
import type { ComponentRef, RefObject } from 'react';
import { StyleSheet, Text, View, type TextInput } from 'react-native';

import { Boton } from '../piezas/Boton';
import { CampoDeTexto } from '../piezas/CampoDeTexto';
import { Enlace } from '../piezas/Enlace';
import { Selector } from '../piezas/Selector';
import { letra } from '../tema/letra';
import { color, espaciado, tipografia } from '../tema/theme';
import { municipioEnTexto, TEXTOS_DE_DIRECCIONES as TEXTOS } from './textos';
import type { EstadoDeLasColonias } from './useColonias';
import type { DireccionAsistida } from './useDireccionAsistida';

interface Propiedades {
  /** El nombre del campo en la API: el de su error y el de sus identificadores de prueba. */
  nombre: string;
  etiqueta: string;
  asistida: DireccionAsistida;
  error?: string;
}

// Lo que se dice junto a la colonia escrita, según lo que dio su código postal (direcciones-E20).
const NOTA_DE_LAS_COLONIAS: Partial<Record<EstadoDeLasColonias['fase'], string>> = {
  buscando: TEXTOS.buscandoColonias,
  'sin-colonias': TEXTOS.sinColoniasDelCodigoPostal,
  'no-disponibles': TEXTOS.coloniasNoDisponibles,
};

export function CampoDeLaColonia({
  nombre,
  etiqueta,
  asistida,
  error,
  referencia,
}: Propiedades & { referencia?: RefObject<ComponentRef<typeof TextInput> | null> }) {
  const { colonias, captura } = asistida;
  const { senas, coloniaDeLaLista, formaDeLaColonia } = captura;
  if (
    colonias.fase === 'con-colonias' &&
    (formaDeLaColonia === 'de-la-lista' || (formaDeLaColonia === 'segun-lo-escrito' && senas.colonia.trim() === ''))
  ) {
    const lista = colonias.colonias;
    return (
      <Selector
        nombre={nombre}
        etiqueta={etiqueta}
        valor={senas.colonia}
        marcador={TEXTOS.elegirColonia}
        etiquetaDeLaBusqueda={TEXTOS.buscarColonia}
        opciones={lista.map((una, indice) => ({ clave: String(indice), texto: una.nombre, detalle: una.tipo }))}
        elegida={coloniaDeLaLista}
        alElegir={({ clave }) => asistida.elegirLaColonia(clave, lista[Number(clave)])}
        error={error}
        otraOpcion={{ texto: TEXTOS.noApareceMiColonia, alElegir: asistida.escribirlaAMano }}
      />
    );
  }
  const nota = NOTA_DE_LAS_COLONIAS[colonias.fase];
  return (
    <View style={estilos.campoConNota}>
      <CampoDeTexto
        referencia={referencia}
        nombre={nombre}
        etiqueta={etiqueta}
        valor={senas.colonia}
        alCambiar={asistida.escribirLaColonia}
        error={error}
      />
      {nota ? (
        <Text accessibilityLiveRegion="polite" style={[estilos.nota, letra('cuerpo', 'regular')]}>
          {nota}
        </Text>
      ) : null}
      {colonias.fase === 'con-colonias' ? (
        <Enlace texto={TEXTOS.elegirDeLaLista} alTocar={asistida.elegirDeLaLista} />
      ) : null}
    </View>
  );
}

export function CampoDelMunicipio({
  nombre,
  etiqueta,
  asistida,
  error,
  marcador = TEXTOS.elegirMunicipio,
  sinLista,
}: Propiedades & {
  marcador?: string;
  /** Lo que se dice si la lista no llegó. */
  sinLista: string;
}) {
  const { municipios, captura, pedirMunicipios } = asistida;
  const noLlego = municipios.fase === 'no-disponibles';
  return (
    <>
      <Selector
        nombre={nombre}
        etiqueta={etiqueta}
        valor={captura.municipio?.texto ?? ''}
        marcador={municipios.fase === 'cargando' ? TEXTOS.cargandoMunicipios : marcador}
        etiquetaDeLaBusqueda={TEXTOS.buscarMunicipio}
        opciones={
          municipios.fase === 'listos'
            ? municipios.municipios.map((uno) => ({ clave: uno.codigo, texto: municipioEnTexto(uno) }))
            : []
        }
        elegida={captura.municipio?.codigo ?? null}
        alElegir={({ clave, texto }) => asistida.elegirElMunicipio(clave, texto)}
        // El error del servidor manda; sin él, el aviso de la lista que no llegó.
        error={error ?? (noLlego ? sinLista : undefined)}
        deshabilitado={municipios.fase !== 'listos'}
      />
      {noLlego ? (
        <Boton variante="secundario" onPress={pedirMunicipios}>
          {TEXTOS.intentarDeNuevo}
        </Boton>
      ) : null}
    </>
  );
}

const estilos = StyleSheet.create({
  campoConNota: {
    gap: espaciado[1],
  },
  nota: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
});
