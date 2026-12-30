export const paper = { width: 420, height: 297 }
export const metres = 1000 / 75

export const ink = {
  text: '#18282c', muted: '#466065', line: '#26383b', hair: '#8a9fa2', soft: '#edf3f4', fine: '#d0dce0',
  wall: '#eceded', cut: '#cbd6d5', floor: '#f6f7f6', steel: '#56696b', glass: '#a8ced8', cyan: '#1b6777',
  trace: '#705793', stamp: '#8d3e24', note: '#f4f6f4', road: '#e3e9e8', white: '#ffffff',
}

export const number = (value, digits = 2) => new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: digits, maximumFractionDigits: digits,
}).format(value)
export const level = (value) => (value >= 0 ? '+' : '') + number(value, 3)

export function createSheet(id, title, subtitle, scale = 75) {
  const barUnit = 1000 / scale
  const elements = []
  const add = (type, coords, options) => elements.push({ type, ...coords, ...options })
  const sheet = {
    id, title, subtitle, width: paper.width, height: paper.height, elements,
    line(x1, y1, x2, y2, options = {}) { add('line', { x1, y1, x2, y2 }, { stroke: ink.line, width: 0.24, ...options }) },
    rect(x, y, w, h, options = {}) { add('rect', { x, y, w, h }, { stroke: ink.line, width: 0.22, ...options }) },
    poly(points, options = {}) { add('poly', { points }, { stroke: ink.line, width: 0.24, ...options }) },
    circle(x, y, r, options = {}) { add('circle', { x, y, r }, { stroke: ink.line, width: 0.22, ...options }) },
    text(x, y, value, options = {}) { add('text', { x, y, value }, { size: 2.85, fill: ink.text, ...options }) },
  }
  sheet.rect(0, 0, paper.width, paper.height, { fill: ink.white, stroke: null })
  sheet.rect(8, 8, 404, 281, { stroke: ink.fine })
  sheet.text(16, 16, 'BUILDING 3D / PAKET GAMBAR MODEL', { size: 2.45, weight: 700, fill: ink.cyan })
  sheet.text(16, 24.4, title, { size: 6.15, weight: 700 })
  sheet.text(16, 30, subtitle, { size: 2.6, fill: ink.muted })
  sheet.rect(332, 14.2, 71.5, 11, { fill: '#fff6ef', stroke: '#d9b5a7' })
  sheet.text(368, 21, 'KOORDINASI / BELUM UNTUK KONSTRUKSI', { size: 2.65, fill: ink.stamp, weight: 700, anchor: 'middle' })
  sheet.line(8, 269, 412, 269, { stroke: ink.line, width: 0.34 })
  for (const x of [214, 329, 373]) sheet.line(x, 269, x, 289, { stroke: ink.fine })
  sheet.text(16, 275.4, 'RUMAH MODULAR 9 × 14 M', { size: 3.05, weight: 700 })
  sheet.text(16, 282, 'Ukuran dalam meter · Datum Y = 0,000 model · Ukuran lapangan perlu verifikasi', { size: 2.55, fill: ink.muted })
  sheet.text(221, 275.4, `SKALA BATANG / 1:${scale} PADA A3`, { size: 2.35, weight: 700, fill: ink.muted })
  const bars = Math.min(3, Math.floor(100 / barUnit))
  for (let i = 0; i < bars; i += 1) sheet.rect(222 + i * barUnit, 278, barUnit, 2.2, { fill: i % 2 ? ink.white : ink.line })
  for (let i = 0; i <= bars; i += 1) sheet.text(222 + i * barUnit, 284.8, i === bars ? bars + ' m' : String(i), { anchor: 'middle', size: 2.15 })
  sheet.text(336, 275.4, 'EDISI', { size: 2.3, fill: ink.muted, weight: 700 })
  sheet.text(336, 282, 'R0 · DATA MODEL', { size: 2.65, weight: 700 })
  sheet.text(379, 275.4, 'LEMBAR', { size: 2.3, fill: ink.muted, weight: 700 })
  sheet.text(379, 283.1, id, { size: 5.05, weight: 700 })
  return sheet
}

export function dimension(sheet, a, b, at, datum, label, axis = 'x') {
  const point = (along, across) => axis === 'x' ? [along, across] : [across, along]
  const paint = { stroke: ink.muted, width: 0.16 }
  sheet.line(...point(a, at), ...point(b, at), paint)
  for (const along of [a, b]) {
    sheet.line(...point(along, datum), ...point(along, at + Math.sign(at - datum) * 1.6), { stroke: ink.hair, width: 0.14 })
    sheet.line(...point(along - 1, at + 1), ...point(along + 1, at - 1), { stroke: ink.muted, width: 0.28 })
  }
  if (axis === 'x') sheet.text((a + b) / 2, at - 1.7, label, { size: 2.6, anchor: 'middle', weight: 700, fill: ink.muted })
  else sheet.text(at - 1.5, (a + b) / 2, label, { size: 2.55, anchor: 'middle', rotate: -90, weight: 700, fill: ink.muted })
}

export function labelBubble(sheet, x, y, label, color = ink.trace) {
  sheet.circle(x, y, 3, { stroke: color, fill: ink.white, width: 0.33 })
  sheet.text(x, y + 0.94, label, { anchor: 'middle', size: 2.7, weight: 700, fill: color })
}

export function annotationBox(sheet, { x, y, w, h, title, lines }) {
  sheet.rect(x, y, w, h, { fill: ink.note, stroke: ink.fine })
  sheet.text(x + 4, y + 7, title, { size: 2.55, fill: ink.cyan, weight: 700 })
  lines.forEach((line, index) => sheet.text(x + 4, y + 13 + 4.15 * index, line, { size: 2.55, fill: ink.muted }))
}
