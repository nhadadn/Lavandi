{{--
    Sección 1, "Hero / Encabezado": logo, tagline, botón principal de descarga e imagen con el mockup de la app
    (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2). El nombre y el logo salen de la configuración (APP_NAME y
    landing.logo); el tagline, el subtítulo y la imagen son de EL CLIENTE (DD-117), con su texto provisional o su
    ilustración provisional mientras no lleguen (App\Landing\ContenidoDeLaPortada). El botón lleva a "Descarga la app",
    porque los enlaces de las tiendas no existen hasta publicar (design.md, lectura 1).

    Arriba, la barra fija: el logo y el nombre, que son el único h1 de la página, las anclas a las secciones y el botón
    de descarga. En el teléfono, las anclas van en un menú que se abre con <details>, sin JavaScript; portada.js solo lo
    cierra al elegir una sección. La landing no lleva entrada ni registro de cuentas: la app es la que los tiene.

    Escenario: landing-E04 · Tarea 2.1
--}}
@php
    $contenido = app(\App\Landing\ContenidoDeLaPortada::class);
    $imagen = config('landing.encabezado.imagen');
    $anclas = [
        'como-funciona' => 'Cómo funciona',
        'beneficios-usuarios' => 'Beneficios',
        'lavanderias' => 'Lavanderías',
        'cobertura' => 'Cobertura',
        'preguntas-frecuentes' => 'Preguntas',
        'contacto' => 'Contacto',
    ];
@endphp
<header class="encabezado" id="encabezado" data-seccion="encabezado">
    <div class="barra" data-barra>
        <div class="contenedor barra__fila">
            <h1 class="barra__marca">
                <img class="barra__logo" src="{{ asset(config('landing.logo')) }}" alt="" width="40" height="40" data-logo>
                <span>{{ config('app.name') }}</span>
            </h1>

            <nav class="barra__nav" aria-label="Secciones de la página">
                <ul class="barra__anclas">
                    @foreach ($anclas as $ancla => $nombre)
                        <li><a href="#{{ $ancla }}">{{ $nombre }}</a></li>
                    @endforeach
                </ul>
            </nav>

            <a class="boton boton--principal boton--chico barra__descarga" href="#descarga">Descarga la app</a>

            <details class="menu" data-menu>
                <summary class="menu__boton" aria-label="Menú">
                    <x-heroicon-o-bars-3 class="menu__icono menu__icono--abrir" aria-hidden="true" />
                    <x-heroicon-o-x-mark class="menu__icono menu__icono--cerrar" aria-hidden="true" />
                </summary>
                <nav class="menu__panel" aria-label="Secciones de la página">
                    <ul class="menu__anclas">
                        @foreach ($anclas as $ancla => $nombre)
                            <li><a href="#{{ $ancla }}">{{ $nombre }}</a></li>
                        @endforeach
                    </ul>
                    <a class="boton boton--principal menu__descarga" href="#descarga">Descarga la app</a>
                </nav>
            </details>
        </div>
    </div>

    <div class="contenedor encabezado__rejilla">
        <div class="encabezado__texto">
            <x-portada.texto clave="encabezado.tagline" class="encabezado__tagline" final="data-tagline" marcador="tagline." />
            <x-portada.texto clave="encabezado.subtitulo" class="encabezado__subtitulo" final="data-subtitulo" />

            <div class="encabezado__acciones">
                <a class="boton boton--principal boton--grande" href="#descarga" data-boton-principal>
                    <x-heroicon-o-device-phone-mobile class="boton__icono" aria-hidden="true" />
                    Descarga la app
                </a>
                <a class="boton boton--secundario boton--grande" href="#lavanderias">¿Tienes una lavandería?</a>
            </div>
        </div>

        <div class="encabezado__visual">
            @if (filled($imagen))
                {{-- La imagen más grande al abrir la portada en un teléfono: se pide primero (medicion-E11). --}}
                <img class="encabezado__imagen" src="{{ asset($imagen) }}" alt="{{ config('landing.encabezado.imagen_texto') }}" fetchpriority="high" decoding="async" data-imagen-encabezado>
            @elseif ($contenido->conProvisionales())
                <x-portada.ilustracion-seguimiento />
            @else
                <x-portada.de-prueba como="div" class="imagen-de-prueba">imagen con el mockup de la app.</x-portada.de-prueba>
            @endif
        </div>
    </div>
</header>
