// Las direcciones guardadas del perfil (perfil-usuario-E05): las favoritas de la cuenta y, debajo, las "Usadas antes",
// las que guardó o usó sin marcarlas como favoritas, que el servidor da solo de la sesión (GET /api/direcciones/favoritas
// y GET /api/direcciones/usadas-antes, del cambio direcciones). Las usadas antes también están guardadas en la cuenta:
// mostrarlas aquí dice que no se perdieron (C-297; decisión 15 de openspec/changes/direcciones/design.md). Cada una con
// su nombre, sus señas y, si los tiene, el municipio y las referencias, en una tarjeta con una fila por dirección, como
// la sección "Direcciones guardadas" de la imagen a15-perfil de la Propuesta 04.
//
// Del mock no entran el lápiz de cada fila ni "Agregar dirección": la edición de una dirección guardada no existe todavía
// en el cambio direcciones ni en el servidor (el "Y" de perfil-usuario-E05), y el alta vive en el paso de la dirección
// del pedido. No es uno de los seis componentes del design system: se arma con los tokens (ADR-0013), como la lista de
// servicios del perfil de la lavandería. Sin conexión o con el servidor caído, sin escenario propio: los mensajes
// generales de la app.
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { ConReintento } from '../configuracion/reintento';
import { mensajeDeLaFalla } from '../cercanas/textos';
import type { Direccion } from '../direcciones/api';
import { complementoEnTexto, senasEnTexto, TEXTOS_DE_DIRECCIONES } from '../direcciones/textos';
import type { EstadoDeLasFavoritas } from '../direcciones/useFavoritas';
import type { EstadoDeLasUsadasAntes } from '../direcciones/useUsadasAntes';
import { FallaConReintento } from '../piezas/FallaConReintento';
import { TituloDeSeccion } from '../piezas/TituloDeSeccion';
import { letra } from '../tema/letra';
import { TARJETA } from '../piezas/tarjeta';
import { color, espaciado, tipografia } from '../tema/theme';
import { TEXTOS_DEL_PERFIL_DE_USUARIO } from './textos';

interface Propiedades {
  favoritas: ConReintento<EstadoDeLasFavoritas>;
  usadas: ConReintento<EstadoDeLasUsadasAntes>;
}

export function DireccionesGuardadas({ favoritas, usadas }: Propiedades) {
  const deFavoritas = favoritas.fase === 'listas' ? favoritas.favoritas : [];
  const deUsadas = usadas.fase === 'listas' ? usadas.usadas.map(({ direccion }) => direccion) : [];
  // Un solo mensaje si alguna de las dos no llegó.
  const fallida = [favoritas, usadas].find((estado) => estado.fase === 'error');
  const reintentar = () => [favoritas, usadas].forEach((estado) => estado.fase === 'error' && estado.reintentar());
  const listas = favoritas.fase === 'listas' && usadas.fase === 'listas';
  return (
    <View style={estilos.seccion} testID="direcciones-guardadas">
      <TituloDeSeccion>{TEXTOS_DEL_PERFIL_DE_USUARIO.direccionesGuardadas}</TituloDeSeccion>
      {!fallida && !listas ? (
        <View style={estilos.fila}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>
            {TEXTOS_DEL_PERFIL_DE_USUARIO.cargandoDirecciones}
          </Text>
        </View>
      ) : null}
      {fallida?.fase === 'error' ? (
        <FallaConReintento texto={mensajeDeLaFalla(fallida.falla)} alReintentar={reintentar} />
      ) : null}
      {listas && deFavoritas.length + deUsadas.length === 0 ? (
        <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS_DEL_PERFIL_DE_USUARIO.sinDirecciones}</Text>
      ) : null}
      {deFavoritas.length > 0 ? <Tarjeta direcciones={deFavoritas} /> : null}
      {deUsadas.length > 0 ? (
        <View style={estilos.grupo} testID="usadas-antes-del-perfil">
          <Text style={[estilos.etiqueta, letra('cuerpo', 'semifuerte')]}>{TEXTOS_DE_DIRECCIONES.usadasAntes}</Text>
          <Tarjeta direcciones={deUsadas} />
        </View>
      ) : null}
    </View>
  );
}

function Tarjeta({ direcciones }: { direcciones: Direccion[] }) {
  return (
    <View style={estilos.tarjeta}>
      {direcciones.map((direccion, indice) => (
        <FilaDeDireccion key={direccion.id_publico} direccion={direccion} primera={indice === 0} />
      ))}
    </View>
  );
}

// El nombre de la favorita, o sus señas si no tiene, y debajo las señas, el municipio y las referencias: lo mismo que
// la opción de dirección del pedido (direcciones/OpcionDeDireccion.tsx), sin elegirla.
function FilaDeDireccion({ direccion, primera }: { direccion: Direccion; primera: boolean }) {
  const senas = senasEnTexto(direccion);
  const titulo = direccion.alias ?? senas;
  const lineas = [direccion.alias ? senas : '', complementoEnTexto(direccion)].filter(Boolean);
  return (
    <View testID={`direccion-${direccion.id_publico}`} style={[estilos.direccion, primera ? null : estilos.siguiente]}>
      <Text style={[estilos.titulo, letra('cuerpo', 'semifuerte')]}>{titulo}</Text>
      {lineas.map((linea) => (
        <Text key={linea} style={[estilos.linea, letra('cuerpo', 'regular')]}>
          {linea}
        </Text>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: {
    gap: espaciado[3],
  },
  grupo: {
    gap: espaciado[2],
  },
  etiqueta: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[2],
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  tarjeta: {
    ...TARJETA,
  },
  direccion: {
    gap: espaciado[1],
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[3],
  },
  siguiente: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.semantico.borde,
  },
  titulo: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  // Las líneas de la dirección, al tamaño del cuerpo (M18 de la auditoría del 2026-12-07).
  linea: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
});
