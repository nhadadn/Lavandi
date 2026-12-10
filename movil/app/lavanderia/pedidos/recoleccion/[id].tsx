// La recolección de un pedido en la app de la lavandería, con las fotos de lo que recolecta
// (openspec/changes/estados-del-pedido, estados-E25). Lo decidió Arthur el 2026-12-07 (C-263, hallazgo A1 de la
// auditoría de la app), que con C-257 cierra DD-110: el botón es del contrato (NSV-2026-001-v8.pdf:17:ANEXO A, Sección
// A.3, Módulo B #3); la foto, no. Se abre con "Marcar como recolectado" en la tarjeta del pedido, por su id_publico, y el
// pedido no cambia todavía: el paso de las fotos es su confirmación.
//
// Es la misma recolección del repartidor (app/repartidor/pedidos/recoleccion/[id].tsx): el pedido con la tarjeta del
// componente 4, sin sus botones, y debajo la recolección de toda la app (src/piezas/RecoleccionConFotos.tsx), con las
// fotos solo con la cámara, de una al máximo que da el servidor, y "Terminar", que manda Recolectado y las fotos juntos.
// Al marcarlo, la app vuelve a la lista, con el pedido en Recolectado; si algo falla, el pedido no cambia y las fotos se
// quedan. "Regresar" vuelve a la lista sin marcar nada. No tiene mock ni componente en el design system: se arma con las
// piezas y los tokens (ADR-0013).
import { useLocalSearchParams } from 'expo-router';

import { TEXTOS_DE_LA_RECOLECCION } from '../../../../src/estados/fotosDeEvidencia';
import { useRegresar } from '../../../../src/navegacion/regresar';
import { RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA } from '../../../../src/pedidos-lavanderia/rutas';
import { useRecoleccionDeLaLavanderia } from '../../../../src/pedidos-lavanderia/useRecoleccionDeLaLavanderia';
import { Pantalla } from '../../../../src/piezas/Pantalla';
import { RecoleccionConFotos } from '../../../../src/piezas/RecoleccionConFotos';
import { TarjetaDePedidoDeLavanderia } from '../../../../src/piezas/TarjetaDePedidoDeLavanderia';

export default function RecoleccionDelPedido() {
  const regresar = useRegresar(RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pedido, ...recoleccion } = useRecoleccionDeLaLavanderia(id);

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS_DE_LA_RECOLECCION.titulo, alRegresar: regresar }}>
      {pedido ? <TarjetaDePedidoDeLavanderia pedido={pedido} /> : null}
      <RecoleccionConFotos {...recoleccion} alTerminar={regresar} />
    </Pantalla>
  );
}
