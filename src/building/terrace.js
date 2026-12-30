import * as THREE from 'three'
import { BUILDING, FRONT_WINDOWS, SITE, TERRACE } from './layout.js'
import { columnMaterial, doorMaterial, foundationMaterial, frameMaterial, structuralBeamMaterial, whitePlasterMaterial } from './materials.js'
import { createComponent, addBox } from './geometry.js'
import { createCanopyParts } from './sloped-canopy.js'
import { addEaveTrim, graphite, bronze } from './eave-trim.js'

const { facadeZ: canopyFacadeZ, apronThickness } = SITE
const { upperRingBeamHeight } = BUILDING

// Two independent cast-concrete sunshades. The underside has a continuous
// drip groove 35 mm behind the leading edge. Only the upper face slopes.
export function createWindowShades() {
  const { centers, width, shade } = FRONT_WINDOWS
  const { side, projection, rise, thickness, base } = shade
  const span = width + 2 * side
  return centers.map((x, i) => {
    const code = i === 0 ? 'J01' : 'J02'
    const root = createComponent({
      id: 'shade-' + code.toLowerCase(), label: 'Kanopi cor ' + code + (i ? ' kanan' : ' kiri'),
      componentType: 'windowShade',
      position: [x, base, canopyFacadeZ], explodeDistance: 4,
    })
    root.userData.exploded.set(x * 1.6, base + 0.9, BUILDING.frontZ + 3.7)
    root.userData.preliminarySpecification = 'Konsep visual. Tumpuan, tulangan dan sambungan beton perlu dihitung.'
    const profile = new THREE.Shape()
    const groove = projection - 0.035
    profile.moveTo(0, 0)
    profile.lineTo(0, thickness + rise)
    profile.lineTo(-projection, thickness)
    profile.lineTo(-projection, 0)
    profile.lineTo(-groove - 0.007, 0)
    profile.lineTo(-groove - 0.007, 0.012)
    profile.lineTo(-groove + 0.007, 0.012)
    profile.lineTo(-groove + 0.007, 0)
    profile.closePath()
    const geo = new THREE.ExtrudeGeometry(profile, { depth: span, bevelEnabled: false })
    geo.rotateY(Math.PI / 2).translate(-span / 2, 0, 0)
    const slab = new THREE.Mesh(geo, whitePlasterMaterial)
    slab.name = 'Pelat miring dengan alur tetes ' + code
    slab.castShadow = slab.receiveShadow = true
    root.add(slab)
    addBox(root, { width: span, height: 0.018, depth: 0.008,
      y: 0.016, z: projection + 0.004, material: frameMaterial }).name = 'Lis grafit ' + code
    return root
  })
}

// Structural members are regular house modules, with world coordinates and their
// own assembly targets. Only the finishes and lighting use local porch coordinates.
export function createTerraceFrame() {
  const { postX, postZ } = TERRACE
  const top = TERRACE.beamY
  const span = postZ - BUILDING.frontZ
  const parts = []
  function member(type, id, name, position, offset) {
    const root = createComponent({ id: 'terrace-' + id, label: name, componentType: type, position })
    root.userData.terrace = true
    root.userData.preliminarySpecification = 'Studi bentuk teras. Dimensi dan sambungan belum dihitung.'
    root.userData.exploded.addVectors(root.position, new THREE.Vector3(...offset))
    parts.push(root)
    return root
  }
  function block(root, width, height, depth, y, material = structuralBeamMaterial) {
    const mesh = addBox(root, { width, height, depth, y, material })
    mesh.name = root.name
    return mesh
  }
  function tie(from, to, x, z, axis, length, clear, dx) {
    const name = 'Sloof ' + from + '–' + to
    const { tieCenter, tieWidth, tieHeight } = TERRACE
    const root = member('foundationBeam', from + '-' + to, name, [x, tieCenter, z], [dx, 1.05, 3])
    // Assign the shared volume to the footing. Keep a single selectable mesh
    // and the original outside envelope, axes and depth of the assembly.
    const outer = clear / 2
    const inner = (length - SITE.footingWidth) / 2
    const step = SITE.footingTop - tieCenter
    const h = tieHeight / 2
    const section = new THREE.Shape([
      [-outer, h], [outer, h], [outer, step], [inner, step],
      [inner, -h], [-inner, -h], [-inner, step], [-outer, step],
    ].map(([u, v]) => new THREE.Vector2(u, v)))
    const geo = new THREE.ExtrudeGeometry(section, { depth: tieWidth, bevelEnabled: false })
    geo.translate(0, 0, -tieWidth / 2)
    if (axis === 'z') geo.rotateY(Math.PI / 2)
    const mesh = new THREE.Mesh(geo, structuralBeamMaterial)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    mesh.userData.sloof = { from, to, axis, span: length, terrace: true }
    // Rectangular sections for the orthogonal drawing projections.
    mesh.userData.sections = [[outer, step, h], [inner, -h, step]].map(([extent, bottom, top]) => {
      const a = axis === 'x' ? extent : tieWidth / 2
      const b = axis === 'z' ? extent : tieWidth / 2
      return { min: [x - a, bottom + tieCenter, z - b], max: [x + a, top + tieCenter, z + b] }
    })
  }
  const postWidth = BUILDING.columnSize
  const base = SITE.terraceY
  const pedestal = SITE.pedestal
  const head = BUILDING.upperColumnHeadSize
  for (const s of [-1, 1]) {
    const x = s * postX
    const grid = s < 0 ? 'B1' : 'C1'
    const code = s < 0 ? 'T1' : 'T2'
    const footing = member('foundation', 'base-' + code, 'Poer dan pedestal ' + code,
      [x, SITE.footingBottom, postZ], [s * 3.35, 1.3, 2.25])
    footing.userData.gridCode = code
    block(footing, SITE.footingWidth, SITE.footingHeight, SITE.footingWidth, SITE.footingHeight / 2, foundationMaterial).name = 'Poer ' + code
    const pierHeight = base - apronThickness - SITE.footingTop
    const pier = block(footing, pedestal, pierHeight, pedestal, SITE.footingHeight + pierHeight / 2)
    pier.name = 'Pedestal ' + code
    tie(grid, code, x, postZ - span / 2, 'z', span, span - pedestal, s * 0.36)
    const column = member('column', code, 'Tiang teras ' + code, [x, 0, postZ], [s * 1.5, 0.55, 1.1])
    const low = base - apronThickness
    const high = top - upperRingBeamHeight / 2
    const shaft = block(column, postWidth, high - low, postWidth, (low + high) / 2, columnMaterial)
    shaft.name = 'Tiang kanopi ' + code
    const beam = member('ringBeam', 'ring-' + code, 'Ring balok ' + grid + '–' + code,
      [x, top, postZ - span / 2], [s * 1.1, 1.5, 1.5])
    // Below the house column capitals, the side beams end on the B1/C1 shafts.
    const side = block(beam, BUILDING.upperRingBeamWidth, upperRingBeamHeight,
      span - (head + postWidth) / 2, 0)
    side.position.z = (postWidth - head) / 4
    const crown = block(beam, head, upperRingBeamHeight, head, 0)
    crown.position.z = span / 2
    crown.name = 'Kepala ' + code
  }
  tie('T1', 'T2', 0, postZ, 'x', postX * 2, postX * 2 - pedestal, 0)
  const lintel = member('ringBeam', 'front', 'Ring balok T1–T2', [0, top, postZ], [0, 0.95, 2.3])
  block(lintel, postX * 2 - head, upperRingBeamHeight, BUILDING.upperRingBeamWidth, 0)
  return parts
}

function createTerraceFinishes() {
  const model = new THREE.Group()
  model.name = 'Teras dak beton B1–C1 · 4,30 × 3,35 m'
  model.userData.axes = 'B1–C1'
  const { postX, half, postZ } = TERRACE
  const front = TERRACE.front - canopyFacadeZ
  const rear = 0
  const z = postZ - canopyFacadeZ
  const top = TERRACE.beamY
  const stone = new THREE.MeshStandardMaterial({ color: '#aca295', roughness: 0.86 })
  function part(name, dx, dy, dz, layer = 'finish') {
    const root = new THREE.Group()
    root.name = name
    root.userData = { separated: false, canopyOffset: new THREE.Vector3(dx, dy, dz), layer }
    model.add(root)
    return root
  }
  function box(root, width, height, depth, x, y, z, material, name = root.name) {
    const mesh = addBox(root, { width, height, depth, x, y, z, material })
    mesh.name = name
    return mesh
  }
  const slab = part('Dak beton cor B1–C1', 0, 2.5, 3.55, 'roof')
  const { deckBaseY, deckRearY, deckFrontY } = TERRACE
  // The slab fits around the two shafts and the lamp conduit. Its underside
  // rests on the lower terrace beams. The main eave passes above it uncut.
  const feedX = -1.04
  const slot = 0.018
  const exitZ = BUILDING.frontZ + BUILDING.upperRingBeamWidth / 2 + 0.027
  const feedZ = exitZ - canopyFacadeZ
  const core = BUILDING.columnSize / 2
  const offset = core - (canopyFacadeZ - BUILDING.frontZ)
  const section = [[canopyFacadeZ, deckRearY], [TERRACE.front, deckFrontY],
    [TERRACE.front, deckBaseY], [canopyFacadeZ, deckBaseY]]
  const perimeter = [[-half, 0]]
  for (const [x, radius, end] of [[-postX, core, offset], [feedX, slot, feedZ + slot], [postX, core, offset]]) {
    perimeter.push([x - radius, 0], [x - radius, end], [x + radius, end], [x + radius, 0])
  }
  perimeter.push([half, 0], [half, front], [-half, front])
  const profile = new THREE.Shape(perimeter.map(([x, z]) => new THREE.Vector2(x, -z)))
  const geometry = new THREE.ExtrudeGeometry(profile, { depth: TERRACE.deckFrontThickness, bevelEnabled: false })
  geometry.rotateX(-Math.PI / 2)
  const points = geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    points.setY(i, points.getY(i) > 0.001 ? TERRACE.deckY(canopyFacadeZ + points.getZ(i)) : deckBaseY)
  }
  geometry.computeVertexNormals()
  const concrete = new THREE.MeshStandardMaterial({ color: '#e7e5de', roughness: 0.93 })
  const deck = new THREE.Mesh(geometry, concrete)
  deck.name = 'Pelat dak beton teras'
  deck.castShadow = deck.receiveShadow = true
  deck.userData.section = section
  slab.add(deck)
  const edge = part('Lis grafit dan garis perunggu', 0, 0.76, 3, 'roof')
  const ceiling = part('Plafon bilah kayu teras', 0, -0.64, 4.65, 'roof')
  const beamFace = part('Bingkai teras', 0, 1.4, 5.9, 'surround')
  const { beamWidth, trimWidth: t, soffitY: lampY, surroundY: y } = TERRACE
  const radius = beamWidth / 2
  const beamTop = top - upperRingBeamHeight / 2
  const width = 2 * postX + beamWidth
  const inner = postX - radius
  const backFace = z - radius
  // The front surround wraps two 32 cm shafts. Its coloured bands are
  // thin faces outside the white core, not solids occupying the same space.
  const bandHeight = beamTop - y
  const bandY = (beamTop + y) / 2
  for (const s of [-1, 1]) {
    box(beamFace, width, bandHeight, radius - core, 0, bandY, z + s * (radius + core) / 2, whitePlasterMaterial)
    box(beamFace, radius - core, bandHeight, core * 2, s * (postX + (radius + core) / 2), bandY, z, whitePlasterMaterial)
  }
  box(beamFace, 2 * (postX - core), bandHeight, 2 * core, 0, bandY, z, whitePlasterMaterial)
  box(beamFace, width, 0.036, 0.003, 0, y + 0.018, z + radius + 0.0015, graphite)
  box(beamFace, width, 0.014, 0.005, 0, y + 0.05, z + radius + 0.0025, bronze)
  const trimY = TERRACE.trimY
  const drop = deckBaseY - trimY
  box(edge, 2 * half, drop, t, 0, trimY + drop / 2, front - t / 2, concrete, 'Tepi depan dak')
  addEaveTrim(edge, 0, front - t / 2, 2 * half, t, trimY, true)
  // The ceiling meets the plaster and column heads. The wire feed is
  // routed through the narrow service slot next to the wall.
  const plank = inner * 2 / 20
  const startZ = offset
  const depth = backFace - startZ
  const center = (backFace + startZ) / 2
  for (let i = 0; i < 20; i++) {
    box(ceiling, plank - 0.005, 0.034, depth, (i - 9.5) * plank, lampY + 0.017, center, doorMaterial)
  }
  box(ceiling, inner * 2, 0.012, depth, 0, lampY + TERRACE.soffitThickness - 0.006, center, graphite)
  const returnWidth = inner
  for (const [x1, x2, z1, z2] of [
    [-returnWidth, feedX - slot, 0, startZ], [feedX + slot, returnWidth, 0, startZ],
    [feedX - slot, feedX + slot, 0, feedZ - slot], [feedX - slot, feedX + slot, feedZ + slot, startZ],
  ]) {
    box(ceiling, x2 - x1, TERRACE.soffitThickness, z2 - z1, (x1 + x2) / 2, lampY + TERRACE.soffitThickness / 2, (z1 + z2) / 2, graphite, 'Penutup plafon di fasad')
  }
  const noseDepth = front - t - z - radius
  box(ceiling, 2 * (half - t), 0.034, noseDepth, 0, lampY + 0.017, front - t - noseDepth / 2, doorMaterial)
  for (const s of [-1, 1]) {
    const code = s < 0 ? 'T1' : 'T2'
    const x = s * postX
    box(edge, t, drop, front - t - rear, s * (half - t / 2), trimY + drop / 2,
      (rear + front - t) / 2, concrete, 'Tepi samping dak')
    addEaveTrim(edge, s * (half - t / 2), (rear + front - t) / 2, t, front - t - rear, trimY, true)
    box(beamFace, beamWidth, bandHeight, depth, x, bandY, center, whitePlasterMaterial)
    for (const sign of [-1, 1]) {
      box(beamFace, radius - core, bandHeight, offset, x + sign * (radius + core) / 2,
        bandY, offset / 2, whitePlasterMaterial)
    }
    const sideWidth = half - t - postX - radius
    box(ceiling, sideWidth, 0.034, z + radius - rear, s * (half - t - sideWidth / 2),
      lampY + 0.017, (z + radius + rear) / 2, doorMaterial)
    const casing = part('Pelapis batu dan kayu ' + code, s * 1.02, 0.15, 1.16, 'casing')
    const base = SITE.terraceY
    const low = base + 0.52
    const high = y - 0.14
    const size = BUILDING.columnSize
    // Four thin returns leave the core selectable and removable independently.
    for (const [bottom, end, w, mat] of [
      [base, base + 0.10, TERRACE.apronBaseWidth, graphite], [base + 0.10, low - 0.06, 0.48, stone],
      [low - 0.06, low, 0.50, whitePlasterMaterial], [low, high, 0.40, whitePlasterMaterial],
      [high, high + 0.03, 0.42, bronze], [high + 0.03, y, 0.47, whitePlasterMaterial],
    ]) {
      const t = (w - size) / 2
      for (const sign of [-1, 1]) {
        box(casing, w, end - bottom, t, x, (end + bottom) / 2, z + sign * (w - t) / 2, mat)
        box(casing, t, end - bottom, size, x + sign * (w - t) / 2, (end + bottom) / 2, z, mat)
      }
    }
    box(casing, 0.21, high - low, 0.014, x, (high + low) / 2, z + 0.207, graphite)
    for (let i = -2; i <= 2; i++) {
      box(casing, 0.028, high - low, 0.021, x + i * 0.039, (high + low) / 2, z + 0.2245, doorMaterial)
    }
  }
  const mounts = [-1, 1].map(s => ({
    x: s * 0.715, y: lampY, z: 1.55,
    parent: part(s < 0 ? 'Lampu kiri' : 'Lampu kanan', s * 0.44, -1, 0.87, 'lamp'),
  }))
  return { model, lighting: {
    mounts, crossingX: feedX, facadeZ: canopyFacadeZ,
    exitZ,
    transitY: lampY - 0.085,
  } }
}

export function createFrontCanopy() {
  const group = createComponent({
    id: 'front-canopy', label: 'Kanopi depan', componentType: 'canopy',
    position: [0, 0, canopyFacadeZ], explodeDistance: 9,
  })
  group.userData.preliminarySpecification = 'Konsep dua tiang. Profil, sambungan dan pondasi belum dihitung.'
  const terrace = createTerraceFinishes()
  const alternatives = new Map()
  let current
  function setSeparated(out, parts = current?.model.children ?? [], instant = false) {
    for (const part of parts) {
      part.userData.separated = out
      if (instant) {
        if (out) part.position.copy(part.userData.canopyOffset)
        else part.position.set(0, 0, 0)
      }
    }
  }
  function setVariant(key) {
    group.userData.integrated = key === 'terrace'
    if ((key === 'facade' || key === 'entrance') && !alternatives.has(key)) {
      alternatives.set(key, createCanopyParts(key === 'facade'))
    }
    current = key === 'terrace' ? terrace : alternatives.get(key) ?? null
    group.clear()
    group.visible = Boolean(current)
    group.userData.axes = current?.model.userData.axes
    group.name = group.userData.label = current?.model.name ?? 'Kanopi depan disembunyikan'
    if (current) group.add(current.model)
  }
  setVariant('terrace')
  return { group, setVariant, setSeparated, get lighting() { return current?.lighting }, get parts() { return current?.model.children ?? [] } }
}
