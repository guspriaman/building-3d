import assert from 'node:assert/strict'
import { Box3, Line3, Raycaster, Vector3 } from 'three'
import { createElectricalInstallation } from '../src/building/createElectrical.js'
import { BUILDING, HIP_ROOF } from '../src/building/layout.js'
import {
  createTerraceFrame, createEnsuiteFrame, createColumnComponents, createFrontCanopy, createLightSteelRoofFrameComponent,
  createUpperRingBeamComponent, createWallComponents,
} from '../src/building/createModule.js'

// These dimensions and tolerances are for the schematic meshes only.
const radius = 0.012
const axes = ['x', 'y', 'z']
const bounds = ({ a, b }, axis) => [Math.min(a[axis], b[axis]), Math.max(a[axis], b[axis])]
const gap = (a, b) => Math.max(0, a[0] - b[1], b[0] - a[1])
const canopy = createFrontCanopy()
const electrical = createElectricalInstallation(canopy.lighting, createWallComponents())
const { crossings } = electrical
const frameParts = [...createTerraceFrame(), ...createEnsuiteFrame(), ...createColumnComponents(), createUpperRingBeamComponent()].flatMap((group) => {
  group.updateMatrixWorld(true)
  return group.children.map((part) => ({ box: new Box3().setFromObject(part), name: group.name, terrace: group.userData.terrace }))
})

const steelFrame = createLightSteelRoofFrameComponent()
const steel = []
for (const { name, geometry } of steelFrame.children) {
  if (!/(bubungan|kuda-kuda|kaso anak|jalur reng|ikatan angin)/i.test(name)) continue
  const start = geometry.getAttribute('instanceStart')
  const end = geometry.getAttribute('instanceEnd')
  for (let i = 0; i < start.count; i += 1) {
    steel.push(new Line3(new Vector3().fromBufferAttribute(start, i).add(steelFrame.position),
      new Vector3().fromBufferAttribute(end, i).add(steelFrame.position)))
  }
}

for (const variant of ['terrace', 'entrance', 'facade']) {
  canopy.setVariant(variant)
  electrical.setCanopyLighting(canopy.lighting)
  checkCircuits()
}

function checkCircuits() {
  const concrete = frameParts.filter(part => !part.terrace || canopy.group.userData.integrated)
  canopy.group.updateMatrixWorld(true)
  const canopyParts = []
  canopy.group.traverseVisible((part) => {
    if (part.isMesh && !part.parent.userData.deviceType) canopyParts.push(part)
  })

  assert.equal(electrical.lightingSwitches.size, 8)
  assert.ok(electrical.circuits.some(({ segments }) => segments.some(({ kind }) => kind === 'concealed')))
  assert.ok(electrical.surfaceCircuits.every(({ segments }) => segments.every(({ kind }) => kind !== 'concealed')))
  for (const [mode, circuits] of [['Surface', electrical.surfaceCircuits], ['Concealed option', electrical.circuits]]) {
    console.log(mode)
    assert.deepEqual(circuits.map(({ id, points }) => [id, points.length]), [['L1', 16], ['L2', 3], ['S1', 4], ['S2', 4], ['S3', 3]])
    for (const [index, circuit] of circuits.entries()) {
      const key = (point) => point.join(',')
      const reached = new Set([key(circuit.segments[0].a)])
      const unvisited = new Set(circuit.segments)
      while (unvisited.size) {
        const reachable = [...unvisited].filter(({ a, b }) => reached.has(key(a)) || reached.has(key(b)))
        assert.ok(reachable.length, `${circuit.id} has a disconnected segment`)
        for (const segment of reachable) {
          reached.add(key(segment.a))
          reached.add(key(segment.b))
          unvisited.delete(segment)
        }
      }

      for (const segment of circuit.segments) {
        const { a, b, label, kind } = segment
        assert.equal(a.filter((value, axis) => value !== b[axis]).length, 1)
        for (const { box, name } of concrete) {
          const intersection = axes.every((axis, i) => gap(bounds(segment, i), [box.min[axis], box.max[axis]]) < radius)
          assert.ok(!intersection, `${circuit.id} ${label} touches ${name}`)
        }
        for (const [x, y, z] of [a, b]) {
          const inward = Math.min(HIP_ROOF.eaveHalfWidth - Math.abs(x), z - HIP_ROOF.eaveBackZ, HIP_ROOF.eaveFrontZ - z)
          if (inward < 0) continue
          const roofY = BUILDING.wallHeight + BUILDING.roofRise * inward / HIP_ROOF.eaveHalfWidth
          assert.ok(y + radius < roofY, `${circuit.id} ${label} touches the roof covering`)
        }
        const start = new Vector3(...a)
        const end = new Vector3(...b)
        const length = start.distanceTo(end)
        const steps = Math.ceil(length / 0.014)
        const sample = new Vector3()
        const nearest = new Vector3()
        for (const line of steel) {
          for (let step = 0; step <= steps; step += 1) {
            sample.lerpVectors(start, end, step / steps)
            assert.ok(sample.distanceTo(line.closestPointToPoint(sample, true, nearest)) >= 0.028,
              `${circuit.id} ${label} touches a schematic roof member`)
          }
        }
        if (kind === 'exterior') {
          for (const [from, to] of [[start, end], [end, start]]) {
            const ray = new Raycaster(from, to.clone().sub(from).normalize(), 0.000001, length - 0.000001)
            assert.equal(ray.intersectObjects(canopyParts, false).length, 0, `${label} crosses the canopy meshes`)
          }
        }
        for (const other of circuits.slice(index + 1)) {
          for (const path of other.segments) {
            const distance = Math.hypot(...axes.map((_, i) => gap(bounds(segment, i), bounds(path, i))))
            assert.ok(distance >= radius * 2, `${circuit.id} ${label} touches ${other.id} ${path.label}`)
          }
        }
      }
      for (const { at, label } of circuit.boxes) {
        const half = [0.0395, 0.0235, 0.0395]
        for (const { box, name } of concrete) {
          const intersects = axes.every((axis, i) => gap([at[i] - half[i], at[i] + half[i]], [box.min[axis], box.max[axis]]) === 0)
          assert.ok(!intersects, `${circuit.id} ${label} touches ${name}`)
        }
        for (const other of circuits.filter(({ id }) => id !== circuit.id)) {
          for (const path of other.segments) {
            const intersection = half.every((size, i) => gap([at[i] - size, at[i] + size], bounds(path, i)) < radius)
            assert.ok(!intersection, `${circuit.id} ${label} overlaps ${other.id} ${path.label}`)
          }
        }
      }
      console.log(`${circuit.id}  ${circuit.points.length} points · ${circuit.length.toFixed(2)} m modelled conduit`)
    }
  }
  console.log(`${crossings.length} projected crossings at different heights. Model geometry checks passed.`)
}
