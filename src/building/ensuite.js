import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { BUILDING, ENSUITE, MIDDLE, LEFT } from './layout.js'
import { frameHoles } from './ensuite-frame.js'
import { splitPanel, floorHoles, ports } from './plumbing-plan.js'
import { floorGroutMaterial, furnitureWoodMaterial, glassMaterial, windowHardwareMaterial as chrome } from './materials.js'

// Koordinat lokal dihitung dari sudut kiri belakang kamar mandi.
export function addEnsuiteFixtures(floor, floorY) {
  const { left, back, right, front } = ENSUITE
  const width = right - left
  const depth = front - back
  const porcelain = new THREE.MeshStandardMaterial({ color: '#fffdf5', roughness: 0.22 })
  const stone = new THREE.MeshStandardMaterial({ color: '#7a9696', roughness: 0.77 })
  const charcoal = new THREE.MeshStandardMaterial({ color: '#343d42', roughness: 0.48 })
  const mirror = new THREE.MeshStandardMaterial({ color: '#acced3', metalness: 0.65, roughness: 0.16 })
  function fixture(name, x, z, rotation = 0) {
    const group = new THREE.Group()
    group.name = name
    group.userData.fixedFixture = true
    group.position.set(left - LEFT.center + x, floorY, back - MIDDLE.center + z)
    group.rotation.y = rotation
    floor.add(group)
    return group
  }
  function mesh(group, geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material)
    part.position.set(x, y, z)
    part.castShadow = material !== glassMaterial
    part.receiveShadow = true
    group.add(part)
    return part
  }
  function box(group, material, w, h, d, x, y, z, radius = 0) {
    const geometry = radius ? new RoundedBoxGeometry(w, h, d, 3, radius) : new THREE.BoxGeometry(w, h, d)
    return mesh(group, geometry, material, x, y, z)
  }
  function cylinder(group, material, r, h, x, y, z) {
    return mesh(group, new THREE.CylinderGeometry(r, r, h, 32), material, x, y, z)
  }

  // Hanya lapisan lantai, tidak menjadi penghalang di mode jelajah.
  const tiles = fixture('Keramik kamar mandi', width / 2, depth / 2)
  tiles.userData.floorFinish = true
  const w = width / 6
  const d = depth / 5
  const h = BUILDING.floorTileThickness
  const notch = (BUILDING.columnSize + 0.12) / 2
  const holes = [...floorHoles, ...frameHoles('column')].map(([x, z, r, d]) => [x - ENSUITE.centerX, z - ENSUITE.centerZ, r, d])
  function tile(x, z, a, b) {
    for (const [u, v, w, d] of splitPanel(x, z, a - 0.005, b - 0.005, holes)) {
      box(tiles, stone, w, h, d, u, -h / 2, v)
    }
  }
  for (const [x, z, a, b] of splitPanel(0, 0, width - 0.02, depth - 0.02, holes)) {
    const grout = mesh(tiles, new THREE.PlaneGeometry(a, b), floorGroutMaterial, x, -0.003, z)
    grout.rotation.x = -Math.PI / 2
  }
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 5; j++) {
      if (i === 0 && j === 0) continue
      tile((i - 2.5) * w, (j - 2) * d, w, d)
    }
  }
  // Potongan sudut di sekitar kaki tiang.
  tile(-2.5 * w + notch / 2, -2 * d, w - notch, d)
  tile(-3 * w + notch / 2, -2 * d + notch / 2, notch, d - notch)
  box(tiles, chrome, 0.45, 0.005, 0.07, -0.40, 0.0025, ports.grate[2] - ENSUITE.centerZ)
  for (const z of [-0.668, -0.65, -0.632]) box(tiles, charcoal, 0.41, 0.003, 0.007, -0.40, 0.005, z)

  const vanity = fixture('Wastafel dan cermin', ports.basin[0] - left, ports.basin[2] + 0.253 - back, Math.PI)
  box(vanity, furnitureWoodMaterial, 0.62, 0.43, 0.39, 0, 0.525, 0.21, 0.014)
  box(vanity, charcoal, 0.59, 0.012, 0.01, 0, 0.55, 0.406)
  box(vanity, porcelain, 0.65, 0.055, 0.44, 0, 0.765, 0.22, 0.016)
  box(vanity, mirror, 0.55, 0.83, 0.026, 0, 1.49, 0.015, 0.012)
  const bowl = new THREE.LatheGeometry([[0, 0.795], [0.12, 0.795], [0.19, 0.90],
    [0.177, 0.90], [0.115, 0.812], [0, 0.812]].map(([x, y]) => new THREE.Vector2(x, y)), 48)
  mesh(vanity, bowl, porcelain, 0, 0, 0.253).scale.set(1.32, 1, 0.89)
  cylinder(vanity, chrome, 0.023, 0.004, 0, 0.815, 0.253)
  cylinder(vanity, chrome, 0.016, 0.21, 0, 0.897, 0.055)
  box(vanity, chrome, 0.034, 0.026, 0.16, 0, 0.99, 0.124, 0.008)

  const wc = fixture('Kloset duduk', ports.wc[0] - 0.31 - left, ports.wc[2] - back, Math.PI / 2)
  box(wc, porcelain, 0.38, 0.72, 0.155, 0, 0.37, 0.08, 0.038)
  cylinder(wc, chrome, 0.032, 0.008, 0, 0.733, 0.08)
  box(wc, porcelain, 0.27, 0.28, 0.35, 0, 0.15, 0.31, 0.075)
  cylinder(wc, porcelain, 0.18, 0.14, 0, 0.335, 0.397).scale.z = 1.39
  cylinder(wc, stone, 0.128, 0.006, 0, 0.407, 0.403).scale.z = 1.42
  const seat = mesh(wc, new THREE.TorusGeometry(0.15, 0.029, 12, 48), porcelain, 0, 0.427, 0.407)
  seat.rotation.x = Math.PI / 2
  seat.scale.y = 1.36

  const shower = fixture('Pancuran dan pengatur air', ports.shower[0] - 0.052 - left, ports.shower[2] - back, Math.PI / 2)
  cylinder(shower, chrome, 0.016, 1.19, 0, 1.60, 0.065)
  box(shower, chrome, 0.28, 0.065, 0.09, 0, 1.035, 0.052, 0.028)
  box(shower, chrome, 0.03, 0.03, 0.32, 0, 2.18, 0.216, 0.01)
  cylinder(shower, chrome, 0.117, 0.024, 0, 2.15, 0.365)
  cylinder(shower, charcoal, 0.107, 0.006, 0, 2.135, 0.365)
  const screen = fixture('Sekat kaca pancuran', 0.50, 0.905)
  box(screen, glassMaterial, 0.79, 1.96, 0.012, 0, 1.005, 0)
  for (const y of [0.02, 1.99]) box(screen, charcoal, 0.80, 0.022, 0.023, 0, y, 0)
  for (const x of [-0.39, 0.39]) box(screen, charcoal, 0.02, 1.96, 0.022, x, 1.005, 0)
}
