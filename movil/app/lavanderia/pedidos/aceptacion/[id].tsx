// Aceptar un pedido en la app de la lavandería (openspec/changes/pedidos-de-la-lavanderia, pedidos-lavanderia-E07, E19 y
// E24 a E26; NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2; Orden de Cambio 3, punto I). Se abre con "Aceptar"
// en la tarjeta del pedido, por su id_publico. Muestra el pedido, sin sus botones, y pide el día y la hora en que estará
// lista la ropa: sin ellos, el botón no se puede tocar y dice qué falta. Esta pantalla es la confirmación de Aceptar,
// como la del rechazo y la de las fotos: no pregunta otra vez. Al aceptarlo, vuelve a la lista con el pedido aceptado.
//
// Los días y las horas que ofrece salen de lo que dice el servidor (src/estados/horaLista.ts): después de la recolección
// y de ahora. Si la hora ya no vale al mandarla, o si el pedido ya fue respondido, su mensaje va arriba del botón. En una
// tableta (600 dp o más), el pedido va a la izquierda y la hora con su botón a la derecha; en un celular, uno debajo del
// otro (pedidos-lavanderia-E20 y E21).
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { diasParaElegir, horasParaElegir, type HoraLista } from '../../../../src/estados/horaLista';
import { useRegresar } from '../../../../src/navegacion/regresar';
import { RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA } from '../../../../src/pedidos-lavanderia/rutas';
import { listaParaEl, TEXTOS_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA as TEXTOS } from '../../../../src/pedidos-lavanderia/textos';
import { useAceptacion } from '../../../../src/pedidos-lavanderia/useAceptacion';
import { Boton } from '../../../../src/piezas/Boton';
import { DatoConIcono } from '../../../../src/piezas/DatoConIcono';
import { MensajeDeError } from '../../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../../src/piezas/Pantalla';
import { ParDeColumnas } from '../../../../src/piezas/ParDeColumnas';
import { Parrafo } from '../../../../src/piezas/Parrafo';
import { SelectorDeDiaYHora } from '../../../../src/piezas/SelectorDeDiaYHora';
import { TarjetaDePedidoDeLavanderia } from '../../../../src/piezas/TarjetaDePedidoDeLavanderia';
import { TituloDeSeccion } from '../../../../src/piezas/TituloDeSeccion';

export default function AceptacionDelPedido() {
  const regresar = useRegresar(RUTA_DE_LOS_PEDIDOS_DE_LA_LAVANDERIA);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pedido, enviando, aceptar, error } = useAceptacion(id);
  const [diaVisto, setDiaVisto] = useState<string | null>(null);
  const [elegida, setElegida] = useState<HoraLista | null>(null);
  // Lo que se podía elegir al abrirla: al aceptarlo, el pedido ya no lo trae, y la pantalla se está yendo.
  const [limites] = useState(pedido?.puede_estar_lista ?? null);
  const dia = diaVisto ?? limites?.desde.fecha ?? '';

  async function confirmar() {
    if (elegida && (await aceptar(elegida))) {
      regresar();
    }
  }

  return (
    <Pantalla desplazable encabezado={{ titulo: TEXTOS.tituloDeLaAceptacion, alRegresar: regresar }}>
      <ParDeColumnas
        izquierda={pedido ? <TarjetaDePedidoDeLavanderia pedido={pedido} /> : null}
        derecha={
          limites ? (
            <>
              <TituloDeSeccion>{TEXTOS.cuandoEstaraLista}</TituloDeSeccion>
              <SelectorDeDiaYHora
                dias={diasParaElegir(limites)}
                diaElegido={dia}
                alElegirDia={setDiaVisto}
                partes={horasParaElegir(limites, dia)}
                horaElegida={elegida?.fecha === dia ? elegida.hora : null}
                alElegirHora={(hora) => setElegida({ fecha: dia, hora })}
              />
              {elegida ? <DatoConIcono icono="calendario" texto={listaParaEl(elegida)} testID="hora-elegida" /> : null}
              <Parrafo alineacion="inicio">{TEXTOS.laVeraQuienPidio}</Parrafo>
              <MensajeDeError texto={error} />
              <Boton icono="aceptar" ocupado={enviando} deshabilitado={!elegida} onPress={() => void confirmar()}>
                {elegida ? TEXTOS.aceptarPedido : TEXTOS.eligeLaHora}
              </Boton>
            </>
          ) : (
            <MensajeDeError texto={error ?? TEXTOS.yaCambio} />
          )
        }
      />
    </Pantalla>
  );
}
