// Un pedido del horario de "Recolecciones" del monitoreo (administracion-app-E80; design.md, sección 5, «Las piezas
// nuevas»), con la forma de la .hor de P7-10 de la Propuesta 7 (C-249): a la izquierda, la hora en que empieza su
// recolección y, debajo, "a" la hora en que termina; a la derecha, su folio, la insignia cuadrada de su estado operativo
// y su plaza. Es una fila de la tarjeta del horario, no una tarjeta por pedido.
//
// - La insignia es la de la tarjeta de pedido de la lavandería, cuadrada y con el tono que la app ya le da a cada estado
//   operativo (colorDelEstadoOperativo()), con el nombre que da el servidor: también la del rechazado, que no va en el
//   color de error mientras DD-103 esté abierta (NOTAS.md de la Propuesta 7, «Lo que queda abierto», punto 7).
// - El rechazado lleva, bajo su plaza, "Qué pasa con él:" y su marca, "Por confirmar · DD-103, DD-016": sigue activo
//   mientras esas DD no digan qué pasa con él (MonitoreoController.php:92). Lo reconoce por el código que el conteo
//   pone aparte (ESTADO_APARTE, conteos.ts), el mismo de App\Models\EstadoPedido::RECHAZADO.
// - Las horas son las de la plaza, como llegan en la ventana; la fecha va en el encabezado de su día, no en la fila.
// - Se lee en un solo anuncio, en el orden de la vista: "Recolección de 09:00 a 10:00. Pedido 7K2M9QXA, En proceso, Plaza
//   de prueba Durango". La fila se sigue llamando "pedido-<id_publico>", como la tarjeta a la que reemplaza.
// - Solo se lee: el monitoreo no tiene acciones.
//
// Las medidas de la .hor que tokens.json no tiene se arman con los tokens de espaciado, la más cercana y, en un empate,
// la mayor, como las piezas de la Propuesta 7 (design.md, sección 5, «Lo que se decide aquí», punto 14): la columna de
// la hora, 64, tal cual; el relleno, 12 y 16 donde la maqueta pone 12 y 14; entre la hora y lo demás, 12 donde pone 10;
// en la cabecera, 8 y 12 donde pone 6 y 10; y el folio, sin el espaciado de letra de 0.3 de la maqueta, que tokens.json
// no tiene. Colores y medidas de theme.ts (ADR-0013); sin librería ni íconos (ADR-0022, alternativa 5).
import { StyleSheet, Text, View } from 'react-native';

import { InsigniaDeEstado } from '../../piezas/InsigniaDeEstado';
import { colorDelEstadoOperativo } from '../../piezas/TarjetaDePedidoDeLavanderia';
import { letra } from '../../tema/letra';
import { color, espaciado, grosor, tipografia } from '../../tema/theme';
import { MarcaPorConfirmar } from '../MarcaPorConfirmar';
import type { PedidoDelMonitoreo } from './api';
import { ESTADO_APARTE } from './conteos';
import { DDS_DEL_RECHAZADO, filaDelHorarioParaLeer, hastaLas, TEXTOS_DEL_MONITOREO as TEXTOS } from './textos';

interface Propiedades {
  pedido: PedidoDelMonitoreo;
  /** Va justo después de otro pedido: lleva una línea arriba, como la .hor + .hor de P7-10. */
  trasOtroPedido: boolean;
}

export function FilaDelHorario({ pedido, trasOtroPedido }: Propiedades) {
  const { id_publico: idPublico, folio, estado, plaza, ventana } = pedido;
  const esElRechazado = estado.codigo === ESTADO_APARTE;
  return (
    <View
      accessible
      accessibilityLabel={filaDelHorarioParaLeer(pedido, esElRechazado)}
      style={[estilos.fila, trasOtroPedido && estilos.conLinea]}
      testID={`pedido-${idPublico}`}
    >
      <View style={estilos.hora} testID="hora-del-pedido">
        <Text style={[estilos.inicio, letra('titulares', 'fuerte')]}>{ventana.hora_inicio}</Text>
        <Text style={[estilos.fin, letra('cuerpo', 'regular')]}>{hastaLas(ventana.hora_fin)}</Text>
      </View>
      <View style={estilos.datos} testID="datos-del-pedido">
        <View style={estilos.cabecera}>
          <Text style={[estilos.folio, letra('titulares', 'fuerte')]}>{folio}</Text>
          <InsigniaDeEstado
            codigo={estado.codigo}
            nombre={estado.nombre}
            forma="cuadrada"
            tono={colorDelEstadoOperativo(estado.codigo)}
            testID="estado-del-pedido"
          />
        </View>
        <Text style={[estilos.plaza, letra('cuerpo', 'regular')]}>{plaza}</Text>
        {esElRechazado ? (
          <View style={estilos.espera}>
            <Text style={[estilos.quePasa, letra('cuerpo', 'regular')]}>{TEXTOS.quePasaConEl}</Text>
            <MarcaPorConfirmar dds={DDS_DEL_RECHAZADO} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    gap: espaciado[3],
    minHeight: espaciado[8],
    paddingVertical: espaciado[3],
    paddingHorizontal: espaciado[4],
  },
  conLinea: {
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  hora: {
    width: espaciado[8],
  },
  // La hora en números tabulares, para que las de dos filas queden alineadas (design system, reglas transversales).
  inicio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    lineHeight: tipografia.escala.cuerpo_grande * tipografia.interlineado.apretado,
    fontVariant: ['tabular-nums'],
  },
  fin: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
    fontVariant: ['tabular-nums'],
  },
  datos: {
    flex: 1,
    minWidth: 0,
    gap: espaciado[1],
  },
  cabecera: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    rowGap: espaciado[2],
    columnGap: espaciado[3],
  },
  folio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    lineHeight: tipografia.escala.cuerpo_grande * tipografia.interlineado.apretado,
  },
  plaza: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  espera: {
    alignItems: 'flex-start',
    gap: espaciado[1],
    marginTop: espaciado[1],
  },
  quePasa: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.apretado,
  },
});
