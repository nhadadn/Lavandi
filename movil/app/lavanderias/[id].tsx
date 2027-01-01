// El perfil de una lavandería (openspec/changes/perfil-de-lavanderia, perfil-lavanderia-E09 y E10): la tarjeta lleva
// aquí con su id_publico (cercanas-E12) y la pantalla pide el perfil al servidor con la sesión. Muestra arriba sus fotos,
// y luego la descripción, los servicios con su precio por kilo, la calificación promedio con el número de calificaciones
// y las reseñas; sin calificaciones, lo dice y no muestra promedio. Abajo, "Pedir aquí", el acceso para pedir en esa
// lavandería: deja la lavandería en el pedido en curso y abre la selección de servicio (perfil-lavanderia-E11).
//
// La composición es la de la muestra que aprobó Arthur (perfil-lavanderia-E20; C-362): la foto desde lo alto del teléfono,
// con el regreso encima, y un panel que se encima en ella con el nombre, la calificación, la descripción y los precios. Sin
// fotos, el encabezado va en su lugar. Antes, la de la imagen a05-lavanderia de la Propuesta 04 y el tablero "Perfil de la
// lavandería" de la Propuesta 5 corregida (C-233). Las fotos llegan firmadas y vencen (perfil-lavanderia-E03 y E04): cada
// vez que se abre la pantalla se pide el perfil y llegan URLs nuevas (src/perfil/FotosDeLaLavanderia.tsx). Del mock no
// entran el estado "Abierta" (cercanas-E13, DD-083 y DD-078), el horario ni la distancia (DD-136, punto 5), "Precios
// pendientes" ni el nombre de quien reseña (DD-096).
//
// Si el perfil no llega, sin escenario propio: los mensajes generales de la app, como la búsqueda de cercanas, y sin
// "Pedir aquí".
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { mensajeDeLaFalla } from '../../src/cercanas/textos';
import { useRegresar } from '../../src/navegacion/regresar';
import { empezarPedido } from '../../src/pedido/pedidoEnCurso';
import { RUTA_DEL_SERVICIO } from '../../src/pedido/rutas';
import type { PerfilDeLavanderia as PerfilDeLavanderiaLeido } from '../../src/perfil/api';
import { FotosDeLaLavanderia } from '../../src/perfil/FotosDeLaLavanderia';
import { Resenas } from '../../src/perfil/Resenas';
import { ServiciosYPrecios } from '../../src/perfil/ServiciosYPrecios';
import { calificacionDelPerfil, cuantasCalificaciones, TEXTOS_DEL_PERFIL } from '../../src/perfil/textos';
import { usePerfilDeLavanderia } from '../../src/perfil/usePerfilDeLavanderia';
import { Boton } from '../../src/piezas/Boton';
import { FallaConReintento } from '../../src/piezas/FallaConReintento';
import { Icono } from '../../src/piezas/Icono';
import { Panel } from '../../src/piezas/Panel';
import { Pantalla } from '../../src/piezas/Pantalla';
import { Parrafo } from '../../src/piezas/Parrafo';
import { Titulo } from '../../src/piezas/Titulo';
import { letra } from '../../src/tema/letra';
import { color, espaciado, tipografia } from '../../src/tema/theme';

export default function PerfilDeLavanderia() {
  const router = useRouter();
  const regresar = useRegresar('/inicio');
  const { id } = useLocalSearchParams<{ id: string }>();
  const estado = usePerfilDeLavanderia(id);
  const perfil = estado.fase === 'listo' ? estado.perfil : null;
  // Con fotos, la primera empieza en la orilla de arriba y el encabezado flota encima de ella, sin título.
  const conFotos = perfil !== null && perfil.fotos.length > 0;

  // "Pedir aquí" empieza el pedido en esta lavandería y abre la selección de servicio (perfil-lavanderia-E11).
  function pedirAqui(lavanderia: PerfilDeLavanderiaLeido) {
    empezarPedido(lavanderia);
    router.push(RUTA_DEL_SERVICIO);
  }

  return (
    <Pantalla
      desplazable
      hastaArriba={conFotos}
      alBorde={conFotos}
      encabezado={{ titulo: conFotos ? undefined : TEXTOS_DEL_PERFIL.encabezado, alRegresar: regresar }}
      acciones={perfil ? <Boton onPress={() => pedirAqui(perfil)}>{TEXTOS_DEL_PERFIL.pedirAqui}</Boton> : undefined}
    >
      {estado.fase === 'cargando' ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS_DEL_PERFIL.cargando}</Text>
        </View>
      ) : null}
      {estado.fase === 'error' ? (
        <FallaConReintento texto={mensajeDeLaFalla(estado.falla)} alReintentar={estado.reintentar} />
      ) : null}
      {perfil ? (
        <>
          <FotosDeLaLavanderia fotos={perfil.fotos} />
          <View style={[estilos.cuerpo, conFotos ? estilos.sobreLasFotos : null]} testID="bajo-las-fotos">
            <Panel testID="panel-de-la-lavanderia">
              <View style={estilos.presentacion}>
                <Titulo alineacion="inicio" tamano="mayor">
                  {perfil.nombre}
                </Titulo>
                <Calificacion promedio={perfil.calificacion_promedio} numero={perfil.numero_de_calificaciones} />
              </View>
              {perfil.descripcion ? (
                <View testID="descripcion">
                  <Parrafo alineacion="inicio">{perfil.descripcion}</Parrafo>
                </View>
              ) : null}
              {perfil.servicios.length > 0 ? <ServiciosYPrecios servicios={perfil.servicios} /> : null}
            </Panel>
            {perfil.resenas.length > 0 ? <Resenas resenas={perfil.resenas} /> : null}
          </View>
        </>
      ) : null}
    </Pantalla>
  );
}

// La estrella, el promedio y cuántas son; el lector de pantalla lo lee completo: "Calificación 4.5 · 4 calificaciones".
function Calificacion({ promedio, numero }: { promedio: number | null; numero: number }) {
  if (promedio === null) {
    return <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{calificacionDelPerfil(null, numero)}</Text>;
  }
  return (
    <View accessible accessibilityLabel={calificacionDelPerfil(promedio, numero)} style={estilos.calificacion}>
      <Icono nombre="estrella" tono={color.estado.atencion} tamano={tipografia.escala.titulo_menor} />
      <Text style={[estilos.promedio, letra('cuerpo', 'fuerte')]}>{promedio.toFixed(1)}</Text>
      <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>· {cuantasCalificaciones(numero)}</Text>
    </View>
  );
}

// Cuánto se encima el panel en el final de la foto.
const SOBRE_LAS_FOTOS = espaciado[7];

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  cuerpo: {
    gap: espaciado[5],
  },
  // El contenido llega a las orillas por las fotos; lo demás lleva el margen de siempre.
  sobreLasFotos: {
    marginTop: -SOBRE_LAS_FOTOS,
    paddingHorizontal: espaciado[4],
    paddingBottom: espaciado[5],
  },
  presentacion: {
    gap: espaciado[2],
  },
  calificacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[1],
  },
  promedio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    fontVariant: ['tabular-nums'],
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
});
