// La recolección de un pedido en la app del repartidor, con las fotos de lo que recolecta (openspec/changes/repartidor,
// repartidor-E32 a E36). Lo pidió Arthur el 2026-12-07 (C-257, acta-2026-12-07-stripe-y-papeles.md), que responde
// DD-110 para la recolección: el contrato guarda "las evidencias de entrega" (NSV-2026-001-v8.pdf:20:ANEXO A, Sección
// A.3) y no dice nada de la recolección. Se abre con "Marcar como recolectado" en la tarjeta del pedido, por su
// id_publico, y el pedido no cambia todavía: el paso de las fotos es su confirmación.
//
// Muestra el pedido con la tarjeta del componente 5, sin sus botones, y debajo la recolección de toda la app
// (src/piezas/RecoleccionConFotos.tsx): las fotos, solo con la cámara, de una al máximo que da el servidor, y
// "Terminar", que manda Recolectado y las fotos juntos. Al marcarlo, la app vuelve a la lista, con el pedido en
// Recolectado; si algo falla, el pedido no cambia y las fotos se quedan. "Regresar" vuelve a la lista sin marcar nada.
// Es la composición de la entrega. No tiene mock ni componente en el design system: se arma con las piezas y los tokens
// (ADR-0013).
import { useLocalSearchParams } from 'expo-router';

import { TEXTOS_DE_LA_RECOLECCION } from '../../../../src/estados/fotosDeEvidencia';
import { useRegresar } from '../../../../src/navegacion/regresar';
import { Pantalla } from '../../../../src/piezas/Pantalla';
import { RecoleccionConFotos } from '../../../../src/piezas/RecoleccionConFotos';
import { TarjetaDePedidoDeRepartidor } from '../../../../src/piezas/TarjetaDePedidoDeRepartidor';
import { RUTA_DE_LOS_PEDIDOS_DEL_REPARTIDOR } from '../../../../src/repartidor/rutas';
import { useRecoleccionDelRepartidor } from '../../../../src/repartidor/useRecoleccionDelRepartidor';

export default function RecoleccionDelPedido() {
  const regresar = useRegresar(RUTA_DE_LOS_PEDIDOS_DEL_REPARTIDOR);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pedido, ...recoleccion } = useRecoleccionDelRepartidor(id);

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS_DE_LA_RECOLECCION.titulo, alRegresar: regresar }}>
      {pedido ? <TarjetaDePedidoDeRepartidor pedido={pedido} /> : null}
      <RecoleccionConFotos {...recoleccion} alTerminar={regresar} />
    </Pantalla>
  );
}
