// Lavanderías, la gestión de lavanderías de la administración (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1,
// "Alta, baja, suspensión y edición de socios."; administracion-app-E13, E75 y E76; tareas 4.1 y 24.6; design.md del
// cambio, F-D01). Se abre desde el inicio del módulo, en "Gestión" (administracion-app-E03). Lista todas las
// lavanderías, de todas las plazas y en cualquier estado, como las da GET /api/administracion/lavanderias, cada una con
// su nombre, su estado y su plaza; la búsqueda por nombre la hace el servidor. Cada fila abre su ficha.
//
// La composición es la de P7-06 de la Propuesta 07 (C-249), y la de la 06 donde no cambia (imágenes 05 y 06):
//
// - arriba, el resumen por estado (ResumenPorEstado): cuántas trae la respuesta, en cuántas plazas distintas y cuántas
//   de cada estado, con el nombre de su insignia (administracion-app-E75). Son conteos de su campo, no las lavanderías
//   activas frente a registradas (F-I06, DD-083). Un estado sin ninguna no lleva insignia; con una búsqueda, cuenta las
//   que trae la respuesta. El alta de una pendiente va en su ficha, como en el panel (administracion-app-E17; C-256); el
//   resumen ya no lleva el alta en espera (A9 de la auditoría del 2026-12-07, C-263);
// - "Invitar socio lavandería" abre la invitación del socio: su cuenta y el correo para crear su contraseña
//   (administracion-app-E82; A7 de la misma auditoría; lectura provisional de DD-053). La lavandería la registra el socio
//   desde la app y llega a esta lista como pendiente;
// - debajo, la búsqueda y los grupos por estado, cada uno con su cuenta (TituloDeGrupo), en el orden Pendientes,
//   Suspendidas, Activas y Dadas de baja; dentro de cada grupo, por nombre, en el orden de la ruta
//   (LavanderiasController.php:102). Un estado sin ninguna no lleva grupo (design.md, sección 5, «Lo que se decide
//   aquí», punto 8);
// - cada fila lleva una línea más con su calificación, de GET /api/administracion/indicadores/socios (F-I07), por su
//   id_publico, sin el semáforo (administracion-app-E76): es una consulta cruzada (useCalificaciones.ts). Si falla, o la
//   lavandería no viene en el ranking, su fila va sin esa línea y la lista sigue. Se pide al abrir y al volver, como la
//   lista; la búsqueda no la vuelve a pedir, porque el ranking no depende de ella.
//
// La app no calcula ninguna cifra: cuenta las filas de la respuesta y elige un campo. Del mock no entra el marcador
// "Nombre de la lavandería" dentro de la búsqueda: CampoDeTexto no lleva marcador. Si la lista no llega, los mensajes
// generales de la app con "Intentar de nuevo" (imagen 05 de la Propuesta 06); con un 401, el cliente del módulo cierra
// la sesión (administracion-app-E05).
import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { LavanderiaEnLaLista } from '../../../src/administracion/lavanderias/api';
import { TONO_DEL_ESTADO } from '../../../src/administracion/lavanderias/EstadoYPlaza';
import { FilaDeLavanderia } from '../../../src/administracion/lavanderias/FilaDeLavanderia';
import { RUTA_DE_LA_INVITACION, rutaDeLaFicha } from '../../../src/administracion/lavanderias/rutas';
import {
  calificacionDeLaFila,
  cuantasLavanderias,
  enCuantasPlazas,
  mensajeDeLaAdministracion,
  NOMBRES_DE_LOS_ESTADOS,
  ORDEN_DE_LOS_GRUPOS,
  TEXTOS_DE_LAS_LAVANDERIAS as TEXTOS,
  TITULOS_DE_LOS_GRUPOS,
} from '../../../src/administracion/lavanderias/textos';
import { calificacionDe, useCalificaciones } from '../../../src/administracion/lavanderias/useCalificaciones';
import { useLavanderias } from '../../../src/administracion/lavanderias/useLavanderias';
import { RUTA_DEL_INICIO_DE_LA_ADMINISTRACION } from '../../../src/administracion/rutas';
import { TEXTOS_DE_LA_ADMINISTRACION } from '../../../src/administracion/textos';
import { useRegresar } from '../../../src/navegacion/regresar';
import { Boton } from '../../../src/piezas/Boton';
import { CampoDeTexto } from '../../../src/piezas/CampoDeTexto';
import { Grupo } from '../../../src/piezas/Grupo';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { ResumenPorEstado } from '../../../src/piezas/ResumenPorEstado';
import { TituloDeGrupo } from '../../../src/piezas/TituloDeGrupo';
import { letra } from '../../../src/tema/letra';
import { TARJETA } from '../../../src/piezas/tarjeta';
import { color, espaciado, tipografia } from '../../../src/tema/theme';

export default function Lavanderias() {
  const router = useRouter();
  const regresar = useRegresar(RUTA_DEL_INICIO_DE_LA_ADMINISTRACION);
  const { buscar, setBuscar, estado, reintentar } = useLavanderias();
  const calificaciones = useCalificaciones();
  const lavanderias = estado.fase === 'lista' ? estado.lavanderias : null;

  // La línea de la calificación de cada fila: la de su fila del ranking, o ninguna si la consulta no llegó o la
  // lavandería no viene en él (administracion-app-E76).
  const calificacionDeLaLavanderia = (idPublico: string): string | undefined => {
    if (calificaciones.estado.fase !== 'lista') {
      return undefined;
    }
    const suya = calificacionDe(calificaciones.estado.datos, idPublico);
    return suya ? calificacionDeLaFila(suya.promedio) : undefined;
  };

  return (
    <Pantalla
      desplazable
      encabezado={{ titulo: TEXTOS_DE_LA_ADMINISTRACION.secciones.lavanderias, alRegresar: regresar }}
    >
      {lavanderias ? (
        <ResumenPorEstado
          total={cuantasLavanderias(lavanderias.length)}
          detalle={enCuantasPlazas(new Set(lavanderias.map(({ plaza }) => plaza.nombre)).size)}
          queCuentan={TEXTOS.cuantasHayEnCadaEstado}
          estados={ORDEN_DE_LOS_GRUPOS.map((codigo) => ({
            codigo,
            nombre: NOMBRES_DE_LOS_ESTADOS[codigo],
            cuenta: lavanderias.filter((lavanderia) => lavanderia.estado === codigo).length,
            tono: TONO_DEL_ESTADO[codigo],
            // La misma forma que la insignia de sus filas (EstadoYPlaza).
            forma: 'cuadrada' as const,
          }))}
        />
      ) : null}

      <Boton variante="secundario" onPress={() => router.push(RUTA_DE_LA_INVITACION)}>
        {TEXTOS.invitarSocio}
      </Boton>

      <Grupo>
        <CampoDeTexto nombre="buscar" etiqueta={TEXTOS.buscarPorNombre} valor={buscar} alCambiar={setBuscar} />
      </Grupo>

      {estado.fase === 'cargando' ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargandoLaLista}</Text>
        </View>
      ) : null}

      {estado.fase === 'error' ? (
        <>
          <MensajeDeError texto={mensajeDeLaAdministracion(estado.falla)} />
          <Boton
            variante="secundario"
            onPress={() => {
              reintentar();
              // Si la calificación tampoco llegó, se vuelve a pedir con la lista.
              if (calificaciones.estado.fase === 'error') {
                calificaciones.reconsultar();
              }
            }}
          >
            {TEXTOS.intentarDeNuevo}
          </Boton>
        </>
      ) : null}

      {lavanderias ? (
        lavanderias.length === 0 ? (
          <Parrafo alineacion="inicio">{buscar.trim() === '' ? TEXTOS.sinLavanderias : TEXTOS.sinCoincidencias}</Parrafo>
        ) : (
          <View style={estilos.grupos} testID="lista-de-lavanderias">
            {gruposDe(lavanderias).map(({ estado: codigo, delGrupo }) => (
              <View key={codigo} style={estilos.grupo} testID={`grupo-${codigo}`}>
                <TituloDeGrupo
                  titulo={TITULOS_DE_LOS_GRUPOS[codigo]}
                  cuenta={delGrupo.length}
                  testID={`titulo-del-grupo-${codigo}`}
                />
                <View style={estilos.tarjeta}>
                  {delGrupo.map((lavanderia, indice) => (
                    <FilaDeLavanderia
                      key={lavanderia.id_publico}
                      lavanderia={lavanderia}
                      calificacion={calificacionDeLaLavanderia(lavanderia.id_publico)}
                      siguiente={indice > 0}
                      alTocar={() => router.push(rutaDeLaFicha(lavanderia.id_publico))}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>
        )
      ) : null}
    </Pantalla>
  );
}

/**
 * Las lavanderías de la respuesta en sus grupos por estado, en el orden de los grupos; dentro de cada uno, en el orden
 * en que vienen, por nombre. Un estado sin ninguna no lleva grupo.
 */
function gruposDe(lavanderias: readonly LavanderiaEnLaLista[]) {
  return ORDEN_DE_LOS_GRUPOS.map((estado) => ({
    estado,
    delGrupo: lavanderias.filter((lavanderia) => lavanderia.estado === estado),
  })).filter(({ delGrupo }) => delGrupo.length > 0);
}

// Las medidas de P7-06: dieciséis entre los grupos, como entre las partes de la pantalla, y ocho entre el título de un
// grupo y su tarjeta (la .seccion con gap 8); la tarjeta, la .lista, con su borde y su esquina, que recorta las filas.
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
  grupos: {
    gap: espaciado[4],
  },
  grupo: {
    gap: espaciado[2],
  },
  tarjeta: {
    overflow: 'hidden',
    ...TARJETA,
  },
});
