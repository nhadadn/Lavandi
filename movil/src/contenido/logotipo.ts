// El logotipo de la app, en un archivo de nombre neutro (decisión 20 del acta del 2026-11-20, C-237): la marca no se
// escribe en el código (CLAUDE.md §5). En el repositorio, assets/marca/logotipo.png es el marcador neutro de la
// plantilla (una copia de assets/splash-icon.png); la compilación local lo reemplaza por el logotipo de EL CLIENTE.
import type { ImageSourcePropType } from 'react-native';

export const LOGOTIPO: ImageSourcePropType = require('../../assets/marca/logotipo.png');

/**
 * El logotipo horizontal, símbolo y palabra, con las proporciones del manual de identidad (bienvenida-E09; C-362). En el
 * repositorio es un marcador neutro del mismo tamaño; la compilación local lo reemplaza por
 * vault/marca/visual/logotipo/, igual que el de arriba. La versión final la confirma EL CLIENTE (DD-059).
 */
export const LOGOTIPO_HORIZONTAL: ImageSourcePropType = require('../../assets/marca/logotipo-horizontal.png');

/** Lo ancho del logotipo horizontal entre su alto. */
export const PROPORCION_DEL_HORIZONTAL = 3.2948;
