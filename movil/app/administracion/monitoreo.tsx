// Monitoreo de pedidos (F-D04; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #4, "Vista en tiempo real de todos
// los pedidos activos con mapa"; administracion-app-E28 a E30 y E80): se abre con "Monitoreo de pedidos" en el inicio
// del módulo (administracion-app-E03). Arriba, cuántos pedidos activos hay, por estado y por plaza; después, el mapa con
// los marcadores; y al final, las recolecciones como un horario. Todo sale de la misma respuesta de
// GET /api/administracion/monitoreo, que se pide cada 30 s mientras la pantalla está visible y la app al frente
// (administracion-app-E29; ADR-0022, decisión 12): el mapa no se vuelve a crear, cambian sus marcadores. Ningún
// repartidor (DD-077).
//
// La composición y los textos son los de P7-10 de la Propuesta 7 (C-249; design.md, sección 4, F-D04, «Con la
// Propuesta 7»), y donde no cambia, los de las imágenes 25 a 27 de la Propuesta 06:
// - el resumen: el total en grande, "pedidos activos" ("1 pedido activo" con uno), "Todas las plazas · se pone al día
//   cada 30 s" y, bajo una línea, "Por estado" y "Por plaza", que cuentan las filas de la respuesta con la regla de
//   "Ahora" del tablero (contarLosPedidosActivos(); administracion-app-E68);
// - el mapa con la leyenda de sus letras;
// - "Recolecciones": un horario en una sola tarjeta, con un encabezado por día de recolección (el del día del teléfono,
//   con "· hoy"), cada pedido en una FilaDelHorario, en el orden de la respuesta, y la LineaDeAhora con la hora del
//   teléfono entre el último pedido cuya recolección ya empezó y el primero que no; si ya empezaron todas, al final, y
//   si ninguna, al principio (design.md, sección 5, «Lo que se decide aquí», punto 12). Se comparan instantes: el
//   inicio de la ventana lleva el desfase de su plaza.
//
// Bajo cada fila del horario, quién reparte el pedido y, si se puede asignar, "Asignar repartidor" o "Reasignar", que
// abre la asignación del pedido (app/administracion/asignacion/[id].tsx; C-260; repartidor-E38 a E42). P7-10 no lo
// dibuja: va con el texto menor y el enlace de la app, debajo de los datos del pedido.
//
// Lo que P7-10 no dibuja, como estaba:
// - En una compilación de Android sin la llave del mapa, el mapa es el alterno, con los mismos marcadores y su leyenda
//   (administracion-app-E30; src/cercanas/mapa.ts; ADR-0009, adenda del 2026-12-14). El aviso de la imagen 26 ya no se
//   ve: si el alterno no carga, lo dice en su lugar.
// - Sin pedidos activos, "0 pedidos activos", sin barras ni horario, el mapa sin marcadores y "No hay pedidos activos.",
//   el texto del panel (imagen 27).
// - Mientras no llega la primera respuesta, el resumen sin total y "Cargando los pedidos activos…". Si una consulta no
//   llega, sin escenario propio: se queda la última respuesta, con los mensajes generales de la app e "Intentar de
//   nuevo", como la imagen 05 de la Propuesta 06. Con un 401, el cliente de la administración ya volvió al inicio de
//   sesión (administracion-app-E05).
import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { fechaDelTelefono } from '../../src/agenda/fechas';
import { horaDelTelefono } from '../../src/administracion/fechas';
import type { PedidoDelMonitoreo } from '../../src/administracion/monitoreo/api';
import { contarLosPedidosActivos } from '../../src/administracion/monitoreo/conteos';
import { FilaDelHorario } from '../../src/administracion/monitoreo/FilaDelHorario';
import { LineaDeAhora } from '../../src/administracion/monitoreo/LineaDeAhora';
import { MapaDelMonitoreo } from '../../src/administracion/monitoreo/MapaDelMonitoreo';
import { PorEstadoYPorPlaza } from '../../src/administracion/monitoreo/PorEstadoYPorPlaza';
import {
  fechaDelHorario,
  mensajeDelMonitoreo,
  pedidosActivos,
  resumenDelMonitoreo,
  TEXTOS_DEL_MONITOREO as TEXTOS,
} from '../../src/administracion/monitoreo/textos';
import { useMonitoreo } from '../../src/administracion/monitoreo/useMonitoreo';
import { RUTA_DEL_INICIO_DE_LA_ADMINISTRACION } from '../../src/administracion/rutas';
import { rutaDeLaAsignacion } from '../../src/administracion/monitoreo/asignacion';
import { QuienLoReparte } from '../../src/asignacion/QuienLoReparte';
import { useRegresar } from '../../src/navegacion/regresar';
import { Boton } from '../../src/piezas/Boton';
import { MensajeDeError } from '../../src/piezas/MensajeDeError';
import { Pantalla } from '../../src/piezas/Pantalla';
import { TituloDeSeccion } from '../../src/piezas/TituloDeSeccion';
import { escalaDeTitular, letra } from '../../src/tema/letra';
import { TARJETA } from '../../src/piezas/tarjeta';
import { color, espaciado, grosor, tipografia } from '../../src/tema/theme';

export default function MonitoreoDePedidos() {
  const regresar = useRegresar(RUTA_DEL_INICIO_DE_LA_ADMINISTRACION);
  const { monitoreo, falla, consultarDeNuevo } = useMonitoreo();
  const pedidos = monitoreo?.pedidos ?? null;
  const hayPedidos = pedidos !== null && pedidos.length > 0;
  // La hora del teléfono al dibujar: cada consulta de 30 s vuelve a dibujar y la pone al día.
  const ahora = new Date();

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS.titulo, alRegresar: regresar }}>
      <View style={[estilos.tarjeta, estilos.resumen]} testID="resumen-del-monitoreo">
        <View style={estilos.cabeza}>
          {pedidos ? <Total cuantos={pedidos.length} /> : null}
          <Text style={[estilos.menor, letra('cuerpo', 'regular')]}>{resumenDelMonitoreo()}</Text>
        </View>
        {monitoreo && hayPedidos ? (
          <>
            <View style={estilos.linea} />
            <PorEstadoYPorPlaza
              contados={contarLosPedidosActivos(monitoreo)}
              etiquetaDeLosEstados={TEXTOS.porEstado}
            />
          </>
        ) : null}
      </View>
      {/* Siempre en el mismo lugar, aun sin respuesta: así el mapa se crea una vez. */}
      <View style={estilos.conSuLeyenda}>
        <MapaDelMonitoreo marcadores={monitoreo?.marcadores ?? []} />
        {hayPedidos ? (
          <Text style={[estilos.menor, letra('cuerpo', 'regular')]} testID="leyenda-del-mapa">
            {TEXTOS.leyenda}
          </Text>
        ) : null}
      </View>
      {monitoreo === null && falla === null ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.parrafo, letra('cuerpo', 'regular')]}>{TEXTOS.cargando}</Text>
        </View>
      ) : null}
      {falla ? (
        <>
          <MensajeDeError texto={mensajeDelMonitoreo(falla)} />
          <Boton variante="secundario" onPress={consultarDeNuevo}>
            {TEXTOS.intentarDeNuevo}
          </Boton>
        </>
      ) : null}
      {pedidos?.length === 0 ? (
        <View style={estilos.tarjeta}>
          <Text style={[estilos.parrafo, letra('cuerpo', 'regular')]}>{TEXTOS.sinPedidos}</Text>
        </View>
      ) : null}
      {pedidos && hayPedidos ? (
        <>
          <TituloDeSeccion>{TEXTOS.recolecciones}</TituloDeSeccion>
          <Horario pedidos={pedidos} ahora={ahora} />
        </>
      ) : null}
    </Pantalla>
  );
}

// El total en grande y lo que cuenta, que concuerda con él: "9 pedidos activos", "1 pedido activo", "0 pedidos
// activos" (P7-10). Se lee en un solo anuncio.
function Total({ cuantos }: { cuantos: number }) {
  const queCuenta = pedidosActivos(cuantos);
  return (
    <View
      accessible
      accessibilityLabel={`${cuantos} ${queCuenta}`}
      style={estilos.total}
      testID="resumen-del-monitoreo-total"
    >
      <Text style={[estilos.cifra, letra('titulares', 'fuerte')]}>{String(cuantos)}</Text>
      <Text style={[estilos.queCuenta, letra('titulares', 'fuerte')]}>{queCuenta}</Text>
    </View>
  );
}

/** Lo que lleva el horario, de arriba abajo. */
type ParteDelHorario =
  | { tipo: 'fecha'; fecha: string; esHoy: boolean; llave: string }
  | { tipo: 'pedido'; pedido: PedidoDelMonitoreo; trasOtroPedido: boolean }
  | { tipo: 'ahora' };

/**
 * El horario de los pedidos, en el orden de la respuesta: un encabezado cada vez que cambia el día de la recolección y
 * la línea de ahora antes del primer pedido cuya recolección no ha empezado; si no ha empezado ninguna, al principio,
 * antes del primer encabezado, y si ya empezaron todas, al final (administracion-app-E80; design.md, sección 5, «Lo que
 * se decide aquí», punto 12). Cuando el primer pedido sin empezar abre su día y hay otros antes, E80 solo dice que la
 * línea va entre los dos pedidos, y el encabezado queda en medio; esta pantalla elige: si ese día no es el de hoy, la
 * línea va antes de su encabezado, así no queda bajo el encabezado del día que sigue al último pedido empezado; si es el
 * de hoy, va bajo él, porque la hora del teléfono es de ese día. Solo compara instantes y fechas de la respuesta con el
 * reloj del teléfono: no cuenta nada.
 */
function partesDelHorario(pedidos: readonly PedidoDelMonitoreo[], ahora: Date): ParteDelHorario[] {
  const hoy = fechaDelTelefono(ahora);
  const primeroSinEmpezar = pedidos.findIndex(({ ventana }) => Date.parse(ventana.inicio) > ahora.getTime());
  const partes: ParteDelHorario[] = [];
  pedidos.forEach((pedido, indice) => {
    const { fecha } = pedido.ventana;
    const abreSuDia = indice === 0 || pedidos[indice - 1].ventana.fecha !== fecha;
    const ahoraAntesDelDia = indice === primeroSinEmpezar && (indice === 0 || (abreSuDia && fecha !== hoy));
    if (ahoraAntesDelDia) {
      partes.push({ tipo: 'ahora' });
    }
    if (abreSuDia) {
      partes.push({ tipo: 'fecha', fecha, esHoy: fecha === hoy, llave: pedido.id_publico });
    }
    if (indice === primeroSinEmpezar && !ahoraAntesDelDia) {
      partes.push({ tipo: 'ahora' });
    }
    partes.push({ tipo: 'pedido', pedido, trasOtroPedido: partes.at(-1)?.tipo === 'pedido' });
  });
  if (primeroSinEmpezar === -1) {
    partes.push({ tipo: 'ahora' });
  }
  return partes;
}

// "Recolecciones" como un horario en una sola tarjeta (P7-10).
function Horario({ pedidos, ahora }: { pedidos: readonly PedidoDelMonitoreo[]; ahora: Date }) {
  const router = useRouter();
  return (
    <View style={estilos.horario} testID="horario">
      {partesDelHorario(pedidos, ahora).map((parte) => {
        switch (parte.tipo) {
          case 'fecha':
            return (
              <View key={`fecha-${parte.llave}`} style={estilos.fecha} testID={`fecha-${parte.fecha}`}>
                <Text style={[estilos.textoDeLaFecha, letra('cuerpo', 'fuerte')]}>
                  {fechaDelHorario(parte.fecha, parte.esHoy)}
                </Text>
              </View>
            );
          case 'pedido':
            return (
              <View key={parte.pedido.id_publico}>
                <FilaDelHorario pedido={parte.pedido} trasOtroPedido={parte.trasOtroPedido} />
                <View style={estilos.asignacion}>
                  <QuienLoReparte
                    pedido={parte.pedido}
                    alAsignar={() => router.push(rutaDeLaAsignacion(parte.pedido.id_publico))}
                  />
                </View>
              </View>
            );
          case 'ahora':
            return <LineaDeAhora key="ahora" hora={horaDelTelefono(ahora)} />;
        }
      })}
    </View>
  );
}

// Las medidas de P7-10 que tokens.json no tiene se arman con los tokens de espaciado, la más cercana y, en un empate,
// la mayor (design.md, sección 5, «Lo que se decide aquí», punto 14): el relleno del resumen, 16 donde la maqueta pone
// 14 arriba y abajo, como ResumenPorEstado; entre el total y "Todas las plazas", 4 donde pone 2; entre la cifra y lo que
// cuenta, 12 donde pone 10; entre el mapa y su leyenda, 8; y el encabezado de cada día, 12 y 16 donde pone 10 y 14.
const estilos = StyleSheet.create({
  // El texto menor y suave: "Todas las plazas · se pone al día cada 30 s" y la leyenda del mapa.
  menor: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  parrafo: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.normal,
  },
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  tarjeta: {
    padding: espaciado[4],
    ...TARJETA,
  },
  // La .resumen de P7-10.
  resumen: {
    gap: espaciado[3],
  },
  cabeza: {
    gap: espaciado[1],
  },
  total: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: espaciado[3],
  },
  cifra: {
    color: color.semantico.texto,
    ...escalaDeTitular(tipografia.escala.despliegue),
  },
  queCuenta: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    lineHeight: tipografia.escala.cuerpo_grande * tipografia.interlineado.apretado,
  },
  linea: {
    height: grosor.control,
    backgroundColor: color.semantico.borde,
  },
  conSuLeyenda: {
    gap: espaciado[2],
  },
  // La .horario de P7-10: una sola tarjeta, con sus filas a todo lo ancho.
  horario: {
    overflow: 'hidden',
    ...TARJETA,
  },
  // Quién reparte el pedido, bajo sus datos: alineado con la columna de los datos de la fila (la hora mide 64 y la
  // separa 12), con el mismo relleno de la fila a la derecha y abajo.
  asignacion: {
    paddingLeft: espaciado[4] + espaciado[8] + espaciado[3],
    paddingRight: espaciado[4],
    paddingBottom: espaciado[3],
  },
  // La .hor-fecha de P7-10: sobre el fondo de la pantalla, con una línea debajo.
  fecha: {
    paddingVertical: espaciado[3],
    paddingHorizontal: espaciado[4],
    borderBottomWidth: grosor.control,
    borderBottomColor: color.semantico.borde,
    backgroundColor: color.semantico.fondo,
  },
  textoDeLaFecha: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
});
