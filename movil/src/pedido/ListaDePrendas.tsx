// Las prendas de la libreta que se ofrecen con el servicio elegido, en el paso del servicio (C-298 y C-299;
// confirmacion-E16): cada una con su variante, cómo se cobra (su peso por kilo o su precio por pieza) y cuántas piezas
// lleva, que se cambian con "−" y "+", de 0 a 99. No es uno de los seis componentes del design system: se arma con los
// tokens (ADR-0013) y los botones del selector de kilos. Las piezas se anuncian como un valor que se ajusta.
//
// La libreta es larga (61 prendas de lavandería y planchaduría): van por su categoría (Pantalones, Suéteres, …), en
// secciones que se abren y se cierran. Al llegar, abiertas solo las que ya llevan piezas; las demás, cerradas. Arriba, un
// buscador filtra por nombre o variante, sin distinguir mayúsculas ni acentos, y abre las categorías que encuentra.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { accesibilidad, color, espaciado, grosor, radio, tipografia } from '../tema/theme';
import { montoEnTexto } from './kilos';
import { buscarPrendas, nombreDeLaPrenda, PIEZAS_MAXIMAS, porCategoria, type PrendaDelCatalogo } from './prendas';
import { BotonDeKilos } from './SelectorDeKilos';
import { TEXTOS_DE_LAS_PRENDAS } from './textos';

interface Propiedades {
  prendas: PrendaDelCatalogo[];
  /** Las piezas de cada prenda, por su id_publico. */
  piezas: Record<string, number>;
  alCambiar: (prenda: PrendaDelCatalogo, piezas: number) => void;
}

export function ListaDePrendas({ prendas, piezas, alCambiar }: Propiedades) {
  const [busqueda, setBusqueda] = useState('');
  // Las categorías que la persona abrió o cerró; las demás siguen la regla de arriba.
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const buscando = busqueda.trim() !== '';
  const categorias = porCategoria(buscarPrendas(prendas, busqueda));

  return (
    <View style={estilos.lista} testID="lista-de-prendas">
      {prendas.length > 0 ? (
        <TextInput
          accessibilityLabel={TEXTOS_DE_LAS_PRENDAS.buscar}
          placeholder={TEXTOS_DE_LAS_PRENDAS.buscar}
          placeholderTextColor={color.semantico.texto_suave}
          value={busqueda}
          onChangeText={setBusqueda}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={[estilos.buscador, letra('cuerpo', 'regular')]}
        />
      ) : null}
      {buscando && categorias.length === 0 ? (
        <Text style={[estilos.sinResultados, letra('cuerpo', 'regular')]} testID="prendas-sin-resultados">
          {TEXTOS_DE_LAS_PRENDAS.sinResultados(busqueda.trim())}
        </Text>
      ) : null}
      {categorias.map(({ categoria, prendas: deLaCategoria }) => {
        const elegidas = deLaCategoria.reduce((suma, { id_publico }) => suma + (piezas[id_publico] ?? 0), 0);
        const abierta = abiertas[categoria] ?? (buscando || elegidas > 0);
        return (
          <View key={categoria} style={estilos.categoria}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: abierta }}
              accessibilityLabel={
                elegidas > 0 ? `${categoria}, ${TEXTOS_DE_LAS_PRENDAS.elegidasEnLaCategoria(elegidas)}` : categoria
              }
              onPress={() => setAbiertas((antes) => ({ ...antes, [categoria]: !abierta }))}
              style={({ pressed }) => [estilos.encabezado, pressed && estilos.presionado]}
              testID={`categoria-${categoria}`}
            >
              <Text style={[estilos.nombreDeLaCategoria, letra('cuerpo', 'semifuerte')]}>{categoria}</Text>
              {elegidas > 0 ? (
                <Text style={[estilos.elegidas, letra('cuerpo', 'semifuerte')]}>
                  {TEXTOS_DE_LAS_PRENDAS.elegidasEnLaCategoria(elegidas)}
                </Text>
              ) : null}
              <Text style={[estilos.flecha, letra('cuerpo', 'regular')]}>{abierta ? '▴' : '▾'}</Text>
            </Pressable>
            {abierta
              ? deLaCategoria.map((prenda) => (
                  <RenglonDePrenda
                    key={prenda.id_publico}
                    prenda={prenda}
                    piezas={piezas[prenda.id_publico] ?? 0}
                    alCambiar={(nuevas) => alCambiar(prenda, nuevas)}
                  />
                ))
              : null}
          </View>
        );
      })}
    </View>
  );
}

interface PropiedadesDelRenglon {
  prenda: PrendaDelCatalogo;
  piezas: number;
  alCambiar: (piezas: number) => void;
}

function RenglonDePrenda({ prenda, piezas, alCambiar }: PropiedadesDelRenglon) {
  // Dentro de su categoría basta la variante; los botones dicen el nombre completo, que se oye fuera de contexto.
  const nombre = nombreDeLaPrenda(prenda);
  const detalle =
    prenda.forma_cobro === 'kilo'
      ? TEXTOS_DE_LAS_PRENDAS.porKilo(String(Number(prenda.peso_kg)))
      : TEXTOS_DE_LAS_PRENDAS.porPieza(montoEnTexto(prenda.precio_pieza) ?? '');
  const cambiar = (direccion: 1 | -1) => alCambiar(Math.min(PIEZAS_MAXIMAS, Math.max(0, piezas + direccion)));
  return (
    <View style={[estilos.renglon, piezas > 0 && estilos.elegido]} testID={`prenda-${prenda.id_publico}`}>
      <View style={estilos.textos}>
        <Text style={[estilos.nombre, letra('cuerpo', 'semifuerte')]}>{prenda.variante || prenda.nombre}</Text>
        <Text style={[estilos.detalle, letra('cuerpo', 'regular')]}>{detalle}</Text>
      </View>
      <View style={estilos.contador}>
        <BotonDeKilos
          simbolo="−"
          paraLeer={TEXTOS_DE_LAS_PRENDAS.quitar(nombre)}
          apagado={piezas <= 0}
          alTocar={() => cambiar(-1)}
        />
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={TEXTOS_DE_LAS_PRENDAS.piezas(nombre)}
          accessibilityValue={{ min: 0, max: PIEZAS_MAXIMAS, now: piezas, text: String(piezas) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => cambiar(nativeEvent.actionName === 'increment' ? 1 : -1)}
          style={estilos.cuantas}
        >
          <Text style={[estilos.numero, letra('titulares', 'fuerte')]}>{piezas}</Text>
        </View>
        <BotonDeKilos
          simbolo="+"
          paraLeer={TEXTOS_DE_LAS_PRENDAS.agregar(nombre)}
          apagado={piezas >= PIEZAS_MAXIMAS}
          alTocar={() => cambiar(1)}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: {
    gap: espaciado[2],
  },
  // La caja del buscador es la del buscador del selector (src/piezas/Selector.tsx).
  buscador: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    paddingHorizontal: espaciado[3],
    paddingVertical: espaciado[2],
    borderWidth: grosor.control,
    borderColor: color.semantico.borde_fuerte,
    borderRadius: radio.mayor,
    backgroundColor: color.semantico.superficie,
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  sinResultados: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
  categoria: {
    gap: espaciado[2],
  },
  encabezado: {
    minHeight: accesibilidad.area_tactil_minima_dp,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
    paddingHorizontal: espaciado[3],
    borderBottomWidth: grosor.control,
    borderBottomColor: color.semantico.borde,
  },
  presionado: {
    backgroundColor: color.semantico.superficie_hundida,
  },
  nombreDeLaCategoria: {
    flex: 1,
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  // Va sobre la luz, sin tarjeta: el azul oscuro es el que se lee ahí (base-E16).
  elegidas: {
    color: color.semantico.accion_hover,
    fontSize: tipografia.escala.menor,
  },
  flecha: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  renglon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
    paddingHorizontal: espaciado[3],
    paddingVertical: espaciado[2],
    ...TARJETA,
  },
  elegido: {
    borderColor: color.semantico.foco,
  },
  textos: {
    flex: 1,
    gap: espaciado[1],
  },
  nombre: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  detalle: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
    fontVariant: ['tabular-nums'],
  },
  contador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  cuantas: {
    minWidth: espaciado[6],
    alignItems: 'center',
  },
  numero: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    fontVariant: ['tabular-nums'],
  },
});
