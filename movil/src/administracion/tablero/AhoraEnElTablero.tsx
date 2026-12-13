// "Ahora" del tablero del inicio (design.md del cambio administracion-en-la-app, sección 5, "El tablero del inicio",
// paso 5; tareas 24.14 y 24.15; administracion-app-E68, E71 y E72), como la última .seccion de P7-01 a P7-05 de la
// Propuesta 7 (C-249):
//
// - el título "Ahora" con "Ver el mapa" a su derecha, que abre el monitoreo;
// - una tarjeta con los pedidos activos de GET monitoreo por estado y por plaza, con el mismo bloque del monitoreo
//   (PorEstadoYPorPlaza, con contarLosPedidosActivos()): "Pedidos activos por estado", un renglón por estado de
//   "estados", en su orden, un estado sin pedidos con su raya y su 0, y el rechazado aparte, bajo una línea, en neutro;
//   y "Por plaza", que divide la lista y no filtra nada;
// - al pie, "Se pone al día cada 30 s, con la tarjeta de arriba."; si la última consulta de cada 30 s falló, se quedan
//   las cifras de la anterior y el pie dice, en ámbar, "Sin poner al día desde las HH:MM" (P7-04);
// - sin pedidos activos, "No hay pedidos activos." en lugar de las barras, el texto del panel (design.md, sección 5,
//   «Lo que se decide aquí», punto 7);
// - mientras no llega la primera respuesta, el Esqueleto con "Cargando los pedidos activos…"; si falla sin ninguna
//   respuesta que mostrar, "No se pudieron cargar los pedidos activos." con "Intentar de nuevo", que pide solo
//   GET monitoreo y vuelve a contar 30 s (P7-03).
//
// No cuenta nada: los conteos salen de contarLosPedidosActivos() (src/administracion/monitoreo/conteos.ts). Se arma con
// las piezas y los tokens de la app, sin librería ni íconos (ADR-0013; ADR-0022, alternativa 5). Las medidas de la
// maqueta van con la más cercana (design.md, sección 5, «Lo que se decide aquí», punto 14): la tarjeta con dieciséis de
// relleno y doce entre sus partes, como la .tarj; los bloques del esqueleto, del alto de la letra cuyo lugar guardan.
import { StyleSheet, Text, View } from 'react-native';

import { Enlace } from '../../piezas/Enlace';
import { Esqueleto, type BloqueDelEsqueleto } from '../../piezas/Esqueleto';
import { MensajeDeError } from '../../piezas/MensajeDeError';
import { TituloDeSeccion } from '../../piezas/TituloDeSeccion';
import { letra } from '../../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../../tema/theme';
import { horaDelTelefono } from '../fechas';
import { contarLosPedidosActivos } from '../monitoreo/conteos';
import { PorEstadoYPorPlaza } from '../monitoreo/PorEstadoYPorPlaza';
import { sinPonerAlDiaDesde, TEXTOS_DEL_TABLERO as TEXTOS } from './textos';
import type { MonitoreoDelTablero } from './useTablero';

interface Propiedades {
  monitoreo: MonitoreoDelTablero;
  alVerElMapa: () => void;
}

// El lugar de las barras y de la cuenta por plaza mientras llegan: renglones del alto de la letra de cuerpo.
const BLOQUES_DEL_ESQUELETO: readonly BloqueDelEsqueleto[] = [
  { ancho: '50%', alto: tipografia.escala.menor },
  { ancho: '100%', alto: tipografia.escala.cuerpo },
  { ancho: '100%', alto: tipografia.escala.cuerpo },
  { ancho: '100%', alto: tipografia.escala.cuerpo },
  { ancho: '70%', alto: tipografia.escala.cuerpo },
];

export function AhoraEnElTablero({ monitoreo, alVerElMapa }: Propiedades) {
  const { datos, falla, llegoA, intentarDeNuevo } = monitoreo;
  return (
    <View style={estilos.seccion} testID="ahora">
      <View style={estilos.cabecera}>
        <View style={estilos.titulo}>
          <TituloDeSeccion>{TEXTOS.ahora}</TituloDeSeccion>
        </View>
        <Enlace texto={TEXTOS.verElMapa} alTocar={alVerElMapa} />
      </View>
      <View style={estilos.tarjeta} testID="ahora-tarjeta">
        {datos === null ? (
          falla ? (
            <View>
              <MensajeDeError texto={TEXTOS.noSePudieronCargarLosPedidosActivos} />
              <Enlace texto={TEXTOS.intentarDeNuevo} alTocar={intentarDeNuevo} />
            </View>
          ) : (
            <Esqueleto
              paraLeer={TEXTOS.cargandoLosPedidosActivos}
              bloques={BLOQUES_DEL_ESQUELETO}
              testID="ahora-esqueleto"
            />
          )
        ) : (
          <>
            {datos.pedidos.length === 0 ? (
              <Text style={[estilos.parrafo, letra('cuerpo', 'regular')]} testID="ahora-sin-pedidos">
                {TEXTOS.sinPedidos}
              </Text>
            ) : (
              <PorEstadoYPorPlaza
                contados={contarLosPedidosActivos(datos)}
                etiquetaDeLosEstados={TEXTOS.pedidosActivosPorEstado}
              />
            )}
            {falla && llegoA ? (
              <Text style={[estilos.pie, estilos.aviso, letra('cuerpo', 'semifuerte')]} testID="ahora-pie">
                {sinPonerAlDiaDesde(horaDelTelefono(llegoA))}
              </Text>
            ) : (
              <Text style={[estilos.pie, estilos.suave, letra('cuerpo', 'regular')]} testID="ahora-pie">
                {TEXTOS.sePoneAlDiaConLaTarjeta}
              </Text>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: {
    gap: espaciado[3],
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaciado[3],
  },
  titulo: {
    flexShrink: 1,
  },
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
  },
  parrafo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.normal,
  },
  pie: {
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  suave: {
    color: color.semantico.texto_suave,
  },
  aviso: {
    color: color.estado.atencion,
  },
});
