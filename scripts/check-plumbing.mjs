import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { createPlumbing } from '../src/building/createPlumbing.js'
import { networks, plumbingPlan, ports, floorSleeves, wallSleeves } from '../src/building/plumbing-plan.js'
import { createEnsuiteFrame, createBuildingModule, createWallComponents, createWallFinishComponents, createColumnComponents,
  createFoundationComponents, createFoundationBeamComponent } from '../src/building/createModule.js'
import { MODULES, ENSUITE } from '../src/building/layout.js'

const pipes = createPlumbing()
const plan = plumbingPlan()
const beam = createFoundationBeamComponent()
const frame = createEnsuiteFrame()
const foundations = createFoundationComponents()
const columns = createColumnComponents()
const walls = createWallComponents()
const finishes = createWallFinishComponents(walls)
const floors = MODULES.map(createBuildingModule)
const master = floors.find(part => part.userData.moduleId === 'middle-left-bedroom')
const tiles = master.getObjectByName('Keramik kamar mandi')
for (const root of [...foundations, beam, ...columns, ...walls, ...finishes, master, ...pipes]) root.updateMatrixWorld(true)
const bounds = mesh => new Box3().setFromObject(mesh, true)
for (const root of frame) root.updateMatrixWorld(true)
const structural = [...frame, ...foundations, beam, ...columns].flatMap(root => root.children.map(mesh =>
  [mesh.name || root.name, bounds(mesh)]))
const panels = [...walls, ...finishes, master, tiles].flatMap(root => root.children
  .filter(mesh => mesh.isMesh && !mesh.isInstancedMesh && mesh.geometry.type === 'BoxGeometry')
  .map(mesh => [root.name, bounds(mesh)]))
const boxGap = (a, b) => Math.hypot(...['x', 'y', 'z'].map(axis =>
  Math.max(0, a.min[axis] - b.max[axis], b.min[axis] - a.max[axis])))
const shapes = root => root.children.filter(m => !m.userData.flow).map(m => [m.name, bounds(m)])
assert.equal(foundations.length, 16)
const k2 = frame.filter(p => p.userData.componentType === 'foundation')
assert.equal(k2.length, 2)
assert.equal(foundations.length + k2.filter(p => p.userData.gridCode === 'K2').length, 17)
const k2Boxes = k2.map(p => bounds(p.children[0]))
assert.equal(columns.length, 16)
assert.equal(pipes.length, networks.length)
assert.equal(floorSleeves.length, 3)
assert.equal(wallSleeves.length, 2)
for (const [i, root] of pipes.entries()) {
  const id = root.userData.network
  const segments = plan[id]
  const joined = new Set(segments[0].points.map(p => p.join()))
  for (const path of segments.slice(1)) {
    assert(path.points.some(p => joined.has(p.join())), path.name + ' terputus')
    for (const p of path.points) joined.add(p.join())
  }
  for (const key of { supply: ['cistern', 'tap', 'shower'], grey: ['basin', 'grate'], soil: ['wc'] }[id]) {
    assert(joined.has(ports[key].join()), key)
    const names = { cistern: 'Kloset duduk', wc: 'Kloset duduk', basin: 'Wastafel dan cermin',
      tap: 'Wastafel dan cermin', shower: 'Pancuran dan pengatur air' }
    const fixture = key === 'grate' ? tiles.children.filter(m => m.position.y > 0) : master.getObjectByName(names[key]).children
    assert(fixture.some(m => bounds(m).expandByScalar(0.001).containsPoint(new Vector3(...ports[key]))), key)
  }
  if (id !== 'supply') {
    assert(segments.find(s => s.cleanout))
    const exit = segments.at(-2).points.at(-1)
    assert(exit[0] < ENSUITE.left && exit[1] < -0.13)
    for (const { points } of segments) {
      for (let j = 1; j < points.length; j++) {
        const [x, y, z] = points[j - 1], [u, v, w] = points[j]
        const run = Math.hypot(u - x, w - z)
        if (!run || (j <= 3 && id === 'grey' && points.length > 5)) continue // Sifon
        assert((y - v) / run >= (id === 'grey' ? 0.022 : 0.02) - 1e-8, id + ' terbalik')
      }
    }
  }
  let clearance = Infinity
  let k2Gap = Infinity
  for (const [name, box] of shapes(root)) {
    for (const base of k2Boxes) k2Gap = Math.min(k2Gap, boxGap(box, base))
    for (const [item, structure] of structural) {
      const gap = boxGap(box, structure)
      assert(gap > 0, name + ' menyentuh ' + item)
      clearance = Math.min(clearance, gap)
    }
    for (const [item, panel] of panels) {
      assert(!box.clone().expandByScalar(-1e-5).intersectsBox(panel), name + ' memotong ' + item)
    }
    for (const other of pipes.slice(i + 1)) {
      for (const [item, part] of shapes(other)) assert(!box.intersectsBox(part), name + ' / ' + item)
    }
  }
  console.log(root.name, '· Jarak minimum kotak pembatas ke struktur', Math.floor(clearance * 1000), 'mm · ke poer dan pedestal K2', Math.floor(k2Gap * 1000), 'mm')
}
const parts = [...frame, ...pipes, ...foundations, beam, ...columns, ...walls, ...finishes, ...floors]
const initial = pipes.map(bounds)
for (const mode of ['exploded', 'assembled']) {
  for (const part of parts) part.position.copy(part.userData[mode])
  for (const [i, root] of pipes.entries()) {
    if (mode === 'assembled') assert(bounds(root).equals(initial[i]))
    else for (const other of parts) {
      if (other !== root) assert(!bounds(root).intersectsBox(bounds(other)), root.name + ' / ' + other.name)
    }
  }
}
console.log('Jalur, penetrasi, struktur dan pisah-susun lulus uji geometri.')
