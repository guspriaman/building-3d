import * as THREE from 'three'
import { FRONT, REAR, HALL, BEDROOM_DOORS, DINING_EXIT, MODULES, ENSUITE } from '../building/layout.js'
import {
  addFrontWallBeamGuides,
  addLintelGuides,
  addOpeningJambGuides,
  addWindowFoundationGuides,
  createEnsuiteFrame, createBuildingModule,
  createColumnComponents,
  createFoundationBeamComponent,
  createFoundationComponents,
  createFrontCanopy, createTerraceFrame,
  createFrontSite,
  createLightSteelRoofFrameComponent,
  createUpperRingBeamComponent,
  createWallComponents, createWindowShades,
  createWallFinishComponents,
} from '../building/createModule.js'
import { furnitureItems, readLayout } from '../building/furniture-layout.js'
import { createColumnFinishes } from '../building/column-finishes.js'
import { createRoof } from '../building/createRoof.js'
import { createElectricalInstallation } from '../building/createElectrical.js'

function grouped(objects) {
  const group = new THREE.Group()
  group.add(...objects)
  return group
}

function floors(filter = () => true) {
  const modules = MODULES.filter(filter).map(createBuildingModule)
  if (typeof window !== 'undefined') {
    try { readLayout(furnitureItems(modules)) } catch { /* Gunakan susunan awal tanpa penyimpanan lokal. */ }
  }
  return modules
}

function getWalls(...ids) {
  const walls = createWallComponents()
  return ids.map((id) => walls.find((wall) => wall.userData.moduleId === id)).filter(Boolean)
}

function finishedWalls(walls, finishes = createWallFinishComponents(walls)) {
  for (const wall of walls) {
    const masonry = wall.children.find((child) => child.isInstancedMesh)
    if (masonry) masonry.visible = false
  }
  return [...walls, ...finishes]
}

function getDoors() {
  const examples = getWalls('wall-front-facade', BEDROOM_DOORS.second.id, ENSUITE.doorId, DINING_EXIT.id, 'wall-back-2')
  return examples.map((wall, index) => {
    const { assembly } = wall.userData.passages[0]
    assembly.position.set([-2.6, -1.04, 0.19, 1.47, 2.80][index], 0, 0)
    assembly.rotation.y = 0
    return assembly
  })
}

function frontSitePreview() {
  const site = createFrontSite()
  const road = site.getObjectByName('Jalan raya di depan rumah')
  road.scale.x = 0.25
  for (const object of [...site.children]) {
    if (object.name === 'Marka tengah jalan' && Math.abs(object.position.x) > 9) object.removeFromParent()
  }
  return site
}

function bathParts(...types) {
  return createEnsuiteFrame().filter(p => types.includes(p.userData.componentType))
}

function withColumnFinishes(parts) {
  const modules = new Map(parts.map(part => [part.userData.moduleId, part]))
  const floors = parts.filter(part => part.userData.componentType === 'floor')
  const finishes = createColumnFinishes(modules, floors)
  return grouped([...parts, finishes.group])
}

function facadeModel(view) {
  const house = view === 'house'
  const site = view === 'street' ? frontSitePreview() : createFrontSite()
  const canopy = createFrontCanopy()
  const walls = house ? createWallComponents() : getWalls('wall-front-facade')
  const columns = createColumnComponents().filter(c => house || c.position.z === FRONT.front)
  const ring = createUpperRingBeamComponent()
  const parts = [...finishedWalls(walls), ...createWindowShades(), ...columns, ...createTerraceFrame(), createRoof()]
  if (house) parts.push(...floors(), ...createEnsuiteFrame(), ring)
  if (house || view === 'canopy') parts.push(...site.children.filter(part => part.userData.paving))
  // Reuse the same porch fixtures and mount points as the main viewer.
  createElectricalInstallation(canopy.lighting, house ? walls : createWallComponents())
  if (view === 'street') parts.push(site)
  parts.push(canopy.group)
  return withColumnFinishes(parts)
}

const models = {
  rumah: () => facadeModel('house'),
  'denah-lantai': () => withColumnFinishes([
    ...floors(), ...createColumnComponents(), ...createEnsuiteFrame(), ...finishedWalls(createWallComponents()),
  ]),
  'ruang-kerja': () => grouped(floors(({ id }) => id === 'middle-right-bedroom')),
  'ruang-makan': () => grouped([
    ...createEnsuiteFrame().filter(p => p.userData.moduleId === 'km-K1'),
    ...floors(({ id }) => id === 'rear-center' || id === 'rear-dining'),
    ...finishedWalls(getWalls('wall-back-2', 'wall-back-1', DINING_EXIT.id, BEDROOM_DOORS.master.id, BEDROOM_DOORS.third.id)),
    ...createColumnComponents().filter(({ position }) => position.z <= REAR.front && position.x <= HALL.right),
  ]),
  'ruang-tamu': () => grouped(floors(({ id }) => id === 'front-open')),
  'kamar-tidur': () => grouped([...floors(({ type }) => type.startsWith('bedroom')),
    ...createEnsuiteFrame(), ...finishedWalls(getWalls(ENSUITE.doorId, ENSUITE.partitionId))]),
  'kamar-mandi': () => grouped([
    ...floors(({ id }) => id === 'middle-left-bedroom'),
    ...createEnsuiteFrame(), ...finishedWalls(getWalls(ENSUITE.doorId, ENSUITE.partitionId, 'wall-left-middle', BEDROOM_DOORS.master.id)),
    ...createColumnComponents().filter(({ position }) => position.x === ENSUITE.left && position.z === ENSUITE.back),
  ]),
  dinding() {
    const [raw, plastered] = getWalls('wall-left-front', 'wall-right-front')
    return grouped([raw, ...finishedWalls([plastered]), ...createColumnComponents().filter((column) => column.position.z >= FRONT.back)])
  },
  pintu: () => grouped(getDoors()),
  'jendela-ventilasi': () => grouped([...createWindowShades(), ...finishedWalls(getWalls('wall-front-facade', 'wall-left-front', 'wall-right-front', 'wall-left-middle', 'wall-right-middle')), ...createEnsuiteFrame().filter(p => p.userData.moduleId === 'km-K3')]),
  'pondasi-sloof': () => grouped([...createTerraceFrame().filter(p => p.userData.componentType.startsWith('foundation')), ...createFoundationComponents(), createFoundationBeamComponent(), ...bathParts('foundationBeam', 'foundation')]),
  'kolom-ring-balok': () => grouped([...createTerraceFrame().filter(p => !p.userData.componentType.startsWith('foundation')), ...createColumnComponents(), createUpperRingBeamComponent(), ...bathParts('column', 'ringBeam', 'lintel')]),
  'pengaku-bukaan'() {
    const walls = createWallComponents()
    const finishes = createWallFinishComponents(walls)
    const foundations = createFoundationComponents()
    const guides = [
      ...addFrontWallBeamGuides(walls, finishes), ...addLintelGuides(walls, finishes),
      ...addOpeningJambGuides(walls, finishes), ...addWindowFoundationGuides(walls, foundations),
    ]
    for (const guide of guides) guide.visible = true
    return grouped([...finishedWalls(walls, finishes), ...createEnsuiteFrame(), ...foundations])
  },
  'atap-limasan': () => createRoof(),
  'rangka-atap': () => grouped([createUpperRingBeamComponent(), createLightSteelRoofFrameComponent()]),
  plafon() {
    const { ceilings, fixtures } = createElectricalInstallation()
    ceilings.visible = true
    for (const part of [...fixtures.children]) {
      if (part.userData.deviceType !== 'light') part.removeFromParent()
    }
    return grouped([createUpperRingBeamComponent(), ...bathParts('ringBeam'), ceilings, fixtures])
  },
  'instalasi-listrik'() {
    const canopy = createFrontCanopy()
    const { fixtures, routes } = createElectricalInstallation(canopy.lighting, createWallComponents())
    routes.visible = true
    return grouped([...floors(), routes, fixtures, canopy.group])
  },
  kanopi: () => facadeModel('canopy'),
  'halaman-jalan': () => facadeModel('street'),
}

export function createGuideModel(id) {
  return models[id]()
}
