{{--
    Un formulario de la portada, el de interés de lavanderías o el de contacto (NSV-2026-001-v8.pdf:15:ANEXO A, Sección
    A.2, secciones 5 y 11), con lo que comparten los dos:

    - el aviso de cómo terminó el último envío, dicho con texto y con role="status" (FormularioDeLaPortadaController):
      entregado (landing-E22), sin destino mientras EL CLIENTE no diga la dirección (DD-119), no entregado si el correo
      no se pudo mandar, o demasiados envíos seguidos de la misma conexión;
    - sus campos, que van en el contenido del componente;
    - el campo trampa contra envíos automáticos: está en el HTML pero no se ve, no se alcanza con el teclado y los
      lectores de pantalla lo saltan. Una persona lo deja vacío; un programa que llena todo, no, y su envío no se entrega;
    - el aviso de datos personales, de EL CLIENTE (landing.formularios.aviso; DD-119), o su texto provisional, seguido
      del enlace al aviso de privacidad; sin ninguno, su marcador de contenido de prueba;
    - y un solo botón de envío.
--}}
@props(['formulario', 'accion', 'titulo', 'boton' => 'Enviar'])
@php
    $aviso = app(\App\Landing\ContenidoDeLaPortada::class)->texto('formularios.aviso');
    $estado = session('envio_de_la_portada');
    $estado = is_array($estado) && ($estado['formulario'] ?? null) === $formulario ? $estado['estado'] : null;
    $mensajes = [
        'interes' => ['entregado' => 'Listo, recibimos los datos de su lavandería.'],
        'contacto' => ['entregado' => 'Listo, recibimos tu mensaje.'],
    ];
@endphp
<form {{ $attributes->class('formulario') }} method="post" action="{{ $accion }}" data-formulario="{{ $formulario }}" novalidate>
    @csrf
    <h3 class="formulario__titulo">{{ $titulo }}</h3>

    @if ($estado === 'entregado')
        <p class="aviso aviso--exito" role="status" data-envio-entregado>
            <x-heroicon-o-check-circle class="aviso__icono" aria-hidden="true" />
            <span>{{ $mensajes[$formulario]['entregado'] ?? 'Listo, recibimos tu envío.' }}</span>
        </p>
    @elseif ($estado === 'no_entregado')
        <p class="aviso aviso--error" role="status" data-envio-no-entregado>
            <x-heroicon-o-exclamation-triangle class="aviso__icono" aria-hidden="true" />
            <span>No se pudo enviar el formulario. Vuelve a intentarlo más tarde.</span>
        </p>
    @elseif ($estado === 'limitado')
        <p class="aviso aviso--error" role="status" data-envio-limitado>
            <x-heroicon-o-exclamation-triangle class="aviso__icono" aria-hidden="true" />
            <span>Llegaron muchos envíos seguidos desde tu conexión. Espera un minuto y vuelve a intentarlo.</span>
        </p>
    @elseif ($estado === 'sin_destino')
        {{-- Mientras EL CLIENTE no diga a qué correo llega (DD-119): dice que no se entregó, en vez de una confirmación que no sería cierta. --}}
        <p class="aviso" role="status" data-envio-sin-destino>
            <x-heroicon-o-information-circle class="aviso__icono" aria-hidden="true" />
            <span>Este formulario todavía no tiene destino: tu envío no se entregó.</span>
        </p>
    @endif

    {{ $slot }}

    <div class="trampa" aria-hidden="true">
        <label for="campo-{{ $formulario }}-sitio-web">Deja vacío este campo</label>
        <input id="campo-{{ $formulario }}-sitio-web" name="{{ $formulario }}[{{ \App\Http\Requests\FormularioDeLaPortadaRequest::TRAMPA }}]" type="text" value="" tabindex="-1" autocomplete="off" data-trampa>
    </div>

    @if ($aviso === null)
        <x-portada.de-prueba class="formulario__aviso">aviso de datos personales del formulario.</x-portada.de-prueba>
    @else
        <p class="formulario__aviso" @if ($aviso['provisional']) data-de-prueba data-provisional @endif>
            {{ $aviso['texto'] }}
            <a href="{{ route('textos-legales.aviso-de-privacidad') }}">{{ config('textos_legales.documentos.aviso-de-privacidad.titulo') }}</a>
        </p>
    @endif

    <button class="boton boton--principal boton--grande formulario__enviar" type="submit">{{ $boton }}</button>
</form>
