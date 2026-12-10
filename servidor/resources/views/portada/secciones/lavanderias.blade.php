{{--
    Sección 5, "Lavanderías partner": invitación a lavanderías a unirse y formulario de interés (NSV-2026-001-v8.pdf:15:
    ANEXO A, Sección A.2). El texto de la invitación es de EL CLIENTE (DD-117), con su texto provisional mientras no
    llegue. Qué campos lleva el formulario y qué aviso de datos personales lo acompaña es DD-119: mientras tanto pide lo
    mínimo para responder (design.md, lectura 5). Un envío completo llega por correo al destino de la configuración
    (landing.formularios.destinos.interes; landing-E22).

    Escenarios: landing-E10, landing-E21 y landing-E22 · Tareas 2.4, 5.1 y 5.2
--}}
<section class="seccion seccion--superficie" id="lavanderias" data-seccion="lavanderias" aria-labelledby="titulo-lavanderias">
    <div class="contenedor dos-columnas">
        <div class="dos-columnas__texto">
            <h2 class="seccion__titulo" id="titulo-lavanderias">Lavanderías partner</h2>
            <x-portada.texto
                clave="lavanderias.invitacion"
                class="seccion__entrada"
                final="data-invitacion"
                prueba="data-invitacion-de-prueba"
                marcador="invitación a las lavanderías a unirse."
            />
        </div>

        <x-portada.formulario formulario="interes" :accion="route('portada.interes')" titulo="Formulario de interés" boton="Quiero sumar mi lavandería">
            <x-portada.campo formulario="interes" nombre="nombre" etiqueta="Tu nombre" autocompletar="name" />
            <x-portada.campo formulario="interes" nombre="lavanderia" etiqueta="Nombre de la lavandería" autocompletar="organization" />
            <x-portada.campo formulario="interes" nombre="correo" etiqueta="Correo electrónico" tipo="email" autocompletar="email" />
        </x-portada.formulario>
    </div>
</section>
