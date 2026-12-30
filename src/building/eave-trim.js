import * as THREE from 'three'
import { TERRACE } from './layout.js'
import { addBox } from './geometry.js'

export const graphite = new THREE.MeshStandardMaterial({ color: '#353d46', roughness: 0.6 })
export const bronze = new THREE.MeshStandardMaterial({ color: '#c4985f', metalness: 0.5, roughness: 0.42 })

// Each run ends at the inside face of the next return. No superimposed strips.
export function addEaveTrim(parent, x, z, width, depth, top, accent = false) {
  let y = top
  TERRACE.trimBands.forEach((height, index) => {
    const material = index === 1 && accent ? bronze : graphite
    const panel = addBox(parent, { width, height, depth, x, y: y - height / 2, z, material })
    panel.name = 'Lis tepi atap'
    y -= height
  })
}
