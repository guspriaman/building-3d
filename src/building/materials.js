import * as THREE from 'three'

export const wallMaterial = new THREE.MeshStandardMaterial({
  color: '#e7e4dd',
  roughness: 0.72,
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
  color: '#f4f3ee',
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
  color: '#8cc6d0',
  roughness: 0.12,
  metalness: 0.05,
  transmission: 0.12,
  transparent: true,
  opacity: 0.83,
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
  color: '#9a542f',
  map: woodGrain,
  roughness: 0.5,
  metalness: 0.02,
})

export const doorPanelMaterial = new THREE.MeshStandardMaterial({
  color: '#ad6c43',
  map: woodGrain,
  roughness: 0.46,
  metalness: 0.01,
})

export const doorFrameMaterial = new THREE.MeshStandardMaterial({
  color: '#542711',
  roughness: 0.58,
  metalness: 0.01,
})

export const doorHardwareMaterial = new THREE.MeshStandardMaterial({
  color: '#171b1d',
  roughness: 0.28,
  metalness: 0.78,
})

export const furnitureWoodMaterial = new THREE.MeshStandardMaterial({
  color: '#8a5635',
  roughness: 0.62,
  metalness: 0.015,
})

export const furnitureDarkMaterial = new THREE.MeshStandardMaterial({
  color: '#302a27',
  roughness: 0.48,
  metalness: 0.12,
})

export const sofaMaterial = new THREE.MeshStandardMaterial({
  color: '#466b68',
  roughness: 0.9,
  metalness: 0,
})

export const mattressMaterial = new THREE.MeshStandardMaterial({
  color: '#f2eee6',
  roughness: 0.92,
  metalness: 0,
})

export const beddingMaterial = new THREE.MeshStandardMaterial({
  color: '#8faea4',
  roughness: 0.88,
  metalness: 0,
})

export const floorGroutMaterial = new THREE.MeshStandardMaterial({
  color: '#777b7d',
  roughness: 0.84,
  metalness: 0.01,
})

export const floorTileMaterial = new THREE.MeshStandardMaterial({
  color: '#aeb2b4',
  roughness: 0.58,
  metalness: 0.025,
})

export const floorTileAlternateMaterial = new THREE.MeshStandardMaterial({
  color: '#a6aaac',
  roughness: 0.6,
  metalness: 0.02,
})

export const roofMaterial = new THREE.MeshStandardMaterial({
  color: '#3c4148',
  roughness: 0.76,
  metalness: 0.06,
  side: THREE.DoubleSide,
})
