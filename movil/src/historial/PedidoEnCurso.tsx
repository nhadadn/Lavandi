// El pedido en curso arriba de la pantalla principal (cercanas-E28 y E30; C-329 y C-362): en qué va, que es lo más grande
// y con el color del estado, su frase, su avance y, en chico, su folio y su lavandería. Se toca completo y abre su
// seguimiento. La barra no repite los nombres de los cinco: el estado ya está escrito arriba. Colores y medidas de
// theme.ts (ADR-0013).
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fraseDelEstado, pedidoConFolio } from '../estados/textos';
import { colorDelEstado } from '../piezas/InsigniaDeEstado';
import { escalaDeTitular, letra } from '../tema/letra';
import { color, elevacion, espaciado, grosor, radio, tipografia } from '../tema/theme';
import type { PedidoDelHistorial } from './api';
import { AvanceDelPedido } from './AvanceDelPedido';
import { pedidoParaLeer } from './textos';

export function PedidoEnCurso({ pedido, alTocar }: { pedido: PedidoDelHistorial; alTocar: () => void }) {
  const { id_publico: idPublico, folio, lavanderia, estado } = pedido;
  const frase = fraseDelEstado(estado.codigo);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[pedidoParaLeer(pedido), frase].filter(Boolean).join('. ')}
      onPress={alTocar}
      testID={`en-curso-${idPublico}`}
      style={({ pressed }) => [estilos.tarjeta, pressed ? estilos.presionada : null]}
    >
      <View style={estilos.cabecera}>
        {folio ? <Text style={[estilos.dato, letra('cuerpo', 'regular')]}>{pedidoConFolio(folio)}</Text> : null}
        <Text numberOfLines={1} style={[estilos.dato, folio ? estilos.lavanderia : null, letra('cuerpo', 'regular')]}>
          {lavanderia.nombre}
        </Text>
      </View>
      <Text
        testID="estado-del-pedido"
        style={[estilos.estado, letra('titulares', 'fuerte'), { color: colorDelEstado(estado.codigo) }]}
      >
        {estado.nombre}
      </Text>
      {frase ? <Text style={[estilos.frase, letra('cuerpo', 'regular')]}>{frase}</Text> : null}
      <AvanceDelPedido pedido={pedido} conFrase={false} conNombres={false} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[4],
    borderWidth: grosor.control,
    borderColor: color.translucido.borde,
    borderRadius: radio.tarjeta,
    backgroundColor: color.translucido.panel,
    boxShadow: elevacion.panel,
  },
  presionada: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espaciado[4],
  },
  dato: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  lavanderia: {
    flexShrink: 1,
    textAlign: 'right',
  },
  estado: escalaDeTitular(tipografia.escala.titulo_mayor),
  frase: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
});
