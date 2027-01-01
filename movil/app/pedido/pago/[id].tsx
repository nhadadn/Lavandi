// El pago del pedido (openspec/changes/pago, pago-E02; NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #10). La
// abren el resumen, con el id_publico del pedido que el servidor creó al aceptarlo, en el estado previo al pago
// (confirmacion-E07; C-188, ADR-0021), y "Mis pedidos" o el detalle de un pedido que espera su pago (pago-E31).
//
// - Dice cuánto se paga: el precio estimado del pedido, el monto de su cobro, con los kilos y el servicio de donde sale y
//   que no incluye el envío (pago-E32; C-296). Lo pide al servidor (GET /api/pedidos/{id}); si no llega, la pantalla
//   sigue y se puede pagar igual: el monto lo pone el servidor, nunca la app. Y cuándo se paga: ahora; después la
//   lavandería acepta el pedido y se recolecta en el horario elegido (C-299).
// - Dice dónde se paga: en la página segura de la pasarela, que se abre aquí mismo, con tarjeta u OXXO. Ninguna pantalla
//   de la app tiene campos de tarjeta (SEG-4; ADR-0024 y la adenda del 2026-11-22 de ADR-0010).
// - "Pagar" pide el checkout al servidor, solo con el pedido, y lo abre en la vista de navegador del sistema, sin salir
//   de la app (src/pago/checkout.ts). Al volver, la app pasa a la espera "Procesando pago", que consulta el cobro hasta
//   que el servidor lo da por pagado o rechazado, o dice que el pago no se completó o que la ficha de OXXO espera el
//   pago (pago-E08 y pago-E33). Volver no confirma nada (pago-E07).
// - Si el servidor informa que el intento se rechazó, la espera vuelve aquí y la pantalla lo dice; "Pagar" pide otra vez
//   el checkout, del mismo cobro (pago-E04).
// - Si el servidor no da el checkout, su mensaje (409, 422, 503) y el botón para intentar de nuevo; sin conexión o con el
//   servidor caído, sin escenario propio, los mensajes generales de la app (pago-E30).
//
// Del mock A10 no entran la tarjeta guardada (DD-055) ni el nombre de la pasarela. El efectivo en OXXO se elige en la
// página de pago, no aquí (ADR-0024).
import { useLocalSearchParams } from 'expo-router';

import { useRegresar } from '../../../src/navegacion/regresar';
import { INTENTO_RECHAZADO } from '../../../src/pago/rutas';
import { TEXTOS_DEL_PAGO } from '../../../src/pago/textos';
import { usePagoDelPedido } from '../../../src/pago/usePagoDelPedido';
import { montoEnTexto } from '../../../src/pedido/kilos';
import { RenglonDeMonto } from '../../../src/pedido/ResumenDelPedido';
import { RUTA_DEL_RESUMEN } from '../../../src/pedido/rutas';
import { notaDelPrecioEstimado, TEXTOS_DE_LAS_PRENDAS } from '../../../src/pedido/textos';
import { usePedido } from '../../../src/pedido/usePedido';
import { Boton } from '../../../src/piezas/Boton';
import { Grupo } from '../../../src/piezas/Grupo';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { Titulo } from '../../../src/piezas/Titulo';

export default function Pago() {
  const { id, intento } = useLocalSearchParams<{ id: string; intento?: string }>();
  const regresar = useRegresar(RUTA_DEL_RESUMEN);
  const pedido = usePedido(id);
  const monto = pedido.fase === 'listo' ? montoEnTexto(pedido.pedido.monto_estimado) : null;
  // Después de un intento rechazado, la espera abre esta pantalla para decirlo (pago-E04 y pago-E08).
  const { pagar, ocupado, mensaje } = usePagoDelPedido(
    id,
    intento === INTENTO_RECHAZADO ? TEXTOS_DEL_PAGO.rechazado : undefined,
  );

  return (
    <Pantalla
      desplazable
      encabezado={{ titulo: TEXTOS_DEL_PAGO.encabezado, alRegresar: regresar }}
      acciones={
        <>
          <MensajeDeError texto={mensaje} />
          <Boton ocupado={ocupado} onPress={() => void pagar()}>
            {TEXTOS_DEL_PAGO.pagar}
          </Boton>
        </>
      }
    >
      <Titulo alineacion="inicio">{TEXTOS_DEL_PAGO.titulo}</Titulo>
      <Grupo testID="lo-que-pagas">
        {pedido.fase === 'listo' && monto ? (
          <RenglonDeMonto
            testID="total-a-pagar"
            etiqueta={TEXTOS_DEL_PAGO.totalAPagar}
            cifra={monto}
            nota={notaDelPrecioEstimado(pedido.pedido)}
          />
        ) : null}
        {/* Cuándo se paga, sin ambigüedad (C-299): ahora, antes de que la lavandería acepte y se recolecte. */}
        <Parrafo alineacion="inicio">{TEXTOS_DE_LAS_PRENDAS.cuandoPagas}</Parrafo>
      </Grupo>
      <Parrafo alineacion="inicio">{TEXTOS_DEL_PAGO.dondeSePaga}</Parrafo>
      <Parrafo alineacion="inicio">{TEXTOS_DEL_PAGO.sinDatosDeTarjeta}</Parrafo>
    </Pantalla>
  );
}
