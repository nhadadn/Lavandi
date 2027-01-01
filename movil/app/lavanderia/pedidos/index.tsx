// La pantalla de pedidos de la lavandería, la primera del Módulo B (openspec/changes/pedidos-de-la-lavanderia;
// NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2): a donde entra la cuenta de socio lavandería
// (registro-E33). Muestra sus pedidos activos, lo nuevo siempre hasta arriba (src/pedidos-lavanderia/filtros.ts),
// cada uno con la tarjeta de pedido de socio lavandería, el componente 4 del design system (pedidos-lavanderia-E03).
// Sin pedidos, un mensaje neutro; si la lista no llega, sin escenario propio, los mensajes generales de la app, como
// "Mis pedidos".
//
// En el pedido que espera respuesta, "Aceptar" abre la pantalla que pide cuándo estará lista la ropa
// (pedidos-lavanderia-E07 y E24) y "Rechazar", la que pide el motivo (pedidos-lavanderia-E12 y E13). El pedido aceptado
// ofrece solo el botón de su paso siguiente (estados-E06): la tarjeta se bloquea mientras se manda y se pone al día con
// la respuesta; si ya no es el paso siguiente (409), el mensaje del servidor va arriba de la lista y la lista se vuelve a
// consultar. Los botones piden antes su confirmación, con el folio (estados-E27). "Marcar como
// recolectado" no se manda desde la tarjeta: abre la recolección, que pide las fotos de lo que recolecta antes de
// marcarlo (C-263; estados-E25).
//
// Desde que la acepta, cada tarjeta trae el cliente, su teléfono y las dos direcciones con "Abrir en el mapa"
// (pedidos-lavanderia-E04), y "Asignar repartidor", que abre la asignación a uno de sus repartidores (C-260;
// repartidor-E41).
//
// Bajo el título, las entradas a lo demás del Módulo B, cada una con su ícono (C-323), mientras no exista una
// barra inferior: el historial de pedidos (historial-lavanderia-E01), las estadísticas
// (historial-lavanderia-E05), el perfil y horarios (alta-lavanderias-E19) y sus repartidores (repartidor-E51).
//
// Los filtros dicen cuántos hay de cada uno: nuevos, sin repartidor, en proceso, rechazados y cancelados por el cliente
// (pedidos-lavanderia-E23). Con dos o más sin repartidor, "Asignar varios" (repartidor-E55).
//
// "Cerrar sesión" va al final del desplazamiento, con la confirmación de la app (registro-E13). La composición sigue las imágenes del Módulo
// B de la Propuesta 04: el título a la izquierda y las tarjetas debajo.
// En una tableta (600 dp o más), las tarjetas van en dos columnas, con sus mismos datos y botones
// (pedidos-lavanderia-E20; C-314 y C-318); en un celular, una debajo de otra (pedidos-lavanderia-E21).
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { RUTA_DEL_PERFIL_DE_LA_LAVANDERIA } from '../../../src/alta-lavanderias/rutas';
import { TEXTOS_DE_LA_LAVANDERIA_DEL_SOCIO } from '../../../src/alta-lavanderias/textos';
import { mensajeDeLaFalla } from '../../../src/cercanas/textos';
import {
  RUTA_DE_LAS_ESTADISTICAS_DE_LA_LAVANDERIA,
  RUTA_DEL_HISTORIAL_DE_LA_LAVANDERIA,
} from '../../../src/historial-lavanderia/rutas';
import { TEXTOS_DEL_HISTORIAL_DE_LA_LAVANDERIA } from '../../../src/historial-lavanderia/textos';
import { ESTADO_RECOLECTADO } from '../../../src/estados/fotosDeEvidencia';
import { usePedidosCerrados } from '../../../src/estados/usePedidosCerrados';
import { TEXTOS_DE_LA_ASIGNACION } from '../../../src/asignacion/textos';
import { consultarCerradosDeLaLavanderia } from '../../../src/pedidos-lavanderia/api';
import { pedidosPorFiltro, type FiltroDeLaLavanderia } from '../../../src/pedidos-lavanderia/filtros';
import {
  RUTA_DE_LA_ASIGNACION_DE_VARIOS,
  rutaDeLaAceptacion,
  rutaDeLaAsignacion,
  rutaDeLaRecoleccion,
  rutaDelRechazo,
} from '../../../src/pedidos-lavanderia/rutas';
import { TEXTOS_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA as TEXTOS } from '../../../src/pedidos-lavanderia/textos';
import { useAccionesDeLaLavanderia } from '../../../src/pedidos-lavanderia/useAccionesDeLaLavanderia';
import { usePedidosDeLaLavanderia } from '../../../src/pedidos-lavanderia/usePedidosDeLaLavanderia';
import { Boton } from '../../../src/piezas/Boton';
import { FiltrosConConteo } from '../../../src/piezas/FiltrosConConteo';
import { CabezaDelModulo } from '../../../src/piezas/CabezaDelModulo';
import { EntradasConIcono } from '../../../src/piezas/EntradasConIcono';
import { FallaConReintento } from '../../../src/piezas/FallaConReintento';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { Rejilla } from '../../../src/piezas/Rejilla';
import { TarjetaDePedidoDeLavanderia } from '../../../src/piezas/TarjetaDePedidoDeLavanderia';
import {
  RUTA_DE_MIS_REPARTIDORES,
  TEXTOS_DE_LOS_REPARTIDORES,
} from '../../../src/repartidores-lavanderia/textos';
import { CerrarSesion } from '../../../src/sesion/CerrarSesion';
import { useSesion } from '../../../src/sesion/ProveedorDeSesion';
import { letra } from '../../../src/tema/letra';
import { color, espaciado, tipografia } from '../../../src/tema/theme';

const LOS_FILTROS = ['todos', 'nuevos', 'sin-repartidor', 'en-proceso', 'rechazados', 'cancelados'] as const;

export default function PedidosDeLaLavanderia() {
  const router = useRouter();
  const lista = usePedidosDeLaLavanderia();
  const { pedidos, falla } = lista;
  const acciones = useAccionesDeLaLavanderia(lista);
  const { token } = useSesion();
  const deLosCerrados = useMemo(() => (token ? () => consultarCerradosDeLaLavanderia(token) : null), [token]);
  const { cerrados, falla: fallaDeLosCerrados, consultarDeNuevo } = usePedidosCerrados(deLosCerrados);
  const [filtro, setFiltro] = useState<FiltroDeLaLavanderia>('todos');
  const porFiltro = pedidosPorFiltro(pedidos ?? [], cerrados);
  const enElFiltro = porFiltro[filtro];
  const esDeCerrados = filtro === 'rechazados' || filtro === 'cancelados';
  const seAsignanVarios =
    (filtro === 'todos' || filtro === 'sin-repartidor') && (porFiltro['sin-repartidor']?.length ?? 0) > 1;
  // El mensaje de la lista solo si no repite el de la última acción, como sin conexión en las dos.
  const mensajeDeLaLista = falla ? mensajeDeLaFalla(falla) : null;

  return (
    <Pantalla desplazable>
      <CabezaDelModulo modulo={TEXTOS.modulo} titulo={TEXTOS.titulo} />
      <EntradasConIcono
        entradas={[
          {
            texto: TEXTOS_DEL_HISTORIAL_DE_LA_LAVANDERIA.historial,
            icono: 'historial',
            alTocar: () => router.push(RUTA_DEL_HISTORIAL_DE_LA_LAVANDERIA),
          },
          {
            texto: TEXTOS_DEL_HISTORIAL_DE_LA_LAVANDERIA.estadisticas,
            icono: 'estadisticas',
            alTocar: () => router.push(RUTA_DE_LAS_ESTADISTICAS_DE_LA_LAVANDERIA),
          },
          {
            texto: TEXTOS_DE_LA_LAVANDERIA_DEL_SOCIO.perfilYHorarios,
            icono: 'horarios',
            alTocar: () => router.push(RUTA_DEL_PERFIL_DE_LA_LAVANDERIA),
          },
          {
            texto: TEXTOS_DE_LOS_REPARTIDORES.misRepartidores,
            icono: 'personas',
            alTocar: () => router.push(RUTA_DE_MIS_REPARTIDORES),
          },
        ]}
      />
      <MensajeDeError texto={acciones.aviso ?? undefined} />
      {pedidos !== null ? (
        <FiltrosConConteo
          elegido={filtro}
          alElegir={setFiltro}
          filtros={LOS_FILTROS.map((clave) => ({
            clave,
            texto: TEXTOS.filtros[clave],
            cuantos: porFiltro[clave]?.length ?? null,
          }))}
        />
      ) : null}
      {seAsignanVarios ? (
        <Boton variante="secundario" icono="personas" onPress={() => router.push(RUTA_DE_LA_ASIGNACION_DE_VARIOS)}>
          {TEXTOS_DE_LA_ASIGNACION.asignarVarios}
        </Boton>
      ) : null}
      {(esDeCerrados ? cerrados === null && fallaDeLosCerrados === null : pedidos === null && falla === null) ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargando}</Text>
        </View>
      ) : null}
      {pedidos !== null && enElFiltro?.length === 0 ? (
        <Parrafo alineacion="inicio">{TEXTOS.sinPedidosEnElFiltro[filtro]}</Parrafo>
      ) : null}
      <Rejilla>
        {(pedidos === null ? null : enElFiltro)?.map((pedido) => (
          <TarjetaDePedidoDeLavanderia
            key={pedido.id_publico}
            pedido={pedido}
            enviando={acciones.enviandoEl(pedido)}
            alAceptar={() => router.push(rutaDeLaAceptacion(pedido.id_publico))}
            alRechazar={() => router.push(rutaDelRechazo(pedido.id_publico))}
            alAsignar={() => router.push(rutaDeLaAsignacion(pedido.id_publico))}
            alAvanzar={() =>
              pedido.siguiente?.estado === ESTADO_RECOLECTADO
                ? router.push(rutaDeLaRecoleccion(pedido.id_publico))
                : acciones.avanzar(pedido)
            }
          />
        ))}
      </Rejilla>
      <FallaConReintento
        texto={mensajeDeLaLista && mensajeDeLaLista !== acciones.aviso ? mensajeDeLaLista : undefined}
        alReintentar={lista.consultarDeNuevo}
      />
      {esDeCerrados && fallaDeLosCerrados && !falla ? (
        <FallaConReintento texto={mensajeDeLaFalla(fallaDeLosCerrados)} alReintentar={consultarDeNuevo} />
      ) : null}
      <CerrarSesion />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
});
