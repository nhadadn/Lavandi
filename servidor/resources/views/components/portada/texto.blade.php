{{--
    Un texto de EL CLIENTE en la portada, por su clave de config/landing.php (App\Landing\ContenidoDeLaPortada; DD-117):

    - el de EL CLIENTE, con el atributo de "final" si se da (data-tagline, data-invitacion…);
    - el provisional, marcado con data-de-prueba y data-provisional, con el atributo de "prueba" si se da: se lee como
      texto terminado, pero landing-E03 no se acredita mientras quede uno;
    - sin ninguno de los dos, el marcador "Contenido de prueba: …" con el texto de "marcador"; o nada, si no se da
      "marcador", porque el lugar es opcional (el subtítulo del encabezado, las entradas de las secciones).
--}}
@props(['clave', 'como' => 'p', 'marcador' => null, 'final' => null, 'prueba' => null])
@php
    $contenido = app(\App\Landing\ContenidoDeLaPortada::class)->texto($clave);
    $extra = $contenido !== null && ! $contenido['provisional'] ? $final : $prueba;
    $atributos = $extra === null ? $attributes : $attributes->merge([$extra => '']);
@endphp
@if ($contenido === null)
    @if ($marcador !== null)
        <{{ $como }} {{ $atributos->class('de-prueba') }} data-de-prueba>Contenido de prueba: {{ $marcador }}</{{ $como }}>
    @endif
@elseif ($contenido['provisional'])
    <{{ $como }} {{ $atributos }} data-de-prueba data-provisional>{{ $contenido['texto'] }}</{{ $como }}>
@else
    <{{ $como }} {{ $atributos }}>{{ $contenido['texto'] }}</{{ $como }}>
@endif
