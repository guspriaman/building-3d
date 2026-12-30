import { Box3, Vector3 } from 'three'
import { MODULES, ENSUITE, BUILDING, wallFaceOffset, COLUMN_GRID_Z, gridAtRow } from './layout.js'

export const furnitureRooms = {
  'middle-left-bedroom': 'kamar-1',
  'middle-right-bedroom': 'kamar-2',
  'rear-right-bedroom': 'kamar-3',
  'front-open': 'ruang-tamu',
  'rear-dining': 'ruang-makan',
}
export const furnitureRoomIds = Object.keys(furnitureRooms)

const movable = part => !part.userData.fixedFixture

export function setFurnitureVisible(floors, visible) {
  for (const floor of floors) {
    for (const part of floor.userData.furniture) {
      if (movable(part)) part.visible = visible
    }
  }
}

const legacyKey = 'rumah-9x14:perabot-kamar:v1'
export const layoutKey = 'rumah-9x14:perabot-kamar:v2'
const previousRooms = {
  'middle-left-bedroom': 'middle-right-bedroom',
  'middle-right-bedroom': 'middle-left-bedroom',
  'rear-right-bedroom': 'rear-left-bedroom',
}
const radians = Math.PI / 180
const inset = wallFaceOffset + 0.015 // lis bawah
const clamp = (v, min, max) => Math.max(min, Math.min(v, max))

export function pose(part) {
  return [part.position.x, part.position.z, part.rotation.y]
}

export function place(part, [x, z, angle]) {
  part.position.x = x
  part.position.z = z
  part.rotation.y = angle
  if (part.userData.television || part.userData.tvStand) {
    const pieces = part.parent.userData.furniture
    const tv = pieces.find(p => p.userData.television)
    const stand = pieces.find(p => p.userData.tvStand)
    if (tv.userData.layout && stand.userData.layout) {
      const supported = onStand(footprint(tv.userData.layout, pose(tv)), footprint(stand.userData.layout, pose(stand)))
      tv.position.y = stand.position.y + (supported ? tv.userData.standHeight : 0)
      if (part !== tv) tv.updateWorldMatrix(true, true)
    }
  }
  part.updateWorldMatrix(true, true)
}

// Ukur bentuk awal sekali, sebelum aset GLB dimuat. Rotasi berlaku di sekitar poros lokal.
export function furnitureItems(floors) {
  return furnitureRoomIds.flatMap(id => {
    const floor = floors.find(f => f.userData.moduleId === id)
    if (!floor) return []
    const room = MODULES.find(m => m.id === id)
    return floor.userData.furniture.filter(movable).map(part => {
      if (!part.userData.layout) {
        const initial = pose(part)
        place(part, [0, 0, 0])
        const box = new Box3().setFromObject(part, true)
        const center = box.getCenter(new Vector3()).sub(floor.position)
        const size = box.getSize(new Vector3())
        place(part, initial)
        part.userData.layout = {
          key: id + '/' + part.name, initial, radius: part.userData.radius,
          television: part.userData.television, tvStand: part.userData.tvStand, dx: center.x, dz: center.z, w: size.x, d: size.z,
        }
      }
      return { part, room, ...part.userData.layout }
    })
  })
}

export function footprint(item, [x, z, angle] = pose(item.part)) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const { w, d, dx, dz, radius, television, tvStand } = item
  if (radius) return { x, z, angle, radius, w, d, halfX: radius, halfZ: radius }
  const halfX = (Math.abs(c) * w + Math.abs(s) * d) / 2
  const halfZ = (Math.abs(s) * w + Math.abs(c) * d) / 2
  return { x: x + dx * c + dz * s, z: z - dx * s + dz * c, angle, w, d, halfX, halfZ, television, tvStand }
}

export function fit(item, position) {
  const [x, z, a] = position
  const rect = footprint(item, position)
  const maxX = item.room.width / 2 - inset - rect.halfX
  const maxZ = item.room.depth / 2 - inset - rect.halfZ
  const cx = clamp(rect.x, -maxX, maxX)
  let cz = clamp(rect.z, -maxZ, maxZ)
  if (item.room.id === 'middle-left-bedroom') {
    // Pertahankan jalur di kanan kamar mandi. Pilih sisi partisi yang paling dekat.
    const edgeX = ENSUITE.right - item.room.position[0] + inset + rect.halfX
    const edgeZ = ENSUITE.front - item.room.position[2] + inset + rect.halfZ
    if (cx < edgeX && cz < edgeZ) {
      if (edgeX <= maxX && edgeX - cx < edgeZ - cz) return [x + (edgeX - rect.x), z + (cz - rect.z), a]
      cz = edgeZ
    }
  }
  return [x + (cx - rect.x), z + (cz - rect.z), a]
}

function localOffset(point, rect) {
  const dx = point.x - rect.x, dz = point.z - rect.z
  const c = Math.cos(rect.angle), s = Math.sin(rect.angle)
  return [Math.abs(c * dx - s * dz), Math.abs(s * dx + c * dz)]
}

// Kedua kaki TV harus berada di atas permukaan meja.
function onStand(tv, stand) {
  const [x, z] = localOffset(tv, stand)
  const c = Math.abs(Math.cos(tv.angle - stand.angle)), s = Math.abs(Math.sin(tv.angle - stand.angle))
  const feetWidth = 0.695, feetDepth = 0.17
  return 2 * x + feetWidth * c + feetDepth * s <= stand.w &&
    2 * z + feetWidth * s + feetDepth * c <= stand.d
}

// Uji proyeksi pada kedua sumbu tiap persegi panjang, termasuk sudut miring.
export function overlaps(a, b) {
  if (a.television && b.tvStand && onStand(a, b)) return false
  if (b.television && a.tvStand && onStand(b, a)) return false
  if (a.radius || b.radius) {
    const [circle, rect] = a.radius ? [a, b] : [b, a]
    const [x, z] = localOffset(circle, rect)
    return Math.hypot(Math.max(0, x - rect.w / 2), Math.max(0, z - rect.d / 2)) < circle.radius - 1e-5
  }
  for (const angle of [a.angle, b.angle]) {
    const distX = b.x - a.x, distZ = b.z - a.z
    const c = Math.cos(angle), s = Math.sin(angle)
    const span = r => Math.abs(Math.cos(r.angle - angle)) * r.w + Math.abs(Math.sin(r.angle - angle)) * r.d
    const depth = r => Math.abs(Math.cos(r.angle - angle)) * r.d + Math.abs(Math.sin(r.angle - angle)) * r.w
    if (2 * Math.abs(c * distX - s * distZ) >= span(a) + span(b) - 1e-5 ||
        2 * Math.abs(s * distX + c * distZ) >= depth(a) + depth(b) - 1e-5) return false
  }
  return true
}

export function obstacles(room, walls) {
  const list = []
  const size = BUILDING.columnSize + 0.12
  for (const [row, worldZ] of COLUMN_GRID_Z.entries()) {
    const z = worldZ - room.position[2]
    if (Math.abs(z) > room.depth / 2 + 0.01) continue
    for (const worldX of gridAtRow(row)) {
      const x = worldX - room.position[0]
      if (Math.abs(x) <= room.width / 2 + 0.01) list.push({ x, z, w: size, d: size, angle: 0, name: 'kaki tiang' })
    }
  }
  for (const wall of walls) for (const passage of wall.userData.passages ?? []) {
    const { assembly, leaves } = passage
    for (const leaf of leaves) {
      const hinge = leaf.position.clone().applyAxisAngle(new Vector3(0, 1, 0), assembly.rotation.y)
        .add(assembly.position).add(wall.userData.assembled)
      const x = hinge.x - room.position[0], z = hinge.z - room.position[2]
      if (Math.abs(x) > room.width / 2 + 0.01 || Math.abs(z) > room.depth / 2 + 0.01) continue
      const center = leaf.children[0].position
      for (let j = 0; j <= 46; j++) {
        const angle = assembly.rotation.y + j / 46 * leaf.userData.opening.openAngle
        const c = Math.cos(angle), s = Math.sin(angle)
        list.push({ x: x + c * center.x + s * center.z, z: z - s * center.x + c * center.z,
          w: Math.abs(center.x) * 2 + 0.02, d: 0.18, angle, name: 'ayunan ' + leaf.name })
      }
    }
  }
  return list
}

export function readLayout(items, storage = window.localStorage) {
  // Baca tata letak lama tanpa menimpa salinannya. Sumbu X dan rotasi ikut berbalik.
  const current = storage.getItem(layoutKey)
  const data = JSON.parse(current ?? storage.getItem(legacyKey) ?? '{}')
  for (const item of items) {
    const oldId = previousRooms[item.room.id] ?? item.room.id
    const p = data?.[current == null ? oldId + '/' + item.part.name : item.key]
    const valid = Array.isArray(p) && p.length === 3 && p.every(v => Number.isFinite(v) && Math.abs(v) < 100)
    const mirrored = valid && current == null ? [-p[0], p[1], -p[2]] : p
    place(item.part, valid ? fit(item, mirrored) : item.initial)
  }
}

export function writeLayout(items, storage = window.localStorage) {
  const data = Object.fromEntries(items.map(item => [item.key, pose(item.part)]))
  storage.setItem(layoutKey, JSON.stringify(data))
}

export function rotateTo(item, degrees, [x, z] = pose(item.part)) {
  return fit(item, [x, z, (degrees % 360) * radians])
}
