import { Box3, Vector3 } from 'three'
import { BUILDING, BUILDING_SECTIONS, COLUMN_GRID_X, COLUMN_GRID_Z, HIP_ROOF } from '../building/layout.js'
import { createElectricalInstallation } from '../building/createElectrical.js'
import { createFrontWalkway } from '../building/daylight.js'
import {
  createColumnComponents, createFoundationBeamComponent, createFoundationComponents,
  createFrontCanopy, createFrontSite, createUpperRingBeamComponent, createWallComponents, createWallFinishComponents,
} from '../building/createModule.js'

export const floorY = BUILDING.floorThickness + BUILDING.floorTileThickness
export const soffitY = BUILDING.wallHeight - BUILDING.upperRingBeamHeight / 2
export const beamTopY = BUILDING.wallHeight + BUILDING.upperRingBeamHeight / 2
export const roofRidgeY = BUILDING.wallHeight + BUILDING.roofRise
export const cutA = BUILDING_SECTIONS.A.position
export const cutB = BUILDING_SECTIONS.B.position

const doorIds = ['wall-front-facade', 'wall-back-2', 'wall-partition-depan-kiri', 'wall-partition-depan-kanan',
  'wall-interior-left-rear', 'wall-interior-right-rear']
const highWindowIds = ['wall-left-middle', 'wall-right-middle', 'wall-left-rear', 'wall-right-rear']

function asBounds(mesh) {
  const { min, max } = new Box3().setFromObject(mesh)
  return { min: min.toArray(), max: max.toArray() }
}

function boxesFor(groups, include = () => true) {
  return groups.flatMap((group) => {
    group.updateMatrixWorld(true)
    return group.children.filter((mesh) => mesh.geometry?.type === 'BoxGeometry' && include(mesh)).map(asBounds)
  })
}

function roofOrApronTop(mesh) {
  const points = new Map()
  const attr = mesh.geometry.getAttribute('position')
  const point = new Vector3()
  for (let index = 0; index < attr.count; index += 1) {
    point.fromBufferAttribute(attr, index).applyMatrix4(mesh.matrixWorld)
    points.set(point.z, Math.max(points.get(point.z) ?? -Infinity, point.y))
  }
  const ordered = [...points].sort(([a], [b]) => a - b)
  return [ordered[0], ordered.at(-1)]
}

function openingCode({ kind, highWindow, id, x }) {
  if (kind === 'door') return 'P' + String(doorIds.indexOf(id) + 1).padStart(2, '0')
  if (kind === 'vent') return 'V0' + (x < 0 ? 1 : x > 0 ? 3 : 2)
  return 'J0' + (highWindow ? highWindowIds.indexOf(id) + 3 : x < 0 ? 1 : 2)
}

export function getDrawingData() {
  const walls = createWallComponents()
  const finishes = createWallFinishComponents(walls)
  const columns = createColumnComponents()
  const footings = createFoundationComponents()
  const site = createFrontSite()
  const canopy = createFrontCanopy()
  const electrical = createElectricalInstallation(canopy.lighting, walls)
  site.updateMatrixWorld(true)
  canopy.group.updateMatrixWorld(true)
  const apronMesh = site.getObjectByName('Lantai beton cor bawah kanopi')
  const road = asBounds(site.getObjectByName('Jalan raya di depan rumah'))
  const canopyMesh = canopy.group.getObjectByName('Penutup kanopi miring')
  const canopyPosts = []
  canopy.group.traverseVisible((mesh) => {
    if (mesh.isMesh && mesh.name.startsWith('Tiang kanopi ')) canopyPosts.push(asBounds(mesh))
  })
  const wallCores = []
  const openings = []
  for (const wall of walls) {
    wall.updateMatrixWorld(true)
    const { moduleId: id, wallFinishPanels, openingHeads = [], passages = [] } = wall.userData
    const [x, y, z] = wall.position.toArray()
    wallCores.push(...wallFinishPanels.map((panel) => ({
      min: [x + panel.x - panel.width / 2, y + panel.y - panel.height / 2, z + panel.z - panel.depth / 2],
      max: [x + panel.x + panel.width / 2, y + panel.y + panel.height / 2, z + panel.z + panel.depth / 2],
    })))
    for (const head of openingHeads) {
      const item = { ...head, x: x + head.x, z: z + head.z, id }
      const passage = head.kind === 'door' && passages.find(({ assembly }) =>
        assembly.position.x === head.x && assembly.position.z === head.z)
      const leaves = passage ? passage.leaves.map((leaf) => {
        const origin = leaf.getWorldPosition(new Vector3())
        const end = leaf.localToWorld(new Vector3(leaf.children[0].position.x * 2, 0, -leaf.position.z))
        return { x: origin.x, z: origin.z, dx: end.x - origin.x, dz: end.z - origin.z, angle: leaf.userData.opening.openAngle }
      }) : []
      openings.push({ ...item, code: openingCode(item), leaves, clearWidth: passage?.clearWidth })
    }
  }

  const wallFinishes = boxesFor(finishes, ({ name }) => name !== 'Lis bawah dinding')
  return {
    wallCores, wallFinishes, openings, canopyPosts, road, walkway: asBounds(createFrontWalkway()),
    apron: asBounds(apronMesh), apronTop: roofOrApronTop(apronMesh), canopyTop: roofOrApronTop(canopyMesh),
    columns: boxesFor(columns), footings: boxesFor(footings),
    ring: boxesFor([createUpperRingBeamComponent()]), slopeBeam: boxesFor([createFoundationBeamComponent()]),
    gridX: COLUMN_GRID_X, gridZ: COLUMN_GRID_Z,
    circuits: electrical.surfaceCircuits,
  }
}

export function roofElevation(x, z) {
  return BUILDING.wallHeight + BUILDING.roofRise / HIP_ROOF.eaveHalfWidth
    * Math.max(0, Math.min(HIP_ROOF.eaveHalfWidth - Math.abs(x), z - HIP_ROOF.eaveBackZ, HIP_ROOF.eaveFrontZ - z))
}
