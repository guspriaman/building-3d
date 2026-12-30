import { Box3, BoxGeometry, CylinderGeometry, Group, Mesh, Vector3 } from 'three'
import { furnitureWoodMaterial, mattressMaterial, sofaMaterial } from './materials.js'

// Aset lokal dari Kota Node 3D. Vite juga menyesuaikan URL untuk halaman panduan.
const urls = {
  sofa: new URL('./assets/upholstered-sofa.glb', import.meta.url).href,
  bed: new URL('./assets/residential-bed.glb', import.meta.url).href,
  table: new URL('./assets/round-dining-table.glb', import.meta.url).href,
  chair: new URL('./assets/wooden-dining-chair.glb', import.meta.url).href,
}
const models = new Map()

async function loadModel(kind) {
  if (!models.has(kind)) {
    const loading = import('three/addons/loaders/GLTFLoader.js').then(async ({ GLTFLoader }) => {
      const { scene } = await new GLTFLoader().loadAsync(urls[kind])
      // Kepala ranjang pada aset asal menghadap +X, sisi belakang kamar di -Z.
      if (kind === 'bed') scene.rotation.y = Math.PI / 2
      const bounds = new Box3().setFromObject(scene)
      const center = bounds.getCenter(new Vector3())
      scene.position.sub(center.setY(bounds.min.y))
      scene.traverse((part) => {
        if (part.isMesh) part.castShadow = part.receiveShadow = true
      })
      return { scene, size: bounds.getSize(new Vector3()) }
    })
    models.set(kind, loading)
  }
  return models.get(kind)
}

// Ukuran sama sejak awal agar jalur jelajah tetap benar selama GLB dimuat.
function piece(kind, label, width, height, depth) {
  const group = new Group()
  group.name = label
  group.userData.modelKind = kind
  group.userData.dimensions = new Vector3(width, height, depth)
  return group
}

function block(group, width, height, depth, y, z, material, round = false) {
  const geometry = round ? new CylinderGeometry(width / 2, width / 2, height, 32) : new BoxGeometry(width, height, depth)
  const mesh = new Mesh(geometry, material)
  mesh.position.set(0, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
}

export function createLivingRoomSofa(label) {
  const width = 2.16
  const depth = 0.82
  const sofa = piece('sofa', label, width, 0.90, depth)
  block(sofa, width, 0.45, depth, 0.225, 0, sofaMaterial)
  block(sofa, width, 0.45, 0.16, 0.675, -depth / 2 + 0.08, sofaMaterial)
  return sofa
}

export function createBed(label, width, length) {
  const bed = piece('bed', label, width, 1.09, length)
  block(bed, width, 0.55, length, 0.275, 0, mattressMaterial)
  block(bed, width, 1.09, 0.07, 0.545, -length / 2 + 0.035, furnitureWoodMaterial)
  return bed
}

export function addDiningSet(floor, floorY) {
  const diameter = 1.48
  const table = piece('table', 'Meja makan bundar', diameter, 0.75, diameter)
  table.userData.radius = diameter / 2
  block(table, diameter, 0.06, diameter, 0.72, 0, furnitureWoodMaterial, true)
  block(table, 0.31, 0.69, 0.31, 0.345, 0, furnitureWoodMaterial, true)
  table.position.y = floorY
  floor.add(table)

  const radius = diameter / 2 + 0.29
  for (let index = 0; index < 6; index++) {
    const angle = index * Math.PI / 3
    const chair = piece('chair', `Kursi makan ${index + 1}`, 0.48, 0.90, 0.545)
    block(chair, 0.48, 0.455, 0.545, 0.2275, 0, sofaMaterial)
    block(chair, 0.48, 0.45, 0.05, 0.675, -0.2475, furnitureWoodMaterial)
    chair.position.set(radius * Math.sin(angle), floorY, radius * Math.cos(angle))
    chair.rotation.y = angle + Math.PI
    floor.add(chair)
  }
}

export async function loadFurniture(root, onChange) {
  const pieces = []
  root.traverse((part) => {
    if (part.userData.modelKind) pieces.push(part)
  })
  const kinds = new Set(pieces.map((part) => part.userData.modelKind))
  await Promise.all([...kinds].map(async (kind) => {
    const { scene, size } = await loadModel(kind)
    for (const part of pieces.filter((piece) => piece.userData.modelKind === kind)) {
      const instance = new Group()
      instance.scale.copy(part.userData.dimensions).divide(size)
      instance.add(scene.clone(true))
      for (const mesh of part.children) mesh.geometry.dispose()
      part.clear().add(instance)
      delete part.userData.modelKind
    }
    onChange()
  }))
}
