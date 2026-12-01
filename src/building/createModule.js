import * as THREE from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

import { BUILDING, COLUMN_GRID_X, COLUMN_GRID_Z, HIP_ROOF } from './layout.js'
import {
  apronMaterial,
  asphaltMaterial,
  batakoMaterial,
  beddingMaterial,
  canopyCoverMaterial,
  clerestoryFrameMaterial,
  columnMaterial,
  doorFrameMaterial,
  doorHardwareMaterial,
  doorMaterial,
  doorPanelMaterial,
  frameMaterial,
  floorGroutMaterial,
  floorTileAlternateMaterial,
  floorTileMaterial,
  foundationMaterial,
  furnitureDarkMaterial,
  furnitureWoodMaterial,
  glassMaterial,
  glazingGasketMaterial,
  mapBoxSurface,
  mattressMaterial,
  mortarMaterial,
  sofaMaterial,
  sillMaterial,
  structuralBeamMaterial,
  wallMaterial,
  whitePlasterMaterial,
  windowHardwareMaterial,
} from './materials.js'

function addBox(group, { width, height, depth, x = 0, y = 0, z = 0, material, radius = 0 }) {
  const geometry = radius
    ? new RoundedBoxGeometry(width, height, depth, 3, radius)
    : new THREE.BoxGeometry(width, height, depth)
  if (!radius) mapBoxSurface(geometry, material, width, height, depth)
  const mesh = new THREE.Mesh(geometry, material)

  mesh.position.set(x, y, z)
  mesh.castShadow = material !== glassMaterial
  mesh.receiveShadow = true
  group.add(mesh)

  return mesh
}

function getWallOrientation(moduleId) {
  const isAlongZ = moduleId.startsWith('wall-left-')
    || moduleId.startsWith('wall-right-')
    || moduleId.startsWith('wall-interior-')

  return isAlongZ ? 'z' : 'x'
}

function createBatakoBlocksForBox(mesh, orientation) {
  const blockLength = 0.2
  const blockHeight = 0.15
  const mortarThickness = 0.01
  const horizontalPitch = blockLength + mortarThickness
  const verticalPitch = blockHeight + mortarThickness
  const parameters = mesh.geometry.parameters
  const horizontalLength = orientation === 'x' ? parameters.width : parameters.depth
  const horizontalCenter = orientation === 'x' ? mesh.position.x : mesh.position.z
  const normalCenter = orientation === 'x' ? mesh.position.z : mesh.position.x
  const wallDepth = orientation === 'x' ? parameters.depth : parameters.width
  const horizontalMin = horizontalCenter - horizontalLength / 2
  const horizontalMax = horizontalCenter + horizontalLength / 2
  const verticalMin = mesh.position.y - parameters.height / 2
  const verticalMax = mesh.position.y + parameters.height / 2
  const blocks = []
  const firstCourse = Math.floor(verticalMin / verticalPitch) - 1
  const lastCourse = Math.ceil(verticalMax / verticalPitch)

  for (let course = firstCourse; course <= lastCourse; course += 1) {
    const courseMin = course * verticalPitch
    const courseMax = courseMin + blockHeight
    const yMin = Math.max(verticalMin, courseMin)
    const yMax = Math.min(verticalMax, courseMax)
    const height = yMax - yMin

    if (height <= 0.0001) continue

    const bondOffset = Math.abs(course % 2) * horizontalPitch / 2
    const firstBlock = Math.floor((horizontalMin - bondOffset) / horizontalPitch) - 1
    const lastBlock = Math.ceil((horizontalMax - bondOffset) / horizontalPitch)

    for (let blockIndex = firstBlock; blockIndex <= lastBlock; blockIndex += 1) {
      const blockMin = blockIndex * horizontalPitch + bondOffset
      const blockMax = blockMin + blockLength
      const uMin = Math.max(horizontalMin, blockMin)
      const uMax = Math.min(horizontalMax, blockMax)
      const length = uMax - uMin

      if (length <= 0.0001) continue

      blocks.push({
        course,
        blockIndex,
        horizontal: (uMin + uMax) / 2,
        vertical: (yMin + yMax) / 2,
        normal: normalCenter,
        length,
        height,
        depth: wallDepth + 0.006,
      })
    }
  }

  return blocks
}

function addBatakoLayoutToWall(group) {
  const orientation = getWallOrientation(group.userData.moduleId)
  const wallBoxes = group.children.filter(
    (child) => child.material === wallMaterial && child.geometry?.type === 'BoxGeometry',
  )
  const blocks = wallBoxes.flatMap((mesh) => createBatakoBlocksForBox(mesh, orientation))

  if (blocks.length === 0) return

  for (const mesh of wallBoxes) {
    mesh.material = mortarMaterial
    mesh.visible = true
  }

  const geometry = new THREE.BoxGeometry(1, 1, 1)
  const instances = new THREE.InstancedMesh(geometry, batakoMaterial, blocks.length)
  const dummy = new THREE.Object3D()
  const colors = [
    new THREE.Color('#9b5a32'),
    new THREE.Color('#a9683c'),
    new THREE.Color('#884a2b'),
  ]

  blocks.forEach((block, index) => {
    if (orientation === 'x') {
      dummy.position.set(block.horizontal, block.vertical, block.normal)
      dummy.scale.set(block.length, block.height, block.depth)
    } else {
      dummy.position.set(block.normal, block.vertical, block.horizontal)
      dummy.scale.set(block.depth, block.height, block.length)
    }

    dummy.updateMatrix()
    instances.setMatrixAt(index, dummy.matrix)
    instances.setColorAt(index, colors[Math.abs(block.course + block.blockIndex) % colors.length])
  })

  instances.name = `${group.userData.label} — batako 15 × 20 cm`
  instances.castShadow = true
  instances.receiveShadow = true
  instances.instanceMatrix.needsUpdate = true
  if (instances.instanceColor) instances.instanceColor.needsUpdate = true
  group.userData.batakoFaceSize = {
    height: 0.15,
    length: 0.2,
    mortarIncluded: true,
    mortarThickness: 0.01,
  }
  group.userData.batakoPieces = blocks.length
  group.add(instances)
}

function recordWallFinishPanels(group) {
  const orientation = getWallOrientation(group.userData.moduleId)
  const wallBoxes = group.children.filter(
    (child) => child.material === wallMaterial && child.geometry?.type === 'BoxGeometry',
  )

  group.userData.wallFinishPanels = wallBoxes.map((mesh) => ({
    orientation,
    width: mesh.geometry.parameters.width,
    height: mesh.geometry.parameters.height,
    depth: mesh.geometry.parameters.depth,
    x: mesh.position.x,
    y: mesh.position.y,
    z: mesh.position.z,
  }))
}

function makeRearWallWhite(group) {
  for (const child of group.children) {
    if (child.material === wallMaterial && child.geometry?.type === 'BoxGeometry') {
      child.material = whitePlasterMaterial
    }
  }

  group.userData.usesExistingKitchenWall = true
  group.userData.finish = 'Dinding dapur putih tanpa batako baru'
}

const wallFinishThickness = 0.018
const batakoFaceProjection = 0.003
const skirtingMaterial = new THREE.MeshStandardMaterial({ color: '#d7d3c9', roughness: 0.71 })

function createWallFinishComponent(wall) {
  const group = createComponent({
    id: `finish-${wall.userData.moduleId}`,
    label: `Lapisan putih — ${wall.userData.label}`,
    componentType: 'wallFinish',
    position: wall.userData.assembled.toArray(),
    explodeDistance: 9,
  })
  const finishThickness = wallFinishThickness
  const batakoProjection = wall.userData.usesExistingKitchenWall ? 0 : batakoFaceProjection
  const wallId = wall.userData.moduleId
  const outside = wallId === 'wall-front-facade' || wallId.startsWith('wall-right-') ? 1
    : wallId.startsWith('wall-back-') || wallId.startsWith('wall-left-') ? -1 : 0

  for (const panel of wall.userData.wallFinishPanels ?? []) {
    const alongX = panel.orientation === 'x'
    const closerToFloor = panel.y - panel.height / 2 < 0.06
    if (panel.orientation === 'x') {
      const faceOffset = panel.depth / 2 + batakoProjection + finishThickness / 2

      for (const direction of [-1, 1]) {
        addBox(group, {
          width: panel.width,
          height: panel.height,
          depth: finishThickness,
          x: panel.x,
          y: panel.y,
          z: panel.z + direction * faceOffset,
          material: whitePlasterMaterial,
        })
      }
    } else {
      const faceOffset = panel.width / 2 + batakoProjection + finishThickness / 2

      for (const direction of [-1, 1]) {
        addBox(group, {
          width: finishThickness,
          height: panel.height,
          depth: panel.depth,
          x: panel.x + direction * faceOffset,
          y: panel.y,
          z: panel.z,
          material: whitePlasterMaterial,
        })
      }
    }
    if (closerToFloor) {
      const offset = (alongX ? panel.depth : panel.width) / 2 + batakoProjection + finishThickness + 0.0075
      for (const direction of [-1, 1]) {
        if (direction === outside) continue
        addBox(group, {
          width: alongX ? panel.width : 0.015,
          height: 0.076,
          depth: alongX ? 0.015 : panel.depth,
          x: panel.x + (alongX ? 0 : direction * offset),
          y: finishedFloorHeight + 0.038,
          z: panel.z + (alongX ? direction * offset : 0),
          material: skirtingMaterial,
        }).name = 'Lis bawah dinding'
      }
    }
  }

  group.userData.finishThickness = finishThickness
  group.userData.removable = true
  group.userData.sourceWallId = wall.userData.moduleId
  return group
}

function getExplodedPosition(position, distance) {
  const [x, y, z] = position
  const length = Math.hypot(x, z)

  if (length < 0.01) return [0, y, distance]

  return [x + (x / length) * distance, y, z + (z / length) * distance]
}

function createComponent({ id, label, componentType, position, explodeDistance = 5 }) {
  const group = new THREE.Group()
  const exploded = getExplodedPosition(position, explodeDistance)

  group.name = label
  group.position.fromArray(position)
  group.userData = {
    moduleId: id,
    label,
    componentType,
    assembled: new THREE.Vector3(...position),
    exploded: new THREE.Vector3(...exploded),
    isBuildingModule: true,
  }

  return group
}


function addHardware(group, geometry, x, y, z, material = doorHardwareMaterial) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  group.add(mesh)
  return mesh
}

const finishedFloorHeight = BUILDING.floorThickness + BUILDING.floorTileThickness

function addDoorLeaf(assembly, { label, left, right, height, hingeSide, outward = false, archHeight }) {
  const thickness = 0.045
  const bottom = finishedFloorHeight + 0.012
  const width = right - left
  const pivot = new THREE.Group()
  pivot.name = label
  pivot.position.set(hingeSide < 0 ? left : right, 0, (outward ? 1 : -1) * thickness / 2)
  pivot.userData.opening = {
    label,
    isOpen: false,
    axis: 'y',
    openAngle: hingeSide * (outward ? 1 : -1) * THREE.MathUtils.degToRad(92),
  }
  assembly.add(pivot)

  const leaf = new THREE.Group()
  leaf.position.set(-hingeSide * width / 2, 0, -pivot.position.z)
  pivot.add(leaf)
  if (archHeight) {
    const shape = new THREE.Shape()
    shape.moveTo(-width / 2, bottom)
    shape.lineTo(width / 2, bottom)
    shape.absarc(0, archHeight, width / 2, 0, Math.PI)
    shape.closePath()
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 24 })
    const uv = geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, (uv.getX(i) + width / 2) / width, uv.getY(i) / height)
    }
    geometry.translate(0, 0, -thickness / 2)
    const mesh = new THREE.Mesh(geometry, doorMaterial)
    mesh.castShadow = mesh.receiveShadow = true
    leaf.add(mesh)
  } else {
    addBox(leaf, { width, height: height - bottom, depth: thickness, y: (height + bottom) / 2, material: doorMaterial })
  }

  const panelHeight = archHeight ?? height
  for (const side of [-1, 1]) {
    for (const { center, span } of [{ center: 0.265, span: 0.31 }, { center: 0.72, span: 0.39 }]) {
      const y = panelHeight * center
      const panelWidth = width - 0.25
      const h = panelHeight * span
      addBox(leaf, { width: panelWidth, height: h, depth: 0.012, y, z: side * 0.025, material: doorFrameMaterial })
      addBox(leaf, { width: panelWidth - 0.045, height: h - 0.045, depth: 0.012, y, z: side * 0.032, material: doorPanelMaterial })
    }

    const handleX = -hingeSide * (width / 2 - 0.095)
    const rosette = addHardware(leaf, new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16), handleX, 1.04, side * 0.026)
    rosette.rotation.x = Math.PI / 2
    const spindle = addHardware(leaf, new THREE.CylinderGeometry(0.013, 0.013, 0.054, 12), handleX, 1.04, side * 0.054)
    spindle.rotation.x = Math.PI / 2
    const lever = addHardware(leaf, new THREE.CapsuleGeometry(0.012, 0.105, 4, 10), handleX + hingeSide * 0.048, 1.04, side * 0.078)
    lever.rotation.z = Math.PI / 2
    const lock = addHardware(leaf, new THREE.CylinderGeometry(0.018, 0.018, 0.013, 12), handleX, 0.95, side * 0.026)
    lock.rotation.x = Math.PI / 2
  }

  for (const y of [0.23, 1.06, (archHeight ?? height) - 0.22]) {
    addHardware(pivot, new THREE.CylinderGeometry(0.012, 0.012, 0.092, 12), 0, y, 0)
    addBox(pivot, { width: 0.044, height: 0.07, depth: 0.006, x: -hingeSide * 0.027, y, material: doorHardwareMaterial })
    addBox(assembly, {
      width: 0.037, height: 0.085, depth: 0.008,
      x: pivot.position.x + hingeSide * 0.023, y, z: pivot.position.z,
      material: doorHardwareMaterial,
    })
  }

  addBox(leaf, {
    width: 0.007, height: 0.115, depth: 0.029,
    x: -hingeSide * width / 2, y: 1.02, material: doorHardwareMaterial,
  })
  return pivot
}

function recordOpeningHead(wall, { x = 0, z = 0, y, width, angle = 0, highWindow = false, kind, bottom, openingTop }) {
  const heads = wall.userData.openingHeads ??= []
  heads.push({ x, z, y, width, alongZ: Math.abs(Math.sin(angle)) > 0.5, highWindow, kind, bottom, openingTop })
}

function addDoorAssembly(wall, { x = 0, z = 0, angle = 0, width, height, hingeSide = -1, double = false, archHeight, label, exterior = false, outward = false, ventilationHeight = 0 }) {
  const assembly = new THREE.Group()
  assembly.position.set(x, 0, z)
  assembly.rotation.y = angle
  wall.add(assembly)

  const jamb = 0.044
  const reveal = 0.006
  const clearEdge = width / 2 - jamb - reveal
  const head = archHeight ?? height
  const frameHeight = head + ventilationHeight
  recordOpeningHead(wall, { x, z, y: height + ventilationHeight, width, angle,
    kind: 'door', bottom: 0, openingTop: height })
  for (const side of [-1, 1]) {
    const jambX = side * (width - jamb) / 2
    addBox(assembly, { width: jamb, height: frameHeight, depth: 0.145, x: jambX, y: frameHeight / 2, material: doorFrameMaterial })
    for (const face of [-1, 1]) {
      addBox(assembly, { width: 0.065, height: frameHeight, depth: 0.018, x: side * width / 2, y: frameHeight / 2, z: face * 0.084, material: doorPanelMaterial })
    }
    addBox(assembly, { width: 0.012, height: head, depth: 0.014, x: side * (clearEdge + 0.002), y: head / 2, z: outward ? -0.031 : 0.031, material: doorFrameMaterial })
  }

  if (archHeight) {
    const shape = new THREE.Shape()
    shape.absarc(0, archHeight, width / 2 + 0.031, 0, Math.PI)
    shape.absarc(0, archHeight, width / 2 - jamb, Math.PI, 0, true)
    shape.closePath()
    const trim = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
      depth: 0.186, bevelEnabled: false, curveSegments: 32,
    }), doorFrameMaterial)
    trim.position.z = -0.093
    trim.castShadow = trim.receiveShadow = true
    assembly.add(trim)
  } else {
    addBox(assembly, { width: width + 0.065, height: jamb, depth: 0.186, y: height - jamb / 2, material: doorFrameMaterial })
  }

  if (ventilationHeight > 0) {
    addBox(assembly, { width, height: jamb, depth: 0.145, y: frameHeight - jamb / 2, material: doorFrameMaterial })
    for (const level of [0.18, 0.37, 0.56, 0.75]) {
      const louver = addBox(assembly, {
        width: width - jamb * 2, height: 0.025, depth: 0.09,
        y: head + ventilationHeight * level, material: frameMaterial,
      })
      louver.rotation.x = 0.38
    }
  }

  if (exterior) {
    addBox(assembly, {
      width, height: finishedFloorHeight, depth: 0.24,
      y: finishedFloorHeight / 2, material: sillMaterial,
    })
  }

  const leafHeight = height - (archHeight ? 0 : jamb + reveal)
  const leaves = double
    ? [
        addDoorLeaf(assembly, { label: 'pintu utama kiri', left: -clearEdge, right: -0.004, height: leafHeight, hingeSide: -1 }),
        addDoorLeaf(assembly, { label: 'pintu utama kanan', left: 0.004, right: clearEdge, height: leafHeight, hingeSide: 1 }),
      ]
    : [addDoorLeaf(assembly, { label, left: -clearEdge, right: clearEdge, height: leafHeight, hingeSide, outward, archHeight })]
  const openingLeaves = wall.userData.openingLeaves ??= []
  openingLeaves.push(...leaves)
  const passages = wall.userData.passages ??= []
  passages.push({ assembly, clearWidth: clearEdge * 2, leaves })
}

function addWindowSashGlazing(sash, { width, height, rows, material }) {
  const stile = 0.033
  const rail = 0.033
  const depth = 0.039
  const rowSpacing = (height - rail) / rows

  for (const side of [-1, 1]) {
    addBox(sash, {
      width: stile, height, depth, x: side * (width - stile) / 2, material,
    })
  }
  for (let row = 0; row <= rows; row += 1) {
    addBox(sash, {
      width: width - 2 * stile, height: rail, depth,
      y: (row - rows / 2) * rowSpacing, material,
    })
  }

  const paneWidth = width - 2 * stile
  const paneHeight = rowSpacing - rail
  const seal = 0.008
  for (let row = 0; row < rows; row += 1) {
    const centerY = (row + 0.5 - rows / 2) * rowSpacing
    const glass = addBox(sash, {
      width: paneWidth, height: paneHeight, depth: 0.007, y: centerY, material: glassMaterial,
    })
    glass.castShadow = false
    for (const side of [-1, 1]) {
      for (const face of [-1, 1]) {
        addBox(sash, {
          width: seal, height: paneHeight, depth: 0.009,
          x: side * (paneWidth - seal) / 2, y: centerY, z: face * 0.01,
          material: glazingGasketMaterial,
        })
        addBox(sash, {
          width: paneWidth - 2 * seal, height: seal, depth: 0.009,
          y: centerY + side * (paneHeight - seal) / 2, z: face * 0.01,
          material: glazingGasketMaterial,
        })
      }
    }
  }
}

function addWindowHardware(frame, pivot, sash, { hingeSide, topHung, width, height }) {
  const material = windowHardwareMaterial
  const span = topHung ? width : height
  for (const position of [-span * 0.32, span * 0.32]) {
    // The frame plate stays fixed while the hinge pin and sash plate follow the leaf.
    const pin = addHardware(pivot, new THREE.CylinderGeometry(0.009, 0.009, 0.066, 12),
      topHung ? position : 0, topHung ? 0 : position, 0, material)
    if (topHung) pin.rotation.z = Math.PI / 2

    addBox(frame, {
      width: topHung ? 0.055 : 0.028,
      height: topHung ? 0.028 : 0.055,
      depth: 0.009,
      x: pivot.position.x + (topHung ? position : hingeSide * 0.016),
      y: pivot.position.y + (topHung ? 0.017 : position),
      z: pivot.position.z - 0.006,
      material,
    })
    addBox(pivot, {
      width: topHung ? 0.047 : 0.024,
      height: topHung ? 0.024 : 0.047,
      depth: 0.027,
      x: topHung ? position : -hingeSide * 0.014,
      y: topHung ? -0.014 : position,
      z: -0.015,
      material,
    })
  }

  const handle = new THREE.Group()
  handle.position.set(topHung ? 0 : -hingeSide * (width / 2 - 0.017),
    topHung ? -height / 2 + 0.017 : 0, -0.019)
  if (topHung) handle.rotation.z = Math.PI / 2
  sash.add(handle)
  addBox(handle, { width: 0.026, height: 0.105, depth: 0.01, z: -0.004, material })
  const leverStem = addHardware(handle, new THREE.CylinderGeometry(0.009, 0.009, 0.032, 12),
    0, 0.02, -0.025, material)
  leverStem.rotation.x = Math.PI / 2
  addHardware(handle, new THREE.CapsuleGeometry(0.008, 0.057, 4, 10), 0, -0.009, -0.04, material)
  for (const y of [-0.04, 0.04]) {
    const screw = addHardware(handle, new THREE.CylinderGeometry(0.0035, 0.0035, 0.003, 8),
      0, y, -0.01, doorHardwareMaterial)
    screw.rotation.x = Math.PI / 2
  }
}

function addDetailedWindow(wall, { x = 0, y, angle = 0, width, height, columns, rows, material = frameMaterial }) {
  const topHung = rows === 1
  recordOpeningHead(wall, { x, y: y + height / 2, width, angle, highWindow: topHung,
    kind: 'window', bottom: y - height / 2, openingTop: y + height / 2 })
  const group = new THREE.Group()
  group.position.set(x, y, 0)
  group.rotation.y = angle
  wall.add(group)

  const label = topHung ? 'jendela tinggi' : 'jendela depan ' + (x < 0 ? 'kiri' : 'kanan')
  const frame = topHung ? 0.045 : 0.063
  const cellWidth = (width - frame) / columns

  for (let column = 0; column <= columns; column += 1) {
    addBox(group, { width: frame, height, depth: 0.142, x: (column - columns / 2) * cellWidth, material })
  }
  for (const side of [-1, 1]) {
    addBox(group, { width, height: frame, depth: 0.139, y: side * (height - frame) / 2, material })
  }

  const sashWidth = cellWidth - frame - 0.016
  const sashHeight = height - 2 * frame - 0.016
  const openingLeaves = wall.userData.openingLeaves ??= []
  const panelLabels = ['panel kiri', 'panel tengah', 'panel kanan']
  for (let column = 0; column < columns; column += 1) {
    const centerX = (column + 0.5 - columns / 2) * cellWidth
    const hingeSide = column === columns - 1 ? 1 : -1
    const hingeX = topHung ? 0 : hingeSide * sashWidth / 2
    const hingeY = topHung ? sashHeight / 2 : 0
    const pivot = new THREE.Group()
    pivot.name = label + ' ' + panelLabels[column]
    pivot.position.set(centerX + hingeX, hingeY, 0.075)
    pivot.userData.opening = {
      label: pivot.name,
      isOpen: false,
      axis: topHung ? 'x' : 'y',
      openAngle: THREE.MathUtils.degToRad(topHung ? -35 : hingeSide * 75),
    }
    group.add(pivot)
    openingLeaves.push(pivot)

    const sash = new THREE.Group()
    sash.position.set(-hingeX, -hingeY, -0.029)
    pivot.add(sash)
    addWindowSashGlazing(sash, { width: sashWidth, height: sashHeight, rows, material })
    addWindowHardware(group, pivot, sash, { width: sashWidth, height: sashHeight, topHung, hingeSide })
  }

  const sill = addBox(group, { width: width + 0.14, height: 0.038, depth: 0.23, y: -height / 2 - 0.015, z: 0.05, material: sillMaterial })
  sill.rotation.x = 0.055
  addBox(group, { width: width + 0.095, height: 0.027, depth: 0.13, y: height / 2 + 0.016, z: 0.041, material })
}

function addHorizontalFrontVentilation(group, { centerX, centerY, width, frontZ }) {
  const height = 0.2
  recordOpeningHead(group, { x: centerX, z: frontZ, y: centerY + height / 2, width,
    kind: 'vent', bottom: centerY - height / 2, openingTop: centerY + height / 2 })
  const frameThickness = 0.035
  const faceZ = frontZ + 0.12

  addBox(group, {
    width: width - frameThickness * 2,
    height: height - frameThickness * 2,
    depth: 0.04,
    x: centerX,
    y: centerY,
    z: frontZ + 0.085,
    material: glassMaterial,
  })

  for (const x of [centerX - width / 2 + frameThickness / 2, centerX + width / 2 - frameThickness / 2]) {
    addBox(group, {
      width: frameThickness,
      height,
      depth: 0.08,
      x,
      y: centerY,
      z: faceZ,
      material: frameMaterial,
    })
  }

  for (const y of [centerY - height / 2 + frameThickness / 2, centerY + height / 2 - frameThickness / 2]) {
    addBox(group, {
      width,
      height: frameThickness,
      depth: 0.08,
      x: centerX,
      y,
      z: faceZ,
      material: frameMaterial,
    })
  }

  // Kisi tegak menjaga ventilasi memanjang tetap terbaca sebagai bukaan udara.
  for (const ratio of [-0.25, 0, 0.25]) {
    addBox(group, {
      width: 0.025,
      height: height - frameThickness * 2,
      depth: 0.065,
      x: centerX + width * ratio,
      y: centerY,
      z: faceZ + 0.01,
      material: frameMaterial,
    })
  }
}

function addFacade(group, width) {
  const thickness = BUILDING.wallThickness
  const height = BUILDING.wallHeight
  const frontZ = 0
  const doorWidth = BUILDING.doorWidth
  const doorHeight = BUILDING.doorHeight
  const windowWidth = 1.8
  const windowHeight = 2
  const windowY = 1.5
  const windowCenters = [-3, 3]
  const ventilationHeight = 0.2
  const openingToVentilationGap = 0.3
  const ventilationBottom = doorHeight + openingToVentilationGap
  const ventilationTop = ventilationBottom + ventilationHeight
  const ventilationY = (ventilationBottom + ventilationTop) / 2
  const outerWallWidth = width / 2 - (Math.abs(windowCenters[0]) + windowWidth / 2)
  const innerWallWidth = Math.abs(windowCenters[0]) - windowWidth / 2 - doorWidth / 2
  const facadePieces = [
    { width: outerWallWidth, x: -width / 2 + outerWallWidth / 2 },
    { width: innerWallWidth, x: -doorWidth / 2 - innerWallWidth / 2 },
    { width: innerWallWidth, x: doorWidth / 2 + innerWallWidth / 2 },
    { width: outerWallWidth, x: width / 2 - outerWallWidth / 2 },
  ]

  for (const piece of facadePieces) {
    addBox(group, {
      width: piece.width,
      height,
      depth: thickness,
      x: piece.x,
      y: height / 2,
      z: frontZ,
      material: wallMaterial,
    })
  }

  addBox(group, {
    width: doorWidth,
    height: ventilationBottom - doorHeight,
    depth: thickness,
    y: doorHeight + (ventilationBottom - doorHeight) / 2,
    z: frontZ,
    material: wallMaterial,
  })
  addBox(group, {
    width: doorWidth,
    height: height - ventilationTop,
    depth: thickness,
    y: ventilationTop + (height - ventilationTop) / 2,
    z: frontZ,
    material: wallMaterial,
  })

  const windowBottom = windowY - windowHeight / 2
  const windowTop = windowY + windowHeight / 2

  for (const x of windowCenters) {
    addBox(group, {
      width: windowWidth,
      height: windowBottom,
      depth: thickness,
      x,
      y: windowBottom / 2,
      z: frontZ,
      material: wallMaterial,
    })
    addBox(group, {
      width: windowWidth,
      height: ventilationBottom - windowTop,
      depth: thickness,
      x,
      y: windowTop + (ventilationBottom - windowTop) / 2,
      z: frontZ,
      material: wallMaterial,
    })
    addBox(group, {
      width: windowWidth,
      height: height - ventilationTop,
      depth: thickness,
      x,
      y: ventilationTop + (height - ventilationTop) / 2,
      z: frontZ,
      material: wallMaterial,
    })
  }

  addDoorAssembly(group, { width: doorWidth, height: doorHeight, double: true, exterior: true })

  for (const x of windowCenters) {
    addDetailedWindow(group, { x, y: windowY, width: windowWidth, height: windowHeight, columns: 3, rows: 3 })

    addHorizontalFrontVentilation(group, {
      centerX: x,
      centerY: ventilationY,
      width: windowWidth,
      frontZ,
    })
  }

  addHorizontalFrontVentilation(group, {
    centerX: 0,
    centerY: ventilationY,
    width: doorWidth,
    frontZ,
  })

  group.userData.frontOpeningLayout = {
    windowCenters,
    windowWidth,
    windowHeight,
    doorWidth,
    doorHeight,
    ventilationHeight,
    openingToVentilationGap,
    ventilationBottom,
    ventilationTop,
  }
}

function createSolidWall({ id, label, width, depth, position }) {
  const group = createComponent({
    id,
    label,
    componentType: 'wall',
    position,
    explodeDistance: 5.5,
  })

  addBox(group, {
    width,
    height: BUILDING.wallHeight,
    depth,
    y: BUILDING.wallHeight / 2,
    material: wallMaterial,
  })

  return group
}

function addClerestoryWallAlongZ(group, depth, outwardDirection) {
  const thickness = BUILDING.wallThickness
  const wallHeight = BUILDING.wallHeight
  const windowBottom = 2.5
  const windowHeight = 0.5
  const windowTop = windowBottom + windowHeight
  const openingLength = depth - 0.5
  const endWallLength = (depth - openingLength) / 2

  addBox(group, {
    width: thickness,
    height: windowBottom,
    depth,
    y: windowBottom / 2,
    material: wallMaterial,
  })
  addBox(group, {
    width: thickness,
    height: wallHeight - windowTop,
    depth,
    y: windowTop + (wallHeight - windowTop) / 2,
    material: wallMaterial,
  })

  for (const z of [-(openingLength + endWallLength) / 2, (openingLength + endWallLength) / 2]) {
    addBox(group, {
      width: thickness,
      height: windowHeight,
      depth: endWallLength,
      y: windowBottom + windowHeight / 2,
      z,
      material: wallMaterial,
    })
  }

  addDetailedWindow(group, {
    y: windowBottom + windowHeight / 2, angle: outwardDirection * Math.PI / 2,
    width: openingLength, height: windowHeight, columns: 3, rows: 1, material: clerestoryFrameMaterial,
  })
}

function addClerestoryWallAlongX(group, width, outwardDirection) {
  const thickness = BUILDING.wallThickness
  const wallHeight = BUILDING.wallHeight
  const windowBottom = 2.5
  const windowHeight = 0.5
  const windowTop = windowBottom + windowHeight
  const openingLength = width - 0.5
  const endWallLength = (width - openingLength) / 2

  addBox(group, {
    width,
    height: windowBottom,
    depth: thickness,
    y: windowBottom / 2,
    material: wallMaterial,
  })
  addBox(group, {
    width,
    height: wallHeight - windowTop,
    depth: thickness,
    y: windowTop + (wallHeight - windowTop) / 2,
    material: wallMaterial,
  })

  for (const x of [-(openingLength + endWallLength) / 2, (openingLength + endWallLength) / 2]) {
    addBox(group, {
      width: endWallLength,
      height: windowHeight,
      depth: thickness,
      x,
      y: windowBottom + windowHeight / 2,
      material: wallMaterial,
    })
  }

  addDetailedWindow(group, {
    y: windowBottom + windowHeight / 2, angle: outwardDirection > 0 ? 0 : Math.PI,
    width: openingLength, height: windowHeight, columns: 3, rows: 1, material: clerestoryFrameMaterial,
  })
}

function createClerestoryWall({ id, label, orientation, length, position, outwardDirection }) {
  const group = createComponent({
    id,
    label,
    componentType: 'wall',
    position,
    explodeDistance: 5.5,
  })

  if (orientation === 'z') {
    addClerestoryWallAlongZ(group, length, outwardDirection)
  } else {
    addClerestoryWallAlongX(group, length, outwardDirection)
  }

  return group
}

function addBedroomDoorWall(group, width, doorOffset, handleDirection) {
  const thickness = BUILDING.wallThickness
  const wallHeight = BUILDING.wallHeight
  const doorWidth = 1
  const doorHeight = 2
  const ventilationHeight = 0.5
  const openingHeight = doorHeight + ventilationHeight
  const wallLeft = -width / 2
  const wallRight = width / 2
  const doorLeft = doorOffset - doorWidth / 2
  const doorRight = doorOffset + doorWidth / 2
  const leftWallWidth = doorLeft - wallLeft
  const rightWallWidth = wallRight - doorRight

  addBox(group, {
    width: leftWallWidth,
    height: wallHeight,
    depth: thickness,
    x: wallLeft + leftWallWidth / 2,
    y: wallHeight / 2,
    material: wallMaterial,
  })
  addBox(group, {
    width: rightWallWidth,
    height: wallHeight,
    depth: thickness,
    x: doorRight + rightWallWidth / 2,
    y: wallHeight / 2,
    material: wallMaterial,
  })
  addBox(group, {
    width: doorWidth,
    height: wallHeight - openingHeight,
    depth: thickness,
    x: doorOffset,
    y: openingHeight + (wallHeight - openingHeight) / 2,
    material: wallMaterial,
  })

  addDoorAssembly(group, {
    x: doorOffset, width: doorWidth, height: doorHeight, hingeSide: -handleDirection, label: 'pintu kamar', ventilationHeight,
  })
}

function createBedroomDoorWall({ id, label, width, position, doorOffset, handleDirection }) {
  const group = createComponent({
    id,
    label,
    componentType: 'wall',
    position,
    explodeDistance: 5.5,
  })

  addBedroomDoorWall(group, width, doorOffset, handleDirection)
  return group
}

function addCorridorFacingBedroomDoor(group, depth, doorOffset, outwardDirection) {
  const thickness = BUILDING.wallThickness
  const wallHeight = BUILDING.wallHeight
  const doorWidth = 1
  const doorHeight = 2
  const ventilationHeight = 0.5
  const openingHeight = doorHeight + ventilationHeight
  const wallBack = -depth / 2
  const wallFront = depth / 2
  const doorBack = doorOffset - doorWidth / 2
  const doorFront = doorOffset + doorWidth / 2
  const backWallDepth = doorBack - wallBack
  const frontWallDepth = wallFront - doorFront

  addBox(group, {
    width: thickness,
    height: wallHeight,
    depth: backWallDepth,
    y: wallHeight / 2,
    z: wallBack + backWallDepth / 2,
    material: wallMaterial,
  })
  addBox(group, {
    width: thickness,
    height: wallHeight,
    depth: frontWallDepth,
    y: wallHeight / 2,
    z: doorFront + frontWallDepth / 2,
    material: wallMaterial,
  })
  addBox(group, {
    width: thickness,
    height: wallHeight - openingHeight,
    depth: doorWidth,
    y: openingHeight + (wallHeight - openingHeight) / 2,
    z: doorOffset,
    material: wallMaterial,
  })

  addDoorAssembly(group, {
    z: doorOffset, angle: outwardDirection * Math.PI / 2,
    width: doorWidth, height: doorHeight, hingeSide: -outwardDirection, label: 'pintu kamar', ventilationHeight,
  })
}

function createCorridorDoorWall({ id, label, depth, position, doorOffset, outwardDirection }) {
  const group = createComponent({
    id,
    label,
    componentType: 'wall',
    position,
    explodeDistance: 5.5,
  })

  addCorridorFacingBedroomDoor(group, depth, doorOffset, outwardDirection)
  return group
}

function createRearExitWall({ width, position }) {
  const thickness = BUILDING.wallThickness
  const wallHeight = BUILDING.wallHeight
  const doorWidth = 1
  const straightHeight = 2
  const archRadius = 0.5
  const sideWallWidth = (width - doorWidth) / 2
  const group = createComponent({
    id: 'wall-back-2',
    label: 'Dinding belakang lorong dengan pintu keluar lengkung',
    componentType: 'wall',
    position,
    explodeDistance: 5.5,
  })

  for (const x of [-(doorWidth + sideWallWidth) / 2, (doorWidth + sideWallWidth) / 2]) {
    addBox(group, {
      width: sideWallWidth,
      height: wallHeight,
      depth: thickness,
      x,
      y: wallHeight / 2,
      material: wallMaterial,
    })
  }

  // Susunan strip rapat membentuk bukaan setengah lingkaran pada dinding.
  const archSegments = 32
  const stripWidth = doorWidth / archSegments
  for (let index = 0; index < archSegments; index += 1) {
    const x = -doorWidth / 2 + stripWidth * (index + 0.5)
    const archY = straightHeight + Math.sqrt(archRadius ** 2 - x ** 2)
    const stripHeight = wallHeight - archY

    addBox(group, {
      width: stripWidth + 0.002,
      height: stripHeight,
      depth: thickness,
      x,
      y: archY + stripHeight / 2,
      material: wallMaterial,
    })
  }

  addDoorAssembly(group, {
    angle: Math.PI, width: doorWidth, height: straightHeight + archRadius, archHeight: straightHeight,
    label: 'pintu belakang', exterior: true, outward: true,
  })

  return group
}

export function createWallComponents() {
  const walls = []
  const columnSize = BUILDING.columnSize
  const thickness = BUILDING.wallThickness
  const facade = createComponent({
    id: 'wall-front-facade',
    label: 'Dinding fasad depan',
    componentType: 'wall',
    position: [0, 0, BUILDING.frontZ],
    explodeDistance: 6,
  })

  addFacade(facade, BUILDING.width)
  walls.push(facade)

  const depthSegments = [
    { key: 'front', label: 'depan', center: 3, length: 4 },
    { key: 'middle', label: 'tengah', center: -1, length: 4 },
    { key: 'rear', label: 'belakang', center: -4.5, length: 3 },
  ]

  for (const side of [
    { key: 'left', label: 'kiri', x: -BUILDING.width / 2, outwardDirection: -1 },
    { key: 'right', label: 'kanan', x: BUILDING.width / 2, outwardDirection: 1 },
  ]) {
    for (const segment of depthSegments) {
      const wallDefinition = {
        id: `wall-${side.key}-${segment.key}`,
        label: `Dinding luar ${side.label} ${segment.label}`,
        position: [side.x, 0, segment.center],
      }

      if (segment.key === 'front') {
        walls.push(createSolidWall({
          ...wallDefinition,
          width: thickness,
          depth: segment.length - columnSize,
        }))
      } else {
        walls.push(createClerestoryWall({
          ...wallDefinition,
          orientation: 'z',
          length: segment.length - columnSize,
          outwardDirection: side.outwardDirection,
        }))
      }
    }
  }

  for (const [index, x] of [-3, 0, 3].entries()) {
    const wallDefinition = {
      id: `wall-back-${index + 1}`,
      label: `Dinding belakang panel ${index + 1}`,
      position: [x, 0, BUILDING.backZ],
    }

    if (index === 1) {
      walls.push(createRearExitWall({
        width: 3 - columnSize,
        position: wallDefinition.position,
      }))
    } else {
      walls.push(createSolidWall({
        ...wallDefinition,
        width: 3 - columnSize,
        depth: thickness,
      }))
    }
  }

  for (const z of [1, -3]) {
    for (const x of [-3, 3]) {
      const rowLabel = z === 1 ? 'depan' : 'belakang'
      const sideLabel = x < 0 ? 'kiri' : 'kanan'

      if (z === 1) {
        const doorOffset = x < 0 ? -0.62 : 0.62
        walls.push(createBedroomDoorWall({
          id: `wall-partition-${rowLabel}-${sideLabel}`,
          label: x < 0 ? 'Dinding ruang kerja dengan pintu' : 'Dinding kamar depan kanan dengan pintu',
          width: 3 - columnSize,
          position: [x, 0, z],
          doorOffset,
          handleDirection: doorOffset < 0 ? 1 : -1,
        }))
      } else {
        walls.push(createSolidWall({
          id: `wall-partition-${rowLabel}-${sideLabel}`,
          label: `Dinding pemisah kamar ${rowLabel} ${sideLabel}`,
          width: 3 - columnSize,
          depth: thickness,
          position: [x, 0, z],
        }))
      }
    }
  }

  const interiorSegments = [
    { key: 'middle', label: 'tengah', center: -1, length: 4 },
    { key: 'rear', label: 'belakang', center: -4.5, length: 3 },
  ]

  for (const side of [
    { key: 'left', label: 'kiri', x: -1.5, corridorDirection: 1 },
    { key: 'right', label: 'kanan', x: 1.5, corridorDirection: -1 },
  ]) {
    for (const segment of interiorSegments) {
      const wallDefinition = {
        id: `wall-interior-${side.key}-${segment.key}`,
        position: [side.x, 0, segment.center],
      }

      if (segment.key === 'middle') {
        walls.push(createSolidWall({
          ...wallDefinition,
          label: side.key === 'left' ? 'Dinding dalam ruang kerja' : 'Dinding dalam kamar depan kanan',
          width: thickness,
          depth: segment.length - columnSize,
        }))
      } else {
        walls.push(createCorridorDoorWall({
          ...wallDefinition,
          label: `Dinding kamar belakang ${side.label} menghadap lorong`,
          depth: segment.length - columnSize,
          doorOffset: 0.62,
          outwardDirection: side.corridorDirection,
        }))
      }
    }
  }

  for (const wall of walls) {
    recordWallFinishPanels(wall)

    if (wall.userData.moduleId.startsWith('wall-back-')) {
      makeRearWallWhite(wall)
    } else {
      addBatakoLayoutToWall(wall)
    }
  }

  return walls
}

export function createWallFinishComponents(walls) {
  return walls.map(createWallFinishComponent)
}

function addLineGuide(group, positions, material, label) {
  const geometry = new LineSegmentsGeometry()
  geometry.setPositions(positions)
  const guide = new LineSegments2(geometry, material)
  guide.name = label + ' — ' + group.userData.label
  guide.computeLineDistances()
  guide.visible = false
  guide.raycast = () => {}
  group.add(guide)
  return guide
}

function addWallGuides(walls, wallFinishes, getSegments, { color, label }) {
  const material = new LineMaterial({
    color,
    linewidth: 5,
    dashed: true,
    dashSize: 0.23,
    gapSize: 0.11,
    toneMapped: false,
  })
  const guides = []

  for (const wall of walls) {
    const segments = getSegments(wall)
    if (!segments?.length) continue

    const finish = wallFinishes.find((component) => component.userData.sourceWallId === wall.userData.moduleId)
    const bounds = new THREE.Box3().setFromObject(finish)
    const projection = 0.007
    const positions = segments.flatMap(({ start, end, alongZ }) => {
      const axis = alongZ ? 'x' : 'z'
      const min = bounds.min[axis] - wall.position[axis] - projection
      const max = bounds.max[axis] - wall.position[axis] + projection
      return [min, max].flatMap((face) => alongZ
        ? [face, start[1], start[2], face, end[1], end[2]]
        : [start[0], start[1], face, end[0], end[1], face])
    })

    guides.push(addLineGuide(wall, positions, material, label))
  }

  return guides
}

function horizontalWallSegment({ x, z, y, width, alongZ }) {
  const halfX = alongZ ? 0 : width / 2
  const halfZ = alongZ ? width / 2 : 0
  return { start: [x - halfX, y, z - halfZ], end: [x + halfX, y, z + halfZ], alongZ }
}

export function addFrontWallBeamGuides(walls, wallFinishes) {
  const sideWallIds = new Set(['wall-left-front', 'wall-right-front'])
  return addWallGuides(walls.filter((wall) => sideWallIds.has(wall.userData.moduleId)), wallFinishes, (wall) => {
    const { x, y, z, depth } = wall.userData.wallFinishPanels[0]
    return [horizontalWallSegment({ x, z, y, width: depth, alongZ: true })]
  }, { color: '#bd460e', label: 'Sumbu balok pengaku tengah' })
}

// Keep the guide lines clear of the opening trim.
const openingGuideOffset = 0.045

export function addLintelGuides(walls, wallFinishes) {
  return addWallGuides(walls, wallFinishes, (wall) =>
    wall.userData.openingHeads?.map((head) => horizontalWallSegment({ ...head, y: head.y + openingGuideOffset })),
  { color: '#2056bb', label: 'Lokasi kajian lintel' })
}

function openingSides({ x, z, width, alongZ }, offset = 0) {
  return [-1, 1].map((side) => {
    const distance = side * (width / 2 + offset)
    return { x: x + (alongZ ? 0 : distance), z: z + (alongZ ? distance : 0) }
  })
}

function openingJambSegments(wall) {
  const jambs = new Map()
  for (const head of wall.userData.openingHeads ?? []) {
    const { y, alongZ } = head
    for (const { x, z } of openingSides(head, openingGuideOffset)) {
      const key = [alongZ, x, z].join(',')
      const top = y + openingGuideOffset
      // Stacked openings on the facade share the same pair of jamb guides.
      if ((jambs.get(key)?.end[1] ?? 0) >= top) continue
      jambs.set(key, {
        start: [x, BUILDING.floorThickness, z],
        end: [x, top, z],
        alongZ,
      })
    }
  }
  return [...jambs.values()]
}

export function addOpeningJambGuides(walls, wallFinishes) {
  return addWallGuides(walls, wallFinishes, openingJambSegments,
    { color: '#007559', label: 'Lokasi kajian kolom praktis bukaan' })
}

const columnGridZ = COLUMN_GRID_Z
const gridCode = (column, row) => `${'ABCD'[column]}${row + 1}`
const columnPlinthSize = BUILDING.columnSize + 0.12

export function createColumnComponents() {
  const columns = []
  const size = BUILDING.columnSize

  for (const [rowIndex, z] of columnGridZ.entries()) {
    for (const [columnIndex, x] of COLUMN_GRID_X.entries()) {
      const code = gridCode(columnIndex, rowIndex)
      const columnHeight = BUILDING.wallHeight
      const group = createComponent({
        id: `column-${code.toLowerCase()}`,
        label: `Tiang struktur ${code} — ${columnHeight} m`,
        componentType: 'column',
        position: [x, 0, z],
        explodeDistance: 7,
      })
      group.userData.columnHeight = columnHeight

      addBox(group, {
        width: size,
        height: columnHeight - 0.24,
        depth: size,
        y: columnHeight / 2,
        material: columnMaterial,
      })
      addBox(group, {
        width: columnPlinthSize,
        height: 0.18,
        depth: columnPlinthSize,
        y: 0.09,
        material: columnMaterial,
      })
      addBox(group, {
        width: size + 0.1,
        height: 0.18,
        depth: size + 0.1,
        y: columnHeight - 0.09,
        material: columnMaterial,
      })

      columns.push(group)
    }
  }

  return columns
}

export function createFoundationComponents() {
  const foundations = []

  for (const [rowIndex, z] of columnGridZ.entries()) {
    for (const [columnIndex, x] of COLUMN_GRID_X.entries()) {
      const code = gridCode(columnIndex, rowIndex)
      const group = createComponent({
        id: `foundation-${code.toLowerCase()}`,
        label: `Poer dan pedestal pondasi ${code}`,
        componentType: 'foundation',
        position: [x, -0.55, z],
        explodeDistance: 8,
      })

      group.userData.exploded.y = 0.75
      group.userData.gridCode = code
      group.userData.preliminarySpecification = 'Poer konseptual 1,0 × 1,0 × 0,30 m'

      addBox(group, {
        width: 1,
        height: 0.3,
        depth: 1,
        y: 0.15,
        material: foundationMaterial,
      })
      addBox(group, {
        width: 0.46,
        height: 0.37,
        depth: 0.46,
        y: 0.485,
        material: structuralBeamMaterial,
      })

      foundations.push(group)
    }
  }

  return foundations
}

export function addWindowFoundationGuides(walls, foundations) {
  const footprints = foundations.map((foundation) => ({
    foundation,
    bounds: new THREE.Box3().setFromObject(foundation),
    positions: [],
  }))

  for (const wall of walls) {
    for (const head of wall.userData.openingHeads ?? []) {
      if (!head.highWindow) continue
      for (const side of openingSides(head)) {
        const x = side.x + wall.position.x
        const z = side.z + wall.position.z
        const footprint = footprints.find(({ bounds }) =>
          x >= bounds.min.x && x <= bounds.max.x && z >= bounds.min.z && z <= bounds.max.z,
        )
        if (!footprint) continue

        const { foundation, bounds, positions } = footprint
        const localX = x - foundation.position.x
        const localZ = z - foundation.position.z
        // Draw a plan-view symbol above the pedestal so it stays legible in the exploded view.
        const y = bounds.max.y - foundation.position.y + 0.025
        const mark = 0.09
        positions.push(
          0, y, 0, localX, y, localZ,
          localX - mark, y, localZ - mark, localX + mark, y, localZ + mark,
          localX - mark, y, localZ + mark, localX + mark, y, localZ - mark,
        )
      }
    }
  }

  const material = new LineMaterial({ color: '#af287f', linewidth: 5, toneMapped: false })
  return footprints
    .filter(({ positions }) => positions.length > 0)
    .map(({ foundation, positions }) => addLineGuide(foundation, positions, material, 'Kajian poer bersama jendela tinggi'))
}

function addStructuralGridBeams(group, beamHeight, beamWidth, material) {
  function nameBeam(mesh, axis, from, to, span) {
    mesh.userData.sloof = { axis, from, to, span }
    mesh.name = `Sloof ${from}–${to}`
  }

  for (const [row, z] of columnGridZ.entries()) {
    for (let index = 1; index < COLUMN_GRID_X.length; index += 1) {
      const startX = COLUMN_GRID_X[index - 1]
      const endX = COLUMN_GRID_X[index]
      const mesh = addBox(group, {
        width: endX - startX,
        height: beamHeight,
        depth: beamWidth,
        x: (startX + endX) / 2,
        z,
        material,
      })
      nameBeam(mesh, 'x', gridCode(index - 1, row), gridCode(index, row), endX - startX)
    }
  }

  for (const [column, x] of COLUMN_GRID_X.entries()) {
    for (let index = 1; index < columnGridZ.length; index += 1) {
      const frontZ = columnGridZ[index - 1]
      const backZ = columnGridZ[index]
      const mesh = addBox(group, {
        width: beamWidth,
        height: beamHeight,
        depth: frontZ - backZ,
        x,
        z: (frontZ + backZ) / 2,
        material,
      })
      nameBeam(mesh, 'z', gridCode(column, index - 1), gridCode(column, index), frontZ - backZ)
    }
  }
}

function addUpperRingBeamGrid(group, beamHeight, beamWidth, material) {
  const outerColumnLines = [-4.5, 4.5]
  const corridorColumnLines = [-1.5, 1.5]

  for (const z of columnGridZ) {
    addBox(group, {
      width: BUILDING.width,
      height: beamHeight,
      depth: beamWidth,
      z,
      material,
    })
  }

  for (const x of outerColumnLines) {
    addBox(group, {
      width: beamWidth,
      height: beamHeight,
      depth: BUILDING.depth,
      x,
      z: (BUILDING.frontZ + BUILDING.backZ) / 2,
      material,
    })
  }

  // Balok lorong berakhir di batas ruang tamu.
  for (const x of corridorColumnLines) {
    addBox(group, {
      width: beamWidth,
      height: beamHeight,
      depth: 1 - BUILDING.backZ,
      x,
      z: (1 + BUILDING.backZ) / 2,
      material,
    })
  }

}

export function createFoundationBeamComponent() {
  const beamHeight = 0.25
  const group = createComponent({
    id: 'foundation-tie-beam-grid',
    label: 'Jaringan sloof pengikat pondasi',
    componentType: 'foundationBeam',
    position: [0, BUILDING.floorThickness - beamHeight / 2, 0],
    explodeDistance: 10,
  })

  group.userData.exploded.set(0, 1.1, 12)
  group.userData.preliminarySpecification = 'Sloof konseptual dua arah. Puncak sejajar dasar ubin pada model.'
  addStructuralGridBeams(group, beamHeight, 0.2, structuralBeamMaterial)
  return group
}

const upperRingBeamHeight = BUILDING.upperRingBeamHeight
const upperColumnHeadHeight = 0.28

export function createUpperRingBeamComponent() {
  const group = createComponent({
    id: 'upper-ring-beam-grid',
    label: 'Ring balok dan kepala kolom atas',
    componentType: 'ringBeam',
    position: [0, BUILDING.wallHeight, 0],
    explodeDistance: 8,
  })

  group.userData.exploded.set(0, BUILDING.wallHeight + 4.5, 0)
  group.userData.preliminarySpecification = 'Ring balok menerus pada elevasi kepala tiang'
  group.userData.beamLayout = {
    transverseRows: columnGridZ.map((z) => ({ z, height: BUILDING.wallHeight })),
    fullHeightSides: [-4.5, 4.5],
    corridorLines: [-1.5, 1.5],
    corridorZRange: [BUILDING.backZ, 1],
    livingRoomLongitudinalBeams: 0,
  }
  addUpperRingBeamGrid(group, upperRingBeamHeight, BUILDING.upperRingBeamWidth, structuralBeamMaterial)

  for (const x of COLUMN_GRID_X) {
    for (const z of columnGridZ) {
      addBox(group, {
        width: BUILDING.upperColumnHeadSize,
        height: upperColumnHeadHeight,
        depth: BUILDING.upperColumnHeadSize,
        x,
        z,
        material: structuralBeamMaterial,
      })
    }
  }

  return group
}

const canopyFacadeZ = BUILDING.frontZ + BUILDING.wallThickness / 2 + batakoFaceProjection + wallFinishThickness
const canopyProjection = 3
const canopySlope = 0.10
const apronSlope = 0.015
const apronFinishY = (depth) => finishedFloorHeight - 0.035 - apronSlope * depth

function slopeMeshAlongZ(mesh, slope) {
  const positions = mesh.geometry.getAttribute('position')
  for (let index = 0; index < positions.count; index += 1) {
    positions.setY(index, positions.getY(index) - slope * positions.getZ(index))
  }
  positions.needsUpdate = true
  mesh.geometry.computeVertexNormals()
}

function createFrontPanelGeometry(width, rearDepth, frontDepth, columnEdge, thickness) {
  const halfWidth = width / 2
  const columnSetback = columnEdge - (canopyFacadeZ - BUILDING.frontZ)
  const outline = []
  let coveredX = -halfWidth
  for (const columnX of COLUMN_GRID_X) {
    const start = Math.max(-halfWidth, columnX - columnEdge)
    const end = Math.min(halfWidth, columnX + columnEdge)
    if (start >= end) continue
    if (coveredX < start) outline.push([coveredX, rearDepth], [start, rearDepth])
    outline.push([start, columnSetback], [end, columnSetback])
    coveredX = end
  }
  if (coveredX < halfWidth) outline.push([coveredX, rearDepth], [halfWidth, rearDepth])
  outline.push([halfWidth, frontDepth], [-halfWidth, frontDepth])

  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

export function createFrontSite() {
  const group = new THREE.Group()
  group.name = 'Halaman depan dan jalan raya'

  const apronCenter = canopyProjection / 2
  const joint = new THREE.MeshStandardMaterial({ color: '#a7a49e', roughness: 0.95 })
  const slabThickness = 0.16
  const slabGeometry = createFrontPanelGeometry(BUILDING.width, 0, canopyProjection, columnPlinthSize / 2 + 0.01, slabThickness)
  const slab = new THREE.Mesh(slabGeometry, apronMaterial)
  slab.name = 'Lantai beton cor bawah kanopi'
  slab.position.set(0, apronFinishY(0) - slabThickness, canopyFacadeZ)
  slab.castShadow = slab.receiveShadow = true
  slopeMeshAlongZ(slab, apronSlope)
  group.add(slab)

  for (const x of [-BUILDING.width / 6, BUILDING.width / 6]) {
    const line = addBox(group, {
      width: 0.005, height: 0.001, depth: canopyProjection - 0.18,
      x, y: apronFinishY(apronCenter + 0.09) + 0.001, z: canopyFacadeZ + apronCenter + 0.09, material: joint,
    })
    line.name = 'Garis sambungan visual lantai cor'
    line.castShadow = false
    slopeMeshAlongZ(line, apronSlope)
  }

  const roadNearZ = canopyFacadeZ + canopyProjection + 2
  const roadWidth = 6
  const roadLength = 80
  const roadTopY = BUILDING.groundY + 0.035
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

export function createFrontCanopy() {
  const group = createComponent({
    id: 'front-canopy',
    label: 'Kanopi depan',
    componentType: 'canopy',
    position: [0, 0, canopyFacadeZ],
    explodeDistance: 9,
  })
  group.userData.preliminarySpecification = 'Geometri konseptual dengan empat tiang mandiri'

  const variants = new Map([
    ['entrance', {
      label: 'Kanopi pintu utama 3,60 × 3 m',
      ...createCanopyParts({ width: 3.6, postX: 1.45, fasciaHeight: 0.075, beamHeight: 0.12, rafterCount: 5 }),
    }],
    ['facade', {
      label: 'Kanopi selebar fasad 9 × 3 m',
      ...createCanopyParts({
        width: BUILDING.width, postX: BUILDING.width / 2 - 0.32,
        fasciaHeight: 0.105, beamHeight: 0.15, rafterCount: 9, raised: true,
      }),
    }],
  ])

  function setVariant(key) {
    const variant = variants.get(key)
    group.clear()
    group.visible = Boolean(variant)
    group.userData.label = variant?.label ?? 'Kanopi depan disembunyikan'
    group.name = group.userData.label
    if (variant) group.add(variant.model)
  }

  setVariant('facade')
  return { group, setVariant, lighting: variants.get('facade').lighting }
}

function createCanopyParts({ width, postX, fasciaHeight, beamHeight, rafterCount, raised = false }) {
  const group = new THREE.Group()
  const projection = canopyProjection
  const beamFaceZ = BUILDING.frontZ + BUILDING.upperRingBeamWidth / 2
  const rearDepth = raised ? beamFaceZ + 0.046 - canopyFacadeZ : 0
  const roofEnd = raised ? projection - 0.04 : projection
  const rearRoofY = raised
    ? BUILDING.wallHeight - 0.085 + canopySlope * (HIP_ROOF.eaveFrontZ - canopyFacadeZ)
    : finishedFloorHeight + 3

  const seamMaterial = new THREE.MeshStandardMaterial({ color: '#75828a', roughness: 0.47, metalness: 0.22 })
  const coverThickness = 0.035
  const rafterHeight = 0.09
  const rearPostZ = 0.37
  const frontPostZ = projection - 0.22
  const roofY = (z) => rearRoofY - canopySlope * z

  function addCanopyPart(name, options, followsSlope = false) {
    const mesh = addBox(group, options)
    mesh.name = name
    if (followsSlope) slopeMeshAlongZ(mesh, canopySlope)
    return mesh
  }

  const centerZ = projection / 2
  const columnEdge = (raised ? BUILDING.upperColumnHeadSize : BUILDING.columnSize) / 2 + 0.015
  const columnSetback = columnEdge - (canopyFacadeZ - BUILDING.frontZ)
  const coverGeometry = createFrontPanelGeometry(width, rearDepth, roofEnd, columnEdge, coverThickness)
  const cover = new THREE.Mesh(coverGeometry, canopyCoverMaterial)
  cover.name = 'Penutup kanopi miring'
  cover.position.y = roofY(0) - coverThickness
  cover.castShadow = true
  cover.receiveShadow = true
  slopeMeshAlongZ(cover, canopySlope)
  group.add(cover)

  const seamStart = 0.18
  const seamEnd = projection - 0.08
  const seamCenter = (seamStart + seamEnd) / 2
  const panelCount = Math.round(width / 0.5)
  for (let index = 1; index < panelCount; index += 1) {
    addCanopyPart('Sambungan panel kanopi', {
      width: 0.018, height: 0.016, depth: seamEnd - seamStart,
      x: width * (index / panelCount - 0.5), y: roofY(seamCenter) + 0.007, z: seamCenter,
      material: seamMaterial,
    }, true)
  }

  const sideCenter = (roofEnd + columnSetback) / 2
  for (const side of [-1, 1]) {
    addCanopyPart('Lis sisi kanopi', {
      width: 0.045, height: fasciaHeight, depth: roofEnd - columnSetback, x: side * (width - 0.045) / 2,
      y: roofY(sideCenter) - fasciaHeight / 2, z: sideCenter, material: frameMaterial,
    }, true)
  }
  for (let index = 0; index < rafterCount; index += 1) {
    addCanopyPart('Rangka miring kanopi', {
      width: 0.06, height: rafterHeight, depth: projection - 0.16,
      x: postX * (2 * index / (rafterCount - 1) - 1), y: roofY(centerZ) - coverThickness - rafterHeight / 2,
      z: centerZ, material: frameMaterial,
    }, true)
  }

  for (const [row, z] of [['dekat fasad', rearPostZ], ['depan', frontPostZ]]) {
    const beamTop = roofY(z) - coverThickness - rafterHeight
    const postTop = beamTop - beamHeight
    addCanopyPart(`Balok kanopi ${row}`, {
      width: 2 * postX + 0.18, height: beamHeight, depth: 0.16,
      y: beamTop - beamHeight / 2, z, material: frameMaterial,
    }, true)

    for (const [side, x] of [['kiri', -postX], ['kanan', postX]]) {
      const baseHeight = 0.02
      const baseY = apronFinishY(z)
      const baseTop = baseY + baseHeight
      const base = addCanopyPart(`Dudukan tiang kanopi ${row} ${side}`, {
        width: 0.23, height: baseHeight, depth: 0.23, x,
        y: baseY + baseHeight / 2, z, material: frameMaterial,
      })
      slopeMeshAlongZ(base, apronSlope)
      for (const dx of [-0.082, 0.082]) {
        for (const dz of [-0.082, 0.082]) {
          const bolt = addHardware(group, new THREE.CylinderGeometry(0.011, 0.013, 0.014, 6),
            x + dx, apronFinishY(z + dz) + baseHeight + 0.006, z + dz, windowHardwareMaterial)
          bolt.name = 'Detail visual baut pelat dudukan kanopi'
        }
      }
      addCanopyPart(`Tiang kanopi ${row} ${side}`, {
        width: 0.12, height: postTop - baseTop, depth: 0.12, x,
        y: (baseTop + postTop) / 2, z, material: frameMaterial,
      })
    }
  }

  if (!raised) {
    const edgeZ = projection - 0.025
    addCanopyPart('Lis tepi depan kanopi', {
      width, height: fasciaHeight, depth: 0.05, y: roofY(edgeZ) - fasciaHeight / 2, z: edgeZ,
      material: frameMaterial,
    }, true)
    return { model: group }
  }

  addCanopyGutter(group, width, projection, postX, frontPostZ, roofY(roofEnd))
  const lampZ = 1.55
  const lampY = roofY(lampZ) - coverThickness - rafterHeight
  return {
    model: group,
    lighting: {
      parent: group,
      facadeZ: canopyFacadeZ,
      exitZ: beamFaceZ + 0.027,
      transitY: roofY(rearPostZ + 0.08) - coverThickness - rafterHeight - beamHeight - 0.04,
      mounts: [-1, 1].map((direction) => ({ x: direction * postX / 2, y: lampY, z: lampZ })),
    },
  }
}

function addCanopyGutter(group, width, projection, outletX, postZ, coverY) {
  const material = new THREE.MeshStandardMaterial({ color: '#485157', roughness: 0.49, metalness: 0.28 })
  const depth = 0.15
  const wall = 0.012
  const height = 0.095
  const floorY = coverY - height - 0.027
  const fall = 0.05 / width
  const centerZ = projection - depth / 2

  for (const [name, partHeight, partDepth, y, z] of [
    ['Dasar talang kanopi', wall, depth, floorY, centerZ],
    ['Bibir luar talang kanopi', height, wall, floorY + height / 2, projection - wall / 2],
    ['Bibir dalam talang kanopi', height, wall, floorY + height / 2, projection - depth + wall / 2],
  ]) {
    const part = addBox(group, { width, height: partHeight, depth: partDepth, y, z, material })
    part.name = name
    const vertices = part.geometry.getAttribute('position')
    for (let index = 0; index < vertices.count; index += 1) {
      vertices.setY(index, vertices.getY(index) - fall * vertices.getX(index))
    }
    vertices.needsUpdate = true
    part.geometry.computeVertexNormals()
  }

  for (const x of [-width / 2 + wall / 2, width / 2 - wall / 2]) {
    const cap = addBox(group, { width: wall, height, depth, x, y: floorY + height / 2 - fall * x, z: centerZ, material })
    cap.name = 'Tutup ujung talang kanopi'
  }

  const pipeTop = floorY - fall * outletX
  const pipeBottom = apronFinishY(centerZ)
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, pipeTop - pipeBottom, 20), material)
  pipe.name = 'Pipa turun talang di tiang depan kanan'
  pipe.position.set(outletX, (pipeTop + pipeBottom) / 2, centerZ)
  pipe.castShadow = pipe.receiveShadow = true
  group.add(pipe)

  for (const y of [pipeBottom + 0.68, pipeTop - 0.52]) {
    const support = addBox(group, {
      width: 0.07, height: 0.035, depth: centerZ - postZ, x: outletX, y, z: (centerZ + postZ) / 2, material,
    })
    support.name = 'Pengikat pipa talang ke tiang'
  }
}

function addRoofSchematicLines(group, name, segments, color, linewidth) {
  const geometry = new LineSegmentsGeometry()
  geometry.setPositions(segments.flat(2))
  const material = new LineMaterial({ color, linewidth, toneMapped: false })
  const lines = new LineSegments2(geometry, material)
  lines.name = name
  group.add(lines)
}

export function createLightSteelRoofFrameComponent() {
  const group = createComponent({
    id: 'light-steel-roof-frame',
    label: 'Susunan konseptual rangka baja ringan',
    componentType: 'roofFrame',
    position: [0, BUILDING.wallHeight, 0],
    explodeDistance: 8,
  })
  group.userData.exploded.set(0, BUILDING.wallHeight + 8, 0)
  group.userData.preliminarySpecification = 'Skema kuda-kuda, jurai, kaso anak, reng, dan ikatan angin. Susunan akhir menunggu perhitungan.'

  const { eaveHalfWidth, eaveBackZ, eaveFrontZ, ridgeBackZ, ridgeFrontZ } = HIP_ROOF
  // Offset the drawing beneath the roof surface for the 3D preview.
  const displayOffset = 0.065
  const ridgeY = BUILDING.roofRise - displayOffset
  const corner = (x, z) => [x, -displayOffset, z]
  const leftBack = corner(-eaveHalfWidth, eaveBackZ)
  const rightBack = corner(eaveHalfWidth, eaveBackZ)
  const leftFront = corner(-eaveHalfWidth, eaveFrontZ)
  const rightFront = corner(eaveHalfWidth, eaveFrontZ)
  const ridgeBack = [0, ridgeY, ridgeBackZ]
  const ridgeFront = [0, ridgeY, ridgeFrontZ]
  addRoofSchematicLines(group, 'Bubungan, jurai, dan garis tepi atap', [
    [ridgeBack, ridgeFront],
    [leftBack, ridgeBack], [rightBack, ridgeBack],
    [leftFront, ridgeFront], [rightFront, ridgeFront],
    [leftBack, rightBack], [rightBack, rightFront],
    [rightFront, leftFront], [leftFront, leftBack],
  ], '#536777', 2.5)

  const bearingY = upperRingBeamHeight / 2
  const topY = (x) => ridgeY - BUILDING.roofRise * Math.abs(x) / eaveHalfWidth
  const sides = [-BUILDING.width / 2, BUILDING.width / 2]

  function transverseTruss(z) {
    const ridge = [0, ridgeY, z]
    const centerBottom = [0, bearingY, z]
    const segments = [[ridge, centerBottom]]

    for (const x of sides) {
      const bearing = [x, bearingY, z]
      const heel = [x, topY(x), z]
      const upperWeb = [x / 2, topY(x / 2), z]
      const lowerWeb = [x / 2, bearingY, z]

      segments.push(
        [bearing, heel], [heel, upperWeb], [upperWeb, ridge],
        [bearing, lowerWeb], [lowerWeb, centerBottom],
        [bearing, upperWeb], [upperWeb, lowerWeb], [upperWeb, centerBottom],
      )
    }

    return segments
  }

  const centerZ = (ridgeBackZ + ridgeFrontZ) / 2
  addRoofSchematicLines(group, 'Contoh kuda-kuda utama melintang', transverseTruss(centerZ), '#0c5166', 4)
  addRoofSchematicLines(group, 'Opsi kuda-kuda pemikul di kedua ujung bubungan', [
    ...transverseTruss(ridgeBackZ), ...transverseTruss(ridgeFrontZ),
  ], '#b96a16', 3.5)

  const hipEnds = [
    { eaveZ: eaveBackZ, ridgeZ: ridgeBackZ },
    { eaveZ: eaveFrontZ, ridgeZ: ridgeFrontZ },
  ]
  const jackRafters = []
  for (const { eaveZ, ridgeZ } of hipEnds) {
    // Draw representative roof members at a cross-section through each hip.
    const sideZ = (eaveZ + ridgeZ) / 2
    const endX = eaveHalfWidth / 2
    for (const sign of [-1, 1]) {
      const x = sign * endX
      const outerX = sign * eaveHalfWidth
      jackRafters.push(
        [[outerX, topY(outerX), sideZ], [x, topY(x), sideZ]],
        [[x, -displayOffset, eaveZ], [x, topY(x), sideZ]],
      )
    }
    jackRafters.push([[0, -displayOffset, eaveZ], [0, ridgeY, ridgeZ]])
  }
  addRoofSchematicLines(group, 'Contoh kaso anak pada bidang limasan', jackRafters, '#337fa4', 2.5)

  const battens = []
  for (const fraction of [0.28, 0.56, 0.79]) {
    const x = eaveHalfWidth * (1 - fraction)
    const y = topY(x)
    const backZ = THREE.MathUtils.lerp(eaveBackZ, ridgeBackZ, fraction)
    const frontZ = THREE.MathUtils.lerp(eaveFrontZ, ridgeFrontZ, fraction)
    const a = [-x, y, backZ]
    const b = [x, y, backZ]
    const c = [x, y, frontZ]
    const d = [-x, y, frontZ]
    battens.push([a, b], [b, c], [c, d], [d, a])
  }
  addRoofSchematicLines(group, 'Contoh jalur reng pada empat bidang atap', battens, '#728189', 1.6)

  const bracing = sides.flatMap((x) => [
    [[x, topY(x), ridgeBackZ], ridgeFront],
    [[x, topY(x), ridgeFrontZ], ridgeBack],
  ])
  addRoofSchematicLines(group, 'Opsi ikatan angin silang pada bidang atap', bracing, '#228448', 4)

  // Draw projected bearing markers and a schematic load path from each hip to the corner.
  const bearings = sides.flatMap((x) =>
    [ridgeBackZ, centerZ, ridgeFrontZ].map((z) => [x, bearingY, z]),
  )
  const cornerBearings = sides.flatMap((x) =>
    [BUILDING.backZ, BUILDING.frontZ].map((z) => [x, upperColumnHeadHeight / 2, z]),
  )
  const markerSize = 0.13
  const markers = [...bearings, ...cornerBearings].flatMap(([x, y, z]) => {
    const markY = y + 0.015
    return [
      [[x - markerSize, markY, z], [x + markerSize, markY, z]],
      [[x, markY, z - markerSize], [x, markY, z + markerSize]],
    ]
  })
  const hipLoadPaths = cornerBearings.map((bearing) => {
    const [x, , z] = bearing
    return [bearing, [x, topY(x), z]]
  })
  addRoofSchematicLines(group, 'Titik kajian tumpuan pada ring balok dan kepala kolom sudut', [
    ...markers, ...hipLoadPaths,
  ], '#7144a5', 4.5)

  return group
}

function createBed(width, length, isMaster) {
  const group = new THREE.Group()
  group.name = isMaster ? 'Ranjang master' : 'Ranjang single'

  addBox(group, {
    width: width + 0.12,
    height: 0.2,
    depth: length + 0.1,
    y: 0.2,
    material: furnitureWoodMaterial,
  })
  addBox(group, {
    width,
    height: 0.26,
    depth: length,
    y: 0.43,
    radius: 0.045,
    material: mattressMaterial,
  })
  addBox(group, {
    width: width + 0.12,
    height: isMaster ? 1.05 : 0.88,
    depth: 0.12,
    y: isMaster ? 0.63 : 0.54,
    z: -length / 2,
    material: furnitureWoodMaterial,
  })
  addBox(group, {
    width: width - 0.08,
    height: 0.08,
    depth: length * 0.48,
    y: 0.61,
    z: length * 0.24,
    radius: 0.022,
    material: beddingMaterial,
  })
  addBox(group, {
    width: width - 0.08, height: 0.031, depth: 0.095,
    y: 0.651, z: length * 0.025, material: beddingMaterial, radius: 0.013,
  }).name = 'Lipatan selimut'

  const pillowCount = isMaster ? 2 : 1
  for (let index = 0; index < pillowCount; index += 1) {
    const pillowX = pillowCount === 1 ? 0 : (index === 0 ? -1 : 1) * width * 0.24
    addBox(group, {
      width: isMaster ? width * 0.4 : width * 0.68,
      height: 0.12,
      depth: 0.36,
      x: pillowX,
      y: 0.63,
      z: -length / 2 + 0.32,
      radius: 0.054,
      material: mattressMaterial,
    })
  }

  return group
}

function createWardrobe(width = 1.25) {
  const group = new THREE.Group()
  group.name = 'Lemari pakaian'

  addBox(group, {
    width,
    height: 2.12,
    depth: 0.48,
    y: 1.06,
    material: furnitureWoodMaterial,
  })

  for (const direction of [-1, 1]) {
    addBox(group, {
      width: width / 2 - 0.035,
      height: 1.92,
      depth: 0.035,
      x: direction * width / 4,
      y: 1.08,
      z: 0.255,
      material: doorPanelMaterial,
    })
    addBox(group, {
      width: 0.035,
      height: 0.18,
      depth: 0.045,
      x: direction * 0.08,
      y: 1.08,
      z: 0.295,
      material: doorHardwareMaterial,
    })
  }

  return group
}

function createWorkstation(width = 1.05) {
  const group = new THREE.Group()
  group.name = 'Meja kerja dan kursi'

  addBox(group, {
    width,
    height: 0.08,
    depth: 0.5,
    y: 0.76,
    material: furnitureWoodMaterial,
  })
  for (const x of [-width / 2 + 0.09, width / 2 - 0.09]) {
    for (const z of [-0.18, 0.18]) {
      addBox(group, {
        width: 0.07,
        height: 0.72,
        depth: 0.07,
        x,
        y: 0.36,
        z,
        material: furnitureDarkMaterial,
      })
    }
  }

  addBox(group, {
    width: 0.46,
    height: 0.1,
    depth: 0.44,
    y: 0.46,
    z: -0.68,
    material: sofaMaterial,
  })
  addBox(group, {
    width: 0.46,
    height: 0.58,
    depth: 0.1,
    y: 0.76,
    z: -0.88,
    material: sofaMaterial,
  })
  for (const x of [-0.17, 0.17]) {
    for (const z of [-0.54, -0.82]) {
      addBox(group, {
        width: 0.055,
        height: 0.42,
        depth: 0.055,
        x,
        y: 0.21,
        z,
        material: furnitureDarkMaterial,
      })
    }
  }

  return group
}

function addDesktopComputer(workstation) {
  const monitor = new THREE.Group()
  monitor.name = 'Monitor'
  monitor.position.z = 0.12
  addBox(monitor, { width: 0.26, height: 0.02, depth: 0.15, y: 0.81, material: furnitureDarkMaterial })
  addBox(monitor, { width: 0.05, height: 0.18, depth: 0.05, y: 0.91, material: furnitureDarkMaterial })
  addBox(monitor, { width: 0.55, height: 0.33, depth: 0.035, y: 1.13, material: furnitureDarkMaterial })
  addBox(monitor, {
    width: 0.512,
    height: 0.288,
    depth: 0.008,
    y: 1.137,
    z: -0.02,
    material: new THREE.MeshStandardMaterial({ color: '#2a414f', roughness: 0.46 }),
  })
  workstation.add(monitor)

  const tower = new THREE.Group()
  tower.name = 'Unit CPU'
  tower.position.set(0.43, 0, -0.035)
  addBox(tower, { width: 0.2, height: 0.42, depth: 0.37, y: 0.24, material: furnitureDarkMaterial })
  addBox(tower, {
    width: 0.172, height: 0.394, depth: 0.018, y: 0.24, z: -0.188, material: doorHardwareMaterial,
  })
  for (const y of [0.13, 0.158, 0.186, 0.214, 0.242, 0.27]) {
    addBox(tower, { width: 0.13, height: 0.009, depth: 0.012, y, z: -0.2, material: furnitureDarkMaterial })
  }
  addBox(tower, {
    width: 0.026, height: 0.026, depth: 0.012, y: 0.388, z: -0.2, material: furnitureDarkMaterial,
  })
  for (const z of [-0.118, 0.118]) {
    addBox(tower, { width: 0.15, height: 0.03, depth: 0.05, y: 0.015, z, material: furnitureDarkMaterial })
  }
  workstation.add(tower)

  addBox(workstation, {
    width: 0.43, height: 0.024, depth: 0.13, x: -0.04, y: 0.812, z: -0.135, material: furnitureDarkMaterial,
  }).name = 'Papan ketik'
  const keyMaterial = new THREE.MeshStandardMaterial({ color: '#434748', roughness: 0.78 })
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.004, 0.014), keyMaterial, 70)
  keys.name = 'Tombol papan ketik'
  const key = new THREE.Matrix4()
  for (let index = 0; index < keys.count; index += 1) {
    key.makeTranslation(-0.222 + index % 14 * 0.0276, 0.825, -0.177 + Math.floor(index / 14) * 0.019)
    keys.setMatrixAt(index, key)
  }
  workstation.add(keys)
  addBox(workstation, {
    width: 0.064, height: 0.032, depth: 0.102, x: -0.36, y: 0.816, z: -0.135, material: furnitureDarkMaterial, radius: 0.012,
  }).name = 'Tetikus'
}

function createOpenOfficeShelves() {
  const group = new THREE.Group()
  group.name = 'Lemari rak terbuka'
  const width = 1.06
  const height = 1.85
  const depth = 0.38
  const thickness = 0.03

  for (const x of [-1, 1].map((side) => side * (width - thickness) / 2)) {
    addBox(group, { width: thickness, height, depth, x, y: height / 2, material: furnitureWoodMaterial })
  }
  addBox(group, {
    width: width - 2 * thickness, height, depth: thickness, y: height / 2, z: -(depth - thickness) / 2,
    material: furnitureWoodMaterial,
  })
  for (const y of [0.11, 0.54, 0.97, 1.4, height - thickness / 2]) {
    addBox(group, {
      width: width - 2 * thickness, height: thickness, depth: depth - thickness, y, z: thickness / 2,
      material: furnitureWoodMaterial,
    })
  }
  const covers = ['#395253', '#a27a5a', '#8c8f6c', '#897470', '#67717a'].map((color) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.86 }))
  for (const [row, y] of [0.11, 0.54, 0.97].entries()) {
    for (let i = 0; i < 5; i += 1) {
      const h = 0.16 + (row * 3 + i * 7) % 10 * 0.013
      const x = (row % 2 ? 0.10 : -0.38) + i * 0.056
      const volume = addBox(group, { width: 0.047, height: h, depth: 0.16, x, y: y + 0.015 + h / 2,
        z: -0.016, material: covers[(row + i) % covers.length], radius: 0.003 })
      volume.name = 'Buku dan map di rak ruang kerja'
    }
  }

  return group
}

function addOfficeFurniture(group) {
  const workstation = createWorkstation(1.45)
  addDesktopComputer(workstation)
  workstation.position.set(-1.13, finishedFloorHeight, 0)
  workstation.rotation.y = -Math.PI / 2
  group.add(workstation)

  const shelves = createOpenOfficeShelves()
  shelves.position.set(-0.51, finishedFloorHeight, -1.52)
  group.add(shelves)
}

function createLivingRoomSofa(name) {
  const sofa = new THREE.Group()
  sofa.name = name
  addBox(sofa, { width: 2.16, height: 0.25, depth: 0.77, y: 0.19, material: sofaMaterial, radius: 0.035 })
  addBox(sofa, { width: 2.16, height: 0.40, depth: 0.15, y: 0.49, z: -0.31, material: sofaMaterial, radius: 0.035 })
  for (const x of [-0.94, 0.94]) {
    addBox(sofa, { width: 0.19, height: 0.24, depth: 0.77, x, y: 0.415, material: sofaMaterial, radius: 0.042 })
    for (const z of [-0.28, 0.28]) {
      addBox(sofa, { width: 0.085, height: 0.065, depth: 0.085, x, y: 0.0325, z, material: furnitureDarkMaterial })
    }
  }
  for (const x of [-0.56, 0, 0.56]) {
    addBox(sofa, { width: 0.546, height: 0.105, depth: 0.55, x, y: 0.35, z: 0.085, material: sofaMaterial, radius: 0.035 })
    addBox(sofa, { width: 0.546, height: 0.285, depth: 0.12, x, y: 0.495, z: -0.207, material: sofaMaterial, radius: 0.043 })
  }
  for (const [x, fill, angle] of [[-0.72, mattressMaterial, -0.22], [0.72, beddingMaterial, 0.18]]) {
    const pillow = addBox(sofa, { width: 0.28, height: 0.28, depth: 0.12, x, y: 0.531, z: -0.07,
      material: fill, radius: 0.037 })
    pillow.name = 'Bantal sofa'
    pillow.rotation.set(-0.19, angle, angle)
  }
  return sofa
}

function addLivingRoomFurniture(group) {
  const leftSofa = createLivingRoomSofa('Sofa tiga dudukan di dinding kiri')
  leftSofa.position.set(-3.98, finishedFloorHeight, -0.10)
  leftSofa.rotation.y = Math.PI / 2
  group.add(leftSofa)

  const windowSofa = createLivingRoomSofa('Sofa tiga dudukan di belakang jendela kiri')
  windowSofa.position.set(-2.9, finishedFloorHeight, 1.46)
  windowSofa.rotation.y = Math.PI
  group.add(windowSofa)

  const console = new THREE.Group()
  console.name = 'Meja TV di samping pintu ruang kerja'
  console.position.set(-2.37, finishedFloorHeight, -1.65)
  addBox(console, { width: 1.22, height: 0.055, depth: 0.40, y: 0.4625, material: furnitureWoodMaterial })
  addBox(console, { width: 1.17, height: 0.31, depth: 0.36, y: 0.285, material: furnitureDarkMaterial })
  for (const x of [-0.44, 0.44]) {
    addBox(console, { width: 0.06, height: 0.13, depth: 0.27, x, y: 0.065, material: furnitureDarkMaterial })
  }
  for (const x of [-0.29, 0.29]) {
    addBox(console, { width: 0.563, height: 0.27, depth: 0.025, x, y: 0.285, z: 0.183, material: furnitureWoodMaterial })
  }

  const television = new THREE.Group()
  television.name = 'Televisi'
  for (const x of [-0.31, 0.31]) {
    addBox(television, { width: 0.075, height: 0.065, depth: 0.17, x, y: 0.5225, material: furnitureDarkMaterial })
  }
  addBox(television, { width: 0.99, height: 0.56, depth: 0.038, y: 0.835, material: furnitureDarkMaterial })
  addBox(television, {
    width: 0.962, height: 0.529, depth: 0.007, y: 0.836, z: 0.02,
    material: new THREE.MeshStandardMaterial({ color: '#23323b', roughness: 0.43 }),
  })
  console.add(television)
  group.add(console)
}

function addMasterBedroomFurniture(group, side) {
  const bed = createBed(1.55, 2, true)
  bed.position.set(0, BUILDING.floorThickness, -0.68)
  group.add(bed)

  const wardrobe = createWardrobe(1.25)
  wardrobe.position.set(side * 1.23, BUILDING.floorThickness, 0.72)
  wardrobe.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2
  group.add(wardrobe)

  const workstation = createWorkstation(1.02)
  workstation.position.set(-side * 0.76, BUILDING.floorThickness, 1.68)
  group.add(workstation)
}

function addSingleBedroomFurniture(group, side) {
  const bed = createBed(0.92, 1.9, false)
  bed.position.set(side * 0.93, BUILDING.floorThickness, -0.22)
  group.add(bed)

  const wardrobe = createWardrobe(1)
  wardrobe.position.set(-side * 0.76, BUILDING.floorThickness, -1.23)
  group.add(wardrobe)

  const workstation = createWorkstation(0.9)
  workstation.position.set(-side * 0.05, BUILDING.floorThickness, 1.18)
  group.add(workstation)
}

function addFurnitureForModule(group, module) {
  if (module.id === 'front-open') {
    addLivingRoomFurniture(group)
  } else if (module.id === 'middle-left-bedroom') {
    addOfficeFurniture(group)
  } else if (module.id === 'middle-right-bedroom') {
    addMasterBedroomFurniture(group, 1)
  } else if (module.id === 'rear-left-bedroom') {
    addSingleBedroomFurniture(group, -1)
  } else if (module.id === 'rear-right-bedroom') {
    addSingleBedroomFurniture(group, 1)
  }
}

function addGrayTileFloor(group, module) {
  const tileGridSize = 1
  const tileSurfaceSize = 0.98
  const tileHeight = BUILDING.floorTileThickness

  addBox(group, {
    width: module.width - 0.02,
    height: BUILDING.floorThickness,
    depth: module.depth - 0.02,
    y: BUILDING.floorThickness / 2,
    material: floorGroutMaterial,
  })

  for (let xIndex = 0; xIndex < module.width; xIndex += 1) {
    for (let zIndex = 0; zIndex < module.depth; zIndex += 1) {
      const x = -module.width / 2 + tileGridSize / 2 + xIndex * tileGridSize
      const z = -module.depth / 2 + tileGridSize / 2 + zIndex * tileGridSize
      const material = (xIndex + zIndex) % 2 === 0
        ? floorTileMaterial
        : floorTileAlternateMaterial

      addBox(group, {
        width: tileSurfaceSize,
        height: tileHeight,
        depth: tileSurfaceSize,
        x,
        y: BUILDING.floorThickness + tileHeight / 2,
        z,
        material,
      })
    }
  }
}

export function createBuildingModule(module) {
  const group = createComponent({
    id: module.id,
    label: `Lantai — ${module.label}`,
    componentType: 'floor',
    position: module.position,
  })

  group.userData.exploded = new THREE.Vector3(...module.exploded)

  addGrayTileFloor(group, module)

  addFurnitureForModule(group, module)
  group.userData.furniture = group.children.filter((child) => child.isGroup)

  return group
}
