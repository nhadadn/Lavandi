{{--
    ILUSTRACIÓN PROVISIONAL del encabezado, en lugar de la "imagen con el mockup de la app" que entrega EL CLIENTE
    (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2; DD-117). La dibujó Claude el 2026-12-09: un teléfono con el seguimiento
    de un pedido por sus cinco estados del contrato (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #12), sin
    nombres, horas ni precios: las barras grises ocupan el lugar de los datos. No es una captura de la app.

    Va marcada con data-de-prueba, así que landing-E03 no se acredita con ella. Los colores son clases de portada.css,
    con los tokens (ADR-0013); el texto, con las letras de la marca. Sin peticiones: el SVG va dentro del HTML.
--}}
<div {{ $attributes->class('ilustracion ilustracion--seguimiento') }} role="img" aria-label="Ilustración provisional: el seguimiento de un pedido en la app" data-de-prueba data-provisional>
    <svg viewBox="0 0 360 520" font-size="14" aria-hidden="true" focusable="false">
        <rect class="il-cuerpo" x="78" y="16" width="228" height="476" rx="38"/>
        <rect class="il-pantalla" x="89" y="27" width="206" height="454" rx="29"/>
        <rect class="il-cuerpo" x="160" y="38" width="64" height="12" rx="6"/>
        <text class="il-titulo" x="108" y="92" font-size="20">Tu pedido</text>
        <rect class="il-esqueleto" x="108" y="104" width="104" height="8" rx="4"/>
        <rect class="il-tarjeta" x="100" y="126" width="184" height="236" rx="16"/>
        <path class="il-linea" d="M124 158v176" stroke-width="3"/>
        <circle class="il-confirmado" cx="124" cy="158" r="9"/>
        <circle class="il-recolectado" cx="124" cy="202" r="9"/>
        <circle class="il-en-proceso" cx="124" cy="246" r="9"/>
        <circle class="il-listo-halo" cx="124" cy="290" r="15"/>
        <circle class="il-listo" cx="124" cy="290" r="9"/>
        <circle class="il-pendiente" cx="124" cy="334" r="8" stroke-width="2"/>
        <path class="il-palomita" d="M120 158l3 3 5-6M120 202l3 3 5-6M120 246l3 3 5-6M120 290l3 3 5-6" stroke-width="2.5"/>
        <text class="il-texto" x="144" y="163">Confirmado</text>
        <text class="il-texto" x="144" y="207">Recolectado</text>
        <text class="il-texto" x="144" y="251">En proceso</text>
        <text class="il-texto il-texto--fuerte" x="144" y="295">Listo</text>
        <text class="il-texto il-texto--suave" x="144" y="339">Entregado</text>
        <rect class="il-tarjeta" x="100" y="378" width="184" height="78" rx="16"/>
        <circle class="il-acento" cx="130" cy="417" r="15"/>
        <rect class="il-esqueleto" x="154" y="404" width="104" height="9" rx="4.5"/>
        <rect class="il-esqueleto" x="154" y="421" width="68" height="9" rx="4.5"/>
        <rect class="il-sombra" x="180" y="404" width="172" height="58" rx="16"/>
        <rect class="il-aviso" x="176" y="398" width="172" height="58" rx="16"/>
        <circle class="il-accion" cx="204" cy="427" r="14"/>
        <path class="il-palomita" d="M198 427l4 4 7-8" stroke-width="2.5"/>
        <text class="il-texto il-texto--fuerte" x="226" y="423">Tu pedido</text>
        <text class="il-texto" x="226" y="441">está Listo</text>
    </svg>
</div>
