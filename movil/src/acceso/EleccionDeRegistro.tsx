// La elección del registro, "¿Qué quieres hacer?" (C-256 y C-354; registro-E35, repartidor-E04 y alta-lavanderias-E40),
// arriba de los tres registros de la entrada: el del usuario (app/registro.tsx, Módulo A), el del repartidor
// (app/registro-de-repartidor.tsx, Módulo C) y el de quien une su lavandería (app/registro-de-lavanderia.tsx, Módulo B).
// Cada pestaña es uno de los registros, y la elegida es la de la pantalla abierta. Elegir otra cambia de registro sin apilarlo: la pantalla se reemplaza, así "Regresar", el regreso de
// Android y el gesto de iPhone vuelven a la pantalla que abrió el registro, como hasta ahora (C-236).
//
// Los textos viven en ./textos.ts. Se arma con las piezas de la app (Pestanas) y los tokens (ADR-0013).
import { useRouter, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Pestanas } from '../piezas/Pestanas';
import { RUTA_DEL_REGISTRO_DEL_REPARTIDOR } from '../repartidor/rutas';
import { letra } from '../tema/letra';
import { color, espaciado, tipografia } from '../tema/theme';
import { TEXTOS_DE_LA_ENTRADA as TEXTOS } from './textos';

export type Eleccion = 'pedir' | 'repartir' | 'unir';

/** El registro del usuario, sin sesión: la pantalla a la que lleva "Regístrate" del inicio de sesión. */
export const RUTA_DEL_REGISTRO: Href = '/registro';

/** El registro de quien une su lavandería, sin sesión. */
export const RUTA_DEL_REGISTRO_DEL_SOCIO: Href = '/registro-de-lavanderia';

/** El registro de cada elección. */
const REGISTROS: Readonly<Record<Eleccion, Href>> = {
  pedir: RUTA_DEL_REGISTRO,
  repartir: RUTA_DEL_REGISTRO_DEL_REPARTIDOR,
  unir: RUTA_DEL_REGISTRO_DEL_SOCIO,
};

const PESTANAS: readonly { clave: Eleccion; texto: string }[] = [
  { clave: 'pedir', texto: TEXTOS.pedir },
  { clave: 'repartir', texto: TEXTOS.repartir },
  { clave: 'unir', texto: TEXTOS.unir },
];

export function EleccionDeRegistro({ elegida }: { elegida: Eleccion }) {
  const router = useRouter();

  function elegir(eleccion: Eleccion) {
    if (eleccion !== elegida) {
      router.replace(REGISTROS[eleccion]);
    }
  }

  return (
    <View style={estilos.eleccion} testID="eleccion-de-registro">
      <Text style={[estilos.pregunta, letra('cuerpo', 'semifuerte')]}>
        {TEXTOS.queQuieresHacer}
      </Text>
      <Pestanas pestanas={PESTANAS} elegida={elegida} alElegir={elegir} />
    </View>
  );
}

const estilos = StyleSheet.create({
  eleccion: {
    gap: espaciado[2],
  },
  pregunta: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
});
