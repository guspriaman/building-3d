import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { BUILDING } from '../src/building/layout.js'
import {
  createColumnComponents, createFrontCanopy, createFrontSite, createWindowShades,
  createUpperRingBeamComponent, createWallComponents, createWallFinishComponents,
} from '../src/building/createModule.js'

const walls = createWallComponents()
const finishes = createWallFinishComponents(walls)
const columns = createColumnComponents()
const ring = createUpperRingBeamComponent()
const site = createFrontSite()
const canopy = createFrontCanopy()
const shades = createWindowShades()
const facade = walls.find(p => p.userData.moduleId === 'wall-front-facade')
const frontFinish = finishes.find(p => p.userData.moduleId === 'finish-wall-front-facade')
const close = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-5, value + ' vs ' + expected)
facade.updateMatrixWorld(true)
frontFinish.updateMatrixWorld(true)
for (const [code, x, count, spacing] of [['V01', -3, 5, 0.2625], ['V02', 0, 5, 0.2395], ['V03', 3, 5, 0.2625]]) {
  const row = facade.children.find(p => p.userData.code === code)
  const blocks = row.children.filter(p => p.name.startsWith('Roster '))
  assert.equal(blocks.length, count)
  const opening = facade.userData.openingHeads.find(h => h.x === x && h.kind !== 'vent')
  close(new Box3().setFromObject(blocks[0], true).min.x, opening.x - opening.width / 2)
  close(new Box3().setFromObject(blocks.at(-1), true).max.x, opening.x + opening.width / 2)
  close(row.userData.spacing, spacing)
  close(row.position.x, x)
  close(row.position.y, 2.95)
  close(blocks[0].position.x + blocks.at(-1).position.x, 0)
  for (const [i, block] of blocks.entries()) {
    const bounds = new Box3().setFromObject(block, true)
    const size = bounds.getSize(new Vector3())
    close(size.x, 0.15)
    close(size.y, 0.30)
    assert.equal(block.material.color.getHex(), 0x101113)
    if (i) {
      close(block.position.x - blocks[i - 1].position.x - size.x, spacing)
      const gap = bounds.getCenter(new Vector3())
      gap.x -= (size.x + spacing) / 2
      gap.z += 0.4
      assert.ok(new Raycaster(gap, new Vector3(0, 0, -1), 0, 0.8).intersectObject(frontFinish).length)
    }
    const from = bounds.getCenter(new Vector3())
    from.z += 0.4
    const ray = new Raycaster(from, new Vector3(0, 0, -1), 0, 0.8)
    assert.equal(ray.intersectObjects([facade, frontFinish]).length, 0, block.name + ' harus tembus')
    ray.ray.origin.x += 0.069
    assert.ok(ray.intersectObject(block).length > 0, block.name + ' harus punya bingkai')
  }
}
for (const [side, sign, code] of [['left', -1, 'V04'], ['right', 1, 'V05']]) {
  const id = 'wall-' + side + '-front'
  const wall = walls.find(p => p.userData.moduleId === id)
  const finish = finishes.find(p => p.userData.moduleId === 'finish-' + id)
  wall.updateMatrixWorld(true)
  finish.updateMatrixWorld(true)
  const row = wall.children.find(p => p.userData.code === code)
  assert.equal(row.children.length, 10)
  close(row.userData.spacing, 0.2625)
  const box = new Box3().setFromObject(row, true)
  close(box.min.y, 2.80)
  close(box.max.y, 3.10)
  close(box.min.z, 3.56875)
  close(box.max.z, 7.43125)
  for (let i = -4.5; i <= 4.5; i++) {
    const from = new Vector3(sign * 5, 2.95, 5.5 + i * 0.4125)
    const ray = new Raycaster(from, new Vector3(-sign, 0, 0), 0, 1)
    assert.equal(ray.intersectObjects([wall, finish]).length, 0, code + ' harus tembus')
    ray.ray.origin.z += 0.069
    assert.ok(ray.intersectObject(row).length, code + ' harus punya bingkai')
    if (i < 4.5) {
      ray.ray.origin.z = from.z + 0.4125 / 2
      assert.ok(ray.intersectObject(finish).length, code + ' harus diplester di sela roster')
    }
  }
}
assert.equal(shades.length, 2)
const leaves = facade.userData.openingLeaves.filter(p => p.name.startsWith('jendela depan'))
assert.equal(leaves.length, 6)
for (const frame of new Set(leaves.map(leaf => leaf.parent))) {
  assert.ok(new Box3().setFromObject(frame, true).min.y < 0.50, 'Ambang depan tetap terpasang')
}
for (const [i, leaf] of leaves.entries()) {
  const { axis, openAngle, frontCenter } = leaf.userData.opening
  const middle = i % 3 === 1
  assert.equal(frontCenter, middle)
  assert.equal(axis, middle ? 'x' : 'y')
  close(openAngle * 180 / Math.PI, [-75, -35, 75][i % 3])
  if (!middle) continue
  const hinge = leaf.getWorldPosition(new Vector3())
  const sash = leaf.children[0]
  const closed = new Box3().setFromObject(sash, true)
  close(hinge.y, closed.max.y)
  close(hinge.x, closed.getCenter(new Vector3()).x)
  const bottom = new Vector3(hinge.x, closed.min.y, closed.max.z)
  const local = leaf.worldToLocal(bottom.clone())
  leaf.rotation[axis] = openAngle
  const opened = leaf.localToWorld(local.clone())
  close(leaf.getWorldPosition(new Vector3()).distanceTo(hinge), 0)
  close(opened.x, bottom.x)
  assert.ok(opened.z > bottom.z && opened.y > bottom.y)
  leaf.rotation[axis] = 0
  close(leaf.localToWorld(local).distanceTo(bottom), 0)
}
for (const [i, shade] of shades.entries()) {
  shade.updateMatrixWorld(true)
  const box = new Box3().setFromObject(shade.children[0], true)
  close(box.getCenter(new Vector3()).x, i ? 3 : -3)
  close(box.min.y, 3.19)
  close(box.max.y, 3.315)
  const vents = facade.children.find(p => p.userData.code === (i ? 'V03' : 'V01'))
  const roster = new Box3().setFromObject(vents, true)
  close(box.min.y - roster.max.y, 0.09)
  for (const part of facade.children.filter(p => p.children.some(child => child.userData.opening))) {
    assert.ok(new Box3().setFromObject(part, true).max.y < roster.min.y)
  }
  close(box.max.x - box.min.x, 2.2)
  close(box.max.z - box.min.z, 0.75)
  assert.ok(!shade.userData.assembled.equals(shade.userData.exploded))
  for (const leaf of leaves) {
    for (const fraction of [0, 0.25, 0.5, 0.75, 1, 0]) {
      const { axis, openAngle } = leaf.userData.opening
      leaf.rotation[axis] = openAngle * fraction
      assert.ok(!box.intersectsBox(new Box3().setFromObject(leaf, true)))
    }
  }
}
// Check each actual exterior frame and its cap, including the frosted bathroom panel.
const sideWindowTop = 3.10
const ventRows = walls.flatMap(wall => wall.children.filter(p => /^V0[1-5]$/.test(p.userData.code)))
assert.equal(ventRows.length, 5)
for (const row of ventRows) {
  const bounds = new Box3().setFromObject(row, true)
  close(bounds.min.y, 2.80)
  close(bounds.max.y, sideWindowTop)
}
const sideFrames = new Set()
for (const wall of walls) {
  wall.updateMatrixWorld(true)
  for (const leaf of wall.userData.openingLeaves ?? []) {
    if (leaf.name.startsWith('jendela tinggi')) sideFrames.add(leaf.parent)
  }
}
assert.equal(sideFrames.size, 5)
for (const frame of sideFrames) {
  const bounds = new Box3().setFromObject(frame, true)
  close(bounds.min.y, sideWindowTop - 0.50)
  close(bounds.max.y, sideWindowTop)
  close(new Box3().setFromObject(frame.children.at(-1), true).max.y, sideWindowTop)
  const jamb = new Box3().setFromObject(frame.children[0], true)
  close(jamb.max.y, sideWindowTop)
  close(jamb.min.y, sideWindowTop - 0.50)
}
const modules = new Map([...columns, ...walls, ...finishes, ring].map(part => [part.userData.moduleId, part]))
const { createColumnFinishes, profileKey, readProfiles, saveProfiles, profiles } =
  await import('../src/building/column-finishes.js')

const storage = new Map([
  ['rumah-9x14:fasad-b1-c1', 'raised'],
  [profileKey, JSON.stringify({ A3: { outside: true }, C2: { inside: false } })],
])
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
})
const original = []
for (const root of [...columns, ring, site, canopy.group]) {
  root.traverse(mesh => {
    if (!mesh.isMesh) return
    mesh.updateMatrix()
    original.push([mesh, mesh.matrix.clone(), mesh.geometry, mesh.geometry.attributes.position.array.slice()])
  })
}
const { group, state, rebuild, update } = createColumnFinishes(modules)
assert.equal(state.B1.outside, false)
assert.equal(state.C1.outside, false)
assert.equal(state.A3.outside, true)
assert.equal(state.C2.inside, false)
const front = profiles.filter(p => p.front)
assert.deepEqual(front.map(p => p.code), ['A1', 'B1', 'C1', 'D1'])
for (const variant of ['terrace', 'entrance', 'facade']) {
  canopy.setVariant(variant)
  for (const [i, p] of front.entries()) {
    state[p.code].outside = (i % 2 === 0) === (variant === 'entrance')
    state[p.code].inside = !state[p.code].outside
  }
  rebuild()
  assert.ok(saveProfiles(state))
  assert.deepEqual(readProfiles(), state)
  group.updateMatrixWorld(true)
  for (const sign of [-1, 1]) {
    const hit = (x, y) => new Raycaster(new Vector3(x, y, BUILDING.frontZ + sign * 0.5),
      new Vector3(0, 0, -sign), 0, 0.45).intersectObject(group)[0]
    for (const p of front) {
      const flush = state[p.code][sign === 1 ? 'outside' : 'inside']
      for (const dx of p.side ? [-p.side * 0.3] : [-0.3, 0.3]) {
        for (const y of [0.16, 1.5, 3.85]) {
          const face = hit(p.x, y)
          const wall = hit(p.x + dx, y)
          assert.equal(!!face, flush, p.code)
          assert.equal(!!wall, flush, p.code)
          if (flush) assert.ok(Math.abs(face.point.z - wall.point.z) < 1e-6)
        }
      }
    }
    for (const x of [-3, 0, 3]) for (const y of [1.5, 2.95]) assert.ok(!hit(x, y))
  }
  for (const [mesh, matrix, geometry, positions] of original) {
    mesh.updateMatrix()
    assert.deepEqual(mesh.matrix, matrix)
    assert.equal(mesh.geometry, geometry)
    assert.deepEqual(mesh.geometry.attributes.position.array, positions)
  }
}
for (const id of ['finish-wall-front-facade', 'wall-front-facade', 'column-b1', 'column-c1']) {
  const part = modules.get(id)
  part.position.copy(part.userData.exploded)
  assert.ok(update() && !group.visible)
  part.position.copy(part.userData.assembled)
  assert.ok(update() && group.visible)
}
console.log('Fasad OK. 15 roster depan dan 20 roster samping sejajar pada elevasi yang sama, dua kanopi cor, dua engsel atas di tengah, empat daun samping, tiang dan teras.')
