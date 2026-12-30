import * as THREE from 'three'

export const wallMaterial = new THREE.MeshStandardMaterial({
  color: '#efede9',
  roughness: 0.86,
  metalness: 0.02,
})

export const batakoMaterial = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  roughness: 0.88,
  metalness: 0.005,
  vertexColors: true,
})

export const mortarMaterial = new THREE.MeshStandardMaterial({
  color: '#f7f4ec',
  roughness: 0.96,
  metalness: 0,
})

export const whitePlasterMaterial = new THREE.MeshStandardMaterial({
  color: '#f7f8ff',
  roughness: 0.9,
  metalness: 0,
})

export const columnMaterial = new THREE.MeshStandardMaterial({
  color: '#d2cdc2',
  roughness: 0.76,
  metalness: 0.015,
})

export const foundationMaterial = new THREE.MeshStandardMaterial({
  color: '#777b7c',
  roughness: 0.88,
  metalness: 0.01,
})

export const structuralBeamMaterial = new THREE.MeshStandardMaterial({
  color: '#b5b2aa',
  roughness: 0.74,
  metalness: 0.025,
})

export const frameMaterial = new THREE.MeshStandardMaterial({
  color: '#303637',
  roughness: 0.42,
  metalness: 0.22,
})

export const clerestoryFrameMaterial = new THREE.MeshStandardMaterial({
  color: '#9a6038',
  roughness: 0.56,
  metalness: 0.015,
})

export const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: '#a1bdc1',
  roughness: 0.09,
  metalness: 0.30,
  clearcoat: 0.75,
  clearcoatRoughness: 0.11,
  transparent: true,
  opacity: 0.33,
  depthWrite: false,
})

export const glazingGasketMaterial = new THREE.MeshStandardMaterial({
  color: '#242827',
  roughness: 0.93,
})

export const windowHardwareMaterial = new THREE.MeshStandardMaterial({
  color: '#868d89',
  roughness: 0.36,
  metalness: 0.62,
})

export const sillMaterial = new THREE.MeshStandardMaterial({
  color: '#a5a49b',
  roughness: 0.78,
})

function createWoodGrain() {
  const width = 128
  const height = 192
  const pixels = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const grain = x + 1.7 * Math.sin(y / 19 + x / 11) + 0.9 * Math.sin(y / 35 - x / 14)
      const shade = 210 + 17 * Math.sin(grain * 0.47) + 9 * Math.sin(grain * 2.7) + 7 * Math.sin(grain * 5.8)
      pixels.set([shade, shade, shade, 255], offset)
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

const woodGrain = createWoodGrain()

export const doorMaterial = new THREE.MeshStandardMaterial({
  color: '#c5ae9c',
  map: woodGrain,
  roughness: 0.5,
  metalness: 0.02,
})

export const doorPanelMaterial = new THREE.MeshStandardMaterial({
  color: '#d3c0ae',
  map: woodGrain,
  roughness: 0.46,
  metalness: 0.01,
})

export const doorFrameMaterial = new THREE.MeshStandardMaterial({
  color: '#8d7564',
  roughness: 0.58,
  metalness: 0.01,
})

export const doorHardwareMaterial = new THREE.MeshStandardMaterial({
  color: '#171b1d',
  roughness: 0.28,
  metalness: 0.78,
})

export const furnitureWoodMaterial = new THREE.MeshStandardMaterial({
  color: '#c2ae9c',
  roughness: 0.62,
  metalness: 0.015,
})

export const furnitureDarkMaterial = new THREE.MeshStandardMaterial({
  color: '#302a27',
  roughness: 0.48,
  metalness: 0.12,
})

export const sofaMaterial = new THREE.MeshStandardMaterial({
  color: '#c0c8c4',
  roughness: 0.9,
  metalness: 0,
})

export const mattressMaterial = new THREE.MeshStandardMaterial({
  color: '#f2eee6',
  roughness: 0.92,
  metalness: 0,
})

export const beddingMaterial = new THREE.MeshStandardMaterial({
  color: '#a1b6ac',
  roughness: 0.88,
  metalness: 0,
})

export const floorGroutMaterial = new THREE.MeshStandardMaterial({
  color: '#777b7d',
  roughness: 0.84,
  metalness: 0.01,
})

export const floorTileMaterial = new THREE.MeshStandardMaterial({
  color: '#e3e2df',
  roughness: 0.53,
  metalness: 0.025,
})

export const floorTileAlternateMaterial = new THREE.MeshStandardMaterial({
  color: '#dedfdd',
  roughness: 0.55,
  metalness: 0.02,
})

export const roofMaterial = new THREE.MeshStandardMaterial({
  color: '#555d65',
  roughness: 0.52,
  metalness: 0.22,
  side: THREE.DoubleSide,
})

export const lawnMaterial = new THREE.MeshStandardMaterial({ color: '#c2c6ae', roughness: 0.97 })
export const asphaltMaterial = new THREE.MeshStandardMaterial({ color: '#c5c6c2', roughness: 0.96 })
export const andesiteMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 })
export const apronMaterial = new THREE.MeshStandardMaterial({ color: '#d3cabe', roughness: 0.92 })
export const ceilingMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94 })
export const canopyCoverMaterial = new THREE.MeshStandardMaterial({ color: '#737d84', roughness: 0.52, metalness: 0.26 })

const textureSurfaces = [
  { materials: [wallMaterial, whitePlasterMaterial], scale: 1.45, relief: 0.011 },
  { materials: [apronMaterial, andesiteMaterial, batakoMaterial, columnMaterial, foundationMaterial, structuralBeamMaterial, sillMaterial, mortarMaterial], scale: 1.28, relief: 0.015 },
  { materials: [floorTileMaterial, floorTileAlternateMaterial], scale: 1.06, relief: 0.006 },
  { materials: [doorMaterial, doorPanelMaterial, doorFrameMaterial, furnitureWoodMaterial, clerestoryFrameMaterial], scale: 1.43, relief: 0.008 },
  { materials: [mattressMaterial, beddingMaterial], scale: 0.56, relief: 0.0035, repeat: 1.8 },
  { materials: [roofMaterial, canopyCoverMaterial], scale: 1.28, relief: 0.006 },
  { materials: [lawnMaterial], scale: 0.85, relief: 0.009 },
  { materials: [asphaltMaterial], scale: 0.95, relief: 0.005 },
  { materials: [sofaMaterial], scale: 0.72, relief: 0.0045, repeat: 1.75 },
]
const reliefOnly = new Set([batakoMaterial, mortarMaterial, roofMaterial, canopyCoverMaterial])

for (const { materials, scale } of textureSurfaces) {
  for (const material of materials) material.userData.repeatMeters = scale
}

export function mapBoxSurface(geometry, material, width, height, depth) {
  const scale = material.userData.repeatMeters
  if (!scale) return
  const uv = geometry.getAttribute('uv')
  const sizes = [[depth, height], [width, depth], [width, height]]
  for (let i = 0; i < uv.count; i += 1) {
    const [u, v] = sizes[Math.floor(i / 8)]
    uv.setXY(i, uv.getX(i) * u / scale, uv.getY(i) * v / scale)
  }
}

export async function loadBuildingSurfaces(renderer) {
  const url = new URL('./assets/building-surfaces.webp', import.meta.url).href
  const atlas = await new THREE.ImageLoader().loadAsync(url)
  const size = Math.floor(atlas.width / 3)
  for (const [index, surface] of textureSurfaces.entries()) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size - 4
    canvas.getContext('2d').drawImage(atlas, index % 3 * size + 2, Math.floor(index / 3) * size + 2,
      size - 4, size - 4, 0, 0, canvas.width, canvas.height)
    const albedo = new THREE.CanvasTexture(canvas)
    albedo.colorSpace = THREE.SRGBColorSpace
    albedo.wrapS = albedo.wrapT = THREE.MirroredRepeatWrapping
    albedo.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    albedo.repeat.setScalar(surface.repeat ?? 1)
    const bump = albedo.clone()
    bump.colorSpace = THREE.NoColorSpace
    for (const material of surface.materials) {
      if (!reliefOnly.has(material)) material.map = albedo
      material.bumpMap = bump
      material.bumpScale = surface.relief
      material.needsUpdate = true
    }
  }
}
