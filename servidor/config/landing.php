<?php

/*
|--------------------------------------------------------------------------
| El contenido de la landing
|--------------------------------------------------------------------------
|
| NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2; ADR-0011; openspec/changes/landing/.
|
| Los textos y las imágenes de la portada son de EL CLIENTE (NSV-2026-001-v8.pdf:6:Cláusula III, inciso B; DD-117) y
| entran aquí como contenido, sin programar (NSV-2026-001-v8.pdf:23:ANEXO A, Sección A.7). Mientras no lleguen, cada
| uno va vacío y la portada muestra en su lugar el texto provisional de 'provisional', al final de este archivo, o, sin
| él o con LANDING_TEXTOS_PROVISIONALES apagado, un marcador de contenido de prueba. Los dos van marcados con
| data-de-prueba, para que la acreditación (landing-E03) compruebe que no queda ninguno. Nunca se inventa una promesa,
| un precio ni una cifra. Los testimonios y los logos de prensa se editan en el panel (ADR-0011).
|
| Los títulos de las secciones, los cuatro pasos y los títulos de los seis pilares son los del contrato y viven en la
| vista. El nombre del producto es APP_NAME (config/app.php); el WhatsApp es el de config/soporte.php.
|
*/

return [

    /*
     * El logo, como ruta dentro de public/. Por omisión, el símbolo aprobado por EL CLIENTE (C-63), en un archivo de
     * nombre neutro, como en la app (C-237): su versión de 192 píxeles, el triple de lo más que se muestra (64), que es
     * lo que pide la pantalla de un teléfono (medicion-E11). El original, de 1024, sigue en marca/logotipo.png.
     */
    'logo' => env('LANDING_LOGO', 'marca/logotipo-192.png'),

    /*
     * Sección 1, "Hero / Encabezado": el tagline y la imagen con el mockup de la app, como ruta dentro de public/, con
     * su texto alternativo. El mockup necesita pantallas terminadas de la app (landing-E04). El subtítulo, bajo el
     * tagline, es opcional: el A.2 no lo pide, así que sin él y sin texto provisional no se muestra nada.
     */
    'encabezado' => [
        'tagline' => env('LANDING_TAGLINE'),
        'subtitulo' => env('LANDING_SUBTITULO'),
        'imagen' => env('LANDING_IMAGEN_ENCABEZADO'),
        'imagen_texto' => env('LANDING_IMAGEN_ENCABEZADO_TEXTO', ''),
    ],

    /*
     * Sección 2, "¿Cómo funciona?": el texto bajo cada uno de los cuatro pasos del contrato, Pide → Recogemos → Lavamos
     * → Entregamos (landing-E05).
     */
    'como_funciona' => [
        'pide' => null,
        'recogemos' => null,
        'lavamos' => null,
        'entregamos' => null,
    ],

    /*
     * Sección 3, "Beneficios para usuarios": el texto de cada uno de los tres pilares del contrato (landing-E06). El
     * de precio no publica cifras mientras DD-010 siga abierta.
     */
    'beneficios_usuarios' => [
        'comodidad' => null,
        'precio' => null,
        'confianza' => null,
    ],

    /*
     * Sección 4, "Descarga la app": el enlace de cada tienda y el texto de su botón mientras no lo tenga (landing-E08 y
     * landing-E09). Los enlaces existen hasta que la app esté publicada (publicacion); solo se publica uno que sea una
     * dirección http o https. Qué dice el botón mientras tanto lo decide EL CLIENTE (DD-117).
     */
    'tiendas' => [
        'app_store' => [
            'enlace' => env('LANDING_APP_STORE_ENLACE'),
            'texto_sin_enlace' => env('LANDING_APP_STORE_TEXTO_SIN_ENLACE'),
        ],
        'google_play' => [
            'enlace' => env('LANDING_GOOGLE_PLAY_ENLACE'),
            'texto_sin_enlace' => env('LANDING_GOOGLE_PLAY_TEXTO_SIN_ENLACE'),
        ],
    ],

    /*
     * La imagen con el mockup de pantalla de "Descarga la app", como ruta dentro de public/, con su texto alternativo, y
     * la entrada bajo el título, opcional como el subtítulo del encabezado.
     */
    'descarga' => [
        'entrada' => env('LANDING_DESCARGA_ENTRADA'),
        'imagen' => env('LANDING_IMAGEN_DESCARGA'),
        'imagen_texto' => env('LANDING_IMAGEN_DESCARGA_TEXTO', ''),
    ],

    /*
     * Sección 5, "Lavanderías partner": el texto de la invitación a unirse (landing-E10).
     */
    'lavanderias' => [
        'invitacion' => env('LANDING_INVITACION_LAVANDERIAS'),
    ],

    /*
     * Sección 6, "Beneficios para socios": el texto de cada uno de los tres pilares del contrato (landing-E11). El de
     * cero gestión de cobranza promete que la plataforma cobra por el socio: no se escribe hasta que DD-013 cierre.
     */
    'beneficios_socios' => [
        'mas_clientes' => null,
        'pagos_seguros' => null,
        'cero_gestion_de_cobranza' => null,
    ],

    /*
     * Sección 7, "Cobertura": la tolerancia, en grados, con la que PostGIS simplifica el polígono de cada zona antes de
     * mandarlo a la portada. 0.0005 grados son unos 55 metros: no cambia la forma a la escala del mapa y quita los
     * vértices de más (landing-E12; App\Landing\ZonasDeLaCobertura).
     */
    'cobertura' => [
        'simplificacion' => (float) env('LANDING_COBERTURA_SIMPLIFICACION', 0.0005),
    ],

    /*
     * Sección 8, "Testimonios": los testimonios se editan en el panel (ADR-0011). Aquí va solo el texto del marcador de
     * posición que completa tres tarjetas mientras haya menos de tres activos (landing-E16); lo decide EL CLIENTE, para
     * que no se lea como una opinión real (DD-117).
     */
    'testimonios' => [
        'marcador' => env('LANDING_TESTIMONIO_MARCADOR'),
    ],

    /*
     * Sección 9, "Preguntas frecuentes": la ruta del archivo JSON con las preguntas y sus respuestas, absoluta o relativa
     * a la carpeta del servidor, como lista de {"pregunta": "…", "respuesta": "…"}. Se muestran a lo más ocho
     * (landing-E20; App\Landing\PreguntasFrecuentes).
     */
    'preguntas_frecuentes' => env('LANDING_PREGUNTAS_FRECUENTES'),

    /*
     * Sección 10, "Prensa / Reconocimientos": los logos de medios o menciones se editan en el panel, con su interruptor
     * de activo y su orden (ADR-0011). Aquí va solo el texto que muestra la sección mientras no haya ningún logo activo,
     * porque la sección no se oculta (landing-E18); lo decide EL CLIENTE, como los logos (DD-117).
     */
    'prensa' => [
        'sin_logos' => env('LANDING_PRENSA_SIN_LOGOS'),
    ],

    /*
     * Sección 11, "Contacto & Soporte": el correo de contacto, que confirma EL CLIENTE (DD-117). El número de WhatsApp
     * Business es el de config/soporte.php (SOPORTE_WHATSAPP, DD-082), el mismo del soporte de la app (landing-E23).
     */
    'contacto' => [
        'correo' => env('LANDING_CORREO_CONTACTO'),
        // La entrada bajo el título, opcional como el subtítulo del encabezado.
        'entrada' => env('LANDING_CONTACTO_ENTRADA'),
    ],

    /*
     * Sección 12, "Footer legal": el titular y el año del aviso de derechos de autor (landing-E25). Quién aparece como
     * titular y desde cuándo es DD-120: los derechos patrimoniales pasan a EL CLIENTE con el pago íntegro
     * (NSV-2026-001-v8.pdf:10:Cláusula IX). Los enlaces al aviso de privacidad y a los términos son las rutas de
     * textos-legales (config/textos_legales.php).
     */
    'derechos' => [
        'titular' => env('LANDING_DERECHOS_TITULAR'),
        'anio' => env('LANDING_DERECHOS_ANIO'),
    ],

    /*
     * La descripción para buscadores de cada página pública, por su nombre (medicion-E07;
     * openspec/changes/medicion-de-la-landing/). Los textos los aprueba EL CLIENTE (DD-117). Mientras no lleguen, fuera de
     * producción cada página lleva un marcador de contenido de prueba como descripción; en producción no lleva ninguna,
     * porque no se inventa (App\Medicion\DescripcionParaBuscadores). El título de cada página es el nombre del producto,
     * y el de los documentos legales y el de la página del borrado de la cuenta llevan además su nombre.
     */
    'descripciones' => [
        'portada' => env('LANDING_DESCRIPCION_PORTADA'),
        'aviso-de-privacidad' => env('LANDING_DESCRIPCION_AVISO_DE_PRIVACIDAD'),
        'terminos' => env('LANDING_DESCRIPCION_TERMINOS'),
        // La página para pedir el borrado de la cuenta (textos-legales-E06; adenda del 2026-11-24 de ADR-0005).
        'borrado-de-cuenta' => env('LANDING_DESCRIPCION_BORRADO_DE_CUENTA'),
    ],

    /*
     * Secciones 5 y 11: los formularios de interés de lavanderías y de contacto (landing-E21 y landing-E22).
     *
     * - destinos: el correo al que llega cada envío completo, con el proveedor de correo de ADR-0014 (la recomendación de
     *   DD-119). Son privados: no se muestran en la portada. A qué dirección llega cada uno lo dice EL CLIENTE (DD-119);
     *   sin dirección válida, el envío no se entrega y quien lo mandó lo sabe, como antes de la tarea 5.2.
     * - aviso: el aviso de datos personales que acompaña a los dos formularios, seguido del enlace al aviso de privacidad.
     *   Es de EL CLIENTE, el responsable de los datos (NSV-2026-001-v8.pdf:10:Cláusula X; DD-119).
     * - intentos: cuántos envíos acepta cada formulario de una misma dirección de internet por minuto y por hora, contra
     *   los envíos automáticos. Con el plan gratuito del proveedor (100 correos al día, ADR-0014), sin tope se acaba el
     *   día en minutos. No los pide el contrato.
     */
    'formularios' => [
        'destinos' => [
            'interes' => env('LANDING_FORMULARIO_INTERES_CORREO'),
            'contacto' => env('LANDING_FORMULARIO_CONTACTO_CORREO'),
        ],
        'aviso' => env('LANDING_FORMULARIOS_AVISO'),
        'intentos' => [
            'por_minuto' => (int) env('LANDING_FORMULARIOS_INTENTOS_POR_MINUTO', 5),
            'por_hora' => (int) env('LANDING_FORMULARIOS_INTENTOS_POR_HORA', 20),
        ],
    ],

    /*
     * Los textos provisionales: con LANDING_TEXTOS_PROVISIONALES encendido, que es lo de omisión, cada lugar de texto que
     * EL CLIENTE no ha llenado muestra el de 'provisional' en vez del marcador "Contenido de prueba: …", para que la
     * portada se lea como una landing terminada mientras llega el contenido final (DD-117). Siguen marcados con
     * data-de-prueba y data-provisional en el HTML, así que landing-E03 no se acredita con ninguno. Apagado, la portada
     * muestra los marcadores, que sirven para revisar con EL CLIENTE qué falta.
     *
     * Los escribió Claude el 2026-12-09, por encargo de Arthur, en la voz de vault/marca/entregables/guia-de-tono-de-voz
     * (al usuario de tú, a la lavandería de usted). Cada uno solo dice lo que ya obliga el contrato
     * (NSV-2026-001-v8.pdf:16-17:ANEXO A, Sección A.3, Módulo A): ningún precio, tiempo, cifra, opinión ni mención
     * inventados. Lo que depende de una decisión abierta no lleva texto provisional y conserva su marcador: el pilar
     * "cero gestión de cobranza" espera a DD-013. El tagline es la línea de la marca de EL CLIENTE (C-99; manual de
     * identidad 1.2), que aún no entrega como texto de la landing. Las ilustraciones provisionales del encabezado y de
     * "Descarga la app" son SVG hechos aquí, en resources/views/components/portada/ilustracion-*.blade.php.
     */
    'textos_provisionales' => (bool) env('LANDING_TEXTOS_PROVISIONALES', true),

    'provisional' => [
        'encabezado' => [
            'tagline' => 'Con seguridad y puntualidad, de tu cel a tu closet.',
            'subtitulo' => 'Pide desde tu celular, elige el día y la hora en que pasamos por tu ropa y sigue tu pedido hasta que vuelva a tu closet.',
        ],
        'como_funciona' => [
            'pide' => 'Elige una lavandería cerca de ti, el servicio que necesitas y el día y la hora en que pasamos por tu ropa.',
            'recogemos' => 'Pasamos por tu ropa a la dirección que elegiste, en la ventana de una hora que reservaste.',
            'lavamos' => 'Tu lavandería la lava como lo pediste. En la app ves cuándo está En proceso y cuándo está Lista.',
            'entregamos' => 'Te llevamos tu ropa limpia a la dirección que indicaste. Al final, calificas el servicio.',
        ],
        'beneficios_usuarios' => [
            'comodidad' => 'Pide desde tu celular, elige la ventana de una hora que te acomode y guarda tus direcciones favoritas.',
            'precio' => 'Ves el precio por kilo de cada lavandería y el total estimado antes de confirmar. Pagas con tarjeta o en OXXO.',
            'confianza' => 'Cada lavandería muestra su calificación y sus reseñas, y sigues tu pedido de Confirmado a Entregado.',
        ],
        'descarga' => [
            'entrada' => 'Pide tu servicio, paga y sigue tu pedido desde la app, para iPhone y Android.',
        ],
        'tiendas' => [
            'app_store' => ['texto_sin_enlace' => 'Próximamente'],
            'google_play' => ['texto_sin_enlace' => 'Próximamente'],
        ],
        'lavanderias' => [
            'invitacion' => '¿Tiene una lavandería en el estado de Durango, en Torreón o en Matamoros? Súmese a la app: le acercamos clientes de su zona y usted sigue lavando como sabe. Déjenos sus datos y le escribimos.',
        ],
        'beneficios_socios' => [
            'mas_clientes' => 'Su lavandería aparece en la app para las personas de su zona que buscan dónde lavar su ropa.',
            'pagos_seguros' => 'Sus clientes pagan dentro de la app, con tarjeta o en OXXO, por medio de Conekta. La app nunca guarda los datos de la tarjeta.',
        ],
        'testimonios' => [
            'marcador' => 'Aquí va la opinión de una persona que ya usó la app, con su autorización.',
        ],
        // La ruta del archivo de preguntas provisionales, con la misma forma que LANDING_PREGUNTAS_FRECUENTES.
        'preguntas_frecuentes' => 'resources/contenido/preguntas-frecuentes-provisionales.json',
        'prensa' => [
            'sin_logos' => 'Este espacio es para los medios y los reconocimientos que vayan llegando.',
        ],
        'contacto' => [
            'entrada' => '¿Tienes una duda o algo salió mal con tu pedido? Escríbenos por correo, por WhatsApp o con este formulario.',
        ],
        // Sin persona gramatical, porque lo comparten el formulario de la lavandería (de usted) y el de contacto (de tú).
        'formularios' => [
            'aviso' => 'Cómo se tratan los datos personales:',
        ],
    ],

];
