import * as THREE from 'three'
import { BUILDING, COLUMN_GRID_X, MODULES } from './layout.js'
import { ceilingMaterial } from './materials.js'
import { createElectricalPlan, projectedCrossings } from './electrical-plan.js'

const floorY = BUILDING.floorThickness + BUILDING.floorTileThickness
const beamSoffitY = BUILDING.wallHeight - BUILDING.upperRingBeamHeight / 2
const beamTopY = BUILDING.wallHeight + BUILDING.upperRingBeamHeight / 2
const beamHalfWidth = BUILDING.upperRingBeamWidth / 2
const ceilingThickness = 0.018
const deviceWallOffset = BUILDING.wallThickness / 2 + 0.025
const frontCeilingZ = 3

const fixtureMaterial = new THREE.MeshStandardMaterial({ color: '#dddcd4', metalness: 0.22, roughness: 0.48 })
const diffuserOffMaterial = new THREE.MeshStandardMaterial({ color: '#deded8', roughness: 0.42 })
const diffuserOnMaterial = new THREE.MeshStandardMaterial({
  color: '#fff5d3', emissive: '#ffd58c', emissiveIntensity: 2.4, roughness: 0.35,
})
const plateMaterial = new THREE.MeshStandardMaterial({ color: '#f7f6ee', roughness: 0.48 })
const recessMaterial = new THREE.MeshStandardMaterial({ color: '#485359', roughness: 0.64 })
const switchOnMaterial = new THREE.MeshBasicMaterial({ color: '#3dd7a5', toneMapped: false })
function addBox(group, name, width, height, depth, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
  mesh.name = name
  mesh.position.set(...position)
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function addCylinder(group, name, radius, height, position, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24), material)
  mesh.name = name
  mesh.position.set(...position)
  group.add(mesh)
  return mesh
}

function wallPoint(label, wallX, wallZ, height, facing) {
  return {
    label, wallX, wallZ,
    x: wallX + Math.sin(facing) * deviceWallOffset,
    y: floorY + height,
    z: wallZ + Math.cos(facing) * deviceWallOffset,
    facing,
  }
}

const west = -Math.PI / 2
const east = Math.PI / 2
const north = Math.PI
const south = 0
const roomOutlets = [
  {
    points: [
      wallPoint('Stopkontak meja kerja', -4.5, -1.46, 0.95, east),
      wallPoint('Stopkontak umum ruang kerja', -1.5, -1.22, 0.35, west),
    ],
  },
  {
    points: [
      wallPoint('Stopkontak sisi dalam kamar depan kanan', 1.5, -0.47, 0.35, east),
      wallPoint('Stopkontak sisi luar kamar depan kanan', 4.5, -1.80, 0.35, west),
    ],
  },
  ...[-1, 1].map((side) => {
    const room = `kamar belakang ${side < 0 ? 'kiri' : 'kanan'}`
    return {
      points: [
        wallPoint(`Stopkontak sisi lorong ${room}`, side * 1.5, -4.82, 0.35, side * east),
        wallPoint(`Stopkontak dinding belakang ${room}`, side * 3.08, -6, 0.35, south),
      ],
    }
  }),
]
const livingOutlets = [
  wallPoint('Stopkontak TV', -2.37, 1, 0.95, south),
  wallPoint('Stopkontak ujung sofa dinding kiri', -4.5, 1.45, 0.50, east),
  {
    ...wallPoint('Stopkontak antara jendela kiri dan pintu utama', -1.83, 5, 0.90, north),
    riserOffset: 0.38, surfaceOffset: 0.18, transitionCap: 3.47,
  },
]
const lightingZones = [
  {
    label: 'Ruang kerja',
    lamps: [['Lampu utama ruang kerja', -3, -1]],
    control: wallPoint('Sakelar ruang kerja', -2.80, 1, 1.16, north),
  },
  {
    label: 'Kamar depan kanan',
    lamps: [['Lampu utama kamar depan kanan', 3, -1]],
    control: wallPoint('Sakelar kamar depan kanan', 2.80, 1, 1.16, north),
  },
  ...[-1, 1].map((side) => {
    const sideLabel = side < 0 ? 'kiri' : 'kanan'
    return {
      label: `Kamar belakang ${sideLabel}`,
      lamps: [[`Lampu utama kamar belakang ${sideLabel}`, side * 3, -4.5]],
      control: wallPoint(`Sakelar kamar belakang ${sideLabel}`, side * 1.5, -4.60, 1.16, side * east),
    }
  }),
  {
    label: 'Lorong',
    lamps: [['Lampu lorong tengah', 0, -1], ['Lampu lorong belakang', 0, -4.5]],
    control: wallPoint('Sakelar lorong', 1.5, 0.64, 1.16, west),
    beamAngle: 24,
  },
  {
    label: 'Taman depan',
    lamps: [
      ['Lampu taman sejajar tiang kiri', -1.5, frontCeilingZ],
      ['Lampu taman sejajar tiang kanan', 1.5, frontCeilingZ],
    ],
    control: wallPoint('Sakelar area depan', 2.02, 5, 1.16, north),
    beamAngle: 36,
  },
]
const panel = wallPoint('Panel utama di sisi dalam pintu utama', 1.86, BUILDING.frontZ, 1.60, north)

function makeWallDevice(group, point, type) {
  const device = new THREE.Group()
  device.name = point.label
  device.position.set(point.x, point.y, point.z)
  device.rotation.y = point.facing
  device.userData.deviceType = type
  group.add(device)

  if (type === 'panel') {
    addBox(device, 'Kotak panel', 0.29, 0.38, 0.08, [0, 0, 0.034], fixtureMaterial)
    addBox(device, 'Penutup panel', 0.257, 0.344, 0.035, [0, 0, 0.082], plateMaterial)
    addBox(device, 'Pengait panel', 0.012, 0.032, 0.008, [0.102, 0, 0.103], recessMaterial)
    return device
  }

  addBox(device, 'Pelat dinding', 0.106, 0.106, 0.022, [0, 0, 0], plateMaterial)
  if (type === 'outlet') {
    const recess = addCylinder(device, 'Cekungan stopkontak', 0.031, 0.003, [0, 0, 0.013], fixtureMaterial)
    recess.rotation.x = Math.PI / 2
    for (const x of [-0.011, 0.011]) {
      const hole = addCylinder(device, 'Lubang pin', 0.0045, 0.003, [x, 0, 0.016], recessMaterial)
      hole.rotation.x = Math.PI / 2
    }
  } else {
    addBox(device, 'Tuas sakelar', 0.048, 0.064, 0.014, [0, 0, 0.016], fixtureMaterial)
  }
  return device
}

function createLightingControl(device, label, lamps) {
  const rocker = device.getObjectByName('Tuas sakelar')
  rocker.rotation.x = 0.17
  const indicator = addBox(rocker, 'Indikator sakelar', 0.021, 0.004, 0.002, [0, -0.015, 0.008], recessMaterial)
  let isOn = false

  return {
    label,
    toggle() {
      isOn = !isOn
      rocker.rotation.x = isOn ? -0.17 : 0.17
      indicator.material = isOn ? switchOnMaterial : recessMaterial
      for (const { diffuser, light } of lamps) {
        diffuser.material = isOn ? diffuserOnMaterial : diffuserOffMaterial
        light.visible = isOn
      }
      return isOn
    },
  }
}

function createCeilingLamp(fixtures, label, x, z, beamAngle, mountY = beamSoffitY, targetY = floorY) {
  const lamp = new THREE.Group()
  lamp.name = label
  lamp.position.set(x, mountY, z)
  lamp.userData.deviceType = 'light'
  fixtures.add(lamp)

  addCylinder(lamp, 'Dudukan lampu', 0.135, 0.038, [0, -0.019, 0], fixtureMaterial)
  const diffuser = addCylinder(lamp, 'Difuser lampu', 0.117, 0.029, [0, -0.045, 0], diffuserOffMaterial)
  const light = new THREE.SpotLight('#fff2dc', 160, 6, THREE.MathUtils.degToRad(beamAngle), 0.67)
  light.name = 'Cahaya lampu'
  light.position.y = -0.065
  light.target.position.y = targetY - mountY
  light.visible = false
  lamp.add(light, light.target)
  return { diffuser, light }
}

function renderCircuit(circuit) {
  const group = new THREE.Group()
  group.name = circuit.id + ' — ' + circuit.label
  const solid = new THREE.MeshStandardMaterial({
    color: circuit.color, emissive: circuit.color, emissiveIntensity: 0.21, roughness: 0.66,
  })
  const concealed = new THREE.MeshBasicMaterial({
    color: circuit.color, transparent: true, opacity: 0.64, depthTest: false, depthWrite: false, toneMapped: false,
  })
  const boxMaterial = new THREE.MeshStandardMaterial({ color: '#e3e5de', roughness: 0.68 })
  const axis = new THREE.Vector3(0, 1, 0)
  for (const { a, b, kind, label } of circuit.segments) {
    const start = new THREE.Vector3(...a)
    const span = new THREE.Vector3(...b).sub(start)
    const length = span.length()
    const rotation = new THREE.Quaternion().setFromUnitVectors(axis, span.clone().normalize())
    const buried = kind === 'concealed'
    const count = buried ? Math.max(1, Math.ceil(length / 0.13)) : 1
    for (let part = 0; part < count; part += 1) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, length / count * (buried ? 0.63 : 1), 10),
        buried ? concealed : solid,
      )
      mesh.name = label
      mesh.quaternion.copy(rotation)
      mesh.position.copy(start).addScaledVector(span, (part + 0.5) / count)
      if (buried) mesh.renderOrder = 5
      group.add(mesh)
    }
  }
  for (const { at, type, label } of circuit.boxes) {
    addBox(group, label, 0.079, 0.047, 0.079, at, boxMaterial)
    const [x, y, z] = at
    addBox(group, 'Penanda ' + circuit.id, 0.036, 0.003, 0.036, [x, y + 0.025, z], solid)
    if (type === 'access') addBox(group, 'Akses plafon yang perlu disediakan', 0.079, 0.007, 0.079,
      [x, beamSoffitY - 0.006, z], solid)
  }
  return group
}

function createCeilingPanel(module) {
  const [x, , z] = module.position
  const halfWidth = module.width / 2 - beamHalfWidth
  const halfDepth = module.depth / 2 - beamHalfWidth
  const headHalfSize = BUILDING.upperColumnHeadSize / 2
  const notchDepth = headHalfSize - beamHalfWidth
  const headSpans = COLUMN_GRID_X.map((columnX) => [
    Math.max(-halfWidth, columnX - x - headHalfSize),
    Math.min(halfWidth, columnX - x + headHalfSize),
  ]).filter(([start, end]) => start < end)

  function ceilingEdge(edgeZ, notchZ) {
    const points = []
    let cursor = -halfWidth
    for (const [start, end] of headSpans) {
      if (start > cursor) points.push([cursor, edgeZ], [start, edgeZ])
      points.push([start, notchZ], [end, notchZ])
      cursor = end
    }
    if (cursor < halfWidth) points.push([cursor, edgeZ], [halfWidth, edgeZ])
    return points
  }

  const outline = [
    ...ceilingEdge(-halfDepth, -halfDepth + notchDepth),
    ...ceilingEdge(halfDepth, halfDepth - notchDepth).reverse(),
  ]
  const shape = new THREE.Shape(outline.map(([pointX, pointZ]) => new THREE.Vector2(pointX, -pointZ)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: ceilingThickness, bevelEnabled: false })
  const ceiling = new THREE.Mesh(geometry, ceilingMaterial)
  ceiling.name = `Plafon ${module.label}`
  ceiling.rotation.x = -Math.PI / 2
  ceiling.position.set(x, beamSoffitY, z)
  ceiling.castShadow = ceiling.receiveShadow = true
  return ceiling
}

export function createElectricalInstallation(canopyLighting, walls = []) {
  const fixtures = new THREE.Group()
  fixtures.name = 'Lampu, stopkontak, sakelar dan panel'
  const ceilings = new THREE.Group()
  ceilings.name = 'Plafon ruangan'
  ceilings.visible = false
  const routes = new THREE.Group()
  routes.name = 'Usulan rute pipa listrik'
  routes.visible = false
  const lightingSwitches = new Map()

  for (const module of MODULES) ceilings.add(createCeilingPanel(module))
  makeWallDevice(fixtures, panel, 'panel')
  for (const { label, lamps, control, beamAngle = 29 } of lightingZones) {
    const device = makeWallDevice(fixtures, control, 'switch')
    const zoneLamps = lamps.map(([lampLabel, x, z]) => createCeilingLamp(fixtures, lampLabel, x, z, beamAngle))
    lightingSwitches.set(device, createLightingControl(device, label, zoneLamps))
  }
  const frontOutlets = roomOutlets.slice(0, 2).flatMap(({ points }) => points)
  const rearOutlets = roomOutlets.slice(2).flatMap(({ points }) => points)
  for (const point of [...frontOutlets, ...rearOutlets, ...livingOutlets]) makeWallDevice(fixtures, point, 'outlet')

  let canopySwitch
  if (canopyLighting) {
    const switchPoint = wallPoint('Sakelar kanopi dekat pintu utama', -1.87, BUILDING.frontZ, 1.16, north)
    const device = makeWallDevice(fixtures, switchPoint, 'switch')
    const lamps = canopyLighting.mounts.map((mount, index) => createCeilingLamp(canopyLighting.parent,
      `Lampu kanopi ${index === 0 ? 'kiri' : 'kanan'}`, mount.x, mount.z, 35, mount.y, BUILDING.groundY))
    const control = createLightingControl(device, 'Kanopi', lamps)
    lightingSwitches.set(device, control)
    canopySwitch = { device, control, switchPoint }
  }

  const circuitInputs = {
    panel, lightingZones, frontOutlets, rearOutlets, livingOutlets,
    canopy: canopyLighting && { ...canopyLighting, switchPoint: canopySwitch.switchPoint },
  }
  const circuits = createElectricalPlan({ ...circuitInputs, walls })
  const surfaceCircuits = walls.length ? createElectricalPlan(circuitInputs) : circuits
  const routeModes = new Map()
  for (const [mode, plans] of [['concealed', circuits], ['surface', surfaceCircuits]]) {
    const routeGroups = new Map()
    for (const circuit of plans) {
      const group = renderCircuit(circuit)
      group.visible = mode === 'concealed'
      routeGroups.set(circuit.id, group)
      routes.add(group)
    }
    routeModes.set(mode, { plans, routeGroups })
  }
  const crossings = projectedCrossings(circuits)
  const crossingMarkers = new THREE.Group()
  crossingMarkers.name = 'Penanda persilangan proyeksi tanpa sambungan'
  crossingMarkers.visible = false
  const circle = new THREE.TorusGeometry(0.042, 0.004, 5, 16)
  const ringMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff', depthWrite: false, toneMapped: false })
  for (const crossing of crossings) {
    const mark = new THREE.Mesh(circle, ringMaterial)
    mark.name = crossing.codes.join(' / ') + ' · beda elevasi'
    mark.position.set(...crossing.at)
    mark.position.y += 0.025
    mark.rotation.x = -Math.PI / 2
    mark.userData.circuits = crossing.codes
    crossingMarkers.add(mark)
  }
  routes.add(crossingMarkers)
  const canopyLights = canopySwitch && { ...canopySwitch, routes: routeModes.get('concealed').routeGroups.get('L2') }
  return { ceilings, fixtures, routes, lightingSwitches, canopyLights, circuits, surfaceCircuits, routeModes, crossings, crossingMarkers }
}
