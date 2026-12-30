import { BUILDING, ENSUITE as bath, BEDROOM_DOORS } from './layout.js'

// Dimensi untuk koordinasi model saja. Titik K1 dan K3 berada pada grid lama,
// bukan poer baru. Bentang dicatat antarsumbu, mesh berhenti di muka sambungan.
const { left, right, front, back, doorZ, doorWidth, doorHeight } = bath
const { floorThickness: base, wallThickness: t, wallHeight, upperRingBeamHeight } = BUILDING
const soffit = wallHeight - upperRingBeamHeight / 2
const stand = t / 2
const head = 0.18
const jambA = doorZ - doorWidth / 2 - t
const jambB = doorZ + doorWidth / 2
const sloofBottom = base - 0.25
const spans = [
  { axis: 'z', from: 'K1', to: 'K2', span: bath.depth, grid: 'A3–B3', name: 'sisi pintu' },
  { axis: 'x', from: 'K2', to: 'K3', span: bath.width, grid: 'A2–A3', name: 'sisi ranjang' },
]
const parts = []
function member(id, label, type, limits, offset, span) {
  const [x, y, z, u, v, w] = limits
  parts.push({ id: 'km-' + id, label, type, limits, offset, span,
    position: [(x + u) / 2, (y + v) / 2, (z + w) / 2], size: [u - x, v - y, w - z] })
}
for (const lower of [true, false]) {
  const type = lower ? 'foundationBeam' : 'ringBeam'
  const name = lower ? 'Sloof' : 'Pengikat atas'
  const h = lower ? 0.10 : stand
  const joint = lower ? 0.10 : BUILDING.upperRingBeamWidth / 2
  const y = lower ? sloofBottom : soffit
  const top = lower ? base : soffit + 0.20
  const dy = lower ? -0.65 : 0.62
  member(type + '-z', name + ' K1–K2 · sisi pintu', type,
    [right - h, y, back + joint, right + h, top, front - h], [0.65, dy, -0.16], spans[0])
  member(type + '-x', name + ' K2–K3 · sisi ranjang', type,
    [left + joint, y, front - h, right + h, top, front + h], [-0.20, dy, 0.65], spans[1])
}
for (const [id, x, z, label, dx, dz] of [
  ['K1', right, back, 'sambungan A3–B3', 0.68, -0.70],
  ['K2', right, front, 'sudut partisi', 0.72, 0.74],
  ['K3', left, front, 'antara J04 dan J07', -0.75, 0.65],
]) {
  member(id, 'Kolom praktis ' + id + ' · ' + label, 'column',
    [x - stand, base, z - stand, x + stand, soffit, z + stand], [dx, 0, dz])
}
for (const [id, z, dz] of [['A', jambA, -0.22], ['B', jambB, 0.22]]) {
  member('P06-' + id, 'Pengaku P06 · sisi ' + id, 'column',
    [right - stand, base, z, right + stand, doorHeight, z + t], [1.17, 0, dz])
}
member('lintel', 'Lintel P06 · atas pintu', 'lintel',
  [right - stand, doorHeight, jambA, right + stand, doorHeight + head, jambB + t], [1.36, 0.70, 0])

// Poer K2 sejajar dengan poer utama. Kedua sloof sudah mengisi kepala
// sambungan, sehingga pedestal hanya mengisi ruang hingga bawah sloof.
const padBottom = -0.55
const padTop = padBottom + 0.30
member('poer', 'Poer K2 · 100 × 100 × 30 cm', 'foundation',
  [right - 0.5, padBottom, front - 0.5, right + 0.5, padTop, front + 0.5], [0, -0.76, 0])
member('pedestal', 'Pedestal K2 · 46 × 46 × 12 cm', 'foundation',
  [right - 0.23, padTop, front - 0.23, right + 0.23, sloofBottom, front + 0.23], [0.85, -0.18, 0.80])

export const framePlan = parts
export const frameWallIds = [bath.doorId, bath.partitionId, BEDROOM_DOORS.master.id, 'wall-left-middle']
// Batas untuk memotong inti batako. Plester dapat tetap dilepas secara terpisah.
export function frameCuts(wall) {
  const id = wall.userData.moduleId
  if (!frameWallIds.includes(id)) return []
  const alongZ = id === bath.doorId || id === 'wall-left-middle'
  const center = alongZ ? wall.position.z : wall.position.x
  const cuts = []
  for (const { position: [x, y, z], size: [w, h, d], type } of parts) {
    if (type === 'foundationBeam' || type === 'foundation') continue
    if (Math.abs((alongZ ? x - wall.position.x : z - wall.position.z)) > 1e-6) continue
    cuts.push([(alongZ ? z : x) - center, y, (alongZ ? d : w) / 2, h / 2])
  }
  if (id === bath.doorId || id === bath.partitionId) {
    cuts.push([0, 0, 5, base], [0, wallHeight, 5, wallHeight - soffit])
  }
  return cuts
}

export const frameHoles = type => parts.filter(p => p.type === type)
  .map(({ position: [x, , z], size: [w, , d] }) => [x, z, w / 2, d / 2])
