{{--
    Sección 8, "Testimonios": 3 a 5 tarjetas de opiniones de usuarios beta, con marcador de posición en el lanzamiento
    (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2). Los testimonios se editan en el panel (ADR-0011) y son los únicos que
    salen aquí: ninguno se escribe en la vista ni en la configuración. Qué tarjetas se muestran lo decide
    App\Landing\TestimoniosDeLaPortada. El texto del marcador de posición lo decide EL CLIENTE (DD-117), con su texto
    provisional mientras no llegue, que dice que el lugar está reservado para que no se lea como una opinión real.

    Escenarios: landing-E15 y landing-E16 · Tarea 4.1
--}}
@php
    $tarjetas = app(\App\Landing\TestimoniosDeLaPortada::class)->tarjetas();
@endphp
<section class="seccion seccion--superficie" id="testimonios" data-seccion="testimonios" aria-labelledby="titulo-testimonios">
    <div class="contenedor">
        <div class="seccion__cabeza">
            <h2 class="seccion__titulo" id="titulo-testimonios">Testimonios</h2>
        </div>

        <ul class="rejilla">
            @foreach ($tarjetas as $testimonio)
                @if ($testimonio !== null)
                    <li class="tarjeta tarjeta--testimonio" data-testimonio>
                        <figure class="testimonio">
                            <x-heroicon-s-chat-bubble-bottom-center-text class="testimonio__comillas" aria-hidden="true" />
                            <blockquote class="testimonio__texto" data-texto>{{ $testimonio->texto }}</blockquote>
                            <figcaption class="testimonio__autor" data-autor>{{ $testimonio->autor }}</figcaption>
                        </figure>
                    </li>
                @else
                    <li class="tarjeta tarjeta--testimonio tarjeta--reservada" data-testimonio data-marcador>
                        <x-heroicon-o-chat-bubble-bottom-center-text class="testimonio__comillas" aria-hidden="true" />
                        <x-portada.texto clave="testimonios.marcador" class="tarjeta__texto" marcador="marcador de posición de un testimonio." />
                    </li>
                @endif
            @endforeach
        </ul>
    </div>
</section>
