// "Métodos de pago" de "Mi perfil" (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #15; C-198; DD-055, lectura
// provisional de Claude, que sigue abierta; adenda del 2026-12-15 de ADR-0024, la de los métodos de pago).
//
// - Las tarjetas que la persona guardó en la pasarela, con su marca, sus últimos cuatro y su vencimiento, que el servidor
//   le pide a la pasarela (perfil-usuario-E07). Sin ninguna, el estado vacío dice cómo guardar una.
// - "Quitar" pide confirmación con el diálogo del sistema, como "Eliminar mi cuenta", y solo entonces la quita; la lista
//   ya no la trae (perfil-usuario-E18). Si ya no estaba, se quita de la lista igual.
// - "Agregar tarjeta" abre la página de la pasarela dentro de la app, como el pago (src/pago/checkout.ts): la tarjeta se
//   escribe ahí, nunca en una pantalla de la app. Al volver, la lista se vuelve a pedir (perfil-usuario-E19).
// - El efectivo en OXXO no se guarda: la sección lo dice.
//
// No depende del perfil: se ve aunque no llegue. Si la lista no llega, "Intentar de nuevo" (UX-02).
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { MENSAJES } from '../acceso/mensajes';
import { mensajeDeLaFalla } from '../cercanas/textos';
import type { Falla } from '../configuracion/api';
import { useReintento } from '../configuracion/reintento';
import { abrirCheckout } from '../pago/checkout';
import { Boton } from '../piezas/Boton';
import { DialogoDeLaApp } from '../piezas/dialogoDeLaApp';
import { FallaConReintento } from '../piezas/FallaConReintento';
import { MensajeDeError } from '../piezas/MensajeDeError';
import { TituloDeSeccion } from '../piezas/TituloDeSeccion';
import { useSesion } from '../sesion/ProveedorDeSesion';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import { consultarTarjetas, pedirCheckoutDeTarjeta, quitarTarjeta, type TarjetaGuardada } from './api';
import {
  nombreDeLaTarjeta,
  TEXTOS_DEL_PERFIL_DE_USUARIO as TEXTOS,
  textoDeQuitar,
  vencimientoDeLaTarjeta,
} from './textos';

/** cargando: se pide al servidor; listas: llegaron; error: no llegaron. */
type EstadoDeLasTarjetas =
  | { fase: 'cargando' }
  | { fase: 'listas'; tarjetas: TarjetaGuardada[] }
  | { fase: 'error'; falla: Falla };

export function MetodosDePago() {
  const { token } = useSesion();
  const [estado, setEstado] = useState<EstadoDeLasTarjetas>({ fase: 'cargando' });
  const { intento, reintentar } = useReintento();
  const [quitando, setQuitando] = useState<string | null>(null);
  const [agregando, setAgregando] = useState(false);
  const [mensaje, setMensaje] = useState<string | undefined>(undefined);
  const [quitada, setQuitada] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }
    let vigente = true;
    consultarTarjetas(token).then((resultado) => {
      if (vigente) {
        setEstado(resultado.ok ? { fase: 'listas', tarjetas: resultado.datos } : { fase: 'error', falla: resultado });
      }
    });
    return () => {
      vigente = false;
    };
  }, [token, intento]);

  function volverAPedir() {
    setEstado({ fase: 'cargando' });
    reintentar();
  }

  function pedirConfirmacion(tarjeta: TarjetaGuardada) {
    DialogoDeLaApp.alert(TEXTOS.confirmarQuitar, textoDeQuitar(tarjeta), [
      { text: TEXTOS.cancelar, style: 'cancel' },
      { text: TEXTOS.quitar, style: 'destructive', onPress: () => void quitar(tarjeta) },
    ]);
  }

  async function quitar(tarjeta: TarjetaGuardada) {
    if (!token) {
      return;
    }
    setQuitando(tarjeta.id);
    setMensaje(undefined);
    setQuitada(false);
    const resultado = await quitarTarjeta(token, tarjeta.id);
    setQuitando(null);
    // Si ya no estaba (404), para la persona es lo mismo: ya no está guardada.
    if (!resultado.ok && resultado.motivo !== 'no-encontrada') {
      setMensaje(mensajeDeLaAccion(resultado));
      return;
    }
    setEstado((anterior) =>
      anterior.fase === 'listas'
        ? { fase: 'listas', tarjetas: anterior.tarjetas.filter(({ id }) => id !== tarjeta.id) }
        : anterior,
    );
    setQuitada(true);
  }

  async function agregar() {
    if (!token) {
      return;
    }
    setAgregando(true);
    setMensaje(undefined);
    setQuitada(false);
    const resultado = await pedirCheckoutDeTarjeta(token);
    if (!resultado.ok) {
      setAgregando(false);
      setMensaje(mensajeDeLaAccion(resultado));
      return;
    }
    try {
      await abrirCheckout(resultado.datos);
    } catch {
      setAgregando(false);
      setMensaje(TEXTOS.noSeAbrioLaPasarela);
      return;
    }
    setAgregando(false);
    // Regresar no dice si se guardó: lo dice la lista que da el servidor.
    volverAPedir();
  }

  return (
    <View style={estilos.seccion} testID="metodos-de-pago">
      <TituloDeSeccion>{TEXTOS.metodosDePago}</TituloDeSeccion>
      <TarjetasGuardadas
        estado={estado}
        quitando={quitando}
        alQuitar={pedirConfirmacion}
        alReintentar={volverAPedir}
      />
      {quitada ? (
        <Text accessibilityLiveRegion="polite" style={[estilos.confirmacion, letra('cuerpo', 'regular')]}>
          {TEXTOS.tarjetaQuitada}
        </Text>
      ) : null}
      <MensajeDeError texto={mensaje} />
      <Boton variante="secundario" ocupado={agregando} onPress={agregar}>
        {TEXTOS.agregarTarjeta}
      </Boton>
      <Text style={[estilos.ayuda, letra('cuerpo', 'regular')]}>{TEXTOS.dondeSeGuardan}</Text>
      <Text style={[estilos.ayuda, letra('cuerpo', 'regular')]} testID="oxxo-no-se-guarda">
        {TEXTOS.oxxoNoSeGuarda}
      </Text>
    </View>
  );
}

interface PropiedadesDeLaLista {
  estado: EstadoDeLasTarjetas;
  /** La tarjeta que se está quitando, si hay una. */
  quitando: string | null;
  alQuitar: (tarjeta: TarjetaGuardada) => void;
  alReintentar: () => void;
}

// La lista según su fase: cargando, sin llegar (con "Intentar de nuevo"), vacía o con sus tarjetas, una por renglón.
function TarjetasGuardadas({ estado, quitando, alQuitar, alReintentar }: PropiedadesDeLaLista) {
  if (estado.fase === 'cargando') {
    return (
      <View style={estilos.fila}>
        <ActivityIndicator color={color.semantico.accion} />
        <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargandoTarjetas}</Text>
      </View>
    );
  }
  if (estado.fase === 'error') {
    return (
      <FallaConReintento
        texto={mensajeDeLaFalla(estado.falla)}
        alReintentar={alReintentar}
        testID="metodos-de-pago-falla"
      />
    );
  }
  if (estado.tarjetas.length === 0) {
    return (
      <Text style={[estilos.suave, letra('cuerpo', 'regular')]} testID="sin-tarjetas">
        {TEXTOS.sinTarjetas}
      </Text>
    );
  }
  return (
    <View style={estilos.tarjeta}>
      {estado.tarjetas.map((tarjeta, indice) => (
        <View
          key={tarjeta.id}
          testID={`tarjeta-${tarjeta.id}`}
          style={[estilos.renglon, indice === 0 ? null : estilos.siguiente]}
        >
          <View style={estilos.datos}>
            <Text style={[estilos.titulo, letra('cuerpo', 'semifuerte')]}>{nombreDeLaTarjeta(tarjeta)}</Text>
            <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{vencimientoDeLaTarjeta(tarjeta)}</Text>
          </View>
          <Boton
            variante="secundario"
            ocupado={quitando === tarjeta.id}
            onPress={() => alQuitar(tarjeta)}
            paraLeer={`${TEXTOS.quitar} ${nombreDeLaTarjeta(tarjeta)}`}
          >
            {TEXTOS.quitar}
          </Boton>
        </View>
      ))}
    </View>
  );
}

// Sin conexión o con el servidor caído (también sin pasarela, 503), sin escenario propio: los mensajes generales.
function mensajeDeLaAccion(falla: Falla): string {
  return falla.motivo === 'sin-conexion' ? MENSAJES.sinConexion : MENSAJES.servidor;
}

const estilos = StyleSheet.create({
  seccion: {
    gap: espaciado[3],
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  tarjeta: {
    ...TARJETA,
  },
  renglon: {
    gap: espaciado[2],
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[3],
  },
  siguiente: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.semantico.borde,
  },
  datos: {
    gap: espaciado[1],
  },
  titulo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  confirmacion: {
    color: color.estado.exito,
    fontSize: tipografia.escala.menor,
  },
  ayuda: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
});
