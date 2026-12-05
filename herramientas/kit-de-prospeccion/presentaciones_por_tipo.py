# -*- coding: utf-8 -*-
"""Pieza 13 del kit: una presentación para cada tipo de lavandería (de barrio, establecida, nueva, cadena y tintorería
o planchaduría).

    python herramientas/kit-de-prospeccion/presentaciones_por_tipo.py              # las cinco
    python herramientas/kit-de-prospeccion/presentaciones_por_tipo.py cadena       # solo esa

Salen en vault/cliente/kit-de-prospeccion/por-tipo/, en PDF y PowerPoint, como la pieza 12.

Lo pidió Nadir el 2026-12-04 (C-267, C-268). Cada presentación toma láminas de la presentación completa
(presentacion_completa.py) y les suma una lámina con lo que a ese tipo le importa. Esa lámina y las notas del orador
salen de lo que la pieza 11 ya dice de cada tipo (GUIA_TIPOS en piezas.py) y de lo que la app hace para la lavandería
por contrato (O-14). No se promete volumen, exclusividad ni qué pasa si se daña una prenda.
"""
import os
import sys
import tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)

from base import RAIZ, e, faltan, lockup, pendiente  # noqa: E402
from piezas import GUIA_TIPOS, ZONA  # noqa: E402
from presentacion_completa import laminas as laminas_completa, pantalla  # noqa: E402
from presentaciones_por_pieza import L, construir, tarjetas  # noqa: E402

SALIDA = os.path.join(RAIZ, 'vault', 'cliente', 'kit-de-prospeccion', 'por-tipo')
GUIA = dict(GUIA_TIPOS)


def _precio():
    v = pendiente('precio')
    return 'El precio l' + v[1:] if v.startswith('Lo pone') else 'El precio: ' + v

# Índices de las láminas de la presentación completa: 1 plática, 2 qué es, 3 avance, 4 así pide, 5 así le llega,
# 6 avisa, 7 horario, 8 números, 9 su nombre, 10 lo que gana, 11 lo que cuesta, 12 preguntas, 13 fundadora,
# 14 gracias, 15 cadenas, 16 tintorerías.
TIPOS = [
    {'clave': 'de-barrio', 'tipo': 'De barrio', 'publico': 'lavanderías de barrio',
     'titulo': 'Usted lava como sabe. Lavandi le acerca pedidos con hora.',
     'texto': 'Y el cliente paga en la aplicación: usted no persigue a nadie.',
     'importa': ('Su tiempo, cobrar lo que trabaja y no pagar de más', [
         ('horario', 'Su tiempo', 'El pedido llega a su celular con la hora de recolección. Lo acepta o lo rechaza con un toque.'),
         ('cobro', 'Cobrar lo que trabaja', 'El cliente paga en la aplicación. Usted no cobra en la puerta ni anda detrás de nadie.'),
         ('pedidos', 'No pagar de más', 'Lo que cuesta estar en Lavandi es la comisión: %s.' % pendiente('comision'))]),
     'laminas': [1, 2, 'tipo', 5, 6, 7, 10, 11, 12, 13, 14]},
    {'clave': 'establecida', 'tipo': 'Establecida', 'publico': 'lavanderías establecidas',
     'titulo': 'Cada pedido llega con hora, servicio y monto.',
     'texto': 'Y usted ve lo de la semana en su celular.',
     'importa': ('Que las máquinas no estén paradas, el orden y los números', [
         ('horario', 'Sus máquinas, en sus horas', 'Usted decide qué días y en qué horas recibe pedidos.'),
         ('pedidos', 'El orden', 'Cada pedido llega con hora, servicio y monto, y usted marca en qué va con un botón.'),
         ('cobro', 'Los números', 'Pedidos del día y de la semana, lo que ha ingresado y cómo lo califican, en su celular.')]),
     'laminas': [1, 2, 3, 'tipo', 4, 5, 6, 7, 8, 10, 11, 12, 13, 14]},
    {'clave': 'nueva', 'tipo': 'Nueva', 'publico': 'lavanderías nuevas',
     'titulo': 'Su lavandería, con su nombre, ante gente de la zona que todavía no la conoce.',
     'texto': 'Usted lava como sabe. Lavandi le acerca los pedidos.',
     'importa': ('Que la conozcan', [
         ('nombre', 'Su nombre a la vista', 'Quien pide ve qué lavandería atiende su ropa.'),
         ('pedidos', 'Sus calificaciones se ven', 'Cada pedido se califica, y las buenas calificaciones las ve quien pide.'),
         ('cobro', 'Si se suma como fundadora', 'El distintivo de lavandería fundadora y una comisión menor durante un tiempo: %s.' % pendiente('ventaja_fundadoras'))]),
     'laminas': [1, 2, 'tipo', 4, 9, 5, 7, 10, 11, 12, 13, 14]},
    {'clave': 'cadena', 'tipo': 'Cadena', 'publico': 'negocios con varias sucursales',
     'titulo': 'Empiece con una sucursal, la que usted elija.',
     'texto': 'Y usted decide si suma las demás, y cuándo.',
     'importa': ('Su marca y el control', [
         ('nombre', 'Su marca', 'Cada sucursal aparece con su nombre y su zona.'),
         ('horario', 'El control', 'Empieza con una sucursal, la que usted elija. Usted decide si suma las demás, y cuándo.'),
         ('pedidos', 'Cada sucursal, en orden', 'Cada una decide sus horarios, acepta sus pedidos y ve sus números.')]),
     'laminas': [1, 2, 15, 'tipo', 3, 5, 8, 9, 10, 11, 12, 13, 14]},
    {'clave': 'tintoreria', 'tipo': 'Tintorería o planchaduría', 'publico': 'tintorerías y planchadurías',
     'titulo': 'Su tintorería, con su nombre, recibiendo lavado por kilo.',
     'texto': 'Quien pide sabe que su ropa va con usted.',
     'importa': ('Las prendas y su nombre', [
         ('nombre', 'Su nombre a la vista', 'Quien pide sabe qué tintorería cuida su ropa.'),
         ('pedidos', 'Cada pedido, registrado', 'Cada pedido queda en su historial, con su estado, su monto y su calificación.'),
         ('cobro', 'Lavado por kilo', 'Por Lavandi recibe su lavado por kilo. ' + _precio())]),
     'aviso': 'Qué pasa si se daña una prenda quedará por escrito antes de abrir, y usted lo conocerá antes de recibir pedidos.',
     'laminas': [1, 2, 16, 'tipo', 5, 9, 10, 11, 12, 13, 14]},
]


def nota_tipo(t):
    g = GUIA[t['tipo']]
    return ('Con este tipo de lavandería. Quién decide: %s Qué no decirle: %s Por dónde entrar: %s'
            % (g['decide'], g['evitar'], g['entrar']))


def lamina_tipo(t):
    titulo, items = t['importa']
    g = GUIA[t['tipo']]
    cuerpo = ('<p class="ceja grande">Para %s</p><h1>%s</h1>' % (e(t['publico']), e(titulo))
              + tarjetas([('', i, e(a), '<p>%s</p>' % (b if '<span' in b else e(b))) for i, a, b in items], 3)
              + ('<p class="aviso">%s</p>' % e(t['aviso']) if t.get('aviso') else
                 '<p class="aviso">No le prometemos un número de pedidos: la aplicación apenas va a empezar. Le prometemos lo que sí depende de nosotros.</p>'))
    notas = 'Lo que se le dice: %s %s' % (' '.join(g['decir']), nota_tipo(t))
    return L(cuerpo, '', notas)


def portada(t):
    return L('<div class="portada-dos"><div class="portada-cuerpo">%s<p class="ceja grande">Para %s de %s</p><h1 class="titulo-portada">%s</h1><p class="texto">%s</p></div>%s</div>'
             % (lockup(), e(t['publico']), e(ZONA), e(t['titulo']), e(t['texto']), pantalla('Lavandería/android/b03-1.png', 1560)), 'portada',
             'Preséntese con su nombre y diga para qué viene: invitar a la lavandería a ser de las primeras en Lavandi. ' + nota_tipo(t))


def laminas(t):
    base = laminas_completa()
    salida = [portada(t)]
    for i in t['laminas']:
        salida.append(lamina_tipo(t) if i == 'tipo' else base[i])
    return salida


def main(claves):
    os.makedirs(SALIDA, exist_ok=True)
    with tempfile.TemporaryDirectory() as temporal:
        for t in TIPOS:
            if claves and t['clave'] not in claves:
                continue
            construir('13-presentacion-' + t['clave'], 'Para ' + t['publico'], laminas(t), temporal, SALIDA)
    if faltan():
        print('Datos del cliente por definir:', ', '.join(faltan()))


if __name__ == '__main__':
    main(sys.argv[1:])
