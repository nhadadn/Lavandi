{{--
    Sección 11, "Contacto & Soporte": correo, WhatsApp Business y formulario de contacto (NSV-2026-001-v8.pdf:15:ANEXO
    A, Sección A.2). El correo y el número salen de la configuración (App\Landing\MediosDeContacto); sin ellos, la
    sección muestra sus marcadores y ningún enlace vacío. El número es DD-082 y el correo, DD-117. Un envío completo del
    formulario llega por correo al destino de la configuración (landing.formularios.destinos.contacto; landing-E22), que
    dice EL CLIENTE (DD-119). La entrada bajo el título es opcional y de EL CLIENTE, con su texto provisional.

    Escenarios: landing-E21, landing-E22 y landing-E23 · Tareas 5.1, 5.2 y 5.3
--}}
@php
    $medios = app(\App\Landing\MediosDeContacto::class);
    $correo = $medios->correo();
    $whatsapp = $medios->whatsapp();
@endphp
<section class="seccion" id="contacto" data-seccion="contacto" aria-labelledby="titulo-contacto">
    <div class="contenedor dos-columnas">
        <div class="dos-columnas__texto">
            <h2 class="seccion__titulo" id="titulo-contacto">Contacto &amp; Soporte</h2>
            <x-portada.texto clave="contacto.entrada" class="seccion__entrada" />

            <ul class="contacto__medios">
                <li>
                    @if ($correo !== null)
                        <a class="contacto__medio" href="{{ $correo['enlace'] }}" data-contacto="correo">
                            <span class="contacto__icono" aria-hidden="true"><x-heroicon-o-envelope class="boton__icono" /></span>
                            <span class="contacto__textos">
                                <span class="contacto__tipo">Correo</span>
                                <span class="contacto__valor">{{ $correo['correo'] }}</span>
                            </span>
                        </a>
                    @else
                        <x-portada.de-prueba data-contacto-de-prueba>correo de contacto.</x-portada.de-prueba>
                    @endif
                </li>
                <li>
                    @if ($whatsapp !== null)
                        <a class="contacto__medio" href="{{ $whatsapp }}" data-contacto="whatsapp">
                            <span class="contacto__icono" aria-hidden="true"><x-heroicon-o-chat-bubble-left-right class="boton__icono" /></span>
                            <span class="contacto__textos">
                                <span class="contacto__tipo">WhatsApp Business</span>
                                <span class="contacto__valor">Escríbenos por WhatsApp</span>
                            </span>
                        </a>
                    @else
                        <x-portada.de-prueba data-contacto-de-prueba>número de WhatsApp Business.</x-portada.de-prueba>
                    @endif
                </li>
            </ul>
        </div>

        <x-portada.formulario formulario="contacto" :accion="route('portada.contacto')" titulo="Formulario de contacto" boton="Enviar mensaje">
            <x-portada.campo formulario="contacto" nombre="nombre" etiqueta="Tu nombre" autocompletar="name" />
            <x-portada.campo formulario="contacto" nombre="correo" etiqueta="Correo electrónico" tipo="email" autocompletar="email" />
            <x-portada.campo formulario="contacto" nombre="mensaje" etiqueta="Mensaje" multilinea />
        </x-portada.formulario>
    </div>
</section>
