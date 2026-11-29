import * as THREE from 'three'

import { BUILDING } from './layout.js'
import {
  batakoMaterial,
  beddingMaterial,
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
  lightSteelBraceMaterial,
  lightSteelMaterial,
  mattressMaterial,
  mortarMaterial,
  sofaMaterial,
  structuralBeamMaterial,
  wallMaterial,
  whitePlasterMaterial,
} from './materials.js'

function addBox(group, { width, height, depth, x = 0, y = 0, z = 0, material }) {
  const geometry = new THREE.BoxGeometry(width, height, depth)
  const mesh = new THREE.Mesh(geometry, material)

  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)

  return mesh
}

function addBeamBetween(group, start, end, thickness, material) {
  const startPoint = new THREE.Vector3(...start)
  const endPoint = new THREE.Vector3(...end)
  const direction = endPoint.clone().sub(startPoint)
  const length = direction.length()
  const geometry = new THREE.BoxGeometry(thickness, length, thickness)
  const mesh = new THREE.Mesh(geometry, material)

  mesh.position.copy(startPoint).add(endPoint).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize(),
  )
  mesh.castShadow = true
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

function createWallFinishComponent(wall) {
  const group = createComponent({
    id: `finish-${wall.userData.moduleId}`,
    label: `Lapisan putih — ${wall.userData.label}`,
    componentType: 'wallFinish',
    position: wall.userData.assembled.toArray(),
    explodeDistance: 9,
  })
  const finishThickness = 0.018
  const batakoProjection = wall.userData.usesExistingKitchenWall ? 0 : 0.003

  for (const panel of wall.userData.wallFinishPanels ?? []) {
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
  }

  group.userData.finishThickness = finishThickness
  group.userData.removable = true
  group.userData.sourceWallId = wall.userData.moduleId
  return group
}

const REAR_ROOF_FRONT_Z = -3
const REAR_ROOF_BACK_Z = -6.5
const REAR_ROOF_FRONT_HEIGHT = 3.5
const REAR_ROOF_BACK_HEIGHT = 3.2

function getRearRoofHeight(z) {
  const ratio = THREE.MathUtils.clamp(
    (z - REAR_ROOF_FRONT_Z) / (REAR_ROOF_BACK_Z - REAR_ROOF_FRONT_Z),
    0,
    1,
  )
  return THREE.MathUtils.lerp(REAR_ROOF_FRONT_HEIGHT, REAR_ROOF_BACK_HEIGHT, ratio)
}

function trimWallToRearRoof(group) {
  const orientation = getWallOrientation(group.userData.moduleId)
  const wallBoxes = group.children.filter(
    (child) => child.material === wallMaterial && child.geometry?.type === 'BoxGeometry',
  )

  for (const mesh of wallBoxes) {
    const { width, height, depth } = mesh.geometry.parameters
    const bottom = mesh.position.y - height / 2
    const originalTop = mesh.position.y + height / 2
    const localX = mesh.position.x
    const localZ = mesh.position.z

    if (orientation === 'z') {
      const sliceCount = Math.max(1, Math.ceil(depth / 0.21))
      const sliceDepth = depth / sliceCount
      const backEdgeZ = group.position.z + localZ - depth / 2

      if (originalTop <= getRearRoofHeight(backEdgeZ) + 0.0001) continue

      group.remove(mesh)
      mesh.geometry.dispose()

      for (let index = 0; index < sliceCount; index += 1) {
        const sliceZ = localZ - depth / 2 + sliceDepth * (index + 0.5)
        const worldBackEdgeZ = group.position.z + sliceZ - sliceDepth / 2
        const trimmedTop = Math.min(originalTop, getRearRoofHeight(worldBackEdgeZ))
        const trimmedHeight = trimmedTop - bottom

        if (trimmedHeight <= 0.0001) continue

        addBox(group, {
          width,
          height: trimmedHeight,
          depth: sliceDepth,
          x: localX,
          y: bottom + trimmedHeight / 2,
          z: sliceZ,
          material: wallMaterial,
        })
      }
    } else {
      const worldZ = group.position.z + localZ
      const trimmedTop = Math.min(originalTop, getRearRoofHeight(worldZ))
      const trimmedHeight = trimmedTop - bottom

      if (trimmedTop >= originalTop - 0.0001) continue

      group.remove(mesh)
      mesh.geometry.dispose()

      if (trimmedHeight <= 0.0001) continue

      addBox(group, {
        width,
        height: trimmedHeight,
        depth,
        x: localX,
        y: bottom + trimmedHeight / 2,
        z: localZ,
        material: wallMaterial,
      })
    }
  }

  group.userData.trimmedToRearRoof = true
  group.userData.rearRoofHeights = [REAR_ROOF_BACK_HEIGHT, REAR_ROOF_FRONT_HEIGHT]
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

function addDoorPanel(group, { x, y, width, height, z }) {
  addBox(group, {
    width,
    height,
    depth: 0.025,
    x,
    y,
    z,
    material: doorFrameMaterial,
  })

  addBox(group, {
    width: width - 0.07,
    height: height - 0.07,
    depth: 0.022,
    x,
    y,
    z: z + 0.023,
    material: doorPanelMaterial,
  })
}

function addDoubleFrontDoor(group, frontZ, doorWidth, doorHeight) {
  const leafWidth = doorWidth / 2
  const doorZ = frontZ + 0.085
  const faceZ = doorZ + 0.052

  for (const direction of [-1, 1]) {
    const leafX = direction * leafWidth / 2

    addBox(group, {
      width: leafWidth,
      height: doorHeight,
      depth: 0.08,
      x: leafX,
      y: doorHeight / 2,
      z: doorZ,
      material: doorMaterial,
    })

    addDoorPanel(group, {
      x: leafX,
      y: doorHeight * 0.7,
      width: leafWidth - 0.24,
      height: doorHeight * 0.41,
      z: faceZ,
    })

    addDoorPanel(group, {
      x: leafX,
      y: doorHeight * 0.25,
      width: leafWidth - 0.24,
      height: doorHeight * 0.27,
      z: faceZ,
    })

    const handleX = direction * 0.12
    addBox(group, {
      width: 0.075,
      height: 0.3,
      depth: 0.045,
      x: handleX,
      y: 1.03,
      z: faceZ + 0.045,
      material: doorHardwareMaterial,
    })
    addBox(group, {
      width: 0.035,
      height: 0.34,
      depth: 0.07,
      x: handleX + direction * 0.045,
      y: 0.98,
      z: faceZ + 0.09,
      material: doorHardwareMaterial,
    })
  }

  for (const x of [-doorWidth / 2 - 0.06, doorWidth / 2 + 0.06]) {
    addBox(group, {
      width: 0.12,
      height: doorHeight + 0.12,
      depth: 0.12,
      x,
      y: (doorHeight + 0.12) / 2,
      z: frontZ + 0.1,
      material: doorFrameMaterial,
    })
  }

  addBox(group, {
    width: doorWidth + 0.24,
    height: 0.12,
    depth: 0.12,
    y: doorHeight + 0.06,
    z: frontZ + 0.1,
    material: doorFrameMaterial,
  })

  addBox(group, {
    width: 0.024,
    height: doorHeight - 0.08,
    depth: 0.025,
    y: doorHeight / 2,
    z: faceZ + 0.025,
    material: doorFrameMaterial,
  })
}

function addThreePanelFrontWindow(group, { centerX, centerY, width, height, frontZ }) {
  const panelWidth = width / 3
  const frameWidth = 0.075
  const windowBottom = centerY - height / 2
  const windowZ = frontZ + 0.085

  for (const offset of [-1, 0, 1]) {
    addBox(group, {
      width: panelWidth - frameWidth,
      height: height - frameWidth * 2,
      depth: 0.045,
      x: centerX + offset * panelWidth,
      y: centerY,
      z: windowZ,
      material: glassMaterial,
    })
  }

  for (const offset of [-1.5, -0.5, 0.5, 1.5]) {
    addBox(group, {
      width: frameWidth,
      height: height + 0.12,
      depth: 0.1,
      x: centerX + offset * panelWidth,
      y: centerY,
      z: frontZ + 0.12,
      material: frameMaterial,
    })
  }

  const horizontalFrameLevels = [
    windowBottom,
    windowBottom + height / 3,
    windowBottom + (height * 2) / 3,
    windowBottom + height,
  ]

  for (const y of horizontalFrameLevels) {
    addBox(group, {
      width: width + 0.12,
      height: frameWidth,
      depth: 0.1,
      x: centerX,
      y,
      z: frontZ + 0.12,
      material: frameMaterial,
    })
  }
}

function addHorizontalFrontVentilation(group, { centerX, centerY, width, frontZ }) {
  const height = 0.2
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

  addDoubleFrontDoor(group, frontZ, doorWidth, doorHeight)

  for (const x of windowCenters) {
    addThreePanelFrontWindow(group, {
      centerX: x,
      centerY: windowY,
      width: windowWidth,
      height: windowHeight,
      frontZ,
    })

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

  const faceX = outwardDirection * (thickness / 2 + 0.035)
  addBox(group, {
    width: 0.035,
    height: windowHeight - 0.06,
    depth: openingLength - 0.16,
    x: faceX,
    y: windowBottom + windowHeight / 2,
    material: glassMaterial,
  })

  for (const z of [-openingLength / 2 + 0.04, openingLength / 2 - 0.04]) {
    addBox(group, {
      width: 0.1,
      height: windowHeight,
      depth: 0.08,
      x: faceX,
      y: windowBottom + windowHeight / 2,
      z,
      material: clerestoryFrameMaterial,
    })
  }

  for (const y of [windowBottom + 0.03, windowTop - 0.03]) {
    addBox(group, {
      width: 0.1,
      height: 0.06,
      depth: openingLength,
      x: faceX,
      y,
      material: clerestoryFrameMaterial,
    })
  }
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

  const faceZ = outwardDirection * (thickness / 2 + 0.035)
  addBox(group, {
    width: openingLength - 0.16,
    height: windowHeight - 0.06,
    depth: 0.035,
    y: windowBottom + windowHeight / 2,
    z: faceZ,
    material: glassMaterial,
  })

  for (const x of [-openingLength / 2 + 0.04, openingLength / 2 - 0.04]) {
    addBox(group, {
      width: 0.08,
      height: windowHeight,
      depth: 0.1,
      x,
      y: windowBottom + windowHeight / 2,
      z: faceZ,
      material: clerestoryFrameMaterial,
    })
  }

  for (const y of [windowBottom + 0.03, windowTop - 0.03]) {
    addBox(group, {
      width: openingLength,
      height: 0.06,
      depth: 0.1,
      y,
      z: faceZ,
      material: clerestoryFrameMaterial,
    })
  }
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
  const faceZ = thickness / 2 + 0.055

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

  // Daun pintu kamar: tinggi 2 meter dan lebar tepat 1 meter.
  addBox(group, {
    width: doorWidth,
    height: doorHeight,
    depth: 0.075,
    x: doorOffset,
    y: doorHeight / 2,
    z: faceZ,
    material: doorMaterial,
  })
  addDoorPanel(group, {
    x: doorOffset,
    y: 1.42,
    width: doorWidth - 0.22,
    height: 0.78,
    z: faceZ + 0.05,
  })
  addDoorPanel(group, {
    x: doorOffset,
    y: 0.48,
    width: doorWidth - 0.22,
    height: 0.5,
    z: faceZ + 0.05,
  })

  // Kusen luar menyatukan pintu dan ventilasi menjadi bukaan 1 × 2,5 meter.
  for (const x of [doorLeft + 0.04, doorRight - 0.04]) {
    addBox(group, {
      width: 0.08,
      height: openingHeight,
      depth: 0.1,
      x,
      y: openingHeight / 2,
      z: faceZ + 0.035,
      material: doorFrameMaterial,
    })
  }
  for (const y of [doorHeight + 0.035, openingHeight - 0.035]) {
    addBox(group, {
      width: doorWidth,
      height: 0.07,
      depth: 0.1,
      x: doorOffset,
      y,
      z: faceZ + 0.035,
      material: doorFrameMaterial,
    })
  }

  // Empat kisi horizontal membentuk ventilasi udara setinggi 50 cm.
  for (const y of [2.1, 2.2, 2.3, 2.4]) {
    addBox(group, {
      width: doorWidth - 0.18,
      height: 0.035,
      depth: 0.07,
      x: doorOffset,
      y,
      z: faceZ + 0.065,
      material: frameMaterial,
    })
  }

  addBox(group, {
    width: 0.055,
    height: 0.22,
    depth: 0.055,
    x: doorOffset + handleDirection * 0.36,
    y: 1.02,
    z: faceZ + 0.09,
    material: doorHardwareMaterial,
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

function addDoorPanelAlongZ(group, { x, y, z, depth, height, outwardDirection }) {
  addBox(group, {
    width: 0.025,
    height,
    depth,
    x,
    y,
    z,
    material: doorFrameMaterial,
  })
  addBox(group, {
    width: 0.022,
    height: height - 0.07,
    depth: depth - 0.07,
    x: x + outwardDirection * 0.023,
    y,
    z,
    material: doorPanelMaterial,
  })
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
  const faceX = outwardDirection * (thickness / 2 + 0.055)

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

  addBox(group, {
    width: 0.075,
    height: doorHeight,
    depth: doorWidth,
    x: faceX,
    y: doorHeight / 2,
    z: doorOffset,
    material: doorMaterial,
  })
  addDoorPanelAlongZ(group, {
    x: faceX + outwardDirection * 0.05,
    y: 1.42,
    z: doorOffset,
    depth: doorWidth - 0.22,
    height: 0.78,
    outwardDirection,
  })
  addDoorPanelAlongZ(group, {
    x: faceX + outwardDirection * 0.05,
    y: 0.48,
    z: doorOffset,
    depth: doorWidth - 0.22,
    height: 0.5,
    outwardDirection,
  })

  for (const z of [doorBack + 0.04, doorFront - 0.04]) {
    addBox(group, {
      width: 0.1,
      height: openingHeight,
      depth: 0.08,
      x: faceX + outwardDirection * 0.035,
      y: openingHeight / 2,
      z,
      material: doorFrameMaterial,
    })
  }
  for (const y of [doorHeight + 0.035, openingHeight - 0.035]) {
    addBox(group, {
      width: 0.1,
      height: 0.07,
      depth: doorWidth,
      x: faceX + outwardDirection * 0.035,
      y,
      z: doorOffset,
      material: doorFrameMaterial,
    })
  }

  for (const y of [2.1, 2.2, 2.3, 2.4]) {
    addBox(group, {
      width: 0.07,
      height: 0.035,
      depth: doorWidth - 0.18,
      x: faceX + outwardDirection * 0.065,
      y,
      z: doorOffset,
      material: frameMaterial,
    })
  }

  addBox(group, {
    width: 0.055,
    height: 0.22,
    depth: 0.055,
    x: faceX + outwardDirection * 0.09,
    y: 1.02,
    z: doorOffset - 0.36,
    material: doorHardwareMaterial,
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

function createArchedDoorMesh() {
  const doorWidth = 1
  const straightHeight = 2
  const archRadius = 0.5
  const doorDepth = 0.075
  const shape = new THREE.Shape()

  shape.moveTo(-doorWidth / 2, 0)
  shape.lineTo(doorWidth / 2, 0)
  shape.lineTo(doorWidth / 2, straightHeight)
  shape.absarc(0, straightHeight, archRadius, 0, Math.PI, false)
  shape.closePath()

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: doorDepth,
    bevelEnabled: false,
    curveSegments: 32,
    steps: 1,
  })
  geometry.translate(0, 0, -doorDepth / 2)

  const mesh = new THREE.Mesh(geometry, doorMaterial)
  mesh.position.z = -0.105
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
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

  group.add(createArchedDoorMesh())

  // Kusen tegak dan kusen lengkung pada sisi luar bangunan.
  for (const x of [-doorWidth / 2, doorWidth / 2]) {
    addBox(group, {
      width: 0.08,
      height: straightHeight,
      depth: 0.1,
      x,
      y: straightHeight / 2,
      z: -0.13,
      material: doorFrameMaterial,
    })
  }

  const archPoints = []
  for (let index = 0; index <= 24; index += 1) {
    const angle = Math.PI - (Math.PI * index) / 24
    archPoints.push(
      new THREE.Vector3(
        Math.cos(angle) * archRadius,
        straightHeight + Math.sin(angle) * archRadius,
        -0.13,
      ),
    )
  }
  const archCurve = new THREE.CatmullRomCurve3(archPoints)
  const archGeometry = new THREE.TubeGeometry(archCurve, 32, 0.04, 8, false)
  const archFrame = new THREE.Mesh(archGeometry, doorFrameMaterial)
  archFrame.castShadow = true
  group.add(archFrame)

  addBox(group, {
    width: 0.72,
    height: 0.76,
    depth: 0.025,
    y: 1.42,
    z: -0.16,
    material: doorPanelMaterial,
  })
  addBox(group, {
    width: 0.72,
    height: 0.5,
    depth: 0.025,
    y: 0.5,
    z: -0.16,
    material: doorPanelMaterial,
  })
  addBox(group, {
    width: 0.055,
    height: 0.22,
    depth: 0.055,
    x: 0.34,
    y: 1.02,
    z: -0.19,
    material: doorHardwareMaterial,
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
          label: `Dinding kamar ${rowLabel} ${sideLabel} dengan pintu`,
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
          label: `Dinding dalam kamar depan ${side.label}`,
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

  const rearRoomWallIds = new Set([
    'wall-left-rear',
    'wall-right-rear',
    'wall-interior-left-rear',
    'wall-interior-right-rear',
    'wall-partition-belakang-kiri',
    'wall-partition-belakang-kanan',
    'wall-back-1',
    'wall-back-2',
    'wall-back-3',
  ])

  for (const wall of walls) {
    if (rearRoomWallIds.has(wall.userData.moduleId)) {
      trimWallToRearRoof(wall)
    }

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

export function createColumnComponents() {
  const columns = []
  const xPositions = [-4.5, -1.5, 1.5, 4.5]
  const zPositions = [BUILDING.frontZ, 1, -3, BUILDING.backZ]
  const letters = ['A', 'B', 'C', 'D']
  const size = BUILDING.columnSize

  for (const [rowIndex, z] of zPositions.entries()) {
    for (const [columnIndex, x] of xPositions.entries()) {
      const code = `${letters[columnIndex]}${rowIndex + 1}`
      const columnHeight = z === BUILDING.backZ ? 3 : BUILDING.wallHeight
      const group = createComponent({
        id: `column-${code.toLowerCase()}`,
        label: `Tiang struktur ${code} — ${columnHeight} m`,
        componentType: 'column',
        position: [x, 0, z],
        explodeDistance: 7,
      })
      group.userData.columnHeight = columnHeight
      group.userData.isLowerRearColumn = z === BUILDING.backZ

      addBox(group, {
        width: size,
        height: columnHeight - 0.24,
        depth: size,
        y: columnHeight / 2,
        material: columnMaterial,
      })
      addBox(group, {
        width: size + 0.12,
        height: 0.18,
        depth: size + 0.12,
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
  const xPositions = [-4.5, -1.5, 1.5, 4.5]
  const zPositions = [BUILDING.frontZ, 1, -3, BUILDING.backZ]
  const letters = ['A', 'B', 'C', 'D']

  for (const [rowIndex, z] of zPositions.entries()) {
    for (const [columnIndex, x] of xPositions.entries()) {
      const code = `${letters[columnIndex]}${rowIndex + 1}`
      const group = createComponent({
        id: `foundation-${code.toLowerCase()}`,
        label: `Poer dan pedestal pondasi ${code}`,
        componentType: 'foundation',
        position: [x, -0.55, z],
        explodeDistance: 8,
      })

      group.userData.exploded.y = 0.75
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

function addStructuralGridBeams(group, beamHeight, beamWidth, material) {
  const xCenters = [-3, 0, 3]
  const zRows = [BUILDING.frontZ, 1, -3, BUILDING.backZ]
  const xColumns = [-4.5, -1.5, 1.5, 4.5]
  const depthSegments = [
    { center: 3, length: 4 },
    { center: -1, length: 4 },
    { center: -4.5, length: 3 },
  ]

  for (const z of zRows) {
    for (const x of xCenters) {
      addBox(group, {
        width: 3,
        height: beamHeight,
        depth: beamWidth,
        x,
        material,
      })
    }
  }

  for (const x of xColumns) {
    for (const segment of depthSegments) {
      addBox(group, {
        width: beamWidth,
        height: beamHeight,
        depth: segment.length,
        x,
        z: segment.center,
        material,
      })
    }
  }
}

function addUpperRingBeamGrid(group, beamHeight, beamWidth, material) {
  const fullHeightRows = [BUILDING.frontZ, 1, -3]
  const outerColumnLines = [-4.5, 4.5]
  const corridorColumnLines = [-1.5, 1.5]

  // Tiga baris depan tetap pada elevasi 4 meter.
  for (const z of fullHeightRows) {
    addBox(group, {
      width: BUILDING.width,
      height: beamHeight,
      depth: beamWidth,
      z,
      material,
    })
  }

  // Balok belakang berada di atas tiang 3 meter; puncaknya mencapai 3,20 meter.
  addBox(group, {
    width: BUILDING.width,
    height: 0.2,
    depth: beamWidth,
    y: -0.9,
    z: BUILDING.backZ,
    material,
  })

  // Balok tepi kiri dan kanan tetap datar sampai ujung kamar master.
  for (const x of outerColumnLines) {
    addBox(group, {
      width: beamWidth,
      height: beamHeight,
      depth: 8,
      x,
      z: 1,
      material,
    })
  }

  // Dua balok lorong hanya berada pada kamar master, tidak masuk ruang tamu.
  for (const x of corridorColumnLines) {
    addBox(group, {
      width: beamWidth,
      height: beamHeight,
      depth: 4,
      x,
      z: -1,
      material,
    })
  }

  // Dudukan atap belakang terpisah: 3,50 m di depan dan 3,20 m di belakang.
  for (const x of [...outerColumnLines.slice(0, 1), ...corridorColumnLines, ...outerColumnLines.slice(1)]) {
    addBeamBetween(group, [x, -0.6, -3], [x, -0.9, BUILDING.backZ], beamWidth, material)
  }
}

export function createFoundationBeamComponent() {
  const group = createComponent({
    id: 'foundation-tie-beam-grid',
    label: 'Jaringan sloof pengikat pondasi',
    componentType: 'foundationBeam',
    position: [0, 0.1, 0],
    explodeDistance: 10,
  })

  group.userData.exploded.set(0, 1.1, 12)
  group.userData.preliminarySpecification = 'Sloof konseptual 20 × 25 cm, menerus dua arah'
  addStructuralGridBeams(group, 0.25, 0.2, structuralBeamMaterial)
  return group
}

export function createUpperRingBeamComponent() {
  const group = createComponent({
    id: 'upper-ring-beam-grid',
    label: 'Ring balok dan kepala kolom atas',
    componentType: 'ringBeam',
    position: [0, BUILDING.wallHeight, 0],
    explodeDistance: 8,
  })

  group.userData.exploded.set(0, BUILDING.wallHeight + 4.5, 0)
  group.userData.preliminarySpecification = 'Ring balok konseptual: zona utama 4 m; dudukan atap belakang terpisah dari 3,50 m ke 3,20 m menuju dapur'
  group.userData.beamLayout = {
    transverseRows: [
      { z: BUILDING.frontZ, height: 4 },
      { z: 1, height: 4 },
      { z: -3, height: 4 },
      { z: BUILDING.backZ, height: 3 },
    ],
    fullHeightSides: [-4.5, 4.5],
    corridorLines: [-1.5, 1.5],
    corridorZRange: [-3, 1],
    rearSlopeZRange: [BUILDING.backZ, -3],
    rearSlopeHeights: [3.2, 3.5],
    roofLevelDrop: 0.5,
    livingRoomLongitudinalBeams: 0,
  }
  addUpperRingBeamGrid(group, 0.25, 0.2, structuralBeamMaterial)

  for (const x of [-4.5, -1.5, 1.5, 4.5]) {
    for (const z of [BUILDING.frontZ, 1, -3, BUILDING.backZ]) {
      addBox(group, {
        width: 0.42,
        height: 0.28,
        depth: 0.42,
        x,
        y: z === BUILDING.backZ ? -0.93 : 0,
        z,
        material: structuralBeamMaterial,
      })
    }
  }

  return group
}

export function createLightSteelRoofFrameComponent() {
  const group = createComponent({
    id: 'light-steel-roof-frame',
    label: 'Rangka baja ringan limasan utama dan atap miring belakang',
    componentType: 'roofFrame',
    position: [0, BUILDING.wallHeight, 0],
    explodeDistance: 8,
  })
  const eaveHalfWidth = BUILDING.width / 2 + 0.5
  const mainBackZ = -3.5
  const rearFrontZ = -3
  const mainFrontZ = BUILDING.frontZ + 0.5
  const apexZ = (mainBackZ + mainFrontZ) / 2
  const eaveY = -0.04
  const bottomChordY = 0.16
  const apexY = 2.28
  const profileSize = 0.075
  const rearBackZ = BUILDING.backZ - 0.5
  const rearHighFrameY = -0.56
  const rearLowFrameY = -0.86
  const rearSlopeY = (z) => {
    const ratio = (z - rearFrontZ) / (rearBackZ - rearFrontZ)
    return rearHighFrameY + (rearLowFrameY - rearHighFrameY) * ratio
  }

  group.userData.exploded.set(0, BUILDING.wallHeight + 8, 0)
  group.userData.preliminarySpecification = 'Baja ringan konseptual: limasan ber-overstek di belakang kamar master; atap belakang terpisah turun 30 cm dari 3,50 m ke 3,20 m'
  group.userData.roofZones = {
    hipRoofZRange: [-3, BUILDING.frontZ],
    rearShedRoofZRange: [BUILDING.backZ, -3],
    rearSurfaceHeights: [3.2, 3.5],
    verticalLevelDifference: 0.5,
  }

  // Keliling dan empat jurai atap limasan utama sampai garis belakang kamar master.
  addBeamBetween(group, [-eaveHalfWidth, eaveY, mainBackZ], [eaveHalfWidth, eaveY, mainBackZ], profileSize, lightSteelMaterial)
  addBeamBetween(group, [-eaveHalfWidth, eaveY, mainFrontZ], [eaveHalfWidth, eaveY, mainFrontZ], profileSize, lightSteelMaterial)
  addBeamBetween(group, [-eaveHalfWidth, eaveY, mainBackZ], [-eaveHalfWidth, eaveY, mainFrontZ], profileSize, lightSteelMaterial)
  addBeamBetween(group, [eaveHalfWidth, eaveY, mainBackZ], [eaveHalfWidth, eaveY, mainFrontZ], profileSize, lightSteelMaterial)

  for (const x of [-eaveHalfWidth, eaveHalfWidth]) {
    for (const z of [mainBackZ, mainFrontZ]) {
      addBeamBetween(group, [x, eaveY, z], [0, apexY, apexZ], profileSize, lightSteelMaterial)
    }
  }

  // Kasau kipas berjarak nominal 1 meter pada keempat bidang limasan.
  for (let x = -4; x <= 4; x += 1) {
    addBeamBetween(group, [x, eaveY, mainBackZ], [0, apexY, apexZ], 0.055, lightSteelMaterial)
    addBeamBetween(group, [x, eaveY, mainFrontZ], [0, apexY, apexZ], 0.055, lightSteelMaterial)
  }
  for (let z = -2; z <= BUILDING.frontZ; z += 1) {
    addBeamBetween(group, [-eaveHalfWidth, eaveY, z], [0, apexY, apexZ], 0.055, lightSteelMaterial)
    addBeamBetween(group, [eaveHalfWidth, eaveY, z], [0, apexY, apexZ], 0.055, lightSteelMaterial)
  }

  // Gording berbentuk cincin mengikuti bidang limasan.
  for (const ratio of [0.32, 0.62]) {
    const x = eaveHalfWidth * (1 - ratio)
    const y = eaveY + (apexY - eaveY) * ratio
    const backZ = mainBackZ + (apexZ - mainBackZ) * ratio
    const frontZ = mainFrontZ + (apexZ - mainFrontZ) * ratio
    addBeamBetween(group, [-x, y, backZ], [x, y, backZ], 0.055, lightSteelMaterial)
    addBeamBetween(group, [-x, y, frontZ], [x, y, frontZ], 0.055, lightSteelMaterial)
    addBeamBetween(group, [-x, y, backZ], [-x, y, frontZ], 0.055, lightSteelMaterial)
    addBeamBetween(group, [x, y, backZ], [x, y, frontZ], 0.055, lightSteelMaterial)
  }

  for (const z of [-3, 0, 2.5, BUILDING.frontZ]) {
    addBeamBetween(group, [-BUILDING.width / 2, bottomChordY, z], [BUILDING.width / 2, bottomChordY, z], 0.06, lightSteelBraceMaterial)
  }

  // Rangka kamar belakang berupa satu bidang lurus yang turun menuju dapur.
  for (let x = -5; x <= 5; x += 1) {
    addBeamBetween(
      group,
      [x, rearSlopeY(rearFrontZ), rearFrontZ],
      [x, rearSlopeY(rearBackZ), rearBackZ],
      profileSize,
      lightSteelMaterial,
    )
  }

  for (const ratio of [0, 0.25, 0.5, 0.75, 1]) {
    const z = rearFrontZ + (rearBackZ - rearFrontZ) * ratio
    addBeamBetween(
      group,
      [-eaveHalfWidth, rearSlopeY(z), z],
      [eaveHalfWidth, rearSlopeY(z), z],
      0.055,
      lightSteelMaterial,
    )
  }

  addBeamBetween(
    group,
    [-4.5, rearSlopeY(rearFrontZ) + 0.04, rearFrontZ],
    [4.5, rearSlopeY(rearBackZ) + 0.04, rearBackZ],
    0.035,
    lightSteelBraceMaterial,
  )
  addBeamBetween(
    group,
    [4.5, rearSlopeY(rearFrontZ) + 0.04, rearFrontZ],
    [-4.5, rearSlopeY(rearBackZ) + 0.04, rearBackZ],
    0.035,
    lightSteelBraceMaterial,
  )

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
    material: beddingMaterial,
  })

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
  if (module.id === 'middle-left-bedroom') {
    addMasterBedroomFurniture(group, -1)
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
  const tileHeight = 0.025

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

  return group
}
