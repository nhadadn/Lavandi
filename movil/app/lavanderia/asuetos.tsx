// Los días de asueto de la lavandería, del Módulo B (openspec/changes/agenda-de-recoleccion, agenda-E14 a E16 y E21;
// NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #6: "Edición de información de la lavandería y ventanas de
// disponibilidad"; C-310). Se abre desde su perfil y horarios. Un día de descanso obligatorio por ley, la lavandería
// aparece cerrada salvo que decida abrir: aquí ve los de hoy en adelante, cada uno con su fecha, su nombre y si abre
// (GET /api/socio/lavanderias/{id}/asuetos), y abre o vuelve a cerrar cada uno con su interruptor (PUT …/{fecha} con
// abre). Lo que pasa al mandar está en src/agenda/useAsuetosDeLaLavanderia.ts. El contrato de la API es el del comentario
// de servidor/app/Http/Controllers/Api/AsuetosDeLaLavanderiaController.php.
//
// En una tableta, la lista va en la columna de lectura, centrada y de 640 dp como máximo (agenda-E21; C-314 y C-318); en
// un celular, a todo el ancho. Sin mock: un renglón por día con las piezas de la app (Interruptor, MensajeDeError).
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useLavanderiaDeLaCuenta } from '../../src/alta-lavanderias/ProveedorDeLaLavanderia';
import { RUTA_DEL_PERFIL_DE_LA_LAVANDERIA } from '../../src/alta-lavanderias/rutas';
import { fechaDelAsueto, paraAbrirElAsueto, TEXTOS_DE_LOS_ASUETOS as TEXTOS } from '../../src/agenda/textos';
import { useAsuetosDeLaLavanderia, type DiaDeAsueto } from '../../src/agenda/useAsuetosDeLaLavanderia';
import { mensajeDeLaFalla } from '../../src/cercanas/textos';
import { useRegresar } from '../../src/navegacion/regresar';
import { FallaConReintento } from '../../src/piezas/FallaConReintento';
import { Interruptor } from '../../src/piezas/Interruptor';
import { MensajeDeError } from '../../src/piezas/MensajeDeError';
import { Pantalla } from '../../src/piezas/Pantalla';
import { Parrafo } from '../../src/piezas/Parrafo';
import { letra } from '../../src/tema/letra';
import { TARJETA } from '../../src/piezas/tarjeta';
import { color, espaciado, tipografia } from '../../src/tema/theme';

export default function DiasDeAsueto() {
  const regresar = useRegresar(RUTA_DEL_PERFIL_DE_LA_LAVANDERIA);
  const { estado: deLaCuenta } = useLavanderiaDeLaCuenta();
  const idPublico = deLaCuenta.fase === 'lista' ? deLaCuenta.lavanderia?.id_publico : undefined;
  const { estado, reintentar, decidir } = useAsuetosDeLaLavanderia(idPublico);

  return (
    <Pantalla desplazable columnaDeLectura encabezado={{ titulo: TEXTOS.titulo, alRegresar: regresar }}>
      <Parrafo alineacion="inicio">{TEXTOS.explicacion}</Parrafo>
      {estado.fase === 'cargando' ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={color.semantico.accion} />
          <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{TEXTOS.cargando}</Text>
        </View>
      ) : null}
      {estado.fase === 'lista' && estado.dias.length === 0 ? (
        <Parrafo alineacion="inicio">{TEXTOS.sinAsuetos}</Parrafo>
      ) : null}
      {estado.fase === 'lista'
        ? estado.dias.map((dia) => <Renglon key={dia.fecha} dia={dia} alCambiar={(abre) => decidir(dia.fecha, abre)} />)
        : null}
      <FallaConReintento
        texto={estado.fase === 'error' ? mensajeDeLaFalla(estado.falla) : undefined}
        alReintentar={reintentar}
      />
    </Pantalla>
  );
}

function Renglon({ dia, alCambiar }: { dia: DiaDeAsueto; alCambiar: (abre: boolean) => void }) {
  return (
    <View style={estilos.tarjeta} testID={`asueto-${dia.fecha}`}>
      <Text style={[estilos.fecha, letra('cuerpo', 'semifuerte')]}>{fechaDelAsueto(dia.fecha)}</Text>
      <Text style={[estilos.suave, letra('cuerpo', 'regular')]}>{dia.nombre}</Text>
      <Text style={[estilos.estado, letra('cuerpo', 'regular')]}>{dia.abre ? TEXTOS.abierta : TEXTOS.cerrada}</Text>
      <Interruptor
        etiqueta={TEXTOS.abroEsteDia}
        paraLeer={paraAbrirElAsueto(dia.fecha, dia.nombre)}
        valor={dia.abre}
        deshabilitado={dia.enviando}
        alCambiar={alCambiar}
      />
      <MensajeDeError texto={dia.aviso} />
    </View>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    gap: espaciado[3],
    paddingVertical: espaciado[5],
  },
  tarjeta: {
    gap: espaciado[1],
    paddingHorizontal: espaciado[4],
    paddingVertical: espaciado[3],
    ...TARJETA,
  },
  fecha: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.cuerpo,
  },
  suave: {
    color: color.semantico.texto_suave,
    fontSize: tipografia.escala.cuerpo,
  },
  estado: {
    color: color.semantico.texto,
    fontSize: tipografia.escala.menor,
  },
});
