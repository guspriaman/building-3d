// Jarak antarsumbu diukur dari fasad ke belakang. Dinding dapur tetap di Z = -6.
export const ROW_OFFSETS = [0, 5, 10, 14]
const backZ = -6
const depth = ROW_OFFSETS.at(-1)

// Lebar daun diukur tanpa kusen dan celah, dalam meter.
export const DOOR_FRAME = { jamb: 0.044, reveal: 0.006, meetingGap: 0.008 }
export const BUILDING = {
  width: 9,
  depth,
  frontZ: backZ + depth,
  backZ,
  groundY: -0.02,
  wallHeight: 4,
  upperRingBeamHeight: 0.25,
  upperRingBeamWidth: 0.20,
  upperColumnHeadSize: 0.42,
  upperColumnHeadHeight: 0.28,
  roofOverhang: 0.65,
  roofRise: 2.35,
  wallThickness: 0.12,
  columnSize: 0.32,
  floorThickness: 0.12,
  floorTileThickness: 0.025,
  frontLeafWidth: 0.80,
  get doorWidth() {
    const { jamb, reveal, meetingGap } = DOOR_FRAME
    return 2 * (this.frontLeafWidth + jamb + reveal) + meetingGap
  },
  doorHeight: 2.5,
}

// B1 tetap di sisi pintu utama. B2–B4 mengikuti dinding kiri lorong.
export const FACADE_GRID_X = [-4.5, -1.5, 1.5, 4.5]
export const COLUMN_GRID_X = [-4.5, -0.5, 1.5, 4.5]
export const gridCode = (column, row) => `${'ABCD'[column]}${row + 1}`
export const gridAtRow = (row) => row === 0 ? FACADE_GRID_X : COLUMN_GRID_X
export const BAYS = ['left', 'hall', 'right'].map((key, i) => {
  const left = COLUMN_GRID_X[i]
  const right = COLUMN_GRID_X[i + 1]
  return { key, left, right, width: right - left, center: (left + right) / 2 }
})
export const [LEFT, HALL, RIGHT] = BAYS
export const COLUMN_GRID_Z = ROW_OFFSETS.map((offset) => BUILDING.frontZ - offset)

function zone(row) {
  const front = COLUMN_GRID_Z[row]
  const back = COLUMN_GRID_Z[row + 1]
  return { front, back, center: (front + back) / 2, length: front - back }
}

export const FRONT = zone(0)
export const MIDDLE = zone(1)
export const REAR = zone(2)

// P03–P06 memakai satu model kusen. Tinggi kepala diukur dari datum Y = 0.
export const INTERIOR_DOOR = { width: 0.90, height: 2.25 }

// Kamar mandi menempati sebagian modul Kamar 1. Sumbu partisi mengikuti pembagian jendela tinggi.
const windowSpan = MIDDLE.length - BUILDING.columnSize - 0.50
export const wallFaceOffset = BUILDING.wallThickness / 2 + 0.003 + 0.018
export const FRONT_WINDOWS = {
  centers: [-3, 3], width: 1.80, height: 2, bottom: 0.50,
  shade: {
    side: 0.20, projection: 0.75, rise: 0.025, thickness: 0.10, clearance: 0.09,
    get base() { return FRONT_VENTS.top + this.clearance },
  },
}

export const FRONT_VENTS = {
  width: 0.15, height: 0.30, count: 5, gap: 0.30,
  get bottom() { return BUILDING.doorHeight + this.gap },
  get top() { return this.bottom + this.height },
  sideCount: 10,
  get sideSpan() {
    const { spacing } = this.row(FRONT_WINDOWS.width)
    return this.sideCount * this.width + (this.sideCount - 1) * spacing
  },
  row(opening, count = this.count) {
    const { width } = this
    const spacing = (opening - count * width) / (count - 1)
    return { count, spacing }
  },
}

// Align the side window heads with the existing vent rows.
export const SIDE_WINDOWS = {
  height: 0.50,
  get top() { return FRONT_VENTS.top },
  get bottom() { return this.top - this.height },
}

export const ENSUITE = {
  left: LEFT.left,
  right: LEFT.left + 2,
  back: MIDDLE.back,
  front: MIDDLE.center - (windowSpan - 0.045) / 6,
  doorZ: MIDDLE.back + 0.75,
  doorId: 'wall-interior-ensuite',
  partitionId: 'wall-partition-ensuite',
  doorWidth: INTERIOR_DOOR.width,
  doorHeight: INTERIOR_DOOR.height,
  get width() { return this.right - this.left },
  get depth() { return this.front - this.back },
  get centerX() { return (this.left + this.right) / 2 },
  get centerZ() { return (this.back + this.front) / 2 },
}

// P07 di sisi kiri ruang makan. Tepi belakang bukaan sejajar ujung jendela tinggi.
export const DINING_EXIT = {
  id: 'wall-left-rear', x: LEFT.left, width: 1, height: INTERIOR_DOOR.height,
  get z() { return REAR.back + BUILDING.columnSize / 2 + 0.25 + this.width / 2 },
}

// Jarak sumbu pintu ke tiang di pertemuan kamar dan lorong belakang.
const jambOffset = 0.88
export const BEDROOM_DOORS = {
  master: { id: 'wall-partition-belakang-kiri', x: LEFT.right - jambOffset, z: MIDDLE.back },
  second: { id: 'wall-interior-right-middle', x: HALL.right, z: MIDDLE.back + jambOffset },
  third: { id: 'wall-interior-right-rear', x: HALL.right, z: REAR.front - jambOffset },
}

const eaveHalfWidth = BUILDING.width / 2 + BUILDING.roofOverhang
const eaveBackZ = BUILDING.backZ - BUILDING.roofOverhang
const eaveFrontZ = BUILDING.frontZ + BUILDING.roofOverhang

export const HIP_ROOF = {
  eaveHalfWidth,
  eaveBackZ,
  eaveFrontZ,
  ridgeBackZ: eaveBackZ + eaveHalfWidth,
  ridgeFrontZ: eaveFrontZ - eaveHalfWidth,
}

export const SITE = {
  facadeZ: BUILDING.frontZ + wallFaceOffset,
  yardDepth: 5, pavingSlope: 0.01, apronThickness: 0.16,
  terraceY: BUILDING.floorThickness + BUILDING.floorTileThickness,
  slopedCanopyDepth: 3,
  pedestal: 0.46, footingWidth: 1, footingBottom: -0.55, footingHeight: 0.30,
  get footingTop() { return this.footingBottom + this.footingHeight },
  get roadZ() { return this.facadeZ + this.yardDepth },
  roadY: BUILDING.groundY + 0.035,
}

// Depth measured from the plaster face. Only the stone yard slopes to the road.
export const pavingY = depth => SITE.roadY + (SITE.yardDepth - depth) * SITE.pavingSlope

export const TERRACE = {
  postX: FACADE_GRID_X[2],
  postZ: SITE.facadeZ + 2.70,
  beamWidth: 0.40, apronBaseWidth: 0.53, soffitDrop: 0.18, soffitThickness: 0.046, surroundDrop: 0.27,
  get soffitY() { return this.beamY - this.soffitDrop },
  get surroundY() { return this.beamY - this.surroundDrop },
  tieWidth: 0.20, tieHeight: 0.25, tieCenter: -0.23,
  trimWidth: 0.055, trimBands: [0.15, 0.020, 0.048],
  get postDepth() { return this.postZ - SITE.facadeZ },
  get half() { return this.postX + BUILDING.roofOverhang },
  get front() { return this.postZ + BUILDING.roofOverhang },
  get floorDepth() { return this.front - SITE.facadeZ },
  // The highest contact is at the inside edge of the uninterrupted fascia.
  get eaveBottomY() { return BUILDING.wallHeight - this.trimBands.reduce((a, b) => a + b, 0) },
  deckFrontThickness: 0.12,
  deckFall: 0.032,
  get deckFrontY() { return this.eaveBottomY - this.deckFall },
  get deckBaseY() { return this.deckFrontY - this.deckFrontThickness },
  get beamY() { return this.deckBaseY - BUILDING.upperRingBeamHeight / 2 },
  get trimY() { return this.beamY + 0.045 },
  deckY(z) {
    const run = this.front - (HIP_ROOF.eaveFrontZ - this.trimWidth)
    return this.deckFrontY + (this.front - z) * this.deckFall / run
  },
  get deckRearY() { return this.deckY(SITE.facadeZ) },
}

// Arah Z positif adalah bagian depan bangunan.
// Panjang 14 m dibagi menjadi depan 5 m, tengah 5 m, belakang 4 m.
// Lebar dari kiri ke kanan diukur antarsumbu tiang di belakang ruang tamu.
function room(id, planName, location, type, bay, zone, exploded, color) {
  const { width, center } = bay
  const name = location ? `${planName} · ${location}` : planName
  return {
    id, name, planName, type, width, depth: zone.length,
    label: `${name} · ${width} × ${zone.length} m`,
    position: [center, 0, zone.center], exploded, color,
  }
}

// Dari jalan ke belakang, lalu dari kiri ke kanan pada masing-masing baris.
// ID tetap dipakai untuk posisi perabot yang tersimpan dan tujuan jelajah.
export const MODULES = [
  room('front-open', 'Ruang tamu', 'depan', 'front', { width: BUILDING.width, center: 0 }, FRONT, [0, 0, 14], '#d8c9a5'),
  room('middle-left-bedroom', 'Kamar 1 (utama)', 'kiri tengah', 'bedroom-left', LEFT, MIDDLE, [-8, 0, 0], '#c8866b'),
  room('middle-corridor', 'Lorong', 'tengah', 'circulation', HALL, MIDDLE, [0, 0, 0], '#b9b8ad'),
  room('middle-right-bedroom', 'Kamar 2', 'kanan tengah', 'bedroom-right', RIGHT, MIDDLE, [8, 0, 0], '#c8866b'),
  room('rear-dining', 'Ruang makan', 'kiri belakang terbuka', 'dining', LEFT, REAR, [-8, 0, -8], '#8db2a0'),
  room('rear-center', 'Lorong', 'belakang', 'circulation', HALL, REAR, [0, 0, -8], '#91a9b2'),
  room('rear-right-bedroom', 'Kamar 3', 'kanan belakang', 'bedroom-right', RIGHT, REAR, [8, 0, -8], '#8db2a0'),
]

export const BUILDING_SECTIONS = {
  A: { axis: 'x', position: HALL.center, min: -BUILDING.width / 2, max: BUILDING.width / 2, direction: -1 },
  B: {
    axis: 'z',
    position: MODULES.find(({ id }) => id === 'middle-corridor').position[2],
    min: BUILDING.backZ, max: BUILDING.frontZ, direction: 1,
  },
  C: { axis: 'z', position: ENSUITE.doorZ, min: BUILDING.backZ, max: BUILDING.frontZ, direction: 1 },
}
