// Reportes de soporte, la lista de los reportes del formulario de Soporte de la app (NSV-2026-001-v8.pdf:17:ANEXO A,
// Sección A.3, Módulo A #16; hallazgo M13 de la auditoría del 2026-12-07; administracion-app-E90): se abre con "Reportes
// de soporte" en el inicio del módulo. Trae los reportes como los da GET /api/administracion/reportes-de-soporte, del más
// reciente al más antiguo, filtrados por estado: "Sin atender" al abrir, "Atendidos" o "Todos". Cada fila dice su
// estado, quién lo mandó, cuándo llegó y el principio de lo que escribió; tocarla abre su ficha. Se pide al abrir, al
// cambiar el filtro o la página y al volver a la pantalla, para que el estado que cambió en la ficha se vea aquí.
//
// Es la lectura provisional de DD-108, que sigue abierta: el reporte le llega a la administración. Si la lista no llega,
// los mensajes generales de la app e "Intentar de nuevo"; con un 401, el cliente de la administración ya volvió al inicio
// de sesión.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { ReporteDeSoporte } from '../../../src/administracion/reportes-de-soporte/api';
import { InsigniaDelReporte } from '../../../src/administracion/reportes-de-soporte/InsigniaDelReporte';
import { rutaDeLaFichaDelReporte } from '../../../src/administracion/reportes-de-soporte/rutas';
import {
  FILTROS_DE_REPORTES,
  instanteEnTexto,
  mensajeDeLaFalla,
  paginaDeLaLista,
  reporteParaLeer,
  TEXTOS_DE_LOS_REPORTES as TEXTOS,
  type FiltroDeReportes,
} from '../../../src/administracion/reportes-de-soporte/textos';
import { useReportes } from '../../../src/administracion/reportes-de-soporte/useReportes';
import { RUTA_DEL_INICIO_DE_LA_ADMINISTRACION } from '../../../src/administracion/rutas';
import { useRegresar } from '../../../src/navegacion/regresar';
import { Boton } from '../../../src/piezas/Boton';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { Pestanas } from '../../../src/piezas/Pestanas';
import { letra } from '../../../src/tema/letra';
import { TARJETA } from '../../../src/piezas/tarjeta';
import { accesibilidad, color, espaciado, tipografia } from '../../../src/tema/theme';

export default function ReportesDeSoporte() {
  const router = useRouter();
  const regresar = useRegresar(RUTA_DEL_INICIO_DE_LA_ADMINISTRACION);
  const [filtro, setFiltro] = useState<FiltroDeReportes>('recibido');
  const [pagina, setPagina] = useState(1);
  const { estado, volverAConsultar } = useReportes(filtro === 'todos' ? null : filtro, pagina);

  const alFiltrar = (elegido: FiltroDeReportes) => {
    setFiltro(elegido);
    setPagina(1);
  };

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS.titulo, alRegresar: regresar }}>
      <Pestanas
        pestanas={FILTROS_DE_REPORTES.map((clave) => ({ clave, texto: TEXTOS.filtros[clave] }))}
        elegida={filtro}
        alElegir={alFiltrar}
      />
      {estado.fase === 'cargando' ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargandoLaLista}</Text>
        </View>
      ) : null}
      {estado.fase === 'error' ? (
        <>
          <MensajeDeError texto={mensajeDeLaFalla(estado.falla)} />
          <Boton variante="secundario" onPress={volverAConsultar}>
            {TEXTOS.intentarDeNuevo}
          </Boton>
        </>
      ) : null}
      {estado.fase === 'lista' ? (
        <>
          {estado.lista.reportes.length === 0 ? (
            <Parrafo alineacion="inicio">
              {filtro === 'todos' ? TEXTOS.sinReportes : TEXTOS.sinReportesDelEstado[filtro]}
            </Parrafo>
          ) : null}
          {estado.lista.reportes.map((reporte) => (
            <FilaDelReporte
              key={reporte.id_publico}
              reporte={reporte}
              alTocar={() => router.push(rutaDeLaFichaDelReporte(reporte.id_publico))}
            />
          ))}
          <Paginas actual={estado.lista.pagina.actual} ultima={estado.lista.pagina.ultima} alIrA={setPagina} />
        </>
      ) : null}
    </Pantalla>
  );
}

// Un reporte de la lista: toda la fila se toca y se anuncia como un solo enlace.
function FilaDelReporte({ reporte, alTocar }: { reporte: ReporteDeSoporte; alTocar: () => void }) {
  return (
    <Pressable
      role="link"
      accessibilityLabel={reporteParaLeer(reporte)}
      onPress={alTocar}
      testID={`reporte-${reporte.id_publico}`}
      style={({ pressed }) => [estilos.fila, pressed ? estilos.filaPresionada : null]}
    >
      <View style={estilos.textos}>
        <View style={estilos.renglon}>
          <InsigniaDelReporte estado={reporte.estado} />
          <Text style={[estilos.suave, estilos.menor, letra('cuerpo', 'regular')]}>
            {instanteEnTexto(reporte.recibido_en)}
          </Text>
        </View>
        <Text style={[estilos.correo, letra('cuerpo', 'semifuerte')]}>{reporte.usuario.correo}</Text>
        <Text numberOfLines={2} style={[estilos.descripcion, letra('cuerpo', 'regular')]}>
          {reporte.descripcion}
        </Text>
      </View>
      <Text style={estilos.flecha} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        ›
      </Text>
    </Pressable>
  );
}

// La página en que va la lista y los botones a la de al lado que existe, como la lista de usuarios.
function Paginas({ actual, ultima, alIrA }: { actual: number; ultima: number; alIrA: (pagina: number) => void }) {
  return (
    <View style={estilos.paginas}>
      <Text style={[estilos.suave, estilos.pagina, letra('cuerpo', 'regular')]}>{paginaDeLaLista(actual, ultima)}</Text>
      {actual > 1 ? (
        <View>
          <Boton variante="secundario" onPress={() => alIrA(actual - 1)}>
            {TEXTOS.paginaAnterior}
          </Boton>
        </View>
      ) : null}
      {actual < ultima ? (
        <View>
          <Boton variante="secundario" onPress={() => alIrA(actual + 1)}>
            {TEXTOS.siguientePagina}
          </Boton>
        </View>
      ) : null}
    </View>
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
  menor: {
    fontSize: tipografia.escala.menor,
  },
  fila: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  filaPresionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  textos: {
    flex: 1,
    gap: espaciado[2],
  },
  renglon: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: espaciado[3],
  },
  correo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  descripcion: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  flecha: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.titulo,
  },
  paginas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: espaciado[2],
  },
  pagina: {
    flexGrow: 1,
    fontSize: tipografia.escala.menor,
  },
});
