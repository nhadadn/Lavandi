// Escribir aviso, el aviso masivo nuevo (F-D07; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #7, "Envío
// segmentado o global para promociones o mantenimiento."; administracion-app-E42, E44, E95 y E96): se abre con "Escribir
// aviso" en la lista de los avisos. Lleva el título y el texto y, bajo cada uno, cuántos caracteres lleva de su tope
// (255 y 1000, los de administracion-E23); el grupo, "Para quién" (todas las cuentas, usuarios, socios lavandería o
// socios repartidores) y "Plaza" (todas o una de las activas), que es la lectura provisional de DD-113 (recomendación
// de Claude; la DD sigue abierta); y "A quién le llega", con cuántas cuentas y teléfonos lo recibirían, que se vuelve
// a contar al cambiar el grupo (administracion-app-E95).
//
// "Mandar aviso" pide la confirmación con a cuántos sale; con "Cancelar" no sale nada. Al confirmarla, la app manda el
// título y el texto como se escribieron, el grupo y la clave de envío de la pantalla (POST
// /api/administracion/avisos-masivos): mandarlo otra vez tras un corte no lo manda dos veces (administracion-app-E96).
// La app no valida por su cuenta: sin título o sin texto, o pasado su tope, el servidor responde 422 y su error va junto
// a su campo ("Escribe el título."), y no sale nada. Con el 201, el aviso va en la cola y la app vuelve a la lista,
// donde sale arriba, "En cola". Con un 401, el cliente de la administración ya volvió al inicio de sesión
// (administracion-app-E05).
//
// La composición es la de las imágenes 37 a 39 de la Propuesta 06: los dos campos con su contador, el grupo en su
// lugar (donde iba la tarjeta "Aviso a un grupo · Por confirmar"), "A quién le llega" y "Mandar aviso" fijo abajo; la
// confirmación es el diálogo del sistema.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  CONTRATO_DE_LOS_AVISOS,
  PAPELES,
  TOPE_DEL_MENSAJE,
  TOPE_DEL_TITULO,
  type Papel,
} from '../../../src/administracion/avisos/api';
import { RUTA_DE_LOS_AVISOS } from '../../../src/administracion/avisos/rutas';
import {
  aCuantosSale,
  caracteresDe,
  cuantosCaracteres,
  NOMBRES_DE_LOS_PAPELES,
  TEXTOS_DE_LOS_AVISOS as TEXTOS,
} from '../../../src/administracion/avisos/textos';
import { useAvisoNuevo } from '../../../src/administracion/avisos/useAvisoNuevo';
import { useGrupoDelAviso } from '../../../src/administracion/avisos/useGrupoDelAviso';
import { useRegresar } from '../../../src/navegacion/regresar';
import { Boton } from '../../../src/piezas/Boton';
import { CampoDeTexto } from '../../../src/piezas/CampoDeTexto';
import { Grupo } from '../../../src/piezas/Grupo';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Selector, type OpcionDelSelector } from '../../../src/piezas/Selector';
import { letra } from '../../../src/tema/letra';
import { color, espaciado, tipografia } from '../../../src/tema/theme';

// La clave de la opción "todos" en los dos selectores: ningún papel ni plaza se llama así.
const TODOS = '';

const OPCIONES_DE_PAPEL: OpcionDelSelector[] = [
  { clave: TODOS, texto: TEXTOS.eligeParaQuien },
  ...PAPELES.map((papel) => ({ clave: papel, texto: NOMBRES_DE_LOS_PAPELES[papel] })),
];

export default function AvisoNuevo() {
  // El regreso a la lista: el del encabezado, y el que sigue a mandar el aviso.
  const regresar = useRegresar(RUTA_DE_LOS_AVISOS);
  const envio = useAvisoNuevo();
  const [titulo, setTitulo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [papel, setPapel] = useState<Papel | null>(null);
  const [plaza, setPlaza] = useState<string | null>(null);
  const grupo = useGrupoDelAviso({ papel, plaza });
  const opcionesDePlaza: OpcionDelSelector[] = [
    { clave: TODOS, texto: TEXTOS.todasLasPlazas },
    ...(grupo.plazas ?? []).map((nombre) => ({ clave: nombre, texto: nombre })),
  ];
  const aQuien = grupo.alcance ? aCuantosSale(grupo.alcance) : grupo.fallaDelAlcance ? TEXTOS.sinAlcance : TEXTOS.contando;

  return (
    <Pantalla
      desplazable
      encabezado={{ titulo: TEXTOS.tituloDelAvisoNuevo, alRegresar: regresar }}
      acciones={
        <>
          <MensajeDeError texto={envio.aviso} />
          <Boton
            ocupado={envio.enviando}
            onPress={() =>
              envio.mandar(
                { titulo, mensaje, papel, plaza },
                grupo.alcance ? aCuantosSale(grupo.alcance) : TEXTOS.queHaceElAviso,
                regresar,
              )
            }
          >
            {TEXTOS.mandarAviso}
          </Boton>
        </>
      }
    >
      <Grupo>
        <CampoConTope
          nombre={CONTRATO_DE_LOS_AVISOS.titulo}
          etiqueta={TEXTOS.etiquetaDelTitulo}
          valor={titulo}
          alCambiar={setTitulo}
          error={envio.errorDe(CONTRATO_DE_LOS_AVISOS.titulo)}
          tope={TOPE_DEL_TITULO}
        />
        <CampoConTope
          nombre={CONTRATO_DE_LOS_AVISOS.mensaje}
          etiqueta={TEXTOS.etiquetaDelTexto}
          valor={mensaje}
          alCambiar={setMensaje}
          error={envio.errorDe(CONTRATO_DE_LOS_AVISOS.mensaje)}
          tope={TOPE_DEL_MENSAJE}
          multilinea
        />
        <Selector
          nombre={CONTRATO_DE_LOS_AVISOS.papel}
          etiqueta={TEXTOS.paraQuien}
          valor={papel === null ? TEXTOS.eligeParaQuien : NOMBRES_DE_LOS_PAPELES[papel]}
          marcador={TEXTOS.eligeParaQuien}
          etiquetaDeLaBusqueda={TEXTOS.buscarPapel}
          opciones={OPCIONES_DE_PAPEL}
          elegida={papel ?? TODOS}
          alElegir={({ clave }) => setPapel(clave === TODOS ? null : (clave as Papel))}
          error={envio.errorDe(CONTRATO_DE_LOS_AVISOS.papel)}
        />
        <Selector
          nombre={CONTRATO_DE_LOS_AVISOS.plaza}
          etiqueta={TEXTOS.plaza}
          valor={plaza ?? TEXTOS.todasLasPlazas}
          marcador={TEXTOS.todasLasPlazas}
          etiquetaDeLaBusqueda={TEXTOS.buscarPlaza}
          opciones={opcionesDePlaza}
          elegida={plaza ?? TODOS}
          alElegir={({ clave }) => setPlaza(clave === TODOS ? null : clave)}
          error={envio.errorDe(CONTRATO_DE_LOS_AVISOS.plaza)}
          deshabilitado={grupo.plazas === null}
        />
        <View style={estilos.dato}>
          <Text style={[estilos.etiquetaDelDato, letra('cuerpo', 'regular')]}>{TEXTOS.aQuienLeLlega}</Text>
          <Text
            style={[estilos.valorDelDato, letra('cuerpo', 'regular')]}
            accessibilityLiveRegion="polite"
            testID="a-quien-le-llega"
          >
            {aQuien}
          </Text>
        </View>
      </Grupo>
    </Pantalla>
  );
}

// Un campo con su error junto a él y, debajo, cuántos caracteres lleva de su tope (imágenes 37 y 38). El contador no
// detiene lo que se escribe: el tope lo aplica el servidor.
function CampoConTope({
  tope,
  ...campo
}: Parameters<typeof CampoDeTexto>[0] & { tope: number }) {
  return (
    <View style={estilos.campo}>
      <CampoDeTexto {...campo} />
      <Text style={[estilos.contador, letra('cuerpo', 'regular')]} testID={`contador-${campo.nombre}`}>
        {caracteresDe(cuantosCaracteres(campo.valor), tope)}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: {
    gap: espaciado[1],
  },
  // Números tabulares, para que el contador no baile al cambiar (componentes.md, reglas transversales).
  contador: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    fontVariant: ['tabular-nums'],
  },
  dato: {
    gap: espaciado[1],
  },
  etiquetaDelDato: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  valorDelDato: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.normal,
  },
});
