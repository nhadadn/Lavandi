<?php

/*
|--------------------------------------------------------------------------
| El territorio del contrato
|--------------------------------------------------------------------------
|
| Los estados y los municipios que carga el comando direcciones:cargar-catalogo desde el archivo de Correos de México
| (openspec/changes/direcciones/design.md, "La carga del catálogo"; C-238).
|
| NSV-2026-001-v8.pdf:4:Cláusula I: la totalidad del Estado de Durango y los municipios de Torreón y Matamoros,
| Coahuila. Cambiarlo es Orden de Cambio (NSV-2026-001-v8.pdf:8:Cláusula IV).
|
| Las claves son las del archivo: c_estado y c_mnpio. Se verificaron contra los archivos de Durango y de Coahuila de
| Zaragoza descargados el 2026-11-21 (grado E). El comando compara cada nombre con el del archivo, sin acentos ni
| mayúsculas, y no carga nada si no coinciden: una clave equivocada no carga otro municipio en silencio.
|
| Las claves van entre comillas: '05' y '035' llevan el cero a la izquierda.
|
*/

return [

    'estados' => [
        '10' => ['nombre' => 'Durango', 'municipios' => '*'],
        '05' => ['nombre' => 'Coahuila de Zaragoza', 'municipios' => ['035' => 'Torreón', '017' => 'Matamoros']],
    ],

    /*
    | La caja que contiene el territorio, en grados, para acotar las sugerencias mientras se escribe la dirección (C-292):
    | la del Estado de Durango que dio Nominatim el 2026-12-14 (de 22.345 a 26.845 de latitud y de -107.210 a -102.473
    | de longitud), redondeada hacia fuera. Matamoros, Coahuila, cae dentro, y Torreón está entre los dos
    | (vault/evidencias/direcciones/consultas-a-nominatim-y-photon.md). La caja incluye pedazos de otros estados: las
    | sugerencias que caen fuera del catálogo se quitan después.
    */
    'caja' => ['sur' => 22.3, 'oeste' => -107.3, 'norte' => 26.9, 'este' => -102.4],

    /*
    | Los municipios cuyas calles salen primero cuando la persona escribe una dirección y no hay un punto cercano (C-359;
    | direcciones-E32): Torreón, Gómez Palacio, Lerdo y Matamoros, que son La Laguna, y Durango. Solo ordena: los demás
    | municipios del territorio siguen saliendo, después. Son claves del catálogo, estado y municipio juntos.
    */
    'primero' => ['05035', '10007', '10012', '05017', '10005'],

];
