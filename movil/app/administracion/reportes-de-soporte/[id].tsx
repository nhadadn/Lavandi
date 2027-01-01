// La ficha de un reporte de Soporte (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #16; hallazgo M13;
// administracion-app-E91 y E92): se abre al tocarlo en la lista, por su id_publico. Muestra su estado, cuándo llegó y
// cuándo se atendió, lo que escribió la persona completo, y quién lo mandó con su correo y su teléfono para buscarla, con
// su pedido y su plaza.
//
// Abajo, fijo, "Marcar como atendido" mientras no esté atendido, con la confirmación del panel; al confirmarlo, la ficha
// muestra lo que respondió el servidor. Cómo se le responde a la persona es lo que DD-108 todavía no dice: va en ámbar,
// por confirmar. Un reporte que no existe responde 404 y la ficha lo dice, sin ningún dato ni botón. Con un 401, el
// cliente de la administración ya volvió al inicio de sesión.
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { InsigniaDelReporte } from '../../../src/administracion/reportes-de-soporte/InsigniaDelReporte';
import { RUTA_DE_LOS_REPORTES } from '../../../src/administracion/reportes-de-soporte/rutas';
import {
  instanteEnTexto,
  mensajeDeLaFalla,
  pedidoEnTexto,
  TEXTOS_DE_LOS_REPORTES as TEXTOS,
} from '../../../src/administracion/reportes-de-soporte/textos';
import { useReporte } from '../../../src/administracion/reportes-de-soporte/useReporte';
import { RenglonQueEspera } from '../../../src/administracion/indicadores/TarjetaDelIndicador';
import { useRegresar } from '../../../src/navegacion/regresar';
import { Boton } from '../../../src/piezas/Boton';
import { MensajeDeError } from '../../../src/piezas/MensajeDeError';
import { Pantalla } from '../../../src/piezas/Pantalla';
import { Parrafo } from '../../../src/piezas/Parrafo';
import { TituloDeSeccion } from '../../../src/piezas/TituloDeSeccion';
import { letra } from '../../../src/tema/letra';
import { TARJETA } from '../../../src/piezas/tarjeta';
import { color, espaciado, grosor, tipografia } from '../../../src/tema/theme';

export default function FichaDelReporteDeSoporte() {
  const regresar = useRegresar(RUTA_DE_LOS_REPORTES);
  const { id } = useLocalSearchParams<{ id: string }>();
  const ficha = useReporte(id);
  const { estado } = ficha;
  const reporte = estado.fase === 'lista' ? estado.reporte : null;

  return (
    <Pantalla
      desplazable
      encabezado={{ titulo: TEXTOS.tituloDeLaFicha, alRegresar: regresar }}
      acciones={
        reporte && reporte.estado === 'recibido' ? (
          <Boton onPress={ficha.marcarComoAtendido} ocupado={ficha.atendiendo}>
            {TEXTOS.marcarComoAtendido}
          </Boton>
        ) : undefined
      }
    >
      {ficha.fallaDeLaAccion ? <MensajeDeError texto={mensajeDeLaFalla(ficha.fallaDeLaAccion)} /> : null}
      {estado.fase === 'cargando' ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargandoLaFicha}</Text>
        </View>
      ) : null}
      {estado.fase === 'no-existe' ? <MensajeDeError texto={mensajeDeLaFalla(estado.falla)} /> : null}
      {estado.fase === 'error' ? (
        <>
          <MensajeDeError texto={mensajeDeLaFalla(estado.falla)} />
          <Boton variante="secundario" onPress={ficha.volverAConsultar}>
            {TEXTOS.intentarDeNuevo}
          </Boton>
        </>
      ) : null}
      {reporte ? (
        <>
          <View style={estilos.tarjeta}>
            <View style={estilos.insignia}>
              <InsigniaDelReporte estado={reporte.estado} testID="estado-del-reporte" />
            </View>
            <Dato etiqueta={TEXTOS.llego} valor={instanteEnTexto(reporte.recibido_en)} testID="dato-llego" />
            <Dato
              etiqueta={TEXTOS.atendido}
              valor={reporte.atendido_en ? instanteEnTexto(reporte.atendido_en) : TEXTOS.estados.recibido}
              testID="dato-atendido"
              ultimo
            />
          </View>
          <TituloDeSeccion>{TEXTOS.loQueEscribio}</TituloDeSeccion>
          <Parrafo alineacion="inicio">{reporte.descripcion}</Parrafo>
          <TituloDeSeccion>{TEXTOS.quienLoMando}</TituloDeSeccion>
          <View style={estilos.tarjeta}>
            <Dato etiqueta={TEXTOS.nombre} valor={reporte.usuario.nombre ?? TEXTOS.sinNombre} testID="dato-nombre" />
            <Dato etiqueta={TEXTOS.correo} valor={reporte.usuario.correo} testID="dato-correo" />
            <Dato
              etiqueta={TEXTOS.telefono}
              valor={reporte.usuario.telefono ?? TEXTOS.sinTelefono}
              testID="dato-telefono"
            />
            <Dato etiqueta={TEXTOS.pedido} valor={pedidoEnTexto(reporte.pedido)} testID="dato-pedido" />
            <Dato etiqueta={TEXTOS.plaza} valor={reporte.plaza ?? TEXTOS.sinPlaza} testID="dato-plaza" ultimo />
          </View>
          <RenglonQueEspera
            etiqueta={TEXTOS.comoSeLeResponde}
            dds={TEXTOS.esperaLaRespuesta}
            testID="espera-como-se-le-responde"
          />
        </>
      ) : null}
    </Pantalla>
  );
}

// Un dato del reporte, que se lee en un solo anuncio: "Correo: ana@ejemplo.com".
function Dato({
  etiqueta,
  valor,
  testID,
  ultimo = false,
}: {
  etiqueta: string;
  valor: string;
  testID: string;
  ultimo?: boolean;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${etiqueta}: ${valor}`}
      testID={testID}
      style={[estilos.dato, ultimo ? null : estilos.conLinea]}
    >
      <Text style={[estilos.etiqueta, letra('cuerpo', 'regular')]}>{etiqueta}</Text>
      <Text style={[estilos.valor, letra('cuerpo', 'regular')]}>{valor}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  insignia: {
    flexDirection: 'row',
    paddingTop: espaciado[4],
  },
  tarjeta: {
    paddingHorizontal: espaciado[4],
    ...TARJETA,
  },
  dato: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: espaciado[2],
    paddingVertical: espaciado[3],
  },
  conLinea: {
    borderBottomWidth: grosor.control,
    borderBottomColor: color.semantico.borde,
  },
  etiqueta: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  valor: {
    flexShrink: 1,
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
});
