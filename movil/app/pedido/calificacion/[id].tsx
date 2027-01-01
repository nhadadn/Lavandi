// Las calificaciones de un pedido (openspec/changes/historial-y-calificacion, historial-E06 a E08, E11 y E14;
// NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #14: "Escala de 1 a 5 estrellas con comentario opcional"). La
// abre "Calificar" en la tarjeta de un pedido Entregado de "Mis pedidos", por su id_publico, con su folio y su
// lavandería para decir qué pedido se califica, y con lo que falta calificar.
//
// - El usuario califica el servicio y al repartidor que le entregó el pedido, cada uno aparte (C-200, que responde
//   DD-052): la pantalla pide solo lo que falta. El servidor guarda la del servicio como calificación de la lavandería
//   del pedido (historial-E12) y la del repartidor con el repartidor, sin lavandería (historial-E14). Del repartidor no
//   se muestra ningún dato: el usuario no lo recibe.
// - Las estrellas van de 1 a 5 y, sin ninguna elegida, el botón no se puede tocar y dice qué falta (historial-E08). Con
//   las dos, basta una: "Puedes calificar a uno o a los dos", como el mock A14. Cada comentario es opcional y se manda
//   tal como se escribió; vacío, sin comentario (historial-E06 y E07).
// - Con las calificaciones guardadas, la app vuelve a "Mis pedidos", que las muestra en el pedido (historial-E06). Lo que
//   el servidor no acepta de cada campo va junto a él; el 409 (todavía no se califica, ya está calificado o no hay
//   repartidor que calificar), su mensaje; sin conexión, los mensajes generales de la app. Si una se guardó y la otra no,
//   la pantalla sigue solo con la que falta.
//
// La composición es la del mock A14 en su variante "Lavandería y repartidor", con "Regresar" en el encabezado como en las
// demás pantallas; con una sola calificación, la variante literal.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import type { Calificado } from '../../../src/historial/api';
import { calificadosDeLaRuta, RUTA_DEL_HISTORIAL } from '../../../src/historial/rutas';
import { SelectorDeEstrellas } from '../../../src/historial/SelectorDeEstrellas';
import { pedidoQueSeCalifica, TEXTOS_DE_LA_CALIFICACION as TEXTOS } from '../../../src/historial/textos';
import { useCalificacion, type Eleccion } from '../../../src/historial/useCalificacion';
import { useRegresar } from '../../../src/navegacion/regresar';
import { Boton } from '../../../src/piezas/Boton';
import { CampoDeTexto } from '../../../src/piezas/CampoDeTexto';
import { Grupo } from '../../../src/piezas/Grupo';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';

// Cada calificación en la pantalla: su pregunta, su comentario y los nombres de sus campos. Los del servicio son los de
// antes de C-200; los del repartidor, los suyos, porque los dos grupos van en la misma pantalla.
const PARTES: Record<Calificado, { pregunta: string; comentario: string; estrellas: string; campo: string }> = {
  servicio: { pregunta: TEXTOS.pregunta, comentario: TEXTOS.comentario, estrellas: 'estrellas', campo: 'comentario' },
  repartidor: {
    pregunta: TEXTOS.preguntaDelRepartidor,
    comentario: TEXTOS.comentarioDelRepartidor,
    estrellas: 'estrellas-del-repartidor',
    campo: 'comentario-del-repartidor',
  },
};

const SIN_ELEGIR: Eleccion = { estrellas: null, comentario: '' };

export default function Calificacion() {
  const { id, folio, lavanderia, calificar } = useLocalSearchParams<{
    id: string;
    folio?: string;
    lavanderia?: string;
    calificar?: string;
  }>();
  const regresar = useRegresar(RUTA_DEL_HISTORIAL);
  const [calificados] = useState(() => calificadosDeLaRuta(calificar));
  const calificacion = useCalificacion(id, calificados);
  const [elegidas, setElegidas] = useState<Record<Calificado, Eleccion>>({ servicio: SIN_ELEGIR, repartidor: SIN_ELEGIR });
  const { porCalificar } = calificacion;
  const sinEstrellas = porCalificar.every((calificado) => elegidas[calificado].estrellas === null);

  function elegir(calificado: Calificado, cambio: Partial<Eleccion>) {
    setElegidas((antes) => ({ ...antes, [calificado]: { ...antes[calificado], ...cambio } }));
  }

  async function enviar() {
    if (await calificacion.calificar(elegidas)) {
      regresar();
    }
  }

  return (
    <Pantalla
      desplazable
      encabezado={{ titulo: TEXTOS.encabezado, alRegresar: regresar }}
      acciones={
        <>
          <MensajeDeError texto={calificacion.errorGeneral} />
          <Boton ocupado={calificacion.enviando} deshabilitado={sinEstrellas} onPress={() => void enviar()}>
            {!sinEstrellas
              ? TEXTOS.enviar
              : porCalificar.length > 1
                ? TEXTOS.eligeAlMenosUnaEstrella
                : TEXTOS.eligeUnaEstrella}
          </Boton>
        </>
      }
    >
      {folio && lavanderia ? <Parrafo alineacion="inicio">{pedidoQueSeCalifica(folio, lavanderia)}</Parrafo> : null}
      {porCalificar.length > 1 ? <Parrafo alineacion="inicio">{TEXTOS.unoOLosDos}</Parrafo> : null}
      {porCalificar.map((calificado) => {
        const parte = PARTES[calificado];
        return (
          <Grupo key={calificado}>
            <SelectorDeEstrellas
              nombre={parte.estrellas}
              etiqueta={parte.pregunta}
              elegidas={elegidas[calificado].estrellas}
              alElegir={(estrellas) => elegir(calificado, { estrellas })}
              error={calificacion.errorDeLasEstrellas(calificado)}
            />
            <CampoDeTexto
              nombre={parte.campo}
              etiqueta={parte.comentario}
              valor={elegidas[calificado].comentario}
              alCambiar={(comentario) => elegir(calificado, { comentario })}
              error={calificacion.errorDelComentario(calificado)}
              multilinea
            />
          </Grupo>
        );
      })}
    </Pantalla>
  );
}
