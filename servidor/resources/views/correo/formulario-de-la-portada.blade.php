{{-- El correo que entrega un envío de un formulario de la portada (landing-E22). El nombre del producto sale de la configuración; lo que escribió la persona va escapado. --}}
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $producto }}: {{ $formulario }}</title>
</head>
<body>
    <p>Llegó un envío del {{ mb_strtolower($formulario) }} de la página de {{ $producto }}.</p>
    <ul>
        @foreach ($campos as $campo)
            <li><strong>{{ $campo['etiqueta'] }}:</strong> <span style="white-space: pre-wrap">{{ $campo['valor'] }}</span></li>
        @endforeach
    </ul>
    <p>Para contestar, responde a este correo: la respuesta le llega a quien llenó el formulario.</p>
</body>
</html>
