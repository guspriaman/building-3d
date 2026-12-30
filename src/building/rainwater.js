import * as THREE from 'three'
import { whitePlasterMaterial } from './materials.js'
import { addBox } from './geometry.js'

export function addCanopyGutter(group, drain, width, projection, outletX, postZ, coverY, postRadius, pipeBottom) {
  const material = new THREE.MeshStandardMaterial({ color: '#485157', roughness: 0.49, metalness: 0.28 })
  const depth = 0.15
  const wall = 0.012
  const height = 0.095
  const floorY = coverY - height - 0.027
  const fall = 0.05 / width
  const centerZ = projection - depth / 2

  for (const [name, partHeight, partDepth, y, z] of [
    ['Dasar talang kanopi', wall, depth, floorY, centerZ],
    ['Bibir luar talang kanopi', height, wall, floorY + height / 2, projection - wall / 2],
    ['Bibir dalam talang kanopi', height, wall, floorY + height / 2, projection - depth + wall / 2],
  ]) {
    const part = addBox(group, { width, height: partHeight, depth: partDepth, y, z, material })
    part.name = name
    const vertices = part.geometry.getAttribute('position')
    for (let index = 0; index < vertices.count; index += 1) {
      vertices.setY(index, vertices.getY(index) - fall * vertices.getX(index))
    }
    vertices.needsUpdate = true
    part.geometry.computeVertexNormals()
  }

  for (const x of [-width / 2 + wall / 2, width / 2 - wall / 2]) {
    const cap = addBox(group, { width: wall, height, depth, x, y: floorY + height / 2 - fall * x, z: centerZ, material })
    cap.name = 'Tutup ujung talang kanopi'
  }

  const pipeTop = floorY - fall * outletX
  const pipeZ = centerZ
  const endY = pipeTop
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, endY - pipeBottom, 20), whitePlasterMaterial)
  pipe.name = 'Pipa turun talang di tiang depan kanan'
  pipe.position.set(outletX, (endY + pipeBottom) / 2, pipeZ)
  pipe.castShadow = pipe.receiveShadow = true
  drain.add(pipe)

  for (const y of [pipeBottom + 0.68, pipeTop - 0.52]) {
    const support = addBox(drain, {
      width: 0.07, depth: pipeZ - postZ - postRadius, x: outletX, z: (pipeZ + postZ + postRadius) / 2,
      height: 0.035, y, material: whitePlasterMaterial,
    })
    support.name = 'Pengikat pipa talang ke tiang'
  }
}
