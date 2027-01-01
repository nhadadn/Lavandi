// Los datos de un repartidor nuevo: su foto de perfil y, en el orden de la imagen c01-registro de la Propuesta 04, su
// nombre, su teléfono, su correo, su contraseña y su tipo de vehículo (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3,
// Módulo C #1; ADR-0005). Lo usan el registro del propio repartidor (repartidor-E01) y el que hace su lavandería
// (repartidor-E50), que solo cambia de quién habla. El vehículo se elige de su lista (repartidor-E58). Cada error del servidor va junto a su campo.
import { useState } from 'react';

import { CampoDeFoto } from '../piezas/CampoDeFoto';
import { CampoDelVehiculo } from '../piezas/CampoDelVehiculo';
import { CampoDeTexto, type TipoDeCampo } from '../piezas/CampoDeTexto';
import { Grupo } from '../piezas/Grupo';
import type { DatosDelRegistro } from './api';
import { TEXTOS_DEL_REPARTIDOR as TEXTOS } from './textos';

type DatoDeTexto = Exclude<keyof DatosDelRegistro, 'foto' | 'tipo_vehiculo'>;

const CAMPOS: { campo: DatoDeTexto; etiqueta: string; tipo: TipoDeCampo }[] = [
  { campo: 'nombre', etiqueta: TEXTOS.nombre, tipo: 'texto' },
  { campo: 'telefono', etiqueta: TEXTOS.telefono, tipo: 'telefono' },
  { campo: 'correo', etiqueta: TEXTOS.correo, tipo: 'correo' },
  { campo: 'password', etiqueta: TEXTOS.contrasena, tipo: 'contrasena-nueva' },
];

const VACIO: DatosDelRegistro = { nombre: '', telefono: '', correo: '', password: '', tipo_vehiculo: '', foto: null };

/** Lo escrito hasta ahora. */
export function useDatosDelRepartidor() {
  return useState(VACIO);
}

interface Propiedades {
  datos: DatosDelRegistro;
  alCambiar: (cambio: (anteriores: DatosDelRegistro) => DatosDelRegistro) => void;
  errorDe: (campo: string) => string | undefined;
  enviando: boolean;
  /** Lo que lee el lector de pantalla en la foto: "Tu foto de perfil" o "Su foto de perfil". */
  laFoto: string;
}

export function FormularioDelRepartidor({ datos, alCambiar, errorDe, enviando, laFoto }: Propiedades) {
  return (
    <Grupo>
      <CampoDeFoto
        nombre="foto"
        forma="circulo"
        textos={{
          titulo: TEXTOS.fotoDePerfil,
          laFoto,
          tomarFoto: TEXTOS.tomarFoto,
          elegirDeLaGaleria: TEXTOS.elegirDeLaGaleria,
          sinPermisoDeLaCamara: TEXTOS.sinPermisoDeLaCamara,
          fotoNoPreparada: TEXTOS.fotoNoPreparada,
        }}
        foto={datos.foto?.uri ?? null}
        alCambiar={(uri) => alCambiar((anteriores) => ({ ...anteriores, foto: uri ? { uri } : null }))}
        error={errorDe('foto')}
        deshabilitado={enviando}
      />
      {CAMPOS.map(({ campo, etiqueta, tipo }) => (
        <CampoDeTexto
          key={campo}
          nombre={campo}
          etiqueta={etiqueta}
          tipo={tipo}
          valor={datos[campo]}
          alCambiar={(texto) => alCambiar((anteriores) => ({ ...anteriores, [campo]: texto }))}
          error={errorDe(campo)}
        />
      ))}
      <CampoDelVehiculo
        valor={datos.tipo_vehiculo}
        alElegir={(tipo) => alCambiar((anteriores) => ({ ...anteriores, tipo_vehiculo: tipo }))}
        error={errorDe('tipo_vehiculo')}
        deshabilitado={enviando}
      />
    </Grupo>
  );
}
