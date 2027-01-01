// Los campos de la lavandería, los mismos en su registro (alta-lavanderias-E03) y en su perfil y horarios
// (alta-lavanderias-E19), con los cinco datos del Módulo B #1 (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3): el nombre;
// la dirección, con la misma ayuda de la del pedido (src/direcciones/useDireccionAsistida.ts): sugerencias mientras se
// escribe la calle, y con el código postal, sus colonias y su municipio (alta-lavanderias-E42 y E43; C-358); la foto, tomada o elegida y comprimida (src/alta-lavanderias/foto.ts); los
// servicios, cada uno con su precio por kilo; y el horario de recolección de cada día de la semana. Cada error del
// servidor va junto a su campo; los de la dirección, de los servicios y del horario que no son de un solo campo, al
// final de su sección.
//
// El horario se captura por día, como un rango: los siete días como botones, si ese día hay recolección y, si la hay,
// "Desde" y "Hasta", con "Copiar a todos los días". Lo manda en ventanas de una hora, como antes (M15 de la auditoría
// del 2026-12-07; C-263): eran 24 interruptores por día.
//
// En el perfil y horarios (con `edicion`) suma la descripción del perfil, opcional, y en lugar de la foto única muestra
// la lista de fotos del perfil en su orden (alta-lavanderias-E26 a E30; acta-2026-11-20-modelo-y-pasarela.md,
// decisión 44): cada una con "Quitar" si hay más de una y "Mover antes" si no es la primera, y la toma o la elección de
// una foto nueva, comprimida como la del registro, que va al final, mientras haya menos que el máximo que da el
// servidor. El registro conserva su foto única y no pide descripción (Módulo B #1).
//
// La administración edita cualquier lavandería con este mismo formulario, el del perfil y horarios
// (administracion-app-E14): pone sus textos, que hablan de la lavandería y no de tú. Sin ellos, el formulario es el del
// socio, como siempre.
//
// La composición sigue las imágenes b01-registro y b06-perfil de la Propuesta 04, por secciones. Ni el registro ni el
// perfil tienen componente en el design system (design.md del cambio, pregunta abierta 4): se arman con las piezas y los
// tokens (ADR-0013), como las demás pantallas. Del mock no entran el cupo por ventana ("Sin cupo", DD-099 y
// alta-lavanderias-E23) ni el horario de atención aparte de las ventanas (DD-078 y alta-lavanderias-E24).
import { useState, type Dispatch, type SetStateAction } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { AvisoDeLaSugerencia } from '../direcciones/AvisoDeLaSugerencia';
import { CampoDeLaColonia, CampoDelMunicipio } from '../direcciones/CamposDelTerritorio';
import { ListaDeSugerencias } from '../direcciones/ListaDeSugerencias';
import { TEXTOS_DE_DIRECCIONES } from '../direcciones/textos';
import { useDireccionAsistida } from '../direcciones/useDireccionAsistida';
import { Boton } from '../piezas/Boton';
import { CampoDeTexto } from '../piezas/CampoDeTexto';
import { Interruptor } from '../piezas/Interruptor';
import { Parrafo } from '../piezas/Parrafo';
import { Selector } from '../piezas/Selector';
import { TARJETA } from '../piezas/tarjeta';
import { TituloDeSeccion } from '../piezas/TituloDeSeccion';
import { letra } from '../tema/letra';
import { accesibilidad, color, espaciado, grosor, radio, tipografia } from '../tema/theme';
import { elegirFoto, tomarFoto, type ResultadoDeLaFoto } from './foto';
import {
  campoDelPrecio,
  conFotoNueva,
  conLaFotoAntes,
  conRango,
  copiarATodosLosDias,
  DIAS_DE_LA_SEMANA,
  HORAS_DE_FIN,
  HORAS_DE_INICIO,
  nombreDelDia,
  primerDiaConVentanas,
  RANGO_AL_ABRIR_UN_DIA,
  rangoDelDia,
  SERVICIOS_QUE_SE_REGISTRAN,
  sinLaFoto,
  type Formulario,
} from './formulario';
import {
  diaConSuHorario,
  fotoDeLaLista,
  horasSeparadas,
  instruccionDeLasFotos,
  moverAntesLaFoto,
  precioPorKiloDe,
  quitarLaFoto,
  TEXTOS_DE_LA_LAVANDERIA_DEL_SOCIO as TEXTOS,
} from './textos';

interface Propiedades {
  formulario: Formulario;
  alCambiar: Dispatch<SetStateAction<Formulario>>;
  /** Los errores del servidor, por campo (src/alta-lavanderias/formulario.ts, erroresDelEnvio). */
  errores: Record<string, string>;
  /**
   * Solo en el perfil y horarios: la descripción y la lista de fotos, con el máximo de fotos que da el servidor. Sin
   * ella, es el registro, con su foto única.
   */
  edicion?: { maximoDeFotos: number };
  /** Los textos que le hablan a quien edita, si no es el socio (TextosDeQuienEdita, abajo). Sin ellos, los del socio. */
  textos?: TextosDeQuienEdita;
  /**
   * Si la dirección trae sugerencias de la calle y las colonias del código postal. La administración edita sin ellas: sus
   * rutas son del usuario y de la lavandería (ADR-0022, decisión 6; ADR-0009, adenda del 2026-12-28).
   */
  conAyuda?: boolean;
}

// La foto se ve en la proporción de la cámara de los teléfonos, a todo lo ancho.
const PROPORCION_DE_LA_FOTO = 4 / 3;

export function FormularioDeLaLavanderia({
  formulario,
  alCambiar,
  errores,
  edicion,
  textos = TEXTOS_DEL_SOCIO,
  conAyuda = true,
}: Propiedades) {
  const { senas } = formulario.direccion;
  // La misma ayuda de la dirección del pedido (alta-lavanderias-E42 y E43).
  const asistida = useDireccionAsistida(
    formulario.direccion,
    (cambio) => alCambiar((anterior) => ({ ...anterior, direccion: cambio(anterior.direccion) })),
    { etiquetaDelMunicipio: TEXTOS.municipio, conSugerencias: conAyuda, conColonias: conAyuda },
  );
  // El día cuyas ventanas se ven: al abrir, el primero que tiene alguna.
  const [dia, setDia] = useState(() => primerDiaConVentanas(formulario.ventanas));
  // Lo que pasó con la foto en el teléfono: se prepara, o no se pudo.
  const [preparando, setPreparando] = useState<'camara' | 'galeria' | null>(null);
  const [errorDeLaFoto, setErrorDeLaFoto] = useState<string | null>(null);

  function cambiar<Campo extends keyof Formulario>(campo: Campo, valor: Formulario[Campo]) {
    alCambiar((anterior) => ({ ...anterior, [campo]: valor }));
  }

  async function ponerFoto(origen: 'camara' | 'galeria', obtener: () => Promise<ResultadoDeLaFoto>) {
    if (preparando) {
      return;
    }
    setPreparando(origen);
    const resultado = await obtener();
    setPreparando(null);
    if (resultado.ok && edicion) {
      setErrorDeLaFoto(null);
      // Al final de la lista, y nunca más allá del máximo (alta-lavanderias-E27 y E30).
      alCambiar((anterior) =>
        anterior.fotos.length < edicion.maximoDeFotos
          ? { ...anterior, fotos: conFotoNueva(anterior.fotos, resultado.foto.uri) }
          : anterior,
      );
    } else if (resultado.ok) {
      setErrorDeLaFoto(null);
      cambiar('foto', { uri: resultado.foto.uri, nueva: true });
    } else if (resultado.motivo === 'sin-permiso') {
      setErrorDeLaFoto(TEXTOS.sinPermisoDeLaCamara);
    } else if (resultado.motivo === 'no-se-pudo') {
      setErrorDeLaFoto(TEXTOS.fotoNoPreparada);
    }
  }

  // Tomar o elegir la foto: la única del registro, o una más de la lista del perfil.
  const botonesDeLaFoto = (
    <>
      <Boton
        variante="secundario"
        ocupado={preparando === 'camara'}
        deshabilitado={preparando !== null}
        onPress={() => void ponerFoto('camara', tomarFoto)}
      >
        {TEXTOS.tomarFoto}
      </Boton>
      <Boton
        variante="secundario"
        ocupado={preparando === 'galeria'}
        deshabilitado={preparando !== null}
        onPress={() => void ponerFoto('galeria', elegirFoto)}
      >
        {TEXTOS.elegirDeLaGaleria}
      </Boton>
    </>
  );

  return (
    <View style={estilos.formulario}>
      <View style={estilos.seccion}>
        <TituloDeSeccion>{textos.datos}</TituloDeSeccion>
        <CampoDeTexto
          nombre="nombre"
          etiqueta={TEXTOS.nombre}
          valor={formulario.nombre}
          alCambiar={(texto) => cambiar('nombre', texto)}
          error={errores.nombre}
        />
        {edicion ? (
          <CampoDeTexto
            nombre="descripcion"
            etiqueta={TEXTOS.descripcion}
            valor={formulario.descripcion}
            alCambiar={(texto) => cambiar('descripcion', texto)}
            error={errores.descripcion}
            multilinea
          />
        ) : null}
      </View>

      <View style={estilos.seccion}>
        <TituloDeSeccion>{TEXTOS.direccion}</TituloDeSeccion>
        <CampoDeTexto
          nombre="direccion.calle"
          etiqueta={TEXTOS.calle}
          valor={senas.calle}
          alCambiar={(texto) => asistida.escribir('calle', texto)}
          error={errores['direccion.calle']}
        />
        <ListaDeSugerencias lugares={asistida.lugares} fuente={asistida.fuente} alElegir={asistida.elegirSugerencia} />
        <AvisoDeLaSugerencia
          buscando={asistida.eligiendo}
          sugerida={formulario.direccion.sugerida}
          textoAlBuscar={TEXTOS_DE_DIRECCIONES.buscandoLaDireccionElegida}
        />
        <CampoDeTexto
          nombre="direccion.numero"
          etiqueta={TEXTOS.numero}
          valor={senas.numero_exterior}
          alCambiar={(texto) => asistida.escribir('numero_exterior', texto)}
          error={errores['direccion.numero']}
        />
        <CampoDeTexto
          nombre="direccion.codigo_postal"
          tipo="codigo-postal"
          etiqueta={TEXTOS.codigoPostal}
          valor={senas.codigo_postal}
          alCambiar={asistida.escribirElCodigoPostal}
          error={errores['direccion.codigo_postal']}
        />
        <CampoDeLaColonia
          nombre="direccion.colonia"
          etiqueta={TEXTOS.colonia}
          asistida={asistida}
          error={errores['direccion.colonia']}
        />
        <CampoDelMunicipio
          nombre="direccion.municipio"
          etiqueta={TEXTOS.municipio}
          asistida={asistida}
          error={errores['direccion.municipio']}
          marcador={TEXTOS.elegirMunicipio}
          sinLista={TEXTOS.municipiosNoDisponibles}
        />
        <AvisoDeLaSeccion testID="campo-direccion" texto={errores.direccion} />
      </View>

      {edicion ? (
        <View style={estilos.seccion} testID="campo-fotos">
          <TituloDeSeccion>{TEXTOS.fotos}</TituloDeSeccion>
          <Parrafo alineacion="inicio">{textos.fotos(edicion.maximoDeFotos)}</Parrafo>
          {formulario.fotos.map((foto, lugar) => (
            <View key={`${lugar}-${foto.uri}`} testID={`foto-${lugar + 1}`} style={estilos.fotoDeLaLista}>
              <Image
                accessible
                accessibilityLabel={fotoDeLaLista(lugar + 1)}
                source={{ uri: foto.uri }}
                style={estilos.foto}
              />
              <View style={estilos.accionesDeLaFoto}>
                {lugar > 0 ? (
                  <View style={estilos.accionDeLaFoto}>
                    <Boton
                      variante="secundario"
                      paraLeer={moverAntesLaFoto(lugar + 1)}
                      onPress={() => alCambiar((anterior) => ({ ...anterior, fotos: conLaFotoAntes(anterior.fotos, lugar) }))}
                    >
                      {TEXTOS.moverAntes}
                    </Boton>
                  </View>
                ) : null}
                {/* La última no se quita: el registro pide una (alta-lavanderias-E28). */}
                {formulario.fotos.length > 1 ? (
                  <View style={estilos.accionDeLaFoto}>
                    <Boton
                      variante="secundario"
                      paraLeer={quitarLaFoto(lugar + 1)}
                      onPress={() => alCambiar((anterior) => ({ ...anterior, fotos: sinLaFoto(anterior.fotos, lugar) }))}
                    >
                      {TEXTOS.quitar}
                    </Boton>
                  </View>
                ) : null}
              </View>
            </View>
          ))}
          {/* Con el máximo, no se ofrece agregar otra (alta-lavanderias-E30). */}
          {formulario.fotos.length < edicion.maximoDeFotos ? (
            <>
              <Text style={[estilos.subtitulo, letra('cuerpo', 'semifuerte')]}>{TEXTOS.agregarFoto}</Text>
              {botonesDeLaFoto}
            </>
          ) : null}
          <AvisoDeLaSeccion texto={errorDeLaFoto ?? errores.fotos} />
        </View>
      ) : (
        <View style={estilos.seccion} testID="campo-foto">
          <TituloDeSeccion>{TEXTOS.foto}</TituloDeSeccion>
          <Parrafo alineacion="inicio">{TEXTOS.instruccionDeLaFoto}</Parrafo>
          {formulario.foto ? (
            <Image
              accessible
              accessibilityLabel={TEXTOS.fotoDeLaLavanderia}
              source={{ uri: formulario.foto.uri }}
              style={estilos.foto}
            />
          ) : null}
          {botonesDeLaFoto}
          <AvisoDeLaSeccion texto={errorDeLaFoto ?? errores.foto} />
        </View>
      )}

      <View style={estilos.seccion}>
        <TituloDeSeccion>{TEXTOS.serviciosYPrecios}</TituloDeSeccion>
        {SERVICIOS_QUE_SE_REGISTRAN.map(({ tipo, nombre }) => {
          const servicio = formulario.servicios[tipo];
          const cambiarServicio = (cambio: Partial<typeof servicio>) =>
            alCambiar((anterior) => ({
              ...anterior,
              servicios: { ...anterior.servicios, [tipo]: { ...anterior.servicios[tipo], ...cambio } },
            }));
          return (
            <View key={tipo} style={estilos.servicio}>
              <Interruptor etiqueta={nombre} valor={servicio.ofrece} alCambiar={(ofrece) => cambiarServicio({ ofrece })} />
              {servicio.ofrece ? (
                <CampoDeTexto
                  nombre={campoDelPrecio(tipo)}
                  tipo="precio"
                  etiqueta={precioPorKiloDe(nombre)}
                  valor={servicio.precio}
                  alCambiar={(precio) => cambiarServicio({ precio })}
                  error={errores[campoDelPrecio(tipo)]}
                />
              ) : null}
            </View>
          );
        })}
        <AvisoDeLaSeccion testID="campo-servicios" texto={errores.servicios} />
      </View>

      <View style={estilos.seccion}>
        <TituloDeSeccion>{TEXTOS.ventanas}</TituloDeSeccion>
        <Parrafo alineacion="inicio">{textos.ventanas}</Parrafo>
        <HorarioDeRecoleccion
          ventanas={formulario.ventanas}
          dia={dia}
          alElegirDia={setDia}
          alCambiar={(cambio) => alCambiar((anterior) => ({ ...anterior, ventanas: cambio(anterior.ventanas) }))}
        />
        <AvisoDeLaSeccion testID="campo-ventanas" texto={errores.ventanas} />
      </View>
    </View>
  );
}

/**
 * Los textos del formulario que cambian según quién edita la lavandería. El socio edita la suya y el formulario le habla
 * de tú ("Tu lavandería", "Puedes tener hasta…", "las horas en que puedes recolectar"); la administración edita
 * cualquiera con este mismo formulario y pone los suyos, que hablan de la lavandería (administracion-app-E14; imágenes
 * 12, 60 y 61 de la Propuesta 06).
 */
export interface TextosDeQuienEdita {
  /** El título de la sección del nombre y la descripción. */
  datos: string;
  /** Lo que dice la sección de fotos del perfil, con el máximo que da el servidor. */
  fotos: (maximo: number) => string;
  /** Lo que dice la sección de las ventanas de disponibilidad. */
  ventanas: string;
}

// Los del socio, que edita su propia lavandería.
const TEXTOS_DEL_SOCIO: TextosDeQuienEdita = {
  datos: TEXTOS.tuLavanderia,
  fotos: instruccionDeLasFotos,
  ventanas: TEXTOS.instruccionDeLasVentanas,
};

interface PropiedadesDelHorario {
  ventanas: readonly string[];
  dia: number;
  alElegirDia: (dia: number) => void;
  /** Cambia las ventanas a partir de las de ese momento. */
  alCambiar: (cambio: (ventanas: readonly string[]) => string[]) => void;
}

// El horario de recolección (M15): los siete días como botones; del elegido, si hay recolección y, si la hay, de qué
// hora a qué hora, con "Copiar a todos los días". Un día con horas separadas las dice hasta que se le cambie el rango.
function HorarioDeRecoleccion({ ventanas, dia, alElegirDia, alCambiar }: PropiedadesDelHorario) {
  const rango = rangoDelDia(ventanas, dia);
  const ponerRango = (nuevo: { desde: string; hasta: string } | null) =>
    alCambiar((anteriores) => conRango(anteriores, dia, nuevo));

  return (
    <>
      <View style={estilos.dias} accessibilityLabel={TEXTOS.dias} testID="horario-dias">
        {DIAS_DE_LA_SEMANA.map((uno) => {
          const elegido = uno.dia === dia;
          const conServicio = rangoDelDia(ventanas, uno.dia) !== null;
          return (
            <Pressable
              key={uno.dia}
              accessibilityRole="button"
              accessibilityLabel={diaConSuHorario(uno.nombre, rangoDelDia(ventanas, uno.dia))}
              accessibilityState={{ selected: elegido }}
              onPress={() => alElegirDia(uno.dia)}
              testID={`dia-${uno.dia}`}
              style={[estilos.dia, conServicio && estilos.diaConServicio, elegido && estilos.diaElegido]}
            >
              <Text
                style={[
                  estilos.textoDelDia,
                  elegido && estilos.textoDelDiaElegido,
                  letra('cuerpo', elegido ? 'semifuerte' : 'regular'),
                ]}
              >
                {uno.nombre.slice(0, 3)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Interruptor
        etiqueta={`${TEXTOS.hayRecoleccion}: ${nombreDelDia(dia).toLocaleLowerCase('es')}`}
        valor={rango !== null}
        alCambiar={(hay) => ponerRango(hay ? RANGO_AL_ABRIR_UN_DIA : null)}
      />
      {rango ? (
        <>
          {rango.continuo ? null : (
            <Parrafo alineacion="inicio">{horasSeparadas(tramosDelDia(ventanas, dia))}</Parrafo>
          )}
          <View style={estilos.rango}>
            <View style={estilos.crece}>
              <Selector
                nombre="desde"
                etiqueta={TEXTOS.desde}
                valor={rango.desde}
                marcador={TEXTOS.desde}
                etiquetaDeLaBusqueda={TEXTOS.buscarHora}
                opciones={HORAS_DE_INICIO.map((hora) => ({ clave: hora, texto: hora }))}
                elegida={rango.desde}
                // Si el nuevo inicio no deja una hora antes del fin, el fin se corre una hora después de él.
                alElegir={({ clave }) =>
                  ponerRango({
                    desde: clave,
                    hasta: clave < rango.hasta ? rango.hasta : HORAS_DE_FIN[HORAS_DE_INICIO.indexOf(clave)],
                  })
                }
              />
            </View>
            <View style={estilos.crece}>
              <Selector
                nombre="hasta"
                etiqueta={TEXTOS.hasta}
                valor={rango.hasta}
                marcador={TEXTOS.hasta}
                etiquetaDeLaBusqueda={TEXTOS.buscarHora}
                opciones={HORAS_DE_FIN.filter((hora) => hora > rango.desde).map((hora) => ({ clave: hora, texto: hora }))}
                elegida={rango.hasta}
                alElegir={({ clave }) => ponerRango({ desde: rango.desde, hasta: clave })}
              />
            </View>
          </View>
          <Boton variante="secundario" onPress={() => alCambiar((anteriores) => copiarATodosLosDias(anteriores, dia))}>
            {TEXTOS.copiarATodosLosDias}
          </Boton>
        </>
      ) : null}
    </>
  );
}

// Las horas de un día, en sus tramos seguidos: "de 10:00 a 12:00 y de 16:00 a 18:00".
function tramosDelDia(ventanas: readonly string[], dia: number): string {
  const tramos: { desde: string; hasta: string }[] = [];
  for (const hora of HORAS_DE_INICIO) {
    if (!ventanas.includes(`${dia}-${hora}`)) {
      continue;
    }
    const fin = HORAS_DE_FIN[HORAS_DE_INICIO.indexOf(hora)];
    const ultimo = tramos[tramos.length - 1];
    if (ultimo && ultimo.hasta === hora) {
      ultimo.hasta = fin;
    } else {
      tramos.push({ desde: hora, hasta: fin });
    }
  }
  return tramos.map(({ desde, hasta }) => `de ${desde} a ${hasta}`).join(' y ');
}

// El aviso de una sección, al final de ella: lo que no es de un solo campo. Sin texto, no ocupa lugar.
function AvisoDeLaSeccion({ testID, texto }: { testID?: string; texto?: string }) {
  return (
    <View testID={testID}>
      {texto ? (
        <Text role="alert" accessibilityLiveRegion="polite" style={[estilos.aviso, letra('cuerpo', 'regular')]}>
          {texto}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  formulario: {
    gap: espaciado[4],
  },
  // Cada parte del formulario en su tarjeta (base-E16).
  seccion: {
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
  },
  servicio: {
    gap: espaciado[2],
  },
  foto: {
    width: '100%',
    aspectRatio: PROPORCION_DE_LA_FOTO,
    borderRadius: radio.mayor,
    backgroundColor: color.semantico.superficie_hundida,
  },
  fotoDeLaLista: {
    gap: espaciado[2],
  },
  // "Mover antes" y "Quitar", lado a lado, debajo de cada foto.
  accionesDeLaFoto: {
    flexDirection: 'row',
    gap: espaciado[2],
  },
  accionDeLaFoto: {
    flex: 1,
  },
  subtitulo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
  aviso: {
    color: color.estado.error,
    fontSize: tipografia.escala.cuerpo,
  },
  // Los siete días en una fila, cada uno del mismo ancho y con el área táctil mínima de alto.
  // Ocupan casi todo el ancho de la tarjeta, para que cada uno se toque sin apuntar.
  dias: {
    flexDirection: 'row',
    gap: espaciado[1],
    marginHorizontal: -espaciado[3],
  },
  dia: {
    flex: 1,
    minHeight: accesibilidad.area_tactil_minima_dp,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: grosor.control,
    borderColor: color.semantico.borde,
    borderRadius: radio.mayor,
    backgroundColor: color.semantico.superficie,
  },
  // Un día con recolección lleva el borde más marcado; el elegido, el color de acción.
  diaConServicio: {
    borderColor: color.semantico.accion,
  },
  diaElegido: {
    borderColor: color.semantico.accion,
    backgroundColor: color.semantico.accion,
  },
  textoDelDia: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
  textoDelDiaElegido: {
    color: color.semantico.accion_texto,
  },
  rango: {
    flexDirection: 'row',
    gap: espaciado[3],
  },
  crece: {
    flex: 1,
  },
});
