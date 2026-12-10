{{--
    Sección 2, "¿Cómo funciona?": paso a paso visual, Pide → Recogemos → Lavamos → Entregamos (NSV-2026-001-v8.pdf:15:
    ANEXO A, Sección A.2). Los nombres de los pasos son del contrato; el texto de cada uno, de EL CLIENTE (DD-117), con
    su texto provisional mientras no llegue. En el teléfono los pasos van uno bajo otro, unidos por una línea; en
    escritorio, en una fila.

    Escenario: landing-E05 · Tarea 2.2
--}}
@php
    $pasos = [
        ['clave' => 'pide', 'titulo' => 'Pide', 'icono' => 'device-phone-mobile'],
        ['clave' => 'recogemos', 'titulo' => 'Recogemos', 'icono' => 'truck'],
        ['clave' => 'lavamos', 'titulo' => 'Lavamos', 'icono' => 'sparkles'],
        ['clave' => 'entregamos', 'titulo' => 'Entregamos', 'icono' => 'home'],
    ];
@endphp
<section class="seccion seccion--superficie" id="como-funciona" data-seccion="como-funciona" aria-labelledby="titulo-como-funciona">
    <div class="contenedor">
        <div class="seccion__cabeza">
            <h2 class="seccion__titulo" id="titulo-como-funciona">¿Cómo funciona?</h2>
        </div>

        <ol class="pasos" data-pasos>
            @foreach ($pasos as $paso)
                <x-portada.pilar
                    class="paso"
                    atributo="data-paso"
                    :clave="$paso['clave']"
                    :titulo="$paso['titulo']"
                    :icono="$paso['icono']"
                    :contenido="'como_funciona.'.$paso['clave']"
                >
                    <span class="paso__numero" aria-hidden="true">{{ $loop->iteration }}</span>
                </x-portada.pilar>
            @endforeach
        </ol>
    </div>
</section>
