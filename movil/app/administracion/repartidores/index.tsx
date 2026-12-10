// Repartidores, la lista de la gestión de repartidores (F-D02; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D
// #2; administracion-app-E19 y E78): se abre con "Repartidores" en el inicio del módulo (administracion-app-E03). Trae a
// todos, de todas las plazas y en cualquier estado, como los da GET /api/administracion/repartidores, cada uno con su
// nombre, su estado y su plaza, o "Sin plaza" si no la tiene. Se pide al abrir la pantalla y al volver a ella, para que
// el estado que cambió en la ficha se vea aquí.
//
// La composición es la de P7-08 de la Propuesta 07 (C-249; design.md, sección 4, F-D02, «Con la Propuesta 7»), con el
// encabezado con el regreso al inicio del módulo de la imagen 14 de la Propuesta 06:
// - arriba, el resumen: cuántos trae la respuesta y una insignia por estado con su cuenta;
// - primero, "Por dar de alta", con su cuenta, la nota de la imagen 15 y una tarjeta por pendiente, con borde ámbar y
//   "Revisar y dar de alta", que abre su ficha, donde se elige la plaza (administracion-app-E20): la lista no da de alta
//   (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo C #1);
// - después "Activos", "Suspendidos" y "Dados de baja", cada uno con su cuenta, con una fila tocable por repartidor, en
//   el orden de la ruta, que abre su ficha; cada fila lleva sus entregas del mes, de GET indicadores/socios
//   (useEntregasDelMes), o va sin esa línea si no llegan;
// - un estado sin repartidores no lleva insignia ni grupo, y sin pendientes no va "Por dar de alta" (imagen 62 de la
//   Propuesta 06; design.md, sección 5, «Lo que se decide aquí», punto 8).
// Las insignias son las cuadradas de los estados operativos, las de la ficha (InsigniaYPlaza), para que un estado tenga
// una sola forma y un solo color en toda la gestión de repartidores. Las fichas y la edición no cambian.
//
// Sin ningún repartidor, la pantalla dice lo de antes, como el panel con su tabla vacía (administracion-app-E19): P7-08
// no dibuja ese caso, y sin repartidores no hay estados que resumir. Si la lista no llega, sin escenario propio: los
// mensajes generales de la app e "Intentar de nuevo", como la imagen 05 de la Propuesta 06, que vuelve a pedir la lista y
// las entregas del mes. Con un 401, el cliente de la administración ya volvió al inicio de sesión (administracion-app-E05).
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { RepartidorEnLaLista } from '../../../src/administracion/repartidores/api';
import {
  estadoYPlazaEnTexto,
  InsigniaYPlaza,
  TONO_DEL_ESTADO,
} from '../../../src/administracion/repartidores/InsigniaYPlaza';
import { rutaDelRepartidor } from '../../../src/administracion/repartidores/rutas';
import {
  cuantosRepartidores,
  entregasEnLoQueVa,
  mensajeDeLosRepartidores,
  TEXTOS_DE_LOS_REPARTIDORES as TEXTOS,
} from '../../../src/administracion/repartidores/textos';
import { useEntregasDelMes, type EntregasDelMes } from '../../../src/administracion/repartidores/useEntregasDelMes';
import { useRepartidores, type GrupoDeRepartidores } from '../../../src/administracion/repartidores/useRepartidores';
import { RUTA_DEL_INICIO_DE_LA_ADMINISTRACION } from '../../../src/administracion/rutas';
import { useRegresar } from '../../../src/navegacion/regresar';
import { Boton } from '../../../src/piezas/Boton';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { ResumenPorEstado } from '../../../src/piezas/ResumenPorEstado';
import { TarjetaDePendiente } from '../../../src/piezas/TarjetaDePendiente';
import { TituloDeGrupo } from '../../../src/piezas/TituloDeGrupo';
import { letra } from '../../../src/tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../../../src/tema/theme';

export default function Repartidores() {
  const router = useRouter();
  const regresar = useRegresar(RUTA_DEL_INICIO_DE_LA_ADMINISTRACION);
  const { datos, falla, consultarDeNuevo } = useRepartidores();
  const entregas = useEntregasDelMes();
  const abrirLaFicha = (repartidor: RepartidorEnLaLista) => router.push(rutaDelRepartidor(repartidor.id_publico));
  // "Intentar de nuevo" pide la lista y también las entregas del mes: si al abrir sin conexión fallaron las dos, al
  // volver la red las filas traen sus entregas sin salir de la pantalla.
  const intentarDeNuevo = () => {
    consultarDeNuevo();
    entregas.consultarDeNuevo();
  };

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS.titulo, alRegresar: regresar }}>
      {datos === null && falla === null ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargando}</Text>
        </View>
      ) : null}
      {falla ? (
        <>
          <MensajeDeError texto={mensajeDeLosRepartidores(falla)} />
          <Boton variante="secundario" onPress={intentarDeNuevo}>
            {TEXTOS.intentarDeNuevo}
          </Boton>
        </>
      ) : null}
      {datos?.total === 0 ? <Parrafo alineacion="inicio">{TEXTOS.sinRepartidores}</Parrafo> : null}
      {datos && datos.total > 0 ? (
        <>
          <ResumenPorEstado
            total={cuantosRepartidores(datos.total)}
            queCuentan={TEXTOS.cuantosHayEnCadaEstado}
            estados={datos.grupos.map(({ estado, repartidores }) => ({
              codigo: estado,
              nombre: TEXTOS.estados[estado],
              cuenta: repartidores.length,
              tono: TONO_DEL_ESTADO[estado],
              forma: 'cuadrada',
            }))}
          />
          {datos.grupos
            .filter(({ repartidores }) => repartidores.length > 0)
            .map((grupo) =>
              grupo.estado === 'pendiente' ? (
                <PorDarDeAlta key={grupo.estado} grupo={grupo} alAbrir={abrirLaFicha} />
              ) : (
                <GrupoDelEstado key={grupo.estado} grupo={grupo} entregas={entregas.datos} alAbrir={abrirLaFicha} />
              ),
            )}
        </>
      ) : null}
    </Pantalla>
  );
}

interface PropiedadesDelGrupo {
  grupo: GrupoDeRepartidores;
  alAbrir: (repartidor: RepartidorEnLaLista) => void;
}

// "Por dar de alta": su título con su cuenta, la nota y una tarjeta por pendiente, cuyo botón abre su ficha.
function PorDarDeAlta({ grupo: { estado, repartidores }, alAbrir }: PropiedadesDelGrupo) {
  return (
    <View style={estilos.grupo}>
      <TituloDeGrupo titulo={TEXTOS.grupos[estado]} cuenta={repartidores.length} testID={`grupo-${estado}`} />
      <Text style={[estilos.nota, letra('cuerpo', 'regular')]} testID="nota-del-alta">
        {TEXTOS.notaDelAlta}
      </Text>
      {repartidores.map((repartidor) => (
        <TarjetaDePendiente
          key={repartidor.id_publico}
          nombre={repartidor.nombre ?? TEXTOS.sinNombre}
          estado={{ codigo: estado, nombre: TEXTOS.estados[estado], tono: TONO_DEL_ESTADO[estado], forma: 'cuadrada' }}
          detalle={repartidor.plaza?.nombre ?? TEXTOS.sinPlaza}
          accion={TEXTOS.revisarYDarDeAlta}
          alTocar={() => alAbrir(repartidor)}
          testID={`pendiente-${repartidor.id_publico}`}
        />
      ))}
    </View>
  );
}

// Un grupo de los demás estados: su título con su cuenta y, en una tarjeta, una fila por repartidor.
function GrupoDelEstado({
  grupo: { estado, repartidores },
  entregas,
  alAbrir,
}: PropiedadesDelGrupo & { entregas: EntregasDelMes | null }) {
  return (
    <View style={estilos.grupo}>
      <TituloDeGrupo titulo={TEXTOS.grupos[estado]} cuenta={repartidores.length} testID={`grupo-${estado}`} />
      <View style={estilos.lista}>
        {repartidores.map((repartidor, indice) => {
          const delMes = entregas?.porRepartidor.get(repartidor.id_publico);
          return (
            <FilaDelRepartidor
              key={repartidor.id_publico}
              repartidor={repartidor}
              entregas={entregas && delMes !== undefined ? entregasEnLoQueVa(delMes, entregas.mes) : null}
              primera={indice === 0}
              alTocar={() => alAbrir(repartidor)}
            />
          );
        })}
      </View>
    </View>
  );
}

// Un repartidor de un grupo: toda la fila se toca y se anuncia como un solo enlace, "Repartidor de prueba 1, Activo,
// Plaza de prueba Durango, 9 entregas en lo que va de noviembre".
function FilaDelRepartidor({
  repartidor,
  entregas,
  primera,
  alTocar,
}: {
  repartidor: RepartidorEnLaLista;
  entregas: string | null;
  primera: boolean;
  alTocar: () => void;
}) {
  const nombre = repartidor.nombre ?? TEXTOS.sinNombre;
  const anuncio = [nombre, estadoYPlazaEnTexto(repartidor), ...(entregas ? [entregas] : [])].join(', ');
  return (
    <Pressable
      role="link"
      accessibilityLabel={anuncio}
      onPress={alTocar}
      testID={`repartidor-${repartidor.id_publico}`}
      style={({ pressed }) => [estilos.fila, primera ? null : estilos.filaDebajo, pressed ? estilos.filaPresionada : null]}
    >
      <View style={estilos.textos}>
        <Text style={[estilos.nombre, letra('titulares', 'fuerte')]}>{nombre}</Text>
        <InsigniaYPlaza estado={repartidor.estado} plaza={repartidor.plaza} />
        {entregas ? <Text style={[estilos.entregas, letra('cuerpo', 'regular')]}>{entregas}</Text> : null}
      </View>
      {/* La flecha es adorno: la fila ya se anuncia como enlace. Es un carácter, sin librería de íconos. */}
      <Text style={estilos.flecha} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        ›
      </Text>
    </Pressable>
  );
}

// Las medidas de P7-08 con los tokens (design.md, sección 5, «Lo que se decide aquí», punto 14): ocho entre las partes
// de un grupo (la .seccion); las filas de un grupo en una sola tarjeta, separadas por una línea (la .lista); en cada
// fila, dieciséis arriba, abajo y a la izquierda, donde la maqueta pone catorce y dieciséis, como TarjetaDePendiente, y
// ocho a la derecha (la .fila-sola), con 64 de alto mínimo; y cuatro entre sus renglones, donde la maqueta pone tres.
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
  grupo: {
    gap: espaciado[2],
  },
  nota: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  lista: {
    overflow: 'hidden',
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
  },
  fila: {
    // Los 64 de la maqueta, más que el área táctil mínima (accesibilidad.area_tactil_minima_dp).
    minHeight: espaciado[8],
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[4],
    paddingLeft: espaciado[4],
    paddingRight: espaciado[2],
    backgroundColor: color.semantico.superficie,
  },
  filaDebajo: {
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  filaPresionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  textos: {
    flex: 1,
    gap: espaciado[1],
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.apretado,
  },
  entregas: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  flecha: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.titulo,
  },
});
