// "Reembolsos por atender" en la app de la administración (pago-E27; tarea 6.4 de openspec/changes/pago/tasks.md): los
// reembolsos que la pasarela no hizo, los mismos de la página del panel, con las mismas dos acciones
// (servidor/app/Http/Controllers/Api/Administracion/ReembolsosController.php):
//
// - "Marcar como resuelto": abre el campo "Cómo se devolvió" y, con la nota, lo resuelve; sin nota no se manda. El
//   reembolso sale de la lista. Si el servidor dice que ya no espera (409), su mensaje y la lista otra vez.
// - "Reintentar en la pasarela", solo en el que se quedó sin respuesta: si la pasarela lo hizo, sale de la lista; si
//   sigue sin responder, se queda, con el aviso.
//
// Se llega desde el renglón "Reembolsos por atender" del tablero. La lista se pide al abrir y con "Intentar de nuevo";
// del más antiguo al más nuevo, como la da el servidor. La app no calcula ningún monto.
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  useApiDeLaAdministracion,
  type FallaDeLaAdministracion,
  type ResultadoDeLaAdministracion,
} from '../../src/administracion/api';
import { mensajeDeLaAdministracion } from '../../src/administracion/lavanderias/textos';
import {
  consultarReembolsos,
  reintentarReembolso,
  resolverReembolso,
  type ReembolsoPorAtender,
} from '../../src/administracion/reembolsos/api';
import {
  montoYMetodo,
  pedidoYPlaza,
  RAZONES_DE_LOS_REEMBOLSOS,
  TEXTOS_DE_LOS_REEMBOLSOS as TEXTOS,
} from '../../src/administracion/reembolsos/textos';
import { RUTA_DEL_INICIO_DE_LA_ADMINISTRACION } from '../../src/administracion/rutas';
import { useRegresar } from '../../src/navegacion/regresar';
import { Boton } from '../../src/piezas/Boton';
import { CampoDeTexto } from '../../src/piezas/CampoDeTexto';
import { MensajeDeError } from '../../src/piezas/MensajeDeError';
import { Pantalla } from '../../src/piezas/Pantalla';
import { Parrafo } from '../../src/piezas/Parrafo';
import { letra } from '../../src/tema/letra';
import { TARJETA } from '../../src/piezas/tarjeta';
import { color, espaciado, tipografia } from '../../src/tema/theme';

export default function Reembolsos() {
  const regresar = useRegresar(RUTA_DEL_INICIO_DE_LA_ADMINISTRACION);
  const pedir = useApiDeLaAdministracion();
  const [reembolsos, setReembolsos] = useState<ReembolsoPorAtender[] | null>(null);
  const [falla, setFalla] = useState<FallaDeLaAdministracion | null>(null);
  const [aviso, setAviso] = useState<string | undefined>();

  /** Pinta lo que llegó: la lista, o por qué no llegó. Con un 401, la sesión ya se cerró y no hay nada que pintar. */
  const pintar = useCallback((resultado: ResultadoDeLaAdministracion<ReembolsoPorAtender[]>) => {
    if (resultado.ok) {
      setFalla(null);
      setReembolsos(resultado.datos);
    } else if (resultado.motivo !== 'sin-sesion') {
      setFalla(resultado);
    }
  }, []);

  const consultar = useCallback(async () => pintar(await consultarReembolsos(pedir)), [pedir, pintar]);

  // Al abrir. Lo que llega después de dejar la pantalla ya no se pinta.
  useEffect(() => {
    let vigente = true;
    void consultarReembolsos(pedir).then((resultado) => {
      if (vigente) {
        pintar(resultado);
      }
    });
    return () => {
      vigente = false;
    };
  }, [pedir, pintar]);

  /** El reembolso ya atendido sale de la lista; el que sigue esperando se queda como quedó. */
  function alAtender(reembolso: ReembolsoPorAtender, mensaje: string) {
    setAviso(mensaje);
    setReembolsos((antes) =>
      (antes ?? []).flatMap((fila) =>
        fila.id_publico !== reembolso.id_publico ? [fila] : reembolso.razon === null ? [] : [reembolso],
      ),
    );
  }

  /** El servidor dijo que ya no se puede: su mensaje y la lista otra vez. */
  function alNoPoder(mensaje: string) {
    setAviso(mensaje);
    void consultar();
  }

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS.titulo, alRegresar: regresar }}>
      <Parrafo alineacion="inicio">{TEXTOS.instrucciones}</Parrafo>
      {aviso ? (
        <Text role="status" style={[estilos.aviso, letra('cuerpo', 'fuerte')]} testID="aviso-de-reembolsos">
          {aviso}
        </Text>
      ) : null}
      <ElContenido
        falla={falla}
        reembolsos={reembolsos}
        alIntentarDeNuevo={() => void consultar()}
        alAtender={alAtender}
        alNoPoder={alNoPoder}
      />
    </Pantalla>
  );
}

interface PropiedadesDelContenido extends Pick<PropiedadesDeLaTarjeta, 'alAtender' | 'alNoPoder'> {
  falla: FallaDeLaAdministracion | null;
  reembolsos: ReembolsoPorAtender[] | null;
  alIntentarDeNuevo: () => void;
}

/** Lo que va bajo las instrucciones: por qué no llegó la lista, que se está revisando, que no hay, o los reembolsos. */
function ElContenido({ falla, reembolsos, alIntentarDeNuevo, alAtender, alNoPoder }: PropiedadesDelContenido) {
  if (falla) {
    return (
      <View style={estilos.grupo}>
        <MensajeDeError texto={mensajeDeLaAdministracion(falla)} />
        <Boton variante="secundario" onPress={alIntentarDeNuevo}>
          {TEXTOS.intentarDeNuevo}
        </Boton>
      </View>
    );
  }
  if (reembolsos === null) {
    return <Parrafo alineacion="inicio">{TEXTOS.cargando}</Parrafo>;
  }
  if (reembolsos.length === 0) {
    return <Parrafo alineacion="inicio">{TEXTOS.sinReembolsos}</Parrafo>;
  }
  return reembolsos.map((reembolso) => (
    <TarjetaDelReembolso key={reembolso.id_publico} reembolso={reembolso} alAtender={alAtender} alNoPoder={alNoPoder} />
  ));
}

interface PropiedadesDeLaTarjeta {
  reembolso: ReembolsoPorAtender;
  alAtender: (reembolso: ReembolsoPorAtender, mensaje: string) => void;
  alNoPoder: (mensaje: string) => void;
}

/**
 * Lo que se hace con una falla de una acción: si el reembolso ya no está o ya no espera (404 o 409), el mensaje del
 * servidor y la lista otra vez; con un 401 nada, porque la sesión ya se cerró; si no, el mensaje junto a la tarjeta, el
 * del campo si el servidor rechazó la nota (422).
 */
function atenderLaFalla(
  falla: FallaDeLaAdministracion,
  decir: (mensaje: string) => void,
  alNoPoder: (mensaje: string) => void,
): void {
  if (falla.motivo === 'conflicto' || falla.motivo === 'no-existe') {
    alNoPoder(mensajeDeLaAdministracion(falla));
  } else if (falla.motivo === 'invalido') {
    decir(falla.errores.nota?.[0] ?? falla.mensaje);
  } else if (falla.motivo !== 'sin-sesion') {
    decir(mensajeDeLaAdministracion(falla));
  }
}

function TarjetaDelReembolso({ reembolso, alAtender, alNoPoder }: PropiedadesDeLaTarjeta) {
  const pedir = useApiDeLaAdministracion();
  const [resolviendo, setResolviendo] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [ocupado, setOcupado] = useState(false);
  const titulo = pedidoYPlaza(reembolso.pedido.folio, reembolso.plaza.nombre);

  async function reintentar() {
    if (ocupado) {
      return;
    }
    setOcupado(true);
    setError(undefined);
    const resultado = await reintentarReembolso(pedir, reembolso.id_publico);
    setOcupado(false);
    if (resultado.ok) {
      alAtender(resultado.datos, resultado.datos.razon === null ? TEXTOS.laPasarelaLoHizo : TEXTOS.sigueSinResponder);
    } else {
      atenderLaFalla(resultado, setError, alNoPoder);
    }
  }

  return (
    <View style={estilos.tarjeta} testID={`reembolso-${reembolso.id_publico}`}>
      <Text accessibilityRole="header" style={[estilos.titulo, letra('cuerpo', 'fuerte')]}>
        {titulo}
      </Text>
      <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{montoYMetodo(reembolso.monto, reembolso.metodo)}</Text>
      {reembolso.razon ? (
        <Text style={[estilos.razon, letra('cuerpo', 'fuerte')]}>{RAZONES_DE_LOS_REEMBOLSOS[reembolso.razon]}</Text>
      ) : null}
      {reembolso.motivo ? <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{reembolso.motivo}</Text> : null}
      {resolviendo ? (
        <NotaDeLaResolucion
          reembolso={reembolso}
          titulo={titulo}
          alAtender={alAtender}
          alNoPoder={alNoPoder}
          alCancelar={() => setResolviendo(false)}
        />
      ) : (
        <View style={estilos.grupo}>
          <MensajeDeError texto={error} />
          <Boton
            variante="secundario"
            onPress={() => setResolviendo(true)}
            paraLeer={`${TEXTOS.marcarComoResuelto}: ${titulo}`}
          >
            {TEXTOS.marcarComoResuelto}
          </Boton>
          {reembolso.razon === 'sin_respuesta' ? (
            <Boton
              variante="secundario"
              onPress={() => void reintentar()}
              ocupado={ocupado}
              paraLeer={`${TEXTOS.reintentar}: ${titulo}`}
            >
              {TEXTOS.reintentar}
            </Boton>
          ) : null}
        </View>
      )}
    </View>
  );
}

interface PropiedadesDeLaNota extends PropiedadesDeLaTarjeta {
  titulo: string;
  alCancelar: () => void;
}

/** "Cómo se devolvió", con "Guardar" y "Cancelar": sin nota no se manda nada (pago-E27). */
function NotaDeLaResolucion({ reembolso, titulo, alAtender, alNoPoder, alCancelar }: PropiedadesDeLaNota) {
  const pedir = useApiDeLaAdministracion();
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [ocupado, setOcupado] = useState(false);

  async function guardar() {
    if (ocupado) {
      return;
    }
    if (nota.trim() === '') {
      setError(TEXTOS.sinNota);
      return;
    }
    setOcupado(true);
    setError(undefined);
    const resultado = await resolverReembolso(pedir, reembolso.id_publico, nota.trim());
    setOcupado(false);
    if (resultado.ok) {
      alAtender(resultado.datos, TEXTOS.resuelto);
    } else {
      atenderLaFalla(resultado, setError, alNoPoder);
    }
  }

  return (
    <View style={estilos.grupo}>
      <CampoDeTexto
        nombre={`nota-${reembolso.id_publico}`}
        etiqueta={TEXTOS.comoSeDevolvio}
        valor={nota}
        alCambiar={setNota}
        multilinea
        error={error}
      />
      <Parrafo alineacion="inicio">{TEXTOS.ayudaDeLaNota}</Parrafo>
      <Boton onPress={() => void guardar()} ocupado={ocupado} paraLeer={`${TEXTOS.guardar}: ${titulo}`}>
        {TEXTOS.guardar}
      </Boton>
      <Boton variante="secundario" onPress={alCancelar}>
        {TEXTOS.cancelar}
      </Boton>
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    gap: espaciado[3],
  },
  tarjeta: {
    gap: espaciado[2],
    padding: espaciado[4],
    ...TARJETA,
  },
  titulo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
  },
  texto: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  razon: {
    color: color.estado.atencion,
    fontSize: tipografia.escala.cuerpo,
  },
  aviso: {
    color: color.estado.informacion,
    fontSize: tipografia.escala.cuerpo,
  },
});
