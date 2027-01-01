// El seguimiento del estado del pedido, componente 3 del design system (vault/design-system/componentes.md;
// NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #12). Los cinco estados son literales del contrato y llegan del
// servidor: no se renombran, no se agrupan y no se agrega un sexto. Arriba, el folio y la lavandería del pedido y, en
// grande y con el color propio de color.pedido, el estado actual, su frase y la barra (estados-E36; C-362). Debajo, en su
// panel, los cinco en orden:
//
// - cumplido: la marca llena con la palomita y la hora en que el pedido llegó a él (estados-E24);
// - actual: la marca con el color del estado, el nombre en fuerte y su hora;
// - pendiente: la marca vacía, el nombre en texto suave y "Pendiente", sin hora.
//
// La hora lleva su día cuando no es de hoy en la plaza ("Ayer, 01:45"). El pedido cancelado es la única excepción a los
// cinco: muestra los que ocurrieron y, como actual, "Cancelado" (src/estados/seguimiento.ts; estados-E20).
//
// El color nunca va solo: cada estado lleva su nombre y su situación en texto, y el lector de pantalla los lee juntos
// (design system, reglas transversales). La composición es la de la imagen a12-seguimiento de la Propuesta 04 y la
// muestra del design system. De la imagen "Ve en qué va su pedido" de la presentación para lavanderías socias entran,
// por C-309, la barra con un tramo por estado, la frase del estado actual (estados-E33) y hace cuánto se consultó
// (estados-E34); la barra repite la lista, así que el lector de pantalla no la lee. No entra el detalle de la
// recolección, la dirección y el peso (resumen-y-confirmacion, DD-012). "Cancelar pedido" va fuera de la tarjeta, en la pantalla (src/estados/CancelacionDelPedido.tsx; C-259 y
// C-289). Colores y medidas de theme.ts (ADR-0013).
//
// La palomita es el carácter "✓" con la escala tipográfica, como en el selector de fecha y hora: la app no tiene una
// librería de íconos. Su trazo depende de la letra del sistema y se revisa en un teléfono real.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { HoraLista } from '../estados/horaLista';
import type { PasoALaVista, Situacion } from '../estados/seguimiento';
import {
  actualizadoHace,
  cuandoEstaraLista,
  fraseDelEstado,
  pasoParaLeer,
  pedidoConFolio,
  TEXTOS_DEL_SEGUIMIENTO,
} from '../estados/textos';
import { escalaDeTitular, letra } from '../tema/letra';
import { color, espaciado, grosor, radio, tipografia } from '../tema/theme';
import { BarraDeAvance } from './BarraDeAvance';
import { DatoConIcono } from './DatoConIcono';
import { colorDelEstado, fondoDe } from './InsigniaDeEstado';
import { Panel } from './Panel';
import { TituloDeSeccion } from './TituloDeSeccion';

interface Propiedades {
  /** Vacío hasta Confirmado: sin él no hay "Pedido …". */
  folio: string | null;
  /** El nombre de la lavandería del pedido. */
  lavanderia: string;
  /** Los cinco, en orden, con su situación y su hora. */
  pasos: readonly PasoALaVista[];
  /** Cuándo dijo la lavandería que estará lista la ropa; se ve hasta que llega a Listo (estados-E37). */
  estaraLista?: HoraLista | null;
  /** Cuándo llegó la última consulta, en milisegundos del reloj; sin ella no se dice (estados-E34). */
  actualizadoEn?: number | null;
}

export function SeguimientoDelPedido({ folio, lavanderia, pasos, estaraLista = null, actualizadoEn = null }: Propiedades) {
  const actual = pasos.find((paso) => paso.situacion === 'actual');
  const frase = actual ? fraseDelEstado(actual.codigo) : null;
  // Ya lista, vale la hora en que de verdad llegó a Listo; cancelado, ese paso no está.
  const faltaQueEsteLista = pasos.some(({ codigo, situacion }) => codigo === 'listo' && situacion === 'pendiente');
  return (
    <View style={estilos.seguimiento} testID="seguimiento">
      <View style={estilos.cabecera}>
        <View>
          {folio ? <Text style={[estilos.folio, letra('cuerpo', 'semifuerte')]}>{pedidoConFolio(folio)}</Text> : null}
          <Text style={[estilos.lavanderia, letra('cuerpo', 'regular')]}>{lavanderia}</Text>
        </View>
        {/* El estado actual, lo más grande de la pantalla. */}
        {actual ? (
          <View testID="estado-actual">
            <Text style={[estilos.estado, letra('titulares', 'fuerte'), { color: colorDelEstado(actual.codigo) }]}>
              {actual.nombre}
            </Text>
          </View>
        ) : null}
        {frase ? (
          <Text testID="frase-del-estado" style={[estilos.frase, letra('cuerpo', 'regular')]}>
            {frase}
          </Text>
        ) : null}
        {estaraLista && faltaQueEsteLista ? (
          <DatoConIcono icono="calendario" texto={cuandoEstaraLista(estaraLista)} testID="estara-lista" />
        ) : null}
        <View style={estilos.barra}>
          <BarraDeAvance pasos={pasos} conNombres={false} />
        </View>
      </View>
      <Panel testID="detalle-del-pedido">
        <TituloDeSeccion>{TEXTOS_DEL_SEGUIMIENTO.detalle}</TituloDeSeccion>
        <View>
          {pasos.map((paso, indice) => (
            <Paso key={paso.codigo} paso={paso} ultimo={indice === pasos.length - 1} />
          ))}
        </View>
      </Panel>
      {actualizadoEn !== null ? <ActualizadoHace desde={actualizadoEn} /> : null}
    </View>
  );
}

function Paso({ paso, ultimo }: { paso: PasoALaVista; ultimo: boolean }) {
  const { codigo, nombre, situacion, hora } = paso;
  const detalle = situacion === 'pendiente' ? TEXTOS_DEL_SEGUIMIENTO.pendiente : hora;
  return (
    <View testID={`paso-${codigo}`} accessible accessibilityLabel={pasoParaLeer(paso)} style={estilos.paso}>
      <View style={estilos.riel}>
        <Marca codigo={codigo} situacion={situacion} />
        {ultimo ? null : <View style={[estilos.linea, situacion === 'cumplido' ? estilos.lineaCumplida : null]} />}
      </View>
      <View style={[estilos.textoDelPaso, ultimo ? null : estilos.separacion]}>
        <Text
          style={[
            estilos.nombre,
            estiloDelNombre(situacion),
            situacion === 'actual' ? { color: colorDelEstado(codigo) } : null,
          ]}
        >
          {nombre}
        </Text>
        {detalle ? <Text style={[estilos.detalle, letra('cuerpo', 'regular')]}>{detalle}</Text> : null}
      </View>
    </View>
  );
}

const UN_SEGUNDO_MS = 1_000;

// "Actualizado hace 10 s · se consulta cada 30 s", contando cada segundo desde la última consulta que llegó
// (estados-E34). Cuenta solo mientras se ve: al dejar la pantalla se quita su reloj.
function ActualizadoHace({ desde }: { desde: number }) {
  const [ahora, setAhora] = useState(() => Date.now());
  // El reloj vuelve a empezar con cada consulta que llega, para que los segundos caigan parejos desde ella.
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), UN_SEGUNDO_MS);
    return () => clearInterval(reloj);
  }, [desde]);
  // Recién llegada una consulta, `ahora` todavía es de antes: cuenta como 0.
  const segundos = Math.floor((Math.max(ahora, desde) - desde) / UN_SEGUNDO_MS);
  return (
    <Text testID="actualizado" style={[estilos.actualizado, letra('cuerpo', 'regular')]}>
      {actualizadoHace(segundos)}
    </Text>
  );
}

// La marca de cada estado en el riel: llena con la palomita, con el color del estado o vacía.
function Marca({ codigo, situacion }: Pick<PasoALaVista, 'codigo' | 'situacion'>) {
  if (situacion === 'cumplido') {
    return (
      <View style={[estilos.marca, estilos.marcaCumplida]}>
        <Text
          style={[estilos.palomita, letra('cuerpo', 'fuerte')]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          ✓
        </Text>
      </View>
    );
  }
  if (situacion === 'actual') {
    const tono = colorDelEstado(codigo);
    return (
      <View style={[estilos.marca, { borderColor: tono, boxShadow: `0 0 0 ${espaciado[1]}px ${fondoDe(tono)}` }]}>
        <View style={[estilos.punto, { backgroundColor: tono }]} />
      </View>
    );
  }
  return <View style={estilos.marca} />;
}

// El nombre de cada estado: el actual en fuerte, los cumplidos en semifuerte y los pendientes en texto suave. La letra se
// pide al dibujarse, cuando ya cargó (src/tema/letra.ts).
function estiloDelNombre(situacion: Situacion) {
  switch (situacion) {
    case 'cumplido':
      return [estilos.nombreCumplido, letra('cuerpo', 'semifuerte')];
    case 'actual':
      return letra('cuerpo', 'fuerte');
    case 'pendiente':
      return [estilos.nombrePendiente, letra('cuerpo', 'regular')];
  }
}

const estilos = StyleSheet.create({
  seguimiento: {
    gap: espaciado[5],
  },
  cabecera: {
    gap: espaciado[1],
    paddingHorizontal: espaciado[2],
  },
  folio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  lavanderia: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  estado: escalaDeTitular(tipografia.escala.despliegue_mayor),
  barra: {
    paddingTop: espaciado[4],
  },
  punto: {
    width: espaciado[2],
    height: espaciado[2],
    borderRadius: radio.pildora,
  },
  paso: {
    flexDirection: 'row',
    gap: espaciado[3],
  },
  riel: {
    width: espaciado[5],
    alignItems: 'center',
  },
  marca: {
    width: espaciado[5],
    height: espaciado[5],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: grosor.foco,
    borderColor: color.semantico.borde_fuerte,
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.superficie,
  },
  marcaCumplida: {
    borderColor: color.semantico.accion,
    backgroundColor: color.semantico.accion,
  },
  palomita: {
    color: color.semantico.texto_inverso,
    fontSize: tipografia.escala.micro,
    lineHeight: tipografia.escala.micro * tipografia.interlineado.apretado,
  },
  linea: {
    flexGrow: 1,
    width: grosor.foco,
    minHeight: espaciado[4],
    marginVertical: espaciado[1],
    borderRadius: radio.pildora,
    backgroundColor: color.semantico.borde,
  },
  lineaCumplida: {
    backgroundColor: color.semantico.accion,
  },
  // El nombre y su hora en un renglón; con la letra del teléfono muy grande, la hora baja al siguiente.
  textoDelPaso: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: espaciado[3],
  },
  separacion: {
    paddingBottom: espaciado[4],
  },
  nombre: {
    fontSize: tipografia.escala.cuerpo_grande,
    lineHeight: tipografia.escala.cuerpo_grande * tipografia.interlineado.apretado,
  },
  nombreCumplido: {
    color: color.semantico.texto,
  },
  nombrePendiente: {
    color: color.semantico.texto_suave,
  },
  detalle: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    fontVariant: ['tabular-nums'],
  },
  frase: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    lineHeight: tipografia.escala.cuerpo_grande * tipografia.interlineado.normal,
  },
  actualizado: {
    alignSelf: 'center',
    textAlign: 'center',
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    fontVariant: ['tabular-nums'],
  },
});
