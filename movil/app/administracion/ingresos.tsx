// Ingresos, los ingresos por periodo de los reportes financieros (F-D06; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3,
// Módulo D #6, "Ingresos por periodo, comisiones y conciliación con Conekta"; administracion-app-E37 y E79): se abre con
// "Ingresos" en el inicio del módulo (administracion-app-E03). Trae, para el rango que se elija y por día, semana o mes,
// el total de los pagos que confirmó la pasarela, cuántos son y el ingreso de cada periodo, como los da
// GET /api/administracion/ingresos, con la regla y las cifras del panel (administracion-E17; ADR-0022, decisión 9). Sin
// rango elegido, el que da el servidor: el mes en curso hasta hoy, por día, el mismo de la tarjeta de Ingresos del
// tablero, así que las dos dan el mismo total (administracion-app-E64). No se pone al día sola, como en el panel.
//
// La composición es la de P7-09 de la Propuesta 7 (C-249; design.md, sección 4, F-D06, «Los ingresos con la Propuesta
// 7»), de arriba abajo:
// - el rango plegado en su tarjeta con "Cambiar", que abre la hoja del rango sin "Este mes" ni "Mes anterior", y debajo
//   "Al día a las HH:MM. Esta pantalla no se pone al día sola.", con la hora del teléfono en que llegó la respuesta;
// - "Ingresos del periodo", con el total en grande y cuántos pagos confirmó la pasarela (total.ingresos_texto y
//   total.pagos);
// - "Lo que todavía no entra en estas cifras": el lugar de los reembolsos y ajustes (administracion-app-E39; DD-012 y
//   DD-016), con su marca, sin cifra ni descarga;
// - "Cada día" ("Cada semana", "Cada mes"): cada periodo de la respuesta, también los que no tienen pagos, del más
//   reciente al más antiguo, con su barra, sus pagos y su ingreso, en las barras horizontales de cuatro columnas
//   (src/piezas/BarrasHorizontales.tsx). Toman el lugar de la tabla de la imagen 31 de la Propuesta 06; no van en
//   GraficaDeBarras, que con un mes por día se desplaza de lado y esconde la mayoría de los días. El periodo que contiene
//   el día del teléfono va con la barra sin relleno y "hoy, en curso" (por semana o por mes, "en curso");
// - "Descargar", el reporte de los ingresos con el rango y la granularidad de la pantalla por omisión
//   (administracion-app-E56, E57 y E60; tarea 20.1; src/administracion/reportes-financieros/DescargaDelReporte.tsx);
// - y "Comisiones del periodo", las de los mismos pagos, por socio lavandería y en total, en la tabla comparativa con
//   el total al final, su regla por confirmar (lectura provisional de DD-020) y su "Descargar" (administracion-app-E40;
//   src/administracion/reportes-financieros/comisiones.ts).
//
// La app no calcula ninguna cifra: elige un campo de la respuesta o lo escribe tal cual. El largo de cada barra es el
// `ingresos` de su periodo, en pesos, frente al mayor del rango; el periodo en curso, el último que empieza el día del
// teléfono o antes, si el rango llega a ese día. No lleva el monto promedio ni los ingresos por semana por omisión, que
// no entraron (NOTAS.md de la Propuesta 7, «Injertos», «Los que no entraron, y por qué»).
//
// Si los ingresos no llegan, sin escenario propio: los mensajes generales de la app e "Intentar de nuevo". Con un 401,
// el cliente de la administración ya volvió al inicio de sesión (administracion-app-E05).
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { fechaDelTelefono } from '../../src/agenda/fechas';
import { horaDelTelefono } from '../../src/administracion/fechas';
import { MarcaPorConfirmar, porConfirmar } from '../../src/administracion/MarcaPorConfirmar';
import { HojaDelRango } from '../../src/administracion/rango/HojaDelRango';
import { diaALaVista, elegidoDelServidor } from '../../src/administracion/rango/rango';
import { TarjetaDelRango } from '../../src/administracion/rango/TarjetaDelRango';
import type {
  CifrasDeLosIngresos,
  IngresosDelPeriodo,
  PeriodoDeLosIngresos,
} from '../../src/administracion/reportes-financieros/api';
import {
  COLUMNAS_DE_LAS_COMISIONES,
  type ComisionesDelPeriodo,
  filasDeLasComisiones,
  TEXTOS_DE_LAS_COMISIONES,
} from '../../src/administracion/reportes-financieros/comisiones';
import { DescargaDelReporte } from '../../src/administracion/reportes-financieros/DescargaDelReporte';
import {
  DD_DE_LOS_REPORTES,
  mensajeDeLosReportes,
  TEXTOS_DE_LOS_INGRESOS as TEXTOS,
} from '../../src/administracion/reportes-financieros/textos';
import { useIngresos } from '../../src/administracion/reportes-financieros/useIngresos';
import { RUTA_DEL_INICIO_DE_LA_ADMINISTRACION } from '../../src/administracion/rutas';
import { numero } from '../../src/configuracion/lectura';
import { useRegresar } from '../../src/navegacion/regresar';
import { BarrasHorizontales, type RenglonConCuenta } from '../../src/piezas/BarrasHorizontales';
import { Boton } from '../../src/piezas/Boton';
import { MensajeDeError } from '../../src/piezas/MensajeDeError';
import { Pantalla } from '../../src/piezas/Pantalla';
import { TablaComparativa } from '../../src/piezas/TablaComparativa';
import { escalaDeTitular, letra } from '../../src/tema/letra';
import { TARJETA } from '../../src/piezas/tarjeta';
import { color, espaciado, grosor, tipografia } from '../../src/tema/theme';

export default function Ingresos() {
  const regresar = useRegresar(RUTA_DEL_INICIO_DE_LA_ADMINISTRACION);
  const { cifras, falla, elegido, aplicar, consultarDeNuevo } = useIngresos();
  const [hojaAbierta, setHojaAbierta] = useState(false);

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS.titulo, alRegresar: regresar }}>
      {cifras === null && falla === null ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargando}</Text>
        </View>
      ) : null}
      {falla ? (
        <>
          <MensajeDeError texto={mensajeDeLosReportes(falla)} />
          <Boton variante="secundario" onPress={consultarDeNuevo}>
            {TEXTOS.intentarDeNuevo}
          </Boton>
        </>
      ) : null}
      {cifras ? (
        <>
          <TarjetaDelRango
            descripcion={cifras.ingresos.rango.descripcion}
            nota={TEXTOS.alDiaALas(horaDelTelefono(cifras.llegada))}
            alCambiar={() => setHojaAbierta(true)}
          />
          <TotalDelPeriodo total={cifras.ingresos.total} />
          <LoQueTodaviaNoEntra />
          <CadaPeriodo ingresos={cifras.ingresos} hoy={fechaDelTelefono(cifras.llegada)} />
          <DescargaDelReporte
            reporte="ingresos-por-periodo"
            desde={cifras.ingresos.rango.desde}
            hasta={cifras.ingresos.rango.hasta}
            granularidad={cifras.ingresos.rango.granularidad}
          />
          <ComisionesDelPeriodoEnLaPantalla comisiones={cifras.ingresos.comisiones} />
          <DescargaDelReporte
            reporte="comisiones-por-socio"
            desde={cifras.ingresos.rango.desde}
            hasta={cifras.ingresos.rango.hasta}
            granularidad={cifras.ingresos.rango.granularidad}
            paraLeer={TEXTOS.descargarLasComisiones}
            testID="descarga-de-las-comisiones"
          />
          <HojaDelRango
            abierta={hojaAbierta}
            // Sin rango elegido, la hoja se abre con el que usó el servidor.
            elegido={elegido ?? elegidoDelServidor(cifras.ingresos.rango)}
            ajustado={
              cifras.pedidosCon === elegido
                ? {
                    desde: diaALaVista(cifras.ingresos.rango.desde),
                    hasta: diaALaVista(cifras.ingresos.rango.hasta),
                  }
                : null
            }
            alAplicar={(rango) => {
              setHojaAbierta(false);
              aplicar(rango);
            }}
            alCerrar={() => setHojaAbierta(false)}
          />
        </>
      ) : null}
    </Pantalla>
  );
}

// "Ingresos del periodo", el total en grande y, debajo, cuántos pagos confirmó la pasarela (la .tarj con la .gran de
// P7-09). Se lee en un solo anuncio, como una tarjeta de cifra sin "›": "Ingresos del periodo: $7,750.00. 31 pagos
// confirmados por la pasarela".
function TotalDelPeriodo({ total }: { total: CifrasDeLosIngresos }) {
  const pagos = TEXTOS.pagosConfirmados(total.pagos);
  return (
    <View
      accessible
      accessibilityLabel={`${TEXTOS.ingresosDelPeriodo}: ${total.ingresos_texto}. ${pagos}`}
      style={[estilos.tarjeta, estilos.total]}
      testID="ingresos-del-periodo"
    >
      <Text style={[estilos.etiquetaDelTotal, letra('cuerpo', 'semifuerte')]}>{TEXTOS.ingresosDelPeriodo}</Text>
      {/*
        La cifra en un renglón que se encoge si no cabe, como la de la tarjeta de Ingresos del tablero (design.md,
        sección 5, TarjetaDeCifra y «Lo que se decide aquí», 18): un total de millones con la letra agrandada no parte
        el monto en dos.
      */}
      <Text numberOfLines={1} adjustsFontSizeToFit style={[estilos.cifraGrande, letra('titulares', 'fuerte')]}>
        {total.ingresos_texto}
      </Text>
      <Text style={[estilos.pagos, letra('cuerpo', 'regular')]}>{pagos}</Text>
    </View>
  );
}

/** Un lugar que espera su DD, sin cifra: su nombre y la marca. La clave nombra su testID: `renglon-<clave>`. */
interface LugarEnEspera {
  clave: string;
  etiqueta: string;
  dds: readonly string[];
}

const LUGARES_EN_ESPERA: readonly LugarEnEspera[] = [
  { clave: 'reembolsos-y-ajustes', etiqueta: TEXTOS.reembolsosYAjustes, dds: DD_DE_LOS_REPORTES.reembolsosYAjustes },
];

// "Lo que todavía no entra en estas cifras": el lugar que espera su DD, con su marca, sin cifra ni descarga
// (administracion-app-E39). Cada renglón se lee en un solo anuncio: "Reembolsos y ajustes: Por confirmar · DD-012 ·
// DD-016". Las comisiones del periodo ya tienen cifra (administracion-app-E40).
function LoQueTodaviaNoEntra() {
  return (
    <View style={[estilos.tarjeta, estilos.enEspera]} testID="lo-que-todavia-no-entra">
      <Text style={[estilos.tituloEnEspera, letra('cuerpo', 'semifuerte')]}>{TEXTOS.loQueTodaviaNoEntra}</Text>
      {LUGARES_EN_ESPERA.map(({ clave, etiqueta, dds }, indice) => (
        <View
          key={clave}
          accessible
          accessibilityLabel={`${etiqueta}: ${porConfirmar(dds)}`}
          style={[estilos.renglon, indice > 0 ? estilos.conLinea : null]}
          testID={`renglon-${clave}`}
        >
          <Text style={[estilos.etiquetaEnEspera, letra('cuerpo', 'regular')]}>{etiqueta}</Text>
          <MarcaPorConfirmar dds={dds} />
        </View>
      ))}
    </View>
  );
}

// "Comisiones del periodo": las de los pagos del rango, por socio lavandería y en total al final, como las da el
// servidor, con cómo se calculan y su regla por confirmar (lectura provisional de DD-020). Sin pedidos pagados, lo dice.
function ComisionesDelPeriodoEnLaPantalla({ comisiones }: { comisiones: ComisionesDelPeriodo }) {
  const regla = TEXTOS.reglaDeLaComision;
  return (
    <View style={[estilos.tarjeta, estilos.cadaPeriodo]} testID="comisiones-del-periodo">
      <View>
        <Text accessibilityRole="header" style={[estilos.tituloDeLaTarjeta, letra('titulares', 'fuerte')]}>
          {TEXTOS.comisionesDelPeriodo}
        </Text>
        <Text style={[estilos.explicacion, letra('cuerpo', 'regular')]}>{TEXTOS_DE_LAS_COMISIONES.comoSeCalcula}</Text>
      </View>
      {comisiones.lavanderias.length === 0 ? (
        <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS_DE_LAS_COMISIONES.sinPedidos}</Text>
      ) : (
        <TablaComparativa
          primeraColumna={TEXTOS_DE_LAS_COMISIONES.lavanderia}
          columnas={COLUMNAS_DE_LAS_COMISIONES}
          filas={filasDeLasComisiones(comisiones)}
          testID="tabla-de-comisiones"
        />
      )}
      <View
        accessible
        accessibilityLabel={`${regla}: ${porConfirmar(DD_DE_LOS_REPORTES.comisionesDelPeriodo)}`}
        style={[estilos.renglon, estilos.conLinea]}
        testID="renglon-regla-de-la-comision"
      >
        <Text style={[estilos.etiquetaEnEspera, letra('cuerpo', 'regular')]}>{regla}</Text>
        <MarcaPorConfirmar dds={DD_DE_LOS_REPORTES.comisionesDelPeriodo} />
      </View>
    </View>
  );
}

/**
 * El periodo que contiene el día del teléfono (AAAA-MM-DD): el último que empieza ese día o antes, si el rango llega a
 * ese día. Los periodos llegan en orden y sin huecos, del primer día del rango al último (el contrato de
 * IngresosController). Solo compara fechas: no da ninguna cifra. null si el rango no contiene hoy.
 */
function periodoEnCurso({ rango, periodos }: IngresosDelPeriodo, hoy: string): PeriodoDeLosIngresos | null {
  if (hoy < rango.desde || hoy > rango.hasta) {
    return null;
  }
  const empezados = periodos.filter(({ inicio }) => inicio <= hoy);
  return empezados.length > 0 ? empezados[empezados.length - 1] : null;
}

/** El largo de la barra de un periodo: lo que suman sus pagos en pesos, como lo da el servidor ("250.00"). */
function largoDeLaBarra(periodo: PeriodoDeLosIngresos): number {
  return numero(periodo.ingresos) ?? 0;
}

// "Cada día" ("Cada semana", "Cada mes"): cada periodo de la respuesta en las barras horizontales de cuatro columnas
// (periodo, barra, pagos e ingresos), del más reciente al más antiguo, también los que no tienen pagos.
function CadaPeriodo({ ingresos, hoy }: { ingresos: IngresosDelPeriodo; hoy: string }) {
  const { rango } = ingresos;
  const enCurso = periodoEnCurso(ingresos, hoy);
  // "La barra de hoy" solo si se ve (design.md, sección 5, «Lo que se decide aquí», 16): por día, con hoy en el rango y
  // con pagos, porque un día en 0, como hoy antes del primer pago, va con su raya y no con una barra
  // (src/piezas/BarrasHorizontales.tsx).
  const conLaBarraDeHoy = rango.granularidad === 'dia' && enCurso !== null && largoDeLaBarra(enCurso) > 0;
  const explicacion = conLaBarraDeHoy ? `${TEXTOS.delMasReciente} ${TEXTOS.laBarraDeHoy}` : TEXTOS.delMasReciente;
  const renglones: RenglonConCuenta[] = [...ingresos.periodos].reverse().map((periodo) => ({
    clave: periodo.inicio,
    etiqueta: periodo.periodo,
    valor: largoDeLaBarra(periodo),
    texto: periodo.ingresos_texto,
    cuenta: periodo.pagos,
    cuentaParaLeer: TEXTOS.pagosParaLeer(periodo.pagos),
    ...(periodo === enCurso ? { enCurso: true, detalle: TEXTOS.enCurso[rango.granularidad] } : {}),
  }));

  return (
    <View style={[estilos.tarjeta, estilos.cadaPeriodo]} testID="cada-periodo">
      <View>
        <Text accessibilityRole="header" style={[estilos.tituloDeLaTarjeta, letra('titulares', 'fuerte')]}>
          {TEXTOS.cadaPeriodo[rango.granularidad]}
        </Text>
        <Text style={[estilos.explicacion, letra('cuerpo', 'regular')]}>{explicacion}</Text>
      </View>
      <BarrasHorizontales
        // Otro rango u otra granularidad: las columnas de cifras vuelven a medir (src/piezas/BarrasHorizontales.tsx).
        key={`${rango.desde}|${rango.hasta}|${rango.granularidad}`}
        titulo={TEXTOS.ingresosPor[rango.granularidad]}
        renglones={renglones}
        columnas={{ etiqueta: TEXTOS.periodo, cuenta: TEXTOS.pagos, cifra: TEXTOS.ingresos }}
        testID="barras-de-cada-periodo"
      />
    </View>
  );
}

// Las medidas de P7-09 que tokens.json no tiene se arman con los tokens de espaciado (design.md, sección 5, «Lo que se
// decide aquí», 14 y 19): entre los renglones de "Lo que todavía no entra", 10 en la maqueta, empatado entre 8 y 12, a
// 12, como entre las partes de las demás tarjetas (.tarj); entre el título de "Cada día" y su explicación, 2 en la
// maqueta, empatado entre 0 y 4, juntos, porque la maqueta acerca la explicación al título.
const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  // "Cargando los ingresos…", como el de las demás pantallas de la administración.
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  // La explicación de "Cada día" (.menor .suave de P7-09).
  explicacion: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  // Las tarjetas de la pantalla (.tarj): como la del rango y la de la descarga.
  tarjeta: {
    padding: espaciado[4],
    ...TARJETA,
  },
  total: {
    gap: espaciado[1],
  },
  etiquetaDelTotal: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  // El total en grande (.gran), en números tabulares para que no bailen (design system, reglas transversales).
  cifraGrande: {
    color: color.semantico.texto,
    ...escalaDeTitular(tipografia.escala.despliegue),
    fontVariant: ['tabular-nums'],
  },
  pagos: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  enEspera: {
    gap: espaciado[3],
  },
  // El título de "Lo que todavía no entra" (.dato-et).
  tituloEnEspera: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  // La línea entre los dos lugares (.linea), con el mismo aire arriba y abajo.
  conLinea: {
    paddingTop: espaciado[3],
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  renglon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaciado[3],
  },
  etiquetaEnEspera: {
    flex: 1,
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  cadaPeriodo: {
    gap: espaciado[2],
  },
  // El título de la tarjeta (.tarj-t), en la letra de los titulares.
  tituloDeLaTarjeta: {
    color: color.semantico.texto,
    ...escalaDeTitular(tipografia.escala.cuerpo_grande),
  },
});
