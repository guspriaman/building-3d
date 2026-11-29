import * as THREE from 'three'

import { BUILDING } from './layout.js'
import { roofMaterial } from './materials.js'

function createRoofMesh(vertices, indices, name) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices), 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  const mesh = new THREE.Mesh(geometry, roofMaterial)
  mesh.name = name
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function createRoof() {
  const sideOverhang = 0.65
  const frontOverhang = 0.65
  const hipRearOverhang = 0.65
  const rearRoofLength = 3.5
  const halfWidth = BUILDING.width / 2 + sideOverhang
  const masterBackZ = -3
  const mainBackZ = masterBackZ - hipRearOverhang
  const mainFrontZ = BUILDING.frontZ + frontOverhang
  const apexZ = (mainBackZ + mainFrontZ) / 2
  const roofHeight = 2.35
  const rearBackZ = masterBackZ - rearRoofLength
  const rearFrontY = -0.5
  const rearBackY = -0.8

  // Limasan utama tetap pada elevasi 4 m dan memiliki overstek belakang 65 cm.
  const hipRoof = createRoofMesh([
    -halfWidth, 0, mainBackZ,
    halfWidth, 0, mainBackZ,
    halfWidth, 0, mainFrontZ,
    -halfWidth, 0, mainFrontZ,
    0, roofHeight, apexZ,
  ], [
    0, 1, 4,
    1, 2, 4,
    2, 3, 4,
    3, 0, 4,
  ], 'Penutup atap limasan utama sampai kamar master')

  // Atap belakang terpisah 50 cm di bawah limasan dan turun lagi 30 cm.
  const rearShedRoof = createRoofMesh([
    -halfWidth, rearFrontY, masterBackZ,
    halfWidth, rearFrontY, masterBackZ,
    halfWidth, rearBackY, rearBackZ,
    -halfWidth, rearBackY, rearBackZ,
  ], [
    0, 1, 2,
    0, 2, 3,
  ], 'Penutup atap miring kamar belakang menuju dapur')

  const roofGroup = new THREE.Group()
  roofGroup.name = 'Sistem atap limasan dan atap miring belakang'
  roofGroup.position.set(0, BUILDING.wallHeight, 0)
  roofGroup.userData = {
    moduleId: 'roof',
    label: 'Atap limasan utama + atap miring kamar belakang',
    componentType: 'roof',
    assembled: new THREE.Vector3(0, BUILDING.wallHeight, 0),
    exploded: new THREE.Vector3(0, BUILDING.wallHeight + 6, 0),
    isBuildingModule: true,
    roofZones: {
      hipRoofZRange: [-3, BUILDING.frontZ],
      rearShedRoofZRange: [BUILDING.backZ, -3],
      hipEaveHeight: 4,
      rearSurfaceHeights: [3.2, 3.5],
      verticalLevelDifference: 0.5,
      rearRoofLength,
      rearSlopeDirection: 'menuju dapur / Z negatif',
    },
  }
  roofGroup.add(hipRoof, rearShedRoof)

  return roofGroup
}
