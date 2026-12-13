// "Cómo va el negocio": las cuatro tarjetas de cifra del tablero del inicio (design.md del cambio
// administracion-en-la-app, sección 5, "El tablero del inicio", paso 2, y "De qué ruta y campo sale cada cifra"; tareas
// 24.12 y 24.15; administracion-app-E64, E70 a E72), como la .kpis de P7-01 a P7-05 de la Propuesta 7 (C-249):
//
// - "Pedidos activos", de media anchura: cuántos pedidos trae GET monitoreo, "Ahora, en todas las plazas" y "Se pone al
//   día cada 30 s"; abre el monitoreo. Si una consulta de cada 30 s falla, se queda la cifra de la última respuesta con
//   "Sin poner al día desde las HH:MM" en ámbar (P7-04);
// - "Pedidos", de media anchura: pedidos y pedidos_anterior del periodo de GET indicadores/operaciones?granularidad=mes,
//   "Noviembre, hasta hoy" y ComparacionDePeriodos ("nov." sin relleno y "oct." lleno), sin diferencia ni porcentaje; el
//   mes sale de periodo y periodo_anterior; abre los indicadores en Operaciones;
// - "Ingresos", ancha: total.ingresos_texto y total.pagos de GET ingresos sin parámetros, "Noviembre, hasta hoy · 31
//   pagos confirmados"; el mes sale de rango.desde; abre los ingresos;
// - "Usuarios activos", ancha: sin cifra, sin "›" y sin consulta, con "Por confirmar · DD-111" y "Sin cifra hasta que
//   se defina qué actividad cuenta." (administracion-app-E74, bloqueado por DD-111).
//
// Cada tarjeta carga y falla por su cuenta (TarjetaDeCifra): mientras llega, su esqueleto y su texto para el lector de
// pantalla; si falla, "No se pudo cargar esta cifra." con "Intentar de nuevo", que pide solo su ruta (la tabla "Cada
// parte, mientras llega y si falla" de design.md, sección 5). La app no calcula ninguna cifra: cuenta las filas de una
// respuesta, elige un campo o da formato a una fecha.
import { StyleSheet, View } from 'react-native';

import { ComparacionDePeriodos } from '../../piezas/ComparacionDePeriodos';
import { TarjetaDeCifra, type EstadoDeLaCifra } from '../../piezas/TarjetaDeCifra';
import { espaciado } from '../../tema/theme';
import { conMayuscula, horaDelTelefono, mesDeUnaFecha, mesDeUnPeriodo } from '../fechas';
import { MarcaPorConfirmar } from '../MarcaPorConfirmar';
import type { MonitoreoDelTablero, ParteConsultada } from './useTablero';
import type { PeriodoDePedidos } from '../indicadores/api';
import type { IngresosDelPeriodo } from '../reportes-financieros/api';
import {
  DDS_DEL_TABLERO,
  detalleDeLosIngresos,
  hastaHoy,
  ingresosParaLeer,
  pedidosActivosParaLeer,
  pedidosParaLeer,
  periodoHastaHoy,
  sinPonerAlDiaDesde,
  TEXTOS_DEL_TABLERO as TEXTOS,
} from './textos';

/** Adónde lleva cada tarjeta que se toca. */
export interface DestinosDeLasTarjetas {
  monitoreo: () => void;
  indicadores: () => void;
  ingresos: () => void;
}

interface Propiedades {
  monitoreo: MonitoreoDelTablero;
  operaciones: ParteConsultada<PeriodoDePedidos>;
  ingresos: ParteConsultada<IngresosDelPeriodo>;
  abrir: DestinosDeLasTarjetas;
}

/** El estado de una tarjeta que no se pone al día sola: cargando, con error o con su cifra. */
function estadoDe<T>(parte: ParteConsultada<T>, paraLeer: string): EstadoDeLaCifra {
  if (parte.falla) {
    return errorDe(parte.intentarDeNuevo);
  }
  return parte.datos === null ? { tipo: 'cargando', paraLeer } : { tipo: 'con-cifra' };
}

function errorDe(alIntentarDeNuevo: () => void): EstadoDeLaCifra {
  return {
    tipo: 'error',
    mensaje: TEXTOS.noSePudoCargarEstaCifra,
    intentarDeNuevo: TEXTOS.intentarDeNuevo,
    alIntentarDeNuevo,
  };
}

export function TarjetasDelNegocio({ monitoreo, operaciones, ingresos, abrir }: Propiedades) {
  return (
    <View style={estilos.tarjetas} testID="como-va-el-negocio">
      <View style={estilos.renglon}>
        <PedidosActivos monitoreo={monitoreo} alTocar={abrir.monitoreo} />
        <Pedidos operaciones={operaciones} alTocar={abrir.indicadores} />
      </View>
      <Ingresos ingresos={ingresos} alTocar={abrir.ingresos} />
      <TarjetaDeCifra
        etiqueta={TEXTOS.usuariosActivos}
        ancho="ancha"
        detalle={TEXTOS.sinCifraDeUsuarios}
        marca={<MarcaPorConfirmar dds={DDS_DEL_TABLERO.usuariosActivos} />}
        anuncio={TEXTOS.usuariosActivosParaLeer}
        testID="tarjeta-usuarios-activos"
      />
    </View>
  );
}

// Con la cifra de la última respuesta: si la última consulta falló, la cifra se queda y dice desde cuándo (P7-04); el
// error completo, solo sin ninguna respuesta (P7-03).
function PedidosActivos({ monitoreo, alTocar }: { monitoreo: MonitoreoDelTablero; alTocar: () => void }) {
  const { datos, falla, llegoA, intentarDeNuevo } = monitoreo;
  const testID = 'tarjeta-pedidos-activos';
  if (datos === null) {
    return (
      <TarjetaDeCifra
        etiqueta={TEXTOS.pedidosActivos}
        estado={falla ? errorDe(intentarDeNuevo) : { tipo: 'cargando', paraLeer: TEXTOS.cargandoLosPedidosActivos }}
        testID={testID}
      />
    );
  }
  const cifra = String(datos.pedidos.length);
  return (
    <TarjetaDeCifra
      etiqueta={TEXTOS.pedidosActivos}
      cifra={cifra}
      detalle={TEXTOS.ahoraEnTodasLasPlazas}
      pie={TEXTOS.sePoneAlDia}
      anuncio={pedidosActivosParaLeer(cifra)}
      abre={{ destino: TEXTOS.abreElMonitoreo, alTocar }}
      estado={
        falla && llegoA ? { tipo: 'vieja', aviso: sinPonerAlDiaDesde(horaDelTelefono(llegoA)) } : { tipo: 'con-cifra' }
      }
      testID={testID}
    />
  );
}

function Pedidos({ operaciones, alTocar }: { operaciones: ParteConsultada<PeriodoDePedidos>; alTocar: () => void }) {
  const testID = 'tarjeta-pedidos';
  const periodo = operaciones.datos;
  const mes = periodo ? mesDeUnPeriodo(periodo.periodo) : null;
  const mesAnterior = periodo ? mesDeUnPeriodo(periodo.periodo_anterior) : null;
  if (!periodo || !mes || !mesAnterior) {
    return (
      <TarjetaDeCifra
        etiqueta={TEXTOS.pedidos}
        estado={estadoDe(operaciones, TEXTOS.cargandoLosPedidosDelMes)}
        testID={testID}
      />
    );
  }
  const cifra = String(periodo.pedidos);
  const cifraAnterior = String(periodo.pedidos_anterior);
  const anterior = conMayuscula(periodo.periodo_anterior);
  return (
    <TarjetaDeCifra
      etiqueta={TEXTOS.pedidos}
      cifra={cifra}
      detalle={hastaHoy(mes.conMayuscula)}
      anuncio={pedidosParaLeer(periodo.periodo, cifra, anterior, cifraAnterior)}
      abre={{ destino: TEXTOS.abreLosIndicadores, alTocar }}
      testID={testID}
    >
      <ComparacionDePeriodos
        enCurso={{
          etiqueta: mes.abreviado,
          valor: periodo.pedidos,
          texto: cifra,
          etiquetaCompleta: periodoHastaHoy(periodo.periodo),
        }}
        anterior={{
          etiqueta: mesAnterior.abreviado,
          valor: periodo.pedidos_anterior,
          texto: cifraAnterior,
          etiquetaCompleta: anterior,
        }}
        testID="comparacion-de-los-pedidos"
      />
    </TarjetaDeCifra>
  );
}

function Ingresos({ ingresos, alTocar }: { ingresos: ParteConsultada<IngresosDelPeriodo>; alTocar: () => void }) {
  const testID = 'tarjeta-ingresos';
  const mes = ingresos.datos ? mesDeUnaFecha(ingresos.datos.rango.desde) : null;
  if (!ingresos.datos || !mes) {
    return (
      <TarjetaDeCifra
        etiqueta={TEXTOS.ingresos}
        ancho="ancha"
        estado={estadoDe(ingresos, TEXTOS.cargandoLosIngresos)}
        testID={testID}
      />
    );
  }
  const { ingresos_texto: total, pagos } = ingresos.datos.total;
  return (
    <TarjetaDeCifra
      etiqueta={TEXTOS.ingresos}
      ancho="ancha"
      cifra={total}
      detalle={detalleDeLosIngresos(mes.conMayuscula, pagos)}
      anuncio={ingresosParaLeer(mes.nombre, total, pagos)}
      abre={{ destino: TEXTOS.abreLosIngresos, alTocar }}
      testID={testID}
    />
  );
}

// Doce entre las tarjetas, como la .kpis de P7-01.
const estilos = StyleSheet.create({
  tarjetas: {
    gap: espaciado[3],
  },
  renglon: {
    flexDirection: 'row',
    gap: espaciado[3],
  },
});
