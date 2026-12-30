import { BUILDING, BUILDING_SECTIONS, HIP_ROOF, TERRACE, SITE, pavingY, MODULES, FRONT, MIDDLE, REAR, ENSUITE, LEFT, wallFaceOffset } from '../building/layout.js'
import { beamTopY, cutA, cutB, floorY, getDrawingData, roofElevation, roofRidgeY, soffitY } from './model-data.js'
import { annotationBox, createSheet, dimension, ink, labelBubble, level, metres, number } from './sheet.js'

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
  const bathroom = { name: 'Kamar mandi dalam', type: 'bathroom', width: ENSUITE.width, depth: ENSUITE.depth,
    position: [ENSUITE.centerX, 0, ENSUITE.centerZ] }
  for (const [index, module] of [...MODULES, bathroom].entries()) {
    const rowY = 63.1 + index * 5.6
    const [cx, , cz] = module.position
    const width = clearDimension(data.wallFinishes, 0, cx, module.width, module === bathroom ? ENSUITE.front - 0.25 : cz + 0.04)
    const depth = module.type === 'bedroom-left' ? MIDDLE.front - ENSUITE.front - 2 * wallFaceOffset
      : module.type.startsWith('bedroom') || module.type === 'dining' || module === bathroom
        ? clearDimension(data.wallFinishes, 2, cz, module.depth, cx) : null
    sheet.line(x, rowY + 2.05, 399, rowY + 2.05, { stroke: ink.fine, width: 0.12 })
    sheet.text(x + 3, rowY, module.type === 'circulation' || module === bathroom ? module.name : module.planName, { size: 2.5 })
    sheet.text(343, rowY, `${number(module.width)} × ${number(module.depth)}`, { size: 2.5, anchor: 'end' })
    sheet.text(396, rowY, `${width === null ? '-' : number(width)} × ${depth === null ? '-' : number(depth)}`, { size: 2.5, anchor: 'end' })
  }
  sheet.text(x, 109, 'Grid Kamar 1 termasuk kamar mandi. Ukuran bersih diukur di area ranjang.', { size: 2.35, fill: ink.muted })
  sheet.text(x, 113, 'Tanda – pada sisi terbuka. Tonjolan kolom diperlihatkan pada denah.', { size: 2.35, fill: ink.muted })

  headings(120, 'POSISI DAN DIMENSI PINTU', 'Nominal bukaan dinding · posisi pusat pada sumbu model')
  sheet.rect(x, 128, 144, 6.5, { fill: ink.soft, stroke: ink.fine })
  for (const [offset, label] of [[3, 'Kode / lokasi'], [65, 'Lebar × tinggi'], [106, 'Pusat X / Z']]) {
    sheet.text(x + offset, 132.35, label, { weight: 700, size: 2.48 })
  }
  const doors = data.openings.filter(({ kind }) => kind === 'door').sort(byCode)
  const descriptions = [`Fasad utama · 2 daun × ${number(BUILDING.frontLeafWidth * 100, 0)} cm`, 'Keluar belakang', 'Kamar 2 dari lorong', 'Kamar 1 dari ruang makan', 'Kamar 3 dari lorong', 'Kamar mandi dari Kamar 1', 'Samping ruang makan']
  doors.forEach((door, index) => {
    const rowY = 138 + index * 4.55
    sheet.line(x, rowY + 2.05, 399, rowY + 2.05, { stroke: ink.fine, width: 0.12 })
    sheet.text(x + 3, rowY, `${door.code}  ${descriptions[index]}`, { size: 2.5 })
    sheet.text(x + 65, rowY, `${number(door.width, door.code === 'P01' ? 3 : 2)} × ${number(door.openingTop - door.bottom)}`, { size: 2.5 })
    sheet.text(x + 106, rowY, `${number(door.x)} / ${number(door.z)}`, { size: 2.5 })
  })
  sheet.text(x, 170, 'Ruang makan dan lorong belakang menyatu tanpa sekat atau pintu (6 × 4 m).', { size: 2.4, fill: ink.cyan })
  sheet.text(x, 176, 'P02 diukur sampai puncak lengkung. Tinggi pintu memakai datum model.', { size: 2.3, fill: ink.muted })

  headings(189.5, 'JENDELA DAN VENTILASI', 'Ukuran nominal · ambang bawah terhadap datum model')
  const windowRows = [
    ['J01-J02', 'Jendela depan', ['J01', 'J02']], ['J03 / J04', 'Kamar 2 / Kamar 1', ['J03', 'J04']],
    ['J05-J06', 'Kamar 3 / ruang makan', ['J05', 'J06']], ['J07', 'Kamar mandi · kaca buram', ['J07']],
    ['V01-V05', 'Roster depan dan samping', ['V01', 'V02', 'V03', 'V04', 'V05']],
  ]
  windowRows.forEach(([codes, name, matched], index) => {
    const selected = matched.map(code => openingGroup(data, [code]))
    const [opening] = selected
    const spans = [...new Set(selected.map(({ width, code }) => number(width, code === 'V02' ? 3 : 2)))].join(' / ')
    const y = 199.5 + index * 4.6
    sheet.text(x, y, `${codes}  ${name}`, { size: 2.5 })
    sheet.text(399, y, `${spans} × ${number(opening.openingTop - opening.bottom)}  |  ${level(opening.bottom)}`, { size: 2.5, anchor: 'end', fill: ink.muted })
  })
  sheet.text(x, 222.2, 'Roster 15 × 30 cm. V01–V03 masing-masing 5 buah, V04 dan V05 masing-masing 10 buah.', { size: 2.30, fill: ink.muted })
  annotationBox(sheet, { x, y: 224, w: 144, h: 34, title: 'CATATAN TAPAK', lines: [
    'Fasad di bawah. Sumbu X ke kanan dan Z ke jalan. Utara perlu data ukur.',
    'Jalan 1,65 m dari tepi lantai teras. Kanopi cor J01 dan J02 masing-masing 2,20 × 0,75 m.',
    'B1 di fasad bergeser 1 m ke kiri dari garis B2–B4. Sloof B1–B2 miring.',
    'Konfirmasi elevasi jalan, batas lahan, sempadan, dan kondisi eksisting di tapak.',
  ] })
}

function makePlan(data) {
  const scale = 100
  const planUnit = 1000 / scale
  const sheet = createSheet('A-01', 'Denah terukur', 'Bidang potong Y +1,200 m · Grid struktur, bukaan, teras, dan garis potongan', scale)
  const map = (x, z) => [144 + x * planUnit, 53 + (z - BUILDING.backZ) * planUnit]
  const px = (x) => map(x, 0)[0]
  const pz = (z) => map(0, z)[1]
  const planY = 1.2
  const pale = { fill: ink.floor, stroke: ink.fine, width: 0.19 }
  for (const module of MODULES) {
    const [cx, , cz] = module.position
    projectedRect(sheet, [cx - module.width / 2, cz - module.depth / 2], [cx + module.width / 2, cz + module.depth / 2], map, pale)
  }
  projectedRect(sheet, [ENSUITE.left, ENSUITE.back], [ENSUITE.right, ENSUITE.front], map,
    { fill: '#dceeed', stroke: null })
  for (const { min, max } of data.stonePaving) {
    projectedRect(sheet, [min[0], min[2]], [max[0], max[2]], map,
      { fill: '#e1e5e6', stroke: ink.hair, width: 0.23 })
  }
  projectedRect(sheet, [data.apron.min[0], data.apron.min[2]], [data.apron.max[0], data.apron.max[2]], map,
    { fill: ink.soft, stroke: ink.hair, width: 0.23 })
  const { min, max } = data.canopyBounds
  sheet.poly([map(min[0], min[2]), map(min[0], max[2]), map(max[0], max[2]), map(max[0], min[2])],
    { fill: null, stroke: ink.muted, width: 0.18, dash: [1.4, 0.8] })
  const roadLine = pz(data.road.min[2])
  sheet.rect(px(-5.9), roadLine, planUnit * 11.8, 4.1, { fill: ink.road, stroke: null })
  sheet.line(px(-5.9), roadLine, px(5.9), roadLine, { stroke: ink.line, width: 0.28 })
  sheet.text(px(4.1), roadLine + 2.85, 'TEPI JALAN', { size: 2.2, fill: ink.muted, anchor: 'end' })

  for (const [i, x] of data.gridX.entries()) {
    sheet.poly([map(x, BUILDING.backZ - 0.16), map(x, MIDDLE.front), map(data.facadeX[i], BUILDING.frontZ)],
      { stroke: ink.hair, width: 0.14, dash: [1.75, 1.2] })
  }
  for (const z of data.gridZ) sheet.line(px(-4.88), pz(z), px(4.82), pz(z), { stroke: ink.hair, width: 0.14, dash: [1.75, 1.2] })
  const { eaveHalfWidth: eave, eaveBackZ: rearEave, eaveFrontZ: frontEave } = HIP_ROOF
  sheet.poly([map(min[0], frontEave), map(-eave, frontEave), map(-eave, rearEave),
    map(eave, rearEave), map(eave, frontEave), map(max[0], frontEave)],
    { stroke: ink.hair, dash: [2.25, 1.3], width: 0.17 })
  for (const box of data.footings.filter(({ min, max }) => max[0] - min[0] > BUILDING.columnSize * 2)) {
    projectedRect(sheet, [box.min[0], box.min[2]], [box.max[0], box.max[2]], map, { stroke: ink.hair, dash: [1.35, 1.15], width: 0.15 })
  }

  for (const box of [...data.wallCores, ...data.wallFinishes, ...data.columns, ...data.bathPosts].filter((part) => onCut(part, 1, planY))) {
    projectedRect(sheet, [box.min[0], box.min[2]], [box.max[0], box.max[2]], map, { fill: ink.cut, stroke: ink.line, width: 0.19 })
  }
  for (const { min, max } of data.windowShades) {
    projectedRect(sheet, [min[0], min[2]], [max[0], max[2]], map,
      { fill: null, stroke: ink.steel, width: 0.22, dash: [0.75, 0.48] })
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
    const lx = code === 'P07' ? px(x) + 5.4 : code === 'P06' ? px(x) + 4.1 : alongZ ? px(x) + (x < 0 ? -5.4 : 5.4) : px(x) + (code === 'P01' || code === 'P02' ? 5.2 : 0)
    const ly = code === 'P07' ? pz(z) + 1 : code === 'P06' ? pz(z) + 3.4 : code === 'J07' ? pz(z) + 2.5 : alongZ ? pz(z) + (code === 'P03' ? 3.7 : -3.7)
      : pz(z) + (z === BUILDING.frontZ || code === 'P04' ? -4.4 : 4.5)
    sheet.text(lx, ly, code, { size: 2.33, weight: 700, fill: kind === 'window' ? ink.cyan : ink.muted, anchor: 'middle' })
  }

  const traceStyle = { stroke: ink.trace, dash: [5, 1.5, 0.85, 1.5], width: 0.26 }
  sheet.line(px(cutA), pz(BUILDING.backZ) - 2, px(cutA), pz(BUILDING.frontZ) + 0.15, traceStyle)
  sheet.line(px(cutA), pz(BUILDING.frontZ) + 19, px(cutA), pz(data.apron.max[2]) - 7, traceStyle)
  sheet.line(px(-4.5) - 15, pz(cutB), px(4.5) + 15, pz(cutB), traceStyle)
  labelBubble(sheet, px(cutA), pz(BUILDING.backZ) - 1, 'A')
  labelBubble(sheet, px(cutA), pz(data.apron.max[2]) - 7, 'A')
  labelBubble(sheet, px(-4.5) - 15, pz(cutB), 'B')
  labelBubble(sheet, px(4.5) + 15, pz(cutB), 'B')
  sheet.text(px(ENSUITE.centerX), pz(ENSUITE.front - 0.39), 'KM · A-04', { size: 2.16, fill: ink.cyan, weight: 700, anchor: 'middle' })

  for (const room of MODULES) {
    const [x, , z] = room.position
    const labelX = room.type === 'circulation' ? x - 0.46 : x || -0.79
    const labelZ = z + (room.type === 'bedroom-left' ? 0.96 : room.type === 'front' ? -0.25 : z === MIDDLE.center ? -0.82 : -0.48)
    sheet.text(...map(labelX, labelZ), room.planName, {
      anchor: 'middle', weight: 700, size: 2.18, rotate: room.type === 'circulation' ? -90 : 0,
    })
  }
  for (const { min, max } of data.stonePaving) {
    sheet.text(px((min[0] + max[0]) / 2), pz((min[2] + max[2]) / 2), 'ANDESIT', { size: 2.1, fill: ink.muted, anchor: 'middle', weight: 700 })
  }
  sheet.text(px(0), pz(BUILDING.frontZ + 1.56), 'TERAS 4,30 × 3,35 m', { size: 2.1, fill: ink.muted, anchor: 'middle', weight: 700 })

  const left = px(data.gridX[0])
  const right = px(data.gridX.at(-1))
  const rear = pz(BUILDING.backZ)
  const front = pz(BUILDING.frontZ)
  dimension(sheet, left, right, front + 16, front + 10, `${number(BUILDING.width)} m`)
  for (const [index, x] of data.gridX.entries()) {
    labelBubble(sheet, px(x), pz(BUILDING.backZ) + 5.2, gridLabels[index], ink.muted)
    if (index) {
      dimension(sheet, px(data.gridX[index - 1]), px(x), rear - 9, rear - 3, number(x - data.gridX[index - 1]))
      dimension(sheet, px(data.facadeX[index - 1]), px(data.facadeX[index]), front + 8, front + 0.85, number(data.facadeX[index] - data.facadeX[index - 1]))
    }
  }
  dimension(sheet, rear, front, 32, left - 3.8, `${number(BUILDING.depth)} m`, 'y')
  for (const [index, z] of data.gridZ.entries()) {
    labelBubble(sheet, right + 7, pz(z), String(index + 1), ink.muted)
    sheet.text(right + 12, pz(z) + 0.9, `${BUILDING.frontZ - z} m dari depan`, { size: 2.45, fill: ink.muted })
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
  for (const box of [...data.slopeBeam, ...data.bathSloof, ...data.bathPosts, ...data.bathLintel, ...data.footings, ...data.wallCores, ...data.wallFinishes, ...data.columns, ...data.ring]) {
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
    ? [HIP_ROOF.eaveBackZ, HIP_ROOF.ridgeBackZ - Math.abs(coordinate), HIP_ROOF.ridgeFrontZ + Math.abs(coordinate), HIP_ROOF.eaveFrontZ]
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
  const sheet = createSheet('A-02', 'Potongan memanjang A-A', `Sumbu X = ${number(cutA, 3)} m · Melalui lorong, pintu utama dan pintu belakang`)
  const map = (z, y) => [38 + (z - HIP_ROOF.eaveBackZ) * metres, 165 - y * metres]
  const x = (z) => map(z, 0)[0]
  sectionParts(sheet, data, 0, cutA, map, [-7.55, data.road.max[2]])
  const [apronStart, apronEnd] = data.apronTop
  const canopyEnd = data.canopySection[1]
  const apronThickness = apronEnd[1] - data.apron.min[1]
  sheet.poly([map(...apronStart), map(...apronEnd), map(apronEnd[0], apronEnd[1] - apronThickness), map(apronStart[0], apronStart[1] - apronThickness)],
    { fill: ink.cut, closed: true, width: 0.25 })
  const stoneStartY = pavingY(TERRACE.floorDepth)
  sheet.poly([map(apronEnd[0], stoneStartY), map(SITE.roadZ, SITE.roadY),
    map(SITE.roadZ, SITE.roadY - SITE.apronThickness), map(apronEnd[0], stoneStartY - SITE.apronThickness)],
    { fill: ink.road, closed: true, width: 0.19 })
  projectedRect(sheet, [data.road.min[2], data.road.min[1]], [data.road.max[2], data.road.max[1]], map, { fill: ink.road, width: 0.21 })
  projectedRect(sheet, [HIP_ROOF.eaveFrontZ - TERRACE.trimWidth, TERRACE.eaveBottomY],
    [HIP_ROOF.eaveFrontZ, BUILDING.wallHeight], map, { fill: ink.line, stroke: ink.line, width: 0.12 })
  sheet.poly(data.canopySection.map(p => map(...p)), { closed: true, width: 0.3, fill: ink.cut, stroke: ink.line })
  for (const [index, z] of data.gridZ.entries()) labelBubble(sheet, x(z), 177, String(index + 1), ink.muted)
  const ordered = [...data.gridZ].reverse()
  for (let i = 1; i < ordered.length; i += 1) dimension(sheet, x(ordered[i - 1]), x(ordered[i]), 187.2, 181.15, number(ordered[i] - ordered[i - 1]))
  dimension(sheet, x(BUILDING.backZ), x(BUILDING.frontZ), 195.15, 190, `${number(BUILDING.depth)} m`)
  dimension(sheet, x(apronStart[0]), x(apronEnd[0]), 187.2, 166.1, `${number(apronEnd[0] - apronStart[0])} m`)
  dimension(sheet, x(apronEnd[0]), x(data.road.min[2]), 187.2, 166.1, `${number(data.road.min[2] - apronEnd[0])} m`)

  const roadCenter = (data.road.min[2] + data.road.max[2]) / 2
  const names = [['Lorong belakang', REAR.center], ['Lorong', MIDDLE.center], ['Ruang tamu', FRONT.center],
    ['Teras kanopi', (apronStart[0] + apronEnd[0]) / 2], ['Jalan raya', roadCenter]]
  for (const [name, z] of names) sheet.text(x(z), z === roadCenter ? 160.65 : 153.1, name, { anchor: 'middle', size: 2.85, weight: 700 })
  leader(sheet, map(MIDDLE.center, roofElevation(cutA, MIDDLE.center)), [155, 72.5], `Atap pada potongan ${level(roofElevation(cutA, MIDDLE.center))} m`)
  leader(sheet, map(FRONT.center, soffitY), [188, 123.5], `Plafon ${level(soffitY)} m`, 'end')
  leader(sheet, map(...canopyEnd), [297, 101.5], `Tepi dak beton ${level(canopyEnd[1])} m`)
  leader(sheet, map(apronEnd[0] - 0.46, apronEnd[1] + 0.008), [292, 146.3], 'Keramik teras 1 × 1 m')
  sheet.text(x(BUILDING.backZ + 0.17), 139.9, 'P02', { size: 2.45, fill: ink.cyan })
  sheet.text(x(BUILDING.frontZ - 0.53), 139.9, 'P01', { size: 2.45, fill: ink.cyan })

  elevationTable(sheet, 19, 211, 165, [
    ['Lantai jadi dalam rumah', floorY], ['Sisi bawah ring balok / plafon', soffitY],
    ['Sumbu ring balok rumah', BUILDING.wallHeight], ['Sisi atas ring balok', beamTopY], ['Permukaan jalan dalam model', data.road.max[1]],
  ])
  annotationBox(sheet, { x: 208, y: 208, w: 192, h: 47, title: 'YANG DILINTASI / YANG PERLU DICEK', lines: [
    'Potongan melalui pintu P01 dan P02. Tiang dan poer berada di luar bidang potong A-A.',
    'Lingkaran biru adalah titik pipa yang melintasi bidang potong. Garis biru menunjukkan',
    'pipa yang searah bidang potong. Diameter, detail tumpuan, dan struktur perlu verifikasi.',
    `Teras ${level(apronEnd[1])} m. Andesit ${level(stoneStartY)} m di tepi teras dan ${level(SITE.roadY)} m di jalan.`,
    'Gunakan hasil ukur untuk menentukan hubungan lantai, jalan, dan titik pembuangan air.',
  ] })
  return sheet
}

function makeCrossSection(data) {
  const sheet = createSheet('A-03', 'Potongan melintang B-B', `Sumbu Z = ${number(cutB, 3)} m · Melalui kamar utama, lorong, kamar 2, dan dua jendela tinggi`)
  const map = (x, y) => [145 + x * metres, 171 - y * metres]
  const px = (x) => map(x, 0)[0]
  sectionParts(sheet, data, 2, cutB, map, [-6.2, 6.2])
  const window = openingGroup(data, ['J03'])
  for (const [index, x] of data.gridX.entries()) {
    labelBubble(sheet, px(x), 183, gridLabels[index], ink.muted)
    if (index) dimension(sheet, px(data.gridX[index - 1]), px(x), 194, 187.3, number(x - data.gridX[index - 1]))
  }
  dimension(sheet, px(data.gridX[0]), px(data.gridX.at(-1)), 202, 196.2, `${number(BUILDING.width)} m`)
  dimension(sheet, map(4.5, floorY)[1], map(4.5, soffitY)[1], 239, px(4.5) + 2.8,
    `${number(soffitY - floorY, 3)} m bersih`, 'y')
  for (const room of MODULES) {
    if (room.position[2] !== cutB) continue
    sheet.text(px(room.position[0]), 157.3, room.planName, { size: 2.9, anchor: 'middle', weight: 700 })
  }
  leader(sheet, map(0, roofRidgeY), [153, 70.2], `Bubungan atap ${level(roofRidgeY)} m`)
  leader(sheet, map(-4.5, (window.bottom + window.openingTop) / 2), [69, 124.8], 'J04 · Jendela tinggi', 'end')
  leader(sheet, map(4.5, (window.bottom + window.openingTop) / 2), [224, 126.8], 'J03 · Jendela tinggi')
  leader(sheet, map(LEFT.right, BUILDING.wallHeight), [103, 102.5], 'Ring balok', 'end')
  leader(sheet, map(2.6, soffitY), [209, 107], 'Plafon putih')
  elevationTable(sheet, 270, 51, 129, [
    ['Bubungan atap', roofRidgeY], ['Atas ring balok', beamTopY], ['Sumbu ring balok rumah', BUILDING.wallHeight],
    ['Bawah ring balok / plafon', soffitY], ['Kepala jendela tinggi', window.openingTop],
    ['Ambang jendela tinggi', window.bottom], ['Lantai jadi', floorY], ['Tanah visual model', BUILDING.groundY],
  ])
  annotationBox(sheet, { x: 270, y: 122, w: 129, h: 43, title: 'PEMBACAAN POTONGAN', lines: [
    `J03 dan J04 · lebar ${number(window.width)} dan ${number(openingGroup(data, ['J04']).width)} m, tinggi 0,50 m.`,
    `Puncak kusen J03–J07 sejajar dengan roster pada ${level(window.openingTop)} m.`,
    `Tinggi bersih dari lantai jadi ke plafon ${number(soffitY - floorY, 3)} m.`,
    'J07 berada di kamar mandi, di luar potongan B-B. Lihat A-04.',
    'Rangka baja ringan dan tumpuan akhir menunggu desain.',
  ] })
  annotationBox(sheet, { x: 20, y: 219, w: 379, h: 35, title: 'KOORDINASI STRUKTUR DAN INSTALASI', lines: [
    'Periksa detail ring balok, pengaku dinding, lintel, serta tumpuan jendela tinggi sebelum menerbitkan gambar kerja.',
    'Tanda biru memperlihatkan posisi pipa dari skema tempel pada bidang potong. Ruang plafon, akses inspeksi, dan jalur aktual perlu diukur.',
    'Dimensi struktur yang tergambar mengikuti model. Penampang, tulangan, angkur, sambungan, dan kondisi tanah memerlukan verifikasi.',
  ] })
  return sheet
}

function makeMasterDetail(data) {
  const sheet = createSheet('A-04', 'Kamar 1 dan kamar mandi dalam', 'Susunan awal perabot dan potongan C-C melalui pintu P06 · Ukuran dalam meter', 25)
  const { left, back, right, front, centerX } = ENSUITE
  const cut = BUILDING_SECTIONS.C.position
  const x = u => 42 + (u - LEFT.left) * 40
  const z = v => 48 + (v - back) * 40
  const plan = (u, v) => [x(u), z(v)]
  const cutStyle = { fill: ink.cut, stroke: ink.line, width: 0.23 }
  const symbol = { fill: ink.white, stroke: ink.muted, width: 0.27 }
  const title = { size: 3.1, weight: 700, fill: ink.cyan }
  const label = { anchor: 'middle', size: 2.75, weight: 700 }
  const core = [...data.wallCores, ...data.wallFinishes, ...data.columns, ...data.bathPosts, ...data.bathLintel]
  sheet.rect(42, 48, 160, 200, { fill: ink.floor, stroke: null })
  projectedRect(sheet, [left, back], [right, front], plan, { fill: '#dceeed', stroke: null })
  for (const { min, max } of data.bathFootings) {
    projectedRect(sheet, [min[0], min[2]], [max[0], max[2]], plan, { stroke: ink.muted, dash: [1.35, 1.15], width: 0.16 })
  }
  for (const box of core.filter(box => onCut(box, 1, 1.2))) {
    const a = [Math.max(box.min[0], LEFT.left - 0.16), Math.max(box.min[2], back - 0.16)]
    const b = [Math.min(box.max[0], LEFT.right + 0.16), Math.min(box.max[2], MIDDLE.front + 0.16)]
    if (a[0] < b[0] && a[1] < b[1]) projectedRect(sheet, a, b, plan, cutStyle)
  }
  for (const [name, u, v] of [['K1', right, back], ['K2', right, front], ['K3', left, front]]) {
    sheet.text(x(u) + 5, z(v) + 5, name, { ...label, fill: ink.cyan })
  }
  for (const { code, leaves, x: u, z: v } of data.openings.filter(o => ['P04', 'P06'].includes(o.code))) {
    const [hinge] = leaves
    const swing = Array.from({ length: 25 }, (_, i) => {
      const a = hinge.angle * i / 24
      return plan(hinge.x + hinge.dx * Math.cos(a) + hinge.dz * Math.sin(a), hinge.z - hinge.dx * Math.sin(a) + hinge.dz * Math.cos(a))
    })
    sheet.poly(swing, { stroke: ink.muted, dash: [1, 0.65] })
    sheet.line(...plan(hinge.x, hinge.z), ...swing.at(-1), { width: 0.85 })
    sheet.text(x(u) + (code === 'P06' ? 7 : 0), z(v) + 6, code, label)
  }
  for (const item of data.masterFurniture) {
    const { min, max, name } = item
    const cx = x((min[0] + max[0]) / 2)
    const cz = z((min[2] + max[2]) / 2)
    const outline = () => projectedRect(sheet, [min[0], min[2]], [max[0], max[2]], plan, symbol)
    if (name.startsWith('Kloset')) {
      sheet.circle(cx + 4, cz, 7.2, symbol)
      sheet.circle(cx + 4, cz, 5, { fill: ink.soft, stroke: ink.hair })
      sheet.rect(x(min[0]), cz - 7.5, 7, 15, symbol)
    } else if (name.startsWith('Pancuran')) {
      sheet.circle(cx, cz, 4.6, symbol)
      sheet.line(cx - 4.6, cz, x(min[0]), cz, { width: 0.65 })
      sheet.text(cx + 14, cz - 6, 'Pancuran', label)
    } else if (name.startsWith('Meja kerja')) {
      sheet.rect(x(min[0]), z(max[2]) - 20, x(max[0]) - x(min[0]), 20, symbol)
      sheet.text(cx, z(max[2]) - 9, 'Meja kerja', label)
    } else {
      outline()
      if (name.startsWith('Wastafel')) {
        sheet.rect(cx - 9, cz - 6, 18, 11, { fill: ink.soft, stroke: ink.hair })
        sheet.circle(cx, cz, 1, { fill: ink.muted })
      }
      if (name.startsWith('Ranjang')) {
        for (const dz of [-31, 3]) sheet.rect(x(min[0]) + 5, cz + dz, 16, 28, { fill: ink.soft, stroke: ink.fine })
        sheet.text(cx + 6, cz, 'Ranjang utama', label)
      }
      if (name.startsWith('Lemari')) sheet.text(cx, cz, 'Lemari', { ...label, rotate: -90 })
    }
  }
  const trace = { stroke: ink.trace, width: 0.25, dash: [4, 1, 0.8, 1] }
  sheet.line(34, z(cut), 210, z(cut), trace)
  for (const end of [34, 210]) labelBubble(sheet, end, z(cut), 'C')
  for (const win of data.openings.filter(o => ['J04', 'J07'].includes(o.code))) {
    sheet.line(x(left), z(win.z - win.width / 2), x(left), z(win.z + win.width / 2), { stroke: ink.cyan, width: 0.9, dash: [2, 1] })
    sheet.text(x(left) - 6, z(win.z) + 1, win.code, { ...label, fill: ink.cyan })
  }
  sheet.text(x(centerX) + 9, z(front) - 25, 'Kamar mandi', label)
  sheet.text(140, 113, 'Kamar 1', title)
  dimension(sheet, x(right), x(LEFT.right), 38, 44, number(LEFT.right - right))
  dimension(sheet, x(left), x(right), 38, 44, number(ENSUITE.width))
  dimension(sheet, z(back), z(front), 24, 36, number(ENSUITE.depth), 'y')
  dimension(sheet, z(front), z(MIDDLE.front), 24, 36, number(MIDDLE.front - front), 'y')
  dimension(sheet, x(LEFT.left), x(LEFT.right), 261, 253, number(LEFT.width))

  const section = (u, y) => [231 + (u - LEFT.left) * 40, 208 - y * 40]
  sheet.text(231, 39, 'C–C   /   DARI KAMAR 1 KE AREA PANCURAN', title)
  projectedRect(sheet, [LEFT.left, 0], [LEFT.right, floorY], section, cutStyle)
  for (const box of [...core, ...data.ring, ...data.bathSloof].filter(b => onCut(b, 2, cut) && b.max[0] <= LEFT.right + 0.11)) {
    projectedRect(sheet, [box.min[0], box.min[1]], [box.max[0], box.max[1]], section, cutStyle)
  }
  const window = openingGroup(data, ['J07'])
  projectedRect(sheet, [left - 0.063, window.bottom], [left + 0.063, window.openingTop], section, { fill: ink.glass, stroke: ink.cyan })
  for (const [a, b] of [[LEFT.left + 0.1, right - wallFaceOffset], [right + wallFaceOffset, LEFT.right - 0.1]]) {
    sheet.line(...section(a, soffitY), ...section(b, soffitY), { width: 0.55, stroke: ink.steel })
  }
  sheet.text(351, 69, 'Plafon kamar', label)
  sheet.text(270, 69, 'Plafon kamar mandi', label)
  sheet.text(254, 99, 'J07 · Kaca buram', label)
  sheet.text(351, 153, 'Kamar 1', label)
  sheet.text(270, 153, 'Kamar mandi', label)
  sheet.text(311, 130, 'P06', { ...label, fill: ink.cyan })
  dimension(sheet, section(right, ENSUITE.doorHeight)[1], section(right, 0)[1], 325, 315, number(ENSUITE.doorHeight), 'y')
  dimension(sheet, section(left + wallFaceOffset, 0)[0], section(right - wallFaceOffset, 0)[0], 218, 209, number(ENSUITE.width - 2 * wallFaceOffset) + ' bersih')
  annotationBox(sheet, { x: 228, y: 226, w: 171, h: 33, title: 'KAMAR MANDI DALAM   /   P06 DAN J07', lines: [
    'P06 membuka ke dalam. Bukaan bersih antar kusen pada model 0,80 m.',
    'J07 memakai kaca buram dan engsel atas. Garis putus-putus menunjukkan jendela tinggi.',
    'K2 memiliki poer dan pedestal di bawah pertemuan sloof K1–K2 dan K2–K3.',
    'Struktur dan pipa konseptual. Tumpuan, kemiringan dan kedap air perlu diverifikasi.',
  ] })
  return sheet
}

export function createDrawingSheets() {
  const data = getDrawingData()
  return [makePlan(data), makeLongSection(data), makeCrossSection(data), makeMasterDetail(data)].map(({ id, title, subtitle, width, height, elements }) =>
    ({ id, title, subtitle, width, height, elements }))
}
