// La selección del tipo de servicio, primer paso del pedido nuevo (openspec/changes/perfil-de-lavanderia,
// perfil-lavanderia-E11, E12 y E13), con lo que la persona dice que lleva y su precio estimado
// (openspec/changes/resumen-y-confirmacion, confirmacion-E16; C-296, C-298 y C-299). La abre "Pedir aquí" en el perfil de
// la lavandería, que deja la lavandería en el pedido en curso. Solo se eligen los tipos que esa lavandería ofrece, que son
// los que entrega el servidor; uno solo mientras DD-098 siga abierta.
//
// - Con el servicio elegido, "¿Qué llevas?": las prendas de la libreta de su grupo (lavandería y planchaduría para el
//   lavado estándar y con planchado; tintorería para el lavado en seco) y cuántas piezas de cada una, por categoría y
//   con un buscador (src/pedido/ListaDePrendas.tsx). Las que tienen peso se cobran por kilo; las demás, por pieza.
// - Si el servicio se cobra por kilo, "Otras prendas (kilos aproximados)", para lo que no está en la lista: ninguno, o
//   entre el mínimo y el máximo que dio el servidor, en su paso.
// - Debajo, el desglose del precio estimado, que cambia con el servicio, las prendas y los kilos, y cuándo se paga.
// - Fija encima de "Continuar", siempre a la vista mientras se eligen las prendas, una línea con lo que lleva: "3
//   prendas · 1.55 kg · $17.05". Sin tipo, o sin prendas ni kilos, dice qué falta y "Continuar" no se activa
//   (perfil-lavanderia-E13, confirmacion-E16). Con un precio estimado debajo del monto mínimo del pedido, dice el mínimo y
//   "Continuar" tampoco se activa (confirmacion-E20).
// - "Continuar" guarda el servicio, las prendas y los kilos en el pedido en curso y pasa a fecha y hora.
//
// La composición es la de la imagen a06-servicio de la Propuesta 04 y el tablero "Servicio" de la Propuesta 5
// corregida (C-233). Del mock no entran elegir varios tipos (DD-098) ni la nota del precio al pesar: lo que pasa si al
// pesar sale otra cantidad no está decidido (DD-012).
//
// Un pedido que se repite desde "Mis pedidos" (historial-E05) llega con el servicio, las prendas y los kilos del pedido
// anterior ya elegidos, con los precios de hoy, y arriba lo dice; si la lavandería ya no ofrece ese servicio o una prenda
// salió de la lista, también lo dice, y no la elige (historial-E19).
//
// Sin lavandería en el pedido en curso, por ejemplo con un enlace directo, no hay qué elegir: lleva a la pantalla
// principal, donde se elige la lavandería (cercanas-E15).
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useRegresar } from '../../src/navegacion/regresar';
import { AvisosDeLaRepeticion } from '../../src/pedido/AvisosDeLaRepeticion';
import { DesgloseDelPrecio } from '../../src/pedido/DesgloseDelPrecio';
import { ajustarKilos, centavosDeTexto, pesosEnTexto } from '../../src/pedido/kilos';
import { ListaDePrendas } from '../../src/pedido/ListaDePrendas';
import { OpcionDeServicio } from '../../src/pedido/OpcionDeServicio';
import { elegirServicio, limitesDeKilos, usePedidoEnCurso } from '../../src/pedido/pedidoEnCurso';
import { estimar, piezasQueLleva, prendasDelServicio, type PrendaElegida } from '../../src/pedido/prendas';
import { RUTA_DE_FECHA_Y_HORA } from '../../src/pedido/rutas';
import { SelectorDeKilos } from '../../src/pedido/SelectorDeKilos';
import {
  lineaDeLoQueLlevas,
  pasoDelPedido,
  prendasQueYaNoEstan,
  repetimosTuPedido,
  servicioQueYaNoSeOfrece,
  TEXTOS_DE_LAS_PRENDAS,
  TEXTOS_DEL_PEDIDO,
} from '../../src/pedido/textos';
import { usePrendas } from '../../src/pedido/usePrendas';
import type { CodigoDeServicio } from '../../src/perfil/api';
import { Boton } from '../../src/piezas/Boton';
import { Grupo } from '../../src/piezas/Grupo';
import { Pantalla } from '../../src/piezas/Pantalla';
import { Presentacion } from '../../src/piezas/Presentacion';
import { TituloDeSeccion } from '../../src/piezas/TituloDeSeccion';
import { letra } from '../../src/tema/letra';
import { color, espaciado, tipografia } from '../../src/tema/theme';

export default function SeleccionDeServicio() {
  const router = useRouter();
  const regresar = useRegresar('/inicio');
  const pedido = usePedidoEnCurso();
  const catalogo = usePrendas();
  const [elegido, setElegido] = useState<CodigoDeServicio | null>(pedido?.servicio ?? null);
  // Las que ya había elegido: sus piezas por id_publico, y la prenda, para no perderla si el catálogo tarda.
  const [elegidas, setElegidas] = useState<PrendaElegida[]>(pedido?.prendas ?? []);
  // Los kilos de otras prendas que ya había elegido, o ninguno.
  const limites = pedido ? limitesDeKilos(pedido.lavanderia) : null;
  const [kilos, setKilos] = useState<number>(() =>
    limites && pedido?.kilos ? ajustarKilos(pedido.kilos, limites) : 0,
  );

  if (!pedido || !limites) {
    return <Redirect href="/inicio" />;
  }

  const servicio = pedido.lavanderia.servicios.find(({ codigo }) => codigo === elegido);
  const porKilo = servicio?.unidad.codigo === 'kg';
  const delServicio = prendasDelServicio(catalogo.fase === 'lista' ? catalogo.prendas : [], elegido);
  const grupoDelServicio = (prenda: PrendaElegida) => delServicio.some(({ id_publico }) => id_publico === prenda.prenda.id_publico);
  const lleva = catalogo.fase === 'lista' ? elegidas.filter(grupoDelServicio) : elegidas;
  const kilosDeOtras = porKilo ? kilos : 0;
  const estimado = servicio ? estimar(lleva, kilosDeOtras, servicio.precio) : null;
  const llevaAlgo = lleva.length > 0 || kilosDeOtras > 0;
  // El monto mínimo del pedido (confirmacion-E20): con un precio estimado debajo, no se continúa.
  const minimo = pedido.lavanderia.monto_minimo ? centavosDeTexto(pedido.lavanderia.monto_minimo) : null;
  const noAlcanza = minimo !== null && estimado?.total != null && llevaAlgo && estimado.total < minimo;
  const listo = elegido !== null && llevaAlgo && !noAlcanza;
  const piezas = Object.fromEntries(lleva.map(({ prenda, piezas: cuantas }) => [prenda.id_publico, cuantas]));

  function cambiarPiezas(prenda: PrendaElegida['prenda'], cuantas: number) {
    setElegidas((antes) => {
      const sinEsta = antes.filter(({ prenda: otra }) => otra.id_publico !== prenda.id_publico);
      return cuantas > 0 ? [...sinEsta, { prenda, piezas: cuantas }] : sinEsta;
    });
  }

  function continuar() {
    if (elegido === null || !llevaAlgo || noAlcanza) {
      return;
    }
    elegirServicio(elegido, kilosDeOtras, lleva);
    router.push(RUTA_DE_FECHA_Y_HORA);
  }

  return (
    <Pantalla
      desplazable
      encabezado={{ titulo: pasoDelPedido(1), alRegresar: regresar }}
      acciones={
        <>
          <Text
            accessibilityLiveRegion="polite"
            style={[estilos.loQueLlevas, letra('cuerpo', 'semifuerte')]}
            testID="linea-de-lo-que-llevas"
          >
            {lineaDeLoQueLlevas(elegido !== null, piezasQueLleva(lleva), estimado)}
          </Text>
          {noAlcanza && minimo !== null ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[estilos.aviso, letra('cuerpo', 'regular')]}
              testID="pedido-minimo"
            >
              {TEXTOS_DE_LAS_PRENDAS.pedidoMinimo(pesosEnTexto(minimo))}
            </Text>
          ) : null}
          <Boton onPress={continuar} deshabilitado={!listo}>
            {TEXTOS_DEL_PEDIDO.continuar}
          </Boton>
        </>
      }
    >
      <Presentacion titulo={TEXTOS_DEL_PEDIDO.tituloDelServicio} texto={pedido.lavanderia.nombre} alineacion="inicio" />
      {pedido.repeticion ? (
        <AvisosDeLaRepeticion
          introduccion={repetimosTuPedido(pedido.repeticion.folio)}
          avisos={[
            ...(pedido.repeticion.servicioQueYaNoSeOfrece
              ? [servicioQueYaNoSeOfrece(pedido.lavanderia.nombre, pedido.repeticion.servicioQueYaNoSeOfrece)]
              : []),
            ...(pedido.repeticion.prendasQueYaNoEstan.length > 0
              ? [prendasQueYaNoEstan(pedido.repeticion.prendasQueYaNoEstan)]
              : []),
          ]}
        />
      ) : null}
      <View style={estilos.opciones} testID="opciones-de-servicio">
        {pedido.lavanderia.servicios.map((opcion) => (
          <OpcionDeServicio
            key={opcion.codigo}
            servicio={opcion}
            elegida={opcion.codigo === elegido}
            alElegir={() => setElegido(opcion.codigo)}
          />
        ))}
      </View>
      <TituloDeSeccion>{TEXTOS_DE_LAS_PRENDAS.queLlevas}</TituloDeSeccion>
      {elegido === null ? (
        <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS_DE_LAS_PRENDAS.eligeUnServicio}</Text>
      ) : (
        <>
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS_DE_LAS_PRENDAS.ayuda}</Text>
          {catalogo.fase === 'cargando' ? (
            <View style={estilos.cargando}>
              <ActivityIndicator color={color.semantico.accion} />
              <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS_DE_LAS_PRENDAS.cargando}</Text>
            </View>
          ) : null}
          {catalogo.fase === 'error' ? (
            <Text style={[estilos.aviso, letra('cuerpo', 'regular')]}>{TEXTOS_DE_LAS_PRENDAS.noLlegoLaLista}</Text>
          ) : null}
          <ListaDePrendas prendas={delServicio} piezas={piezas} alCambiar={cambiarPiezas} />
          {porKilo ? <SelectorDeKilos kilos={kilos} limites={limites} alCambiar={setKilos} /> : null}
          {servicio && estimado ? (
            <Grupo>
              <DesgloseDelPrecio estimado={estimado} precioPorKilo={servicio.precio} />
            </Grupo>
          ) : null}
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  opciones: {
    gap: espaciado[3],
  },
  cargando: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    lineHeight: tipografia.escala.menor * tipografia.interlineado.normal,
  },
  aviso: {
    color: color.estado.atencion,
    fontSize: tipografia.escala.menor,
  },
  loQueLlevas: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
