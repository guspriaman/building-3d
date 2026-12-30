import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { COLUMN_GRID_Z, MODULES, HALL } from '../src/building/layout.js'
import { createColumnFinishes, profiles, recommended } from '../src/building/column-finishes.js'
import { createWalkMap, tourStops } from '../src/building/walk-layout.js'
import { createElectricalInstallation } from '../src/building/createElectrical.js'
import { furnitureItems } from '../src/building/furniture-layout.js'
import {
  createBuildingModule, createColumnComponents, createFoundationComponents, createUpperRingBeamComponent,
  createWallComponents, createWallFinishComponents,
} from '../src/building/createModule.js'

const walls = createWallComponents()
const floors = MODULES.map(createBuildingModule)
furnitureItems(floors)
const columns = createColumnComponents()
const ring = createUpperRingBeamComponent()
const parts = [...walls, ...createWallFinishComponents(walls), ...columns, ...createFoundationComponents(), ring]
const modules = new Map(parts.map(p => [p.userData.moduleId, p]))
const { fixtures } = createElectricalInstallation(null, walls)
const snapshot = () => [...columns, ring].map(p => new Box3().setFromObject(p, true))
const before = snapshot()
const preview = createColumnFinishes(modules, floors, fixtures)
const { state, group, rebuild, bounds } = preview
const ray = (x, y, z, dx, dz, max = 0.6) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz), 0, max).intersectObject(group)[0]
const checkFaces = () => {
  group.updateMatrixWorld(true)
  for (const { code, x, z, side, back, front } of profiles) {
    const sign = front ? -1 : 1
    const inside = ray(x, 1.5, z + sign * 0.5, 0, -sign, 0.45)
    if (front) assert.equal(Boolean(ray(x, 1.5, z + 0.5, 0, -1, 0.45)), state[code].outside, code + ' depan')
    assert.equal(Boolean(inside), state[code].inside, code + ' dalam')
    if (inside) assert.ok(Math.abs(Math.abs(inside.point.z - z) - 0.162) < 1e-5, code)
    if (side) assert.equal(Boolean(ray(x + side * 0.5, 1.5, z, -side, 0)), state[code].outside, code + ' samping')
    if (back) assert.equal(Boolean(ray(x, 1.5, z - 0.5, 0, 1)), state[code].outside, code + ' belakang')
  }
  assert.deepEqual(snapshot(), before)
}
assert.equal(profiles.length, 16)
assert.deepEqual(state, recommended())
checkFaces()
for (const { code, side, back, front } of profiles) {
  for (const face of side || back || front ? ['inside', 'outside'] : ['inside']) {
    state[code][face] = !state[code][face]
    rebuild()
    checkFaces()
    state[code][face] = !state[code][face]
  }
}
for (const p of Object.values(state)) p.outside = p.inside = false
rebuild()
assert.equal(group.children.length, 0)
for (const p of Object.values(state)) p.outside = p.inside = true
rebuild()
checkFaces()
assert.ok(ray(-5, 0.07, COLUMN_GRID_Z[2], 1, 0))
for (const wall of walls) {
  for (const head of wall.userData.openingHeads ?? []) {
    const dx = head.alongZ ? 1 : 0, dz = 1 - dx
    const y = (head.openingTop + head.bottom) / 2
    for (const offset of [-0.4, 0, 0.4]) {
      const x = wall.position.x + head.x + offset * head.width * dz
      const z = wall.position.z + head.z + offset * head.width * dx
      assert.ok(!ray(x - dx * 0.3, y, z - dz * 0.3, dx, dz), wall.name)
    }
  }
}
for (const z of [-2.5, -4, -5.5]) assert.ok(!ray(HALL.left - 0.3, 1.4, z, 1, 0))
const walk = createWalkMap(walls, floors, columns, null, bounds)
const start = tourStops.find(stop => stop.id === 'middle-corridor').point
for (const stop of tourStops) assert.ok(walk.route(start, stop.point), stop.id)
for (const id of ['column-b3', 'finish-wall-left-rear', 'wall-back-2', 'upper-ring-beam-grid', 'foundation-a3']) {
  const part = modules.get(id)
  part.position.copy(part.userData.exploded)
  assert.ok(preview.update() && !group.visible)
  part.position.copy(part.userData.assembled)
  assert.ok(preview.update() && group.visible)
}
preview.update(false)
assert.equal(group.visible, false)
assert.deepEqual(snapshot(), before)
console.log('16 tiang dan 28 pilihan sisi lulus uji geometri, bukaan, jelajah dan pisah-susun.')
