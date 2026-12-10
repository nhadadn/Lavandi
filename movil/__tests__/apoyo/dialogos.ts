// Apoyo de las pruebas: el diálogo de confirmación del sistema (src/piezas/confirmar.ts) en los botones de los pedidos de
// la lavandería y del repartidor (estados-E27, pedidos-lavanderia-E19 y repartidor-E37). No es una prueba: Jest no lo
// corre como tal (testPathIgnorePatterns en package.json).
//
// En Jest no hay diálogo del sistema. Aquí se guarda cada diálogo de un pedido, con su título, su texto y sus botones, y
// la persona toca enseguida el botón que la prueba diga: por omisión, el de la acción. Los demás diálogos de la app, como
// el de "Cerrar sesión", no se tocan: siguen como antes, sin respuesta.
import { Alert, type AlertButton } from 'react-native';

/** Un diálogo que se mostró, como lo lee la persona. */
export interface Dialogo {
  titulo: string;
  texto: string | undefined;
  botones: (string | undefined)[];
}

// Los diálogos de los pedidos: "¿Aceptar el pedido 7KQ2M9XA?" y "¿Marcar el pedido 7KQ2M9XA como listo?".
const DE_UN_PEDIDO = /^¿(Aceptar|Marcar) el pedido /;

let mostrados: Dialogo[] = [];
let respuesta: 'confirmar' | 'cancelar' = 'confirmar';

/** Simula los diálogos de los pedidos en cada prueba del archivo; se llama desde el apoyo de cada módulo. */
export function usarLosDialogosDeLosPedidos(): void {
  beforeEach(() => {
    mostrados = [];
    respuesta = 'confirmar';
    jest.spyOn(Alert, 'alert').mockImplementation((titulo, texto, botones: AlertButton[] = []) => {
      if (!titulo || !DE_UN_PEDIDO.test(titulo)) {
        return;
      }
      mostrados.push({ titulo, texto: texto ?? undefined, botones: botones.map((boton) => boton.text) });
      const tocado =
        respuesta === 'cancelar'
          ? botones.find((boton) => boton.style === 'cancel')
          : botones.find((boton) => boton.style !== 'cancel');
      tocado?.onPress?.();
    });
  });
}

/** Los diálogos de los pedidos que se mostraron en la prueba, en orden. */
export function dialogosDeLosPedidos(): Dialogo[] {
  return mostrados;
}

/** Lo que la persona toca en los siguientes diálogos de los pedidos: la acción o "Cancelar". */
export function responderLosDialogos(con: 'confirmar' | 'cancelar'): void {
  respuesta = con;
}
