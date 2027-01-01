// El contenido de la bienvenida y de las tres informativas (bienvenida-E05): las pantallas lo toman de aquí y no traen
// ningún texto propio. La estructura es la del mock (C-225): lema e ilustración en la bienvenida; título, texto e
// ilustración en cada informativa.
//
// PROVISIONAL. Los textos y las imágenes de la bienvenida son de EL CLIENTE (NSV-2026-001-v8.pdf:6:Cláusula III,
// inciso B) y no han llegado (DD-081). Mientras tanto:
// - el lema es la línea de la marca que dio EL CLIENTE para el manual de identidad: "Con seguridad y rapidez, de tu cel
//   a tu closet" (C-77), con "puntualidad" en lugar de "rapidez" (C-99). No nombra la marca;
// - en la bienvenida va una foto de ropa tendida, CC0 según Openverse y sin verificar (assets/bienvenida/fondo.jpg; su origen,
//   en vault/marca/visual/foto-de-la-bienvenida.md), como en la muestra que aprobó Arthur (C-362);
// - las informativas llevan los títulos y textos de relleno de mocks/usuario/a01-informativas.html y un dibujo distinto
//   cada una, hecho con los tokens (src/bienvenida/Dibujo.tsx; grado D, openspec/changes/bienvenida/design.md).
// Con este contenido F-A01 no se acredita (bienvenida-E06).
import type { ImageSourcePropType } from 'react-native';

import type { NombreDelDibujo } from '../bienvenida/Dibujo';

/** Un dibujo hecho con los tokens, en lugar de una imagen, mientras no llegan las de EL CLIENTE (DD-081). */
export interface DibujoProvisional {
  dibujo: NombreDelDibujo;
}

/** La ilustración de una pantalla: una imagen o, provisional, uno de los dibujos de la app. */
export type IlustracionDeContenido = ImageSourcePropType | DibujoProvisional;

export interface Informativa {
  titulo: string;
  texto: string;
  ilustracion: IlustracionDeContenido;
}

export interface ContenidoDeBienvenida {
  /** La ilustración de la bienvenida es una foto: llena la pantalla, detrás de todo (bienvenida-E09). */
  bienvenida: { lema: string; ilustracion: ImageSourcePropType };
  informativas: readonly [Informativa, Informativa, Informativa];
  /** Las etiquetas de los botones para avanzar: "Comenzar", la del mock, y "Continuar" (B10 de la auditoría). */
  botones: { comenzar: string; continuar: string };
}

export const contenidoDeBienvenida: ContenidoDeBienvenida = {
  bienvenida: {
    lema: 'Con seguridad y puntualidad, de tu cel a tu closet.',
    ilustracion: require('../../assets/bienvenida/fondo.jpg'),
  },
  informativas: [
    {
      titulo: 'Pide desde tu teléfono',
      texto: 'Elige una lavandería cercana, el servicio y la hora en que pasamos por tu ropa.',
      ilustracion: { dibujo: 'pedir' },
    },
    {
      titulo: 'Recogemos, lavamos y entregamos',
      texto: 'Pasamos a tu domicilio a la hora de recolección que elegiste y te regresamos tu ropa lista.',
      ilustracion: { dibujo: 'recoger' },
    },
    {
      titulo: 'Sigue tu pedido',
      texto: 'Te avisamos en cada paso: confirmado, recolectado, en proceso, listo y entregado.',
      ilustracion: { dibujo: 'seguir' },
    },
  ],
  botones: {
    comenzar: 'Comenzar',
    continuar: 'Continuar',
  },
};
