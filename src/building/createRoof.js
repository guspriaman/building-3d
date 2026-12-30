import * as THREE from 'three'

import { BUILDING, HIP_ROOF, TERRACE } from './layout.js'
import { addEaveTrim } from './eave-trim.js'
import { roofMaterial } from './materials.js'

function createRoofMesh(vertices, indices, name) {
  const indexed = new THREE.BufferGeometry()
  indexed.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices), 3))
  indexed.setIndex(indices)
  const geometry = indexed.toNonIndexed()
  geometry.computeVertexNormals()
  const positions = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const textureScale = roofMaterial.userData.repeatMeters
  const uv = []
  for (let i = 0; i < positions.count; i += 1) {
    const fallsAlongX = Math.abs(normals.getX(i)) > Math.abs(normals.getZ(i))
    const u = fallsAlongX ? positions.getZ(i) : positions.getX(i)
    const v = fallsAlongX ? positions.getX(i) : positions.getZ(i)
    uv.push(u / textureScale, v / textureScale)
  }
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))

  const mesh = new THREE.Mesh(geometry, roofMaterial)
  mesh.name = name
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

const roofTrim = new THREE.MeshStandardMaterial({ color: '#484d53', metalness: 0.24, roughness: 0.47 })

function addRoofDetail(parent, from, to, size, label) {
  const start = new THREE.Vector3(...from)
  const span = new THREE.Vector3(...to).sub(start)
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, span.length(), size * 0.72), roofTrim)
  mesh.name = label
  mesh.position.copy(start).addScaledVector(span, 0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), span.normalize())
  mesh.receiveShadow = true
  parent.add(mesh)
}

function addSheetDetails(group, integrated) {
  const { eaveHalfWidth: half, eaveBackZ: back, eaveFrontZ: front, ridgeBackZ, ridgeFrontZ } = HIP_ROOF
  const rise = BUILDING.roofRise
  addRoofDetail(group, [0, rise + 0.035, ridgeBackZ], [0, rise + 0.035, ridgeFrontZ], 0.115, 'Nok bubungan')
  for (const x of [-half, half]) {
    const t = TERRACE.trimWidth
    if (integrated) addEaveTrim(group, x - Math.sign(x) * t / 2, (back + front) / 2, t, front - back - 2 * t, 0)
    else addRoofDetail(group, [x, -0.034, back], [x, -0.034, front], 0.105, 'Lis tepi atap')
    for (const [z, ridge] of [[back, ridgeBackZ], [front, ridgeFrontZ]]) {
      addRoofDetail(group, [x, 0.028, z], [0, rise + 0.033, ridge], 0.09, 'Penutup jurai')
    }
    for (let z = back + 0.49; z < front - 0.24; z += 0.51) {
      const distance = Math.min(half, z - back, front - z)
      addRoofDetail(group, [x, 0.012, z], [x - Math.sign(x) * (distance - 0.045), rise * (distance - 0.045) / half + 0.012, z],
        0.015, 'Sambungan lembaran atap')
    }
  }
  for (const [z, toward] of [[back, 1], [front, -1]]) {
    if (integrated) {
      const t = TERRACE.trimWidth
      addEaveTrim(group, 0, z + toward * t / 2, half * 2, t, 0)
    } else addRoofDetail(group, [-half, -0.034, z], [half, -0.034, z], 0.105, 'Lis tepi atap')
    for (let x = -half + 0.49; x < half - 0.24; x += 0.51) {
      const distance = half - Math.abs(x) - 0.045
      addRoofDetail(group, [x, 0.012, z], [x, rise * distance / half + 0.012, z + toward * distance],
        0.015, 'Sambungan lembaran atap')
    }
  }
}

function createRoofSkin(integrated) {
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
  ], 'Penutup atap limasan empat sisi dengan bubungan memanjang')

  const skin = new THREE.Group()
  skin.add(hipRoof)
  addSheetDetails(skin, integrated)
  return skin
}

export function createRoof() {
  const { ridgeBackZ, ridgeFrontZ } = HIP_ROOF
  const roofGroup = new THREE.Group()
  roofGroup.name = 'Atap limasan dengan bubungan memanjang'
  roofGroup.position.set(0, BUILDING.wallHeight, 0)
  roofGroup.userData = {
    moduleId: 'roof',
    label: 'Atap limasan empat sisi',
    componentType: 'roof',
    assembled: new THREE.Vector3(0, BUILDING.wallHeight, 0),
    exploded: new THREE.Vector3(0, BUILDING.wallHeight + 9, 0),
    isBuildingModule: true,
    roofZones: {
      hipRoofZRange: [BUILDING.backZ, BUILDING.frontZ],
      hipEaveHeight: BUILDING.wallHeight,
      ridgeZRange: [ridgeBackZ, ridgeFrontZ],
    },
  }
  const joined = createRoofSkin(true)
  const plain = createRoofSkin(false)
  roofGroup.setTerrace = enabled => {
    roofGroup.clear()
    roofGroup.add(enabled ? joined : plain)
    roofGroup.name = roofGroup.userData.label = enabled ? 'Atap limasan rumah utama' : 'Atap limasan empat sisi'
  }
  roofGroup.setTerrace(true)

  return roofGroup
}
