// En el detalle de un pedido que espera su pago (pago-E31): que espera su pago y que sin pago no se recolecta (C-188), su
// precio estimado con "No incluye el envío." (C-296) y "Pagar $99.00", que abre la pantalla de pago del pedido, la misma
// del resumen. Si ya no se puede pagar, dice por qué en lugar del botón. Un pedido por pagar no se cancela
// (estados-E30): aquí no hay botón para eso.
//
// No es uno de los seis componentes del design system: se arma con los tokens (ADR-0013) y el renglón del monto del
// resumen (src/pedido/ResumenDelPedido.tsx).
import { StyleSheet, Text, View } from 'react-native';

import { montoEnTexto } from '../pedido/kilos';
import { RenglonDeMonto } from '../pedido/ResumenDelPedido';
import { Boton } from '../piezas/Boton';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import { pagarEnTexto, sinPagoEnTexto, TEXTOS_POR_PAGAR, type PagoPorHacer } from './porPagar';

interface Propiedades {
  pago: PagoPorHacer;
  alPagar: () => void;
}

export function PorPagarDelPedido({ pago, alPagar }: Propiedades) {
  const monto = montoEnTexto(pago.monto);
  const sinPago = sinPagoEnTexto(pago);
  return (
    <View style={estilos.tarjeta} testID="por-pagar">
      <Text style={[estilos.titulo, letra('titulares', 'fuerte')]}>{TEXTOS_POR_PAGAR.esperaSuPago}</Text>
      <Text style={[estilos.texto, letra('cuerpo', 'regular')]}>{TEXTOS_POR_PAGAR.sinPagoNoSeRecolecta}</Text>
      {monto ? (
        <RenglonDeMonto
          testID="por-pagar-monto"
          etiqueta={TEXTOS_POR_PAGAR.precioEstimado}
          cifra={monto}
          nota={TEXTOS_POR_PAGAR.noIncluyeElEnvio}
        />
      ) : null}
      {sinPago ? (
        <Text style={[estilos.aviso, letra('cuerpo', 'semifuerte')]}>{sinPago}</Text>
      ) : (
        <Boton onPress={alPagar}>{pagarEnTexto(pago)}</Boton>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciado[3],
    padding: espaciado[4],
    ...TARJETA,
    borderColor: color.estado.atencion,
  },
  titulo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
  },
  texto: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  aviso: {
    color: color.estado.atencion,
    fontSize: tipografia.escala.cuerpo,
  },
});
