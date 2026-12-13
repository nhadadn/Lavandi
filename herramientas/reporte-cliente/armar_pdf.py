"""Arma el PDF de un reporte para EL CLIENTE a partir de su texto en Markdown del vault.

Uso:
    python herramientas/reporte-cliente/armar_pdf.py <nota.md> <salida.pdf> [--compacto]

Con --compacto no hay portada: el logotipo y el título abren la primera página, para un documento de una o dos hojas.

Lee un Markdown sencillo: el título (#), el renglón que lo sigue como subtítulo, secciones (##, ###), párrafos,
**negritas**, listas numeradas y con viñeta, casillas (- [ ]), tablas con barras, recuadros (>) e imágenes
(![pie](archivo), relativo a la nota). La portada lleva el logotipo de Lavandi y el fondo hueso; la sección que empieza
con "Anexo" abre página nueva. Los colores son los del design system (movil/src/tema/theme.ts).

Existe porque desde el 2026-12-03 el doc de claude.ai del reporte quedó en otra cuenta: el texto vive en el vault y el
PDF se arma de ahí.
"""

import re
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (Flowable, Image, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer,
                                Table, TableStyle)

RAIZ = Path(__file__).resolve().parents[2]
LOGOTIPO = RAIZ / 'vault/marca/visual/logotipo/lavandi-logotipo-300dpi.png'

# Los colores del design system (movil/src/tema/theme.ts).
ACCION = colors.HexColor('#297899')
PRIMARIO = colors.HexColor('#2E86AB')
FONDO = colors.HexColor('#F7F4EF')
HUNDIDA = colors.HexColor('#EDE9E2')
TEXTO = colors.HexColor('#171C21')
SUAVE = colors.HexColor('#515A64')
BORDE = colors.HexColor('#DCE0E5')
ACENTO = colors.HexColor('#E8C547')
ACENTO_CLARO = colors.HexColor('#FBF3D6')

FUENTES = Path('C:/Windows/Fonts')
pdfmetrics.registerFont(TTFont('Letra', str(FUENTES / 'segoeui.ttf')))
pdfmetrics.registerFont(TTFont('Letra-Negrita', str(FUENTES / 'segoeuib.ttf')))
pdfmetrics.registerFont(TTFont('Letra-Cursiva', str(FUENTES / 'segoeuii.ttf')))
pdfmetrics.registerFont(TTFont('Letra-Ligera', str(FUENTES / 'segoeuil.ttf')))
pdfmetrics.registerFontFamily('Letra', normal='Letra', bold='Letra-Negrita', italic='Letra-Cursiva',
                              boldItalic='Letra-Negrita')

ANCHO_PAGINA, ALTO_PAGINA = letter
MARGEN = 2 * cm
ANCHO_UTIL = ANCHO_PAGINA - 2 * MARGEN

CUERPO = ParagraphStyle('cuerpo', fontName='Letra', fontSize=10.5, leading=15.5, textColor=TEXTO, spaceAfter=7)
SECCION = ParagraphStyle('seccion', fontName='Letra-Negrita', fontSize=17, leading=22, textColor=ACCION,
                         spaceBefore=16, spaceAfter=8, keepWithNext=1)
SUBSECCION = ParagraphStyle('subseccion', fontName='Letra-Negrita', fontSize=12.5, leading=17, textColor=TEXTO,
                            spaceBefore=10, spaceAfter=5, keepWithNext=1)
# El párrafo que presenta una tabla se queda en la página de la tabla.
CUERPO_CON_TABLA = ParagraphStyle('cuerpo-con-tabla', parent=CUERPO, keepWithNext=1)
LISTA = ParagraphStyle('lista', parent=CUERPO, leftIndent=16, bulletIndent=2, spaceAfter=4)
CELDA = ParagraphStyle('celda', fontName='Letra', fontSize=8.8, leading=11.8, textColor=TEXTO)
CELDA_TITULO = ParagraphStyle('celda-titulo', parent=CELDA, fontName='Letra-Negrita', textColor=colors.white)
PIE = ParagraphStyle('pie', fontName='Letra-Cursiva', fontSize=8.8, leading=12, textColor=SUAVE,
                     alignment=TA_CENTER, spaceAfter=10)


def en_linea(texto):
    """Escapa el texto y pasa las **negritas** a la marca de reportlab."""
    texto = texto.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', texto)


class Casilla(Flowable):
    """Una casilla vacía para marcar a mano en la reunión."""

    def __init__(self, lado=9):
        super().__init__()
        self.lado = lado
        self.width = self.height = lado

    def draw(self):
        self.canv.setStrokeColor(ACCION)
        self.canv.setLineWidth(1)
        self.canv.roundRect(0, 0, self.lado, self.lado, 1.5)


def tabla(renglones):
    """Una tabla con el encabezado en el color de acción y los renglones alternados en hueso."""
    columnas = len(renglones[0])
    # Ninguna columna es más angosta que su palabra más larga (con el encabezado en negritas), así no se parten
    # palabras; lo que sobra se reparte según el largo del texto de cada columna.
    minimos = []
    for c in range(columnas):
        palabras = [(p, 'Letra-Negrita' if i == 0 else 'Letra') for i, r in enumerate(renglones) for p in r[c].split()]
        minimos.append(max(pdfmetrics.stringWidth(p, f, CELDA.fontSize) for p, f in palabras) + 13)
    largos = [min(max(len(r[c]) for r in renglones), 70) for c in range(columnas)]
    sobra = ANCHO_UTIL - sum(minimos)
    anchos = [m + sobra * l / sum(largos) for m, l in zip(minimos, largos)]
    datos = [[Paragraph(en_linea(c), CELDA_TITULO) for c in renglones[0]]]
    datos += [[Paragraph(en_linea(c), CELDA) for c in r] for r in renglones[1:]]
    estilo = [
        ('BACKGROUND', (0, 0), (-1, 0), ACCION),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, BORDE),
        ('BOX', (0, 0), (-1, -1), 0.5, BORDE),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]
    for i in range(1, len(datos)):
        if i % 2 == 0:
            estilo.append(('BACKGROUND', (0, i), (-1, i), FONDO))
    t = Table(datos, colWidths=anchos, repeatRows=1, hAlign='LEFT')
    t.setStyle(TableStyle(estilo))
    return t


def recuadro(texto):
    """Un párrafo destacado, en el amarillo de acento."""
    t = Table([[Paragraph(en_linea(texto), CUERPO)]], colWidths=[ANCHO_UTIL])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), ACENTO_CLARO),
        ('LINEBEFORE', (0, 0), (0, -1), 3, ACENTO),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ('LEFTPADDING', (0, 0), (-1, -1), 12),
    ]))
    return t


def casillas(textos):
    """Las casillas de "Para acordar", una por renglón."""
    datos = [[Casilla(), Paragraph(en_linea(t), CUERPO)] for t in textos]
    t = Table(datos, colWidths=[18, ANCHO_UTIL - 18], hAlign='LEFT')
    t.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (0, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
    ]))
    return t


def leer(nota):
    """Separa la nota en título, subtítulo y bloques del cuerpo."""
    texto = nota.read_text(encoding='utf-8')
    texto = re.sub(r'\A---\n.*?\n---\n', '', texto, flags=re.S)
    lineas = texto.splitlines()
    titulo = subtitulo = ''
    bloques = []
    i = 0
    while i < len(lineas):
        linea = lineas[i]
        if not linea.strip():
            i += 1
            continue
        if linea.startswith('# '):
            titulo = linea[2:].strip()
            i += 1
            while i < len(lineas) and not lineas[i].strip():
                i += 1
            subtitulo = lineas[i].strip()
            i += 1
            continue
        if linea.startswith('## ') or linea.startswith('### '):
            bloques.append(('seccion' if linea.startswith('## ') else 'subseccion', linea.split(' ', 1)[1].strip()))
        elif linea.startswith('|'):
            renglones = []
            while i < len(lineas) and lineas[i].startswith('|'):
                celdas = [c.strip() for c in lineas[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r':?-+:?', c) for c in celdas):
                    renglones.append(celdas)
                i += 1
            bloques.append(('tabla', renglones))
            continue
        elif linea.startswith('- [ ] '):
            textos = []
            while i < len(lineas) and lineas[i].startswith('- [ ] '):
                textos.append(lineas[i][6:].strip())
                i += 1
            bloques.append(('casillas', textos))
            continue
        elif re.match(r'^\d+\. ', linea):
            bloques.append(('numero', linea.split(' ', 1)))
        elif linea.startswith('- '):
            bloques.append(('vinieta', linea[2:].strip()))
        elif linea.startswith('> '):
            bloques.append(('recuadro', linea[2:].strip()))
        elif linea.startswith('!['):
            pie, archivo = re.match(r'!\[(.*)\]\((.*)\)', linea).groups()
            bloques.append(('imagen', (pie, nota.parent / archivo)))
        else:
            bloques.append(('parrafo', linea.strip()))
        i += 1
    return titulo, subtitulo, bloques


def portada(lienzo, titulo, subtitulo):
    """El fondo hueso, el logotipo, el título y el subtítulo, centrados."""
    lienzo.saveState()
    lienzo.setFillColor(FONDO)
    lienzo.rect(0, 0, ANCHO_PAGINA, ALTO_PAGINA, stroke=0, fill=1)
    ancho = 9 * cm
    alto = ancho * 1204 / 2480
    lienzo.drawImage(str(LOGOTIPO), (ANCHO_PAGINA - ancho) / 2, ALTO_PAGINA * 0.60, ancho, alto, mask='auto')
    lienzo.setFillColor(ACCION)
    lienzo.rect((ANCHO_PAGINA - 3 * cm) / 2, ALTO_PAGINA * 0.55, 3 * cm, 2.5, stroke=0, fill=1)
    lienzo.setFillColor(TEXTO)
    lienzo.setFont('Letra-Negrita', 26)
    nombre = titulo.split(':', 1)[1].strip().capitalize() if ':' in titulo else titulo
    lienzo.drawCentredString(ANCHO_PAGINA / 2, ALTO_PAGINA * 0.47, nombre)
    lienzo.setFillColor(SUAVE)
    lienzo.setFont('Letra', 12.5)
    for n, renglon in enumerate(subtitulo.split(' · ')):
        lienzo.drawCentredString(ANCHO_PAGINA / 2, ALTO_PAGINA * 0.42 - n * 18, renglon)
    lienzo.restoreState()


def pie_de_pagina(lienzo, doc):
    lienzo.saveState()
    lienzo.setStrokeColor(BORDE)
    lienzo.setLineWidth(0.6)
    lienzo.line(MARGEN, 1.4 * cm, ANCHO_PAGINA - MARGEN, 1.4 * cm)
    lienzo.setFont('Letra', 8.5)
    lienzo.setFillColor(SUAVE)
    lienzo.drawString(MARGEN, 1.0 * cm, doc.pie)
    lienzo.drawRightString(ANCHO_PAGINA - MARGEN, 1.0 * cm, str(lienzo.getPageNumber() - doc.desfase))
    lienzo.restoreState()


def encabezado(titulo, subtitulo):
    """El arranque de la primera página en el modo compacto: el logotipo, el título y el subtítulo."""
    ancho = 4.2 * cm
    estilo_titulo = ParagraphStyle('titulo', fontName='Letra-Negrita', fontSize=21, leading=26, textColor=TEXTO,
                                   spaceBefore=10, spaceAfter=2)
    estilo_subtitulo = ParagraphStyle('subtitulo', fontName='Letra', fontSize=10.5, leading=14, textColor=SUAVE,
                                      spaceAfter=4)
    return [Image(str(LOGOTIPO), ancho, ancho * 1204 / 2480, hAlign='LEFT'),
            Paragraph(en_linea(titulo.split(':', 1)[1].strip().capitalize() if ':' in titulo else titulo),
                      estilo_titulo),
            Paragraph(en_linea(subtitulo), estilo_subtitulo)]


def armar(nota, salida, compacto=False):
    titulo, subtitulo, bloques = leer(nota)
    historia = encabezado(titulo, subtitulo) if compacto else [PageBreak()]
    numero = 0
    for n, (tipo, valor) in enumerate(bloques):
        siguiente = bloques[n + 1][0] if n + 1 < len(bloques) else None
        if tipo == 'parrafo' and siguiente == 'tabla':
            historia.append(Paragraph(en_linea(valor), CUERPO_CON_TABLA))
            numero = 0
        elif tipo == 'seccion':
            if valor.startswith('Anexo'):
                historia.append(PageBreak())
            historia.append(Paragraph(en_linea(valor), SECCION))
            numero = 0
        elif tipo == 'subseccion':
            historia.append(Paragraph(en_linea(valor), SUBSECCION))
        elif tipo == 'parrafo':
            historia.append(Paragraph(en_linea(valor), CUERPO))
            numero = 0
        elif tipo == 'numero':
            numero += 1
            historia.append(Paragraph(en_linea(valor[1]), LISTA, bulletText=f'{numero}.'))
        elif tipo == 'vinieta':
            historia.append(Paragraph(en_linea(valor), LISTA, bulletText='•'))
        elif tipo == 'recuadro':
            historia += [Spacer(1, 4), recuadro(valor), Spacer(1, 8)]
        elif tipo == 'tabla':
            historia += [tabla(valor), Spacer(1, 10)]
        elif tipo == 'casillas':
            historia.append(casillas(valor))
        elif tipo == 'imagen':
            pie, archivo = valor
            from PIL import Image as Pil
            ancho, alto = Pil.open(archivo).size
            historia.append(KeepTogether([Image(str(archivo), ANCHO_UTIL, ANCHO_UTIL * alto / ancho),
                                          Paragraph(en_linea(pie), PIE)]))
    doc = SimpleDocTemplate(str(salida), pagesize=letter, leftMargin=MARGEN, rightMargin=MARGEN,
                            topMargin=MARGEN, bottomMargin=MARGEN, title=titulo, author=subtitulo.split(' · ')[-1])
    doc.pie = f'{titulo.split(":")[0]} · {subtitulo.split(" · ")[0]}'
    doc.desfase = 0 if compacto else 1
    primera = pie_de_pagina if compacto else (lambda c, d: portada(c, titulo, subtitulo))
    doc.build(historia, onFirstPage=primera, onLaterPages=pie_de_pagina)


if __name__ == '__main__':
    argumentos = [a for a in sys.argv[1:] if a != '--compacto']
    armar(Path(argumentos[0]), Path(argumentos[1]), compacto='--compacto' in sys.argv)
