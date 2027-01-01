// Asignar varios pedidos a la vez (repartidor-E55; C-327): la lavandería marca los que no tienen repartidor, elige a uno de
// los suyos y lo confirma una sola vez. Con los que queden, repite con otro. Quién lleva qué lo decide siempre la persona:
// no hay asignación automática (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo C #2).
//
// Cada pedido se manda con la misma operación de siempre, uno tras otro (repartidor-E38 y E41): si uno no se puede
// asignar, los demás sí quedan, y la pantalla dice cuál no y por qué. Los pedidos salen de la lista compartida del
// módulo; los repartidores, los que el servidor da para el primero de ellos.
// shortcut: una cuenta con dos lavanderías ve los repartidores de la del primer pedido; el servidor rechaza uno que no
// sea de la lavandería de cada pedido y la pantalla lo dice.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { RepartidorQueSeAsigna } from '../../../../src/asignacion/api';
import {
  asignasteVarios,
  botonDeVarios,
  noSeAsigno,
  quienLoRechazo,
  TEXTOS_DE_LA_ASIGNACION as TEXTOS,
} from '../../../../src/asignacion/textos';
import { mensajeDeLaAsignacion, type FallaDeLaAsignacion } from '../../../../src/asignacion/useAsignacion';
import { pedidoConFolio } from '../../../../src/estados/textos';
import { useRegresar } from '../../../../src/navegacion/regresar';
import { fuentesDeLaAsignacion } from '../../../../src/pedidos-lavanderia/api';
import { pedidosPorFiltro } from '../../../../src/pedidos-lavanderia/filtros';
import { recoleccionEnTexto } from '../../../../src/pedidos-lavanderia/textos';
import { usePedidosDeLaLavanderia } from '../../../../src/pedidos-lavanderia/usePedidosDeLaLavanderia';
import { RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA } from '../../../../src/pedidos-lavanderia/rutas';
import { Boton } from '../../../../src/piezas/Boton';
import { confirmar } from '../../../../src/piezas/confirmar';
import { Enlace } from '../../../../src/piezas/Enlace';
import { FallaConReintento } from '../../../../src/piezas/FallaConReintento';
import { Icono, iconoDelVehiculo, Medallon } from '../../../../src/piezas/Icono';
import { MensajeDeError } from '../../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../../src/piezas/Pantalla';
import { Parrafo } from '../../../../src/piezas/Parrafo';
import { TituloDeSeccion } from '../../../../src/piezas/TituloDeSeccion';
import { useSesion } from '../../../../src/sesion/ProveedorDeSesion';
import { letra } from '../../../../src/tema/letra';
import { TARJETA } from '../../../../src/piezas/tarjeta';
import { accesibilidad, color, espaciado, tipografia } from '../../../../src/tema/theme';

export default function AsignarVarios() {
  const { token } = useSesion();
  const regresar = useRegresar(RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA);
  const { pedidos, reemplazar } = usePedidosDeLaLavanderia();
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());
  const [elegido, setElegido] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [logro, setLogro] = useState<string | null>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  // Ataja el segundo toque antes de que el botón se bloquee.
  const enCamino = useRef(false);

  const candidatos = pedidos === null ? null : (pedidosPorFiltro(pedidos, null)['sin-repartidor'] ?? []);
  const { repartidores, falla, consultarDeNuevo } = useRepartidoresDe(token, candidatos?.[0]?.id_publico ?? null);
  // Uno que se marcó y ya no espera repartidor, por ejemplo porque otro teléfono lo asignó, deja de contar.
  const porAsignar = candidatos?.filter(({ id_publico: id }) => marcados.has(id)) ?? [];
  const repartidor = repartidores?.find(({ id_publico: id }) => id === elegido) ?? null;
  const todosMarcados = candidatos !== null && porAsignar.length === candidatos.length;

  function alternar(id: string) {
    setLogro(null);
    setMarcados((anteriores) => {
      const nuevos = new Set(anteriores);
      if (!nuevos.delete(id)) {
        nuevos.add(id);
      }
      return nuevos;
    });
  }

  async function mandar(aQuien: RepartidorQueSeAsigna) {
    if (!token || enCamino.current) {
      return;
    }
    enCamino.current = true;
    setEnviando(true);
    setAvisos([]);
    const queNo: string[] = [];
    // Uno tras otro: así el servidor no recibe una ráfaga y cada respuesta dice de qué pedido es.
    for (const pedido of porAsignar) {
      const resultado = await fuentesDeLaAsignacion(token, pedido.id_publico).asignar(aQuien.id_publico);
      if (resultado.ok) {
        reemplazar(resultado.datos);
      } else {
        queNo.push(noSeAsigno(pedido.folio, mensajeDeLaAsignacion(resultado)));
      }
    }
    enCamino.current = false;
    setEnviando(false);
    setMarcados(new Set());
    setElegido(null);
    setAvisos(queNo);
    const cuantos = porAsignar.length - queNo.length;
    setLogro(cuantos > 0 ? asignasteVarios(cuantos, aQuien) : null);
    if (queNo.length === 0 && candidatos?.length === porAsignar.length) {
      regresar();
    }
  }

  function pedirConfirmacion() {
    if (repartidor) {
      confirmar({
        titulo: `¿${botonDeVarios(porAsignar.length, repartidor)}?`,
        texto: porAsignar.length === 1 ? TEXTOS.leLlega : TEXTOS.lesLlega,
        accion: TEXTOS.asignar,
        icono: iconoDelVehiculo(repartidor.tipo_vehiculo),
        alConfirmar: () => void mandar(repartidor),
      });
    }
  }

  return (
    <Pantalla
      desplazable
      columnaDeLectura
      encabezado={{ titulo: TEXTOS.tituloDeVarios, alRegresar: regresar }}
      acciones={
        candidatos?.length ? (
          <Boton
            icono="agregarPersona"
            ocupado={enviando}
            deshabilitado={porAsignar.length === 0 || repartidor === null}
            onPress={pedirConfirmacion}
          >
            {botonDeVarios(porAsignar.length, repartidor)}
          </Boton>
        ) : undefined
      }
    >
      {logro ? (
        <Text accessibilityLiveRegion="polite" style={[estilos.logro, letra('cuerpo', 'semifuerte')]}>
          {logro}
        </Text>
      ) : null}
      {avisos.map((aviso) => (
        <MensajeDeError key={aviso} texto={aviso} />
      ))}
      {candidatos === null ? <ActivityIndicator color={color.semantico.accion} /> : null}
      {candidatos?.length === 0 ? <Parrafo alineacion="inicio">{TEXTOS.todosTienen}</Parrafo> : null}
      {candidatos?.length ? (
        <>
          <Parrafo alineacion="inicio">{TEXTOS.queHacerConVarios}</Parrafo>
          <TituloDeSeccion>{TEXTOS.pedidosSinRepartidor}</TituloDeSeccion>
          <Enlace
            texto={todosMarcados ? TEXTOS.quitarMarcas : TEXTOS.marcarTodos}
            alTocar={() => setMarcados(todosMarcados ? new Set() : new Set(candidatos.map(({ id_publico: id }) => id)))}
          />
          {candidatos.map((pedido) => (
            <Opcion
              key={pedido.id_publico}
              testID={`marcar-${pedido.id_publico}`}
              papel="checkbox"
              elegida={marcados.has(pedido.id_publico)}
              bloqueada={enviando}
              titulo={pedidoConFolio(pedido.folio)}
              detalles={[
                recoleccionEnTexto(pedido),
                ...(pedido.repartidor?.asignacion === 'rechazado' ? [quienLoRechazo(pedido.repartidor)] : []),
              ]}
              alTocar={() => alternar(pedido.id_publico)}
            />
          ))}
          <TituloDeSeccion>{TEXTOS.quienLosLleva}</TituloDeSeccion>
          {repartidores === null && falla === null ? <ActivityIndicator color={color.semantico.accion} /> : null}
          {falla ? <FallaConReintento texto={mensajeDeLaAsignacion(falla)} alReintentar={consultarDeNuevo} /> : null}
          {repartidores?.length === 0 ? (
            <Parrafo alineacion="inicio">{TEXTOS.sinRepartidoresDeLaLavanderia}</Parrafo>
          ) : null}
          {repartidores?.map((fila) => (
            <Opcion
              key={fila.id_publico}
              testID={`elegir-${fila.id_publico}`}
              papel="radio"
              elegida={fila.id_publico === elegido}
              bloqueada={enviando}
              vehiculo={fila.tipo_vehiculo}
              titulo={fila.nombre ?? TEXTOS.sinNombre}
              detalles={[fila.tipo_vehiculo]}
              alTocar={() => setElegido(fila.id_publico)}
            />
          ))}
        </>
      ) : null}
    </Pantalla>
  );
}

/** Los repartidores de la lavandería, los que el servidor deja asignar a ese pedido; se piden al abrir y al volver. */
function useRepartidoresDe(token: string | null, idDelPedido: string | null) {
  const [repartidores, setRepartidores] = useState<RepartidorQueSeAsigna[] | null>(null);
  const [falla, setFalla] = useState<FallaDeLaAsignacion | null>(null);
  const fuentes = useMemo(
    () => (token && idDelPedido ? fuentesDeLaAsignacion(token, idDelPedido) : null),
    [token, idDelPedido],
  );
  const montada = useRef(true);
  useEffect(() => {
    montada.current = true;
    return () => {
      montada.current = false;
    };
  }, []);
  const consultar = useCallback(async () => {
    const resultado = await fuentes?.consultar();
    if (!resultado || !montada.current) {
      return;
    }
    if (resultado.ok) {
      setRepartidores(resultado.datos.repartidores);
      setFalla(null);
    } else {
      setFalla(resultado);
    }
  }, [fuentes]);
  useFocusEffect(
    useCallback(() => {
      void consultar();
    }, [consultar]),
  );
  return {
    repartidores,
    falla,
    consultarDeNuevo: () => {
      setFalla(null);
      void consultar();
    },
  };
}

interface PropiedadesDeLaOpcion {
  testID: string;
  /** checkbox: se marcan varias; radio: se elige una. */
  papel: 'checkbox' | 'radio';
  elegida: boolean;
  bloqueada: boolean;
  titulo: string;
  detalles: string[];
  vehiculo?: string;
  alTocar: () => void;
}

// Una fila que se toca completa, con su marca a la izquierda; se anuncia como casilla o como opción.
function Opcion({ testID, papel, elegida, bloqueada, titulo, detalles, vehiculo, alTocar }: PropiedadesDeLaOpcion) {
  const marca = papel === 'checkbox' ? (elegida ? 'marcado' : 'sinMarcar') : elegida ? 'elegido' : 'sinElegir';
  return (
    <Pressable
      testID={testID}
      accessibilityRole={papel}
      accessibilityState={{ checked: elegida, disabled: bloqueada }}
      accessibilityLabel={[titulo, ...detalles].join('. ')}
      disabled={bloqueada}
      onPress={alTocar}
      style={({ pressed }) => [estilos.opcion, elegida ? estilos.elegida : null, pressed ? estilos.presionada : null]}
    >
      <Icono
        nombre={marca}
        tamano={espaciado[5]}
        tono={elegida ? color.semantico.accion : color.semantico.borde_fuerte}
      />
      {vehiculo === undefined ? null : <Medallon nombre={iconoDelVehiculo(vehiculo)} />}
      <View style={estilos.crece}>
        <Text style={[estilos.titulo, letra('cuerpo', 'semifuerte')]}>{titulo}</Text>
        {detalles.map((detalle) => (
          <Text key={detalle} style={[estilos.detalle, letra('cuerpo', 'regular')]}>
            {detalle}
          </Text>
        ))}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  logro: {
    color: color.estado.exito,
    fontSize: tipografia.escala.cuerpo,
  },
  opcion: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    padding: espaciado[3],
    ...TARJETA,
  },
  elegida: {
    borderColor: color.semantico.accion,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  crece: {
    flex: 1,
  },
  titulo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  detalle: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
