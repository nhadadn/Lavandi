{{--
    El pie de toda página pública: arriba, el logo y el nombre del producto de la configuración, los atajos a las
    secciones de la portada y el enlace a la página para pedir el borrado de la cuenta, que Google Play pide que se
    encuentre (textos-legales-E06); abajo, la sección 12, el pie legal (publico.pie-legal; landing-E24 y landing-E25).

    Sin texto de EL CLIENTE ni provisional, porque las páginas de los documentos legales no admiten contenido de prueba
    (textos-legales-E02), y sin correo ni WhatsApp, que van en "Contacto & Soporte" y en la página del borrado. Los
    atajos van con la dirección completa de la portada, para que sirvan también desde los documentos legales.
--}}
@php
    $atajos = [
        'como-funciona' => '¿Cómo funciona?',
        'descarga' => 'Descarga la app',
        'lavanderias' => 'Lavanderías partner',
        'preguntas-frecuentes' => 'Preguntas frecuentes',
        'contacto' => 'Contacto & Soporte',
    ];
@endphp
<div class="pie">
    <div class="contenedor pie__rejilla">
        <a class="pie__marca" href="{{ route('portada') }}">
            <img class="pie__logo" src="{{ asset(config('landing.logo')) }}" alt="" width="40" height="40" loading="lazy" decoding="async">
            <span>{{ config('app.name') }}</span>
        </a>

        <nav class="pie__nav" aria-label="Atajos de la portada">
            <ul class="pie__enlaces">
                @foreach ($atajos as $ancla => $nombre)
                    <li><a href="{{ route('portada') }}#{{ $ancla }}">{{ $nombre }}</a></li>
                @endforeach
            </ul>
        </nav>

        <nav class="pie__nav" aria-label="Tu cuenta">
            <ul class="pie__enlaces">
                <li><a href="{{ route('textos-legales.borrado-de-cuenta') }}">Eliminar tu cuenta</a></li>
            </ul>
        </nav>
    </div>

    @include('publico.pie-legal')
</div>
