{{--
    Una tarjeta de pilar o de paso: icono, título del contrato y el texto de EL CLIENTE de config/landing.php, por su
    clave (App\Landing\ContenidoDeLaPortada): el final, el provisional marcado con data-de-prueba o, sin ninguno, su
    marcador de contenido de prueba (DD-117). Con animado, el icono flota y se queda quieto con movimiento reducido
    (landing-E06 y landing-E07). El título va como hijo directo de la tarjeta, con data-titulo.
--}}
@props(['clave', 'titulo', 'icono', 'contenido' => null, 'animado' => false, 'como' => 'li', 'atributo' => 'data-pilar'])
@php
    $texto = app(\App\Landing\ContenidoDeLaPortada::class)->texto($contenido);
@endphp
<{{ $como }} {{ $attributes->class('tarjeta') }} {{ $atributo }}="{{ $clave }}">
    {{ $slot }}
    <span class="tarjeta__icono" aria-hidden="true">
        @if ($animado)
            <x-dynamic-component :component="'heroicon-o-'.$icono" class="icono icono--animado" aria-hidden="true" data-icono-animado />
        @else
            <x-dynamic-component :component="'heroicon-o-'.$icono" class="icono" aria-hidden="true" />
        @endif
    </span>
    <h3 class="tarjeta__titulo" data-titulo>{{ $titulo }}</h3>
    @if ($texto === null)
        <x-portada.de-prueba>texto de «{{ $titulo }}».</x-portada.de-prueba>
    @elseif ($texto['provisional'])
        <p class="tarjeta__texto" data-de-prueba data-provisional>{{ $texto['texto'] }}</p>
    @else
        <p class="tarjeta__texto">{{ $texto['texto'] }}</p>
    @endif
</{{ $como }}>
