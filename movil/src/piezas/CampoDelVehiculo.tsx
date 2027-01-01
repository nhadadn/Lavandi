// El tipo de vehículo del repartidor, elegido de una lista (repartidor-E58; C-364): en su registro, en el que hace su
// lavandería y en la edición de la administración. La lista es la del servidor (App\Models\Repartidor::TIPOS_DE_VEHICULO),
// que rechaza lo que no esté en ella; __tests__/repartidor/tipo-de-vehiculo.test.tsx compara las dos.
import { Selector } from './Selector';

export const TIPOS_DE_VEHICULO = ['Motocicleta', 'Automóvil', 'Camioneta'] as const;

const OPCIONES = TIPOS_DE_VEHICULO.map((tipo) => ({ clave: tipo, texto: tipo }));

interface Propiedades {
  /** El elegido; vacío, ninguno. Uno escrito antes de la lista se muestra tal cual. */
  valor: string;
  alElegir: (tipo: string) => void;
  error?: string;
  deshabilitado?: boolean;
}

export function CampoDelVehiculo({ valor, alElegir, error, deshabilitado }: Propiedades) {
  return (
    <Selector
      nombre="tipo_vehiculo"
      etiqueta="Tipo de vehículo"
      valor={valor}
      marcador="Elige una opción"
      opciones={OPCIONES}
      elegida={valor}
      alElegir={({ clave }) => alElegir(clave)}
      error={error}
      deshabilitado={deshabilitado}
    />
  );
}
