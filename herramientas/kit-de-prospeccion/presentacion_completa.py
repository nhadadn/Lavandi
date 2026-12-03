# -*- coding: utf-8 -*-
"""Pieza 12 del kit: la presentación completa para visitar lavanderías, con las pantallas de la app.

    python herramientas/kit-de-prospeccion/presentacion_completa.py

Sale en tres archivos dentro de vault/cliente/kit-de-prospeccion/:

- 12-presentacion-completa.pdf: desde HTML con Chrome en modo silencioso, con las letras de la marca incrustadas.
- 12-presentacion-completa.pptx: una imagen por lámina, tomada del mismo HTML, para que se vea igual en cualquier
  computadora aunque no tenga las letras de la marca. Lo que se dice en cada lámina va en las notas del orador.
- 12-notas-para-presentar.pdf: las mismas notas en papel, para quien presenta.

Lo pidió Nadir el 2026-12-03 (C-255). Las pantallas son el diseño de la app (mocks/Lavandi - Propuesta 04), no
capturas de la app compilada: cada lámina con pantallas lo dice. Los datos que decide EL CLIENTE salen de
pendientes.json; mientras falten, se ven en amarillo y la presentación no sale a una lavandería (regla 3 del encargo).
"""
import base64
import os
import subprocess
import sys
import tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)

from base import ICONOS, RAIZ, documento, e, faltan, lockup, pendiente  # noqa: E402

CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
SALIDA = os.path.join(RAIZ, 'vault', 'cliente', 'kit-de-prospeccion')
MOCKS = os.path.join(RAIZ, 'mocks', 'Lavandi - Propuesta 04')
NOMBRE = '12-presentacion-completa'
ZONA = 'Durango, Torreón y Matamoros'
NOTA_PANTALLAS = 'Diseño de las pantallas de la app. La versión final puede cambiar en detalles.'


def pantalla(ruta, alto=None):
    """Una pantalla del diseño dentro de un marco de teléfono. alto: hasta qué pixel de la imagen se muestra, para
    dejar fuera las anotaciones internas del diseño que traen algunas pantallas al pie."""
    datos = open(os.path.join(MOCKS, *ruta.split('/')), 'rb').read()
    alto = alto or 1688
    return ('<div class="tel" style="aspect-ratio:780/%d"><img src="data:image/png;base64,%s" alt=""></div>'
            % (alto, base64.b64encode(datos).decode('ascii')))


def fila_pantallas(items):
    """items: (ruta, alto, rótulo)."""
    return '<div class="pantallas">%s</div>' % ''.join(
        '<figure>%s<figcaption>%s</figcaption></figure>' % (pantalla(r, a), e(t)) for r, a, t in items)


def pasos_html(pasos, clase='pasos'):
    return '<div class="%s">%s</div>' % (clase, ''.join(
        '<div class="paso"><div class="num">%d</div><p>%s</p></div>' % (i, p) for i, p in enumerate(pasos, 1)))


# Cada lámina: (html del cuerpo, clase extra, notas para quien presenta). Las notas van al PowerPoint y a su PDF.
def laminas():
    L = []

    L.append(('<div class="portada-dos"><div class="portada-cuerpo">%s<p class="ceja grande">Para lavanderías de %s</p><h1 class="titulo-portada">Lavandi: pedidos de lavandería a domicilio, con su lavandería</h1>'
              '<p class="texto">Usted lava como sabe. Lavandi le acerca los pedidos.</p></div>%s</div>' % (
                  lockup(), e(ZONA), pantalla('Lavandería/android/b03-1.png', 1560)),
              'portada',
              'Preséntese con su nombre y diga para qué viene: invitar a la lavandería a ser de las primeras en Lavandi. '
              'Pida 10 minutos. Si el dueño no está, pregunte cuándo puede volver; la persona que decide es el dueño.'))

    L.append(('<h1>Para empezar la plática</h1><p class="texto">Antes de enseñar la aplicación, escuche cómo trabaja hoy.</p>'
              '<div class="preguntas">%s</div>' % ''.join('<div class="pregunta-g"><span class="q">%s</span></div>' % e(q) for q in [
                  '¿Cómo le llegan hoy sus clientes?',
                  '¿Recibe pedidos a domicilio? ¿Cómo los organiza?',
                  '¿Cómo le avisa a su cliente que su ropa ya está lista?',
                  '¿Cómo le cobra: en la puerta, al entregar, por transferencia?']),
              '',
              'Haga las preguntas y deje hablar. Lo que conteste lo anota en la hoja de visita (pieza 6): sirve para saber '
              'si a las lavanderías les interesa Lavandi. No discuta; escuche y use lo que diga en las láminas que siguen.'))

    L.append(('<h1>Qué es Lavandi</h1><p class="texto">Una aplicación para pedir lavandería a domicilio en %s. '
              '<strong>Lavandi no lava: lavan sus socios.</strong></p>'
              '<div class="tres">%s</div>' % (e(ZONA), ''.join(
                  '<div class="t">%s<h3>%s</h3><p class="tenue">%s</p></div>' % (ICONOS[i], e(a), e(b)) for i, a, b in [
                      ('pedidos', 'Quien pide', 'Pide desde su celular, elige la hora en que pasan por su ropa y paga en la aplicación.'),
                      ('nombre', 'Su lavandería', 'Recibe el pedido, lava como siempre y avisa en qué va.'),
                      ('cobro', 'Lavandi', 'Ordena los pedidos, cobra al cliente y le paga a la lavandería.')])),
              '',
              'La idea central: Lavandi no compite con la lavandería ni lava ropa. La lavandería sigue siendo la que lava; '
              'Lavandi le lleva pedidos de gente que quiere el servicio a domicilio.'))

    L.append(('<h1>La aplicación ya está hecha y funciona en pruebas</h1>'
              '<p class="texto">Ya hicimos un pedido de prueba completo, de principio a fin:</p>'
              '<div class="linea-tiempo">%s</div>'
              '<p class="texto chico">Una sola aplicación, para iPhone y para Android. Las lavanderías que se suman ahora son las fundadoras.</p>'
              % ''.join('<div class="hito"><span class="palomita">&#10003;</span><span>%s</span></div>' % e(h) for h in [
                  'Alguien pidió', 'Pagó en la aplicación', 'La lavandería lavó', 'El repartidor entregó', 'Quien pidió calificó']),
              '',
              'Esto no es una idea en papel: la aplicación ya existe y ya funciona en pruebas. Si la persona pregunta cuándo '
              'abre, diga que está en sus últimas pruebas y que le avisará en cuanto abra en su ciudad. No dé una fecha.'))

    L.append(('<div class="cabeza-l"><h1>Así pide su cliente</h1><p class="texto">Desde su celular, en tres pasos.</p></div>%s<p class="nota-p">%s</p>' % (
        fila_pantallas([
            ('Usuario/android/a03-principal.png', None, 'Ve las lavanderías cercanas'),
            ('Usuario/android/a07-fecha-hora.png', 1210, 'Elige la hora en que pasan por su ropa'),
            ('Usuario/android/a12-seguimiento-en-proceso.png', 1240, 'Ve en qué va su pedido')]), e(NOTA_PANTALLAS)),
        'con-pantallas',
        'Enseñe que para el cliente es fácil: busca, elige hora y sigue su pedido. Señale que en la primera pantalla '
        'aparece el nombre de cada lavandería: su lavandería se ve con su nombre.'))

    L.append(('<div class="dos-col"><div class="col-texto"><h1>Así le llega el pedido a usted</h1>'
              '<p class="texto">El pedido llega a su celular con la dirección, el servicio, el peso y la hora de recolección.</p>'
              '<p class="texto"><strong>Usted decide:</strong> lo acepta, o lo rechaza y dice por qué.</p>'
              '<p class="nota-p">%s</p></div>%s</div>' % (e(NOTA_PANTALLAS), fila_pantallas([
                  ('Lavandería/android/b03-1.png', 1560, 'El detalle del pedido'),
                  ('Lavandería/android/b02-rechazo.png', 1240, 'Si no puede, lo rechaza')])),
              'con-pantallas',
              'Lo importante para el dueño: nadie le impone pedidos. Si está lleno o no hace ese servicio, lo rechaza '
              'y escribe el motivo.'))

    L.append(('<div class="dos-col"><div class="col-texto"><h1>Avisa en qué va, con un botón</h1>'
              '<p class="texto">Cada vez que avanza, toca un botón. Su cliente lo ve en su celular y deja de preguntarle por WhatsApp.</p>'
              '<div class="chips">%s</div><p class="nota-p">%s</p></div>%s</div>' % (
                  ''.join('<span class="chip"><b>%d</b>%s</span>' % (i, e(s)) for i, s in enumerate(
                      ['Recolectado', 'En proceso', 'Listo', 'En proceso de entrega'], 1)),
                  e(NOTA_PANTALLAS), fila_pantallas([('Lavandería/android/b03-2.png', 1560, 'Marcar como listo')])),
              'con-pantallas',
              'Conecte con lo que contestó al inicio: si dijo que avisa por WhatsApp o por teléfono, aquí lo hace con un '
              'solo botón y el cliente se entera solo.'))

    L.append(('<div class="dos-col"><div class="col-texto"><h1>Usted pone su horario</h1>'
              '<p class="texto">Decide qué días y en qué horas recibe pedidos. Si una hora se llena, aparece sin cupo y '
              'nadie puede pedir en ella.</p><p class="nota-p">%s</p></div>%s</div>' % (
                  e(NOTA_PANTALLAS), fila_pantallas([('Lavandería/android/b06-perfil.png', 1400, 'Perfil y horarios')])),
              'con-pantallas',
              'A los dueños les preocupa que les lleguen pedidos que no pueden atender. Aquí se ve que ellos controlan '
              'cuándo reciben.'))

    L.append(('<div class="dos-col"><div class="col-texto"><h1>Sus números, siempre a la mano</h1>'
              '<p class="texto">Cuántos pedidos lleva en el día y en la semana, cuánto ha ingresado y cómo lo califican. '
              'Cada pedido queda en su historial, con su monto.</p><p class="nota-p">%s</p></div>%s</div>' % (
                  e(NOTA_PANTALLAS), fila_pantallas([
                      ('Lavandería/android/b05-estadisticas.png', 1560, 'Sus estadísticas'),
                      ('Lavandería/android/b04-historial.png', 1365, 'Su historial')])),
              'con-pantallas',
              'Los números de las pantallas son de ejemplo. No diga que va a tener esa cantidad de pedidos: '
              'enseñe que podrá ver los suyos.'))

    L.append(('<div class="dos-col"><div class="col-texto"><h1>Su lavandería, con su nombre</h1>'
              '<p class="texto">Al darse de alta pone su nombre, su dirección, una foto, sus servicios y su horario. '
              'Quien pide sabe qué lavandería cuida su ropa, y las buenas calificaciones se ven.</p>'
              '<p class="nota-p">%s</p></div>%s</div>' % (
                  e(NOTA_PANTALLAS), fila_pantallas([('Lavandería/android/b01-registro.png', 1570, 'El alta de la lavandería')])),
              'con-pantallas',
              'Lavandi no esconde a la lavandería detrás de una marca: su nombre se ve. Para una lavandería de barrio '
              'eso es darse a conocer en más colonias.'))

    L.append(('<h1>Lo que gana su lavandería</h1><div class="fila4">%s</div>' % ''.join(
        '<div class="t">%s<h3>%s</h3><p class="tenue">%s</p></div>' % (ICONOS[i], e(a), e(b)) for i, a, b in [
            ('cobro', 'Cobra sin perseguir pagos', 'El cliente paga en la aplicación. Usted no cobra en la puerta.'),
            ('pedidos', 'Sus pedidos en un solo lugar', 'Acepta o rechaza, marca en qué va y ve cuánto lleva en el día y la semana.'),
            ('horario', 'Usted manda en su horario', 'Decide qué días y a qué horas recibe pedidos.'),
            ('nombre', 'Su nombre a la vista', 'Quien pide sabe qué lavandería cuida su ropa.')]),
        '',
        'Resuma en cuatro ideas. Si la persona solo se va a quedar con una lámina, que sea esta.'))

    filas = [('Lo que se queda Lavandi de cada pedido', 'comision'), ('El precio del lavado', 'precio'),
             ('La tabla de precios', 'tabulador'), ('Quién recoge y entrega la ropa', 'reparto'),
             ('Cada cuánto se le paga a la lavandería', 'pago_socio')]
    L.append(('<h1>Lo que cuesta, con claridad</h1><div class="costos">%s</div><p class="aviso">No le prometemos un número '
              'de pedidos: la aplicación apenas va a empezar. Le prometemos lo que sí depende de nosotros.</p>' % ''.join(
                  '<div class="costo"><span>%s</span><span>%s</span></div>' % (e(a), pendiente(k)) for a, k in filas),
              '',
              'Lea cada renglón tal como está. No ofrezca descuentos ni cifras que no estén aquí. Si le preguntan algo que '
              'no está, anótelo y diga que le responde por escrito.'))

    faq = [
        ('¿Necesito computadora?', 'No. Todo se hace desde el celular, en iPhone o en Android.'),
        ('¿Puedo rechazar un pedido?', 'Sí. Lo rechaza y dice por qué.'),
        ('¿Quién pone el precio?', pendiente('precio')),
        ('¿Cuántos pedidos me van a llegar?', 'No le prometemos un número: la aplicación apenas va a empezar.'),
        ('¿Qué pasa si se daña una prenda?', 'La regla quedará por escrito antes de abrir, y usted la conocerá antes de recibir pedidos.'),
        ('¿Firmar la carta de interés me obliga?', 'No. Solo dice que le interesa ser lavandería fundadora.'),
    ]
    L.append(('<h1>Preguntas que le van a hacer</h1><div class="faq">%s</div>' % ''.join(
        '<div class="duda-g"><span class="q">%s</span><p>%s</p></div>' % (e(q), r if r.startswith('<span') else e(r)) for q, r in faq),
        '',
        'Estas son las dudas más probables. Si sale otra que no está aquí, no improvise una respuesta: anótela y diga '
        'que la contesta por escrito.'))

    L.append(('<h1>Sea lavandería fundadora</h1><div class="cierre-dos">%s<div class="caja-v"><h3>Lo que reciben las fundadoras</h3>'
              '<p>El distintivo de lavandería fundadora y una comisión menor durante un tiempo: %s</p><h3>Hable con</h3><p>%s</p></div></div>' % (
                  pasos_html(['Firme la carta de interés. No lo obliga a nada.', 'Le avisamos cuando la aplicación esté por abrir en su ciudad.',
                              'Damos de alta su lavandería, con sus servicios y su horario.']),
                  pendiente('ventaja_fundadoras'), pendiente('contacto')),
              '',
              'Pida la firma de la carta de interés (pieza 5) y deje la hoja de presentación (pieza 1). Anote la visita en '
              'el libro de resultados (pieza 10). Si no quiere firmar hoy, pregunte cuándo puede volver.'))

    L.append(('<div class="portada-cuerpo">%s<h1 class="titulo-portada">Gracias</h1><p class="texto">Usted lava como sabe. Lavandi le acerca los pedidos.</p>'
              '<p class="texto chico">Hable con: %s</p></div>' % (lockup(), pendiente('contacto')),
              'portada',
              'Despídase dejando el contacto. Al salir, llene la hoja de visita mientras lo tiene fresco.'))

    for ceja, titulo, pasos, nota in [
        ('Lámina opcional · para cadenas', 'Para negocios con varias sucursales',
         ['Empezamos con una sucursal, la que usted elija.', 'Cada sucursal aparece con su nombre y su zona.', 'Usted decide si suma las demás, y cuándo.'],
         'Úsela solo si visita una cadena. Con las cadenas decide el dueño o el encargado general, no el de la sucursal.'),
        ('Lámina opcional · para tintorerías y planchadurías', 'Para tintorerías y planchadurías',
         ['Recibe por Lavandi su lavado por kilo, con su nombre a la vista.', 'Quien pide sabe qué tintorería cuida su ropa.',
          '<strong>El precio:</strong> %s' % pendiente('precio')],
         'Úsela solo con tintorerías y planchadurías. Se les invita por su lavado por kilo.')]:
        L.append(('<p class="ceja grande">%s</p><h1>%s</h1>%s' % (e(ceja), e(titulo), pasos_html(
            [p if p.startswith('<strong>') else e(p) for p in pasos], 'pasos-g')), '', nota))
    return L


CSS = """
@page { size: 1280px 720px; margin: 0; }
html, body { background: #fff; }
.lam { width: 1280px; height: 720px; padding: 64px 76px 56px; position: relative; overflow: hidden; break-after: page;
  display: flex; flex-direction: column; gap: 20px; background: #fff; }
.lam:last-child { break-after: auto; }
.lam .franja { height: 8px; }
.lam h1 { font-size: 46px; line-height: 1.08; max-width: 1060px; }
.lam .texto { font-size: 24px; line-height: 1.4; color: var(--tinta-2); max-width: 1000px; }
.lam .texto.chico { font-size: 20px; }
.lam .esquina { position: absolute; right: 64px; bottom: 34px; }
.lam .esquina .lockup { font-size: 22px; }
.lam .num-lam { position: absolute; left: 76px; bottom: 34px; font-size: 14px; color: var(--tenue); }
.ceja.grande { font-size: 14px; }
.lam.portada { background: var(--hueso); justify-content: center; }
.portada-cuerpo { display: grid; gap: 22px; }
.portada-cuerpo .lockup { font-size: 60px; }
.titulo-portada { font-size: 54px !important; max-width: 1080px !important; }
.portada-dos { display: grid; grid-template-columns: 1fr auto; gap: 50px; align-items: center; }
.portada-dos .titulo-portada { font-size: 50px !important; }
.portada-dos .tel { height: 560px; transform: rotate(3deg); }
.preguntas { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 8px; }
.pregunta-g { background: var(--cielo-suave); border-radius: 16px; padding: 26px 28px; }
.pregunta-g .q { font: 800 25px/1.3 var(--f-display); color: var(--tinta); }
.tres, .fila4 { display: grid; gap: 20px; margin-top: 6px; }
.tres { grid-template-columns: repeat(3, 1fr); }
.fila4 { grid-template-columns: repeat(4, 1fr); flex: 1; max-height: 420px; }
.tres .t, .fila4 .t { background: var(--hueso); border-radius: 16px; padding: 26px 24px; display: grid; gap: 12px; align-content: start; font-size: 20px; line-height: 1.35; }
.tres .t .icono, .fila4 .t .icono { width: 56px; height: 56px; }
.tres .t h3, .fila4 .t h3 { font-size: 25px; }
.linea-tiempo { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; margin: 6px 0; }
.hito { background: var(--cielo-suave); border-radius: 16px; padding: 22px 18px; display: grid; gap: 12px; font: 800 21px/1.25 var(--f-display); color: var(--tinta); }
.palomita { width: 44px; height: 44px; border-radius: 50%; background: #1F7A4D; color: #fff; display: grid; place-items: center; font-size: 24px; }
.pantallas { display: flex; gap: 34px; justify-content: center; align-items: flex-start; flex: 1; min-height: 0; }
.pantallas figure { margin: 0; display: grid; gap: 10px; justify-items: center; }
.pantallas figcaption { font: 700 16px/1.25 var(--f-texto); color: var(--tinta-2); text-align: center; max-width: 250px; }
.tel { height: 410px; border: 7px solid var(--tinta); border-radius: 30px; overflow: hidden; background: var(--hueso); box-shadow: 0 6px 18px rgba(23,28,33,.12); }
.tel img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
.con-pantallas .cabeza-l { display: grid; gap: 6px; }
.con-pantallas .cabeza-l h1 { font-size: 40px; }
.dos-col { display: grid; grid-template-columns: 1fr auto; gap: 40px; align-items: center; flex: 1; }
.col-texto { display: grid; gap: 18px; align-content: center; }
.col-texto .texto { font-size: 23px; }
.dos-col .tel { height: 540px; }
.dos-col .pantallas { flex: none; gap: 26px; }
.nota-p { font-size: 13px; color: var(--tenue); margin: 0; }
.chips { display: flex; gap: 10px; flex-wrap: wrap; }
.chip { font: 800 17px/1 var(--f-display); padding: 12px 16px; border-radius: 99px; background: var(--cielo-suave); color: var(--agua-profundo); display: flex; gap: 8px; align-items: center; }
.chip b { width: 28px; height: 28px; border-radius: 50%; background: var(--agua); color: #fff; display: grid; place-items: center; font-size: 13px; }
.costos { display: grid; gap: 8px; }
.costo { display: grid; grid-template-columns: 520px 1fr; gap: 24px; align-items: center; font-size: 21px; border-bottom: 1px solid var(--linea); padding-bottom: 8px; }
.costo span:first-child { font-weight: 700; }
.aviso { background: var(--limon-suave); border-radius: 16px; padding: 20px 26px; font-size: 21px; line-height: 1.4; max-width: 1110px; margin-top: 6px; }
.faq { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 22px; }
.duda-g { border: 1px solid var(--linea); border-radius: 14px; padding: 16px 20px; display: grid; gap: 6px; }
.duda-g .q { font: 800 21px/1.25 var(--f-display); color: var(--tinta); }
.duda-g p { font-size: 18px; line-height: 1.35; color: var(--tinta-2); }
.cierre-dos { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 8px; }
.pasos, .pasos-g { display: grid; gap: 24px; font-size: 22px; align-content: start; }
.pasos .paso, .pasos-g .paso { grid-template-columns: 46px 1fr; gap: 18px; align-items: center; }
.pasos .num, .pasos-g .num { width: 46px; height: 46px; font-size: 21px; }
.pasos-g { margin-top: 18px; font-size: 25px; }
.caja-v { background: var(--cielo-suave); border-radius: 16px; padding: 28px 30px; display: grid; gap: 14px; font-size: 21px; align-content: start; }
.caja-v h3 { font-size: 25px; }
"""


def html_laminas(solo=None):
    """Todas las láminas, o solo la número `solo` (1 en adelante) para tomarle la imagen."""
    secciones = []
    lista = laminas()
    for i, (cuerpo, clase, _notas) in enumerate(lista, 1):
        if solo and i != solo:
            continue
        esquina = '' if 'portada' in clase else '<div class="esquina">%s</div>' % lockup()
        secciones.append('<section class="lam %s"><div class="franja"></div>%s%s</section>' % (clase, cuerpo, esquina))
    return documento('Lavandi para lavanderías', secciones, CSS)


def html_notas():
    filas = []
    for i, (cuerpo, _clase, notas) in enumerate(laminas(), 1):
        titulo = cuerpo.split('<h1', 1)[1].split('>', 1)[1].split('</h1>', 1)[0] if '<h1' in cuerpo else 'Lámina %d' % i
        filas.append('<div class="nota-l"><span class="n">%d</span><div><h3>%s</h3><p>%s</p></div></div>' % (i, titulo, e(notas)))
    css = """.nota-l { display: grid; grid-template-columns: 26pt 1fr; gap: 10pt; break-inside: avoid; border-bottom: 1pt solid var(--linea); padding: 7pt 0; }
.nota-l .n { font: 900 15pt/1 var(--f-display); color: var(--agua-profundo); }
.nota-l p { font-size: 10.5pt; color: var(--tinta-2); margin-top: 3pt; }
.pagina.flujo { height: auto; min-height: 11in; }"""
    contenido = ('<div class="cabeza">%s<p class="ceja">Notas para quien presenta</p></div><h1>Cómo usar la presentación para lavanderías</h1>'
                 '<p class="entrada">Qué decir en cada lámina. La presentación se enseña desde el celular o en papel; no hace falta proyector. '
                 'Lo que está en amarillo todavía no está decidido: con eso pendiente, la presentación no se enseña a ninguna lavandería.</p>%s'
                 % (lockup('lockup chico'), ''.join(filas)))
    return documento('Notas para presentar Lavandi', ['<section class="pagina flujo"><div class="franja"></div>%s</section>' % contenido], css)


def chrome(*args):
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=20000', *args],
                   check=True, capture_output=True)


def escribir(temporal, nombre, html):
    ruta = os.path.join(temporal, nombre)
    with open(ruta, 'w', encoding='utf-8') as f:
        f.write(html)
    return 'file:///' + ruta.replace('\\', '/')


def main():
    from pptx import Presentation
    from pptx.util import Inches

    os.makedirs(SALIDA, exist_ok=True)
    lista = laminas()
    with tempfile.TemporaryDirectory() as temporal:
        chrome('--print-to-pdf=' + os.path.join(SALIDA, NOMBRE + '.pdf'), escribir(temporal, 'todas.html', html_laminas()))
        print('PDF', NOMBRE + '.pdf')
        chrome('--print-to-pdf=' + os.path.join(SALIDA, '12-notas-para-presentar.pdf'), escribir(temporal, 'notas.html', html_notas()))
        print('PDF 12-notas-para-presentar.pdf')

        prs = Presentation()
        prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
        for i, (_c, _cl, notas) in enumerate(lista, 1):
            png = os.path.join(temporal, 'lamina-%02d.png' % i)
            chrome('--hide-scrollbars', '--window-size=1280,720', '--force-device-scale-factor=1.5', '--screenshot=' + png,
                   escribir(temporal, 'lamina-%02d.html' % i, html_laminas(solo=i)))
            s = prs.slides.add_slide(prs.slide_layouts[6])
            s.shapes.add_picture(png, 0, 0, width=prs.slide_width, height=prs.slide_height).name = 'Lámina %d' % i
            s.notes_slide.notes_text_frame.text = notas
        prs.core_properties.title = 'Lavandi para lavanderías'
        prs.core_properties.author = 'Lavandi'
        prs.save(os.path.join(SALIDA, NOMBRE + '.pptx'))
        print('PPTX', NOMBRE + '.pptx', '(%d láminas)' % len(lista))
    if faltan():
        print('Datos del cliente por definir:', ', '.join(faltan()))


if __name__ == '__main__':
    main()
