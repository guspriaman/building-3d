import { Box3, Vector3 } from 'three'
import { BUILDING, BEDROOM_DOORS, DINING_EXIT, BUILDING_SECTIONS, FACADE_GRID_X, COLUMN_GRID_X, COLUMN_GRID_Z, HIP_ROOF, ENSUITE, MODULES } from '../building/layout.js'
import { createElectricalInstallation } from '../building/createElectrical.js'
import {
  createEnsuiteFrame, createBuildingModule, createColumnComponents, createFoundationBeamComponent, createFoundationComponents,
  createFrontCanopy, createWindowShades, createTerraceFrame, createFrontSite, createUpperRingBeamComponent, createWallComponents, createWallFinishComponents,
} from '../building/createModule.js'

export const floorY = BUILDING.floorThickness + BUILDING.floorTileThickness
export const soffitY = BUILDING.wallHeight - BUILDING.upperRingBeamHeight / 2
export const beamTopY = BUILDING.wallHeight + BUILDING.upperRingBeamHeight / 2
export const roofRidgeY = BUILDING.wallHeight + BUILDING.roofRise
export const cutA = BUILDING_SECTIONS.A.position
export const cutB = BUILDING_SECTIONS.B.position

const doorIds = ['wall-front-facade', 'wall-back-2', BEDROOM_DOORS.second.id, BEDROOM_DOORS.master.id,
  BEDROOM_DOORS.third.id, ENSUITE.doorId, DINING_EXIT.id]
const highWindowIds = ['wall-right-middle', 'wall-left-middle', 'wall-right-rear', 'wall-left-rear']

function asBounds(mesh) {
  const { min, max } = new Box3().setFromObject(mesh)
  return { min: min.toArray(), max: max.toArray() }
}

function boxesFor(groups, include = () => true) {
  return groups.flatMap((group) => {
    group.updateMatrixWorld(true)
    return group.children.filter(include).flatMap(mesh =>
      mesh.userData.sections ?? (mesh.geometry?.type === 'BoxGeometry' ? [asBounds(mesh)] : []))
  })
}

function openingCode({ kind, highWindow, id, x, z }) {
  if (kind === 'door') return 'P' + String(doorIds.indexOf(id) + 1).padStart(2, '0')
  if (id === 'wall-left-middle' && z < ENSUITE.front) return 'J07'
  if (kind === 'vent') {
    if (id === 'wall-left-front') return 'V04'
    if (id === 'wall-right-front') return 'V05'
    return 'V0' + (x < 0 ? 1 : x > 0 ? 3 : 2)
  }
  return 'J0' + (highWindow ? highWindowIds.indexOf(id) + 3 : x < 0 ? 1 : 2)
}

export function getDrawingData() {
  const walls = createWallComponents()
  const finishes = createWallFinishComponents(walls)
  const columns = createColumnComponents()
  const frame = createEnsuiteFrame()
  const pieces = type => boxesFor(frame.filter(p => p.userData.componentType === type))
  const footings = createFoundationComponents()
  const bathFootings = pieces('foundation')
  const site = createFrontSite()
  const canopy = createFrontCanopy()
  const electrical = createElectricalInstallation(canopy.lighting, walls)
  site.updateMatrixWorld(true)
  canopy.group.updateMatrixWorld(true)
  const apron = asBounds(site.getObjectByName('Lantai beton cor bawah kanopi'))
  const apronTop = [apron.min[2], apron.max[2]].map(z => [z, apron.max[1]])
  const stonePaving = site.children.filter(part => part.userData.paving === 'andesite').map(asBounds)
  const road = asBounds(site.getObjectByName('Jalan raya di depan rumah'))
  const terrace = createTerraceFrame()
  const terraceBoxes = type => boxesFor(terrace.filter(p => p.userData.componentType === type))
  const canopyPosts = terraceBoxes('column')
  const deck = canopy.group.getObjectByName('Pelat dak beton teras')
  const canopyBounds = asBounds(deck)
  const canopySection = deck.userData.section
  const wallCores = []
  const openings = []
  for (const wall of walls) {
    wall.updateMatrixWorld(true)
    const { moduleId: id, wallFinishPanels, openingHeads = [], passages = [] } = wall.userData
    const [x, y, z] = wall.position.toArray()
    wallCores.push(...(wall.userData.masonryPanels ?? wallFinishPanels).map((panel) => ({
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
  const master = createBuildingModule(MODULES.find(room => room.id === 'middle-left-bedroom'))
  master.updateMatrixWorld(true)
  const masterFurniture = master.userData.furniture.map(piece => ({ name: piece.name, ...asBounds(piece) }))
  return {
    windowShades: createWindowShades().map(root => {
      root.updateMatrixWorld(true)
      return asBounds(root.children[0])
    }),
    wallCores, wallFinishes, openings, masterFurniture, canopyPosts, road,
    canopyBounds, canopySection, stonePaving, apron, apronTop,
    bathPosts: pieces('column'), bathLintel: pieces('lintel'), bathSloof: pieces('foundationBeam'),
    columns: boxesFor(columns), bathFootings, footings: [...boxesFor(footings), ...bathFootings, ...terraceBoxes('foundation')],
    ring: [...boxesFor([createUpperRingBeamComponent()]), ...pieces('ringBeam'), ...terraceBoxes('ringBeam')],
    slopeBeam: [...boxesFor([createFoundationBeamComponent()]), ...terraceBoxes('foundationBeam')],
    gridX: COLUMN_GRID_X, facadeX: FACADE_GRID_X, gridZ: COLUMN_GRID_Z,
    circuits: electrical.surfaceCircuits,
  }
}

export function roofElevation(x, z) {
  return BUILDING.wallHeight + BUILDING.roofRise / HIP_ROOF.eaveHalfWidth
    * Math.max(0, Math.min(HIP_ROOF.eaveHalfWidth - Math.abs(x), z - HIP_ROOF.eaveBackZ, HIP_ROOF.eaveFrontZ - z))
}
