import { BUILDING, ENSUITE as bath } from './layout.js'

// Sumbu dunia, meter. Y = 0 di bawah pelat. Titik alat mengikuti geometri ensuite.js.
const { right, left, back, front, centerX, centerZ } = bath
export const finishY = BUILDING.floorThickness + BUILDING.floorTileThickness
export const ports = {
  basin: [right - 0.50, finishY + 0.815, front - 0.353],
  tap: [right - 0.50, finishY + 0.80, front - 0.155],
  shower: [left + 0.157, finishY + 1.035, back + 0.54],
  grate: [centerX - 0.26, finishY, centerZ - 0.65],
  wc: [left + 0.41, finishY + 0.10, front - 0.51],
  cistern: [left + 0.18, finishY + 0.30, front - 0.33],
}
const entry = [left, ports.cistern[1], front - 0.22]
export const wallSleeves = [entry, [left, ports.shower[1], ports.shower[2]]]
const basinDrop = [ports.basin[0] - 0.17, 0, front - 0.26]
export const floorSleeves = [
  { point: basinDrop, radius: 0.038 },
  { point: ports.grate, radius: 0.034, grate: true },
  { point: ports.wc, radius: 0.073 },
]

export const networks = [
  { id: 'supply', title: 'Air bersih', color: '#1072eb', size: '25 / 20 mm', detail: 'Katup luar → pancuran, tangki kloset dan keran wastafel.' },
  { id: 'grey', title: 'Air bekas', color: '#008878', size: '50 / 75 mm', detail: 'Wastafel dan saluran lantai → sambungan air bekas. Turun 2,2 cm/m.' },
  { id: 'soil', title: 'Buangan kloset', color: '#ca5014', size: '110 mm', detail: 'Kloset → sambungan limbah WC terpisah. Turun 2 cm/m.' },
]

// Bagi bidang di sekeliling lubang selongsong tanpa mengubah batas modul.
export function splitPanel(a, b, width, height, holes) {
  let pieces = [[a - width / 2, b - height / 2, a + width / 2, b + height / 2]]
  for (const [x, y, r, ry = r] of holes) {
    pieces = pieces.flatMap(([l, t, h, k]) => {
      const x1 = Math.max(l, x - r), x2 = Math.min(h, x + r)
      const y1 = Math.max(t, y - ry), y2 = Math.min(k, y + ry)
      if (x1 >= x2 || y1 >= y2) return [[l, t, h, k]]
      return [[l, t, h, y1], [l, y2, h, k], [l, y1, x1, y2], [x2, y1, h, y2]]
        .filter(([u, v, s, q]) => s - u > 1e-6 && q - v > 1e-6)
    })
  }
  return pieces.map(([l, t, h, k]) => [(l + h) / 2, (t + k) / 2, h - l, k - t])
}

export const floorHoles = floorSleeves.map(({ point: [x, , z], radius }) => [x, z, radius])

export function plumbingPlan() {
  const endX = left - 1.05
  const inlet = [left - 0.38, BUILDING.groundY, entry[2]]
  const tee = [left - 0.17, entry[1], entry[2]]
  const split = [ports.cistern[0], entry[1], entry[2]]
  const feedZ = front - 0.13
  const supply = [
    { name: 'Masukan dan katup', mm: 25, points: [inlet, [inlet[0], entry[1], entry[2]], tee, split] },
    { name: 'Pancuran', mm: 20, points: [tee, [tee[0], ports.shower[1], tee[2]],
      [tee[0], ports.shower[1], ports.shower[2]], ports.shower] },
    { name: 'Pengisian kloset', mm: 20, points: [split, ports.cistern] },
    { name: 'Keran wastafel', mm: 20, points: [split, [split[0], split[1], feedZ],
      [ports.tap[0], split[1], feedZ], [ports.tap[0], ports.tap[1] - 0.10, feedZ],
      [ports.tap[0], ports.tap[1] - 0.10, ports.tap[2]], ports.tap] },
  ]

  // Cabang gravitasi dihitung dari panjang datar sebenarnya, termasuk sambungan 45°.
  const fall = 0.022
  const lineZ = back + 0.84
  const [gx, , gz] = ports.grate
  const [bx, , bz] = basinDrop
  const joint = [gx - 0.18, -0.35, lineZ]
  const upstream = (x, z) => [x, joint[1] + fall * Math.hypot(joint[0] - x, lineZ - z), z]
  const basinCorner = upstream(bx - 0.25, lineZ)
  const basinTurn = [bx, basinCorner[1] + fall * Math.SQRT2 * 0.25, lineZ + 0.25]
  const trapZ = gz + 0.17
  const showerTurn = upstream(gx, lineZ - 0.18)
  const grey = [
    { name: 'Sifon wastafel', mm: 50, points: [ports.basin, [ports.basin[0], 0.57, ports.basin[2]],
      [bx + 0.085, 0.57, bz], [bx + 0.085, 0.665, bz], [bx, 0.66, bz],
      [bx, basinTurn[1] + fall * (bz - basinTurn[2]), bz], basinTurn, basinCorner, joint] },
    { name: 'Sifon saluran lantai', mm: 50, points: [ports.grate, [gx, -0.445, gz],
      [gx, -0.445, trapZ], [gx, showerTurn[1] + fall * (showerTurn[2] - trapZ), trapZ], showerTurn, joint] },
    { name: 'Kolektor air bekas', mm: 75, points: [joint, [endX, joint[1] - fall * (joint[0] - endX), lineZ]] },
  ]
  const [cx, , cz] = ports.wc
  const soil = [{ name: 'Buangan kloset', mm: 110, points: [ports.wc, [cx, -0.29, cz],
    [cx - 0.15, -0.44, cz], [endX, -0.44 - 0.02 * (cx - endX - 0.15), cz]] }]
  for (const [runs, grade] of [[grey, fall], [soil, 0.02]]) {
    const [x, y, z] = runs.at(-1).points.at(-1)
    const offset = 0.16
    const start = [x + 0.32, y + 0.32 * grade, z]
    const end = [start[0] + offset, BUILDING.groundY + 0.03, z]
    runs.at(-1).points.splice(-1, 0, start)
    runs.push({ name: 'Akses pembersihan', mm: runs.at(-1).mm,
      points: [end, [end[0], start[1] + offset, z], start], cleanout: true })
  }
  return { supply, grey, soil }
}
