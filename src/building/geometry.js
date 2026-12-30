import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { doorHardwareMaterial, glassMaterial, mapBoxSurface } from './materials.js'

export function addBox(group, { width, height, depth, x = 0, y = 0, z = 0, material, radius = 0 }) {
  const geometry = radius
    ? new RoundedBoxGeometry(width, height, depth, 3, radius)
    : new THREE.BoxGeometry(width, height, depth)
  if (!radius) mapBoxSurface(geometry, material, width, height, depth)
  const mesh = new THREE.Mesh(geometry, material)

  mesh.position.set(x, y, z)
  mesh.castShadow = material !== glassMaterial
  mesh.receiveShadow = true
  group.add(mesh)

  return mesh
}

function getExplodedPosition(position, distance) {
  const [x, y, z] = position
  const length = Math.hypot(x, z)

  if (length < 0.01) return [0, y, distance]

  return [x + (x / length) * distance, y, z + (z / length) * distance]
}

export function createComponent({ id, label, componentType, position, explodeDistance = 5 }) {
  const group = new THREE.Group()
  const exploded = getExplodedPosition(position, explodeDistance)

  group.name = label
  group.position.fromArray(position)
  group.userData = {
    moduleId: id,
    label,
    componentType,
    assembled: new THREE.Vector3(...position),
    exploded: new THREE.Vector3(...exploded),
    isBuildingModule: true,
  }

  return group
}


export function addHardware(group, geometry, x, y, z, material = doorHardwareMaterial) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  group.add(mesh)
  return mesh
}
