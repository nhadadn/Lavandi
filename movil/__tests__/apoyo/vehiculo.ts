// Elegir el tipo de vehículo de su lista (repartidor-E58; src/piezas/CampoDelVehiculo.tsx), como lo hace la persona: abre
// el campo y toca una opción.
import { fireEvent, screen, within } from 'expo-router/testing-library';

export async function elegirElVehiculo(tipo: string): Promise<void> {
  await fireEvent.press(screen.getByRole('button', { name: 'Tipo de vehículo' }));
  await fireEvent.press(within(screen.getByTestId('hoja-tipo_vehiculo')).getByRole('radio', { name: tipo }));
}

/** El tipo de vehículo que muestra el campo. */
export function vehiculoElegido(): string | undefined {
  return screen.getByRole('button', { name: 'Tipo de vehículo' }).props.accessibilityValue?.text;
}
