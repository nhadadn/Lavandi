// Lo que va bajo el pedido en la recolección, la misma para la lavandería (estados-E25) y el repartidor (repartidor-E32 a
// E36): para qué son las fotos, las fotos de lo que se recolecta, solo con la cámara (CampoDeFotos), y "Terminar", que
// manda Recolectado con ellas. Sin fotos, el botón no se puede tocar y dice qué falta, como el rechazo sin motivo. Al
// marcarlo, la pantalla regresa; si algo falla, las fotos se quedan y el mensaje lo dice: lo de las fotos, junto a ellas;
// lo demás, arriba del botón. Si el pedido ya no espera Recolectado, lo dice y no ofrece tomar fotos.
//
// Los datos y el envío los da src/estados/useRecoleccionConFotos.ts. No es uno de los seis componentes del design
// system: se arma con las piezas y los tokens (ADR-0013).
import { useState } from 'react';

import {
  cuantasFotos,
  faltanFotos,
  fotoDeLaRecoleccion,
  quitarLaFoto,
  TEXTOS_DE_LA_RECOLECCION as TEXTOS,
  type FotosDelPaso,
} from '../estados/fotosDeEvidencia';
import { Boton } from './Boton';
import { CampoDeFotos } from './CampoDeFotos';
import { MensajeDeError } from './MensajeDeError';
import { Parrafo } from './Parrafo';

interface Propiedades {
  fotosQuePide: FotosDelPaso | null;
  enviando: boolean;
  errorDeLasFotos?: string;
  errorGeneral?: string;
  /** Manda Recolectado con las fotos; true si el servidor lo marcó. */
  recolectar: (fotos: string[]) => Promise<boolean>;
  /** Lo que pasa cuando el servidor lo marcó: la pantalla regresa a la lista. */
  alTerminar: () => void;
}

export function RecoleccionConFotos({
  fotosQuePide,
  enviando,
  errorDeLasFotos,
  errorGeneral,
  recolectar,
  alTerminar,
}: Propiedades) {
  const [fotos, setFotos] = useState<string[]>([]);

  if (!fotosQuePide) {
    return <MensajeDeError texto={TEXTOS.yaCambio} />;
  }

  const completas = fotos.length >= fotosQuePide.minimo;

  async function terminar() {
    if (await recolectar(fotos)) {
      alTerminar();
    }
  }

  return (
    <>
      <Parrafo alineacion="inicio">{TEXTOS.paraQue}</Parrafo>
      <CampoDeFotos
        nombre="fotos"
        textos={{
          titulo: TEXTOS.fotos,
          cuantas: cuantasFotos(fotosQuePide),
          laFoto: fotoDeLaRecoleccion,
          quitar: TEXTOS.quitar,
          quitarLaFoto,
          tomarFoto: TEXTOS.tomarFoto,
          tomarOtraFoto: TEXTOS.tomarOtraFoto,
          sinPermisoDeLaCamara: TEXTOS.sinPermisoDeLaCamara,
          fotoNoPreparada: TEXTOS.fotoNoPreparada,
        }}
        fotos={fotos}
        maximo={fotosQuePide.maximo}
        alCambiar={setFotos}
        error={errorDeLasFotos}
        deshabilitado={enviando}
      />
      <MensajeDeError texto={errorGeneral} />
      <Boton ocupado={enviando} deshabilitado={!completas} onPress={() => void terminar()}>
        {completas ? TEXTOS.terminar : faltanFotos(fotosQuePide.minimo)}
      </Boton>
    </>
  );
}
