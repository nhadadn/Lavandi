# -*- coding: utf-8 -*-
"""Una presentación por cada pieza del kit que hoy es documento: 00 a 03, 05 a 09 y 11.

    python herramientas/kit-de-prospeccion/presentaciones_por_pieza.py           # todas
    python herramientas/kit-de-prospeccion/presentaciones_por_pieza.py 02 11     # solo esas

Salen en vault/cliente/kit-de-prospeccion/diapositivas/, cada una en PDF (letras de la marca incrustadas) y en
PowerPoint (una imagen por lámina, como la pieza 12). El diseño y el armado son los de presentacion_completa.py.

Lo pidió Nadir el 2026-12-04 (C-264): EL CLIENTE quiere mostrar cada pieza del kit en diapositivas. El texto es el
mismo de piezas.py, pasado a láminas: **si cambia el texto de una pieza, se cambia en los dos archivos.** Los datos
que decide EL CLIENTE salen de pendientes.json y se ven en amarillo mientras falten (regla 3 del encargo).
No llevan presentación: la 04 y la 12, que ya lo son, y la 10, que es el Excel donde se capturan los resultados.
"""
import base64
import os
import sys
import tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)

from base import ETIQUETA_PENDIENTE, ICONOS, RAIZ, documento, e, faltan, firma_nazmelia, hueco, lockup, pendiente  # noqa: E402
from piezas import CUANTAS, FUNDADORAS, GUIA_TIPOS, TIPOS, ZONA  # noqa: E402
from presentacion_completa import CSS as CSS_BASE, chrome, escribir, pasos_html  # noqa: E402

SALIDA = os.path.join(RAIZ, 'vault', 'cliente', 'kit-de-prospeccion', 'diapositivas')
KIT = os.path.join(RAIZ, 'vault', 'cliente', 'kit-de-prospeccion')

CSS = CSS_BASE + """
.lam .entrada-g { font-size: 22px; line-height: 1.4; color: var(--tinta-2); max-width: 1060px; }
ul.lista-g { margin: 0; padding-left: 28px; display: grid; gap: 14px; font-size: 23px; line-height: 1.35; color: var(--tinta-2); max-width: 1100px; }
ul.lista-g li::marker { color: var(--agua); }
ul.lista-g.chica { font-size: 20px; gap: 10px; }
.rejilla-g { display: grid; gap: 18px; }
.rejilla-g.c2 { grid-template-columns: 1fr 1fr; } .rejilla-g.c3 { grid-template-columns: repeat(3, 1fr); } .rejilla-g.c4 { grid-template-columns: repeat(4, 1fr); }
.tj { background: var(--hueso); border-radius: 16px; padding: 22px 24px; display: grid; gap: 10px; align-content: start; font-size: 19px; line-height: 1.35; color: var(--tinta-2); }
.tj.suave { background: var(--cielo-suave); } .tj.limon { background: var(--limon-suave); } .tj.borde { background: #fff; border: 1px solid var(--linea); }
.tj h3 { font: 800 23px/1.25 var(--f-display); color: var(--tinta); margin: 0; }
.tj .icono { width: 48px; height: 48px; }
.tj ul { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
.dice-g { font: 600 25px/1.4 var(--f-texto); color: var(--tinta); background: var(--cielo-suave); border-left: 6px solid var(--agua); border-radius: 6px 16px 16px 6px; padding: 18px 24px; max-width: 1100px; }
.globo-g { background: #DCF3E4; border-radius: 22px 22px 22px 4px; padding: 24px 30px; font-size: 24px; line-height: 1.45; color: var(--tinta); max-width: 980px; box-shadow: 0 2px 6px rgba(0,0,0,.06); }
.cuando { font-size: 20px; color: var(--tenue); }
.pasos-l { display: grid; gap: 18px; }
.pasos-l .paso { display: grid; grid-template-columns: 46px 1fr; gap: 18px; align-items: start; }
.pasos-l .num { width: 46px; height: 46px; font-size: 21px; }
.pasos-l h3 { font: 800 23px/1.2 var(--f-display); margin: 0 0 4px; }
.pasos-l p { font-size: 20px; line-height: 1.35; color: var(--tinta-2); margin: 0; }
.pasos-l .dice { font-weight: 600; color: var(--tinta); }
.preg { display: grid; gap: 14px; }
.preg .q { display: grid; grid-template-columns: 40px 1fr; gap: 14px; align-items: start; }
.preg .n { font: 900 26px/1.2 var(--f-display); color: var(--agua-profundo); }
.preg .txt { font: 700 22px/1.3 var(--f-texto); color: var(--tinta); }
.preg .ops { font-size: 17px; color: var(--tenue); margin-top: 4px; }
.tabla-g { width: 100%; border-collapse: collapse; font-size: 19px; }
.tabla-g th { text-align: left; font: 700 14px/1.2 var(--f-texto); letter-spacing: .06em; text-transform: uppercase; color: var(--tenue); border-bottom: 2px solid var(--tinta); padding: 8px 10px; }
.tabla-g td { border-bottom: 1px solid var(--linea); padding: 10px; vertical-align: top; color: var(--tinta-2); }
.fila-t { display: grid; grid-template-columns: 210px 1fr; gap: 20px; align-items: start; border-bottom: 1px solid var(--linea); padding-bottom: 10px; }
.fila-t .et { font: 700 14px/1.6 var(--f-texto); letter-spacing: .08em; text-transform: uppercase; color: var(--agua-profundo); }
.fila-t p { font-size: 19px; line-height: 1.35; color: var(--tinta-2); margin: 0; }
.estado-g { font: 700 16px/1 var(--f-texto); padding: 8px 14px; border-radius: 99px; background: var(--cielo-suave); color: var(--agua-profundo); }
.cabeza-tipo { display: flex; align-items: center; gap: 18px; }
.imagen-wa { height: 430px; border-radius: 16px; box-shadow: 0 6px 18px rgba(23,28,33,.15); }
.firma-g { margin-top: auto; margin-bottom: 44px; background: #20292C; color: #F1EDE8; border-radius: 14px; padding: 18px 26px; display: flex; justify-content: space-between; align-items: center; font: 400 17px/1.4 "Hanken Grotesk", sans-serif; }
.firma-g img { width: 170px; display: block; }
.firma-g .clave { color: #C75B39; margin-right: 6px; }
"""


# ------------------------------------------------------------------ Piezas de lámina (reciben HTML ya escapado)
def L(cuerpo, clase='', notas=''):
    return (cuerpo, clase, notas)


def portada(ceja, titulo, texto):
    return L('<div class="portada-cuerpo">%s<p class="ceja grande">%s</p><h1 class="titulo-portada">%s</h1><p class="texto">%s</p></div>'
             % (lockup(), ceja, titulo, texto), 'portada')


def titulo(h1, entrada=''):
    return '<h1>%s</h1>%s' % (h1, '<p class="entrada-g">%s</p>' % entrada if entrada else '')


def lista(items, chica=False):
    return '<ul class="lista-g%s">%s</ul>' % (' chica' if chica else '', ''.join('<li>%s</li>' % i for i in items))


def tarjetas(items, cols=2):
    """items: (clase, icono o None, título, cuerpo)."""
    return '<div class="rejilla-g c%d">%s</div>' % (cols, ''.join(
        '<div class="tj %s">%s<h3>%s</h3>%s</div>' % (c, ICONOS[i] if i else '', t, b) for c, i, t, b in items))


def preguntas(items, desde=1):
    """items: (pregunta, opciones o '')."""
    return '<div class="preg">%s</div>' % ''.join(
        '<div class="q"><span class="n">%d</span><div><div class="txt">%s</div>%s</div></div>' % (
            n, q, '<div class="ops">%s</div>' % o if o else '') for n, (q, o) in enumerate(items, desde))


def filas(pares):
    return '<div class="rejilla-g">%s</div>' % ''.join('<div class="fila-t"><span class="et">%s</span><p>%s</p></div>' % (a, b) for a, b in pares)


def ops(*xs):
    return ' · '.join(e(x) for x in xs)


# ------------------------------------------------------------------ 00. Guía del kit
def guia_kit():
    grupos = [
        ('Lavanderías, a distancia', [('Cómo hablarle a cada lavandería', 'Cinco tipos de lavandería y qué decirle a cada uno. Se lee antes de llamar.'),
                                      ('Hoja de presentación', 'Se manda por WhatsApp o se deja impresa.'),
                                      ('Guion de llamada', 'Para la primera llamada: presentarse y conseguir una visita.'),
                                      ('Mensajes de WhatsApp e imagen', 'Primer contacto, seguimiento y bienvenida.')]),
        ('Lavanderías, en persona', [('Presentación para la visita', 'Para enseñar en el teléfono o una tableta. Hay una corta (pieza 4) y una completa con las pantallas de la app (pieza 12).'),
                                     ('Hoja de visita', 'Qué observar y qué preguntar. Una por visita.'),
                                     ('Carta de interés', 'La firma la lavandería que quiere ser fundadora. No la obliga a nada.'),
                                     ('Formato de registro', 'Los datos para darla de alta, cuando la aplicación esté por abrir.')]),
        ('Para comprobar el negocio', [('Entrevista a personas', 'Diez minutos con gente de la zona: ¿pedirían por una aplicación?'),
                                       ('Libro de resultados', 'Donde se pasan visitas y entrevistas. El resumen se calcula solo.')]),
        ('Para explorar', [('Conversación con personas que lavan en casa', 'Solo para escuchar: todavía no se les puede sumar. Con sus respuestas usted decide, por escrito, si se suman.')]),
    ]
    ruta = ['Lavandi arranca en Durango y en La Laguna a la vez. La semilla es Durango capital: la meta para abrir es 100 de sus 152 lavanderías, y 78 tienen teléfono. Vea en la lista de qué tipo es cada una y llame con el guion.',
            'Si no contesta o lo pide, mande los mensajes de WhatsApp con la imagen.',
            'Visite con la presentación y la hoja de visita. Escuche primero.',
            'Si dice que sí, firme con ella la carta de interés y mande el mensaje de bienvenida.',
            'Pase el resultado a la lista y la hoja de visita al libro de resultados el mismo día.']
    tabla = ''.join('<tr><td>%s</td><td>%s</td></tr>' % (e(ETIQUETA_PENDIENTE[c][:1].upper() + ETIQUETA_PENDIENTE[c][1:]), pendiente(c)) for c in ETIQUETA_PENDIENTE)
    firma = ('<div class="firma-g"><span><span class="clave">◣</span>Preparado por el equipo de Nazmelia para Lavandi<br>'
             '<span style="color:#A9B1B4">Nazmelia, a cargo del desarrollo de la plataforma</span></span><img src="%s" alt="Nazmelia"></div>' % firma_nazmelia())
    return [
        portada('Guía del kit', 'Kit para sumar lavanderías y comprobar el negocio',
                'Qué pieza usar con quién y en qué orden, para invitar lavanderías y preguntarle a la gente si usaría Lavandi.'),
        L(titulo('Qué hay en el kit') + tarjetas([('borde', None, e(g), '<ul>%s</ul>' % ''.join('<li><strong>%s.</strong> %s</li>' % (e(n), e(d)) for n, d in ps))
                                                  for g, ps in grupos], 2)),
        L(titulo('El camino con cada lavandería') + pasos_html([e(r) for r in ruta])),
        L(titulo('Lo que prometemos y lo que no') + tarjetas([
            ('suave', None, 'Lo que sí prometemos', lista([e(x) for x in ['Cobra sin perseguir pagos: el cliente paga en la aplicación.',
                                                                           'Sus pedidos en un solo lugar: acepta, rechaza y marca en qué va cada uno.',
                                                                           'Ella decide su horario y sus servicios.',
                                                                           'Su nombre a la vista: Lavandi no lava, lavan sus socios.']], True)),
            ('limon', None, 'Lo que no prometemos', lista([e(x) for x in ['Un número de pedidos o de clientes. Otras empresas lo prometieron y perdieron la confianza de las lavanderías.',
                                                                          'Una fecha de apertura que no esté confirmada por escrito.',
                                                                          'Qué pasa si se daña una prenda, hasta tenerlo por escrito.',
                                                                          'Lo que la aplicación no va a tener: repartir con Rappi, DiDi o Uber, o cobrar por prenda. No está contratado.']], True))], 2)),
        L(titulo('Lo que falta antes de usar el kit', 'Donde una pieza dice «Por definir», falta un dato que decide usted. Mientras quede uno, esa pieza no se le entrega a una lavandería.')
          + '<table class="tabla-g"><tr><th>Dato</th><th>Estado</th></tr>%s</table>' % tabla),
        L(titulo('Por escrito antes de dar de alta a las lavanderías') + lista([e(x) for x in [
            'La regla para que una lavandería no se quede con los clientes que le lleva Lavandi.',
            'Qué pasa si se daña o se pierde una prenda: el seguro y la responsiva que está buscando.',
            'Quién recoge y entrega la ropa.']]) + firma),
    ]


# ------------------------------------------------------------------ 01. Hoja de presentación
def hoja_presentacion():
    gana = [('cobro', 'Cobra sin perseguir pagos', 'El cliente paga en la aplicación. Usted no cobra en la puerta ni anda detrás de nadie.'),
            ('pedidos', 'Sus pedidos en un solo lugar', 'Acepta o rechaza cada pedido, marca en qué va y ve cuánto lleva en el día y en la semana.'),
            ('horario', 'Usted manda en su horario', 'Decide qué días y a qué horas recibe pedidos, y qué servicios ofrece.'),
            ('nombre', 'Su lavandería, con su nombre', 'Quien pide ve qué lavandería atiende su ropa. Lavandi no lava: lavan sus socios.')]
    pasos = ['La persona pide en la aplicación y elige la hora en que pasan por su ropa.', 'Usted recibe el pedido en su celular y lo acepta.',
             'Lava como siempre y marca cuando está listo.', 'La ropa vuelve a su dueño y el pedido queda en su historial, con su monto.']
    return [
        portada('Para lavanderías de ' + e(ZONA), 'Usted lava como sabe.<br>Lavandi le acerca los pedidos.',
                'Lavandi es una aplicación para pedir lavandería a domicilio. Lavandi no lava: los pedidos los atienden lavanderías socias como la suya, con su nombre a la vista.'),
        L(titulo('Lo que gana su lavandería') + tarjetas([('', i, e(t), '<p>%s</p>' % e(d)) for i, t, d in gana], 4)),
        L(titulo('Cómo llega un pedido') + pasos_html([e(p) for p in pasos]) + '<p class="aviso"><strong>Quién recoge y entrega la ropa:</strong> %s</p>' % pendiente('reparto')),
        L(titulo('Lo que cuesta') + '<div class="costos">%s</div>' % ''.join('<div class="costo"><span>%s</span><span>%s</span></div>' % (a, b) for a, b in [
            ('Lo que se queda Lavandi de cada pedido', pendiente('comision')), ('El precio del lavado', pendiente('precio')),
            ('La tabla de precios', pendiente('tabulador')), ('Si se suma como lavandería fundadora', FUNDADORAS % pendiente('ventaja_fundadoras'))])
          + '<p class="aviso">No le prometemos un número de pedidos: la aplicación apenas va a empezar. Le prometemos lo que sí depende de nosotros.</p>'),
        L('<div class="portada-cuerpo">%s<h1 class="titulo-portada">¿Le interesa?</h1><p class="texto">Hable con %s. Le explicamos todo en una visita de 15 minutos, sin compromiso.</p></div>'
          % (lockup(), pendiente('contacto')), 'portada'),
    ]


# ------------------------------------------------------------------ 02. Guion de llamada
def guion_llamada():
    antes = ['Tenga a la mano la lista de lavanderías. Vea de qué tipo es la que va a llamar y lea cómo acercarse.',
             'Llame cuando el negocio esté tranquilo; si está ocupado, pregunte a qué hora le conviene y vuelva a llamar.',
             'Hable de usted, en corto y sin prisa. Son dos minutos.',
             'La meta de la llamada no es cerrar: es conseguir una visita o permiso para mandar la hoja por WhatsApp.']
    guion = [('Saludo', 'Buenas tardes, le hablo de Lavandi. ¿Hablo con el dueño o el encargado de la lavandería?'),
             ('Qué es', 'Lavandi es una aplicación para pedir lavandería a domicilio en %s. Nosotros no lavamos: los pedidos los atienden lavanderías de aquí, con su nombre.' % hueco('ciudad')),
             ('Por qué le llamo', 'Estamos formando el grupo de lavanderías fundadoras y nos gustaría que la suya fuera una.'),
             ('Pregunte y escuche', '¿Cuánto tiempo lleva abierta su lavandería? ¿Hoy recibe pedidos por WhatsApp? ¿Recoge o entrega a domicilio? (Anote lo que conteste: nos dice qué tipo de lavandería es y cómo trabaja.)'),
             ('Proponga el siguiente paso', '¿Le puedo pasar a visitar 15 minutos esta semana? Si prefiere, le mando por WhatsApp una hoja con los detalles.'),
             ('Cierre', 'Gracias por su tiempo. Le escribo para confirmar. (Anote el resultado en la lista antes de la siguiente llamada.)')]
    dudas = [('¿Cuánto me cobran?', 'Lavandi se queda con %s.' % pendiente('comision')),
             ('¿Cuántos pedidos me van a llegar?', e('No le voy a prometer un número. La aplicación apenas va a empezar y depende de cuánta gente la use en su zona. Lo que sí le aseguro es que cobra sin perseguir pagos y que usted decide su horario.')),
             ('Yo ya tengo mis clientes.', e('Qué bueno. Lavandi no le pide dejar a nadie: sus clientes de siempre siguen siendo suyos. Es un canal más.')),
             ('Yo ya entrego a domicilio.', e('Entonces su lavandería ya trabaja como lo pide Lavandi: con hora y a domicilio. Eso juega a su favor.')),
             ('¿Cuándo empiezo a recibir pedidos?', 'Cuando abra en su ciudad; le avisamos con tiempo. Las fundadoras reciben el distintivo de lavandería fundadora y una comisión menor: %s.' % pendiente('ventaja_fundadoras')),
             ('¿Quién pone el precio?', '%s La tabla: %s.' % (pendiente('precio'), pendiente('tabulador'))),
             ('¿Quién recoge y entrega la ropa?', '%s. ¿Usted tiene gente que pueda hacerlo? Anote la respuesta.' % pendiente('reparto').rstrip('.')),
             ('¿Van a repartir con Rappi o DiDi?', e('No. Lavandi tiene su propia aplicación para quien recoge y entrega la ropa.')),
             ('¿Tengo que firmar o pagar algo para entrar?', 'Solo una carta de interés, que no lo obliga a nada. Lo que cuesta estar en Lavandi es la comisión: %s.' % pendiente('comision')),
             ('¿Y si se pierde o se daña una prenda?', e('Es una pregunta justa. La vamos a responder por escrito antes de abrir y prefiero no contestársela a medias.'))]

    def tramo(items, desde):
        return '<div class="pasos-l">%s</div>' % ''.join('<div class="paso"><div class="num">%d</div><div><h3>%s</h3><p class="dice">“%s”</p></div></div>' % (n, e(t), d)
                                                        for n, (t, d) in enumerate(items, desde))

    def bloque_dudas(items):
        return '<div class="faq">%s</div>' % ''.join('<div class="duda-g"><span class="q">%s</span><p>%s</p></div>' % (e(q), r) for q, r in items)
    return [
        portada('Guion para llamar a lavanderías', 'Dos minutos por teléfono', 'La llamada sirve para presentarse y conseguir una visita. No hace falta convencer a nadie por teléfono.'),
        L(titulo('Antes de llamar') + lista([e(a) for a in antes])),
        L(titulo('La llamada, 1 de 2') + tramo(guion[:3], 1)),
        L(titulo('La llamada, 2 de 2') + tramo(guion[3:], 4)),
        L(titulo('Las dudas que más se van a oír', 'Conteste corto y con la verdad. Si no sabe algo, dígalo y comprométase a responder por escrito.') + bloque_dudas(dudas[:4])),
        L(titulo('Más dudas') + bloque_dudas(dudas[4:7])),
        L(titulo('Más dudas') + bloque_dudas(dudas[7:])),
        L(titulo('Lo que nunca se dice') + '<div class="tj limon" style="font-size:23px">%s</div>' % lista([e(x) for x in [
            'Un número de pedidos o de clientes.', 'Que Lavandi lava, o que la lavandería “trabaja para” Lavandi. Es socia.',
            'Una fecha de apertura que no esté confirmada por escrito.',
            'Lo que la aplicación no va a tener, como repartir con Rappi, DiDi o Uber, o cobrar por prenda.']])),
    ]


# ------------------------------------------------------------------ 03. Mensajes de WhatsApp
def mensajes_whatsapp():
    mensajes = [('Primer contacto', 'Cuando consiguió el WhatsApp pero todavía no hablan. Mándelo junto con la imagen.',
                 'Buenas tardes. Le escribe %s, de Lavandi, una aplicación para pedir lavandería a domicilio en %s. Estamos formando el grupo de lavanderías fundadoras y nos gustaría que la suya fuera una. ¿Le puedo llamar 2 minutos o pasar a visitarlo?' % (hueco('su nombre'), hueco('ciudad'))),
                ('Seguimiento', 'Si no contestó. Mándelo una sola vez, unos días después del primero.',
                 'Buenas tardes. Le escribí hace unos días sobre Lavandi. ¿Le mando la hoja con los detalles para que la vea cuando tenga tiempo?'),
                ('Bienvenida', 'Cuando dijo que sí y firmó la carta de interés. Mándelo con la hoja de presentación.',
                 'Gracias por sumarse como lavandería fundadora de Lavandi. Le dejo la hoja con lo que platicamos. Cuando la aplicación esté por abrir en %s, le avisamos para dar de alta su lavandería.' % hueco('ciudad'))]
    imagen = base64.b64encode(open(os.path.join(KIT, '03-imagen-whatsapp.png'), 'rb').read()).decode('ascii')
    lams = [portada('Mensajes de WhatsApp para lavanderías', 'Tres mensajes, listos para copiar',
                    'Cambie solo lo que está entre corchetes. Una idea por mensaje y sin emojis: es un trato de negocio a negocio.')]
    for n, (t, cuando, texto) in enumerate(mensajes, 1):
        lams.append(L(titulo('%d. %s' % (n, e(t))) + '<p class="cuando">%s</p><p class="globo-g">%s</p>' % (e(cuando), texto)))
    lams.append(L('<div class="dos-col"><div class="col-texto"><h1>La imagen</h1><p class="texto">Va en el primer mensaje. Es el archivo '
                  '<strong>03-imagen-whatsapp.png</strong> del kit.</p></div><img class="imagen-wa" src="data:image/png;base64,%s" alt=""></div>' % imagen))
    return lams


# ------------------------------------------------------------------ 05. Carta de interés
def carta_interes():
    return [
        portada('Carta de interés', 'Lavandería fundadora de Lavandi',
                'La lavandería que firma esta carta manifiesta su interés en sumarse a Lavandi como socia cuando la aplicación abra en su ciudad.'),
        L(titulo('Esta carta no es un contrato') + lista([e(x) for x in ['No obliga a ninguna de las dos partes.', 'No genera pagos ni cobros.',
                                                                         'La lavandería puede retirarla cuando quiera, con un mensaje.']])),
        L(titulo('Lo que se anota') + tarjetas([
            ('', None, 'La lavandería', lista([e(x) for x in ['Nombre de la lavandería', 'Teléfono o WhatsApp', 'Dirección', 'Colonia y ciudad']], True)),
            ('', None, 'Quién firma', lista([e(x) for x in ['Nombre de quien firma', 'Si es dueño o encargado']], True)),
            ('', None, 'Servicios que ofrece', lista([e(x) for x in ['Lavado por kilo', 'Planchado', 'Lavado en seco o tintorería', 'Edredones y cobijas', 'Si ya entrega a domicilio']], True)),
            ('', None, 'Horario', lista([e('Días y horario de atención')], True))], 4)),
        L(titulo('Lo que Lavandi ofrece a las lavanderías fundadoras') + '<p class="aviso">%s</p>' % (FUNDADORAS % pendiente('ventaja_fundadoras'))),
        L(titulo('Cómo se firma') + pasos_html([e('Firma la lavandería y firma quien va de parte de Lavandi, con nombre.'), e('Se anota la fecha.'),
                                               e('Una copia se queda en la lavandería y otra con Lavandi.')])
          + '<p class="aviso"><strong>Aviso de privacidad:</strong> %s</p>' % pendiente('aviso_privacidad')),
    ]


# ------------------------------------------------------------------ 06. Hoja de visita
def hoja_visita():
    antes = [('¿Cuánto cobra por kilo de lavado? ¿Pide un mínimo de kilos?', 'Precio por kilo · mínimo de kilos · precio del planchado'),
             ('¿Recoge o entrega a domicilio? ¿Cobra el envío?', ops('No', 'Sí, sin costo', 'Sí, cobra')),
             ('¿Cuántos pedidos atiende en un día normal? ¿Le cabrían más?', 'Pedidos al día · ' + ops('Le cabrían más', 'Ya va lleno')),
             ('¿Cómo le hacen sus clientes los pedidos?', ops('En persona', 'WhatsApp', 'Llamada', 'Algún programa o aplicación')),
             ('¿Qué es lo más difícil de su negocio hoy?', '')]
    despues = [('¿Le interesaría ser lavandería fundadora?', ops('Sí, firma la carta', 'Lo va a pensar', 'No')),
               ('Lavandi se queda con %s de cada pedido. ¿Qué le parece?' % pendiente('comision'), ops('Le parece bien', 'Le parece alto', 'No acepta') + ' · ¿Cuánto le parecería justo?'),
               ('En Lavandi, el precio lo pone Lavandi y es el mismo en todas las lavanderías. ¿Qué le parece?', ops('Le parece bien', 'No le gusta', 'No acepta')),
               ('¿Tiene gente que pueda recoger y entregar los pedidos de Lavandi?', ops('Sí', 'Solo cerca de la lavandería', 'No')),
               ('¿Qué le preocupa o qué le haría decir que sí?', '')]
    return [
        portada('Hoja de visita', 'Visita a una lavandería', 'Una hoja por visita. Primero se observa, luego se pregunta y al final se presenta Lavandi. Escuche más de lo que habla.'),
        L(titulo('Lo que se anota al llegar') + lista([e(x) for x in ['Lavandería, zona o colonia, quién atendió, quién visitó, teléfono o WhatsApp y fecha.',
                                                                      '¿Cuánto tiempo lleva abierta?']])
          + '<div class="chips">%s</div>' % ''.join('<span class="chip">%s</span>' % e(t) for t in TIPOS)
          + '<p class="cuando">El tipo de lavandería: márquelo aunque ya venga en la lista.</p>'),
        L(titulo('Lo que se ve al llegar') + tarjetas([
            ('', None, 'Equipo', '<p>Cuántas lavadoras, secadoras y planchas.</p>'),
            ('', None, 'Servicios a la vista', '<p>%s</p>' % ops('Lavado por kilo', 'Planchado', 'Tintorería', 'Edredones')),
            ('', None, 'Precios', '<p>Si tiene lista de precios a la vista.</p>'),
            ('', None, 'Cómo cobra', '<p>%s</p>' % ops('Efectivo', 'Transferencia', 'Tarjeta'))], 4)),
        L(titulo('Lo que se pregunta') + preguntas([(e(q) if '<' not in q else q, o) for q, o in antes])),
        L('<div class="portada-cuerpo"><p class="ceja grande">Hoja de visita</p><h1 class="titulo-portada">Ahora sí, presente Lavandi</h1>'
          '<p class="texto">Use la presentación para la visita: la corta (pieza 4) o la completa, con las pantallas de la app (pieza 12). Al terminar, haga las preguntas que siguen.</p></div>', 'portada'),
        L(titulo('Después de presentar') + preguntas([(q if '<' in q else e(q), o) for q, o in despues], 6)),
        L(titulo('Para cerrar la visita') + tarjetas([
            ('suave', None, 'Siguiente paso', '<p>%s</p>' % ops('Mandar hoja', 'Volver a visitar', 'Firmó carta', 'Nada más')),
            ('suave', None, 'Foto del local', '<p>%s</p>' % ops('Se tomó', 'No se tomó'))], 2)
          + '<p class="aviso">Pase las respuestas al libro de resultados el mismo día. Así se ve en el resumen cuánto cobran las lavanderías de la zona y cuántas aceptan.</p>'),
    ]


# ------------------------------------------------------------------ 07. Formato de registro
def formato_registro():
    return [
        portada('Formato de registro', 'Alta de lavandería socia',
                'Los datos con que la lavandería aparece en la aplicación. Se llena cuando la aplicación esté por abrir; antes basta con la carta de interés.'),
        L(titulo('Los datos de la lavandería') + lista([e(x) for x in ['Nombre de la lavandería, como lo verán los clientes', 'Responsable', 'Dirección',
                                                                       'Colonia, ciudad y código postal', 'Quién atiende la aplicación', 'Celular de quien atiende la aplicación']])),
        L(titulo('Servicios que ofrece') + '<div class="chips">%s</div>' % ''.join('<span class="chip">%s</span>' % e(s) for s in ['Lavado', 'Lavado y planchado', 'Planchado', 'Lavado en seco', 'Edredones y cobijas'])
          + '<p class="entrada-g" style="margin-top:20px"><strong>¿Tiene gente para recoger y entregar?</strong> %s</p>' % ops('Sí', 'Solo cerca de la lavandería', 'No')),
        L(titulo('Horario y foto') + tarjetas([
            ('', 'horario', 'Días y horario', '<p>Los días y el horario de atención, y las horas en que puede recibir pedidos.</p>'),
            ('suave', 'nombre', 'Foto del local', '<p>Una foto de la fachada, de día y con el letrero a la vista. Es la que verán los clientes.</p>')], 2)),
        L(titulo('Lo que falta definir') + filas([('Precios', '%s La tabla: %s.' % (pendiente('precio'), pendiente('tabulador'))),
                                                  ('Quién recoge y entrega', pendiente('reparto')), ('Aviso de privacidad', pendiente('aviso_privacidad'))])
          + '<p class="cuando" style="margin-top:14px">Al final firma la lavandería, con fecha.</p>'),
    ]


# ------------------------------------------------------------------ 08. Entrevista a personas
def entrevista_personas():
    p = [('¿Quién lava la ropa en su casa? ¿Tienen lavadora?', ops('Tiene lavadora', 'No tiene') + ' · ' + ops('Lava alguien de la casa', 'Paga a alguien', 'Usa lavandería')),
         ('¿Cada cuánto usa una lavandería, y para qué?', ops('Cada semana', 'Cada mes', 'A veces', 'Nunca') + ' · ' + ops('Toda la ropa', 'Planchado', 'Edredones', 'Lavado en seco')),
         ('La última vez, ¿cuánto pagó y cuántos kilos eran?', 'Pesos · kilos · ' + ops('No se acuerda')),
         ('¿Cómo la pide y cómo paga?', ops('Va en persona', 'WhatsApp', 'Le recogen en casa') + ' · ' + ops('Efectivo', 'Transferencia', 'Tarjeta')),
         ('Si pudiera pedir en una aplicación, elegir la hora en que pasan por su ropa y saber en qué va, pagando %s por su pedido, ¿lo usaría?' % hueco('precio que se está probando'), ops('Sí, seguro', 'Tal vez', 'No') + ' · ¿Por qué?'),
         ('En Lavandi se paga al pedir. Si paga en efectivo, ¿le acomodaría pagar antes en una tienda?', ops('Sí', 'No', 'Solo pagaría al recibir su ropa')),
         ('¿Qué le haría confiar su ropa a una lavandería que no conoce?', ''),
         ('¿Qué le haría dejar de usarla?', ''),
         ('Si tiene lavadora: ¿en qué casos sí mandaría a lavar?', ops('Nunca', 'Edredones o cobijas', 'Planchado', 'Cuando no tiene tiempo')),
         ('¿Le podemos avisar cuando Lavandi abra? (solo si dice que sí)', 'Nombre · WhatsApp')]
    p = [(q if '<' in q else e(q), o) for q, o in p]
    return [
        portada('Entrevista · para comprobar el negocio', '¿La gente pediría su lavandería por una aplicación?',
                'Diez minutos con personas de la zona. No se vende nada: se escucha. Con 30 entrevistas ya se ve si la idea se sostiene.'),
        L(titulo('Cómo hacerla') + lista([e(x) for x in ['Con quien sea: quien manda su ropa a la lavandería y quien lava en casa. Las dos respuestas sirven.',
                                                         'Al empezar: “Estamos preguntando cómo resuelve la gente su ropa. Son diez minutos y no le vamos a vender nada.”',
                                                         'Anote lo que la persona dice con sus palabras. No la corrija ni la convenza.',
                                                         'Una hoja por persona. Páselas al libro de resultados.']])
          + '<p class="aviso">En la pregunta 5 pruebe el pedido mínimo de Lavandi: 250 pesos, con el envío incluido. Use el mismo en todas las entrevistas de una zona; si el dueño decide otro mínimo, pruebe ese.</p>'),
        L(titulo('Cómo resuelve hoy su ropa') + preguntas(p[:4])),
        L(titulo('Si existiera Lavandi') + preguntas(p[4:7], 5)),
        L(titulo('Para terminar') + preguntas(p[7:], 8)
          + '<p class="aviso"><strong>Aviso de privacidad</strong> (antes de anotar nombre o teléfono): %s</p>' % pendiente('aviso_privacidad')),
    ]


# ------------------------------------------------------------------ 09. Personas que lavan en casa
def lavan_en_casa():
    p = [('¿Hoy lava ropa de otras personas? ¿Desde cuándo y de cuántas familias?', ops('Sí', 'No, pero le interesa') + ' · cuántas familias'),
         ('¿Cuánto cobra y cómo? (por kilo, por carga, por prenda)', 'Pesos por… · ' + ops('Incluye planchado')),
         ('¿Con qué equipo cuenta?', 'Lavadoras · secadora · ' + ops('Tendedero', 'Plancha')),
         ('¿Cuántos kilos podría atender en un día, y qué días?', 'Kilos al día · días'),
         ('¿Cómo recibe y entrega la ropa hoy?', ops('La traen y la recogen', 'Ella o él la lleva', 'Alguien más la mueve')),
         ('¿Cómo le pagan?', ops('Efectivo', 'Transferencia', 'Tarjeta') + ' · ' + ops('Da recibo o factura', 'No da')),
         ('¿Qué le preocuparía de recibir ropa de personas que no conoce?', ''),
         ('¿Qué necesitaría para animarse? ¿Qué esperaría ganar?', ''),
         ('¿Le podemos volver a buscar si esto avanza? (solo si dice que sí)', 'Nombre · WhatsApp')]
    p = [(e(q), o) for q, o in p]
    return [
        portada('Conversación · para explorar', 'Personas que lavan ropa ajena en su casa',
                'Hoy Lavandi está pensada para lavanderías. Esta conversación sirve para saber si también tendría sentido sumar a personas que lavan desde su casa, y qué haría falta.'),
        L(titulo('Antes de empezar, diga esto con todas sus letras') + '<p class="dice-g">“Estamos explorando si personas que lavan en su casa podrían atender pedidos de Lavandi. '
          'Todavía no podemos sumarla: hoy solo queremos escucharla. Si algún día se puede, le avisamos.”</p>'
          '<p class="aviso">No prometa nada: ni que se le va a sumar, ni pedidos, ni ingresos.</p>'),
        L(titulo('Cómo trabaja hoy') + preguntas(p[:3])),
        L(titulo('Cuánto podría atender') + preguntas(p[3:6], 4)),
        L(titulo('Lo que le preocupa') + preguntas(p[6:], 7)
          + '<p class="aviso"><strong>Aviso de privacidad</strong> (antes de anotar nombre o teléfono): %s</p>' % pendiente('aviso_privacidad')),
        L(titulo('Por qué esto se explora antes de invitar') + lista([e(x) for x in [
            'Quien pide en Lavandi espera saber quién lava su ropa y que alguien responda si algo sale mal.',
            'Entregar la ropa en una casa pide más confianza que en un local.',
            'Hay que resolver cómo cobra una persona que no tiene negocio establecido.',
            'Sumarlas es una decisión del dueño de Lavandi, por escrito, con estas respuestas en la mano.']])),
    ]


# ------------------------------------------------------------------ 11. Cómo hablarle a cada lavandería
def como_hablarle():
    tabla = ''.join('<tr><td><strong>%s</strong></td><td>%s</td><td>%s</td><td>%s</td></tr>' % (e(t), e(CUANTAS[t]), e(d['decide']), e(d['importa'])) for t, d in GUIA_TIPOS)
    lams = [
        portada('Cómo hablarle a cada lavandería', 'No todas las lavanderías son iguales',
                'A cada una le importa algo distinto, decide alguien distinto y se le habla distinto. En la lista de lavanderías ya viene marcado el tipo de casi todas; las nuevas se descubren al hablar.'),
        L(titulo('Los cinco tipos') + '<table class="tabla-g"><tr><th>Tipo</th><th>Cuántas hay</th><th>Quién decide</th><th>Qué le importa</th></tr>%s</table>' % tabla),
        L(titulo('Lo que no cambia con nadie') + lista(['De usted al empezar. Después, el trato que marque el dueño.',
                                                        'Es <strong>socio</strong>, nunca “proveedor”. Lavandi no lava: lavan sus socios.',
                                                        'Los números en cifra y con pesos: “unos 39 pesos”, no “un buen margen”.',
                                                        'Nunca un número de pedidos. Nunca una fecha que no esté confirmada por escrito.',
                                                        'Si no sabe algo, dígalo y comprométase a responder por escrito.'])),
    ]
    for t, d in GUIA_TIPOS:
        lams.append(L('<div class="cabeza-tipo"><h1>%s</h1><span class="estado-g">%s</span></div>' % (e(t), e(CUANTAS[t]))
                      + filas([('Cómo reconocerla', e(d['reconocer'])), ('Quién decide', e(d['decide'])), ('Qué le importa', e(d['importa'])),
                               ('Qué decirle', '<br>'.join(d['decir'])), ('Qué no decirle', e(d['evitar'])), ('Por dónde entrar', e(d['entrar']))])))
    lams[-1] = (lams[-1][0] + '<p class="cuando">Si al hablar descubre que el tipo de la lista no es el correcto, cámbielo en la lista: el consejo de cómo acercarse cambia solo.</p>', '', '')
    return lams


PRESENTACIONES = [
    ('00', '00-guia-del-kit', 'Guía del kit', guia_kit),
    ('01', '01-hoja-de-presentacion', 'Hoja de presentación', hoja_presentacion),
    ('02', '02-guion-de-llamada', 'Guion de llamada', guion_llamada),
    ('03', '03-mensajes-de-whatsapp', 'Mensajes de WhatsApp', mensajes_whatsapp),
    ('05', '05-carta-de-interes', 'Carta de interés', carta_interes),
    ('06', '06-hoja-de-visita', 'Hoja de visita', hoja_visita),
    ('07', '07-formato-de-registro', 'Formato de registro', formato_registro),
    ('08', '08-entrevista-a-personas', 'Entrevista a personas', entrevista_personas),
    ('09', '09-conversacion-lavan-en-casa', 'Conversación con personas que lavan en casa', lavan_en_casa),
    ('11', '11-como-hablarle-a-cada-lavanderia', 'Cómo hablarle a cada lavandería', como_hablarle),
]


def html(lams, titulo_doc, solo=None):
    secciones = []
    for i, (cuerpo, clase, _n) in enumerate(lams, 1):
        if solo and i != solo:
            continue
        esquina = '' if 'portada' in clase else '<div class="esquina">%s</div>' % lockup()
        secciones.append('<section class="lam %s"><div class="franja"></div>%s%s</section>' % (clase, cuerpo, esquina))
    return documento('Lavandi · ' + titulo_doc, secciones, CSS)


def construir(nombre, titulo_doc, lams, temporal, carpeta=None):
    carpeta = carpeta or SALIDA
    from pptx import Presentation
    from pptx.util import Inches
    chrome('--print-to-pdf=' + os.path.join(carpeta, nombre + '.pdf'), escribir(temporal, nombre + '.html', html(lams, titulo_doc)))
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
    for i, (_c, _cl, notas) in enumerate(lams, 1):
        png = os.path.join(temporal, '%s-%02d.png' % (nombre, i))
        chrome('--hide-scrollbars', '--window-size=1280,720', '--force-device-scale-factor=1.5', '--screenshot=' + png,
               escribir(temporal, '%s-%02d.html' % (nombre, i), html(lams, titulo_doc, solo=i)))
        s = prs.slides.add_slide(prs.slide_layouts[6])
        s.shapes.add_picture(png, 0, 0, width=prs.slide_width, height=prs.slide_height).name = 'Lámina %d' % i
        if notas:
            s.notes_slide.notes_text_frame.text = notas
    prs.core_properties.title = 'Lavandi · ' + titulo_doc
    prs.core_properties.author = 'Lavandi'
    prs.save(os.path.join(carpeta, nombre + '.pptx'))
    print('PDF y PPTX', nombre, '(%d láminas)' % len(lams))


def main(numeros):
    os.makedirs(SALIDA, exist_ok=True)
    with tempfile.TemporaryDirectory() as temporal:
        for num, nombre, titulo_doc, funcion in PRESENTACIONES:
            if numeros and num not in numeros:
                continue
            construir(nombre, titulo_doc, funcion(), temporal)
    if faltan():
        print('Datos del cliente por definir:', ', '.join(faltan()))


if __name__ == '__main__':
    main(sys.argv[1:])
