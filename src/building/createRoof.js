import * as THREE from 'three'

import { BUILDING, HIP_ROOF } from './layout.js'
import { roofMaterial } from './materials.js'

function createRoofMesh(vertices, indices, name) {
  const indexed = new THREE.BufferGeometry()
  indexed.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices), 3))
  indexed.setIndex(indices)
  const geometry = indexed.toNonIndexed()
  geometry.computeVertexNormals()

  const mesh = new THREE.Mesh(geometry, roofMaterial)
  mesh.name = name
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function createRoof() {
  const { eaveHalfWidth, eaveBackZ, eaveFrontZ, ridgeBackZ, ridgeFrontZ } = HIP_ROOF
  const hipRoof = createRoofMesh([
    -eaveHalfWidth, 0, eaveBackZ,
    eaveHalfWidth, 0, eaveBackZ,
    eaveHalfWidth, 0, eaveFrontZ,
    -eaveHalfWidth, 0, eaveFrontZ,
    0, BUILDING.roofRise, ridgeBackZ,
    0, BUILDING.roofRise, ridgeFrontZ,
  ], [
    0, 4, 1,
    1, 4, 5, 1, 5, 2,
    2, 5, 3,
    3, 5, 4, 3, 4, 0,
  ], 'Penutup atap limasan empat sisi dengan bubungan pendek')

  const roofGroup = new THREE.Group()
  roofGroup.name = 'Atap limasan dengan bubungan pendek'
  roofGroup.position.set(0, BUILDING.wallHeight, 0)
  roofGroup.userData = {
    moduleId: 'roof',
    label: 'Atap limasan empat sisi',
    componentType: 'roof',
    assembled: new THREE.Vector3(0, BUILDING.wallHeight, 0),
    exploded: new THREE.Vector3(0, BUILDING.wallHeight + 6, 0),
    isBuildingModule: true,
    roofZones: {
      hipRoofZRange: [BUILDING.backZ, BUILDING.frontZ],
      hipEaveHeight: BUILDING.wallHeight,
      ridgeZRange: [ridgeBackZ, ridgeFrontZ],
    },
  }
  roofGroup.add(hipRoof)

  return roofGroup
}
