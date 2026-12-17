# -*- coding: utf-8 -*-
"""Arma el paquete que Nadir le manda a EL CLIENTE con el kit: la lista de lavanderías y todo el kit en un solo archivo
comprimido, con nombres claros y ordenado por uso.

    python herramientas/kit-de-prospeccion/armar_paquete.py

Antes hay que correr construir_kit.py y version_cliente.py, y recalcular los dos Excel. Deja en vault/cliente/envios/
el archivo «Lavandi - Kit actualizado.zip» (solo el kit) y «Lavandi - Material completo.zip» (todo, con las
presentaciones 12 y 13 y cada pieza en diapositivas).

El primer envío (2026-10-26) llevaba además la propuesta del kit y se llamaba «Lavandi - Kit para revisar.zip». Ese
archivo y «Lavandi - Propuesta del kit.pdf» quedan como registro de lo que se mandó: este script ya no los toca.
Desde el ajuste del 2026-11-05 (lo que dejó la recalibración) el paquete no lleva la propuesta, que el cliente ya revisó.
"""
import os
import zipfile

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
KIT = os.path.join(RAIZ, 'vault', 'cliente', 'kit-de-prospeccion')
LISTA = os.path.join(RAIZ, 'vault', 'cliente', 'comunicaciones', 'lavanderias-para-invitar.xlsx')
SALIDA = os.path.join(RAIZ, 'vault', 'cliente', 'envios')
ZIP = os.path.join(SALIDA, 'Lavandi - Kit actualizado.zip')

# Ruta dentro del comprimido -> archivo de origen. El orden es el de uso, no el de fabricación.
CARPETA = 'Kit para sumar lavanderías'
CONTENIDO = [
    ('Lista de lavanderías para invitar.xlsx', LISTA),
    (CARPETA + '/1 Para empezar/Guía del kit.pdf', '00-guia-del-kit.pdf'),
    (CARPETA + '/1 Para empezar/Cómo hablarle a cada lavandería.pdf', '11-como-hablarle-a-cada-lavanderia.pdf'),
    (CARPETA + '/2 Por teléfono y WhatsApp/Hoja de presentación.pdf', '01-hoja-de-presentacion.pdf'),
    (CARPETA + '/2 Por teléfono y WhatsApp/Guion de llamada.pdf', '02-guion-de-llamada.pdf'),
    (CARPETA + '/2 Por teléfono y WhatsApp/Mensajes de WhatsApp.pdf', '03-mensajes-de-whatsapp.pdf'),
    (CARPETA + '/2 Por teléfono y WhatsApp/Imagen para WhatsApp.png', '03-imagen-whatsapp.png'),
    (CARPETA + '/3 En persona/Presentación para la visita.pptx', '04-presentacion-para-la-visita.pptx'),
    (CARPETA + '/3 En persona/Presentación para la visita.pdf', '04-presentacion-para-la-visita.pdf'),
    (CARPETA + '/3 En persona/Hoja de visita.pdf', '06-hoja-de-visita.pdf'),
    (CARPETA + '/3 En persona/Carta de interés de lavandería fundadora.pdf', '05-carta-de-interes.pdf'),
    (CARPETA + '/3 En persona/Formato de registro.pdf', '07-formato-de-registro.pdf'),
    (CARPETA + '/4 Para comprobar el negocio/Entrevista a personas.pdf', '08-entrevista-a-personas.pdf'),
    (CARPETA + '/4 Para comprobar el negocio/Conversación con personas que lavan en casa.pdf', '09-conversacion-lavan-en-casa.pdf'),
    (CARPETA + '/4 Para comprobar el negocio/Libro de resultados.xlsx', '10-libro-de-resultados.xlsx'),
]

# El paquete con todo el material, ordenado por uso (C-264 a C-275, 2026-12-04). Deja «Lavandi - Material completo.zip».
ZIP_COMPLETO = os.path.join(SALIDA, 'Lavandi - Material completo.zip')
TIPOS = [('de-barrio', 'Lavanderías de barrio'), ('establecida', 'Lavanderías establecidas'), ('nueva', 'Lavanderías nuevas'),
         ('cadena', 'Cadenas'), ('tintoreria', 'Tintorerías y planchadurías')]
PIEZAS = [('00-guia-del-kit', 'Guía del kit'), ('01-hoja-de-presentacion', 'Hoja de presentación'),
          ('02-guion-de-llamada', 'Guion de llamada'), ('03-mensajes-de-whatsapp', 'Mensajes de WhatsApp'),
          ('05-carta-de-interes', 'Carta de interés'), ('06-hoja-de-visita', 'Hoja de visita'),
          ('07-formato-de-registro', 'Formato de registro'), ('08-entrevista-a-personas', 'Entrevista a personas'),
          ('09-conversacion-lavan-en-casa', 'Conversación con personas que lavan en casa'),
          ('11-como-hablarle-a-cada-lavanderia', 'Cómo hablarle a cada lavandería')]
E1, E2, E3, E4, E5 = ('1 Para enseñar a las lavanderías', '2 Para su equipo', '3 Para imprimir y llenar',
                      '4 Cada pieza en diapositivas', '5 Para anotar resultados')
COMPLETO = (
    [(E1 + '/Presentación completa.' + x, '12-presentacion-completa.' + x) for x in ('pdf', 'pptx')]
    + [(E1 + '/Por tipo de lavandería/%s.%s' % (n, x), 'por-tipo/13-presentacion-%s.%s' % (c, x)) for c, n in TIPOS for x in ('pdf', 'pptx')]
    + [(E1 + '/Presentación corta.' + x, '04-presentacion-para-la-visita.' + x) for x in ('pdf', 'pptx')]
    + [(E1 + '/Hoja de presentación.pdf', '01-hoja-de-presentacion.pdf'), (E1 + '/Imagen para WhatsApp.png', '03-imagen-whatsapp.png')]
    + [(E2 + '/Guía del kit.pdf', '00-guia-del-kit.pdf'), (E2 + '/Cómo hablarle a cada lavandería.pdf', '11-como-hablarle-a-cada-lavanderia.pdf'),
       (E2 + '/Guion de llamada.pdf', '02-guion-de-llamada.pdf'), (E2 + '/Mensajes de WhatsApp.pdf', '03-mensajes-de-whatsapp.pdf'),
       (E2 + '/Qué decir en cada lámina.pdf', '12-notas-para-presentar.pdf')]
    + [(E3 + '/Hoja de visita.pdf', '06-hoja-de-visita.pdf'), (E3 + '/Carta de interés.pdf', '05-carta-de-interes.pdf'),
       (E3 + '/Formato de registro.pdf', '07-formato-de-registro.pdf'), (E3 + '/Entrevista a personas.pdf', '08-entrevista-a-personas.pdf'),
       (E3 + '/Conversación con personas que lavan en casa.pdf', '09-conversacion-lavan-en-casa.pdf')]
    + [(E4 + '/%s.%s' % (n, x), 'diapositivas/%s.%s' % (c, x)) for c, n in PIEZAS for x in ('pdf', 'pptx')]
    + [(E5 + '/Lista de lavanderías para invitar.xlsx', LISTA), (E5 + '/Libro de resultados.xlsx', '10-libro-de-resultados.xlsx')]
)


def empaquetar(destino_zip, contenido):
    os.makedirs(SALIDA, exist_ok=True)
    with zipfile.ZipFile(destino_zip, 'w', zipfile.ZIP_DEFLATED) as z:
        for destino, origen in contenido:
            ruta = origen if os.path.isabs(origen) else os.path.join(KIT, origen)
            if not os.path.exists(ruta):
                raise SystemExit('Falta %s: corre antes los generadores del kit' % ruta)
            z.write(ruta, destino)
    print('ZIP', destino_zip, '·', len(contenido), 'archivos ·', os.path.getsize(destino_zip) // 1024, 'KB')


def main():
    empaquetar(ZIP, CONTENIDO)
    empaquetar(ZIP_COMPLETO, COMPLETO)


if __name__ == '__main__':
    main()
