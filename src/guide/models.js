import * as THREE from 'three'
import { MODULES } from '../building/layout.js'
import {
  addFrontWallBeamGuides,
  addLintelGuides,
  addOpeningJambGuides,
  addWindowFoundationGuides,
  createBuildingModule,
  createColumnComponents,
  createFoundationBeamComponent,
  createFoundationComponents,
  createFrontCanopy,
  createFrontSite,
  createLightSteelRoofFrameComponent,
  createUpperRingBeamComponent,
  createWallComponents,
  createWallFinishComponents,
} from '../building/createModule.js'
import { createRoof } from '../building/createRoof.js'
import { createElectricalInstallation } from '../building/createElectrical.js'

function grouped(objects) {
  const group = new THREE.Group()
  group.add(...objects)
  return group
}

function floors(filter = () => true) {
  return MODULES.filter(filter).map(createBuildingModule)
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
  const examples = getWalls('wall-front-facade', 'wall-partition-depan-kiri', 'wall-back-2')
  return examples.map((wall, index) => {
    const leaf = wall.userData.openingLeaves[0]
    const assembly = leaf.parent
    assembly.position.set([-1.7, 0.25, 1.75][index], 0, 0)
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

const models = {
  rumah() {
    const site = createFrontSite()
    const concrete = site.getObjectByName('Lantai beton cor bawah kanopi')
    return grouped([
      ...floors(), ...finishedWalls(createWallComponents()), ...createColumnComponents(),
      createUpperRingBeamComponent(), createRoof(), createFrontCanopy().group, concrete,
    ])
  },
  'denah-lantai': () => grouped(floors()),
  'ruang-kerja': () => grouped(floors(({ type }) => type === 'office')),
  'ruang-tamu': () => grouped(floors(({ id }) => id === 'front-open')),
  'kamar-tidur': () => grouped(floors(({ type }) => type.startsWith('bedroom'))),
  dinding() {
    const [raw, plastered] = getWalls('wall-left-front', 'wall-right-front')
    return grouped([raw, ...finishedWalls([plastered]), ...createColumnComponents().filter((column) => column.position.z >= 1)])
  },
  pintu: () => grouped(getDoors()),
  'jendela-ventilasi': () => grouped(finishedWalls(getWalls('wall-front-facade', 'wall-left-middle'))),
  'pondasi-sloof': () => grouped([...createFoundationComponents(), createFoundationBeamComponent()]),
  'kolom-ring-balok': () => grouped([...createColumnComponents(), createUpperRingBeamComponent()]),
  'pengaku-bukaan'() {
    const walls = createWallComponents()
    const finishes = createWallFinishComponents(walls)
    const foundations = createFoundationComponents()
    const guides = [
      ...addFrontWallBeamGuides(walls, finishes), ...addLintelGuides(walls, finishes),
      ...addOpeningJambGuides(walls, finishes), ...addWindowFoundationGuides(walls, foundations),
    ]
    for (const guide of guides) guide.visible = true
    return grouped([...finishedWalls(walls, finishes), ...foundations])
  },
  'atap-limasan': () => createRoof(),
  'rangka-atap': () => grouped([createUpperRingBeamComponent(), createLightSteelRoofFrameComponent()]),
  plafon() {
    const { ceilings, fixtures } = createElectricalInstallation()
    ceilings.visible = true
    for (const part of [...fixtures.children]) {
      if (part.userData.deviceType !== 'light') part.removeFromParent()
    }
    return grouped([createUpperRingBeamComponent(), ceilings, fixtures])
  },
  'instalasi-listrik'() {
    const canopy = createFrontCanopy()
    const { fixtures, routes } = createElectricalInstallation(canopy.lighting, createWallComponents())
    routes.visible = true
    return grouped([...floors(), routes, fixtures, canopy.group])
  },
  kanopi: () => grouped([...finishedWalls(getWalls('wall-front-facade')), createFrontCanopy().group]),
  'halaman-jalan': () => grouped([...finishedWalls(getWalls('wall-front-facade')), createFrontCanopy().group, frontSitePreview()]),
}

export function createGuideModel(id) {
  return models[id]()
}
