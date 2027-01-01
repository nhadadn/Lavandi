// La pantalla de la asignación de un pedido a un repartidor, la misma en la administración y en la lavandería
// (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo C #2, "Pedidos asignados", sin asignación automática; C-260;
// repartidor-E38 a E42). Arriba, el pedido: su folio, su estado y quién lo reparte ("Sin repartidor", "Ana · por
// aceptar", "Ana · aceptado" o "Ana · lo rechazó: <motivo>"). Debajo, "Repartidores": cada uno con su nombre, su vehículo
// y su lavandería, y "Asignar", que pide confirmación con el folio y el nombre (useAsignacion). El que ya lo tiene, por
// aceptar o aceptado, dice "Asignado" y no se toca.
//
// Qué repartidores salen lo decide el servidor: a la administración, los activos de la plaza del pedido; a la
// lavandería, solo los suyos. Sin ninguno, la pantalla lo dice con el texto de cada módulo. Un pedido que ya no se
// asigna (entregado, rechazado por la lavandería o cancelado) lo dice y no ofrece ningún botón.
//
// Mientras no llega la respuesta, "Cargando los repartidores…"; si no llega, los mensajes generales de la app e "Intentar
// de nuevo". Colores y medidas de theme.ts (ADR-0013); los íconos, de Icono.tsx (C-323). La lavandería la pide en la columna de
// lectura, que en una tableta va centrada y de 640 dp como máximo (pedidos-lavanderia-E20; C-314 y C-318); la
// administración la deja como estaba.
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { pedidoConFolio } from '../estados/textos';
import { Boton } from '../piezas/Boton';
import { Icono, iconoDelVehiculo, Medallon } from '../piezas/Icono';
import { InsigniaDeEstado } from '../piezas/InsigniaDeEstado';
import { MensajeDeError } from '../piezas/MensajeDeError';
import { Pantalla } from '../piezas/Pantalla';
import { Parrafo } from '../piezas/Parrafo';
import { colorDelEstadoOperativo } from '../piezas/TarjetaDePedidoDeLavanderia';
import { TituloDeSeccion } from '../piezas/TituloDeSeccion';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import { tieneRepartidor, type PedidoQueSeAsigna, type RepartidorQueSeAsigna } from './api';
import { detalleDelRepartidor, repartidorEnTexto, TEXTOS_DE_LA_ASIGNACION as TEXTOS } from './textos';
import { mensajeDeLaAsignacion, useAsignacion, type FuentesDeLaAsignacion } from './useAsignacion';

interface Propiedades<P extends PedidoQueSeAsigna> {
  /** Cómo pide el módulo el pedido con sus repartidores y cómo manda la asignación; memorizadas. */
  fuentes: FuentesDeLaAsignacion<P> | null;
  /** Lo que hace la pantalla al asignar: regresar a la lista de pedidos. */
  alAsignar: (pedido: P) => void;
  alRegresar: () => void;
  /** Lo que dice la pantalla si no hay a quién asignar, con el texto de cada módulo. */
  sinRepartidores: string;
  /** Si la lista es la de la lavandería, que solo trae a los suyos: la pantalla lo dice (repartidor-E53; C-324). */
  propios?: boolean;
  /** En una tableta, el contenido en la columna de lectura (src/piezas/Pantalla.tsx). */
  columnaDeLectura?: boolean;
}

export function PantallaDeAsignacion<P extends PedidoQueSeAsigna>({
  fuentes,
  alAsignar,
  alRegresar,
  sinRepartidores,
  propios = false,
  columnaDeLectura = false,
}: Propiedades<P>) {
  const { asignacion, falla, enviando, aviso, consultarDeNuevo, elegir } = useAsignacion(fuentes, alAsignar);
  const pedido = asignacion?.pedido ?? null;

  return (
    <Pantalla desplazable columnaDeLectura={columnaDeLectura} encabezado={{ titulo: TEXTOS.titulo, alRegresar }}>
      {pedido ? <ElPedido pedido={pedido} /> : null}
      {asignacion === null && falla === null ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargando}</Text>
        </View>
      ) : null}
      {falla ? (
        <>
          <MensajeDeError texto={mensajeDeLaAsignacion(falla)} />
          <Boton variante="secundario" onPress={consultarDeNuevo}>
            {TEXTOS.intentarDeNuevo}
          </Boton>
        </>
      ) : null}
      <MensajeDeError texto={aviso ?? undefined} />
      {asignacion && pedido && !pedido.asignable ? <Parrafo alineacion="inicio">{TEXTOS.noSeAsigna}</Parrafo> : null}
      {asignacion && pedido?.asignable ? (
        <>
          <TituloDeSeccion>{propios ? TEXTOS.tusRepartidores : TEXTOS.repartidores}</TituloDeSeccion>
          {propios && asignacion.repartidores.length > 0 ? (
            <Parrafo alineacion="inicio">{TEXTOS.soloLosTuyos}</Parrafo>
          ) : null}
          {asignacion.repartidores.length === 0 ? <Parrafo alineacion="inicio">{sinRepartidores}</Parrafo> : null}
          {asignacion.repartidores.map((repartidor) => (
            <FilaDelRepartidor
              key={repartidor.id_publico}
              repartidor={repartidor}
              propio={propios}
              loRechazo={pedido.repartidor?.asignacion === 'rechazado' && pedido.repartidor.id_publico === repartidor.id_publico}
              loTiene={tieneRepartidor(pedido) && pedido.repartidor?.id_publico === repartidor.id_publico}
              enviando={enviando === repartidor.id_publico}
              bloqueado={enviando !== null}
              alElegir={() => elegir(repartidor)}
            />
          ))}
        </>
      ) : null}
    </Pantalla>
  );
}

// El pedido que se asigna: "Pedido <folio>", la insignia de su estado y quién lo reparte.
function ElPedido({ pedido }: { pedido: PedidoQueSeAsigna }) {
  return (
    <View style={estilos.tarjeta} testID={`pedido-${pedido.id_publico}`}>
      <View style={estilos.cabecera}>
        <Medallon nombre="pedido" />
        <Text style={[estilos.folio, letra('cuerpo', 'semifuerte')]}>{pedidoConFolio(pedido.folio)}</Text>
        <InsigniaDeEstado
          codigo={pedido.estado.codigo}
          nombre={pedido.estado.nombre}
          forma="cuadrada"
          tono={colorDelEstadoOperativo(pedido.estado.codigo)}
          testID="estado-del-pedido"
        />
      </View>
      <View style={estilos.enLinea}>
        <Icono nombre="reparto" tono={color.semantico.texto_suave} />
        <Text style={[estilos.suave, estilos.crece, letra('cuerpo', 'regular')]} testID="repartidor-del-pedido">
          {repartidorEnTexto(pedido.repartidor)}
        </Text>
      </View>
    </View>
  );
}

interface PropiedadesDeLaFila {
  repartidor: RepartidorQueSeAsigna;
  /** Es de la lavandería que asigna: lleva la etiqueta "De tu lavandería". */
  propio: boolean;
  /** Es quien lo rechazó la última vez: la fila lo dice, y se le puede volver a asignar (repartidor-E54). */
  loRechazo: boolean;
  /** Ya lo tiene, por aceptar o aceptado: dice "Asignado" y no se toca. */
  loTiene: boolean;
  enviando: boolean;
  /** Mientras se manda otra asignación, ninguna fila se toca. */
  bloqueado: boolean;
  alElegir: () => void;
}

function FilaDelRepartidor({ repartidor, propio, loRechazo, loTiene, enviando, bloqueado, alElegir }: PropiedadesDeLaFila) {
  const nombre = repartidor.nombre ?? TEXTOS.sinNombre;
  return (
    <View style={[estilos.tarjeta, loTiene ? estilos.elegida : null]} testID={`repartidor-${repartidor.id_publico}`}>
      <View style={estilos.cabecera}>
        <Medallon nombre={iconoDelVehiculo(repartidor.tipo_vehiculo)} />
        <View style={estilos.crece}>
          <Text style={[estilos.nombre, letra('cuerpo', 'semifuerte')]}>{nombre}</Text>
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{propio ? repartidor.tipo_vehiculo : detalleDelRepartidor(repartidor)}</Text>
          {propio ? (
            <View style={estilos.enLinea}>
              <Icono nombre="lavanderia" tamano={tipografia.escala.cuerpo} />
              <Text style={[estilos.etiqueta, letra('cuerpo', 'semifuerte')]}>{TEXTOS.deTuLavanderia}</Text>
            </View>
          ) : null}
          {loRechazo ? (
            <View style={estilos.enLinea}>
              <Icono nombre="alerta" tamano={tipografia.escala.cuerpo} tono={color.estado.atencion} />
              <Text style={[estilos.rechazo, letra('cuerpo', 'semifuerte')]}>{TEXTOS.rechazoEste}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <Boton
        icono={loTiene ? 'asignado' : 'agregarPersona'}
        ocupado={enviando}
        deshabilitado={loTiene || bloqueado}
        paraLeer={loTiene ? `${TEXTOS.asignado}: ${nombre}` : `${TEXTOS.asignar} a ${nombre}`}
        onPress={alElegir}
      >
        {loTiene ? TEXTOS.asignado : TEXTOS.asignar}
      </Boton>
    </View>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  // El que ya lo tiene, con el borde del color de la acción; el botón lo dice con palabras.
  elegida: {
    borderColor: color.semantico.accion,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
  },
  enLinea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  crece: {
    flex: 1,
  },
  folio: {
    flex: 1,
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  rechazo: {
    color: color.estado.atencion,
    fontSize: tipografia.escala.menor,
  },
  etiqueta: {
    color: color.semantico.accion,
    fontSize: tipografia.escala.menor,
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
