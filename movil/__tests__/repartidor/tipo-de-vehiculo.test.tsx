// Spec: openspec/changes/repartidor/specs/repartidor/spec.md, repartidor-E58. El tipo de vehículo se elige de una lista
// (C-364), que es la misma del servidor (App\\Models\\Repartidor::TIPOS_DE_VEHICULO).
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { CampoDelVehiculo, TIPOS_DE_VEHICULO } from '../../src/piezas/CampoDelVehiculo';
import { iconoDelVehiculo } from '../../src/piezas/Icono';

test('repartidor-E58 — la lista de la app es la del servidor, en el mismo orden', () => {
  const modelo = readFileSync(path.resolve(__dirname, '..', '..', '..', 'servidor', 'app', 'Models', 'Repartidor.php'), 'utf8');
  const lista = /TIPOS_DE_VEHICULO = \[([^\]]+)\]/.exec(modelo)?.[1] ?? '';
  expect([...lista.matchAll(/'([^']+)'/g)].map(([, tipo]) => tipo)).toEqual([...TIPOS_DE_VEHICULO]);
});

test('repartidor-E58 — cada tipo de la lista tiene su ícono', () => {
  expect(TIPOS_DE_VEHICULO.map(iconoDelVehiculo)).toEqual(['moto', 'carro', 'camioneta']);
});

test('repartidor-E58 — al tocar el campo se abre la lista, sin buscador, y la elegida se avisa', async () => {
  const alElegir = jest.fn();
  await render(<CampoDelVehiculo valor="Motocicleta" alElegir={alElegir} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Tipo de vehículo' }));

  const hoja = within(screen.getByTestId('hoja-tipo_vehiculo'));
  expect(hoja.getAllByRole('radio').map((opcion) => opcion.props.accessibilityLabel)).toEqual([...TIPOS_DE_VEHICULO]);
  expect(hoja.getByRole('radio', { name: 'Motocicleta', checked: true })).toBeOnTheScreen();
  expect(hoja.queryByPlaceholderText(/./)).not.toBeOnTheScreen();

  await fireEvent.press(hoja.getByRole('radio', { name: 'Camioneta' }));
  expect(alElegir).toHaveBeenCalledWith('Camioneta');
});

test('repartidor-E58 — un vehículo escrito antes de la lista se sigue viendo, sin ninguno elegido', async () => {
  await render(<CampoDelVehiculo valor="auto" alElegir={jest.fn()} />);
  const campo = screen.getByRole('button', { name: 'Tipo de vehículo' });
  expect(campo).toHaveAccessibilityValue({ text: 'auto' });
  await fireEvent.press(campo);
  expect(screen.queryByRole('radio', { checked: true })).not.toBeOnTheScreen();
});
