import * as THREE from 'three'
import { BUILDING, COLUMN_GRID_X, MODULES } from './layout.js'

const floorY = BUILDING.floorThickness + BUILDING.floorTileThickness
const beamSoffitY = BUILDING.wallHeight - BUILDING.upperRingBeamHeight / 2
const beamTopY = BUILDING.wallHeight + BUILDING.upperRingBeamHeight / 2
const beamHalfWidth = BUILDING.upperRingBeamWidth / 2
const ceilingThickness = 0.018
const lightingY = beamTopY + 0.037
const outletsY = beamTopY + 0.061
const deviceWallOffset = BUILDING.wallThickness / 2 + 0.025
const riserInset = beamHalfWidth + 0.08 - deviceWallOffset
const wallTurnY = beamSoffitY - 0.04
const lightingTrunkX = 0.20
const outletTrunkX = -0.20
const frontCeilingZ = 3

const ceilingMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86 })
const fixtureMaterial = new THREE.MeshStandardMaterial({ color: '#dddcd4', metalness: 0.22, roughness: 0.48 })
const diffuserOffMaterial = new THREE.MeshStandardMaterial({ color: '#deded8', roughness: 0.42 })
const diffuserOnMaterial = new THREE.MeshStandardMaterial({
  color: '#fff5d3', emissive: '#ffd58c', emissiveIntensity: 2.4, roughness: 0.35,
})
const plateMaterial = new THREE.MeshStandardMaterial({ color: '#f7f6ee', roughness: 0.48 })
const recessMaterial = new THREE.MeshStandardMaterial({ color: '#485359', roughness: 0.64 })
const switchOnMaterial = new THREE.MeshBasicMaterial({ color: '#3dd7a5', toneMapped: false })
const lightingRouteMaterial = new THREE.MeshBasicMaterial({ color: '#c97617' })
const outletRouteMaterial = new THREE.MeshBasicMaterial({ color: '#008fbe' })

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
    label,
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
    routeZ: -1.22,
    points: [
      wallPoint('Stopkontak meja kerja', -4.5, -1.46, 0.95, east),
      wallPoint('Stopkontak umum ruang kerja', -1.5, -1.22, 0.35, west),
    ],
  },
  {
    routeZ: -1.22,
    points: [
      wallPoint('Stopkontak sisi dalam kamar depan kanan', 1.5, -0.47, 0.35, east),
      wallPoint('Stopkontak sisi luar kamar depan kanan', 4.5, -1.80, 0.35, west),
    ],
  },
  ...[-1, 1].map((side) => {
    const room = `kamar belakang ${side < 0 ? 'kiri' : 'kanan'}`
    return {
      routeZ: -4.82,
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
  wallPoint('Stopkontak antara jendela kiri dan pintu utama', -1.83, 5, 0.90, north),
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
    control: wallPoint('Sakelar area depan', 1.90, 5, 1.16, north),
    controlOffsetX: 0.145,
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

function addPath(group, name, points, material) {
  const line = new THREE.Group()
  line.name = name
  group.add(line)
  for (let index = 1; index < points.length; index += 1) {
    const start = new THREE.Vector3(...points[index - 1])
    const end = new THREE.Vector3(...points[index])
    const span = end.clone().sub(start)
    const length = span.length()
    if (length < 0.0001) continue

    const segment = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, length, 8), material)
    segment.position.copy(start).addScaledVector(span, 0.5)
    segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), span.normalize())
    line.add(segment)
  }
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
  ceiling.receiveShadow = true
  return ceiling
}

function wallDropPoints(point, height, offsetX = 0) {
  // Turn toward the room below the beam, then rise clear of its inside face.
  const wallX = point.x + offsetX
  const riserX = wallX + Math.sin(point.facing) * riserInset
  const riserZ = point.z + Math.cos(point.facing) * riserInset
  return [
    [riserX, height, riserZ], [riserX, wallTurnY, riserZ],
    [wallX, wallTurnY, point.z], [wallX, point.y, point.z], [point.x, point.y, point.z],
  ]
}

function addWallDrop(group, point, height, branchZ, material, offsetX) {
  const points = wallDropPoints(point, height, offsetX)
  const [riserX] = points[0]
  addPath(group, `Turun ke ${point.label.toLowerCase()}`, [
    [riserX, height, branchZ], ...points,
  ], material)
  return riserX
}

function addCanopyLighting(fixtures, canopy, frontBranchStartX) {
  const switchPoint = wallPoint('Sakelar kanopi dekat pintu utama', -1.87, BUILDING.frontZ, 1.16, north)
  const device = makeWallDevice(fixtures, switchPoint, 'switch')
  const routes = new THREE.Group()
  routes.name = 'Jalur lampu kanopi'
  const { x } = switchPoint
  const [left, right] = canopy.mounts
  const lampZ = canopy.facadeZ + left.z
  const branchY = left.y - 0.026

  addWallDrop(routes, switchPoint, lightingY, frontCeilingZ, lightingRouteMaterial)
  addPath(routes, 'Cabang dari jalur induk ke kanopi', [
    [frontBranchStartX, lightingY, frontCeilingZ], [x, lightingY, frontCeilingZ],
    [x, lightingY, canopy.exitZ], [x, canopy.transitY, canopy.exitZ],
    [x, canopy.transitY, lampZ], [x, branchY, lampZ],
  ], lightingRouteMaterial)
  addPath(routes, 'Jalur di bawah rangka menuju lampu kanopi', [
    [left.x, branchY, lampZ], [right.x, branchY, lampZ],
  ], lightingRouteMaterial)

  const lamps = canopy.mounts.map((mount, index) => {
    const side = index === 0 ? 'kiri' : 'kanan'
    addPath(routes, `Sambungan lampu kanopi ${side}`, [
      [mount.x, branchY, lampZ], [mount.x, mount.y - 0.018, lampZ],
    ], lightingRouteMaterial)
    return createCeilingLamp(canopy.parent, `Lampu kanopi ${side}`, mount.x, mount.z, 35, mount.y, BUILDING.groundY)
  })
  return { device, routes, control: createLightingControl(device, 'Kanopi', lamps) }
}

export function createElectricalInstallation(canopyLighting) {
  const fixtures = new THREE.Group()
  fixtures.name = 'Lampu, stopkontak, sakelar dan panel'
  const ceilings = new THREE.Group()
  ceilings.name = 'Plafon ruangan'
  ceilings.visible = false
  const routes = new THREE.Group()
  routes.name = 'Usulan jalur di atas plafon'
  routes.visible = false
  const lightingSwitches = new Map()

  for (const module of MODULES) {
    ceilings.add(createCeilingPanel(module))
  }

  makeWallDevice(fixtures, panel, 'panel')
  const panelTop = { ...panel, y: panel.y + 0.19 }
  addPath(routes, 'Jalur penerangan dari panel utama', [
    ...wallDropPoints(panelTop, lightingY).reverse(), [panel.x, lightingY, frontCeilingZ],
  ], lightingRouteMaterial)
  addPath(routes, 'Jalur induk penerangan di lorong', [
    [lightingTrunkX, lightingY, frontCeilingZ], [lightingTrunkX, lightingY, -4.5],
  ], lightingRouteMaterial)
  const outletFeedX = panel.x + 0.05
  addPath(routes, 'Jalur induk stopkontak dari panel utama', [
    ...wallDropPoints({ ...panelTop, x: outletFeedX }, outletsY).reverse(),
    [outletFeedX, outletsY, frontCeilingZ], [outletTrunkX, outletsY, frontCeilingZ],
    [outletTrunkX, outletsY, -4.82],
  ], outletRouteMaterial)
  const lightingRows = new Map()
  recordLightingBranch(frontCeilingZ, panel.x)
  for (const { label, lamps, control, controlOffsetX, beamAngle = 29 } of lightingZones) {
    const [, , rowZ] = lamps[0]
    const device = makeWallDevice(fixtures, control, 'switch')
    const riserX = addWallDrop(routes, control, lightingY, rowZ, lightingRouteMaterial, controlOffsetX)
    recordLightingBranch(rowZ, riserX)
    const zoneLamps = lamps.map(([lampLabel, x, z]) => {
      recordLightingBranch(z, x)
      addPath(routes, `Cabang ${lampLabel.toLowerCase()}`, [
        [x, lightingY, z], [x, beamSoffitY, z],
      ], lightingRouteMaterial)
      return createCeilingLamp(fixtures, lampLabel, x, z, beamAngle)
    })
    lightingSwitches.set(device, createLightingControl(device, label, zoneLamps))
  }
  for (const [z, [minX, maxX]] of lightingRows) {
    addPath(routes, `Cabang melintang penerangan Z ${z} m`, [
      [minX, lightingY, z], [maxX, lightingY, z],
    ], lightingRouteMaterial)
  }
  const canopyLights = canopyLighting
    ? addCanopyLighting(fixtures, canopyLighting, lightingRows.get(frontCeilingZ)[0])
    : null
  if (canopyLights) {
    routes.add(canopyLights.routes)
    lightingSwitches.set(canopyLights.device, canopyLights.control)
  }

  function recordLightingBranch(z, x) {
    const [minX, maxX] = lightingRows.get(z) ?? [lightingTrunkX, lightingTrunkX]
    lightingRows.set(z, [Math.min(minX, x), Math.max(maxX, x)])
  }

  for (const { points, routeZ } of roomOutlets) {
    const taps = points.map((point) => {
      makeWallDevice(fixtures, point, 'outlet')
      return addWallDrop(routes, point, outletsY, routeZ, outletRouteMaterial)
    })
    const minX = Math.min(outletTrunkX, ...taps)
    const maxX = Math.max(outletTrunkX, ...taps)
    addPath(routes, `Cabang stopkontak ${points[0].label.toLowerCase().replace('stopkontak ', '')}`, [
      [minX, outletsY, routeZ], [maxX, outletsY, routeZ],
    ], outletRouteMaterial)
  }
  const livingBranchZ = 1.45
  const livingTaps = livingOutlets.map((point) => {
    makeWallDevice(fixtures, point, 'outlet')
    return addWallDrop(routes, point, outletsY, livingBranchZ, outletRouteMaterial)
  })
  addPath(routes, 'Cabang stopkontak ruang tamu', [
    [outletTrunkX, outletsY, livingBranchZ],
    [Math.min(...livingTaps), outletsY, livingBranchZ],
  ], outletRouteMaterial)

  return { ceilings, fixtures, routes, lightingSwitches, canopyLights }
}
