{{-- La versión en texto del correo que entrega un envío de un formulario de la portada (landing-E22). --}}
Llegó un envío del {!! mb_strtolower($formulario) !!} de la página de {!! $producto !!}.

@foreach ($campos as $campo)
{!! $campo['etiqueta'] !!}: {!! $campo['valor'] !!}
@endforeach

Para contestar, responde a este correo: la respuesta le llega a quien llenó el formulario.
