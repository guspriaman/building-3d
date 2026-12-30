import assert from 'node:assert/strict'
import { MODULES, ENSUITE, wallFaceOffset } from '../src/building/layout.js'
import { createBuildingModule, createWallComponents } from '../src/building/createModule.js'
import { setFurnitureVisible, furnitureRoomIds, furnitureItems, fit, footprint, obstacles, overlaps, place, pose, readLayout,
  rotateTo, writeLayout } from '../src/building/furniture-layout.js'
import { createWalkMap } from '../src/building/walk-layout.js'

const floors = MODULES.map(createBuildingModule)
const walls = createWallComponents()
const items = furnitureItems(floors)
const poses = () => items.map(item => pose(item.part))
const defaults = poses()
const storage = new Map()
const local = { getItem: key => storage.get(key), setItem: (k, v) => storage.set(k, v) }
assert.equal(new Set(items.map(i => i.key)).size, 27)
assert.deepEqual(furnitureRoomIds.map(id => items.filter(i => i.room.id === id).length), [6, 5, 4, 5, 7])
for (const item of items) {
  const { room, part, initial, key } = item
  const rect = footprint(item)
  const group = items.filter(i => i.room === room && i !== item)
  assert.ok(!group.some(other => overlaps(rect, footprint(other))), key)
  assert.ok(!obstacles(room, walls).some(o => overlaps(rect, o)), key)
  const y = part.position.y
  for (const degrees of [0, 37, 90, 180, 225, 270, 359]) {
    for (const x of [-8, 8]) for (const z of [-8, 8]) {
      const p = rotateTo(item, degrees, [x, z])
      const r = footprint(item, p)
      assert.ok(Math.abs(r.x) + r.halfX <= room.width / 2 - wallFaceOffset, key)
      assert.ok(Math.abs(r.z) + r.halfZ <= room.depth / 2 - wallFaceOffset, key)
      if (room.id === furnitureRoomIds[0]) {
        assert.ok(r.x - r.halfX + room.position[0] >= ENSUITE.right + wallFaceOffset ||
          r.z - r.halfZ + room.position[2] >= ENSUITE.front + wallFaceOffset, key)
      }
    }
  }
  place(part, fit(item, [0, 0.8, initial[2]]))
  place(part, rotateTo(item, 37))
  assert.notDeepEqual(pose(part), initial)
  if (!part.userData.television) assert.equal(part.position.y, y)
  for (const other of group) assert.deepEqual(pose(other.part), other.initial)
  const saved = poses()
  writeLayout(items, local)
  place(part, initial)
  assert.deepEqual(poses(), defaults)
  readLayout(items, local)
  assert.deepEqual(poses(), saved)
  const floor = part.parent
  const start = floor.position.clone()
  floor.position.addScalar(4)
  floor.updateMatrixWorld(true)
  floor.position.copy(start)
  floor.updateMatrixWorld(true)
  assert.deepEqual(poses(), saved)
  place(part, initial)
}
// Susunan yang dibuat sebelum penambahan ruang tamu dan ruang makan tetap berlaku.
const bedrooms = items.filter(i => i.room.type.startsWith('bedroom'))
const bed = bedrooms[0]
place(bed.part, [-0.10, 1.1, 0])
writeLayout(bedrooms, local)
const oldLayout = poses()
place(bed.part, bed.initial)
readLayout(items, local)
assert.deepEqual(poses(), oldLayout)
const tv = items.find(i => i.television)
const stand = items.find(i => i.tvStand)
const elevation = tv.part.position.y
place(stand.part, [-2, 0, Math.PI / 2])
assert.deepEqual(pose(tv.part), tv.initial)
assert.equal(tv.part.position.y, stand.part.position.y)
place(tv.part, pose(stand.part))
assert.equal(tv.part.position.y, elevation)
assert.ok(!overlaps(footprint(tv), footprint(stand)))
const table = items.find(i => i.radius)
assert.equal(footprint(table, rotateTo(table, 45)).halfX, table.radius)
assert.ok(overlaps(footprint(table), { x: 0, z: 0.8, w: 0.3, d: 0.3, angle: 0 }))
assert.equal(obstacles(tv.room, walls).filter(o => o.name === 'kaki tiang').length, 8)
writeLayout(items, local)
const updated = poses()
readLayout(items, local)
assert.deepEqual(poses(), updated)
assert.deepEqual(pose(bed.part), oldLayout[0])
assert.equal(tv.part.position.y, elevation)
place(bed.part, rotateTo(bed, -45, [0, 0.85]))
const map = createWalkMap([], [bed.part.parent], [])
const { x, z } = bed.part.parent.position
assert.ok(map.blocked(x, z + 0.85))
assert.ok(!map.blocked(x - 1.05, z + 1.9))
const positions = poses()
const otherParts = floors.flatMap(f => f.children).filter(child => !items.some(i => i.part === child))
const visibility = otherParts.map(p => p.visible)
for (const visible of [false, true]) {
  setFurnitureVisible(floors, visible)
  assert.ok(items.every(({ part }) => part.visible === visible))
  assert.deepEqual(otherParts.map(p => p.visible), visibility)
  assert.deepEqual(poses(), positions)
  assert.equal(createWalkMap([], [bed.part.parent], []).blocked(x, z + 0.85), visible)
}
storage.clear()
const oldKey = 'rumah-9x14:perabot-kamar:v1'
const legacy = JSON.stringify({ ['middle-right-bedroom/' + bed.part.name]: [0.1, 1.1, -0.2] })
storage.set(oldKey, legacy)
readLayout(items, local)
assert.deepEqual(pose(bed.part), [-0.1, 1.1, 0.2])
writeLayout(items, local)
readLayout(items, local)
assert.deepEqual(pose(bed.part), [-0.1, 1.1, 0.2])
assert.equal(storage.get(oldKey), legacy)
storage.clear()
readLayout(items, local)
assert.deepEqual(poses(), defaults)
console.log('27 perabot lulus uji perpindahan mandiri, rotasi, batas ruang, simpan dan muat, pisah-susun, sembunyi dan tampil, serta jelajah.')
