import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { BUILDING, DINING_EXIT, ENSUITE, MODULES } from '../src/building/layout.js'
import {
  createFoundationComponents, createFoundationBeamComponent, createUpperRingBeamComponent, createEnsuiteFrame, createBuildingModule, createColumnComponents, createWallComponents, createWallFinishComponents,
} from '../src/building/createModule.js'
import { createElectricalInstallation } from '../src/building/createElectrical.js'
import { createWalkMap, roomAt, tourStops } from '../src/building/walk-layout.js'
import { getDrawingData } from '../src/drawings/model-data.js'
import { guideSections } from '../src/guide/catalog.js'
import { renderGuidePage } from '../src/guide/render.js'
import { createDrawingSheets } from '../src/drawings/building-sheets.js'

const walls = createWallComponents()
const finishes = createWallFinishComponents(walls)
const floors = MODULES.map(createBuildingModule)
const columns = createColumnComponents()
const master = floors.find(floor => floor.userData.moduleId === 'middle-left-bedroom')
const { ceilings, fixtures } = createElectricalInstallation(null, walls)
const box = object => new Box3().setFromObject(object, true)
const frame = createEnsuiteFrame()
const parts = [...frame, ...walls, ...finishes, ...floors, ...columns]
const partitions = parts.filter(p => p.userData.moduleId.endsWith('-ensuite'))
assert.equal(partitions.length, 4)
assert.equal(floors.length, 7)
for (const [id, x, width, depth] of [
  ['middle-left-bedroom', -2.5, 4, 5], ['middle-right-bedroom', 3, 3, 5],
  ['rear-right-bedroom', 3, 3, 4], ['rear-dining', -2.5, 4, 4],
  ['middle-corridor', 0.5, 2, 5], ['rear-center', 0.5, 2, 4],
]) {
  const room = MODULES.find(m => m.id === id)
  assert.deepEqual([room.position[0], room.width, room.depth], [x, width, depth])
}
assert.equal(ENSUITE.left, -BUILDING.width / 2)
assert.equal(MODULES.reduce((area, m) => area + m.width * m.depth, 0), BUILDING.width * BUILDING.depth)
assert.equal(columns.length, 16)
assert.equal(ceilings.children.length, 8)
assert.equal(fixtures.children.filter(o => o.userData.deviceType === 'light').length, 9)
assert.ok(fixtures.getObjectByName('Sakelar luar kamar mandi').position.x > ENSUITE.right)
for (const outlet of fixtures.children.filter(o => o.userData.deviceType === 'outlet')) {
  assert.notEqual(roomAt(outlet.position.x, outlet.position.z), 'ensuite')
}
const bathTiles = master.getObjectByName('Keramik kamar mandi')
for (const group of [...parts, ceilings]) group.updateMatrixWorld(true)
const down = new Vector3(0, -1, 0)
const ray = new Raycaster(new Vector3(ENSUITE.centerX + 0.08, 5, ENSUITE.centerZ + 0.08), down)
assert.deepEqual(ray.intersectObjects(ceilings.children).map(hit => hit.object.name).filter((v, i, a) => a.indexOf(v) === i),
  ['Plafon kamar mandi dalam'])
const floorHits = ray.intersectObjects([...bathTiles.children, ...master.children.filter(part => part.isMesh)])
assert.ok(Math.abs(floorHits[0].point.y - BUILDING.floorThickness - BUILDING.floorTileThickness) < 1e-6)
assert.ok(!floorHits.some(hit => hit.object.parent === master && hit.object.geometry.parameters.height === BUILDING.floorTileThickness))

const core = frame.map(group => box(group))
assert.equal(frame.length, 12)
assert.equal(new Set(frame.map(p => p.userData.moduleId)).size, frame.length)
const grid = createFoundationBeamComponent()
const ring = createUpperRingBeamComponent()
const fixed = [...createFoundationComponents(), ...walls, ...finishes, ...floors, ...columns, ceilings, grid, ring]
grid.updateMatrixWorld(true)
ring.updateMatrixWorld(true)
const touch = (a, b) => a.clone().expandByScalar(1e-5).intersectsBox(b)
const frameBox = id => box(frame.find(p => p.userData.moduleId === id))
const pad = frameBox('km-poer')
const support = frameBox('km-pedestal')
const post = frameBox('km-K2')
for (const shape of [pad, support]) {
  for (const axis of ['x', 'z']) {
    assert.ok(Math.abs(shape.getCenter(new Vector3())[axis] - post.getCenter(new Vector3())[axis]) < 1e-6)
  }
}
assert.ok(touch(pad, support))
for (const axis of ['x', 'z']) assert.ok(touch(support, frameBox('km-foundationBeam-' + axis)))
for (const layer of [grid, ring]) {
  const beams = frame.filter(p => p.userData.componentType === layer.userData.componentType)
  assert.equal(beams.length, 2)
  assert.ok(touch(box(beams[0]), box(beams[1])))
  for (const beam of beams) assert.ok(layer.children.some(mesh => touch(box(mesh), box(beam))), beam.name)
  for (const post of frame.filter(p => p.userData.moduleId.startsWith('km-K'))) {
    assert.ok([...layer.children, ...beams].some(mesh => touch(box(mesh), box(post))), post.name)
  }
}
for (const post of frame.filter(p => p.userData.moduleId.startsWith('km-P06'))) {
  assert.ok(touch(box(post), box(frame.find(p => p.userData.componentType === 'lintel'))))
  assert.ok(touch(box(post), box(frame.find(p => p.userData.moduleId === 'km-foundationBeam-z'))))
}
for (const [i, root] of frame.entries()) {
  const shape = core[i].clone().expandByScalar(-1e-5)
  for (const other of frame.slice(i + 1)) assert.ok(!shape.intersectsBox(box(other)), root.name + ' / ' + other.name)
  for (const group of fixed) group.traverse(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry') return
    assert.ok(!shape.intersectsBox(box(mesh)), root.name + ' / ' + group.name + ' / ' + mesh.name)
  })
}
for (const p of frame) p.position.add(p.userData.detailOffset)
for (const part of frame) for (const other of frame) {
  if (part !== other) assert.ok(!box(part).intersectsBox(box(other)), part.name + ' / ' + other.name)
}
for (const p of frame) p.position.copy(p.userData.assembled)
const map = createWalkMap(walls, floors, columns)
const sideWall = walls.find(w => w.userData.moduleId === DINING_EXIT.id)
const sideLeaf = sideWall.userData.passages[0].leaves[0]
const sideYard = tourStops.find(stop => stop.id === 'halaman-samping')
const dining = tourStops.find(stop => stop.id === 'rear-dining')
assert.equal(roomAt(...sideYard.point), sideYard.id)
for (const [from, to] of [[dining, sideYard], [sideYard, dining]]) {
  const path = map.route(from.point, to.point)
  assert.ok(path?.doors.includes(sideLeaf), 'Akses P07 dari ' + from.id)
}
assert.ok(map.blocked(DINING_EXIT.x, DINING_EXIT.z))
sideLeaf.rotation.y = sideLeaf.userData.opening.openAngle
sideLeaf.updateWorldMatrix(true, true)
assert.ok(box(sideLeaf.children[0]).min.x < DINING_EXIT.x - 0.85)
assert.ok(!map.blocked(DINING_EXIT.x, DINING_EXIT.z))
sideLeaf.rotation.y = 0
sideLeaf.updateWorldMatrix(true, true)
const bath = tourStops.find(stop => stop.id === 'ensuite')
assert.equal(roomAt(...bath.point), bath.id)
for (const stop of tourStops.filter(stop => stop !== bath)) {
  for (const [from, to] of [[stop, bath], [bath, stop]]) {
    const route = map.route(from.point, to.point)
    assert.ok(route, from.id + ' → ' + to.id)
    assert.ok(route.doors.some(door => door.name === 'pintu kamar mandi'))
    if (stop.id === 'rear-dining') assert.ok(route.doors.some(door => door.name === 'pintu kamar utama'))
  }
}
for (const wall of walls) {
  for (const door of wall.userData.passages ?? []) {
    for (const leaf of door.leaves) {
      for (let step = 0; step <= 20; step++) {
        leaf.rotation.y = leaf.userData.opening.openAngle * step / 20
        leaf.updateWorldMatrix(true, true)
        const sweep = box(leaf.children[0])
        for (const piece of master.userData.furniture) assert.ok(!sweep.intersectsBox(box(piece)), leaf.name + ' / ' + piece.name)
      }
      leaf.rotation.y = 0
    }
  }
}
for (const mode of ['wallFinish', 'walls', 'all', 'assembled']) {
  for (const part of parts) {
    const { componentType, assembled, exploded } = part.userData
    const separate = mode === 'all' || mode === componentType || (mode === 'walls' && componentType.startsWith('wall'))
    part.position.copy(separate ? exploded : assembled)
    part.updateMatrixWorld(true)
  }
  if (mode === 'assembled') {
    frame.forEach((p, i) => assert.ok(box(p).equals(core[i])))
    continue
  }
  if (mode === 'all') for (const p of frame) for (const q of parts) {
    if (p !== q) assert.ok(!box(p).intersectsBox(box(q)), p.name + ' / ' + q.name)
  }
  for (const p of partitions.filter(part => part.position.equals(part.userData.exploded))) {
    const bounds = box(p)
    for (const q of parts) if (p !== q) assert.ok(!bounds.intersectsBox(box(q)), mode + ' / ' + p.name + ' / ' + q.name)
  }
}
const data = getDrawingData()
assert.equal(data.bathPosts.length, 5)
assert.equal(data.bathLintel.length, 1)
assert.equal(data.bathSloof.length, 2)
assert.equal(data.bathFootings.length, 2)
assert.equal(data.footings.filter(b => b.max[0] - b.min[0] > 0.9).length, 19)
assert.equal(new Set(data.openings.map(o => o.code)).size, data.openings.length)
for (const code of ['P03', 'P04', 'P05', 'P06']) {
  const door = data.openings.find(o => o.code === code)
  assert.equal(door.width, 0.90)
  assert.equal(door.openingTop, 2.25)
  assert.equal(door.y, door.openingTop)
  assert.equal(door.leaves.length, 1)
  assert.ok(Math.abs(door.clearWidth - 0.80) < 1e-6)
  const wall = walls.find(w => w.userData.moduleId === door.id)
  const { assembly } = wall.userData.passages[0]
  assert.ok(box(assembly).max.y <= door.openingTop + 1e-6, code)
  assert.ok(wall.userData.wallFinishPanels.some(panel =>
    Math.abs(panel.y - panel.height / 2 - door.openingTop) < 1e-6 &&
    Math.abs((door.alongZ ? panel.depth : panel.width) - door.width) < 1e-6 &&
    Math.abs(panel.x - assembly.position.x) < 1e-6 && Math.abs(panel.z - assembly.position.z) < 1e-6
  ), 'Dinding di atas ' + code)
}
assert.deepEqual(data.openings.filter(o => o.kind === 'vent').map(o => o.code).sort(), ['V01', 'V02', 'V03', 'V04', 'V05'])
for (const o of data.openings.filter(o => o.kind === 'vent' && o.alongZ)) {
  assert.equal(o.x, o.code === 'V04' ? -4.5 : 4.5)
  assert.equal(o.z, 5.5)
  assert.ok(Math.abs(o.width - 3.8625) < 1e-6)
}
const entrance = data.openings.find(o => o.code === 'P01')
const vent = data.openings.find(o => o.code === 'V02')
assert.equal(entrance.x, 0)
assert.ok(Math.abs(entrance.width - 1.708) < 1e-6)
assert.equal(entrance.openingTop, 2.5)
assert.equal(vent.width, entrance.width)
assert.equal(vent.x, entrance.x)
assert.ok(Math.abs(vent.openingTop - vent.bottom - 0.30) < 1e-6)
assert.ok(Math.abs(vent.bottom - entrance.openingTop - 0.30) < 1e-6)
const frontLeaves = walls.find(w => w.userData.moduleId === entrance.id).userData.passages[0].leaves
assert.equal(frontLeaves.length, 2)
for (const leaf of frontLeaves) {
  const plank = leaf.children[0].children[0]
  assert.ok(Math.abs(plank.geometry.parameters.width - 0.80) < 1e-6)
}
assert.equal(frontLeaves[0].userData.opening.openAngle, -frontLeaves[1].userData.opening.openAngle)
const sideDoor = data.openings.find(o => o.code === 'P07')
assert.equal(sideDoor.id, DINING_EXIT.id)
assert.equal(sideDoor.x, -BUILDING.width / 2)
assert.equal(sideDoor.width, 1)
assert.equal(sideDoor.openingTop, 2.25)
assert.ok(Math.abs(sideDoor.z - sideDoor.width / 2 - BUILDING.backZ - BUILDING.columnSize / 2 - 0.25) < 1e-6)
for (const code of ['J03', 'J04', 'J05', 'J06', 'J07']) {
  const opening = data.openings.find(o => o.code === code)
  assert.ok(Math.abs(opening.bottom - 2.60) < 1e-6, code)
  assert.ok(Math.abs(opening.openingTop - 3.10) < 1e-6, code)
}
const sideWindow = data.openings.find(o => o.code === 'J06')
assert.ok(sideWindow.id === sideDoor.id && sideWindow.bottom > sideDoor.openingTop)
const passage = new Box3(new Vector3(sideDoor.x - 0.15, 0.16, sideDoor.z - 0.49),
  new Vector3(sideDoor.x + 0.15, 2.24, sideDoor.z + 0.49))
for (const { min, max } of [...data.wallCores, ...data.wallFinishes, ...data.columns]) {
  assert.ok(!passage.intersectsBox(new Box3(new Vector3(...min), new Vector3(...max))), 'Bukaan P07 terhalang')
}
const window = data.openings.find(o => o.code === 'J07')
assert.equal(window.x, ENSUITE.left)
assert.ok(window.z + window.width / 2 < ENSUITE.front)
const sheets = createDrawingSheets()
assert.equal(sheets.at(-1).id, 'A-04')
const guide = id => renderGuidePage('<!-- guide-page -->', guideSections.find(section => section.id === id))
const gridPlan = guide('kolom-ring-balok')
assert.ok(gridPlan.includes('4 + 2 + 3 m'))
assert.equal(gridPlan.match(/data-grid=/g).length, 16)
for (const column of columns) {
  const code = column.userData.moduleId.slice(-2).toUpperCase()
  const { x, z } = column.position
  const coords = [x * 40, (z - BUILDING.backZ) * 40].join(' ')
  assert.ok(gridPlan.includes(`data-grid="${code}" transform="translate(${coords})"`), code)
}
for (const [id, label, x, z] of [
  ['middle-left-bedroom', 'Kamar 1 (utama)', -2.5, 0.5],
  ['middle-right-bedroom', 'Kamar 2', 3, 0.5],
  ['rear-dining', 'Ruang makan', -2.5, -4],
  ['rear-right-bedroom', 'Kamar 3', 3, -4],
]) {
  const room = MODULES.find(m => m.id === id)
  assert.deepEqual(room.position, [x, 0, z])
  assert.equal(room.planName, label)
  assert.equal(roomAt(x, z), id)
  assert.equal(tourStops.find(stop => stop.id === id).label, room.name)
  for (const page of [gridPlan, guide('denah-lantai'), guide('pondasi-sloof')]) {
    const part = page.split(`data-room="${id}"`)[1].split('</g>')[0]
    assert.ok(part.includes(`translate(${x * 40} ${(z - BUILDING.backZ) * 40})`) && part.includes('>' + label + '<'), id)
  }
  const area = sheets[0].elements.find(e => e.value === label && e.x < 225)
  assert.equal(area.x, 144 + x * 10)
  assert.ok(Math.abs(area.y - (53 + (z - BUILDING.backZ) * 10)) < 12)
  if (z === 0.5) assert.equal(sheets[2].elements.find(e => e.value === label).x, 145 + x * 1000 / 75)
}
console.log('Kamar mandi dalam lulus uji lantai, plafon, listrik, pintu, jelajah, pisah-susun dan gambar.')
