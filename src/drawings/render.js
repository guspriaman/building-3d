import { createDrawingSheets } from './building-sheets.js'

const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
const f = (value) => Number(value.toFixed(4))

function svgElement(shape) {
  if (shape.type === 'text') {
    const rotate = shape.rotate ? ` transform="rotate(${shape.rotate} ${f(shape.x)} ${f(shape.y)})"` : ''
    return `<text x="${f(shape.x)}" y="${f(shape.y)}" fill="${shape.fill}" font-size="${shape.size}" font-weight="${shape.weight ?? 400}" text-anchor="${shape.anchor ?? 'start'}"${rotate}>${escape(shape.value)}</text>`
  }
  const paint = `stroke="${shape.stroke ?? 'none'}" stroke-width="${shape.width ?? 0}" fill="${shape.fill ?? 'none'}"${shape.dash ? ` stroke-dasharray="${shape.dash.join(' ')}"` : ''}`
  if (shape.type === 'line') return `<line x1="${f(shape.x1)}" y1="${f(shape.y1)}" x2="${f(shape.x2)}" y2="${f(shape.y2)}" ${paint}/>`
  if (shape.type === 'rect') return `<rect x="${f(shape.x)}" y="${f(shape.y)}" width="${f(shape.w)}" height="${f(shape.h)}" ${paint}/>`
  if (shape.type === 'circle') return `<circle cx="${f(shape.x)}" cy="${f(shape.y)}" r="${f(shape.r)}" ${paint}/>`
  const tag = shape.closed ? 'polygon' : 'polyline'
  return `<${tag} points="${shape.points.map((point) => point.map(f).join(',')).join(' ')}" ${paint}/>`
}

export function drawingPage() {
  const sheets = createDrawingSheets()
  const sheetNav = sheets.map(({ id, title }) => `<a href="#${id}">${id} <span>${escape(title)}</span></a>`).join('')
  const drawings = sheets.map(({ id, title, subtitle, width, height, elements }) => `
    <section class="sheet" id="${id}" aria-label="${escape(title)}">
      <svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${id}-title ${id}-desc" viewBox="0 0 ${width} ${height}" width="${width}mm" height="${height}mm" font-family="Arial, sans-serif">
        <title id="${id}-title">${escape(title)}</title><desc id="${id}-desc">${escape(subtitle)}</desc>
        ${elements.map(svgElement).join('\n')}
      </svg>
    </section>`).join('')
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Denah dan potongan · Building 3D</title>
  <style>
    :root {color:#203236;background:#e6eeed;font:16px/1.5 Arial,sans-serif}
    * {box-sizing:border-box} body {margin:0} button,a {font:inherit}
    header {max-width:1330px;margin:auto;padding:20px 24px 16px}
    .top {display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}
    a {color:#155551;text-underline-offset:3px}
    h1 {font-size:clamp(1.65rem,3vw,2.5rem);line-height:1.1;margin:20px 0 8px}
    p {margin:0;color:#425d5f;font-size:.9rem}
    button {border:0;border-radius:8px;padding:8px 13px;background:#174b47;color:#fff;cursor:pointer}
    nav {display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
    nav a {background:#fff;border:1px solid #b5cac8;border-radius:7px;padding:7px 11px;text-decoration:none;font-weight:700;font-size:.83rem}
    nav span {color:#425d5f;font-weight:400;margin-left:4px}
    main {padding:0 24px 24px;max-width:1330px;margin:auto}
    .sheet {overflow:auto;margin-bottom:20px;box-shadow:0 5px 20px #26434c25;background:#fff}
    .sheet svg {display:block;width:100%;min-width:820px;height:auto}
    @media(max-width:720px) {header,main {padding-right:12px;padding-left:12px}}
    @page {size:A3 landscape;margin:0}
    @media print {body,html,main {margin:0;padding:0;width:420mm;max-width:none;height:auto;background:#fff}
      header {display:none}.sheet {width:420mm;height:297mm;margin:0;box-shadow:none;overflow:hidden;break-after:page}
      .sheet:last-child {break-after:auto}.sheet svg {width:420mm;height:297mm;min-width:0;print-color-adjust:exact}}
  </style>
</head>
<body>
  <header>
    <div class="top">
      <a href="../../">← Model Building 3D</a>
      <a href="../../?tampilan=potongan">Buka potongan 3D</a>
      <button type="button" onclick="window.print()">Cetak A3</button>
    </div>
    <h1>Denah dan potongan rumah</h1>
    <p>Empat lembar koordinasi. Cetak A3 lanskap pada 100% untuk mempertahankan skala denah 1:100, potongan rumah 1:75 dan detail Kamar 1 pada 1:25.</p>
    <nav aria-label="Lembar gambar">${sheetNav}</nav>
  </header>
  <main>${drawings}</main>
</body>
</html>`
}
