import * as THREE from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { addBox, addHardware, createComponent } from './geometry.js'
import { addGrayTiles, jointWidth, terraceJointDepth } from './floor-tiles.js'
export { createFrontSite } from './front-site.js'
export { createFrontCanopy, createTerraceFrame, createWindowShades } from './terrace.js'
export { createLightSteelRoofFrameComponent } from './roof-frame.js'

import { addDiningSet, createBed, createLivingRoomSofa } from './furniture.js'
import { BUILDING, SITE, DOOR_FRAME, BEDROOM_DOORS, DINING_EXIT, INTERIOR_DOOR, BAYS, LEFT, RIGHT, HALL, gridAtRow, gridCode, COLUMN_GRID_Z, FRONT, MIDDLE, REAR, ENSUITE, FRONT_WINDOWS, FRONT_VENTS, SIDE_WINDOWS } from './layout.js'
import { splitPanel, floorHoles, wallSleeves } from './plumbing-plan.js'
import { framePlan, frameCuts, frameHoles } from './ensuite-frame.js'
import { addEnsuiteFixtures } from './ensuite.js'
import {
  batakoMaterial,
  clerestoryFrameMaterial,
  columnMaterial,
  doorFrameMaterial,
  doorHardwareMaterial,
  doorMaterial,
  doorPanelMaterial,
  frameMaterial,
  floorGroutMaterial,
  foundationMaterial,
  furnitureDarkMaterial,
  furnitureWoodMaterial,
  glassMaterial,
  glazingGasketMaterial,
  mortarMaterial,
  sofaMaterial,
  sillMaterial,
  structuralBeamMaterial,
  wallMaterial,
  whitePlasterMaterial,
  windowHardwareMaterial,
} from './materials.js'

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

function cutFrameOpenings(group, cuts) {
  const alongZ = getWallOrientation(group.userData.moduleId) === 'z'
  for (const mesh of [...group.children]) {
    if (mesh.material !== wallMaterial || mesh.geometry?.type !== 'BoxGeometry') continue
    const { x, y, z } = mesh.position
    const { width, depth, height } = mesh.geometry.parameters
    const panels = splitPanel(alongZ ? z : x, y, alongZ ? depth : width, height, cuts)
    group.remove(mesh)
    mesh.geometry.dispose()
    for (const [u, v, span, h] of panels) {
      addBox(group, { width: alongZ ? width : span, depth: alongZ ? span : depth, height: h,
        x: alongZ ? x : u, y: v, z: alongZ ? u : z, material: wallMaterial })
    }
  }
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

function wallPanels(group) {
  const orientation = getWallOrientation(group.userData.moduleId)
  const wallBoxes = group.children.filter(
    (child) => child.material === wallMaterial && child.geometry?.type === 'BoxGeometry',
  )

  return wallBoxes.map((mesh) => ({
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

  for (const source of wall.userData.wallFinishPanels ?? []) {
    const panel = { ...source }
    if (wallId === ENSUITE.doorId || wallId === ENSUITE.partitionId) {
      const trim = Math.max(0, BUILDING.floorThickness - (panel.y - panel.height / 2))
      panel.height -= trim
      panel.y += trim / 2
    }
    const alongX = panel.orientation === 'x'
    const closerToFloor = source.y - source.height / 2 < 0.06
    if (panel.orientation === 'x') {
      const faceOffset = panel.depth / 2 + batakoProjection + finishThickness / 2

      for (const direction of [-1, 1]) {
        addBox(group, {
          width: panel.width,
          height: panel.height - (wallId === ENSUITE.partitionId && direction < 0 ? BUILDING.upperRingBeamHeight / 2 : 0),
          depth: finishThickness,
          x: panel.x,
          y: panel.y - (wallId === ENSUITE.partitionId && direction < 0 ? BUILDING.upperRingBeamHeight / 4 : 0),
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
  if (wall.userData.finishExploded) group.userData.exploded.copy(wall.userData.finishExploded)
  return group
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

function addDoorAssembly(wall, { x = 0, z = 0, angle = 0, width, height, hingeSide = -1, double = false, archHeight, label, exterior = false, outward = false }) {
  const assembly = new THREE.Group()
  assembly.position.set(x, 0, z)
  assembly.rotation.y = angle
  wall.add(assembly)

  const { jamb, reveal, meetingGap } = DOOR_FRAME
  const clearEdge = width / 2 - jamb - reveal
  const head = archHeight ?? height
  const jambBase = exterior ? 0 : finishedFloorHeight
  recordOpeningHead(wall, { x, z, y: height, width, angle,
    kind: 'door', bottom: 0, openingTop: height })
  for (const side of [-1, 1]) {
    const jambX = side * (width - jamb) / 2
    addBox(assembly, { width: jamb, height: head - jambBase, depth: 0.145, x: jambX, y: (head + jambBase) / 2, material: doorFrameMaterial })
    for (const face of [-1, 1]) {
      addBox(assembly, { width: 0.065, height: head - jambBase, depth: 0.018, x: side * width / 2, y: (head + jambBase) / 2, z: face * 0.084, material: doorPanelMaterial })
    }
    addBox(assembly, { width: 0.012, height: head - jambBase, depth: 0.014, x: side * (clearEdge + 0.002), y: (head + jambBase) / 2, z: outward ? -0.031 : 0.031, material: doorFrameMaterial })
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
    addBox(assembly, { width: exterior ? width + 0.065 : width, height: jamb, depth: 0.186, y: height - jamb / 2, material: doorFrameMaterial })
  }

  if (exterior && double) {
    // Sambungkan baris terakhir ruang tamu ke teras tanpa menumpuk ambang dan keramik.
    const back = BUILDING.frontZ - jointWidth / 2
    const front = SITE.facadeZ
    const baseY = finishedFloorHeight - terraceJointDepth
    addBox(assembly, {
      width, height: baseY, depth: front - back,
      y: baseY / 2, z: (back + front) / 2 - BUILDING.frontZ, material: floorGroutMaterial,
    })
    addGrayTiles(assembly, { left: -clearEdge, right: clearEdge, back, front, originZ: BUILDING.frontZ,
      baseY, height: terraceJointDepth })
  } else if (exterior) {
    addBox(assembly, { width, height: finishedFloorHeight, depth: 0.24,
      y: finishedFloorHeight / 2, material: sillMaterial })
  }

  const leafHeight = height - (archHeight ? 0 : jamb + reveal)
  const leaves = double
    ? [
        addDoorLeaf(assembly, { label: 'pintu utama kiri', left: -clearEdge, right: -meetingGap / 2, height: leafHeight, hingeSide: -1 }),
        addDoorLeaf(assembly, { label: 'pintu utama kanan', left: meetingGap / 2, right: clearEdge, height: leafHeight, hingeSide: 1 }),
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

function addDetailedWindow(wall, { x = 0, y, z = 0, angle = 0, width, height, columns, rows, material = frameMaterial, privacy = false }) {
  const highWindow = rows === 1
  recordOpeningHead(wall, { x, z, y: y + height / 2, width, angle, highWindow,
    kind: 'window', bottom: y - height / 2, openingTop: y + height / 2 })
  const group = new THREE.Group()
  group.position.set(x, y, z)
  group.rotation.y = angle
  wall.add(group)

  const label = highWindow ? 'jendela tinggi' : 'jendela depan ' + (x < 0 ? 'kiri' : 'kanan')
  const frame = highWindow ? 0.045 : 0.063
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
  const panelLabels = columns === 2 ? ['panel kiri', 'panel kanan'] : ['panel kiri', 'panel tengah', 'panel kanan']
  for (let column = 0; column < columns; column += 1) {
    const centerX = (column + 0.5 - columns / 2) * cellWidth
    const frontCenter = wall.userData.moduleId === 'wall-front-facade' && column === 1
    const topHung = highWindow || frontCenter
    const hingeSide = column === columns - 1 ? 1 : -1
    const hingeX = topHung ? 0 : hingeSide * sashWidth / 2
    const hingeY = topHung ? sashHeight / 2 : 0
    const pivot = new THREE.Group()
    pivot.name = privacy ? 'jendela tinggi kamar mandi' : label + ' ' + panelLabels[column]
    pivot.position.set(centerX + hingeX, hingeY, 0.075)
    pivot.userData.opening = {
      label: pivot.name,
      isOpen: false,
      frontCenter,
      axis: topHung ? 'x' : 'y',
      openAngle: THREE.MathUtils.degToRad(topHung ? -35 : hingeSide * 75),
    }
    group.add(pivot)
    openingLeaves.push(pivot)

    const sash = new THREE.Group()
    sash.position.set(-hingeX, -hingeY, -0.029)
    pivot.add(sash)
    addWindowSashGlazing(sash, { width: sashWidth, height: sashHeight, rows, material })
    if (privacy) {
      const pane = sash.children.find(part => part.material === glassMaterial)
      pane.material = new THREE.MeshStandardMaterial({ color: '#c5ddd9', roughness: 0.85 })
    }
    addWindowHardware(group, pivot, sash, { width: sashWidth, height: sashHeight, topHung, hingeSide })
  }

  if (!highWindow) {
    const sill = addBox(group, { width: width + 0.14, height: 0.038, depth: 0.23,
      y: -height / 2 - 0.015, z: 0.05, material: sillMaterial })
    sill.rotation.x = 0.055
  }
  const byK3 = wall.userData.moduleId === 'wall-left-middle'
  // On high windows the cap sits on the outside face of the upper rail, flush with its top.
  const capHeight = 0.027
  addBox(group, { width: width + (byK3 ? 0.06 : 0.095), height: capHeight,
    depth: highWindow ? 0.034 : 0.13, y: height / 2 + (highWindow ? -capHeight / 2 : 0.016),
    z: highWindow ? 0.089 : 0.041, material })
}

// Five through-holes per upright block. The four smaller openings frame a diamond.
function createRosterGeometry() {
  const x = FRONT_VENTS.width / 2
  const y = FRONT_VENTS.height / 2
  const polygon = points => points.map(([u, v]) => new THREE.Vector2(u, v))
  const shape = new THREE.Shape(polygon([[-x, -y], [-x, y], [x, y], [x, -y]]))
  const u = x - 0.016, v = y - 0.016
  shape.holes.push(new THREE.Path(polygon([[0, -v + 0.01], [u - 0.004, 0], [0, v - 0.01], [-u + 0.004, 0]])))
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const corners = [[sx * u, sy * v], [sx * 0.014, sy * v], [sx * u, sy * 0.035]]
    if (sx !== sy) corners.reverse()
    shape.holes.push(new THREE.Path(polygon(corners)))
  }
  const depth = BUILDING.wallThickness
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: false,
  })
  geometry.translate(0, 0, -depth / 2)
  return geometry
}

const rosterGeometry = createRosterGeometry()
const rosterMaterial = new THREE.MeshStandardMaterial({ color: '#101113', roughness: 0.92 })

function addVentilationRow(wall, { centerX = 0, width, code, side = 0 }) {
  const { bottom, top, height, width: unit } = FRONT_VENTS
  const { count, spacing } = FRONT_VENTS.row(width, side ? FRONT_VENTS.sideCount : FRONT_VENTS.count)
  const angle = side * Math.PI / 2
  const centerY = bottom + height / 2
  // The facade has pre-cut openings. Cut the side panels before generating masonry and plaster.
  if (side) cutFrameOpenings(wall, [[0, centerY, width / 2, height / 2]])
  recordOpeningHead(wall, { x: centerX, y: top, width, angle, kind: 'vent', bottom, openingTop: top })
  const row = new THREE.Group()
  row.name = `Angin-angin ${code} · ${count} roster tegak`
  row.position.set(centerX, centerY, 0)
  row.rotation.y = angle
  row.userData = { code, count, spacing }
  wall.add(row)
  // Use the regular masonry and detachable plaster between individual vents.
  function infill(x, span) {
    addBox(wall, { width: side ? BUILDING.wallThickness : span, height, depth: side ? span : BUILDING.wallThickness,
      x: side ? 0 : centerX + x, z: -side * x, y: centerY, material: wallMaterial })
  }
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * (unit + spacing)
    const block = new THREE.Mesh(rosterGeometry, rosterMaterial)
    block.name = `Roster ${code} · ${i + 1}`
    block.position.x = x
    block.castShadow = block.receiveShadow = true
    row.add(block)
    if (i) infill(x - (unit + spacing) / 2, spacing)
  }
}

function addFacade(group, width) {
  const thickness = BUILDING.wallThickness
  const height = BUILDING.wallHeight
  const frontZ = 0
  const doorWidth = BUILDING.doorWidth
  const doorHeight = BUILDING.doorHeight
  const { width: windowWidth, height: windowHeight, centers: windowCenters, bottom } = FRONT_WINDOWS
  const windowY = bottom + windowHeight / 2
  const { height: ventilationHeight, gap: openingToVentilationGap,
    bottom: ventilationBottom, top: ventilationTop } = FRONT_VENTS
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

    addVentilationRow(group, { centerX: x, width: windowWidth, code: x < 0 ? 'V01' : 'V03' })
  }

  addVentilationRow(group, { centerX: 0, width: doorWidth, code: 'V02' })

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
  const { bottom: windowBottom, height: windowHeight, top: windowTop } = SIDE_WINDOWS
  const openingLength = depth - 0.5
  const endWallLength = (depth - openingLength) / 2

  const holes = group.userData.moduleId === 'wall-left-middle'
    ? wallSleeves.map(([, y, z]) => [z - group.position.z, y, 0.026]) : []
  if (group.userData.moduleId === DINING_EXIT.id) {
    const { width, height } = DINING_EXIT
    const z = DINING_EXIT.z - group.position.z
    holes.push([z, height / 2, width / 2, height / 2])
    addDoorAssembly(group, {
      z, width, height, angle: outwardDirection * Math.PI / 2, hingeSide: -1,
      label: 'pintu samping ruang makan', exterior: true, outward: true,
    })
  }
  for (const [z, y, span, height] of splitPanel(0, windowBottom / 2, depth, windowBottom, holes)) {
    addBox(group, { width: thickness, height, depth: span, y, z, material: wallMaterial })
  }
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

  const addSpan = (start, end, columns, privacy = false) => addDetailedWindow(group, {
    y: windowBottom + windowHeight / 2, z: (start + end) / 2, angle: outwardDirection * Math.PI / 2,
    width: end - start, height: windowHeight, columns, rows: 1, material: clerestoryFrameMaterial, privacy,
  })
  if (group.userData.moduleId === 'wall-left-middle') {
    const divider = ENSUITE.front - group.position.z
    const gap = 0.20
    addBox(group, { width: thickness, depth: gap, height: windowHeight,
      y: windowBottom + windowHeight / 2, z: divider, material: wallMaterial })
    addSpan(divider + gap / 2, openingLength / 2, 2)
    addSpan(-openingLength / 2, divider - gap / 2, 1, true)
  } else {
    addSpan(-openingLength / 2, openingLength / 2, 3)
  }
}

function addClerestoryWallAlongX(group, width, outwardDirection) {
  const thickness = BUILDING.wallThickness
  const wallHeight = BUILDING.wallHeight
  const { bottom: windowBottom, height: windowHeight, top: windowTop } = SIDE_WINDOWS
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

function createInteriorDoorWall({ door, room, access, center, length, hingeSide,
  angle = getWallOrientation(door.id) === 'z' ? -Math.PI / 2 : Math.PI }) {
  const alongZ = getWallOrientation(door.id) === 'z'
  const offset = (alongZ ? door.z : door.x) - center
  const group = createComponent({
    id: door.id,
    label: `Dinding ${room} dengan pintu dari ${access}`,
    componentType: 'wall',
    position: alongZ ? [door.x, 0, center] : [center, 0, door.z],
    explodeDistance: 5.5,
  })
  const { width, height } = INTERIOR_DOOR
  const { wallThickness, wallHeight } = BUILDING
  function panel(start, end, bottom = 0) {
    const span = end - start
    const midpoint = (start + end) / 2
    addBox(group, {
      width: alongZ ? wallThickness : span,
      depth: alongZ ? span : wallThickness,
      height: wallHeight - bottom,
      x: alongZ ? 0 : midpoint,
      z: alongZ ? midpoint : 0,
      y: (wallHeight + bottom) / 2,
      material: wallMaterial,
    })
  }
  const start = offset - width / 2
  const end = offset + width / 2
  panel(-length / 2, start)
  panel(end, length / 2)
  panel(start, end, height)

  // Kedua pintu lorong membuka ke kanan rumah, pintu kamar utama ke arah fasad.
  addDoorAssembly(group, {
    x: alongZ ? 0 : offset, z: alongZ ? offset : 0,
    angle,
    width, height, hingeSide, label: `pintu ${room}`,
  })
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

function addEnsuitePartitions(walls) {
  const { left, right, back, front, doorZ } = ENSUITE
  const half = BUILDING.wallThickness / 2
  const finish = wallFinishThickness + batakoFaceProjection
  const start = back + half + finish
  const end = front - half - finish
  const entry = createInteriorDoorWall({
    door: { id: ENSUITE.doorId, x: right, z: doorZ },
    room: 'kamar mandi', access: 'kamar utama', center: (start + end) / 2, length: end - start,
    angle: Math.PI / 2, hingeSide: 1,
  })
  const partition = createSolidWall({
    id: ENSUITE.partitionId, label: 'Dinding kamar mandi di sisi ranjang',
    width: right - left - finish, depth: BUILDING.wallThickness,
    position: [(left + right + 2 * half + finish) / 2, 0, front],
  })
  // Sisakan ruang untuk modul lantai Kamar 1, panel luar A2–A3 dan tiang A3 saat dipisah.
  entry.userData.exploded.set(-6.5, 0, -4)
  entry.userData.finishExploded = new THREE.Vector3(-10, 0, -4)
  partition.userData.exploded.set(-8.5, 0, -3.25)
  partition.userData.finishExploded = new THREE.Vector3(-12, 0, -3.25)
  walls.push(entry, partition)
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
    { key: 'front', label: 'depan', ...FRONT },
    { key: 'middle', label: 'tengah', ...MIDDLE },
    { key: 'rear', label: 'belakang', ...REAR },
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

      if (wallDefinition.id === DINING_EXIT.id) wallDefinition.label += ' dengan pintu samping ruang makan'
      if (segment.key === 'front') {
        const wall = createSolidWall({
          ...wallDefinition, width: thickness, depth: segment.length - columnSize,
        })
        addVentilationRow(wall, {
          width: FRONT_VENTS.sideSpan, side: side.outwardDirection, code: side.key === 'left' ? 'V04' : 'V05',
        })
        walls.push(wall)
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

  for (const [index, bay] of BAYS.entries()) {
    const position = [bay.center, 0, BUILDING.backZ]
    const width = bay.width - columnSize
    walls.push(bay === HALL ? createRearExitWall({ width, position }) : createSolidWall({
      id: `wall-back-${index + 1}`,
      label: `Dinding belakang panel ${index + 1}`,
      position, width, depth: thickness,
    }))
  }

  for (const bay of [LEFT, RIGHT]) {
    const isLeft = bay === LEFT
    const side = isLeft ? 'kiri' : 'kanan'
    const bedroom = isLeft ? 'kamar utama' : 'kamar 2'
    walls.push(createSolidWall({
      id: `wall-partition-depan-${side}`,
      label: `Dinding pemisah ruang tamu dan ${bedroom}`,
      width: bay.width - columnSize, depth: thickness, position: [bay.center, 0, MIDDLE.front],
    }))
  }

  walls.push(createSolidWall({
    id: 'wall-partition-belakang-kanan',
    label: 'Dinding pemisah kamar 2 dan kamar 3',
    width: RIGHT.width - columnSize, depth: thickness, position: [RIGHT.center, 0, REAR.front],
  }))
  walls.push(createSolidWall({
    id: 'wall-interior-left-middle',
    label: 'Dinding pemisah lorong dan kamar utama',
    width: thickness, depth: MIDDLE.length - columnSize, position: [HALL.left, 0, MIDDLE.center],
  }))
  walls.push(createInteriorDoorWall({
    door: BEDROOM_DOORS.master, room: 'kamar utama', access: 'ruang makan',
    center: LEFT.center, length: LEFT.width - columnSize, hingeSide: -1,
  }))
  walls.push(createInteriorDoorWall({
    door: BEDROOM_DOORS.second, room: 'kamar 2', access: 'lorong',
    center: MIDDLE.center, length: MIDDLE.length - columnSize, hingeSide: -1,
  }))
  walls.push(createInteriorDoorWall({
    door: BEDROOM_DOORS.third, room: 'kamar 3', access: 'lorong',
    center: REAR.center, length: REAR.length - columnSize, hingeSide: 1,
  }))

  addEnsuitePartitions(walls)
  for (const wall of walls) {
    wall.userData.wallFinishPanels = wallPanels(wall)
    const cuts = frameCuts(wall)
    if (cuts.length) {
      cutFrameOpenings(wall, cuts)
      wall.userData.masonryPanels = wallPanels(wall)
    }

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
    const span = FRONT.length - BUILDING.columnSize
    return [horizontalWallSegment({ x: 0, z: 0, y: BUILDING.wallHeight / 2, width: span, alongZ: true })]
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
const columnPlinthSize = BUILDING.columnSize + 0.12

export function createColumnComponents() {
  const columns = []
  const size = BUILDING.columnSize

  for (const [rowIndex, z] of columnGridZ.entries()) {
    for (const [columnIndex, x] of gridAtRow(rowIndex).entries()) {
      const code = gridCode(columnIndex, rowIndex)
      const columnHeight = BUILDING.wallHeight
      const group = createComponent({
        id: `column-${code.toLowerCase()}`,
        label: `Tiang ${code} · ${BUILDING.frontZ - z} m dari depan · tinggi ${columnHeight} m`,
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
    for (const [columnIndex, x] of gridAtRow(rowIndex).entries()) {
      const code = gridCode(columnIndex, rowIndex)
      const group = createComponent({
        id: `foundation-${code.toLowerCase()}`,
        label: `Poer dan pedestal pondasi ${code}`,
        componentType: 'foundation',
        position: [x, SITE.footingBottom, z],
        explodeDistance: 8,
      })

      group.userData.exploded.y = 0.75
      group.userData.gridCode = code
      group.userData.preliminarySpecification = 'Poer konseptual 1,0 × 1,0 × 0,30 m'

      addBox(group, {
        width: SITE.footingWidth,
        height: SITE.footingHeight,
        depth: SITE.footingWidth,
        y: SITE.footingHeight / 2,
        material: foundationMaterial,
      })
      addBox(group, {
        width: SITE.pedestal,
        height: 0.37,
        depth: SITE.pedestal,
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

export function createEnsuiteFrame() {
  return framePlan.map(({ id, label, type, position, size, offset, span }, index) => {
    const group = createComponent({ id, label, componentType: type, position })
    group.userData.ensuiteFrame = true
    group.userData.detailOffset = new THREE.Vector3(...offset)
    group.userData.exploded.set(6.6 + (index % 5) * 2.4, position[1] + 0.75, 13 + Math.floor(index / 5) * 3)
    const [width, height, depth] = size
    if (id === 'km-poer') group.userData.gridCode = 'K2'
    const material = id === 'km-poer' ? foundationMaterial : type === 'column' ? columnMaterial : structuralBeamMaterial
    const mesh = addBox(group, { width, height, depth, material })
    mesh.name = label
    if (type === 'foundationBeam') mesh.userData.sloof = span
    return group
  })
}

function addStructuralGridBeams(group, beamHeight, beamWidth, material) {
  function nameBeam(mesh, axis, from, to, span) {
    mesh.userData.sloof = { axis, from, to, span }
    mesh.name = `Sloof ${from}–${to}`
  }

  for (const [row, z] of columnGridZ.entries()) {
    const xs = gridAtRow(row)
    for (let index = 1; index < xs.length; index += 1) {
      const startX = xs[index - 1]
      const endX = xs[index]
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

  for (let index = 1; index < columnGridZ.length; index += 1) {
    const frontZ = columnGridZ[index - 1]
    const backZ = columnGridZ[index]
    for (const [column, x] of gridAtRow(index).entries()) {
      const frontX = gridAtRow(index - 1)[column]
      const span = Math.hypot(frontZ - backZ, frontX - x)
      const mesh = addBox(group, {
        width: beamWidth, height: beamHeight, depth: span,
        x: (frontX + x) / 2, z: (frontZ + backZ) / 2, material,
      })
      mesh.rotation.y = Math.atan2(frontX - x, frontZ - backZ)
      nameBeam(mesh, 'z', gridCode(column, index - 1), gridCode(column, index), span)
    }
  }
}

function addUpperRingBeamGrid(group, beamHeight, beamWidth, material) {
  const outerColumnLines = [-4.5, 4.5]
  const corridorColumnLines = [HALL.left, HALL.right]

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
      depth: MIDDLE.front - BUILDING.backZ,
      x,
      z: (MIDDLE.front + BUILDING.backZ) / 2,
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
const upperColumnHeadHeight = BUILDING.upperColumnHeadHeight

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
    corridorLines: [HALL.left, HALL.right],
    corridorZRange: [BUILDING.backZ, MIDDLE.front],
    livingRoomLongitudinalBeams: 0,
  }
  addUpperRingBeamGrid(group, upperRingBeamHeight, BUILDING.upperRingBeamWidth, structuralBeamMaterial)

  for (const [row, z] of columnGridZ.entries()) {
    for (const x of gridAtRow(row)) {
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

function createWorkstation(width) {
  const group = new THREE.Group()
  group.name = 'Meja kerja'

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

  return group
}

function createDeskChair() {
  const group = new THREE.Group()
  group.name = 'Kursi kerja'
  addBox(group, {
    width: 0.46,
    height: 0.1,
    depth: 0.44,
    y: 0.46,
    z: 0,
    material: sofaMaterial,
  })
  addBox(group, {
    width: 0.46,
    height: 0.58,
    depth: 0.1,
    y: 0.76,
    z: -0.20,
    material: sofaMaterial,
  })
  for (const x of [-0.17, 0.17]) {
    for (const z of [0.14, -0.14]) {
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

function addDeskAndChair(floor, desk, inset = 0) {
  const chair = createDeskChair()
  chair.rotation.copy(desk.rotation)
  chair.position.copy(desk.position)
  chair.translateZ(-0.68 + inset)
  floor.add(desk, chair)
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
      volume.name = 'Buku dan map di rak kamar 2'
    }
  }

  return group
}

// Kepala ranjang dan lemari menghadap ke tengah masing-masing kamar kanan.
function addRightBedroomSet(group, zone, label) {
  const front = zone === MIDDLE
  const side = front ? 1 : -1
  const bed = createBed(label, 1.60, 2.00)
  const { x: width, z: length } = bed.userData.dimensions
  const bedX = RIGHT.width / 2 - 0.14 - width / 2
  const setback = front ? 0.30 : columnPlinthSize / 2 + 0.04
  bed.position.set(bedX, finishedFloorHeight, side * (zone.length / 2 - length / 2 - setback))
  bed.rotation.y = front ? Math.PI : 0
  group.add(bed)

  // Sisakan 5 cm di samping ranjang dan 5 cm dari kaki tiang C2 atau C4.
  const start = -(RIGHT.width - columnPlinthSize) / 2 + 0.05
  const end = bedX - width / 2 - 0.05
  const wardrobe = createWardrobe(end - start)
  wardrobe.position.set((start + end) / 2, finishedFloorHeight, side * (zone.length / 2 - 0.39))
  wardrobe.rotation.y = bed.rotation.y
  group.add(wardrobe)
}

function addStudyBedroomFurniture(group) {
  addRightBedroomSet(group, MIDDLE, 'Ranjang Kamar 2')

  const workstation = createWorkstation(1.45)
  addDesktopComputer(workstation)
  workstation.position.set(1.13, finishedFloorHeight, -0.92)
  workstation.rotation.y = Math.PI / 2
  addDeskAndChair(group, workstation)

  const shelves = createOpenOfficeShelves()
  shelves.position.set(0.51, finishedFloorHeight, -MIDDLE.length / 2 + 0.48)
  group.add(shelves)
}

// Adaptasi meja kecil ruang tamu dari furnishRoom di Kota Node 3D (residence-model.js).
function createCoffeeTable() {
  const table = new THREE.Group()
  table.name = 'Meja tamu kecil'
  const width = 1.04
  const depth = 0.46
  const height = 0.435
  const thickness = 0.07
  const legHeight = height - thickness
  addBox(table, {
    width, depth, height: thickness, y: height - thickness / 2,
    material: furnitureWoodMaterial, radius: 0.012,
  })
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) {
      addBox(table, {
        width: 0.063, depth: 0.063, height: legHeight, y: legHeight / 2,
        x: dx * (width / 2 - 0.13), z: dz * (depth / 2 - 0.12),
        material: furnitureDarkMaterial, radius: 0.004,
      })
    }
  }
  // Dua buku di satu sisi, menyisakan permukaan untuk minuman.
  addBox(table, {
    width: 0.27, height: 0.031, depth: 0.19, x: 0.18, y: height + 0.0155,
    material: new THREE.MeshStandardMaterial({ color: '#bb9e78' }), radius: 0.003,
  })
  addBox(table, {
    width: 0.24, height: 0.015, depth: 0.17, x: 0.18, y: height + 0.0385,
    material: new THREE.MeshStandardMaterial({ color: '#d5d2ad' }), radius: 0.003,
  }).rotation.y = -0.09
  return table
}

function addLivingRoomFurniture(group) {
  const sideSofa = createLivingRoomSofa('Sofa samping')
  sideSofa.position.set(LEFT.left + 0.59, finishedFloorHeight, FRONT.length / 2 - 2.38)
  sideSofa.rotation.y = Math.PI / 2
  group.add(sideSofa)

  // Sofa dan layar satu sumbu, dengan ruang di belakang sofa untuk kaki tiang B1.
  const windowSofa = createLivingRoomSofa('Sofa depan')
  windowSofa.position.set(LEFT.center, finishedFloorHeight, FRONT.length / 2 - 0.74)
  windowSofa.rotation.y = Math.PI
  group.add(windowSofa)

  const console = new THREE.Group()
  console.name = 'Meja TV'
  console.userData.tvStand = true
  console.position.set(LEFT.center, finishedFloorHeight, -FRONT.length / 2 + 0.35)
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
  // Kaki TV bertumpu pada meja atau lantai. Keduanya punya transformasi sendiri.
  const standHeight = 0.49
  for (const mesh of television.children) mesh.position.y -= standHeight
  television.position.copy(console.position)
  television.position.y += standHeight
  television.userData.television = true
  television.userData.standHeight = standHeight
  group.add(console, television)

  const coffeeTable = createCoffeeTable()
  coffeeTable.position.copy(windowSofa.position).lerp(console.position, 0.5)
  group.add(coffeeTable)
}

function addMasterBedroomFurniture(group) {
  const bed = createBed('Ranjang utama', 1.80, 2.00)
  const { x: width, z: length } = bed.userData.dimensions
  // Pusatkan ranjang di antara partisi kamar mandi dan dinding ruang tamu.
  const bedZ = (ENSUITE.front + MIDDLE.front) / 2 - MIDDLE.center
  bed.position.set(-LEFT.width / 2 + 0.16 + length / 2, finishedFloorHeight, bedZ)
  bed.rotation.y = Math.PI / 2
  group.add(bed)

  for (const side of [-1, 1]) {
    const nightstand = new THREE.Group()
    nightstand.name = side < 0 ? 'Nakas sisi kamar mandi' : 'Nakas sisi ruang tamu'
    const offset = width / 2 + 0.07 + 0.18
    nightstand.position.set(bed.position.x - length / 2 + 0.30, finishedFloorHeight, bedZ + side * offset)
    nightstand.rotation.y = Math.PI / 2
    nightstand.scale.x = 0.72
    addBox(nightstand, { width: 0.50, height: 0.49, depth: 0.41, y: 0.245, material: furnitureWoodMaterial, radius: 0.015 })
    for (const y of [0.17, 0.37]) {
      addBox(nightstand, { width: 0.45, height: 0.175, depth: 0.02, y, z: 0.21, material: doorPanelMaterial })
      addBox(nightstand, { width: 0.10, height: 0.018, depth: 0.023, y, z: 0.23, material: doorHardwareMaterial })
    }
    group.add(nightstand)
  }

  const wardrobe = createWardrobe(1.45)
  wardrobe.position.set(LEFT.width / 2 - 0.39, finishedFloorHeight, -0.20)
  wardrobe.rotation.y = -Math.PI / 2
  group.add(wardrobe)

  // Sisakan 68 cm ke kaki ranjang dan 3 cm dari kaki tiang B2.
  const workstation = createWorkstation(0.90)
  workstation.position.set(LEFT.width / 2 - 0.71, finishedFloorHeight, MIDDLE.length / 2 - 0.40)
  addDeskAndChair(group, workstation, 0.16)
  addEnsuiteFixtures(group, finishedFloorHeight)
}

function addRearBedroomFurniture(group) {
  addRightBedroomSet(group, REAR, 'Ranjang Kamar 3')
  // Kursi masuk sebagian ke bawah meja. Sisakan 60 cm sampai kaki ranjang.
  const workstation = createWorkstation(0.90)
  workstation.position.set(RIGHT.width / 2 - 0.78, finishedFloorHeight, REAR.length / 2 - 0.39)
  addDeskAndChair(group, workstation, 0.18)
}

function addFurnitureForModule(group, module) {
  if (module.id === 'front-open') {
    addLivingRoomFurniture(group)
  } else if (module.id === 'middle-right-bedroom') {
    addStudyBedroomFurniture(group)
  } else if (module.id === 'middle-left-bedroom') {
    addMasterBedroomFurniture(group)
  } else if (module.id === 'rear-right-bedroom') {
    addRearBedroomFurniture(group)
  } else if (module.id === 'rear-dining') {
    addDiningSet(group, finishedFloorHeight)
  }
}

function addGrayTileFloor(group, module) {
  const holes = module.id === 'middle-left-bedroom' ? [...floorHoles, ...frameHoles('foundationBeam')] : []
  const postHoles = frameHoles('column')
  const [cx, , cz] = module.position
  for (const [x, z, width, depth] of splitPanel(cx, cz, module.width - jointWidth, module.depth - jointWidth, holes)) {
    addBox(group, { x: x - cx, z: z - cz, width, depth, height: BUILDING.floorThickness,
      y: BUILDING.floorThickness / 2, material: floorGroutMaterial })
  }

  if (module.id === 'middle-left-bedroom') {
    postHoles.push([ENSUITE.centerX, ENSUITE.centerZ, ENSUITE.width / 2, ENSUITE.depth / 2])
  }
  addGrayTiles(group, {
    left: cx - module.width / 2, right: cx + module.width / 2,
    back: cz - module.depth / 2, front: cz + module.depth / 2,
    originX: cx, originZ: cz, holes: postHoles,
  })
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
  group.userData.furniture = group.children.filter((child) => child.isGroup && !child.userData.floorFinish)

  return group
}
