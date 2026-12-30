import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BUILDING, FACADE_GRID_X, TERRACE, SITE, pavingY } from './layout.js'
import { addBox } from './geometry.js'
import { addGrayTiles, terraceJointDepth } from './floor-tiles.js'
import { apronMaterial, floorGroutMaterial, asphaltMaterial, andesiteMaterial } from './materials.js'

const { facadeZ: canopyFacadeZ, apronThickness, yardDepth } = SITE

export function slopeMeshAlongZ(mesh, slope) {
  slopeGeometry(mesh.geometry, slope)
}

function slopeGeometry(geometry, slope) {
  const positions = geometry.getAttribute('position')
  for (let index = 0; index < positions.count; index += 1) {
    positions.setY(index, positions.getY(index) - slope * positions.getZ(index))
  }
  positions.needsUpdate = true
  geometry.computeVertexNormals()
}

// Notch the back edge for the facade pedestals. The two free-standing
// terrace posts pass through the concrete only, entirely inside its edges.
function floorPiece(left, right, back, front, thickness, joined = false) {
  const pier = SITE.pedestal / 2
  const setback = BUILDING.frontZ + pier - canopyFacadeZ
  const edge = []
  let start = left
  if (back < setback) {
    for (const x of FACADE_GRID_X) {
      const a = Math.max(left, x - pier), b = Math.min(right, x + pier)
      if (b <= a) continue
      if (a > start) edge.push([start, back], [a, back])
      edge.push([a, setback], [b, setback])
      start = b
    }
  }
  if (start < right) edge.push([start, back], [right, back])
  edge.push([right, front], [left, front])
  const shape = new THREE.Shape(edge.map(([x, z]) => new THREE.Vector2(x, -z)))
  if (joined) {
    const r = BUILDING.columnSize / 2
    const z = -TERRACE.postDepth
    for (const x of [-TERRACE.postX, TERRACE.postX]) {
      const hole = new THREE.Path()
      hole.moveTo(x - r, z - r)
      hole.lineTo(x + r, z - r)
      hole.lineTo(x + r, z + r)
      hole.lineTo(x - r, z + r)
      hole.closePath()
      shape.holes.push(hole)
    }
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

const stoneColors = ['#84888a', '#777e81', '#959794', '#74797b', '#92918b', '#888c8c', '#808181']

function stonePaving(left, right, back, front) {
  const height = 0.04, gap = 0.012, recess = 0.004
  const bedHeight = apronThickness - height - recess
  const pieces = []
  function add(geometry, tone) {
    const color = new THREE.Color(tone)
    const count = geometry.attributes.position.count
    const colors = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
    for (let i = 0; i < count; i++) colors.setXYZ(i, color.r, color.g, color.b)
    geometry.setAttribute('color', colors)
    pieces.push(geometry)
  }
  add(floorPiece(left, right, back, front, bedHeight), '#434849')
  const width = 0.60, depth = 0.30
  // Cut the final course at the road and avoid a narrow strip at the step.
  const rows = Math.ceil((front - back) / depth)
  const trim = (rows * depth - (front - back)) / 2
  for (let row = 0; row < rows; row++) {
    const z1 = Math.max(back, back + row * depth - trim)
    const z2 = Math.min(front, back + (row + 1) * depth - trim)
    const start = left - ((row + (back > 0 ? 1 : 0)) % 2) * width / 2
    for (let col = 0; start + col * width < right - gap; col++) {
      const x = start + col * width
      const a = Math.max(left, x) + gap / 2
      const b = Math.min(right, x + width) - gap / 2
      const tile = floorPiece(a, b, z1 + gap / 2, z2 === yardDepth ? z2 : z2 - gap / 2, height + recess)
      tile.translate(0, bedHeight, 0)
      const seed = row * 37 + col * 13 + (left > 0 ? 7 : 0)
      add(tile, stoneColors[Math.floor(Math.abs(Math.sin(seed) * 1000)) % stoneColors.length])
    }
  }
  return mergeGeometries(pieces)
}

export function createFrontSite() {
  const group = new THREE.Group()
  group.name = 'Halaman depan dan jalan raya'
  function panel(name, surface, material, elevation, paving) {
    const mesh = new THREE.Mesh(surface, material)
    mesh.name = name
    mesh.userData.paving = paving
    mesh.position.set(0, elevation - apronThickness, canopyFacadeZ)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const { half, floorDepth, postX, postZ } = TERRACE
  const baseY = apronThickness - terraceJointDepth
  function terraceFloor(joined) {
    const surface = floorPiece(-half, half, 0, floorDepth, baseY, joined)
    const finish = new THREE.Group()
    finish.name = 'Keramik teras'
    const holes = FACADE_GRID_X.map(x => [x, BUILDING.frontZ, SITE.pedestal / 2])
    if (joined) {
      for (const x of [-postX, postX]) holes.push([x, postZ, BUILDING.columnSize / 2])
    }
    addGrayTiles(finish, {
      left: -half, right: half, back: canopyFacadeZ, front: TERRACE.front,
      originZ: canopyFacadeZ, baseY, height: terraceJointDepth, holes,
    })
    return { surface, finish }
  }
  const cut = terraceFloor(true), full = terraceFloor(false)
  const slab = panel('Lantai beton cor bawah kanopi', cut.surface, [floorGroutMaterial, apronMaterial], SITE.terraceY, 'ceramic')
  slab.add(cut.finish)
  group.setTerrace = joined => {
    const { surface, finish } = joined ? cut : full
    if (slab.geometry === surface) return
    slab.geometry = surface
    slab.clear().add(finish)
    slab.updateWorldMatrix(true, true)
  }

  const side = BUILDING.width / 2
  for (const [label, left, right, back, front] of [
    ['kiri', -side, -half, 0, floorDepth],
    ['kanan', half, side, 0, floorDepth],
    ['depan', -side, side, floorDepth, yardDepth],
  ]) {
    const paving = stonePaving(left, right, back, front)
    slopeGeometry(paving, SITE.pavingSlope)
    panel('Batu alam halaman ' + label, paving, andesiteMaterial, pavingY(0), 'andesite')
  }

  const roadNearZ = SITE.roadZ
  const roadWidth = 6
  const roadLength = 80
  const roadTopY = SITE.roadY
  const roadThickness = 0.065
  const roadCenter = roadNearZ + roadWidth / 2
  const road = addBox(group, {
    width: roadLength, height: roadThickness, depth: roadWidth,
    y: roadTopY - roadThickness / 2, z: roadCenter, material: asphaltMaterial,
  })
  road.name = 'Jalan raya di depan rumah'
  road.castShadow = false

  const marking = new THREE.MeshStandardMaterial({ color: '#dad8cf', roughness: 0.94 })
  for (let x = -roadLength / 2 + 2; x < roadLength / 2; x += 4) {
    const dash = addBox(group, {
      width: 1.9, height: 0.002, depth: 0.09, x, y: roadTopY + 0.001, z: roadCenter, material: marking,
    })
    dash.name = 'Marka tengah jalan'
    dash.castShadow = false
  }

  return group
}
