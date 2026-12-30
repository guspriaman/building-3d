import * as THREE from 'three'
import { BUILDING, FACADE_GRID_X, gridCode, HIP_ROOF, SITE, pavingY } from './layout.js'
import { canopyCoverMaterial, foundationMaterial, structuralBeamMaterial, whitePlasterMaterial, windowHardwareMaterial } from './materials.js'
import { addBox, addHardware } from './geometry.js'
import { slopeMeshAlongZ } from './front-site.js'
import { addCanopyGutter } from './rainwater.js'

const { facadeZ: canopyFacadeZ, slopedCanopyDepth: canopyProjection, apronThickness } = SITE
const canopySlope = 0.10

// All offsets are local to the canopy so it can still move as one house module.
export function createCanopyParts(wide) {
  const model = new THREE.Group()
  const span = wide ? FACADE_GRID_X : FACADE_GRID_X.slice(1, 3)
  const width = span.at(-1) - span[0]
  model.userData.axes = wide ? 'A1–D1' : 'B1–C1'
  model.name = wide ? 'Kanopi fasad 9 × 3 m' : 'Kanopi tengah B1–C1 · 3 × 3 m'
  const postX = span.at(-1)
  const apronSlope = wide ? SITE.pavingSlope : 0
  const supportY = wide ? pavingY : () => SITE.terraceY
  const projection = canopyProjection
  const frontZ = projection - 0.30
  const backZ = 0.30
  const rearY = BUILDING.wallHeight - 0.085 + canopySlope * (HIP_ROOF.eaveFrontZ - canopyFacadeZ)
  const roofY = z => rearY - canopySlope * z
  const coverThickness = 0.035
  const rafterHeight = 0.09
  const beamY = z => roofY(z) - coverThickness - rafterHeight
  const steel = new THREE.MeshStandardMaterial({ color: '#262c30', roughness: 0.72, metalness: 0.28 })
  const trim = new THREE.MeshStandardMaterial({ color: '#485157', roughness: 0.55, metalness: 0.26 })
  function part(name, dx, dy, dz) {
    const root = new THREE.Group()
    root.name = name
    root.userData.layer = 'canopyRoof'
    root.userData.separated = false
    root.userData.canopyOffset = new THREE.Vector3(dx, dy, dz)
    model.add(root)
    return root
  }
  function box(root, name, w, h, d, x, y, z, material = steel, slope = 0) {
    const mesh = addBox(root, { width: w, height: h, depth: d, x, y, z, material })
    if (slope) slopeMeshAlongZ(mesh, slope)
    mesh.name = name
    return mesh
  }

  const headRadius = BUILDING.upperColumnHeadSize / 2
  const face = BUILDING.frontZ + headRadius - canopyFacadeZ
  const start = face + 0.015
  const end = projection - 0.09
  const cover = part('Penutup atap', 0, 2.05, 1.15)
  const mid = (end + start) / 2
  box(cover, 'Penutup kanopi miring', width, coverThickness, end - start, 0,
    roofY(mid) - coverThickness / 2, mid, canopyCoverMaterial, canopySlope)
  const seams = part('Sambungan panel atap', 0, 2.42, 1.15)
  const count = Math.round(width / 0.5)
  for (let i = 1; i < count; i++) {
    box(seams, 'Sambungan panel kanopi', 0.018, 0.016, end - start - 0.1,
      width * (i / count - 0.5), roofY(mid) + 0.007, mid, trim, canopySlope)
  }
  const seal = part('Pelindung sambungan fasad', 0, 1.35, 0.8)
  // Turn the flashing around each projecting column head. Leave the L2 feed clear.
  const sealBack = 0.065
  for (let i = 0; i <= span.length; i++) {
    const left = i ? span[i - 1] + headRadius : -width / 2
    const right = i < span.length ? span[i] - headRadius : width / 2
    if (right > left) {
      const depth = start + 0.06 - sealBack
      box(seal, 'Pelindung tepi belakang', right - left, 0.012, depth, (right + left) / 2,
        roofY(sealBack + depth / 2) + 0.006, sealBack + depth / 2, trim, canopySlope)
    }
  }
  for (const x of span) {
    const left = Math.max(-width / 2, x - headRadius)
    const right = Math.min(width / 2, x + headRadius)
    box(seal, 'Pelindung kepala tiang', right - left, 0.012, 0.075, (left + right) / 2,
      roofY(face + 0.0375) + 0.006, face + 0.0375, trim, canopySlope)
    const code = gridCode(FACADE_GRID_X.indexOf(x), 0)
    const bracket = part('Konsol ' + code, Math.sign(x) * 0.28, 0.33, 0.56)
    const seat = beamY(backZ) - 0.16
    box(bracket, 'Pelat sambungan ' + code, 0.23, 0.31, 0.022, x, seat + 0.083, face + 0.011)
    const backfill = headRadius - BUILDING.columnSize / 2
    const low = seat - 0.072
    const high = BUILDING.wallHeight - 0.18
    box(bracket, 'Pelat pengisi ' + code, 0.23, high - low, backfill, x,
      (low + high) / 2, face - backfill / 2)
    const reach = backZ + 0.08 - face - 0.022
    box(bracket, 'Dudukan balok ' + code, 0.22, 0.026, reach, x, seat - 0.013 + canopySlope * (backZ - face - 0.022 - reach / 2),
      face + 0.022 + reach / 2, steel, canopySlope)
  }
  const rear = part('Balok belakang', 0, 0.82, 0.9)
  box(rear, 'Balok kanopi belakang', postX * 2 + 0.22, 0.16, 0.16,
    0, beamY(backZ) - 0.08, backZ, steel, canopySlope)
  const rafterCount = wide ? 9 : 5
  const outer = width / 2 - 0.085
  const rafterEnd = frontZ + 0.085
  for (let i = 0; i < rafterCount; i++) {
    const ratio = 2 * i / (rafterCount - 1) - 1
    const root = part('Rangka miring ' + (i + 1), ratio * 0.59, 1.25, 1.16)
    const z = (start + rafterEnd) / 2
    box(root, root.name, 0.06, rafterHeight, rafterEnd - start, ratio * outer,
      beamY(z) + rafterHeight / 2, z, steel, canopySlope)
  }
  const trussHeight = wide ? 0.35 : 0.18
  const top = beamY(frontZ)
  const bottom = top - trussHeight
  const front = part(wide ? 'Rangka batang depan' : 'Balok depan', 0, 0.48, 1.28)
  if (wide) {
    const chord = 0.062
    for (const y of [top - chord / 2, bottom + chord / 2]) {
      box(front, 'Sabuk rangka depan', width + 0.22, chord, 0.17, 0, y, frontZ, steel, canopySlope)
    }
    const rise = trussHeight - 2 * chord
    const step = width / 18
    for (let i = 0; i < 18; i++) {
      const web = box(front, 'Diagonal rangka depan', Math.hypot(step, rise), 0.039, 0.075,
        -postX + (i + 0.5) * step, (top + bottom) / 2, frontZ)
      web.rotation.z = (i % 2 ? -1 : 1) * Math.atan2(rise, step)
    }
    for (const x of [-postX, postX]) {
      box(front, 'Ujung rangka depan', 0.09, rise, 0.16, x, (top + bottom) / 2, frontZ, steel, canopySlope)
    }
  } else {
    box(front, 'Balok kanopi depan', width + 0.22, trussHeight, 0.17, 0, (top + bottom) / 2, frontZ, steel, canopySlope)
  }
  const fascia = part('Lis depan', 0, -0.18, 2.15)
  const lip = projection + 0.02
  const fasciaH = roofY(end) - bottom + 0.025
  box(fascia, 'Lis tepi depan kanopi', width + 0.28, fasciaH, 0.036,
    0, bottom - 0.018 + fasciaH / 2, lip)
  box(fascia, 'Garis tepi bawah', width + 0.28, 0.024, 0.045, 0, bottom, lip, trim)
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'kiri' : 'kanan'
    const x = sign * postX
    const edge = part('Lis sisi ' + side, sign * 1.13, 0.83, 1)
    box(edge, edge.name, 0.045, 0.145, end - start, sign * (width / 2 - 0.0225),
      roofY(mid) - 0.0725, mid, steel, canopySlope)
    box(edge, 'Penutup ujung rangka', 0.03, fasciaH, lip - frontZ + 0.12,
      sign * (postX + 0.125), bottom - 0.018 + fasciaH / 2, (frontZ - 0.12 + lip) / 2)
    const baseY = supportY(frontZ)
    const foot = part('Poer ' + side, sign * 1.42, 0.93, 1)
    const pier = part('Pedestal ' + side, sign * 1.42, 1.71, 1)
    const base = part('Pelat kaki ' + side, sign * 1.42, 2.06, 1)
    const column = part('Tiang depan ' + side, sign * 0.78, 0.32, 1.07)
    const cap = part('Kepala tiang ' + side, sign * 0.84, 0.78, 1.1)
    for (const support of [foot, pier, base, column, cap]) support.userData.layer = 'support'
    // Independent conceptual footing below the apron. Shape the edge return outside the slab.
    box(foot, 'Poer kanopi ' + side, 0.86, 0.28, 0.86, x, -0.61, frontZ, foundationMaterial)
    const pedestalHeight = baseY - apronThickness + 0.47
    const pedestal = box(pier, 'Pedestal kanopi ' + side, 0.4, pedestalHeight, 0.4,
      x, -0.47 + pedestalHeight / 2, frontZ, structuralBeamMaterial)
    const vertices = pedestal.geometry.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      if (vertices.getY(i) > 0) vertices.setY(i, vertices.getY(i) - apronSlope * vertices.getZ(i))
    }
    pedestal.geometry.computeVertexNormals()
    if (wide) {
      box(pier, 'Tepi pedestal', 0.2, apronThickness, 0.4, x + sign * 0.1,
        baseY - apronThickness / 2, frontZ, structuralBeamMaterial, apronSlope)
    }
    box(base, 'Dudukan tiang kanopi ' + side, 0.34, 0.026, 0.34, x, baseY + 0.013, frontZ, steel, apronSlope)
    for (const dx of [-0.14, 0.14]) for (const dz of [-0.14, 0.14]) {
      const bolt = addHardware(base, new THREE.CylinderGeometry(0.012, 0.014, 0.016, 6),
        x + dx, supportY(frontZ + dz) + 0.034, frontZ + dz, windowHardwareMaterial)
      bolt.name = 'Baut pelat kaki'
    }
    const postTop = bottom - 0.042
    const size = wide ? 0.24 : 0.18
    const shaft = box(column, 'Tiang kanopi depan ' + side, size, postTop - baseY - 0.026, size, x,
      (postTop + baseY + 0.026) / 2, frontZ, whitePlasterMaterial)
    const points = shaft.geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const slope = points.getY(i) > 0 ? canopySlope : apronSlope
      points.setY(i, points.getY(i) - slope * points.getZ(i))
    }
    shaft.geometry.computeVertexNormals()
    box(cap, 'Pelat kepala ' + side, size + 0.036, 0.042, size + 0.036, x, bottom - 0.021, frontZ, steel, canopySlope)
  }
  const gutter = part('Talang depan', 0, 0.21, 1.74)
  const pipe = part('Pipa talang kanan', 1.15, 0.15, 1.56)
  addCanopyGutter(gutter, pipe, width, projection, postX - 0.085, frontZ, roofY(end), wide ? 0.12 : 0.09, supportY(projection - 0.075))
  const lampZ = 1.55
  const lampY = beamY(lampZ)
  const mounts = [-1, 1].map(sign => ({
    x: sign * outer / 2, y: lampY, z: lampZ,
    parent: part(sign < 0 ? 'Lampu kiri' : 'Lampu kanan', sign * 0.44, -1, 0.87),
  }))
  return {
    model,
    lighting: {
      crossingX: wide ? -1.94 : -1.04,
      facadeZ: canopyFacadeZ,
      exitZ: BUILDING.frontZ + BUILDING.upperRingBeamWidth / 2 + 0.027,
      transitY: beamY(backZ + 0.08) - 0.20,
      mounts,
    },
  }
}
