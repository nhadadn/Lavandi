{{--
    Sección 4, "Descarga la app": botones de App Store y Google Play y mockup de pantalla (NSV-2026-001-v8.pdf:15:ANEXO
    A, Sección A.2). Cada botón lleva al enlace de su tienda que se configure; sin enlace, se muestra sin enlace y con
    el texto que se configure, o con su texto provisional, nunca con una dirección vacía (design.md, lectura 4): así no
    se ve roto antes de publicar la app. Cada botón se marca con data-tienda, que también usa la medición
    (medicion-de-la-landing). El mockup es de EL CLIENTE (DD-117); mientras no llegue, una ilustración provisional.

    Escenarios: landing-E08 y landing-E09 · Tarea 2.3
--}}
@php
    $contenido = app(\App\Landing\ContenidoDeLaPortada::class);
    $botones = app(\App\Landing\BotonesDeDescarga::class)->botones();
    $imagen = config('landing.descarga.imagen');
@endphp
<section class="seccion seccion--accion" id="descarga" data-seccion="descarga" aria-labelledby="titulo-descarga">
    <div class="contenedor descarga__rejilla">
        <div class="descarga__texto">
            <h2 class="seccion__titulo" id="titulo-descarga">Descarga la app</h2>
            <x-portada.texto clave="descarga.entrada" class="seccion__entrada" />

            <ul class="tiendas">
                @foreach ($botones as $boton)
                    @php
                        // El mismo texto que BotonesDeDescarga, o el provisional si EL CLIENTE no lo ha dado.
                        $texto = $contenido->texto('tiendas.'.$boton['clave'].'.texto_sin_enlace');
                    @endphp
                    <li>
                        @if ($boton['enlace'] !== null)
                            <a class="tienda" href="{{ $boton['enlace'] }}" data-tienda="{{ $boton['clave'] }}">
                                <x-heroicon-o-arrow-down-tray class="tienda__icono" aria-hidden="true" />
                                <span class="tienda__textos">
                                    <span class="tienda__previo">Descárgala en</span>
                                    <span class="tienda__nombre">{{ $boton['nombre'] }}</span>
                                </span>
                            </a>
                        @else
                            <span class="tienda tienda--sin-enlace" data-tienda="{{ $boton['clave'] }}">
                                <x-heroicon-o-clock class="tienda__icono" aria-hidden="true" />
                                <span class="tienda__textos">
                                    @if ($texto === null)
                                        <x-portada.de-prueba como="span" class="tienda__previo">texto del botón sin enlace.</x-portada.de-prueba>
                                    @elseif ($texto['provisional'])
                                        <span class="tienda__previo" data-de-prueba data-provisional>{{ $texto['texto'] }}</span>
                                    @else
                                        <span class="tienda__previo">{{ $texto['texto'] }}</span>
                                    @endif
                                    <span class="tienda__nombre">{{ $boton['nombre'] }}</span>
                                </span>
                            </span>
                        @endif
                    </li>
                @endforeach
            </ul>
        </div>

        <div class="descarga__visual">
            @if (filled($imagen))
                {{-- Más abajo en un teléfono: se pide al acercarse a ella (medicion-E11). --}}
                <img class="descarga__imagen" src="{{ asset($imagen) }}" alt="{{ config('landing.descarga.imagen_texto') }}" loading="lazy" decoding="async" data-imagen-descarga>
            @elseif ($contenido->conProvisionales())
                <x-portada.ilustracion-lavanderias data-imagen-descarga-de-prueba />
            @else
                <x-portada.de-prueba como="div" class="imagen-de-prueba" data-imagen-descarga-de-prueba>mockup de pantalla de la app.</x-portada.de-prueba>
            @endif
        </div>
    </div>
</section>
