import argparse
import json
import os
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


def fonts():
    directory = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts'
    regular, bold = directory / 'arial.ttf', directory / 'arialbd.ttf'
    if regular.is_file() and bold.is_file():
        pdfmetrics.registerFont(TTFont('DrawingPlain', str(regular)))
        pdfmetrics.registerFont(TTFont('DrawingBold', str(bold)))
        return {False: 'DrawingPlain', True: 'DrawingBold'}
    return {False: 'Helvetica', True: 'Helvetica-Bold'}


def draw_text(canvas, shape, height, typefaces):
    x = shape['x'] * mm
    y = (height - shape['y']) * mm
    canvas.setFillColor(HexColor(shape['fill']))
    canvas.setFont(typefaces[shape.get('weight') == 700], shape['size'] * mm)
    canvas.translate(x, y)
    canvas.rotate(-shape.get('rotate', 0))
    anchor = shape.get('anchor')
    draw = canvas.drawCentredString if anchor == 'middle' else canvas.drawRightString if anchor == 'end' else canvas.drawString
    draw(0, 0, shape['value'])


def draw_shape(canvas, shape, height, typefaces):
    def vertical(y):
        return (height - y) * mm

    if shape['type'] == 'text':
        draw_text(canvas, shape, height, typefaces)
        return
    stroke = bool(shape.get('stroke'))
    fill = bool(shape.get('fill'))
    canvas.setLineWidth(shape.get('width', 0) * mm)
    if stroke:
        canvas.setStrokeColor(HexColor(shape['stroke']))
    if fill:
        canvas.setFillColor(HexColor(shape['fill']))
    if 'dash' in shape:
        canvas.setDash([value * mm for value in shape['dash']])
    if shape['type'] == 'line':
        canvas.line(shape['x1'] * mm, vertical(shape['y1']), shape['x2'] * mm, vertical(shape['y2']))
    elif shape['type'] == 'rect':
        canvas.rect(shape['x'] * mm, vertical(shape['y'] + shape['h']), shape['w'] * mm, shape['h'] * mm,
                    fill=int(fill), stroke=int(stroke))
    elif shape['type'] == 'circle':
        canvas.circle(shape['x'] * mm, vertical(shape['y']), shape['r'] * mm, fill=int(fill), stroke=int(stroke))
    elif shape['type'] == 'poly':
        path = canvas.beginPath()
        start, *remaining = shape['points']
        path.moveTo(start[0] * mm, vertical(start[1]))
        for x, y in remaining:
            path.lineTo(x * mm, vertical(y))
        if shape.get('closed'):
            path.close()
        canvas.drawPath(path, fill=int(fill), stroke=int(stroke))
    else:
        raise ValueError(f"Unsupported element {shape['type']}")


def write_pdf(source, output):
    sheets = json.loads(source.read_text(encoding='utf-8'))
    typefaces = fonts()
    canvas = Canvas(str(output))
    canvas.setTitle('Building 3D - Denah dan Potongan Rumah Modular')
    canvas.setSubject('R0 - Koordinasi dari model 9 x 11 m')
    canvas.setAuthor('Building 3D')
    canvas.setCreator('Building 3D - Paket gambar model')
    for sheet in sheets:
        canvas.setPageSize((sheet['width'] * mm, sheet['height'] * mm))
        canvas.bookmarkPage(sheet['id'])
        canvas.addOutlineEntry(f"{sheet['id']} {sheet['title']}", sheet['id'])
        for shape in sheet['elements']:
            canvas.saveState()
            draw_shape(canvas, shape, sheet['height'], typefaces)
            canvas.restoreState()
        canvas.showPage()
    canvas.save()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    write_pdf(args.source, args.output)
