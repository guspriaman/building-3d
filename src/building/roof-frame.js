import * as THREE from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { BUILDING, HIP_ROOF } from './layout.js'
import { createComponent } from './geometry.js'

const { upperRingBeamHeight, upperColumnHeadHeight } = BUILDING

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
  group.userData.exploded.set(0, BUILDING.wallHeight + 6, 0)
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
    [leftFront, leftBack],
    [rightFront, leftFront],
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
    battens.push([a, b], [b, c], [d, a])
    battens.push([c, d])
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
