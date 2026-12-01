import { BUILDING, HIP_ROOF, MODULES } from '../building/layout.js'
import { beamTopY, cutA, cutB, floorY, getDrawingData, roofElevation, roofRidgeY, soffitY } from './model-data.js'
import { annotationBox, createSheet, dimension, ink, labelBubble, level, metres, number } from './sheet.js'

const roomLabels = ['Ruang tamu', 'Ruang kerja', 'Koridor tengah', 'Kamar depan kanan',
  'Kamar belakang kiri', 'Area belakang tengah', 'Kamar belakang kanan']
const gridLabels = ['A', 'B', 'C', 'D']
const within = (value, min, max) => value >= min - 1e-7 && value <= max + 1e-7
const onCut = ({ min, max }, axis, coordinate) => within(coordinate, min[axis], max[axis])
const byCode = (a, b) => a.code.localeCompare(b.code)

function projectedRect(sheet, from, to, map, style) {
  const [x1, y1] = map(...from)
  const [x2, y2] = map(...to)
  sheet.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1), style)
}

function clearDimension(boxes, axis, roomCenter, nominal, other) {
  const crossAxis = axis === 0 ? 2 : 0
  const edges = [roomCenter - nominal / 2, roomCenter + nominal / 2]
  const relevant = boxes.filter((box) => onCut(box, 1, 1.2) && onCut(box, crossAxis, other))
  const low = relevant.filter(({ max }) => Math.abs(max[axis] - edges[0]) < 0.16)
  const high = relevant.filter(({ min }) => Math.abs(min[axis] - edges[1]) < 0.16)
  return low.length && high.length ? Math.min(...high.map(({ min }) => min[axis]))
    - Math.max(...low.map(({ max }) => max[axis])) : null
}

function openingGroup(data, codes) {
  return data.openings.find(({ code }) => codes.includes(code))
}

function planNotes(sheet, data) {
  const x = 255
  const headings = (y, title, detail) => {
    sheet.text(x, y, title, { size: 3.15, weight: 700, fill: ink.cyan })
    if (detail) sheet.text(x, y + 4.8, detail, { size: 2.48, fill: ink.muted })
  }
  headings(43.5, 'UKURAN RUANG', 'Bersih antar muka finishing pada garis ukur representatif')
  sheet.rect(x, 52, 144, 6.5, { fill: ink.soft, stroke: ink.fine })
  sheet.text(x + 3, 56.45, 'Ruang', { weight: 700, size: 2.5 })
  sheet.text(343, 56.45, 'Grid', { weight: 700, size: 2.5, anchor: 'end' })
  sheet.text(396, 56.45, 'Lebar × dalam bersih', { weight: 700, size: 2.5, anchor: 'end' })
  for (const [index, module] of MODULES.entries()) {
    const rowY = 63.1 + index * 5.9
    const [cx, , cz] = module.position
    const width = clearDimension(data.wallFinishes, 0, cx, module.width, cz + 0.04)
    const depth = cx ? clearDimension(data.wallFinishes, 2, cz, module.depth, cx) : null
    sheet.line(x, rowY + 2.05, 399, rowY + 2.05, { stroke: ink.fine, width: 0.12 })
    sheet.text(x + 3, rowY, roomLabels[index], { size: 2.5 })
    sheet.text(343, rowY, `${number(module.width)} × ${number(module.depth)}`, { size: 2.5, anchor: 'end' })
    sheet.text(396, rowY, `${width === null ? '-' : number(width)} × ${depth === null ? '-' : number(depth)}`, { size: 2.5, anchor: 'end' })
  }
  sheet.text(x, 107.4, 'Tanda - pada sisi terbuka. Tonjolan kolom diperlihatkan pada denah.', { size: 2.35, fill: ink.muted })

  headings(120, 'POSISI DAN DIMENSI PINTU', 'Nominal bukaan dinding · posisi pusat pada sumbu model')
  sheet.rect(x, 128, 144, 6.5, { fill: ink.soft, stroke: ink.fine })
  for (const [offset, label] of [[3, 'Kode / lokasi'], [65, 'Lebar × tinggi'], [106, 'Pusat X / Z']]) {
    sheet.text(x + offset, 132.35, label, { weight: 700, size: 2.48 })
  }
  const doors = data.openings.filter(({ kind }) => kind === 'door').sort(byCode)
  const descriptions = ['Fasad utama', 'Keluar belakang', 'Ruang kerja', 'Kamar depan kanan', 'Kamar belakang kiri', 'Kamar belakang kanan']
  doors.forEach((door, index) => {
    const rowY = 140 + index * 5.9
    sheet.line(x, rowY + 2.05, 399, rowY + 2.05, { stroke: ink.fine, width: 0.12 })
    sheet.text(x + 3, rowY, `${door.code}  ${descriptions[index]}`, { size: 2.5 })
    sheet.text(x + 65, rowY, `${number(door.width)} × ${number(door.openingTop - door.bottom)}`, { size: 2.5 })
    sheet.text(x + 106, rowY, `${number(door.x)} / ${number(door.z)}`, { size: 2.5 })
  })
  sheet.text(x, 176, 'P02 diukur sampai puncak lengkung. Tinggi pintu memakai datum model.', { size: 2.3, fill: ink.muted })

  headings(189.5, 'JENDELA DAN VENTILASI', 'Ukuran nominal · ambang bawah terhadap datum model')
  const windowRows = [
    ['J01-J02', 'Jendela depan', ['J01', 'J02']], ['J03-J04', 'Jendela tinggi tengah', ['J03', 'J04']],
    ['J05-J06', 'Jendela tinggi belakang', ['J05', 'J06']], ['V01-V03', 'Ventilasi fasad', ['V01', 'V02', 'V03']],
  ]
  windowRows.forEach(([codes, name, matched], index) => {
    const selected = data.openings.filter(({ code }) => matched.includes(code))
    const [opening] = selected
    const spans = [...new Set(selected.map(({ width }) => number(width)))].join(' / ')
    const y = 201.4 + index * 5.75
    sheet.text(x, y, `${codes}  ${name}`, { size: 2.5 })
    sheet.text(399, y, `${spans} × ${number(opening.openingTop - opening.bottom)}  |  ${level(opening.bottom)}`, { size: 2.5, anchor: 'end', fill: ink.muted })
  })
  sheet.text(x, 222.2, 'V01, V02, dan V03 masing-masing di atas J01, P01, dan J02.', { size: 2.30, fill: ink.muted })
  annotationBox(sheet, { x, y: 224, w: 144, h: 34, title: 'CATATAN TAPAK', lines: [
    'Sumbu X ke kanan dan Z ke fasad. Arah utara dan batas bidang perlu data ukur.',
    'Jarak bebas ke jalan pada skema diukur dari tepi lantai cor 9,00 × 3,00 m.',
    'Jejak poer, garis atap, dan bukaan di atas bidang potong digambar putus-putus.',
    'Konfirmasi elevasi jalan, batas lahan, sempadan, dan kondisi eksisting di tapak.',
  ] })
}

function makePlan(data) {
  const sheet = createSheet('A-01', 'Denah terukur', 'Bidang potong Y +1,200 m · Grid struktur, bukaan, teras, dan garis potongan')
  const map = (x, z) => [144 + x * metres, 47 + (z - BUILDING.backZ) * metres]
  const px = (x) => map(x, 0)[0]
  const pz = (z) => map(0, z)[1]
  const planY = 1.2
  const pale = { fill: ink.floor, stroke: ink.fine, width: 0.19 }
  for (const module of MODULES) {
    const [cx, , cz] = module.position
    projectedRect(sheet, [cx - module.width / 2, cz - module.depth / 2], [cx + module.width / 2, cz + module.depth / 2], map, pale)
  }
  projectedRect(sheet, [data.apron.min[0], data.apron.min[2]], [data.apron.max[0], data.apron.max[2]], map,
    { fill: ink.soft, stroke: ink.hair, width: 0.23 })
  projectedRect(sheet, [data.walkway.min[0], data.walkway.min[2]], [data.walkway.max[0], data.walkway.max[2]], map,
    { ...pale, fill: ink.road })
  const roadLine = pz(data.road.min[2])
  sheet.rect(px(-5.9), roadLine, metres * 11.8, 4.1, { fill: ink.road, stroke: null })
  sheet.line(px(-5.9), roadLine, px(5.9), roadLine, { stroke: ink.line, width: 0.28 })
  sheet.text(px(4.1), roadLine + 2.85, 'TEPI JALAN', { size: 2.2, fill: ink.muted, anchor: 'end' })

  for (const x of data.gridX) sheet.line(px(x), pz(-6.16), px(x), pz(5.42), { stroke: ink.hair, width: 0.14, dash: [1.75, 1.2] })
  for (const z of data.gridZ) sheet.line(px(-4.88), pz(z), px(4.82), pz(z), { stroke: ink.hair, width: 0.14, dash: [1.75, 1.2] })
  projectedRect(sheet, [-HIP_ROOF.eaveHalfWidth, HIP_ROOF.eaveBackZ], [HIP_ROOF.eaveHalfWidth, HIP_ROOF.eaveFrontZ], map,
    { stroke: ink.hair, dash: [2.25, 1.3], width: 0.17 })
  for (const box of data.footings.filter(({ min, max }) => max[0] - min[0] > BUILDING.columnSize * 2)) {
    projectedRect(sheet, [box.min[0], box.min[2]], [box.max[0], box.max[2]], map, { stroke: ink.hair, dash: [1.35, 1.15], width: 0.15 })
  }

  for (const box of [...data.wallCores, ...data.wallFinishes, ...data.columns].filter((part) => onCut(part, 1, planY))) {
    projectedRect(sheet, [box.min[0], box.min[2]], [box.max[0], box.max[2]], map, { fill: ink.cut, stroke: ink.line, width: 0.19 })
  }
  for (const post of data.canopyPosts) projectedRect(sheet, [post.min[0], post.min[2]], [post.max[0], post.max[2]], map, { fill: ink.steel, stroke: ink.steel })

  for (const opening of data.openings.filter(({ kind }) => kind !== 'vent')) {
    const { x, z, width, alongZ, kind, highWindow, leaves, code } = opening
    if (kind === 'window') {
      const offset = width / 2
      const endpoints = alongZ ? [[x, z - offset], [x, z + offset]] : [[x - offset, z], [x + offset, z]]
      const paint = { stroke: ink.cyan, width: highWindow ? 0.36 : 0.48, dash: highWindow ? [1.2, 0.75] : undefined }
      sheet.line(...map(...endpoints[0]), ...map(...endpoints[1]), paint)
    }
    for (const leaf of leaves) {
      const swing = Array.from({ length: 17 }, (_, i) => {
        const angle = i / 16 * leaf.angle
        return map(leaf.x + leaf.dx * Math.cos(angle) + leaf.dz * Math.sin(angle), leaf.z - leaf.dx * Math.sin(angle) + leaf.dz * Math.cos(angle))
      })
      sheet.poly(swing, { stroke: ink.muted, width: 0.18 })
      sheet.line(...map(leaf.x, leaf.z), ...swing.at(-1), { stroke: ink.muted, width: 0.27 })
    }
    const lx = alongZ ? px(x) + (x < 0 ? -5.4 : 5.4) : px(x) + (code === 'P01' || code === 'P02' ? 5.2 : 0)
    const ly = alongZ ? pz(z) - 3.7 : pz(z) + (z === BUILDING.frontZ ? -4.4 : 4.5)
    sheet.text(lx, ly, code, { size: 2.33, weight: 700, fill: kind === 'window' ? ink.cyan : ink.muted, anchor: 'middle' })
  }

  const traceStyle = { stroke: ink.trace, dash: [5, 1.5, 0.85, 1.5], width: 0.26 }
  sheet.line(px(cutA), pz(BUILDING.backZ) - 2, px(cutA), pz(BUILDING.frontZ) + 0.15, traceStyle)
  sheet.line(px(cutA), 214.8, px(cutA), pz(data.apron.max[2]) - 7, traceStyle)
  sheet.line(px(-4.5) - 15, pz(cutB), px(4.5) + 15, pz(cutB), traceStyle)
  labelBubble(sheet, px(cutA), pz(BUILDING.backZ) - 1, 'A')
  labelBubble(sheet, px(cutA), pz(data.apron.max[2]) - 7, 'A')
  labelBubble(sheet, px(-4.5) - 15, pz(cutB), 'B')
  labelBubble(sheet, px(4.5) + 15, pz(cutB), 'B')

  for (const [index, room] of MODULES.entries()) {
    const [x, , z] = room.position
    const labelX = x || 0.67
    const labelZ = z + (index === 0 ? -0.25 : index < 4 ? -0.82 : -0.48)
    sheet.text(...map(labelX, labelZ), roomLabels[index], { anchor: 'middle', weight: 700, size: 2.63 })
  }
  sheet.text(px(-2.42), pz(6.67), 'TERAS / KANOPI LEBAR', { size: 2.75, fill: ink.muted, anchor: 'middle', weight: 700 })
  sheet.text(px(4.2), pz(9.18), 'FASAD KE JALAN', { size: 2.4, fill: ink.muted, anchor: 'end', weight: 700 })

  const left = px(data.gridX[0])
  const right = px(data.gridX.at(-1))
  const rear = pz(BUILDING.backZ)
  const front = pz(BUILDING.frontZ)
  dimension(sheet, left, right, 212.4, 206.5, `${number(BUILDING.width)} m`)
  for (const [index, x] of data.gridX.entries()) {
    labelBubble(sheet, px(x), pz(BUILDING.backZ) + 5.2, gridLabels[index], ink.muted)
    if (index) dimension(sheet, px(data.gridX[index - 1]), px(x), 204, front + 0.85, number(x - data.gridX[index - 1]))
  }
  dimension(sheet, rear, front, 32, left - 3.8, `${number(BUILDING.depth)} m`, 'y')
  for (const [index, z] of data.gridZ.entries()) {
    labelBubble(sheet, right + 7, pz(z), String(index + 1), ink.muted)
    if (index) dimension(sheet, pz(z), pz(data.gridZ[index - 1]), 47.6, left - 3.8, number(data.gridZ[index - 1] - z), 'y')
  }
  dimension(sheet, pz(data.apron.min[2]), pz(data.apron.max[2]), 55, left, number(data.apron.max[2] - data.apron.min[2]), 'y')
  dimension(sheet, pz(data.apron.max[2]), roadLine, 55, left, number(data.road.min[2] - data.apron.max[2]), 'y')
  planNotes(sheet, data)
  return sheet
}

function electricalSlice(sheet, data, axis, coordinate, map) {
  const horizontal = axis === 0 ? 2 : 0
  const marked = new Set()
  for (const circuit of data.circuits) {
    for (const { a, b } of circuit.segments) {
      if (Math.max(a[1], b[1]) < 3.72 || !within(coordinate, Math.min(a[axis], b[axis]), Math.max(a[axis], b[axis]))) continue
      if (a[axis] === b[axis]) {
        sheet.line(...map(a[horizontal], a[1]), ...map(b[horizontal], b[1]), { width: 0.28, stroke: ink.cyan, dash: [1.15, 0.8] })
        continue
      }
      const t = (coordinate - a[axis]) / (b[axis] - a[axis])
      const x = a[horizontal] + t * (b[horizontal] - a[horizontal])
      const y = a[1] + t * (b[1] - a[1])
      const key = `${x.toFixed(3)}/${y.toFixed(3)}`
      if (marked.has(key)) continue
      marked.add(key)
      sheet.circle(...map(x, y), 0.47, { fill: ink.white, stroke: ink.cyan, width: 0.19 })
    }
  }
}

function sectionParts(sheet, data, axis, coordinate, map, limits) {
  const horizontal = axis === 0 ? 2 : 0
  sheet.line(...map(limits[0], BUILDING.groundY), ...map(limits[1], BUILDING.groundY), { stroke: ink.hair, width: 0.21 })
  const from = axis === 0 ? BUILDING.backZ : -BUILDING.width / 2
  const to = axis === 0 ? BUILDING.frontZ : BUILDING.width / 2
  projectedRect(sheet, [from, 0], [to, BUILDING.floorThickness], map, { fill: ink.cut, width: 0.26 })
  sheet.line(...map(from, floorY), ...map(to, floorY), { width: 0.31 })
  for (const box of [...data.slopeBeam, ...data.footings, ...data.wallCores, ...data.wallFinishes, ...data.columns, ...data.ring]) {
    if (!onCut(box, axis, coordinate)) continue
    projectedRect(sheet, [box.min[horizontal], box.min[1]], [box.max[horizontal], box.max[1]], map, { fill: ink.cut, width: 0.18 })
  }
  const grids = axis === 0 ? [...data.gridZ].reverse() : data.gridX
  const halfBeam = BUILDING.upperRingBeamWidth / 2
  for (let i = 1; i < grids.length; i += 1) {
    sheet.line(...map(grids[i - 1] + halfBeam, soffitY), ...map(grids[i] - halfBeam, soffitY), { width: 0.34, stroke: ink.steel })
  }

  const chosen = data.openings.filter(({ kind, alongZ, width, x, z }) => kind !== 'door' &&
    (axis === 0 ? !alongZ && within(coordinate, x - width / 2, x + width / 2)
      : alongZ && within(coordinate, z - width / 2, z + width / 2)))
  for (const entry of chosen) {
    const center = axis === 0 ? entry.z : entry.x
    projectedRect(sheet, [center - 0.063, entry.bottom], [center + 0.063, entry.openingTop], map, { fill: ink.glass, stroke: ink.cyan, width: 0.24 })
  }
  const roofStations = axis === 0
    ? [HIP_ROOF.eaveBackZ, HIP_ROOF.ridgeBackZ, HIP_ROOF.ridgeFrontZ, HIP_ROOF.eaveFrontZ]
    : [-HIP_ROOF.eaveHalfWidth, 0, HIP_ROOF.eaveHalfWidth]
  sheet.poly(roofStations.map((station) => map(station, axis === 0 ? roofElevation(coordinate, station) : roofElevation(station, coordinate))),
    { stroke: ink.line, width: 0.78 })
  electricalSlice(sheet, data, axis, coordinate, map)
}

function leader(sheet, from, to, label, align = 'start') {
  sheet.circle(...from, 0.69, { fill: ink.cyan, stroke: null })
  sheet.line(...from, ...to, { stroke: ink.hair, width: 0.19 })
  const sign = align === 'end' ? -1 : 1
  sheet.line(...to, to[0] + sign * 4, to[1], { stroke: ink.hair, width: 0.19 })
  sheet.text(to[0] + sign * 5, to[1] + 0.5, label, { size: 2.65, anchor: align, fill: ink.muted })
}

function elevationTable(sheet, x, y, width, rows) {
  sheet.text(x, y, 'ELEVASI TERHADAP DATUM MODEL', { size: 3.15, weight: 700, fill: ink.cyan })
  rows.forEach(([label, value], index) => {
    const row = y + 8 + index * 6.4
    sheet.line(x, row + 2.15, x + width, row + 2.15, { stroke: ink.fine, width: 0.15 })
    sheet.text(x, row, label, { size: 2.55 })
    sheet.text(x + width, row, level(value), { size: 2.62, weight: 700, anchor: 'end', fill: ink.muted })
  })
}

function makeLongSection(data) {
  const sheet = createSheet('A-02', 'Potongan memanjang A-A', 'Sumbu X = 0,000 m · Dari halaman belakang ke jalan, melalui pintu utama dan pintu belakang')
  const map = (z, y) => [38 + (z - HIP_ROOF.eaveBackZ) * metres, 165 - y * metres]
  const x = (z) => map(z, 0)[0]
  sectionParts(sheet, data, 0, cutA, map, [-7.55, data.road.max[2]])
  const [apronStart, apronEnd] = data.apronTop
  const [canopyStart, canopyEnd] = data.canopyTop
  const apronThickness = apronEnd[1] - data.apron.min[1]
  sheet.poly([map(...apronStart), map(...apronEnd), map(apronEnd[0], apronEnd[1] - apronThickness), map(apronStart[0], apronStart[1] - apronThickness)],
    { fill: ink.cut, closed: true, width: 0.25 })
  projectedRect(sheet, [data.walkway.min[2], data.walkway.min[1]], [data.walkway.max[2], data.walkway.max[1]], map,
    { fill: ink.road, width: 0.19 })
  projectedRect(sheet, [data.road.min[2], data.road.min[1]], [data.road.max[2], data.road.max[1]], map, { fill: ink.road, width: 0.21 })
  sheet.line(...map(...canopyStart), ...map(...canopyEnd), { width: 0.62, stroke: ink.line })
  for (const [index, z] of data.gridZ.entries()) labelBubble(sheet, x(z), 177, String(index + 1), ink.muted)
  const ordered = [...data.gridZ].reverse()
  for (let i = 1; i < ordered.length; i += 1) dimension(sheet, x(ordered[i - 1]), x(ordered[i]), 187.2, 181.15, number(ordered[i] - ordered[i - 1]))
  dimension(sheet, x(BUILDING.backZ), x(BUILDING.frontZ), 195.15, 190, `${number(BUILDING.depth)} m`)
  dimension(sheet, x(apronStart[0]), x(apronEnd[0]), 187.2, 166.1, `${number(apronEnd[0] - apronStart[0])} m`)
  dimension(sheet, x(apronEnd[0]), x(data.road.min[2]), 187.2, 166.1, `${number(data.road.min[2] - apronEnd[0])} m`)

  const names = [['Area belakang', -4.52], ['Koridor', -1.0], ['Ruang tamu', 3.0], ['Teras kanopi', 6.62], ['Jalan raya', 13.0]]
  for (const [name, z] of names) sheet.text(x(z), z === 13 ? 160.65 : 153.1, name, { anchor: 'middle', size: 2.85, weight: 700 })
  leader(sheet, map(-0.5, roofRidgeY), [139, 72.5], `Bubungan ${level(roofRidgeY)} m`)
  leader(sheet, map(2.6, soffitY), [163, 123.5], `Plafon ${level(soffitY)} m`, 'end')
  leader(sheet, map(...canopyEnd), [257, 101.5], `Penutup kanopi depan ${level(canopyEnd[1])} m`)
  leader(sheet, map(7.62, apronEnd[1] + 0.008), [252, 146.3], 'Lantai beton cor miring')
  sheet.text(x(-5.83), 139.9, 'P02', { size: 2.45, fill: ink.cyan })
  sheet.text(x(4.47), 139.9, 'P01', { size: 2.45, fill: ink.cyan })

  elevationTable(sheet, 19, 211, 165, [
    ['Lantai jadi dalam rumah', floorY], ['Sisi bawah ring balok / plafon', soffitY],
    ['Sumbu ring balok', BUILDING.wallHeight], ['Sisi atas ring balok', beamTopY], ['Permukaan jalan dalam model', data.road.max[1]],
  ])
  annotationBox(sheet, { x: 208, y: 208, w: 192, h: 47, title: 'YANG DILINTASI / YANG PERLU DICEK', lines: [
    'Potongan melalui pintu P01 dan P02. Tiang dan poer berada di luar bidang potong A-A.',
    'Lingkaran biru adalah titik pipa yang melintasi bidang potong. Garis biru menunjukkan',
    'pipa yang searah bidang potong. Diameter, detail tumpuan, dan struktur perlu verifikasi.',
    `Lantai cor dari ${level(apronStart[1])} ke ${level(apronEnd[1])} m. Tepi jalan mengikuti geometri model.`,
    'Gunakan hasil ukur untuk menentukan hubungan lantai, jalan, dan titik pembuangan air.',
  ] })
  return sheet
}

function makeCrossSection(data) {
  const sheet = createSheet('A-03', 'Potongan melintang B-B', `Sumbu Z = ${number(cutB, 3)} m · Melalui ruang kerja, koridor, kamar depan, dan dua jendela tinggi`)
  const map = (x, y) => [145 + x * metres, 171 - y * metres]
  const px = (x) => map(x, 0)[0]
  sectionParts(sheet, data, 2, cutB, map, [-6.2, 6.2])
  const window = openingGroup(data, ['J03', 'J04'])
  for (const [index, x] of data.gridX.entries()) {
    labelBubble(sheet, px(x), 183, gridLabels[index], ink.muted)
    if (index) dimension(sheet, px(data.gridX[index - 1]), px(x), 194, 187.3, number(x - data.gridX[index - 1]))
  }
  dimension(sheet, px(data.gridX[0]), px(data.gridX.at(-1)), 202, 196.2, `${number(BUILDING.width)} m`)
  dimension(sheet, map(4.5, floorY)[1], map(4.5, soffitY)[1], 239, px(4.5) + 2.8,
    `${number(soffitY - floorY, 3)} m bersih`, 'y')
  for (const [name, x] of [['Ruang kerja', -3], ['Koridor tengah', 0], ['Kamar depan kanan', 3]]) {
    sheet.text(px(x), 157.3, name, { size: 2.9, anchor: 'middle', weight: 700 })
  }
  leader(sheet, map(0, roofRidgeY), [153, 70.2], `Bubungan atap ${level(roofRidgeY)} m`)
  leader(sheet, map(-4.5, (window.bottom + window.openingTop) / 2), [69, 124.8], 'J03 · Jendela tinggi', 'end')
  leader(sheet, map(4.5, (window.bottom + window.openingTop) / 2), [224, 126.8], 'J04 · Jendela tinggi')
  leader(sheet, map(-1.5, BUILDING.wallHeight), [103, 102.5], 'Ring balok', 'end')
  leader(sheet, map(2.6, soffitY), [209, 107], 'Plafon putih')
  elevationTable(sheet, 270, 51, 129, [
    ['Bubungan atap', roofRidgeY], ['Atas ring balok', beamTopY], ['Sumbu ring balok', BUILDING.wallHeight],
    ['Bawah ring balok / plafon', soffitY], ['Kepala jendela tinggi', window.openingTop],
    ['Ambang jendela tinggi', window.bottom], ['Lantai jadi', floorY], ['Tanah visual model', BUILDING.groundY],
  ])
  annotationBox(sheet, { x: 270, y: 122, w: 129, h: 43, title: 'PEMBACAAN POTONGAN', lines: [
    `J03 dan J04 · nominal ${number(window.width)} × ${number(window.openingTop - window.bottom)} m per bukaan.`,
    `Tinggi sumbu ring dari datum model ${number(BUILDING.wallHeight)} m.`,
    `Tinggi bersih dari lantai jadi ke plafon ${number(soffitY - floorY, 3)} m.`,
    'Poer berada di luar bidang potong B-B.',
    'Rangka baja ringan dan tumpuan akhir menunggu desain.',
  ] })
  annotationBox(sheet, { x: 20, y: 219, w: 379, h: 35, title: 'KOORDINASI STRUKTUR DAN INSTALASI', lines: [
    'Periksa detail ring balok, pengaku dinding, lintel, serta tumpuan jendela tinggi sebelum menerbitkan gambar kerja.',
    'Tanda biru memperlihatkan posisi pipa dari skema tempel pada bidang potong. Ruang plafon, akses inspeksi, dan jalur aktual perlu diukur.',
    'Dimensi struktur yang tergambar mengikuti model. Penampang, tulangan, angkur, sambungan, dan kondisi tanah memerlukan verifikasi.',
  ] })
  return sheet
}

export function createDrawingSheets() {
  const data = getDrawingData()
  return [makePlan(data), makeLongSection(data), makeCrossSection(data)].map(({ id, title, subtitle, width, height, elements }) =>
    ({ id, title, subtitle, width, height, elements }))
}
