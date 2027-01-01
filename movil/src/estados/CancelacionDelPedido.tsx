// La cancelación del pedido por su dueño, en el detalle del pedido, debajo del seguimiento (estados-E20, E31 y E32;
// C-259 y C-289, que cierran DD-016). Lo que se ve lo decide el servidor en el pedido que da, con su hora: la app no
// calcula el límite.
//
// - Si se puede cancelar: "Cancelar pedido". Pide confirmarlo con la regla en palabras llanas (hasta qué hora y cómo se
//   devuelve el pago), con el diálogo del sistema (src/piezas/confirmar.ts), y solo con "Sí, cancelar" manda
//   POST /api/pedidos/{id_publico}/cancelar. El pedido que devuelve el servidor, ya cancelado, se pinta de inmediato. Si
//   el servidor ya no lo cancela (409), su mensaje y el pedido otra vez; sin conexión o con el servidor caído, los
//   mensajes generales de la app. Mientras se envía, el botón no se puede volver a tocar.
// - Si ya pasó la hora (motivo fuera_de_plazo): no hay botón. Dice hasta qué hora se podía y lleva a Ayuda, con el
//   pedido, para hablar con soporte (estados-E32). Es la lectura más prudente de C-259, por confirmar con Arthur.
// - Si el pedido está cancelado: "Pedido cancelado" y cómo va la devolución de su pago (pago-E16 y pago-E24). Si la
//   devolución no es automática (efectivo, mientras soporte no la hace) o falló, también lleva a Ayuda.
// - En cualquier otro estado, como uno ya recolectado, nada.
//
// El botón es el secundario, con borde: cancelar no es la acción principal de la pantalla. Colores y medidas de theme.ts
// (ADR-0013).
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MENSAJES } from '../acceso/mensajes';
import { rutaDeAyuda } from '../perfil-usuario/rutas';
import { Boton } from '../piezas/Boton';
import { confirmar } from '../piezas/confirmar';
import { Enlace } from '../piezas/Enlace';
import { MensajeDeError } from '../piezas/MensajeDeError';
import { useSesion } from '../sesion/ProveedorDeSesion';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import { CANCELADO, cancelarPedido, type FallaAlCancelar, type PedidoEnSeguimiento } from './api';
import {
  comoVaLaDevolucion,
  laDevolucionPideAyuda,
  reglaDeLaCancelacion,
  TEXTOS_DE_LA_CANCELACION as TEXTOS,
  yaPasoLaHora,
} from './textos';

interface Propiedades {
  pedido: PedidoEnSeguimiento;
  /** El pedido como lo devolvió la cancelación, para pintarlo sin esperar a la siguiente consulta. */
  alCancelar: (pedido: PedidoEnSeguimiento) => void;
  /** Consulta el pedido otra vez, cuando el servidor ya no lo canceló. */
  alNoPoder: () => void;
}

export function CancelacionDelPedido({ pedido, alCancelar, alNoPoder }: Propiedades) {
  const router = useRouter();
  const { token } = useSesion();
  // Se marca antes de mandar, sin esperar a que se vuelva a pintar: dos toques seguidos mandan una sola petición.
  const enviando = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<string | undefined>();
  const { cancelacion, reembolso } = pedido;
  const abrirAyuda = () => router.push(rutaDeAyuda({ id_publico: pedido.id_publico, folio: pedido.folio ?? undefined }));

  async function cancelar() {
    if (enviando.current || !token) {
      return;
    }
    enviando.current = true;
    setOcupado(true);
    setMensaje(undefined);
    const resultado = await cancelarPedido(token, pedido.id_publico);
    enviando.current = false;
    setOcupado(false);
    if (resultado.ok) {
      alCancelar(resultado.datos);
      return;
    }
    setMensaje(mensajeAlCancelar(resultado));
    if (resultado.motivo === 'no-se-puede') {
      alNoPoder();
    }
  }

  if (pedido.estado.codigo === CANCELADO) {
    const conAyuda = reembolso !== null && laDevolucionPideAyuda(reembolso);
    return (
      <View style={estilos.tarjeta} testID="pedido-cancelado">
        <Text accessibilityRole="header" style={[estilos.titulo, letra('titulares', 'fuerte')]}>
          {TEXTOS.pedidoCancelado}
        </Text>
        {reembolso ? (
          <Text style={[estilos.texto, letra('cuerpo', 'regular')]} testID="devolucion">
            {comoVaLaDevolucion(reembolso.estado, reembolso.monto, reembolso.metodo)}
          </Text>
        ) : null}
        {conAyuda ? <Enlace texto={TEXTOS.irAAyuda} alTocar={abrirAyuda} alinear="inicio" /> : null}
      </View>
    );
  }

  if (cancelacion?.se_puede) {
    return (
      <View style={estilos.accion} testID="cancelar-pedido">
        <MensajeDeError texto={mensaje} />
        <Boton
          variante="secundario"
          ocupado={ocupado}
          onPress={() =>
            confirmar({
              titulo: TEXTOS.pregunta,
              texto: reglaDeLaCancelacion(cancelacion.dia_limite, cancelacion.hora_limite),
              accion: TEXTOS.siCancelar,
              cancelar: TEXTOS.conservarlo,
              destructiva: true,
              alConfirmar: () => {
                // La petición sigue sola; mientras tanto el botón queda ocupado.
                cancelar();
              },
            })
          }
        >
          {TEXTOS.cancelarPedido}
        </Boton>
      </View>
    );
  }

  if (cancelacion?.motivo === 'fuera_de_plazo') {
    return (
      <View style={estilos.tarjeta} testID="cancelacion-fuera-de-plazo">
        <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{yaPasoLaHora(cancelacion.hora_limite)}</Text>
        <Enlace texto={TEXTOS.irAAyuda} alTocar={abrirAyuda} alinear="inicio" />
      </View>
    );
  }

  // Después de un 409, el mensaje se queda aunque el pedido ya no ofrezca cancelar.
  return mensaje ? <MensajeDeError texto={mensaje} /> : null;
}

/** El mensaje de una cancelación que no se hizo: el del servidor si dice por qué, o los generales de la app. */
function mensajeAlCancelar(falla: FallaAlCancelar): string {
  switch (falla.motivo) {
    case 'no-se-puede':
      return falla.mensaje;
    case 'no-encontrado':
      return TEXTOS.noEncontrado;
    case 'sin-conexion':
      return MENSAJES.sinConexion;
    default:
      return MENSAJES.servidor;
  }
}

const estilos = StyleSheet.create({
  accion: {
    gap: espaciado[3],
  },
  tarjeta: {
    gap: espaciado[3],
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
    lineHeight: tipografia.escala.cuerpo * tipografia.interlineado.normal,
  },
});
