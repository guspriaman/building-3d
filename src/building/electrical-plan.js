import { BUILDING } from './layout.js'

export const circuitOptions = [
  ['L1', 'Lampu dalam rumah', '#f7a94f'],
  ['L2', 'Lampu kanopi', '#ef8098'],
  ['S1', 'Stopkontak kamar utama dan kamar 2', '#52b5ff'],
  ['S2', 'Stopkontak kamar 3 dan ruang makan', '#68d4bb'],
  ['S3', 'Stopkontak ruang tamu', '#ad9bfa'],
]

const lanes = [
  { x: -0.26, y: 4.210, z: BUILDING.frontZ - 0.51 },
  { x: -0.67, y: 4.179, z: BUILDING.frontZ - 0.44 },
  { x: 0.22, y: 4.280, z: BUILDING.frontZ - 0.58 },
  { x: 0.58, y: 4.322, z: BUILDING.frontZ - 0.65 },
  { x: 0.92, y: 4.364, z: BUILDING.frontZ - 0.72 },
]
const soffit = BUILDING.wallHeight - BUILDING.upperRingBeamHeight / 2
const wallTubeOffset = 0.107
const openPlenumOffset = 0.31
const depth = soffit - 0.14
const snap = (value) => Math.round(value * 1e5) / 1e5

function wallEnd(point, walls) {
  const normalX = Math.round(Math.sin(point.facing))
  const normalZ = Math.round(Math.cos(point.facing))
  const [wx, wz] = [point.wallX, point.wallZ]
  const blocks = walls.flatMap(({ userData }) => {
    if (userData.usesExistingKitchenWall) return []
    const { x, z } = userData.assembled
    return userData.wallFinishPanels.filter((piece) => {
      const alongX = piece.orientation === 'x'
      return alongX === (normalZ !== 0) && (alongX
        ? Math.abs(wz - (z + piece.z)) < 0.015 && Math.abs(wx - (x + piece.x)) < piece.width / 2 - 0.045
        : Math.abs(wx - (x + piece.x)) < 0.015 && Math.abs(wz - (z + piece.z)) < piece.depth / 2 - 0.045)
    })
  })
  const upperBound = blocks.filter(({ y, height }) => y - height / 2 < point.y - 0.04 && y + height / 2 > point.y + 0.16)
    .reduce((top, { y, height }) => Math.max(top, y + height / 2 - 0.10), point.y)
  const transitionY = Math.min(point.transitionCap ?? depth - 0.10, upperBound)
  const offset = point.riserOffset ?? openPlenumOffset
  return {
    point, normalX, normalZ, transitionY,
    x: snap(wx + normalX * offset), z: snap(wz + normalZ * offset),
    buried: transitionY - point.y > 0.11,
  }
}

export function createElectricalPlan({ panel, lightingZones, frontOutlets, rearOutlets, livingOutlets, canopy, walls = [] }) {
  const circuits = circuitOptions.filter(([id]) => id !== 'L2' || canopy).map(([id, label, color]) => ({
    id, label, color, segments: [], boxes: [], points: [],
  }))

  for (const circuit of circuits) {
    const index = circuitOptions.findIndex(([id]) => id === circuit.id)
    const lane = lanes[index]
    const { x, y, z } = lane
    const exitX = snap(panel.x - 0.09 + index * 0.044)
    const panelY = snap(panel.y + 0.199)
    const rows = new Map([[z, new Set([x])]])
    const firstBox = [x, y, z]
    const add = (kind, label, vertices) => {
      const path = vertices.map((values) => values.map(snap))
      for (let i = 1; i < path.length; i += 1) {
        const a = path[i - 1]
        const b = path[i]
        if (a.every((value, axis) => value === b[axis])) continue
        circuit.segments.push({ a, b, kind, label })
      }
    }
    function tap(branchX, branchZ) {
      const row = rows.get(branchZ) ?? new Set([x])
      row.add(branchX)
      rows.set(branchZ, row)
    }
    function addWall(point) {
      const riser = wallEnd(point, walls)
      const { x: rx, z: rz, normalX, normalZ, transitionY } = riser
      const { wallX: wx, wallZ: wz } = point
      const surfaceOffset = point.surfaceOffset ?? wallTubeOffset
      const sidex = wx + normalX * surfaceOffset
      const sidez = wz + normalZ * surfaceOffset
      tap(rx, rz)
      add('surface', point.label, [[rx, y, rz], [rx, depth, rz], [sidex, depth, sidez],
        [sidex, riser.buried ? transitionY : point.y, sidez]])
      if (riser.buried) {
        circuit.boxes.push({ at: [sidex, transitionY, sidez], type: 'transition', label: point.label })
        add('concealed', point.label, [[sidex, transitionY, sidez], [wx, transitionY, wz], [wx, point.y, wz],
          [point.x, point.y, point.z]])
      } else {
        add('surface', point.label, [[sidex, point.y, sidez], [point.x, point.y, point.z]])
      }
      circuit.points.push(point.label)
    }

    add('surface', 'Keluar panel utama', [[exitX, panelY, panel.z - 0.035], [exitX, panelY, z], [exitX, y, z]])
    add('overhead', 'Jalur dari panel', [[exitX, y, z], firstBox])

    if (circuit.id === 'L1') {
      for (const zone of lightingZones) {
        addWall(zone.control)
        for (const [label, lx, lz] of zone.lamps) {
          tap(lx, lz)
          add('overhead', label, [[lx, y, lz], [lx, soffit - 0.012, lz]])
          circuit.points.push(label)
        }
      }
    } else if (circuit.id === 'L2') {
      addWall(canopy.switchPoint)
      const { exitZ, facadeZ, transitY, mounts } = canopy
      const { crossingX } = canopy
      const lampZ = snap(facadeZ + mounts[0].z)
      const lampFeedY = snap(mounts[0].y - 0.085)
      const crossingRow = snap(BUILDING.frontZ - 0.27)
      tap(crossingX, crossingRow)
      add('exterior', 'Lintasan permukaan fasad ke kanopi', [[crossingX, y, crossingRow], [crossingX, y, exitZ],
        [crossingX, transitY, exitZ], [crossingX, transitY, lampZ], [crossingX, lampFeedY, lampZ]])
      const lampXs = [crossingX, ...mounts.map(({ x }) => x)].sort((a, b) => a - b)
      for (let i = 1; i < lampXs.length; i += 1) {
        add('exterior', 'Pipa tempel di bawah kanopi', [[lampXs[i - 1], lampFeedY, lampZ], [lampXs[i], lampFeedY, lampZ]])
      }
      for (const [i, mount] of mounts.entries()) {
        const label = `Lampu kanopi ${i === 0 ? 'kiri' : 'kanan'}`
        add('exterior', label, [[mount.x, lampFeedY, lampZ], [mount.x, mount.y - 0.018, lampZ]])
        circuit.points.push(label)
      }
    } else {
      const outlets = { S1: frontOutlets, S2: rearOutlets, S3: livingOutlets }[circuit.id]
      for (const point of outlets) addWall(point)
    }

    const sortedRows = [...rows].sort(([a], [b]) => a - b)
    for (const [i, [row, taps]] of sortedRows.entries()) {
      if (i) add('overhead', 'Jalur induk yang terpisah', [[x, y, sortedRows[i - 1][0]], [x, y, row]])
      const branches = [...taps].sort((a, b) => a - b)
      for (let j = 1; j < branches.length; j += 1) {
        add('overhead', 'Cabang horizontal', [[branches[j - 1], y, row], [branches[j], y, row]])
      }
      if (branches.length > 1) circuit.boxes.push({ at: [x, y, row], type: 'access', label: 'Kotak cabang dengan akses inspeksi' })
    }
    circuit.length = circuit.segments.reduce((sum, { a, b }) => sum + a.reduce((n, value, i) => n + Math.abs(value - b[i]), 0), 0)
  }
  return circuits
}

export function projectedCrossings(circuits) {
  const found = new Map()
  for (const [index, left] of circuits.entries()) {
    for (const right of circuits.slice(index + 1)) {
      for (const a of left.segments) {
        if (a.kind !== 'overhead' || a.a[1] !== a.b[1]) continue
        for (const b of right.segments) {
          if (b.kind !== 'overhead' || b.a[1] !== b.b[1] || a.a[1] === b.a[1]) continue
          const ax = a.a[0] !== a.b[0]
          if (ax === (b.a[0] !== b.b[0])) continue
          const [across, lengthwise] = ax ? [a, b] : [b, a]
          const [x, z] = [lengthwise.a[0], across.a[2]]
          const inRange = (value, first, last) => value >= Math.min(first, last) && value <= Math.max(first, last)
          if (inRange(x, across.a[0], across.b[0]) && inRange(z, lengthwise.a[2], lengthwise.b[2])) {
            found.set(`${left.id}:${right.id}:${x}:${z}`, {
              at: [x, Math.max(a.a[1], b.a[1]), z], codes: [left.id, right.id],
            })
          }
        }
      }
    }
  }
  return [...found.values()]
}
