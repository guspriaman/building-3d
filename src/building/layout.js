export const BUILDING = {
  width: 9,
  depth: 11,
  frontZ: 5,
  backZ: -6,
  groundY: -0.02,
  wallHeight: 4,
  upperRingBeamHeight: 0.25,
  upperRingBeamWidth: 0.20,
  upperColumnHeadSize: 0.42,
  roofOverhang: 0.65,
  roofRise: 2.35,
  wallThickness: 0.12,
  columnSize: 0.32,
  floorThickness: 0.12,
  floorTileThickness: 0.025,
  doorWidth: 2,
  doorHeight: 2.5,
}

export const COLUMN_GRID_X = [-4.5, -1.5, 1.5, 4.5]
export const COLUMN_GRID_Z = [BUILDING.frontZ, 1, -3, BUILDING.backZ]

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

// Arah Z positif adalah bagian depan bangunan.
// Panjang 11 m dibagi menjadi: depan 4 m, tengah 4 m, belakang 3 m.
// Lebar 9 m dibagi menjadi: kiri 3 m, tengah 3 m, kanan 3 m.
export const MODULES = [
  {
    id: 'front-open',
    label: 'Ruang tamu dan taman depan 9 × 4 m',
    type: 'front',
    width: 9,
    depth: 4,
    position: [0, 0, 3],
    exploded: [0, 0, 10],
    color: '#d8c9a5',
  },
  {
    id: 'middle-left-bedroom',
    label: 'Ruang kerja kiri depan 3 × 4 m',
    type: 'office',
    width: 3,
    depth: 4,
    position: [-3, 0, -1],
    exploded: [-8, 0, 0],
    color: '#c8866b',
  },
  {
    id: 'middle-corridor',
    label: 'Koridor tengah 3 × 4 m',
    type: 'circulation',
    width: 3,
    depth: 4,
    position: [0, 0, -1],
    exploded: [0, 0, 0],
    color: '#b9b8ad',
  },
  {
    id: 'middle-right-bedroom',
    label: 'Kamar depan kanan 3 × 4 m',
    type: 'bedroom-right',
    width: 3,
    depth: 4,
    position: [3, 0, -1],
    exploded: [8, 0, 0],
    color: '#c8866b',
  },
  {
    id: 'rear-left-bedroom',
    label: 'Kamar belakang kiri 3 × 3 m',
    type: 'bedroom-left',
    width: 3,
    depth: 3,
    position: [-3, 0, -4.5],
    exploded: [-8, 0, -8],
    color: '#8db2a0',
  },
  {
    id: 'rear-center',
    label: 'Area belakang tengah 3 × 3 m',
    type: 'rear-center',
    width: 3,
    depth: 3,
    position: [0, 0, -4.5],
    exploded: [0, 0, -8],
    color: '#91a9b2',
  },
  {
    id: 'rear-right-bedroom',
    label: 'Kamar belakang kanan 3 × 3 m',
    type: 'bedroom-right',
    width: 3,
    depth: 3,
    position: [3, 0, -4.5],
    exploded: [8, 0, -8],
    color: '#8db2a0',
  },
]

export const BUILDING_SECTIONS = {
  A: { axis: 'x', position: 0, min: -BUILDING.width / 2, max: BUILDING.width / 2, direction: -1 },
  B: {
    axis: 'z',
    position: MODULES.find(({ id }) => id === 'middle-corridor').position[2],
    min: BUILDING.backZ, max: BUILDING.frontZ, direction: 1,
  },
}
