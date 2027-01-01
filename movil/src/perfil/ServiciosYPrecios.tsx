// Los servicios que ofrece la lavandería, cada uno con su precio en su unidad (perfil-lavanderia-E05 y E09), con una fila
// por servicio dentro del panel de la lavandería (perfil-lavanderia-E20; C-362). Del mock no entran la
// descripción de cada servicio ni "Precios pendientes": el servidor entrega el nombre y el precio, y nada más. Colores y
// medidas de theme.ts (ADR-0013); los montos con números tabulares (design system, reglas transversales).
import { StyleSheet, Text, View } from 'react-native';

import { Medallon } from '../piezas/Icono';
import { TituloDeSeccion } from '../piezas/TituloDeSeccion';
import { letra } from '../tema/letra';
import { color, espaciado, tipografia } from '../tema/theme';
import type { ServicioDeLavanderia } from './api';
import { montoEnTexto, TEXTOS_DEL_PERFIL, unidadEnTexto } from './textos';

export function ServiciosYPrecios({ servicios }: { servicios: ServicioDeLavanderia[] }) {
  return (
    <View style={estilos.seccion} testID="servicios">
      <View style={estilos.titulo}>
        <Medallon nombre="servicio" />
        <TituloDeSeccion>{TEXTOS_DEL_PERFIL.servicios}</TituloDeSeccion>
      </View>
      <View>
        {servicios.map((servicio, indice) => (
          <View
            key={servicio.codigo}
            testID={`servicio-${servicio.codigo}`}
            style={[estilos.fila, indice > 0 ? estilos.filaSiguiente : null]}
          >
            <Text style={[estilos.nombre, letra('cuerpo', 'semifuerte')]}>{servicio.nombre}</Text>
            {/* El monto pesa más que su unidad; se leen juntos: "$45.00 por kilo". */}
            <Text style={[estilos.precio, letra('cuerpo', 'fuerte')]}>
              {montoEnTexto(servicio)}
              <Text style={[estilos.unidad, letra('cuerpo', 'regular')]}> {unidadEnTexto(servicio)}</Text>
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: {
    gap: espaciado[3],
  },
  titulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado[3],
  },
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaciado[2],
    paddingVertical: espaciado[3],
  },
  filaSiguiente: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.semantico.borde,
  },
  nombre: {
    flexShrink: 1,
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  precio: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo_grande,
    fontVariant: ['tabular-nums'],
  },
  unidad: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.menor,
  },
});
