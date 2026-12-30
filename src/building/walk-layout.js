import * as THREE from 'three'
import { footprint } from './furniture-layout.js'
import { BUILDING, SITE, TERRACE, pavingY, BEDROOM_DOORS, DINING_EXIT, FRONT, MIDDLE, REAR, HALL, LEFT, MODULES, ENSUITE } from './layout.js'

export const tourStops = [
  { id: 'teras-depan', label: 'Teras bawah kanopi', point: [0, FRONT.front + 2.72], lookAt: [0, FRONT.front - 0.94] },
  ...MODULES.map(({ id, name, position: [x, , z] }) => {
    const [point, lookAt] = {
      'front-open': [[0.95, z + 0.28], [LEFT.center, z - 0.20]],
      'middle-right-bedroom': [[HALL.right + 0.97, BEDROOM_DOORS.second.z + 0.30], [x + 0.45, z + 1.1]],
      'middle-corridor': [[x, z - 0.13], [x, REAR.back]],
      'middle-left-bedroom': [[BEDROOM_DOORS.master.x - 0.30, MIDDLE.back + 1.04], [x, z + 1.18]],
      'rear-right-bedroom': [[2.20, REAR.front - 1.05], [3.9, z - 0.17]],
      'rear-center': [[x, z - 0.13], [x, REAR.back - 0.1]],
      'rear-dining': [[LEFT.right - 0.35, REAR.front - 0.56], [x, z]],
    }[id]
    return { id, label: name, point, lookAt }
  }),
  { id: 'ensuite', label: 'Kamar mandi dalam',
    point: [ENSUITE.right - 0.42, ENSUITE.doorZ], lookAt: [ENSUITE.left, ENSUITE.back + 1.05] },
  { id: 'halaman-samping', label: 'Halaman samping ruang makan',
    point: [DINING_EXIT.x - 1.42, DINING_EXIT.z], lookAt: [DINING_EXIT.x, DINING_EXIT.z] },
  { id: 'halaman-belakang', label: 'Halaman belakang', point: [HALL.center, REAR.back - 1.62], lookAt: [HALL.center, REAR.back + 0.45] },
]

const limits = { minX: -6.15, maxX: 6.15, minZ: -8.50, maxZ: BUILDING.frontZ + 5.03 }
const floorY = BUILDING.floorThickness + BUILDING.floorTileThickness
const playerRadius = 0.145
const cellSize = 0.16
const routeHeight = 1.83
const neighboringCells = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

export function walkingFloor(x, z) {
  if (Math.abs(x) < BUILDING.width / 2) {
    if (z >= BUILDING.backZ && z <= BUILDING.frontZ) return floorY
    if (z > BUILDING.frontZ && z <= TERRACE.front && Math.abs(x) <= TERRACE.half) return SITE.terraceY
    if (z > BUILDING.frontZ && z < SITE.roadZ) return pavingY(Math.max(0, z - SITE.facadeZ))
  }
  if (z >= SITE.roadZ && z <= SITE.roadZ + 6) return SITE.roadY
  return BUILDING.groundY
}

export function roomAt(x, z) {
  if (x > ENSUITE.left && x < ENSUITE.right && z > ENSUITE.back && z < ENSUITE.front) return 'ensuite'
  if (x < LEFT.left && z >= REAR.back && z <= REAR.front) return 'halaman-samping'
  const room = MODULES.find(({ position, width, depth }) =>
    Math.abs(x - position[0]) <= width / 2 && Math.abs(z - position[2]) <= depth / 2)
  return room?.id ?? (z < BUILDING.backZ ? 'halaman-belakang' : 'teras-depan')
}

function rectangle(box, x = 0, z = 0, inset = 0) {
  return [x + box.x - box.width / 2 - inset, z + box.z - box.depth / 2 - inset,
    x + box.x + box.width / 2 + inset, z + box.z + box.depth / 2 + inset]
}

function circleTouchesBox([left, back, right, front], x, z) {
  const dx = Math.max(left - x, 0, x - right)
  const dz = Math.max(back - z, 0, z - front)
  return dx * dx + dz * dz < playerRadius * playerRadius
}

function nearLeaf(x, z, leaf, open = false) {
  const angle = leaf.angle + (open ? leaf.control.userData.opening.openAngle : leaf.control.rotation.y)
  const dx = Math.cos(angle) * leaf.span
  const dz = -Math.sin(angle) * leaf.span
  const t = THREE.MathUtils.clamp(((x - leaf.x) * dx + (z - leaf.z) * dz) / (leaf.span * leaf.span), 0, 1)
  return Math.hypot(x - leaf.x - dx * t, z - leaf.z - dz * t) < playerRadius + 0.036
}

function crossedPassage(from, to, door) {
  const normal = door.alongZ ? 0 : 1
  const lateral = 1 - normal
  const a = from[normal] - door.center[normal]
  const b = to[normal] - door.center[normal]
  if (a * b > 0 || Math.abs(a - b) < 0.0001) return false
  const sample = THREE.MathUtils.lerp(from[lateral], to[lateral], a / (a - b))
  return Math.abs(sample - door.center[lateral]) <= door.width / 2 + 0.03
}

export function createWalkMap(walls, floors, columns, canopy, finishBounds = []) {
  const staticBounds = [...finishBounds]
  const furnitureBounds = []
  const doors = []
  const leafBounds = []
  for (const wall of walls) {
    const { assembled, wallFinishPanels, passages = [] } = wall.userData
    for (const panel of wallFinishPanels) {
      if (panel.y - panel.height / 2 < routeHeight && panel.y + panel.height / 2 > floorY + 0.06) {
        staticBounds.push(rectangle(panel, assembled.x, assembled.z, 0.021))
      }
    }
    for (const { assembly, leaves, clearWidth } of passages) {
      const center = [assembled.x + assembly.position.x, assembled.z + assembly.position.z]
      const angle = assembly.rotation.y
      doors.push({ center, alongZ: Math.abs(Math.sin(angle)) > 0.5, width: clearWidth, leaves })
      for (const leaf of leaves) {
        const position = leaf.position.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)
        leafBounds.push({ control: leaf, x: center[0] + position.x, z: center[1] + position.z, angle,
          span: leaf.children[0].position.x * 2 })
      }
    }
  }

  const box = new THREE.Box3()
  for (const floor of floors) {
    floor.updateWorldMatrix(true, true)
    for (const piece of floor.userData.furniture) {
      if (!piece.visible) continue
      if (piece.userData.layout) {
        // Periksa lintasan di sumbu lokal perabot agar sudut yang kosong tetap bisa dilewati.
        const { x, z, w, d, angle, radius } = footprint({ part: piece, ...piece.userData.layout })
        const cx = x + floor.position.x, cz = z + floor.position.z
        if (radius) {
          furnitureBounds.push((px, pz) => (px - cx) ** 2 + (pz - cz) ** 2 < (radius + playerRadius) ** 2)
          continue
        }
        const c = Math.cos(angle), s = Math.sin(angle)
        const bounds = [-w / 2, -d / 2, w / 2, d / 2]
        furnitureBounds.push((px, pz) =>
          circleTouchesBox(bounds, (px - cx) * c - (pz - cz) * s, (px - cx) * s + (pz - cz) * c))
        continue
      }
      box.setFromObject(piece)
      staticBounds.push([box.min.x, box.min.z, box.max.x, box.max.z])
    }
  }
  for (const column of columns) {
    const { x, z } = column.userData.assembled
    const size = BUILDING.columnSize + 0.055
    staticBounds.push(rectangle({ x, z, width: size, depth: size }))
  }
  if (canopy?.visible) {
    canopy.updateWorldMatrix(true, true)
    canopy.traverseVisible((object) => {
      if (!object.isMesh || !object.name.startsWith('Tiang kanopi ')) return
      box.setFromObject(object)
      staticBounds.push([box.min.x, box.min.z, box.max.x, box.max.z])
    })
  }

  function blocked(x, z, forRoute = false) {
    return x < limits.minX || x > limits.maxX || z < limits.minZ || z > limits.maxZ
      || staticBounds.some((bounds) => circleTouchesBox(bounds, x, z))
      || furnitureBounds.some(touches => touches(x, z))
      || leafBounds.some((leaf) => nearLeaf(x, z, leaf, forRoute))
  }

  return {
    blocked,
    route(start, destination) {
      const path = findPath(start, destination, (x, z) => blocked(x, z, true))
      if (!path) return null
      const crossed = doors.filter((door) => path.some((point, index) =>
        index > 0 && crossedPassage(path[index - 1], point, door)))
      return { path, doors: crossed.flatMap((door) => door.leaves) }
    },
  }
}

function isClear(from, to, blocked) {
  const count = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (cellSize / 2)))
  for (let i = 0; i <= count; i += 1) {
    const t = i / count
    if (blocked(THREE.MathUtils.lerp(from[0], to[0], t), THREE.MathUtils.lerp(from[1], to[1], t))) return false
  }
  return true
}

function findPath(start, end, blocked) {
  if (isClear(start, end, blocked)) return [start, end]
  const width = Math.floor((limits.maxX - limits.minX) / cellSize) + 1
  const height = Math.floor((limits.maxZ - limits.minZ) / cellSize) + 1
  const pointAt = (id) => [limits.minX + id % width * cellSize, limits.minZ + Math.floor(id / width) * cellSize]
  function closestCell(point) {
    const x = Math.round((point[0] - limits.minX) / cellSize)
    const z = Math.round((point[1] - limits.minZ) / cellSize)
    let closest = -1
    let closestDistance = Infinity
    for (let row = Math.max(0, z - 2); row <= Math.min(height - 1, z + 2); row += 1) {
      for (let col = Math.max(0, x - 2); col <= Math.min(width - 1, x + 2); col += 1) {
        const id = row * width + col
        const candidate = pointAt(id)
        const distance = Math.hypot(point[0] - candidate[0], point[1] - candidate[1])
        if (distance < closestDistance && isClear(point, candidate, blocked)) {
          closest = id
          closestDistance = distance
        }
      }
    }
    return closest
  }

  const first = closestCell(start)
  const goal = closestCell(end)
  if (first < 0 || goal < 0) return null
  const from = new Int32Array(width * height).fill(-1)
  const queue = [first]
  from[first] = first
  for (let index = 0; index < queue.length && from[goal] < 0; index += 1) {
    const cell = queue[index]
    const x = cell % width
    const z = Math.floor(cell / width)
    const center = pointAt(cell)
    for (const [dx, dz] of neighboringCells) {
      if (x + dx < 0 || x + dx >= width || z + dz < 0 || z + dz >= height) continue
      const next = cell + dz * width + dx
      if (from[next] >= 0 || !isClear(center, pointAt(next), blocked)) continue
      from[next] = cell
      queue.push(next)
    }
  }
  if (from[goal] < 0) return null

  const raw = [end]
  for (let id = goal; id !== first; id = from[id]) raw.push(pointAt(id))
  raw.push(pointAt(first), start)
  raw.reverse()
  const path = [start]
  for (let index = 0; index < raw.length - 1;) {
    let next = raw.length - 1
    while (next > index + 1 && !isClear(raw[index], raw[next], blocked)) next -= 1
    path.push(raw[next])
    index = next
  }
  return path
}
