import assert from 'node:assert/strict'
import { Group, MeshStandardMaterial } from 'three'
import { MODULES } from '../src/building/layout.js'
import { isolateStructure } from '../src/building/structure-view.js'
import { createRoof } from '../src/building/createRoof.js'
import { createPlumbing } from '../src/building/createPlumbing.js'
import {
  createBuildingModule, createColumnComponents, createFoundationComponents, createFoundationBeamComponent,
  createUpperRingBeamComponent, createWallComponents, createWallFinishComponents, createEnsuiteFrame,
  createLightSteelRoofFrameComponent, createFrontCanopy, createWindowShades, createTerraceFrame, addWindowFoundationGuides,
} from '../src/building/createModule.js'

const columns = createColumnComponents()
const foundations = createFoundationComponents()
const walls = createWallComponents()
const guides = addWindowFoundationGuides(walls, foundations)
guides[0].visible = true
const frame = [...createTerraceFrame(), ...columns, ...foundations, createUpperRingBeamComponent(),
  createFoundationBeamComponent(), ...createEnsuiteFrame()]
const floors = MODULES.map(createBuildingModule)
const hidden = [...createWindowShades(), ...walls, ...createWallFinishComponents(walls), ...floors, createRoof(),
  createLightSteelRoofFrameComponent(), ...createPlumbing(), createFrontCanopy().group]
const modules = [...frame, ...hidden]
const context = [new Group(), new Group()]
const targets = new Map(modules.map(p => [p.userData.moduleId, p.userData.assembled.clone()]))
const groups = [
  ['base', ['foundation']],
  ['sloof', ['foundationBeam']],
  ['column', ['column']],
  ['beam', ['ringBeam', 'lintel']],
]
const colors = Object.fromEntries(groups.map(([key]) => [key, new MeshStandardMaterial()]))
columns[0].position.x += 1
targets.set(columns[0].userData.moduleId, columns[0].userData.exploded.clone())
context[0].visible = walls[0].visible = floors[0].userData.furniture[0].visible = false
const snapshot = () => [...modules, ...context].flatMap(p => {
  const values = []
  p.traverse(o => values.push([o.visible, o.position.toArray(), o.material?.uuid, targets.get(o.userData.moduleId)?.toArray()]))
  return values
})
const before = snapshot()
for (let i = 0; i < 2; i++) {
  const view = isolateStructure(modules, context, targets, colors)
  assert.ok(view.bounds.min.y < -0.5 && view.bounds.max.y >= 4)
  assert.ok([...hidden, ...context, ...guides].every(p => !p.visible))
  for (const p of frame) {
    assert.ok(p.visible && p.position.equals(p.userData.assembled), p.name)
    assert.ok(targets.get(p.userData.moduleId).equals(p.position))
    p.traverseVisible(m => { if (m.isMesh) assert.ok(Object.values(colors).includes(m.material)) })
  }
  // Toggle only one group per step, visiting all 16 combinations.
  let previous = 15
  for (let n = 1; n <= 16; n++) {
    const step = n % 16
    const mask = 15 ^ step ^ (step >> 1)
    const changed = Math.log2(previous ^ mask)
    view.setVisible(groups[changed][0], Boolean(mask & (1 << changed)))
    for (const p of frame) {
      const index = groups.findIndex(([, types]) => types.includes(p.userData.componentType))
      assert.ok(index >= 0)
      assert.equal(p.visible, Boolean(mask & (1 << index)), p.name)
      assert.equal(p.children[0].material, colors[groups[index][0]])
    }
    assert.ok([...hidden, ...context, ...guides].every(p => !p.visible))
    previous = mask
  }
  view.setVisible('base', false)
  view.setVisible('beam', false)
  view.restore()
  assert.deepEqual(snapshot(), before)
}
console.log('16 kombinasi struktur utama, teras dan kamar mandi lulus uji. Posisi, warna dan visibilitas kembali seperti semula.')
