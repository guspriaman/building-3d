import assert from 'node:assert/strict'
import { Box3, Vector3, Raycaster } from 'three'
import { createBuildingModule, createFrontCanopy, createFrontSite, createWindowShades, createTerraceFrame, createColumnComponents,
  createWallComponents, createWallFinishComponents, createLightSteelRoofFrameComponent } from '../src/building/createModule.js'
import { createElectricalInstallation } from '../src/building/createElectrical.js'
import { createRoof } from '../src/building/createRoof.js'
import { createColumnFinishes } from '../src/building/column-finishes.js'
import { walkingFloor } from '../src/building/walk-layout.js'
import { floorTileMaterial, floorTileAlternateMaterial, floorGroutMaterial } from '../src/building/materials.js'
import { MODULES, SITE, TERRACE, BUILDING, pavingY } from '../src/building/layout.js'
import { createTerraceTransition } from '../src/building/terrace-transition.js'

const canopy = createFrontCanopy()
const frame = createTerraceFrame()
const shades = createWindowShades()
const roof = createRoof()
const steel = createLightSteelRoofFrameComponent()
const walls = createWallComponents()
createElectricalInstallation(canopy.lighting, walls)
const parts = [...frame, ...canopy.parts, ...shades, roof, steel]
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' != ' + b)
const down = (root, x, z) => new Raycaster(new Vector3(x, 6, z), new Vector3(0, -1, 0)).intersectObject(root)[0]
const { facadeZ, footingTop, roadZ, roadY, terraceY } = SITE
const deck = createFrontSite()
for (const root of [canopy.group, deck, ...frame]) root.updateMatrixWorld(true)
const slab = deck.getObjectByName('Lantai beton cor bawah kanopi')
// Check the same joint edges on both sides of the door, including the threshold.
const living = createBuildingModule(MODULES.find(room => room.id === 'front-open'))
const facade = walls.find(w => w.userData.moduleId === 'wall-front-facade')
living.updateMatrixWorld(true)
facade.updateMatrixWorld(true)
const entry = facade.userData.passages[0].assembly
const tileMaterials = [floorTileMaterial, floorTileAlternateMaterial]
const surfaceAt = (root, x, z) => {
  const ray = new Raycaster(new Vector3(x, terraceY + 0.005, z), new Vector3(0, -1, 0))
  const hit = ray.intersectObject(root).find(({ object }) => {
    const materials = [].concat(object.material)
    return materials.some(m => tileMaterials.includes(m) || m === floorGroutMaterial)
  })
  assert.ok(hit, 'Permukaan lantai hilang di ' + [x, z])
  return hit
}
for (const seam of [-1.5, -0.5, 0.5, 1.5]) {
  const stations = [[living, BUILDING.frontZ - 0.4], [slab, facadeZ + 0.4], [slab, TERRACE.front - 0.1]]
  if (Math.abs(seam) < 0.8) stations.push([entry, BUILDING.frontZ + 0.05])
  for (const [root, z] of stations) {
    const jointY = root === living ? BUILDING.floorThickness : terraceY - 0.002
    for (const offset of [-0.009, 0, 0.009]) close(surfaceAt(root, seam + offset, z).point.y, jointY)
    for (const offset of [-0.011, 0.011]) close(surfaceAt(root, seam + offset, z).point.y, terraceY)
  }
}
for (const z of [9, 10, 11]) close(surfaceAt(slab, 0, z).point.y, terraceY - 0.002)
const inside = surfaceAt(living, 0, BUILDING.frontZ - 0.4).object.material
const outside = surfaceAt(slab, 0, facadeZ + 0.4).object.material
assert.ok(tileMaterials.includes(inside) && tileMaterials.includes(outside))
assert.notEqual(inside, outside)
assert.equal(surfaceAt(entry, 0, BUILDING.frontZ + 0.05).object.material, outside)
assert.equal(surfaceAt(slab, 0, facadeZ + 1.4).object.material, inside)
const canopySlab = canopy.group.getObjectByName('Pelat dak beton teras')
const roofBounds = new Box3().setFromObject(canopySlab, true)
const paving = deck.children.filter(part => part.userData.paving === 'andesite')
assert.equal(paving.length, 3)
close(terraceY, BUILDING.floorThickness + BUILDING.floorTileThickness)
close(terraceY, walkingFloor(0, BUILDING.frontZ))
close(roadZ - TERRACE.front, 1.65)
const half = BUILDING.width / 2
for (const [panel, left, right, back, front] of [
  [paving[0], -half, roofBounds.min.x, facadeZ, TERRACE.front],
  [paving[1], roofBounds.max.x, half, facadeZ, TERRACE.front],
  [paving[2], -half, half, TERRACE.front, roadZ],
]) {
  assert.notEqual(panel.material, slab.material)
  const bounds = new Box3().setFromObject(panel, true)
  close(bounds.min.x, left)
  close(bounds.max.x, right)
  close(bounds.min.z, back)
  close(bounds.max.z, front)
  for (const x of [left + 0.13, (left + right) / 2 + 0.12, right - 0.14]) {
    const z = back + 0.31
    close(down(panel, x, z).point.y, pavingY(z - facadeZ))
    close(walkingFloor(x, z), pavingY(z - facadeZ))
    assert.ok(pavingY(z - facadeZ) < terraceY)
  }
}
for (const x of [-4.2, 0.12, 4.2]) close(down(paving[2], x, roadZ - 1e-6).point.y, roadY)
for (const joined of [true, false, true]) {
  deck.setTerrace(joined)
  const bounds = new Box3().setFromObject(slab, true)
  for (const axis of ['x', 'z']) {
    close(bounds.min[axis], roofBounds.min[axis])
    close(bounds.max[axis], roofBounds.max[axis])
  }
  for (const z of [facadeZ + 0.01, TERRACE.postZ, TERRACE.front - 0.001]) {
    close(down(slab, 0, z).point.y, terraceY)
    close(walkingFloor(0, z), terraceY)
  }
  for (const sign of [-1, 1]) {
    const x = sign * TERRACE.postX
    assert.equal(Boolean(down(slab, x, TERRACE.postZ)), !joined)
    assert.equal(down(slab, x, facadeZ + 0.05), undefined)
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      const r = TERRACE.apronBaseWidth / 2
      close(down(slab, x + dx * r, TERRACE.postZ + dz * r).point.y, terraceY)
    }
  }
}
canopy.group.traverse(part => {
  assert.doesNotMatch(part.name, /talang|hujan|bak kontrol|pipa turun/i)
  assert.ok(!part.userData.rain && part.userData.layer !== 'drain')
})
for (const root of frame.filter(p => p.userData.componentType === 'foundationBeam')) {
  const mesh = root.children[0]
  const axis = mesh.userData.sloof.axis
  const direction = axis === 'x' ? new Vector3(0, 0, -1) : new Vector3(-1, 0, 0)
  const ray = (offset, y) => {
    const start = root.position.clone().addScaledVector(direction, -1)
    start[axis] += offset
    start.y = y
    return new Raycaster(start, direction).intersectObject(mesh).length
  }
  assert.ok(ray(0, footingTop - 0.04))
  for (const sign of [-1, 1]) {
    const u = sign * (mesh.userData.sloof.span / 2 - 0.35)
    assert.ok(ray(u, footingTop + 0.04))
    assert.equal(ray(u, footingTop - 0.04), 0)
  }
}
const modules = [canopy.group, ...createColumnComponents(), ...walls, ...createWallFinishComponents(walls)]
const skin = createColumnFinishes(new Map(modules.map(p => [p.userData.moduleId, p])))
skin.group.updateMatrixWorld(true)
for (const sign of [-1, 1]) {
  const hit = y => new Raycaster(new Vector3(sign * 2.4, y, facadeZ + 1), new Vector3(0, 0, -1), 0, 1).intersectObject(skin.group)
  assert.ok(hit(3.4).length)
  assert.equal(hit(3.25).length, 0)
  const casing = canopy.group.getObjectByName('Pelapis batu dan kayu T' + (sign < 0 ? 1 : 2))
  for (const mesh of casing.children.slice(0, 4)) {
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < 0) close(mesh.position.y + pos.getY(i), SITE.terraceY)
    }
  }
}

// Test every individual selection against both assembled and separated neighbours.
const destination = p => p.userData.exploded ?? p.userData.canopyOffset
const assembled = p => p.userData.assembled ?? new Vector3()
const boxes = (p, position) => {
  p.position.copy(position)
  p.updateWorldMatrix(true, true)
  const result = []
  p.traverse(node => {
    if (node.isMesh && !node.isLineSegments2) result.push(new Box3().setFromObject(node, true))
  })
  return result
}
const home = parts.map(p => boxes(p, assembled(p)))
const away = parts.map(p => boxes(p, destination(p)))
for (const [i, separated] of away.entries()) {
  for (const [j, installed] of home.entries()) {
    if (i === j) continue
    for (const a of separated) for (const b of [...installed, ...away[j]]) {
      const overlap = a.clone().intersect(b).getSize(new Vector3())
      assert.ok(Math.min(...overlap.toArray()) < 1e-5, parts[i].name + ' / ' + parts[j].name)
    }
  }
}
const transition = createTerraceTransition()
const original = canopySlab.material
transition.start(parts, assembled)
transition.update(0.1)
assert.ok(parts.every(p => p.position.equals(destination(p))))
transition.update(0.11)
assert.ok(parts.every(p => p.position.equals(assembled(p))))
transition.finish()
assert.equal(canopySlab.material, original)
close(roof.position.y, BUILDING.wallHeight)
