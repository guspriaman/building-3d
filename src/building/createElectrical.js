import * as THREE from 'three'
import { BUILDING, BEDROOM_DOORS, gridAtRow, LEFT, HALL, RIGHT, FRONT, MIDDLE, REAR, MODULES, ENSUITE, wallFaceOffset } from './layout.js'
import { ceilingMaterial } from './materials.js'
import { createElectricalPlan, projectedCrossings } from './electrical-plan.js'

const floorY = BUILDING.floorThickness + BUILDING.floorTileThickness
const beamSoffitY = BUILDING.wallHeight - BUILDING.upperRingBeamHeight / 2
const beamTopY = BUILDING.wallHeight + BUILDING.upperRingBeamHeight / 2
const beamHalfWidth = BUILDING.upperRingBeamWidth / 2
const ceilingThickness = 0.018
const deviceWallOffset = BUILDING.wallThickness / 2 + 0.025
const frontCeilingZ = FRONT.center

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
      wallPoint('Stopkontak meja kerja kamar 2', RIGHT.right, MIDDLE.center - 0.76, 0.95, west),
      wallPoint('Stopkontak umum kamar 2', HALL.right, MIDDLE.center + 0.42, 0.35, east),
    ],
  },
  {
    points: [
      wallPoint('Stopkontak nakas kamar utama', LEFT.left, MIDDLE.front - 0.55, 0.68, east),
      wallPoint('Stopkontak meja kerja kamar utama', LEFT.right - 0.86, MIDDLE.front, 0.95, north),
    ],
  },
  {
    points: [
      wallPoint('Stopkontak sisi lorong kamar 3', HALL.right, REAR.front - 1.82, 0.35, east),
      wallPoint('Stopkontak meja kerja kamar 3', RIGHT.right - 0.78, REAR.front, 0.95, north),
    ],
  },
  {
    points: [
      wallPoint('Stopkontak dinding kiri ruang makan', LEFT.left, REAR.front - 1.82, 0.35, east),
      wallPoint('Stopkontak dinding belakang ruang makan', -3.08, BUILDING.backZ, 0.35, south),
    ],
  },
]
const livingOutlets = [
  wallPoint('Stopkontak TV', LEFT.center, MIDDLE.front, 0.95, south),
  wallPoint('Stopkontak ujung sofa dinding kiri', LEFT.left, FRONT.back + 1.25, 0.50, east),
  {
    ...wallPoint('Stopkontak antara jendela kiri dan pintu utama', -1.83, BUILDING.frontZ, 0.90, north),
    riserOffset: 0.38, surfaceOffset: 0.18, transitionCap: 3.47,
  },
]
const lightingZones = [
  {
    label: 'Kamar 2',
    lamps: [['Lampu utama kamar 2', RIGHT.center, MIDDLE.center]],
    control: wallPoint('Sakelar kamar 2', HALL.right, BEDROOM_DOORS.second.z + 0.72, 1.16, east),
  },
  {
    label: 'Kamar utama',
    lamps: [['Lampu kamar utama', LEFT.center, MIDDLE.center]],
    control: wallPoint('Sakelar kamar utama', BEDROOM_DOORS.master.x - 0.72, MIDDLE.back, 1.16, south),
  },
  {
    label: 'Kamar mandi dalam',
    lamps: [['Lampu kamar mandi', ENSUITE.centerX, ENSUITE.centerZ]],
    control: wallPoint('Sakelar luar kamar mandi', ENSUITE.right, ENSUITE.front - 0.31, 1.16, east),
    beamAngle: 18,
  },
  {
    label: 'Kamar 3',
    lamps: [['Lampu utama kamar 3', RIGHT.center, REAR.center]],
    control: wallPoint('Sakelar kamar 3', HALL.right, REAR.front - 1.60, 1.16, east),
  },
  {
    label: 'Ruang makan',
    lamps: [['Lampu ruang makan', LEFT.center, REAR.center]],
    control: wallPoint('Sakelar ruang makan', BEDROOM_DOORS.master.x - 0.96, REAR.front, 1.16, north),
  },
  {
    label: 'Lorong',
    lamps: [['Lampu lorong tengah', HALL.center, MIDDLE.center], ['Lampu lorong belakang', HALL.center, REAR.center]],
    control: wallPoint('Sakelar lorong', HALL.left, MIDDLE.front - 0.36, 1.16, east),
    beamAngle: 24,
  },
  {
    label: 'Taman depan',
    lamps: [
      ['Lampu taman sejajar tiang kiri', -1.5, frontCeilingZ],
      ['Lampu taman sejajar tiang kanan', 1.5, frontCeilingZ],
    ],
    control: wallPoint('Sakelar area depan', 2.02, BUILDING.frontZ, 1.16, north),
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

function createCeilingPanel(module, bathroom = false) {
  const [x, , z] = module.position
  const halfWidth = module.width / 2 - beamHalfWidth
  const halfDepth = module.depth / 2 - beamHalfWidth
  const headHalfSize = BUILDING.upperColumnHeadSize / 2
  const notchDepth = headHalfSize - beamHalfWidth
  function ceilingEdge(edgeZ, notchZ) {
    const isFacade = module.type === 'front' && edgeZ > 0
    const headSpans = gridAtRow(isFacade ? 0 : 1).map((columnX) => [
      Math.max(-halfWidth, columnX - x - headHalfSize),
      Math.min(halfWidth, columnX - x + headHalfSize),
    ]).filter(([start, end]) => start < end)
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

  let outline = [
    ...ceilingEdge(-halfDepth, -halfDepth + notchDepth),
    ...ceilingEdge(halfDepth, halfDepth - notchDepth).reverse(),
  ]
  if (module.id === 'middle-left-bedroom') {
    const dx = ENSUITE.right - x
    const dz = ENSUITE.front - z
    const edge = bathroom ? dx - wallFaceOffset : dx + wallFaceOffset
    const end = bathroom ? dz - wallFaceOffset : dz + wallFaceOffset
    // Kedua panel mengikuti muka partisi dan takikan kepala kolom A3.
    outline = bathroom ? [
      [-halfWidth, -halfDepth + notchDepth], [-halfWidth + notchDepth, -halfDepth + notchDepth],
      [-halfWidth + notchDepth, -halfDepth], [edge, -halfDepth],
      [edge, end], [-halfWidth, end],
    ] : [
      [-halfWidth, end], [edge, end], [edge, -halfDepth],
      ...ceilingEdge(-halfDepth, -halfDepth + notchDepth).filter(([u]) => u > edge),
      ...ceilingEdge(halfDepth, halfDepth - notchDepth).reverse(),
    ]
  }
  const shape = new THREE.Shape(outline.map(([pointX, pointZ]) => new THREE.Vector2(pointX, -pointZ)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: ceilingThickness, bevelEnabled: false })
  const ceiling = new THREE.Mesh(geometry, ceilingMaterial)
  ceiling.name = bathroom ? 'Plafon kamar mandi dalam' : `Plafon ${module.label}`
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
  ceilings.add(createCeilingPanel(MODULES.find(module => module.id === 'middle-left-bedroom'), true))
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
    const lamps = canopyLighting.mounts.map((mount, index) => createCeilingLamp(mount.parent,
      `Lampu kanopi ${index === 0 ? 'kiri' : 'kanan'}`, mount.x, mount.z, 35, mount.y, BUILDING.groundY))
    const control = createLightingControl(device, 'Kanopi', lamps)
    lightingSwitches.set(device, control)
    canopySwitch = { device, control, switchPoint, lamps }
  }

  const circuitInputs = {
    panel, lightingZones, frontOutlets, rearOutlets, livingOutlets,
    canopy: canopyLighting && { ...canopyLighting, switchPoint: canopySwitch.switchPoint },
  }
  const circuits = createElectricalPlan({ ...circuitInputs, walls })
  const surfaceCircuits = walls.length ? createElectricalPlan(circuitInputs) : [...circuits]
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
  // Keep a single switch and pair of lamps. Only L2 changes between canopy sizes.
  const cache = new Map()
  function setCanopyLighting(lighting) {
    if (!canopySwitch || !lighting) return
    const { lamps, switchPoint } = canopySwitch
    lighting.mounts.forEach(({ x, y, z, parent }, i) => {
      const fixture = lamps[i].light.parent
      if (fixture.parent !== parent) parent.add(fixture)
      fixture.position.set(x, y, z)
      lamps[i].light.target.position.y = BUILDING.groundY - y
    })
    for (const [mode, { routeGroups, plans }] of routeModes) {
      const index = plans.findIndex(plan => plan.id === 'L2')
      const previous = routeGroups.get('L2')
      if (!cache.has(mode)) cache.set(mode, new Map([[canopyLighting, { plan: plans[index], group: previous }]]))
      const variants = cache.get(mode)
      if (!variants.has(lighting)) {
        const inputs = { ...circuitInputs, canopy: { ...lighting, switchPoint } }
        if (mode === 'concealed') inputs.walls = walls
        const plan = createElectricalPlan(inputs).find(c => c.id === 'L2')
        variants.set(lighting, { plan, group: renderCircuit(plan) })
      }
      const { plan, group } = variants.get(lighting)
      if (group === previous) continue
      routes.remove(previous)
      group.visible = previous.visible
      routes.add(group)
      routeGroups.set('L2', group)
      plans[index] = plan
    }
  }
  const canopyLights = canopySwitch && { ...canopySwitch, get routes() { return routeModes.get('concealed').routeGroups.get('L2') } }
  return { ceilings, fixtures, routes, lightingSwitches, canopyLights, setCanopyLighting, circuits, surfaceCircuits, routeModes, crossings, crossingMarkers }
}
