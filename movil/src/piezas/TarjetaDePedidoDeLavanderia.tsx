// La tarjeta de pedido de socio lavandería, el componente 4 del design system (vault/design-system/componentes.md y
// canvas/PedidoLavanderia.dc.html), para los pedidos activos del Módulo B (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3,
// Módulo B #2): arriba, "Pedido <folio>" y la insignia cuadrada de su estado operativo, con el nombre que le da el
// servidor; debajo, la fecha y la ventana de recolección en la hora de la plaza y el servicio (pedidos-lavanderia-E03).
// Desde que lo acepta, también el día y la hora en que dijo que estará lista la ropa (pedidos-lavanderia-E28).
// El pedido que espera respuesta ofrece Rechazar y Aceptar, con la nota de que el rechazo pide el motivo. El aceptado
// ofrece solo el botón del paso siguiente, el que da el servidor en "siguiente", con la acción: "Marcar como
// recolectado", "Marcar como en proceso", "Marcar como listo" o "Marcar como en proceso de entrega" (Módulo B #3;
// estados-E06 y E27). Nunca un botón de un salto ni de un regreso; sin paso siguiente, como en En proceso de entrega,
// ninguno. Sin las acciones, como en la pantalla del rechazo, la tarjeta solo muestra el pedido.
//
// Desde que la lavandería acepta el pedido y mientras lo atiende, la tarjeta muestra lo mínimo para ir por la ropa y
// llevarla: el cliente con su teléfono y "Llamar", y la dirección de recogida y la de entrega, completas, con "Abrir en el
// mapa" (pedidos-lavanderia-E04, lectura provisional de DD-022; src/atencion/DatosDelCliente.tsx). Antes de aceptarlo,
// la API no los manda. En la lista, además, quién lo reparte y "Asignar repartidor" o "Reasignar", que abre la
// asignación a uno de sus repartidores (C-260; repartidor-E41 y E42; src/asignacion/QuienLoReparte.tsx); en el pedido que
// espera su respuesta no se ofrece: primero se acepta. Si su repartidor lo rechazó, en su lugar va el aviso "Falta
// repartidor" con "Asignar a otro" (repartidor-E54; src/asignacion/RechazoDelRepartidor.tsx).
//
// Del componente no entran: el monto y la calificación del pedido cerrado (historial-de-la-lavanderia, F-B04), ni el
// peso (sin escenario). Colores y medidas de theme.ts (ADR-0013).
import { StyleSheet, Text, View } from 'react-native';

import { QuienLoReparte } from '../asignacion/QuienLoReparte';
import { RechazoDelRepartidor } from '../asignacion/RechazoDelRepartidor';
import { ContactoDelCliente, DireccionParaAtender } from '../atencion/DatosDelCliente';
import { TEXTOS_DE_LA_ATENCION } from '../atencion/textos';

import { marcarComo, pedidoConFolio } from '../estados/textos';
import type { PedidoDeLaLavanderia } from '../pedidos-lavanderia/api';
import {
  listaParaEl,
  loQueLleva,
  recoleccionEnTexto,
  servicioEnTexto,
  TEXTOS_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA as TEXTOS,
} from '../pedidos-lavanderia/textos';
import { letra } from '../tema/letra';
import { color, espaciado, grosor, tipografia } from '../tema/theme';
import { TARJETA } from './tarjeta';
import { Boton } from './Boton';
import { DatoConIcono } from './DatoConIcono';
import { colorDelEstado, InsigniaDeEstado } from './InsigniaDeEstado';

/**
 * El color de cada estado operativo en su insignia. "Por aceptar" lleva el de atención, como en el canvas del
 * componente 4. Los que se llaman como uno de los cinco del usuario (Recolectado, En proceso, Listo, Entregado) llevan
 * el suyo de color.pedido; "Aceptado" y "En proceso de entrega", el del paso en que los ve el usuario, Confirmado y
 * Listo (adenda de ADR-0021).
 */
const TONO_OPERATIVO = new Map<string, string>([
  ['confirmado', color.estado.atencion],
  ['aceptado', color.pedido.confirmado],
  ['en_entrega', color.pedido.listo],
]);

// Los cerrados sin entregar, en el color de error; solo salen en sus filtros (pedidos-lavanderia-E23).
const CERRADOS = ['rechazado', 'cancelado'];

export function colorDelEstadoOperativo(codigo: string): string {
  return TONO_OPERATIVO.get(codigo) ?? colorDelEstado(codigo);
}

interface Propiedades {
  pedido: PedidoDeLaLavanderia;
  /** Aceptar el pedido que espera respuesta: abre la hora en que estará lista. */
  alAceptar?: () => void;
  /** Rechazar el pedido que espera respuesta: abre el motivo. */
  alRechazar?: () => void;
  /** Tocar el botón del paso siguiente. */
  alAvanzar?: () => void;
  /** Abrir la asignación del pedido a uno de sus repartidores; sin ella, la tarjeta no lo ofrece. */
  alAsignar?: () => void;
  /** Mientras se manda una acción del pedido, sus botones se bloquean: un doble toque no manda dos veces. */
  enviando?: boolean;
}

export function TarjetaDePedidoDeLavanderia({
  pedido,
  alAceptar,
  alRechazar,
  alAvanzar,
  alAsignar,
  enviando = false,
}: Propiedades) {
  const { id_publico: idPublico, folio, estado, por_responder: porResponder, siguiente, cliente, recogida, entrega, repartidor } =
    pedido;
  return (
    <View style={[estilos.tarjeta, porResponder ? estilos.porResponder : null]} testID={`pedido-${idPublico}`}>
      <View style={estilos.cabecera}>
        <Text style={[estilos.folio, letra('titulares', 'fuerte')]}>{pedidoConFolio(folio)}</Text>
        <InsigniaDeEstado
          codigo={estado.codigo}
          nombre={estado.nombre}
          forma="cuadrada"
          tono={CERRADOS.includes(estado.codigo) ? color.estado.error : colorDelEstadoOperativo(estado.codigo)}
          testID="estado-del-pedido"
        />
      </View>
      <DatoConIcono icono="reloj" texto={recoleccionEnTexto(pedido)} />
      {pedido.estara_lista ? (
        <DatoConIcono icono="calendario" texto={listaParaEl(pedido.estara_lista)} testID="estara-lista" />
      ) : null}
      <DatoConIcono icono="servicio" texto={servicioEnTexto(pedido)} />
      {loQueLleva(pedido) ? (
        <DatoConIcono icono="pedido" texto={loQueLleva(pedido) ?? ''} testID="lo-que-lleva" />
      ) : null}
      {cliente ? <ContactoDelCliente cliente={cliente} /> : null}
      {recogida ? (
        <DireccionParaAtender testID="dato-recogida" etiqueta={TEXTOS_DE_LA_ATENCION.recogerEn} direccion={recogida} />
      ) : null}
      {entrega && !pedido.entrega_en_la_recogida ? (
        <DireccionParaAtender testID="dato-entrega" etiqueta={TEXTOS_DE_LA_ATENCION.entregarEn} direccion={entrega} />
      ) : null}
      {entrega && pedido.entrega_en_la_recogida ? (
        <View testID="dato-entrega">
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>
            {`${TEXTOS_DE_LA_ATENCION.entregarEn}: ${TEXTOS_DE_LA_ATENCION.mismaDeLaRecogida}`}
          </Text>
        </View>
      ) : null}
      {alAsignar && !porResponder ? (
        repartidor?.asignacion === 'rechazado' && pedido.asignable ? (
          <RechazoDelRepartidor pedido={{ ...pedido, repartidor }} alAsignar={alAsignar} />
        ) : (
          <QuienLoReparte pedido={pedido} alAsignar={alAsignar} />
        )
      ) : null}
      {porResponder && alAceptar && alRechazar ? (
        <>
          <View style={estilos.respuestas}>
            <View>
              <Boton variante="secundario" icono="rechazar" deshabilitado={enviando} onPress={alRechazar}>
                {TEXTOS.rechazar}
              </Boton>
            </View>
            <View style={estilos.crece}>
              <Boton icono="aceptar" ocupado={enviando} onPress={alAceptar}>
                {TEXTOS.aceptar}
              </Boton>
            </View>
          </View>
          <Text style={[estilos.nota, letra('cuerpo', 'regular')]}>{TEXTOS.notaDelRechazo}</Text>
        </>
      ) : null}
      {siguiente && alAvanzar ? (
        <Boton icono="avanzar" ocupado={enviando} onPress={alAvanzar}>
          {marcarComo(siguiente.boton)}
        </Boton>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  // El pedido que espera respuesta, con el contorno de la acción: se distingue de los demás de un vistazo.
  porResponder: {
    borderWidth: grosor.foco,
    borderColor: color.semantico.accion,
  },
  cabecera: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaciado[2],
  },
  folio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  // Rechazar a su medida y Aceptar con el resto del ancho, como en el canvas.
  respuestas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  crece: {
    flex: 1,
  },
  // La nota, al tamaño del cuerpo (M18 de la auditoría del 2026-12-07).
  nota: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.normal,
  },
});
