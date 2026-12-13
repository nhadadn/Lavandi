// El inicio del Módulo D, la primera pantalla de la administración (administracion-app-E03), a donde entra su cuenta al
// iniciar sesión (administracion-app-E02): el tablero de P7-01 a P7-05 de la Propuesta 7 de la administración (C-249;
// design.md del cambio administracion-en-la-app, sección 5, "El tablero del inicio"; ADR-0022, adenda del 2026-11-26,
// "El inicio es un tablero"), que reemplaza el inicio de enlaces de las imágenes 03 y 56 de la Propuesta 6. Se lee de
// arriba abajo, en una sola pantalla que se desplaza:
//
// 1. el encabezado: "Administración", "Todas las plazas · al día a las HH:MM" y "Actualizar" (EncabezadoDelTablero);
// 2. mirar, cómo va el negocio: cuatro tarjetas de cifra (TarjetasDelNegocio; administracion-app-E64);
// 3. atender: "Para atender" y "Esperan una decisión" (ListaParaAtender; administracion-app-E65 a E67);
// 4. ir: las diez secciones en un mosaico de dos columnas, en los dos grupos de antes: "Gestión", el Módulo D en el
//    orden del contrato, del #1 al #7, con el #6 en Ingresos y Conciliación (NSV-2026-001-v8.pdf:19:ANEXO A, Sección
//    A.3), y "Estado del negocio", los indicadores y las descargas del A.5 (NSV-2026-001-v8.pdf:22:ANEXO A, Sección
//    A.5), en el orden de RUTAS_DE_LAS_SECCIONES, con los dos conteos de antes como renglón de estado (C-248;
//    MosaicoDeSecciones);
// 5. explorar: "Ahora", los pedidos activos por estado y por plaza (AhoraEnElTablero; administracion-app-E68);
// 6. "Cerrar sesión", al final del desplazamiento, ya no fijo abajo, con la confirmación de la app (registro-E13;
//    administracion-app-E04).
//
// Lo pide todo useTablero(): las seis rutas que ya existen, a la vez, al abrir, al volver y con "Actualizar", y
// GET monitoreo cada 30 s; cada parte se pinta cuando llega la suya y falla por su cuenta (administracion-app-E70 a
// E73). Con un 401, el cliente del módulo ya cerró la sesión (administracion-app-E05). Ninguna cifra la calcula la app,
// y ningún texto trae el nombre del producto ni el dominio: no hay logotipo en el encabezado.
import { useRouter, type Href } from 'expo-router';

import type { Categoria } from '../../src/administracion/indicadores/api';
import { rutaDeLaFicha } from '../../src/administracion/lavanderias/rutas';
import { RUTAS_DE_LAS_SECCIONES, type Seccion } from '../../src/administracion/rutas';
import { AhoraEnElTablero } from '../../src/administracion/tablero/AhoraEnElTablero';
import { EncabezadoDelTablero } from '../../src/administracion/tablero/EncabezadoDelTablero';
import { ListaParaAtender } from '../../src/administracion/tablero/ListaParaAtender';
import { MosaicoDeSecciones, type GrupoDeSecciones } from '../../src/administracion/tablero/MosaicoDeSecciones';
import { renglonesDeEstado, renglonesParaAtender } from '../../src/administracion/tablero/renglones';
import { TarjetasDelNegocio } from '../../src/administracion/tablero/TarjetasDelNegocio';
import { useTablero } from '../../src/administracion/tablero/useTablero';
import { TEXTOS_DE_LA_ADMINISTRACION as TEXTOS } from '../../src/administracion/textos';
import { Pantalla } from '../../src/piezas/Pantalla';
import { CerrarSesion } from '../../src/sesion/CerrarSesion';

/** Los indicadores y las descargas del A.5, en "Estado del negocio". */
const ESTADO_DEL_NEGOCIO: readonly Seccion[] = ['indicadores', 'descargas'];

/** Las diez, en el orden de RUTAS_DE_LAS_SECCIONES: el Módulo D en "Gestión" y el A.5 en "Estado del negocio". */
const GRUPOS: readonly GrupoDeSecciones[] = [
  {
    titulo: TEXTOS.gestion,
    secciones: (Object.keys(RUTAS_DE_LAS_SECCIONES) as Seccion[]).filter(
      (seccion) => !ESTADO_DEL_NEGOCIO.includes(seccion),
    ),
  },
  { titulo: TEXTOS.estadoDelNegocio, secciones: ESTADO_DEL_NEGOCIO },
];

/** Los indicadores en Operaciones, donde están los pedidos totales de la tarjeta "Pedidos" (administracion-app-E64). */
const LOS_INDICADORES_EN_OPERACIONES: Href = {
  pathname: RUTAS_DE_LAS_SECCIONES.indicadores,
  params: { categoria: 'operaciones' satisfies Categoria },
};

export default function InicioDeLaAdministracion() {
  const router = useRouter();
  const tablero = useTablero();
  const abrir = (seccion: Seccion) => router.push(RUTAS_DE_LAS_SECCIONES[seccion]);
  const { seResuelve, esperan } = renglonesParaAtender(tablero, {
    repartidores: () => abrir('repartidores'),
    comisiones: () => abrir('comisiones'),
    lavanderias: () => abrir('lavanderias'),
    ficha: (idPublico) => router.push(rutaDeLaFicha(idPublico)),
    monitoreo: () => abrir('monitoreo'),
  });

  return (
    <Pantalla desplazable>
      <EncabezadoDelTablero
        consultando={tablero.consultando}
        alDiaA={tablero.alDiaA}
        alActualizar={tablero.actualizar}
      />
      <TarjetasDelNegocio
        monitoreo={tablero.monitoreo}
        operaciones={tablero.operaciones}
        ingresos={tablero.ingresos}
        abrir={{
          monitoreo: () => abrir('monitoreo'),
          indicadores: () => router.push(LOS_INDICADORES_EN_OPERACIONES),
          ingresos: () => abrir('ingresos'),
        }}
      />
      <ListaParaAtender seResuelve={seResuelve} esperan={esperan} />
      <MosaicoDeSecciones grupos={GRUPOS} renglones={renglonesDeEstado(tablero)} alAbrir={abrir} />
      <AhoraEnElTablero monitoreo={tablero.monitoreo} alVerElMapa={() => abrir('monitoreo')} />
      <CerrarSesion />
    </Pantalla>
  );
}
