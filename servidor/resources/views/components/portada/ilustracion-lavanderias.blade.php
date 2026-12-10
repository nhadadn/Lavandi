{{--
    ILUSTRACIÓN PROVISIONAL de "Descarga la app", en lugar del "mockup de pantalla" que entrega EL CLIENTE
    (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2; DD-117). La dibujó Claude el 2026-12-09: un teléfono con las lavanderías
    cercanas en un mapa y su calificación (NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #3 y #5), sin nombres
    ni precios: las barras grises ocupan el lugar de los datos. No es una captura de la app.

    Va marcada con data-de-prueba, así que landing-E03 no se acredita con ella. Los colores son clases de portada.css,
    con los tokens (ADR-0013). Sin peticiones: el SVG va dentro del HTML.
--}}
<div {{ $attributes->class('ilustracion ilustracion--lavanderias') }} role="img" aria-label="Ilustración provisional: las lavanderías cercanas en la app" data-de-prueba data-provisional>
    <svg viewBox="0 0 320 480" font-size="14" aria-hidden="true" focusable="false">
        <circle class="il-fondo-claro" cx="160" cy="250" r="150"/>
        <rect class="il-cuerpo" x="50" y="10" width="220" height="460" rx="36"/>
        <rect class="il-pantalla" x="60" y="20" width="200" height="440" rx="28"/>
        <rect class="il-cuerpo" x="128" y="31" width="64" height="12" rx="6"/>
        <text class="il-titulo" x="78" y="84" font-size="20">Lavanderías</text>
        <text class="il-texto il-texto--suave" x="78" y="104">cerca de ti</text>
        <rect class="il-mapa" x="72" y="118" width="176" height="96" rx="12"/>
        <path class="il-calle" d="M78 174c36-22 66 6 104-16s46-10 60-6M130 124l24 84M198 124l-12 84" stroke-width="6"/>
        <circle class="il-accion" cx="110" cy="160" r="9"/>
        <circle class="il-accion" cx="176" cy="146" r="9"/>
        <circle class="il-accion" cx="214" cy="190" r="9"/>
        <circle class="il-pantalla" cx="110" cy="160" r="3.5"/>
        <circle class="il-pantalla" cx="176" cy="146" r="3.5"/>
        <circle class="il-pantalla" cx="214" cy="190" r="3.5"/>
        <rect class="il-tarjeta" x="72" y="228" width="176" height="56" rx="12"/>
        <rect class="il-tarjeta" x="72" y="294" width="176" height="56" rx="12"/>
        <rect class="il-tarjeta" x="72" y="360" width="176" height="56" rx="12"/>
        <circle class="il-acento" cx="98" cy="256" r="12"/>
        <circle class="il-fondo" cx="98" cy="322" r="12"/>
        <circle class="il-acento" cx="98" cy="388" r="12"/>
        <rect class="il-esqueleto" x="120" y="244" width="96" height="8" rx="4"/>
        <rect class="il-esqueleto" x="120" y="310" width="80" height="8" rx="4"/>
        <rect class="il-esqueleto" x="120" y="376" width="100" height="8" rx="4"/>
        <path class="il-estrellas" d="M124 266h39M124 332h39M124 398h39" stroke-width="7" stroke-dasharray="0 9.5"/>
        <rect class="il-accion" x="72" y="426" width="176" height="24" rx="12"/>
    </svg>
</div>
