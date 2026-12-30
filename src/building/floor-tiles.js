import { BUILDING } from './layout.js'
import { addBox } from './geometry.js'
import { floorTileMaterial, floorTileAlternateMaterial } from './materials.js'
import { splitPanel } from './plumbing-plan.js'

// Acuan bersama di sudut kiri belakang rumah. Potong di batas bidang
// tanpa memulai ulang pola nat atau warna pada pintu dan tepi teras.
const tilePitch = 1
export const jointWidth = 0.02
// Sisakan relief tipis di teras agar nat melintang terlihat dari jalan.
export const terraceJointDepth = 0.002

function* spans(min, max, origin) {
  const first = Math.floor((min - origin) / tilePitch)
  for (let i = first; origin + i * tilePitch < max; i++) {
    const edge = origin + i * tilePitch
    const start = Math.max(min, edge + jointWidth / 2)
    const end = Math.min(max, edge + tilePitch - jointWidth / 2)
    if (end > start) yield [i, (start + end) / 2, end - start]
  }
}

export function addGrayTiles(parent, { left, right, back, front, holes = [], originX = 0, originZ = 0, baseY = BUILDING.floorThickness,
  height = BUILDING.floorTileThickness }) {
  for (const [i, x, w] of spans(left, right, -BUILDING.width / 2)) {
    for (const [j, z, d] of spans(back, front, BUILDING.backZ)) {
      const material = (i + j) % 2 === 0 ? floorTileMaterial : floorTileAlternateMaterial
      for (const [u, v, width, depth] of splitPanel(x, z, w, d, holes)) {
        addBox(parent, { width, depth, height, x: u - originX, z: v - originZ, y: baseY + height / 2, material })
      }
    }
  }
}
