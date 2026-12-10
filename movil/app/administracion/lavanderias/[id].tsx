// La ficha de una lavandería para la administración (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1 y #5;
// administracion-app-E13, E15, E16, E12 y E77; tareas 4.1, 4.2 y 24.7; design.md del cambio, F-D01). Se abre desde la
// lista. Trae, como GET /api/administracion/lavanderias/{id_publico}, su nombre, su estado y su plaza, y sus datos
// editables: la dirección, los servicios y precios, las ventanas de disponibilidad, y la descripción y las fotos.
//
// La composición es la de P7-07 de la Propuesta 07 (C-249), y la toman también las fichas pendiente, suspendida y de
// baja (imágenes 09 a 11 de la Propuesta 06), cada una con su estado y sus acciones:
//
// - arriba, la foto principal (`foto`) con "1 de N fotos", cuántas trae `fotos` (FotoPrincipal); debajo, en la misma
//   tarjeta, su nombre, su insignia y su plaza. La Propuesta 07 no dibuja una lavandería sin foto, que la ruta permite
//   (`foto` null): va la misma tarjeta sin el lugar de la foto;
// - dos tarjetas de cifra (TarjetaDeCifra). "Calificación": su fila del ranking de GET indicadores/socios (F-I07), por
//   id_publico, con el promedio, el semáforo con su texto y su lugar, que abre los indicadores en Socios; sin
//   calificaciones (sin promedio), "Sin calificaciones", sin semáforo ni lugar. "Comisión": su fila de GET comisiones,
//   por id_publico, "Propio", "Global" o "Ninguno" con el porcentaje que le aplica y la frase de Comisiones, que abre
//   Comisiones. Son consultas cruzadas, con la lectura de la administración (useCalificaciones.ts y
//   useComisionDeLaLavanderia.ts): mientras llegan, su esqueleto; si fallan o no traen su fila,
//   su tarjeta dice "No se pudo cargar esta cifra." con "Intentar de nuevo", que pide solo su ruta, y lo demás sigue;
// - con calificaciones, bajo las dos tarjetas, "Cortes del semáforo" con "Por confirmar · DD-114": donde sale el
//   semáforo, sale su marca (design.md, sección 5, «Lo que se decide aquí», punto 9);
// - cada dato en su tarjeta: "Dirección", "Servicios y precios" (cada servicio con el precio que da el servidor),
//   "Ventanas de disponibilidad" con los siete días dibujados (DiasDeLaSemana) y su texto, y "Descripción y fotos" con
//   sus miniaturas. Debajo, lo que pasa al levantar la suspensión o que la baja no tiene salida (imágenes 10 y 11).
//
// Abajo, fijos, "Editar" en cualquier estado, también de baja, como el panel (LavanderiasTable.php:44), y solo los
// botones de las transiciones que trae la respuesta: la app no decide cuáles. Cada uno pide su confirmación
// (src/administracion/confirmar.ts) con los textos del panel, y después la ficha queda con el estado nuevo y solo sus
// acciones. Con un 409, porque otra sesión ya la cambió, el mensaje del servidor tal cual arriba de la ficha, que se
// vuelve a pedir (administracion-app-E12). La acción principal va primero, a todo lo ancho: "Dar de alta" en la
// pendiente, "Levantar la suspensión" en la suspendida, "Editar" en las demás; las otras, secundarias, de dos en dos. En
// la de baja, "Editar" sola, secundaria. Nada de esto cambia con la Propuesta 07.
//
// Lo que pasa con los pedidos en curso al suspender o dar de baja espera DD-104 (administracion-app-E18): va en ámbar
// sobre los botones, no dentro del diálogo. Una lavandería pendiente no lo lleva: nunca tuvo alta, así que no aparece a
// los usuarios ni tiene pedidos (imagen 09). La pendiente ofrece "Dar de alta", con su confirmación, como el panel
// (administracion-app-E17; C-256; A9 de la auditoría del 2026-12-07, C-263).
//
// La app no calcula ninguna cifra: el promedio, el lugar, el semáforo, el porcentaje y los precios son los del servidor.
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { confirmar } from '../../../src/administracion/confirmar';
import type { Categoria } from '../../../src/administracion/indicadores/api';
import { RenglonQueEspera } from '../../../src/administracion/indicadores/TarjetaDelIndicador';
import {
  DD_DE_LOS_INDICADORES,
  TEXTOS_DE_LOS_INDICADORES,
} from '../../../src/administracion/indicadores/textos';
import type { LavanderiaDeLaAdministracion, Transicion } from '../../../src/administracion/lavanderias/api';
import { EstadoYPlaza } from '../../../src/administracion/lavanderias/EstadoYPlaza';
import { PorConfirmar } from '../../../src/administracion/lavanderias/PorConfirmar';
import { rutaDeLaEdicion } from '../../../src/administracion/lavanderias/rutas';
import {
  ACCIONES_DE_ESTADO,
  anuncioDeLaCalificacion,
  calificacionPartida,
  comisionDeLaFicha,
  cuantasFotos,
  DECISIONES,
  descripcionEnTexto,
  direccionEnTexto,
  lugarEnTexto,
  mensajeDeLaAdministracion,
  TEXTOS_DE_LAS_LAVANDERIAS as TEXTOS,
  ventanasEnTexto,
} from '../../../src/administracion/lavanderias/textos';
import { calificacionDe, useCalificaciones } from '../../../src/administracion/lavanderias/useCalificaciones';
import { useComisionDeLaLavanderia } from '../../../src/administracion/lavanderias/useComisionDeLaLavanderia';
import { useLavanderia } from '../../../src/administracion/lavanderias/useLavanderia';
import { RUTAS_DE_LAS_SECCIONES } from '../../../src/administracion/rutas';
import { useRegresar } from '../../../src/navegacion/regresar';
import { precioEnTexto } from '../../../src/perfil/textos';
import { Boton } from '../../../src/piezas/Boton';
import { DiasDeLaSemana } from '../../../src/piezas/DiasDeLaSemana';
import { FotoPrincipal } from '../../../src/piezas/FotoPrincipal';
import { InsigniaDeEstado } from '../../../src/piezas/InsigniaDeEstado';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { TONOS_DEL_SEMAFORO } from '../../../src/piezas/RankingConSemaforo';
import { TarjetaDeCifra } from '../../../src/piezas/TarjetaDeCifra';
import { TituloDeSeccion } from '../../../src/piezas/TituloDeSeccion';
import { letra } from '../../../src/tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../../../src/tema/theme';

/**
 * Los indicadores, en Socios, donde está el ranking de la calificación (administracion-app-E77): la pantalla de los
 * indicadores abre en la pestaña que dice su ruta (app/administracion/indicadores.tsx).
 */
const LOS_INDICADORES_EN_SOCIOS: Href = {
  pathname: RUTAS_DE_LAS_SECCIONES.indicadores,
  params: { categoria: 'socios' satisfies Categoria },
};

export default function FichaDeLaLavanderia() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const regresar = useRegresar(RUTAS_DE_LAS_SECCIONES.lavanderias);
  const { estado, aviso, enCurso, cambiar, reintentar } = useLavanderia(id);
  const calificaciones = useCalificaciones();
  const comision = useComisionDeLaLavanderia(id);
  const lavanderia = estado.fase === 'lista' ? estado.lavanderia : null;
  // Con calificaciones, la marca de los cortes del semáforo va bajo las dos tarjetas.
  const suCalificacion =
    calificaciones.estado.fase === 'lista' ? calificacionDe(calificaciones.estado.datos, id) : null;

  return (
    <Pantalla
      desplazable
      encabezado={{ titulo: TEXTOS.lavanderia, alRegresar: regresar }}
      acciones={
        lavanderia ? (
          <Acciones lavanderia={lavanderia} enCurso={enCurso} alCambiar={(transicion) => void cambiar(transicion)} />
        ) : undefined
      }
    >
      <MensajeDeError texto={aviso ?? undefined} />

      {estado.fase === 'cargando' ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargandoLaFicha}</Text>
        </View>
      ) : null}

      {estado.fase === 'error' ? (
        <>
          <MensajeDeError texto={mensajeDeLaAdministracion(estado.falla)} />
          {/* Una que no existe no aparece al intentar otra vez. */}
          {estado.falla.motivo !== 'no-existe' ? (
            <Boton variante="secundario" onPress={reintentar}>
              {TEXTOS.intentarDeNuevo}
            </Boton>
          ) : null}
        </>
      ) : null}

      {lavanderia ? (
        <>
          <Cabecera lavanderia={lavanderia} />
          <View style={estilos.cifras}>
            <TarjetaDeLaCalificacion idPublico={lavanderia.id_publico} {...calificaciones} />
            <TarjetaDeLaComision {...comision} />
          </View>
          {suCalificacion !== null && suCalificacion.promedio !== null ? (
            <RenglonQueEspera
              etiqueta={TEXTOS_DE_LOS_INDICADORES.cortesDelSemaforo}
              dds={DD_DE_LOS_INDICADORES.cortesDelSemaforo}
              testID="cortes-del-semaforo"
            />
          ) : null}
          <TarjetaDelDato etiqueta={TEXTOS.direccion} separacion={espaciado[1]} testID="dato-direccion">
            <Text style={[estilos.valor, letra('cuerpo', 'regular')]}>{direccionEnTexto(lavanderia.direccion)}</Text>
          </TarjetaDelDato>
          <TarjetaDelDato etiqueta={TEXTOS.serviciosYPrecios} separacion={espaciado[2]} testID="dato-servicios">
            <Servicios servicios={lavanderia.servicios} />
          </TarjetaDelDato>
          <TarjetaDelDato etiqueta={TEXTOS.ventanas} separacion={espaciado[3]} testID="dato-ventanas">
            <DiasDeLaSemana
              llenos={[...new Set(lavanderia.ventanas.map(({ dia_semana: dia }) => dia))]}
              sinNada={TEXTOS.sinVentanasEnElDia}
              texto={ventanasEnTexto(lavanderia.ventanas)}
            />
          </TarjetaDelDato>
          <TarjetaDelDato etiqueta={TEXTOS.descripcionYFotos} separacion={espaciado[3]} testID="dato-descripcion-y-fotos">
            <Text style={[estilos.valor, letra('cuerpo', 'regular')]}>{descripcionEnTexto(lavanderia.descripcion)}</Text>
            <Miniaturas fotos={lavanderia.fotos} />
          </TarjetaDelDato>
          {lavanderia.transiciones.includes('levantar_suspension') ? (
            <Parrafo alineacion="inicio">{TEXTOS.alLevantarLaSuspension}</Parrafo>
          ) : null}
          {lavanderia.estado === 'baja' ? <Parrafo alineacion="inicio">{TEXTOS.deBaja}</Parrafo> : null}
        </>
      ) : null}
    </Pantalla>
  );
}

// La foto principal con su nombre, su insignia y su plaza debajo, en la misma tarjeta (.hero de P7-07). Sin foto, la
// misma tarjeta sin el lugar de la foto.
function Cabecera({ lavanderia }: { lavanderia: LavanderiaDeLaAdministracion }) {
  const nombreYEstado = (
    <>
      <TituloDeSeccion>{lavanderia.nombre}</TituloDeSeccion>
      <EstadoYPlaza estado={lavanderia.estado} plaza={lavanderia.plaza} />
    </>
  );
  if (lavanderia.foto === null) {
    return (
      <View style={estilos.sinFoto} testID="cabecera-sin-foto">
        {nombreYEstado}
      </View>
    );
  }
  return (
    <FotoPrincipal url={lavanderia.foto.url} fotos={lavanderia.fotos.length} paraLeer={TEXTOS.fotoPrincipal}>
      {nombreYEstado}
    </FotoPrincipal>
  );
}

type LaCalificacion = ReturnType<typeof useCalificaciones>;

// La tarjeta de la calificación: su fila del ranking, por id_publico (administracion-app-E77).
function TarjetaDeLaCalificacion({ idPublico, estado, reconsultar }: LaCalificacion & { idPublico: string }) {
  const router = useRouter();
  const etiqueta = TEXTOS.calificacion;
  const testID = 'tarjeta-calificacion';
  if (estado.fase === 'cargando') {
    return (
      <TarjetaDeCifra
        etiqueta={etiqueta}
        estado={{ tipo: 'cargando', paraLeer: TEXTOS.cargandoLaCalificacion }}
        testID={testID}
      />
    );
  }
  const fila = estado.fase === 'lista' ? calificacionDe(estado.datos, idPublico) : null;
  // Si no llegó, o no trae su fila, no hay cifra que mostrar.
  if (fila === null) {
    return <TarjetaDeCifra etiqueta={etiqueta} estado={errorDeLaCifra(reconsultar)} testID={testID} />;
  }
  const abre = { destino: TEXTOS.abreLosIndicadores, alTocar: () => router.push(LOS_INDICADORES_EN_SOCIOS) };
  const anuncio = anuncioDeLaCalificacion(fila);
  // Tiene calificaciones si su fila trae promedio, como el anuncio y la marca de DD-114: una sola condición.
  if (fila.promedio === null) {
    return (
      <TarjetaDeCifra
        etiqueta={etiqueta}
        detalle={TEXTOS.sinCalificaciones}
        anuncio={anuncio}
        abre={abre}
        testID={testID}
      />
    );
  }
  const { cifra, unidad } = calificacionPartida(fila.promedio);
  return (
    <TarjetaDeCifra
      etiqueta={etiqueta}
      cifra={cifra}
      unidad={unidad}
      anuncio={anuncio}
      abre={abre}
      testID={testID}
      enLugarDelDetalle={
        <>
          {fila.semaforo !== null && fila.semaforo_texto !== null ? (
            <InsigniaDeEstado
              codigo={fila.semaforo}
              nombre={fila.semaforo_texto}
              forma="cuadrada"
              tono={TONOS_DEL_SEMAFORO[fila.semaforo]}
              testID="semaforo-de-la-lavanderia"
            />
          ) : null}
          {fila.lugar !== null ? (
            <Text style={[estilos.lugar, letra('cuerpo', 'regular')]}>{lugarEnTexto(fila.lugar)}</Text>
          ) : null}
        </>
      }
    />
  );
}

type LaComision = ReturnType<typeof useComisionDeLaLavanderia>;

// La tarjeta de la comisión: su fila de GET comisiones, por id_publico (administracion-app-E77).
function TarjetaDeLaComision({ estado, reconsultar }: LaComision) {
  const router = useRouter();
  const etiqueta = TEXTOS.comision;
  const testID = 'tarjeta-comision';
  if (estado.fase === 'cargando') {
    return (
      <TarjetaDeCifra
        etiqueta={etiqueta}
        estado={{ tipo: 'cargando', paraLeer: TEXTOS.cargandoLaComision }}
        testID={testID}
      />
    );
  }
  // Si no llegó, o no trae su fila, no hay cifra que mostrar.
  if (estado.fase === 'error' || estado.datos === null) {
    return <TarjetaDeCifra etiqueta={etiqueta} estado={errorDeLaCifra(reconsultar)} testID={testID} />;
  }
  const { origen, detalle } = comisionDeLaFicha(estado.datos);
  return (
    <TarjetaDeCifra
      etiqueta={etiqueta}
      cifra={origen}
      cifraEnPalabra
      detalle={detalle}
      abre={{ destino: TEXTOS.abreLasComisiones, alTocar: () => router.push(RUTAS_DE_LAS_SECCIONES.comisiones) }}
      testID={testID}
    />
  );
}

/** El estado de error de una tarjeta de cifra, con "Intentar de nuevo", que pide solo su ruta. */
function errorDeLaCifra(alIntentarDeNuevo: () => void) {
  return {
    tipo: 'error' as const,
    mensaje: TEXTOS.noSePudoCargarEstaCifra,
    intentarDeNuevo: TEXTOS.intentarDeNuevo,
    alIntentarDeNuevo,
  };
}

interface PropiedadesDelDato {
  etiqueta: string;
  /** Lo que va entre la etiqueta y lo de abajo, y entre sus partes, como en cada .tarj de P7-07. */
  separacion: number;
  testID: string;
  children: ReactNode;
}

// Un dato en su tarjeta: su etiqueta, en la menor y en el tono suave, y debajo lo que dice (.tarj y .dato-et de P7-07).
function TarjetaDelDato({ etiqueta, separacion, testID, children }: PropiedadesDelDato) {
  return (
    <View style={[estilos.tarjeta, { gap: separacion }]} testID={testID}>
      <Text style={[estilos.etiqueta, letra('cuerpo', 'semifuerte')]}>{etiqueta}</Text>
      {children}
    </View>
  );
}

// Los servicios en una tabla: el nombre a la izquierda y el precio que da el servidor a la derecha, cada uno en su
// renglón con una línea entre ellos (.tabla de P7-07). Cada renglón se anuncia en uno solo: "Lavado estándar: $18.50 por
// kilo".
function Servicios({ servicios }: { servicios: LavanderiaDeLaAdministracion['servicios'] }) {
  if (servicios.length === 0) {
    return <Text style={[estilos.valor, letra('cuerpo', 'regular')]}>{TEXTOS.sinServicios}</Text>;
  }
  return (
    <View>
      {servicios.map((servicio, indice) => (
        <View
          key={servicio.tipo}
          accessible
          accessibilityLabel={`${servicio.nombre}: ${precioEnTexto(servicio)}`}
          style={[estilos.servicio, indice > 0 && estilos.conLineaArriba]}
          testID={`servicio-${servicio.tipo}`}
        >
          <Text style={[estilos.valor, estilos.nombreDelServicio, letra('cuerpo', 'regular')]}>{servicio.nombre}</Text>
          <Text style={[estilos.precio, letra('cuerpo', 'semifuerte')]}>{precioEnTexto(servicio)}</Text>
        </View>
      ))}
    </View>
  );
}

// Las miniaturas de las fotos de su perfil, en su orden (.miniaturas de P7-07), que se anuncian juntas con cuántas son.
// Mientras una llega, su lugar va en el color hundido.
function Miniaturas({ fotos }: { fotos: LavanderiaDeLaAdministracion['fotos'] }) {
  if (fotos.length === 0) {
    return <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.sinFotos}</Text>;
  }
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={cuantasFotos(fotos.length)}
      style={estilos.miniaturas}
      testID="miniaturas"
    >
      {fotos.map((foto, indice) => (
        <Image key={`${indice}-${foto.url}`} source={{ uri: foto.url }} resizeMode="cover" style={estilos.miniatura} />
      ))}
    </View>
  );
}

interface PropiedadesDeLasAcciones {
  lavanderia: LavanderiaDeLaAdministracion;
  enCurso: Transicion | null;
  alCambiar: (transicion: Transicion) => void;
}

// Los botones fijos abajo: "Editar" y solo las transiciones que trajo la respuesta, cada una con su confirmación; sobre
// ellos, lo que espera DD-104.
function Acciones({ lavanderia, enCurso, alCambiar }: PropiedadesDeLasAcciones) {
  const router = useRouter();
  const { transiciones, estado, id_publico: idPublico } = lavanderia;

  const editar = { clave: 'editar', texto: TEXTOS.editar, alTocar: () => router.push(rutaDeLaEdicion(idPublico)) };
  const deEstado = transiciones.map((transicion) => {
    const { boton, titulo, texto, destructiva } = ACCIONES_DE_ESTADO[transicion];
    return {
      clave: transicion,
      texto: boton,
      alTocar: () =>
        confirmar({ titulo, texto, accion: boton, destructiva, alConfirmar: () => alCambiar(transicion) }),
    };
  });
  // La principal: dar de alta o levantar la suspensión si se puede; si no, editar, salvo que no haya ninguna otra acción.
  const deVuelta = deEstado.find(({ clave }) => clave === 'dar_de_alta' || clave === 'levantar_suspension');
  const principal = deVuelta ?? (deEstado.length > 0 ? editar : null);
  const secundarias = deVuelta
    ? [editar, ...deEstado.filter((accion) => accion !== deVuelta)]
    : principal
      ? deEstado
      : [editar];

  const conPedidos = transiciones.filter(
    (transicion) => transicion !== 'levantar_suspension' && transicion !== 'dar_de_alta',
  );
  const pedidosEnCurso =
    estado === 'pendiente' || conPedidos.length === 0
      ? null
      : conPedidos.includes('suspender')
        ? TEXTOS.pedidosEnCursoAlSuspenderODarDeBaja
        : TEXTOS.pedidosEnCursoAlDarDeBaja;

  return (
    <>
      {pedidosEnCurso ? (
        <PorConfirmar etiqueta={pedidosEnCurso} dd={DECISIONES.pedidosEnCurso} testID="pedidos-en-curso" />
      ) : null}
      {principal ? (
        <Boton ocupado={enCurso === principal.clave} deshabilitado={enCurso !== null} onPress={principal.alTocar}>
          {principal.texto}
        </Boton>
      ) : null}
      <View style={estilos.secundarias}>
        {secundarias.map(({ clave, texto, alTocar }) => (
          <View key={clave} style={estilos.secundaria}>
            <Boton
              variante="secundario"
              ocupado={enCurso === clave}
              deshabilitado={enCurso !== null}
              onPress={alTocar}
            >
              {texto}
            </Boton>
          </View>
        ))}
      </View>
    </>
  );
}

// Las medidas de P7-07, con los tokens: doce entre las dos tarjetas de cifra (.kpis); cada dato en una tarjeta con
// dieciséis de relleno (.tarj); los renglones de los servicios de al menos 40, con ocho arriba y abajo donde la maqueta
// pone seis (.tr; design.md, sección 5, «Lo que se decide aquí», punto 14); las miniaturas de 72 por 56, ocho entre
// ellas, con la esquina media (.mini). La tarjeta sin foto lleva el relleno de lo que va bajo la foto en FotoPrincipal.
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
  sinFoto: {
    gap: espaciado[2],
    paddingTop: espaciado[3],
    paddingHorizontal: espaciado[4],
    paddingBottom: espaciado[4],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
  },
  cifras: {
    flexDirection: 'row',
    gap: espaciado[3],
  },
  lugar: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    fontVariant: ['tabular-nums'],
  },
  tarjeta: {
    padding: espaciado[4],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.grande,
    backgroundColor: color.semantico.superficie,
  },
  etiqueta: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  valor: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  servicio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
    minHeight: espaciado[6] + espaciado[2],
    paddingVertical: espaciado[2],
  },
  conLineaArriba: {
    borderTopWidth: grosor.control,
    borderTopColor: color.semantico.borde,
  },
  nombreDelServicio: {
    flex: 1,
  },
  // Los números tabulares, para que las cifras no bailen (design system, reglas transversales).
  precio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  miniaturas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciado[2],
  },
  miniatura: {
    width: espaciado[8] + espaciado[2],
    height: espaciado[7] + espaciado[2],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.medio,
    backgroundColor: color.semantico.superficie_hundida,
  },
  // Las secundarias, de dos en dos, cada una con la mitad del ancho; sola, a todo lo ancho.
  secundarias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciado[2],
  },
  secundaria: {
    flexGrow: 1,
    flexBasis: '40%',
  },
});
