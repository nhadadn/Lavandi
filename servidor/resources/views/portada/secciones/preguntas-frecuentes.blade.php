{{--
    Sección 9, "Preguntas frecuentes": acordeón expandible con 6 a 8 preguntas (NSV-2026-001-v8.pdf:15:ANEXO A, Sección
    A.2). Cada respuesta empieza plegada y se despliega al tocar su pregunta, también con el teclado: es <details> con
    <summary>, que el navegador hace accesible sin JavaScript. Preguntas y respuestas son de EL CLIENTE (DD-117);
    mientras no lleguen, las provisionales de resources/contenido/, marcadas con data-de-prueba.

    Escenario: landing-E20 · Tarea 4.3
--}}
@php
    $fuente = app(\App\Landing\PreguntasFrecuentes::class);
    $preguntas = $fuente->todas();
    $provisionales = $preguntas === [];
    if ($provisionales) {
        $preguntas = $fuente->provisionales();
    }
@endphp
<section class="seccion" id="preguntas-frecuentes" data-seccion="preguntas-frecuentes" aria-labelledby="titulo-preguntas-frecuentes">
    <div class="contenedor dos-columnas dos-columnas--preguntas">
        <div class="dos-columnas__texto">
            <h2 class="seccion__titulo" id="titulo-preguntas-frecuentes">Preguntas frecuentes</h2>
            <p class="seccion__entrada">¿No encuentras tu respuesta? <a href="#contacto">Escríbenos</a>.</p>
        </div>

        @if ($preguntas === [])
            <x-portada.de-prueba>de 6 a 8 preguntas frecuentes con su respuesta.</x-portada.de-prueba>
        @else
            <div class="acordeon" @if ($provisionales) data-de-prueba data-provisional @endif>
                @foreach ($preguntas as $pregunta)
                    <details class="acordeon__pregunta" data-pregunta>
                        <summary class="acordeon__titulo">
                            <span>{{ $pregunta['pregunta'] }}</span>
                            <x-heroicon-o-chevron-down class="acordeon__flecha" aria-hidden="true" />
                        </summary>
                        <p class="acordeon__respuesta" data-respuesta>{{ $pregunta['respuesta'] }}</p>
                    </details>
                @endforeach
            </div>
        @endif
    </div>
</section>
