import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BUILDING, FRONT_WINDOWS, TERRACE, COLUMN_GRID_Z, gridAtRow, gridCode, wallFaceOffset } from './layout.js'
import { whitePlasterMaterial, mapBoxSurface } from './materials.js'
import { splitPanel, wallSleeves } from './plumbing-plan.js'

export const profileKey = 'rumah-9x14:finishing-tiang:v1'
const half = BUILDING.columnSize / 2
const skin = 0.002
const names = [
  ['Sudut kiri depan', 'Kiri pintu utama', 'Kanan pintu utama', 'Sudut kanan depan'],
  ['Kamar utama', 'Masuk lorong kiri', 'Masuk lorong kanan', 'Kamar 2'],
  ['Kamar mandi dan ruang makan', 'Pintu Kamar 1', 'Pintu Kamar 2 dan 3', 'Kamar 2 dan 3'],
  ['Pintu samping ruang makan', 'Kiri pintu belakang', 'Kanan pintu belakang', 'Sudut Kamar 3'],
]

export const profiles = COLUMN_GRID_Z.flatMap((z, i) =>
  gridAtRow(i).map((x, j) => ({
    x, z, code: gridCode(j, i), label: names[i][j],
    side: j === 0 ? -1 : j === 3 ? 1 : 0, front: i === 0, back: i === 3,
  })))

export function recommended() {
  return Object.fromEntries(profiles.map(p => [p.code, { inside: true, outside: !p.side }]))
}

export function readProfiles() {
  const state = recommended()
  try {
    // Prefer independent choices over the old shared front-door setting.
    if (globalThis.localStorage?.getItem('rumah-9x14:fasad-b1-c1') === 'raised') {
      state.B1.outside = state.C1.outside = false
    }
    const saved = JSON.parse(globalThis.localStorage?.getItem(profileKey) ?? '{}')
    for (const { code } of profiles) {
      for (const face of ['inside', 'outside']) {
        if (typeof saved?.[code]?.[face] === 'boolean') state[code][face] = saved[code][face]
      }
    }
  } catch { /* Gunakan rekomendasi jika penyimpanan tidak tersedia. */ }
  return state
}

export function saveProfiles(state) {
  try {
    localStorage.setItem(profileKey, JSON.stringify(state))
    return true
  } catch { return false }
}

// Panel hanya mengikuti sisi yang ada dindingnya. B3–B4 tetap terbuka.
function isExterior(post, normal, sign) {
  return normal === 'x' ? post.side === sign : sign === 1 ? post.front : post.back
}

const inPlace = part => part.visible && part.position.equals(part.userData.assembled)

export function createColumnFinishes(modules, floors = [], fixtures) {
  const group = new THREE.Group()
  group.name = 'Lapisan perata tiang A1–D4'
  const posts = profiles.map(p => ({ ...p, column: modules.get('column-' + p.code.toLowerCase()) })).filter(p => p.column)
  const walls = []
  const parts = posts.map(p => p.column)
  for (const p of posts) {
    const foundation = modules.get('foundation-' + p.code.toLowerCase())
    if (foundation) parts.push(foundation)
  }
  for (const wall of modules.values()) {
    const { moduleId: id, wallFinishPanels: panels, assembled: center } = wall.userData
    if (!panels?.length || id.endsWith('-ensuite')) continue
    const finish = modules.get('finish-' + id)
    const axis = panels[0].orientation
    const normal = axis === 'x' ? 'z' : 'x'
    const size = axis === 'x' ? 'width' : 'depth'
    // One facade module spans three bays. Use its actual grid, including B1.
    if (id === 'wall-front-facade') {
      const front = posts.filter(p => p.front)
      for (let i = 1; i < front.length; i++) {
        walls.push({ wall, panels, center, axis, normal, size, ends: [front[i - 1], front[i]] })
      }
      parts.push(wall, finish)
      continue
    }
    const ends = [-1, 1].map(sign => {
      const end = center[axis] + sign * Math.max(...panels.map(p => sign * p[axis] + p[size] / 2))
      return posts.find(p => Math.abs(p[normal] - center[normal]) < 0.001 &&
        Math.abs(p[axis] - end - sign * half) < 0.002)
    })
    if (ends.some(Boolean)) {
      walls.push({ wall, panels, center, axis, normal, size, ends })
      parts.push(wall, finish)
    }
  }
  const ring = modules.get('upper-ring-beam-grid')
  if (ring) parts.push(ring)
  const state = readProfiles()
  const floor = BUILDING.floorThickness + BUILDING.floorTileThickness
  const bounds = []
  const surfaces = []

  // All meshes belong to the visual layer. Never rescale a column or its caps.
  function add(axis, u, y, n, span, height, depth) {
    if (Math.min(span, height, depth) < 0.00001) return
    const alongX = axis === 'x'
    const w = alongX ? span : depth, d = alongX ? depth : span
    const geometry = new THREE.BoxGeometry(w, height, d)
    mapBoxSurface(geometry, whitePlasterMaterial, w, height, d)
    const x = alongX ? u : n, z = alongX ? n : u
    surfaces.push(geometry.translate(x, y, z))
    if (y - height / 2 < 1.83 && y + height / 2 > floor + 0.06) {
      bounds.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2])
    }
  }

  // Reserve existing furniture, fittings and electrical devices without moving them.
  function obstacles() {
    const boxes = []
    for (const root of [...floors, fixtures].filter(Boolean)) {
      root.updateWorldMatrix(true, true)
      for (const item of root.userData.furniture ?? root.children) {
        if (item.userData.deviceType === 'light') continue
        const box = new THREE.Box3().setFromObject(item)
        if (!box.isEmpty()) boxes.push(box.expandByScalar(0.014))
      }
    }
    return boxes
  }

  // The pedestal projects 1 cm beyond the plinth below the floor.
  const pedestalRadius = modules.get('foundation-a2')?.children[1].geometry.parameters.width / 2 || 0.23
  const bands = [
    [BUILDING.groundY, BUILDING.floorThickness, pedestalRadius],
    [BUILDING.floorThickness, 0.18, half + 0.06],
    [0.18, BUILDING.wallHeight - 0.18, half],
    [BUILDING.wallHeight - 0.18, BUILDING.wallHeight, BUILDING.upperColumnHeadSize / 2],
  ]
  const flush = (post, normal, sign) => post && state[post.code][isExterior(post, normal, sign) ? 'outside' : 'inside']

  function rebuild() {
    for (const mesh of group.children) mesh.geometry.dispose()
    group.clear()
    bounds.length = 0
    const blocked = obstacles()
    const seats = []
    if (modules.get('front-canopy')?.userData.integrated) {
      const { postX, beamWidth, soffitY, soffitThickness, surroundY } = TERRACE
      const high = TERRACE.deckBaseY
      seats.push([0, (high + TERRACE.deckRearY) / 2, TERRACE.half, (TERRACE.deckRearY - high) / 2])
      const sideBottom = Math.min(soffitY, TERRACE.trimY - TERRACE.trimBands.reduce((a, b) => a + b, 0))
      seats.push([0, soffitY + soffitThickness / 2, postX - beamWidth / 2, soffitThickness / 2])
      for (const x of [-postX, postX]) {
        const sideWidth = TERRACE.half - postX - beamWidth / 2
        seats.push([Math.sign(x) * (TERRACE.half - sideWidth / 2), (sideBottom + high) / 2, sideWidth / 2, (high - sideBottom) / 2])
        seats.push([x, (high + surroundY) / 2, beamWidth / 2, (high - surroundY) / 2])
      }
    }
    for (const { wall, panels, center, axis, normal, size, ends } of walls) {
      const base = wall.userData.usesExistingKitchenWall ? 0.078 : wallFaceOffset
      const id = wall.userData.moduleId
      for (const sign of [-1, 1]) {
        const [a, b] = ends.map(post => flush(post, normal, sign))
        if (!a && !b) continue
        const outer = id.startsWith('wall-left-') && sign < 0 || id.startsWith('wall-right-') && sign > 0 ||
          id.startsWith('wall-back-') && sign < 0 || id === 'wall-front-facade' && sign > 0
        const holes = (wall.userData.openingHeads ?? []).map(h =>
          [center[axis] + h[axis], (h.bottom + h.openingTop) / 2, h.width / 2 + 0.045, (h.openingTop - h.bottom) / 2 + 0.045])
        if (id === 'wall-front-facade' && sign > 0) {
          holes.push(...seats)
          // Leave a seat in the extra column finish for each independent shade.
          const { centers, width, shade } = FRONT_WINDOWS
          const h = shade.thickness + shade.rise
          for (const x of centers) holes.push([x, shade.base + h / 2, width / 2 + shade.side, h / 2])
        }
        if (id === 'wall-left-middle') {
          for (const [, y, z] of wallSleeves) holes.push([z, y, 0.065])
        }
        if (!outer) for (const { min, max } of blocked) {
          const low = sign * ((sign > 0 ? min : max)[normal] - center[normal])
          const high = sign * ((sign > 0 ? max : min)[normal] - center[normal])
          if (low < half + 0.062 && high > base) {
            holes.push([(min[axis] + max[axis]) / 2, (min.y + max.y) / 2,
              (max[axis] - min[axis]) / 2, (max.y - min.y) / 2])
          }
        }
        for (const [bottom, top, radius] of bands) {
          // End before a raised neighbour so its original projection stays visible.
          const middle = ends.every(Boolean) ? (ends[0][axis] + ends[1][axis]) / 2 : center[axis]
          const left = a ? ends[0][axis] + radius : middle
          const right = b ? ends[1][axis] - radius : middle
          for (const p of panels) {
            const start = Math.max(left, center[axis] + p[axis] - p[size] / 2)
            const end = Math.min(right, center[axis] + p[axis] + p[size] / 2)
            const lo = Math.max(bottom, outer && p.y - p.height / 2 < 1e-6 ? BUILDING.groundY : p.y - p.height / 2, outer ? BUILDING.groundY : floor)
            const hi = Math.min(top, p.y + p.height / 2)
            if (end <= start || hi <= lo) continue
            const depth = radius + skin - base
            for (const [u, y, width, h] of splitPanel((start + end) / 2, (hi + lo) / 2, end - start, hi - lo, holes)) {
              add(axis, u, y, center[normal] + sign * (base + depth / 2), width, h, depth)
            }
          }
        }
      }
    }
    for (const post of posts) {
      for (const normal of ['x', 'z']) for (const sign of [-1, 1]) {
        if (!flush(post, normal, sign)) continue
        const axis = normal === 'x' ? 'z' : 'x'
        const exterior = isExterior(post, normal, sign)
        for (const [bottom, hi, radius] of bands) {
          const lo = Math.max(bottom, exterior ? BUILDING.groundY : floor)
          if (hi <= lo) continue
          const cutouts = post.front && normal === 'z' && sign > 0 ? seats : []
          for (const [u, y, width, h] of splitPanel(post[axis], (lo + hi) / 2, radius * 2, hi - lo, cutouts)) {
            add(axis, u, y, post[normal] + sign * (radius + skin / 2), width, h, skin)
          }
          // Wrap the short horizontal ledge between the pedestal, foot and shaft.
          const next = bands.find(([start]) => start === hi)
          if (next && next[2] < radius) {
            const span = radius - next[2]
            add(axis, post[axis], hi + skin / 2, post[normal] + sign * (radius - span / 2 + skin),
              2 * radius, skin, span)
          }
        }
      }
    }
    if (surfaces.length) {
      const mesh = new THREE.Mesh(mergeGeometries(surfaces), whitePlasterMaterial)
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
      for (const surface of surfaces) surface.dispose()
      surfaces.length = 0
    }
  }

  function update(enabled = true) {
    const visible = enabled && parts.every(inPlace)
    if (group.visible === visible) return false
    group.visible = visible
    return true
  }
  rebuild()
  return { group, state, rebuild, update, bounds }
}
