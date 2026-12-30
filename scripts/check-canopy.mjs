import assert from 'node:assert/strict'
import './check-terrace.mjs'
import { Box3, Raycaster, Vector3 } from 'three'
import { createRoof } from '../src/building/createRoof.js'
import { BUILDING, SITE, TERRACE, HIP_ROOF, FACADE_GRID_X } from '../src/building/layout.js'
import { createFrontCanopy, createColumnComponents, createTerraceFrame } from '../src/building/createModule.js'
import { createElectricalInstallation } from '../src/building/createElectrical.js'

const canopy = createFrontCanopy()
const { group, setVariant, setSeparated } = canopy
const electrical = createElectricalInstallation(canopy.lighting)
const columns = createColumnComponents().filter(c => c.position.z === BUILDING.frontZ)
const center = mesh => new Box3().setFromObject(mesh, true).getCenter(new Vector3())
const origin = new Vector3()
function matches(prefix) {
  const meshes = []
  group.traverseVisible(m => { if (m.isMesh && m.name.startsWith(prefix)) meshes.push(m) })
  return meshes
}
assert.equal(group.userData.integrated, true)
const terrace = createTerraceFrame()
const members = type => terrace.filter(p => p.userData.componentType === type)
assert.deepEqual(members('column').map(p => p.position.x), [-1.5, 1.5])
assert.deepEqual(members('foundation').map(p => p.userData.gridCode), ['T1', 'T2'])
assert.deepEqual(members('foundationBeam').map(p => p.name), ['Sloof B1–T1', 'Sloof C1–T2', 'Sloof T1–T2'])
assert.equal(members('ringBeam').length, 3)
for (const p of members('column')) {
  assert.ok(members('foundation').some(b => b.position.x === p.position.x && b.position.z === p.position.z))
  assert.ok(columns.some(c => c.position.x === p.position.x))
}
const roof = createRoof()
group.updateMatrixWorld(true)
roof.updateMatrixWorld(true)
const deck = group.getObjectByName('Pelat dak beton teras')
const deckPart = deck.parent
assert.equal(deckPart.userData.layer, 'roof')
assert.ok(canopy.parts.includes(deckPart))
const bounds = new Box3().setFromObject(deck, true)
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' != ' + b)
close(bounds.min.x, -TERRACE.half)
close(bounds.max.x, TERRACE.half)
close(bounds.min.z, SITE.facadeZ)
close(bounds.max.z, TERRACE.front)
close(bounds.min.y, TERRACE.deckBaseY)
for (const beam of members('ringBeam')) {
  const box = new Box3().setFromObject(beam, true)
  close(box.max.y, bounds.min.y)
  close(beam.position.y, TERRACE.beamY)
  if (beam.position.x) close(box.min.z, BUILDING.frontZ + BUILDING.columnSize / 2)
}
const topAt = (z, x = 0) => new Raycaster(new Vector3(x, 8, z), new Vector3(0, -1, 0))
const fascia = []
roof.traverse(mesh => {
  if (mesh.name === 'Lis tepi atap' && mesh.position.z > HIP_ROOF.eaveFrontZ - TERRACE.trimWidth) {
    fascia.push(new Box3().setFromObject(mesh, true))
  }
})
assert.equal(fascia.length, TERRACE.trimBands.length)
const lowerEdge = fascia.sort((a, b) => a.min.y - b.min.y)[0]
close(lowerEdge.min.x, -HIP_ROOF.eaveHalfWidth)
close(lowerEdge.max.x, HIP_ROOF.eaveHalfWidth)
close(lowerEdge.min.y, TERRACE.eaveBottomY)
assert.ok(TERRACE.deckRearY > lowerEdge.min.y && lowerEdge.min.y > TERRACE.deckFrontY)
close(topAt(TERRACE.front - 0.000001).intersectObject(deck)[0].point.y, TERRACE.deckFrontY)
close(topAt(SITE.facadeZ + 0.000001).intersectObject(deck)[0].point.y, TERRACE.deckRearY)
for (const x of [-TERRACE.half + 0.01, -TERRACE.postX, 0, TERRACE.postX, TERRACE.half - 0.01]) {
  close(topAt(lowerEdge.min.z, x).intersectObject(deck)[0].point.y, lowerEdge.min.y)
  const ray = topAt(HIP_ROOF.eaveFrontZ - 0.1, x)
  close(ray.intersectObject(roof.children[0].children[0])[0].point.y,
    BUILDING.wallHeight + 0.1 * BUILDING.roofRise / HIP_ROOF.eaveHalfWidth)
}
assert.equal(topAt(TERRACE.postZ).intersectObject(roof).length, 0)
roof.setTerrace(false)
assert.ok(topAt(HIP_ROOF.eaveFrontZ - 0.1).intersectObject(roof).length)
roof.setTerrace(true)
setSeparated(true, [deckPart], true)
assert.deepEqual(canopy.parts.filter(p => !p.position.equals(origin)), [deckPart])
setSeparated(false, [deckPart], true)
assert.equal(matches('Difuser lampu').length, 2)
setSeparated(true, canopy.parts, true)
assert.ok(canopy.parts.every(p => p.position.length() > 0))
setSeparated(false, canopy.parts, true)
assert.ok(canopy.parts.every(p => p.position.equals(origin)))
setVariant('entrance')
electrical.setCanopyLighting(canopy.lighting)
assert.equal(canopy.parts.length, 29)
assert.deepEqual(matches('Tiang kanopi ').map(p => p.position.x), [-1.5, 1.5])
for (const wide of [false, true, false]) {
  setVariant(wide ? 'facade' : 'entrance')
  electrical.setCanopyLighting(canopy.lighting)
  group.updateMatrixWorld(true)
  const axes = wide ? FACADE_GRID_X : FACADE_GRID_X.slice(1, 3)
  const { parts } = canopy
  assert.equal(parts.length, wide ? 35 : 29)
  assert.equal(new Set(parts.map(p => p.name)).size, parts.length)
  const posts = matches('Tiang kanopi ')
  assert.equal(posts.length, 2)
  assert.deepEqual(posts.map(p => center(p).x), [axes[0], axes.at(-1)])
  assert.deepEqual(matches('Pelat sambungan ').map(m => center(m).x), axes)
  assert.equal(matches('Difuser lampu').length, 2)
  assert.equal(matches('Pipa turun talang').length, 1)
  assert.equal(matches('Dasar talang').length, 1)
  const width = wide ? 9 : 3
  assert.equal(matches('Penutup kanopi miring')[0].geometry.parameters.width, width)
  assert.equal(matches('Dasar talang')[0].geometry.parameters.width, width)
  assert.ok(matches('Difuser lampu').every(m => Math.abs(center(m).x) < width / 2))
  for (const { plans } of electrical.routeModes.values()) {
    const lightCircuit = plans.find(c => c.id === 'L2')
    for (const mount of canopy.lighting.mounts) {
      assert.ok(lightCircuit.segments.some(s => s.kind === 'exterior' && s.b[0] === mount.x))
    }
  }
  for (const post of posts) {
    const pos = center(post)
    assert.ok(pos.z > BUILDING.frontZ + 2.6)
    assert.ok(columns.some(c => c.position.x === pos.x))
    for (const prefix of ['Dudukan tiang kanopi', 'Poer kanopi', 'Pedestal kanopi', 'Pelat kepala']) {
      const bases = matches(prefix)
      assert.equal(bases.length, 2)
      assert.ok(bases.some(m => center(m).x === pos.x && center(m).z === pos.z))
    }
  }
  const panel = group.getObjectByName('Penutup kanopi miring')
  const vertices = panel.geometry.attributes.position
  const elevations = new Set()
  for (let i = 0; i < vertices.count; i++) elevations.add((vertices.getY(i) + vertices.getZ(i) * 0.1).toFixed(5))
  assert.equal(elevations.size, 2)
  const snapshot = () => {
    group.updateMatrixWorld(true)
    return matches('').map(mesh => mesh.matrixWorld.clone())
  }
  const before = snapshot()
  for (const part of parts) {
    assert.ok(part.children.length, part.name)
    setSeparated(true, [part], true)
    assert.deepEqual(parts.filter(p => !p.position.equals(origin)), [part])
    setSeparated(false, [part], true)
  }
  setSeparated(true, parts, true)
  assert.ok(parts.every(p => p.position.length() > 0))
  setSeparated(false, parts, true)
  assert.deepEqual(snapshot(), before)
}
setVariant('none')
assert.equal(group.visible, false)
assert.equal(canopy.parts.length, 0)
setVariant('entrance')
electrical.setCanopyLighting(canopy.lighting)
assert.equal(matches('Tiang kanopi ').length, 2)
assert.equal(matches('Difuser lampu').length, 2)
console.log('Teras dan kanopi OK. Pertemuan atap, sumbu, poer, sloof, lampu dan pisah-susun.')
