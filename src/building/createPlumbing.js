import * as THREE from 'three'
import { ENSUITE as bath } from './layout.js'
import { finishY, floorSleeves, wallSleeves, networks, plumbingPlan } from './plumbing-plan.js'

const up = new THREE.Vector3(0, 1, 0)
const east = new THREE.Vector3(1, 0, 0)
const metal = new THREE.MeshStandardMaterial({ color: '#566570', metalness: 0.6, roughness: 0.35 })
const brass = new THREE.MeshStandardMaterial({ color: '#db9a47', metalness: 0.5 })
const handle = new THREE.MeshStandardMaterial({ color: '#103974' })

export function createPlumbing() {
  const plan = plumbingPlan()
  return networks.map(({ id, title, color, size }, index) => {
    const group = new THREE.Group()
    const origin = new THREE.Vector3(bath.centerX, 0, bath.centerZ)
    const label = title + ' · ' + size
    group.name = label
    group.position.copy(origin)
    group.userData = {
      moduleId: 'plumbing-' + id, componentType: 'plumbing', network: id, label,
      assembled: origin.clone(), exploded: new THREE.Vector3(-14.5, 1.05, -3 + 2.35 * index),
      isBuildingModule: true, color,
    }
    const pipe = new THREE.MeshStandardMaterial({ color, roughness: 0.36, emissive: color, emissiveIntensity: 0.18 })
    const coupling = pipe.clone()
    coupling.color.multiplyScalar(0.56)
    const arrow = new THREE.MeshBasicMaterial({ color: '#ffda77', toneMapped: false })
    function place(name, geometry, material, position, direction = up) {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.name = name
      mesh.quaternion.setFromUnitVectors(up, direction)
      mesh.position.copy(position).sub(origin)
      group.add(mesh)
      return mesh
    }
    function tube(name, point, axis, length, r, material) {
      return place(name, new THREE.CylinderGeometry(r, r, length, 28), material, point, axis)
    }
    for (const { name, points, mm, cleanout } of plan[id]) {
      const r = mm / 2000
      const nodes = points.map(p => new THREE.Vector3(...p))
      for (const [i, a] of nodes.entries()) {
        const b = nodes[i + 1]
        if (!b) break
        const axis = b.clone().sub(a).normalize()
        const len = a.distanceTo(b)
        const at = distance => a.clone().addScaledVector(axis, distance)
        tube(name, at(len / 2), axis, len, r, pipe)
        if (i) place('Siku · ' + name, new THREE.SphereGeometry(r * 1.09, 24, 16), coupling, a)
        if (len > 4 * r) {
          for (const d of [r * 1.35, len - r * 1.35]) {
            tube('Sok · ' + name, at(d), axis, r * 1.12, r * 1.19, coupling)
          }
        }
        if (len > 0.42 && !cleanout && !(id === 'supply' && name === 'Masukan dan katup')) {
          const marker = place('Arah aliran', new THREE.ConeGeometry(r + 0.032, 0.115, 24),
            arrow, at(len * (id === 'supply' ? 0.55 : 0.68)), axis)
          marker.visible = false
          marker.userData.flow = true
        }
      }
      if (cleanout) {
        tube('Tutup akses pembersihan', nodes[0], up, 0.034, r * 1.32, metal)
        place('Kepala tutup', new THREE.BoxGeometry(r, 0.021, r), coupling, nodes[0].clone().addScaledVector(up, 0.022))
      }
    }
    if (id === 'supply') {
      const [x, , z] = plan.supply[0].points[0]
      tube('Katup isolasi', new THREE.Vector3(x, 0.24, z), up, 0.082, 0.031, brass)
      tube('Poros katup', new THREE.Vector3(x - 0.03, 0.24, z), east, 0.066, 0.012, brass)
      place('Tuas katup', new THREE.BoxGeometry(0.018, 0.14, 0.024), handle, new THREE.Vector3(x - 0.064, 0.285, z))
      for (const point of wallSleeves) tube('Selongsong dinding', new THREE.Vector3(...point), east, 0.175, 0.022, metal)
    } else {
      const sleeves = id === 'grey' ? floorSleeves.slice(0, 2) : floorSleeves.slice(2)
      for (const { point: [x, , z], radius, grate } of sleeves) {
        tube('Selongsong lantai', new THREE.Vector3(x, finishY / 2, z), up, finishY, radius - 0.002, metal)
        if (!grate) {
          tube('Flensa lantai', new THREE.Vector3(x, finishY + 0.002, z), up, 0.004, radius * 1.46, metal)
        }
      }
    }
    return group
  })
}
