import './style.css'

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { createElectricalInstallation } from './building/createElectrical.js'
import { createDaylight, createSurroundings } from './building/daylight.js'
import { loadFurniture } from './building/furniture.js'
import { furnitureRooms, setFurnitureVisible } from './building/furniture-layout.js'
import { createColumnFinishes } from './building/column-finishes.js'
import { createCanopyView } from './building/canopy-view.js'
import { createColumnEditor } from './building/column-editor.js'
import { createFurnitureEditor } from './building/furniture-editor.js'
import { createPlumbing } from './building/createPlumbing.js'
import { createPlumbingView } from './building/plumbing-view.js'
import { createFrameView } from './building/ensuite-frame-view.js'
import { createStructureView } from './building/structure-view.js'
import { createFoundationView } from './building/foundation-view.js'
import { loadBuildingSurfaces } from './building/materials.js'
import { createSectionView } from './building/section-view.js'
import { createWalkMap } from './building/walk-layout.js'
import { createWalkView } from './building/walk-view.js'

import {
  addFrontWallBeamGuides,
  addLintelGuides,
  addOpeningJambGuides,
  addWindowFoundationGuides,
  createEnsuiteFrame,
  createBuildingModule,
  createColumnComponents,
  createFrontCanopy, createTerraceFrame,
  createFrontSite,
  createFoundationBeamComponent,
  createFoundationComponents,
  createLightSteelRoofFrameComponent,
  createUpperRingBeamComponent,
  createWallComponents, createWindowShades,
  createWallFinishComponents,
} from './building/createModule.js'
import { createRoof } from './building/createRoof.js'
import { BUILDING, TERRACE, MODULES, LEFT, FRONT, REAR, DINING_EXIT, SIDE_WINDOWS } from './building/layout.js'

const app = document.querySelector('#app')
const initialView = new URLSearchParams(window.location.search).get('tampilan')
const sidebarPanel = document.querySelector('#sidebarPanel')
const menuToggle = document.querySelector('#menuToggle')
const selectionName = document.querySelector('#selectionName')
const selectionPosition = document.querySelector('#selectionPosition')
const moduleList = document.querySelector('#moduleList')
const openingActions = document.querySelector('#openingActions')
const roofButton = document.querySelector('#roofButton')
const roofAssemblyButton = document.querySelector('#roofAssemblyButton')
const roofFrameNote = document.querySelector('#roofFrameNote')
const ceilingButton = document.querySelector('#ceilingButton')
const electricalButton = document.querySelector('#electricalButton')
const electricalNote = document.querySelector('#electricalNote')
const canopyVariant = document.querySelector('#canopyVariant')
const lightingControls = document.querySelector('#lightingControls')
const lightingButtonList = document.querySelector('#lightingButtons')
let walk
let section
let foundation
let water
let frameView
let furnitureEditor
let columnEditor
let canopyView
let structureView
let shadowsDirty = true

function setSidebarOpen(isOpen) {
  const restoreFocus = !isOpen && sidebarPanel.contains(document.activeElement)
  sidebarPanel.hidden = !isOpen
  menuToggle.setAttribute('aria-expanded', String(isOpen))
  const label = isOpen ? 'Tutup menu' : 'Buka menu'
  menuToggle.setAttribute('aria-label', label)
  menuToggle.title = label
  if (restoreFocus) menuToggle.focus()
}

menuToggle.addEventListener('click', () => setSidebarOpen(sidebarPanel.hidden))
app.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.key !== 'Escape') return
  if (structureView?.active) return structureView.stop()
  if (canopyView?.active) return canopyView.stop()
  if (columnEditor?.active) return columnEditor.stop()
  if (furnitureEditor?.active) return
  if (frameView?.active) frameView.stop()
  else if (walk?.active) walk.stop()
  else if (section?.active) section.stop()
  else if (foundation?.active) foundation.stop()
  else if (water?.active) water.stop()
  else if (!sidebarPanel.hidden) setSidebarOpen(false)
})

const scene = new THREE.Scene()

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  160,
)
updateCameraViewport()

function updateCameraViewport() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.zoom = Math.min(1, camera.aspect / 1.05)
  camera.updateProjectionMatrix()
}

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.shadowMap.autoUpdate = false
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
app.appendChild(renderer.domElement)
renderer.domElement.setAttribute('aria-label', 'Model 3D rumah modular')
loadBuildingSurfaces(renderer).then(() => {
  app.dataset.materials = 'ready'
}).catch((error) => {
  app.dataset.materials = 'fallback'
  console.error('Tekstur material gagal dimuat.', error)
})

const orbitControls = new OrbitControls(camera, renderer.domElement)
orbitControls.enableDamping = true
orbitControls.dampingFactor = 0.055
orbitControls.minDistance = 3
orbitControls.maxDistance = 58
orbitControls.maxPolarAngle = Math.PI / 2.04
resetModelCamera()

function resetModelCamera() {
  camera.position.set(-14, 13.4, BUILDING.frontZ + 16.5)
  orbitControls.target.set(camera.aspect > 1.15 && !sidebarPanel.hidden ? -2.0 : 0, 2.1, (BUILDING.frontZ + BUILDING.backZ + 3) / 2)
  orbitControls.update()
}

const transformControls = new TransformControls(camera, renderer.domElement)
transformControls.setMode('translate')
transformControls.setTranslationSnap(0.5)
transformControls.showY = false
scene.add(transformControls.getHelper())

transformControls.addEventListener('dragging-changed', (event) => {
  orbitControls.enabled = !event.value && !walk?.active
})

const daylight = createDaylight(renderer, scene)
const surroundings = createSurroundings()
const frontSite = createFrontSite()
scene.add(surroundings, frontSite)

const grid = new THREE.GridHelper(50, 100, '#ecf3ef', '#78958d')
grid.position.y = 0.006
grid.material.transparent = true
grid.material.opacity = 0.24
grid.visible = false
scene.add(grid)
const gridButton = document.querySelector('#gridButton')
let showGrid = false
gridButton.addEventListener('click', () => {
  showGrid = !showGrid
  grid.visible = showGrid && !walk?.active
  gridButton.setAttribute('aria-pressed', String(showGrid))
})

const buildingModules = new Map()
const movementTargets = new Map()
const floorModules = []

for (const moduleDefinition of MODULES) {
  const moduleGroup = createBuildingModule(moduleDefinition)
  floorModules.push(moduleGroup)
  scene.add(moduleGroup)
  buildingModules.set(moduleDefinition.id, moduleGroup)
  movementTargets.set(moduleDefinition.id, moduleGroup.position.clone())
}

loadFurniture(scene, () => {
  shadowsDirty = true
  section?.refresh()
}).catch((error) => console.warn('Sebagian perabot memakai bentuk cadangan.', error))

const wallComponents = createWallComponents()
const windowShades = createWindowShades()
const wallFinishes = createWallFinishComponents(wallComponents)
const wallBeamGuides = addFrontWallBeamGuides(wallComponents, wallFinishes)
const lintelGuides = addLintelGuides(wallComponents, wallFinishes)
const jambGuides = addOpeningJambGuides(wallComponents, wallFinishes)
const foundations = createFoundationComponents()
const foundationBeam = createFoundationBeamComponent()
const windowFoundationGuides = addWindowFoundationGuides(wallComponents, foundations)
const roofFrame = createLightSteelRoofFrameComponent()
const canopy = createFrontCanopy()
const terrace = createTerraceFrame()
const terraceParts = type => terrace.filter(p => p.userData.componentType === type)
const porchBases = terraceParts('foundation')
const porchTies = terraceParts('foundationBeam')
const porchColumns = terraceParts('column')
const columns = createColumnComponents()
const pipes = createPlumbing()
const bathFrame = createEnsuiteFrame()
const bathBeams = bathFrame.filter(p => p.userData.componentType === 'foundationBeam')
const mainRing = createUpperRingBeamComponent()
const frameOfType = type => bathFrame.filter(p => p.userData.componentType === type)
const bathBase = frameOfType('foundation')
const structuralComponents = [
  ...foundations, ...bathBase, ...porchBases,
  foundationBeam, ...bathBeams, ...porchTies,
  ...pipes,
  ...wallComponents,
  ...wallFinishes,
  ...windowShades,
  ...columns, ...porchColumns, ...frameOfType('column'), ...frameOfType('lintel'),
  mainRing, ...terraceParts('ringBeam'), ...frameOfType('ringBeam'),
  roofFrame,
  canopy.group,
]

for (const component of structuralComponents) {
  scene.add(component)
  buildingModules.set(component.userData.moduleId, component)
  movementTargets.set(component.userData.moduleId, component.position.clone())
}

const roof = createRoof()
scene.add(roof)
buildingModules.set('roof', roof)
movementTargets.set('roof', roof.position.clone())

const electrical = createElectricalInstallation(canopy.lighting, wallComponents)
scene.add(electrical.ceilings, electrical.fixtures, electrical.routes)
const columnFinishes = createColumnFinishes(buildingModules, floorModules, electrical.fixtures)
scene.add(columnFinishes.group)
const electricalFilter = document.querySelector('#electricalFilter')
const electricalWallMode = document.querySelector('#electricalWallMode')
const electricalCrossings = document.querySelector('#electricalCrossings')
const electricalCircuits = document.querySelector('#electricalCircuits')
const electricalCount = document.querySelector('#electricalCount')
const electricalCrossingCount = document.querySelector('#electricalCrossingCount')
const metreFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })
const circuitRows = new Map()

for (const circuit of electrical.circuits) {
  electricalFilter.add(new Option(circuit.id + ' · ' + circuit.label, circuit.id))
  const row = document.createElement('li')
  const swatch = document.createElement('span')
  swatch.setAttribute('aria-hidden', 'true')
  swatch.style.backgroundColor = circuit.color
  const name = document.createElement('span')
  row.append(swatch, name)
  electricalCircuits.appendChild(row)
  circuitRows.set(circuit.id, { row, name })
}

function updateElectricalDisplay() {
  const hasCanopy = Boolean(canopy.lighting)
  const exteriorOption = electricalFilter.querySelector('option[value="L2"]')
  exteriorOption.disabled = !hasCanopy
  if (!hasCanopy && electricalFilter.value === 'L2') electricalFilter.value = 'all'
  const selected = electricalFilter.value
  const exists = (id) => id !== 'L2' || hasCanopy
  for (const [mode, { routeGroups, plans }] of electrical.routeModes) {
    const isMode = electricalWallMode.value === mode
    for (const circuit of plans) {
      const { id, label, length } = circuit
      const group = routeGroups.get(id)
      group.visible = isMode && exists(id) && (selected === 'all' || selected === id)
      if (!isMode) continue
      const { row, name } = circuitRows.get(id)
      row.hidden = !group.visible
      name.textContent = `${id} ${label} · ${metreFormat.format(length)} m`
    }
  }
  electrical.crossingMarkers.visible = electricalCrossings.checked
  let crossings = 0
  for (const marker of electrical.crossingMarkers.children) {
    const codes = marker.userData.circuits
    marker.visible = codes.every(exists) && (selected === 'all' || codes.includes(selected))
    if (marker.visible) crossings += 1
  }
  electricalCount.textContent = `${hasCanopy ? 5 : 4} kelompok sirkit usulan`
  electricalCrossingCount.textContent = `${crossings} persilangan antarkelompok pada proyeksi jalur mendatar.`
  section?.refresh()
}
electricalFilter.addEventListener('change', updateElectricalDisplay)
electricalWallMode.addEventListener('change', updateElectricalDisplay)
electricalCrossings.addEventListener('change', updateElectricalDisplay)
const lightingButtons = new Map()

for (const [device, control] of electrical.lightingSwitches) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'button'
  button.setAttribute('aria-label', control.label)
  button.setAttribute('aria-pressed', 'false')
  button.textContent = `${control.label} · Mati`
  button.addEventListener('click', () => toggleLighting(device))
  lightingButtons.set(device, button)
  lightingButtonList.appendChild(button)
}

function toggleLighting(device) {
  const control = electrical.lightingSwitches.get(device)
  const button = lightingButtons.get(device)
  const isOn = control.toggle()
  button.setAttribute('aria-pressed', String(isOn))
  button.textContent = `${control.label} · ${isOn ? 'Nyala' : 'Mati'}`
  section?.refresh()
}

const openingLeaves = wallComponents.flatMap((wall) => wall.userData.openingLeaves ?? [])
const movingOpenings = new Set()
let lastFrameTime
let selectedModule = null
let roofVisible = true
// Preserve the frame choice when a ceiling or electrical overlay temporarily covers it.
let roofFrameEnabled = true

function formatPosition(position) {
  return `X ${position.x.toFixed(1)} m · Z ${position.z.toFixed(1)} m`
}

function updateOpeningActions() {
  openingActions.replaceChildren()
  for (const leaf of selectedModule?.userData.openingLeaves ?? []) {
    const { isOpen, label } = leaf.userData.opening
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'button'
    button.textContent = (isOpen ? 'Tutup ' : 'Buka ') + label
    button.addEventListener('click', () => toggleOpening(leaf))
    openingActions.appendChild(button)
  }
}

function toggleOpening(leaf) {
  setOpening(leaf, !leaf.userData.opening.isOpen)
}

function setOpening(leaf, open) {
  if (leaf.userData.opening.isOpen === open) return false
  leaf.userData.opening.isOpen = open
  const focusIndex = [...openingActions.children].indexOf(document.activeElement)
  movingOpenings.add(leaf)
  updateOpeningActions()
  if (focusIndex >= 0) openingActions.children[focusIndex]?.focus()
  return true
}

function updateSelectionPanel() {
  for (const button of moduleList.querySelectorAll('.module-button')) {
    button.classList.toggle(
      'is-selected',
      button.dataset.moduleId === selectedModule?.userData.moduleId,
    )
  }

  if (!selectedModule) {
    selectionName.textContent = 'Belum ada komponen dipilih'
    selectionPosition.textContent = 'Klik salah satu bagian bangunan'
    return
  }

  selectionName.textContent = selectedModule.userData.label
  selectionPosition.textContent = formatPosition(selectedModule.position)
}

function selectModule(moduleGroup) {
  if (!moduleGroup || !moduleGroup.visible) {
    selectedModule = null
    transformControls.detach()
    updateSelectionPanel()
    updateOpeningActions()
    return
  }

  selectedModule = moduleGroup
  selectedModule.userData.dragY = selectedModule.position.y
  if (!walk?.active && !section?.active && !foundation?.active) transformControls.attach(selectedModule)
  updateSelectionPanel()
  updateOpeningActions()
}

const componentTypeLabels = {
  floor: 'LANTAI MODULAR',
  foundation: 'POER DAN PEDESTAL',
  plumbing: 'JALUR AIR KAMAR MANDI',
  foundationBeam: 'SLOOF PONDASI',
  wall: 'PANEL DINDING',
  wallFinish: 'LAPISAN DINDING PUTIH',
  windowShade: 'KANOPI COR JENDELA',
  column: 'TIANG STRUKTUR',
  lintel: 'BALOK LINTEL',
  ringBeam: 'BALOK ATAS',
  roofFrame: 'RANGKA BAJA RINGAN',
  canopy: 'TERAS DAN KANOPI',
  roof: 'ATAP',
}
const componentTypeColors = {
  floor: '#9de1d4',
  foundation: '#777b7c',
  foundationBeam: '#b5b2aa',
  wall: '#e7e4dd',
  wallFinish: '#f4f3ee',
  windowShade: '#b2c3ca',
  column: '#d0a46e',
  lintel: '#cea668',
  ringBeam: '#d6bd91',
  roofFrame: '#b9c4c8',
  canopy: '#687984',
  roof: '#535a64',
}
let previousComponentType = null

for (const moduleGroup of buildingModules.values()) {
  const componentType = moduleGroup.userData.componentType

  if (componentType !== previousComponentType) {
    const groupLabel = document.createElement('span')
    groupLabel.className = 'module-group-label'
    groupLabel.textContent = componentTypeLabels[componentType]
    moduleList.appendChild(groupLabel)
    previousComponentType = componentType
  }

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'module-button'
  button.dataset.moduleId = moduleGroup.userData.moduleId
  button.textContent = moduleGroup.userData.label
  button.style.setProperty(
    '--module-color',
    moduleGroup.userData.color ?? componentTypeColors[componentType],
  )
  button.addEventListener('click', () => selectModule(moduleGroup))
  moduleList.appendChild(button)
}

const canopyButton = moduleList.querySelector('[data-module-id="front-canopy"]')
function syncTerraceRoof() {
  for (const part of canopy.parts) {
    if (part.userData.layer === 'canopyRoof') part.visible = roofVisible || roofFrameEnabled
    if (part.userData.layer === 'roof') part.visible = roofVisible
    if (part.userData.layer === 'lamp') part.visible = roofVisible || electrical.routes.visible
  }
}
function updateCanopyVariant() {
  walk?.stop()
  canopy.setVariant(canopyVariant.value)
  const joined = canopy.group.userData.integrated
  roof.setTerrace(joined)
  frontSite.setTerrace(joined)
  document.querySelector('#ringInfo').textContent = joined
    ? 'Rumah 4 m · teras ' + TERRACE.beamY.toLocaleString('id-ID') + ' m' : 'Rumah 4 m'
  moduleList.querySelector('[data-module-id="roof"]').textContent = roof.name
  document.querySelector('#poerInfo').textContent = joined ? '19 unit termasuk 2 teras' : canopy.lighting ? '17 rumah + 2 kanopi' : '17 unit'
  document.querySelector('#columnInfo').textContent = joined ? '16 utama + 2 teras' : '16 utama × tinggi 4 m'
  for (const root of terrace) {
    root.visible = joined
    moduleList.querySelector('[data-module-id="' + root.userData.moduleId + '"]').hidden = !joined
    if (!joined && root === selectedModule) selectModule(null)
  }
  syncTerraceRoof()
  canopy.setSeparated(movementTargets.get('front-canopy').equals(canopy.group.userData.exploded), undefined, true)
  columnFinishes.rebuild()
  shadowsDirty = true
  document.querySelector('#canopyInfo').textContent = canopy.group.name
  electrical.setCanopyLighting(canopy.lighting)
  const hasCanopy = Boolean(canopy.lighting)
  const { device } = electrical.canopyLights
  device.visible = hasCanopy
  updateElectricalDisplay()
  const lightButton = lightingButtons.get(device)
  lightButton.hidden = !hasCanopy
  lightButton.disabled = !hasCanopy || !electrical.fixtures.visible
  canopyButton.textContent = canopy.group.userData.label
  canopyButton.disabled = !canopy.group.visible
  if (selectedModule === canopy.group) selectModule(canopy.group)
  section?.refresh()
}
canopyVariant.addEventListener('change', updateCanopyVariant)
updateCanopyVariant()

transformControls.addEventListener('objectChange', () => {
  if (!selectedModule) return
  if (electrical.routes.visible) setElectricalRoutesVisible(false)

  // Semua pergeseran manual dikunci pada bidang X/Z.
  selectedModule.position.y = selectedModule.userData.dragY
  movementTargets.set(selectedModule.userData.moduleId, selectedModule.position.clone())
  updateSelectionPanel()
})

function moveToPreset(preset) {
  canopy.setSeparated(preset === 'exploded')
  electrical.fixtures.visible = preset === 'assembled'
  syncLightingControls()
  if (!electrical.fixtures.visible) {
    setCeilingsVisible(false)
    setElectricalRoutesVisible(false)
  }
  for (const moduleGroup of buildingModules.values()) {
    movementTargets.set(
      moduleGroup.userData.moduleId,
      moduleGroup.userData[preset].clone(),
    )
  }
}

function syncLightingControls() {
  for (const [device, button] of lightingButtons) {
    button.disabled = !electrical.fixtures.visible || !device.visible
  }
}

function moveComponentTypeToPreset(componentType, preset) {
  if (componentType === 'column' && canopy.group.userData.integrated) {
    canopy.setSeparated(preset === 'exploded', canopy.parts.filter(p => p.userData.layer === 'casing'))
  }
  for (const moduleGroup of buildingModules.values()) {
    if (moduleGroup.userData.componentType !== componentType) continue

    movementTargets.set(
      moduleGroup.userData.moduleId,
      moduleGroup.userData[preset].clone(),
    )
  }
}

function moveComponentTypesToPreset(componentTypes, preset) {
  if (electrical.routes.visible) setElectricalRoutesVisible(false)
  for (const componentType of componentTypes) {
    moveComponentTypeToPreset(componentType, preset)
  }
}

document.querySelector('#explodeButton').addEventListener('click', () => {
  walk?.stop()
  moveToPreset('exploded')
})

document.querySelector('#explodeWallsButton').addEventListener('click', () => {
  walk?.stop()
  moveComponentTypesToPreset(['wall', 'wallFinish', 'windowShade'], 'exploded')
})

document.querySelector('#explodeWallFinishButton').addEventListener('click', () => {
  walk?.stop()
  moveComponentTypeToPreset('wallFinish', 'exploded')
})

document.querySelector('#explodeColumnsButton').addEventListener('click', () => {
  walk?.stop()
  moveComponentTypeToPreset('column', 'exploded')
})

document.querySelector('#explodeFoundationsButton').addEventListener('click', () => {
  walk?.stop()
  moveComponentTypesToPreset(['foundation', 'foundationBeam'], 'exploded')
})

document.querySelector('#explodeUpperStructureButton').addEventListener('click', () => {
  walk?.stop()
  moveComponentTypesToPreset(['ringBeam', 'lintel', 'roofFrame'], 'exploded')
})

document.querySelector('#assembleButton').addEventListener('click', () => {
  walk?.stop()
  moveToPreset('assembled')
  for (const leaf of openingLeaves) {
    leaf.userData.opening.isOpen = false
    movingOpenings.add(leaf)
  }
  updateOpeningActions()
})

function bindGuideToggle(button, note, guides) {
  button.addEventListener('click', () => {
    const showGuides = button.getAttribute('aria-pressed') === 'false'
    for (const guide of guides) guide.visible = showGuides
    button.setAttribute('aria-pressed', String(showGuides))
    note.hidden = !showGuides
    section?.refresh()
  })
}

bindGuideToggle(document.querySelector('#wallBeamButton'), document.querySelector('#wallBeamNote'), wallBeamGuides)
bindGuideToggle(document.querySelector('#lintelButton'), document.querySelector('#lintelNote'), lintelGuides)
bindGuideToggle(document.querySelector('#jambButton'), document.querySelector('#jambNote'), jambGuides)
bindGuideToggle(document.querySelector('#windowFoundationButton'), document.querySelector('#windowFoundationNote'), windowFoundationGuides)

function setRoofVisible(visible, showFrame = true) {
  shadowsDirty = true
  roofVisible = visible
  roofFrameEnabled = visible || showFrame
  roof.visible = roofVisible
  syncTerraceRoof()
  roofFrame.visible = roofFrameEnabled && (section?.active || roofVisible || (!electrical.routes.visible && !electrical.ceilings.visible))
  const hidden = !roofVisible && !roofFrame.visible
  roofAssemblyButton.textContent = hidden ? 'Tampilkan atap dan rangka' : 'Sembunyikan atap dan rangka'
  roofAssemblyButton.classList.toggle('is-hidden', hidden)
  roofFrameNote.hidden = roofVisible || !roofFrame.visible
  roofButton.textContent = roofVisible ? 'Sembunyikan atap' : 'Tampilkan atap'

  if ((!roofVisible && selectedModule === roof) || (!roofFrame.visible && selectedModule === roofFrame)) {
    selectModule(null)
  }
  section?.refresh()
}

roofAssemblyButton.addEventListener('click', () => {
  walk?.stop()
  const show = !roofVisible && !roofFrame.visible
  setRoofVisible(show, show)
})

roofButton.addEventListener('click', () => {
  walk?.stop()
  setRoofVisible(!roofVisible)
})

function setCeilingsVisible(visible) {
  if (visible && !electrical.fixtures.visible) moveToPreset('assembled')
  electrical.ceilings.visible = visible
  ceilingButton.setAttribute('aria-pressed', String(visible))
  setRoofVisible(visible && !section?.active ? false : roofVisible, roofFrameEnabled)
}

function setElectricalRoutesVisible(visible) {
  if (visible && (!electrical.fixtures.visible || canopy.parts.some(p => p.userData.separated) || [...buildingModules].some(([id, group]) =>
    !movementTargets.get(id).equals(group.userData.assembled)))) {
    moveToPreset('assembled')
  }
  electrical.routes.visible = visible
  electricalButton.setAttribute('aria-pressed', String(visible))
  electricalNote.hidden = !visible
  setRoofVisible(visible && !section?.active ? false : roofVisible, roofFrameEnabled)
}

ceilingButton.addEventListener('click', () => {
  walk?.stop()
  setCeilingsVisible(!electrical.ceilings.visible)
})
electricalButton.addEventListener('click', () => {
  walk?.stop()
  setElectricalRoutesVisible(!electrical.routes.visible)
})

function captureModelView() {
  return {
    roof: roofVisible,
    frame: roofFrameEnabled,
    ceiling: electrical.ceilings.visible,
    routes: electrical.routes.visible,
    fixtures: electrical.fixtures.visible,
    sidebar: !sidebarPanel.hidden,
    canopyParts: canopy.parts.filter(part => part.userData.separated),
    parts: [...buildingModules].map(([id, module]) => [id, module.position.clone(), movementTargets.get(id).clone()]),
  }
}

function restoreModelView(view) {
  for (const [id, position, target] of view.parts) {
    buildingModules.get(id).position.copy(position)
    movementTargets.set(id, target)
  }
  canopy.setSeparated(false, undefined, true)
  canopy.setSeparated(true, view.canopyParts, true)
  electrical.fixtures.visible = view.fixtures
  syncLightingControls()
  setCeilingsVisible(view.ceiling)
  setElectricalRoutesVisible(view.routes)
  setRoofVisible(view.roof, view.frame)
  setSidebarOpen(view.sidebar)
}

function placeAssembled() {
  moveToPreset('assembled')
  canopy.setSeparated(false, undefined, true)
  for (const [id, module] of buildingModules) module.position.copy(movementTargets.get(id))
}

const furnitureVisibility = document.querySelector('#furnitureVisibility')
let furnitureVisible = true
const walkMap = () => createWalkMap(wallComponents, floorModules, canopy.group.userData.integrated ? [...columns, ...porchColumns] : columns, canopy.group, columnFinishes.bounds)
furnitureVisibility.addEventListener('click', () => {
  furnitureVisible = !furnitureVisible
  setFurnitureVisible(floorModules, furnitureVisible)
  furnitureVisibility.textContent = furnitureVisible ? 'Sembunyikan perabot' : 'Tampilkan perabot'
  furnitureVisibility.classList.toggle('is-hidden', !furnitureVisible)
  shadowsDirty = true
  section.refresh()
  if (walk.active) walk.replaceMap(walkMap())
})

let savedModelView
walk = createWalkView(app, renderer.domElement, {
  enter() {
    water.stop()
    section.stop()
    foundation.stop()
    savedModelView = captureModelView()
    setSidebarOpen(false)
    orbitControls.enabled = false
    transformControls.detach()
    transformControls.enabled = false
    grid.visible = false
    placeAssembled()
    electrical.ceilings.visible = true
    electrical.routes.visible = false
    ceilingButton.setAttribute('aria-pressed', 'true')
    electricalButton.setAttribute('aria-pressed', 'false')
    electricalNote.hidden = true
    setRoofVisible(true)
    daylight.ambient.intensity = 1.04
    scene.environmentIntensity = 0.76
    scene.updateMatrixWorld(true)
    return walkMap()
  },
  leave() {
    restoreModelView(savedModelView)
    grid.visible = showGrid
    orbitControls.enabled = true
    transformControls.enabled = true
    selectModule(selectedModule)
    daylight.ambient.intensity = 0.82
    scene.environmentIntensity = 0.62
  },
  openDoor: (leaf) => setOpening(leaf, true),
})

const assemblyButtons = document.querySelectorAll('#explodeButton, #explodeWallsButton, #explodeWallFinishButton, '
  + '#explodeColumnsButton, #explodeFoundationsButton, #explodeUpperStructureButton, #assembleButton')
const sectionCapColors = {
  windowShade: '#7e939d', wall: '#9e735b', wallFinish: '#e2dbc9', column: '#627b7e', ringBeam: '#627b7e',
  lintel: '#627b7e', foundation: '#627b7e', foundationBeam: '#627b7e', floor: '#85999a', roof: '#4e646c',
  plumbing: '#577882', roofFrame: '#557679', canopy: '#627b7e',
}
const sectionCaps = [...buildingModules.values()].map((root) => {
  const type = root.userData.componentType
  return { root, color: new THREE.Color(sectionCapColors[type]), directOnly: type !== 'canopy' }
})
sectionCaps.push(
  { root: floorModules.find(floor => floor.userData.moduleId === 'middle-left-bedroom').getObjectByName('Keramik kamar mandi'),
    color: new THREE.Color('#7a9696'), directOnly: true },
  { root: frontSite, color: new THREE.Color('#8c9995') },
  { root: electrical.ceilings, color: new THREE.Color('#d8e6e0'), directOnly: true },
)
let savedSectionView
section = createSectionView(app, {
  renderer, scene, camera, orbit: orbitControls, context: surroundings,
  roots: [...buildingModules.values(), frontSite, electrical.ceilings, electrical.fixtures, electrical.routes],
  capRoots: sectionCaps,
  beforeEnter: () => {
    water.stop()
    walk.stop()
    foundation.stop()
  },
  enter() {
    columnFinishes.update(false)
    savedSectionView = {
      model: captureModelView(),
      position: camera.position.clone(),
      target: orbitControls.target.clone(),
      selection: selectedModule,
    }
    transformControls.detach()
    transformControls.enabled = false
    for (const button of assemblyButtons) button.disabled = true
    if (camera.aspect < 1.15) setSidebarOpen(false)
    placeAssembled()
    setCeilingsVisible(true)
    setRoofVisible(true)
  },
  leave() {
    restoreModelView(savedSectionView.model)
    camera.position.copy(savedSectionView.position)
    orbitControls.target.copy(savedSectionView.target)
    orbitControls.update()
    transformControls.enabled = true
    for (const button of assemblyButtons) button.disabled = false
    selectModule(savedSectionView.selection)
  },
  refreshShadows: () => { shadowsDirty = true },
})

const foundationParts = [foundationBeam, ...bathBeams, ...foundations, ...bathBase, ...porchBases, ...porchTies]
const foundationContext = [
  ...[...buildingModules.values()].filter((module) => !foundationParts.includes(module)),
  surroundings, frontSite, grid, electrical.ceilings, electrical.fixtures, electrical.routes,
]
let savedFoundationView
foundation = createFoundationView(app, {
  scene, camera, orbit: orbitControls, beam: foundationBeam, bathBeams: [...bathBeams, ...porchTies], foundations: [...foundations, ...porchBases], bathBase,
  hasTerrace: () => canopy.group.userData.integrated,
  enter() {
    walk.stop()
    section.stop()
    water.stop()
    savedFoundationView = {
      position: camera.position.clone(),
      target: orbitControls.target.clone(),
      background: scene.background,
      sidebar: !sidebarPanel.hidden,
      visibility: foundationContext.map((root) => [root, root.visible]),
      positions: foundationParts.map((root) => [root, root.position.clone(), movementTargets.get(root.userData.moduleId).clone()]),
    }
    setSidebarOpen(false)
    transformControls.detach()
    transformControls.enabled = false
    for (const root of foundationContext) root.visible = false
    for (const root of foundationParts) {
      if (root.userData.terrace && !canopy.group.userData.integrated) continue
      root.position.copy(root.userData.assembled)
      movementTargets.set(root.userData.moduleId, root.position.clone())
    }
    scene.background = new THREE.Color('#e9f0ee')
    shadowsDirty = true
  },
  leave() {
    const { positions, visibility, sidebar, position, target, background } = savedFoundationView
    for (const [root, value] of visibility) root.visible = value
    for (const [root, previousPosition, previousTarget] of positions) {
      root.position.copy(previousPosition)
      movementTargets.set(root.userData.moduleId, previousTarget)
    }
    scene.background = background
    setSidebarOpen(sidebar)
    camera.position.copy(position)
    orbitControls.target.copy(target)
    orbitControls.update()
    transformControls.enabled = true
    selectModule(selectedModule)
    shadowsDirty = true
  },
  refreshShadows: () => { shadowsDirty = true },
})

water = createPlumbingView(app, {
  scene, camera, orbit: orbitControls, pipes, foundations, foundationBeam, bathBeams, bathBase, movementTargets,
  master: buildingModules.get('middle-left-bedroom'),
  context: [...buildingModules.values(), surroundings, frontSite, grid, electrical.ceilings, electrical.fixtures, electrical.routes],
  enter() {
    walk.stop()
    section.stop()
    foundation.stop()
    const sidebar = !sidebarPanel.hidden
    setSidebarOpen(false)
    transformControls.detach()
    transformControls.enabled = false
    shadowsDirty = true
    return sidebar
  },
  leave(sidebar) {
    setSidebarOpen(sidebar)
    transformControls.enabled = true
    selectModule(selectedModule)
    shadowsDirty = true
  },
})

frameView = createFrameView(app, {
  scene, camera, orbit: orbitControls, parts: bathFrame, pipes, foundations, foundationBeam, mainRing,
  context: [...buildingModules.values(), surroundings, frontSite, grid, electrical.ceilings, electrical.fixtures, electrical.routes],
  movementTargets,
  enter() {
    walk.stop()
    section.stop()
    foundation.stop()
    water.stop()
    const sidebar = !sidebarPanel.hidden
    setSidebarOpen(false)
    transformControls.detach()
    transformControls.enabled = false
    shadowsDirty = true
    return sidebar
  },
  leave(sidebar) {
    setSidebarOpen(sidebar)
    transformControls.enabled = true
    selectModule(selectedModule)
    shadowsDirty = true
  },
})

function showLayout() {
  water.stop()
  walk.stop()
  section.stop()
  foundation.stop()
  selectModule(null)
  setSidebarOpen(false)
  setCeilingsVisible(false)
  setElectricalRoutesVisible(false)
  setRoofVisible(false, false)
  const center = (BUILDING.frontZ + BUILDING.backZ) / 2
  // Leave space for the top toolbar and the corner column heads in plan view.
  const top = document.querySelector('.walk-toolbar').getBoundingClientRect().bottom + 14
  const usableHeight = Math.max(0.5, 1 - 2 * top / window.innerHeight)
  const halfHeight = Math.max((BUILDING.depth + BUILDING.upperColumnHeadSize) / (2 * usableHeight),
    (BUILDING.width + BUILDING.upperColumnHeadSize + 0.5) / (2 * camera.aspect))
  const distance = BUILDING.wallHeight + halfHeight * camera.zoom / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  orbitControls.target.set(0, 0, center)
  camera.position.set(0, distance, center + 0.05)
  orbitControls.update()
}

let savedColumnView
columnEditor = createColumnEditor(app, camera, orbitControls, columnFinishes, {
  enter() {
    frameView.stop()
    walk.stop()
    section.stop()
    foundation.stop()
    water.stop()
    savedColumnView = {
      model: captureModelView(), position: camera.position.clone(), target: orbitControls.target.clone(),
      selection: selectedModule, grid: grid.visible, min: orbitControls.minDistance,
    }
    selectModule(null)
    setSidebarOpen(false)
    placeAssembled()
    grid.visible = false
    setElectricalRoutesVisible(false)
    setCeilingsVisible(false)
    setRoofVisible(false, false)
    orbitControls.minDistance = 0.65
    transformControls.enabled = false
    columnFinishes.rebuild()
    shadowsDirty = true
  },
  leave() {
    const saved = savedColumnView
    restoreModelView(saved.model)
    grid.visible = saved.grid
    orbitControls.minDistance = saved.min
    camera.position.copy(saved.position)
    orbitControls.target.copy(saved.target)
    orbitControls.update()
    transformControls.enabled = true
    selectModule(saved.selection)
    shadowsDirty = true
  },
  setExterior: visible => setRoofVisible(visible, false),
  refresh() { shadowsDirty = true },
})

let previousFurnitureView
furnitureEditor = createFurnitureEditor(app, {
  initialRoom: initialView === 'perabot' ? new URLSearchParams(window.location.search).get('ruang') : initialView,
  canvas: renderer.domElement, scene, floors: floorModules, walls: wallComponents,
  enter() {
    walk.stop()
    section.stop()
    foundation.stop()
    water.stop()
    previousFurnitureView = captureModelView()
    setFurnitureVisible(floorModules, true)
    selectModule(null)
    setSidebarOpen(false)
    transformControls.enabled = orbitControls.enabled = false
    placeAssembled()
    setElectricalRoutesVisible(false)
    setCeilingsVisible(false)
    setRoofVisible(false, false)
    electrical.fixtures.visible = false
    grid.visible = false
  },
  leave() {
    setFurnitureVisible(floorModules, furnitureVisible)
    restoreModelView(previousFurnitureView)
    columnFinishes.rebuild()
    grid.visible = showGrid
    transformControls.enabled = orbitControls.enabled = true
    shadowsDirty = true
  },
  refresh() {
    if (!furnitureEditor?.active) columnFinishes.rebuild()
    shadowsDirty = true
    section?.refresh()
  },
})
document.querySelector('#furniture-toggle').addEventListener('click', () => {
  furnitureEditor.start()
})
document.querySelector('#layoutButton').addEventListener('click', showLayout)
let savedCanopyView
canopyView = createCanopyView(app, {
  canopy, camera, orbit: orbitControls, scene, shades: windowShades, terrace: [...terrace, roofFrame, roof], targets: movementTargets,
  enter() {
    frameView.stop()
    water.stop()
    walk.stop()
    section.stop()
    foundation.stop()
    savedCanopyView = {
      position: camera.position.clone(), target: orbitControls.target.clone(),
      sidebar: !sidebarPanel.hidden, roof: roofVisible, frame: roofFrameEnabled,
    }
    selectModule(null)
    transformControls.enabled = false
    setSidebarOpen(false)
    if (electrical.routes.visible) setElectricalRoutesVisible(false)
    setRoofVisible(true)
    const context = [canopy.group, mainRing, ...columns, ...foundations, foundationBeam, ...wallComponents, ...wallFinishes]
    savedCanopyView.context = context.map(p => [p, p.position.clone(), movementTargets.get(p.userData.moduleId)])
    for (const p of context) {
      p.position.copy(p.userData.assembled)
      movementTargets.set(p.userData.moduleId, p.position.clone())
    }
  },
  leave() {
    const saved = savedCanopyView
    for (const [part, position, target] of saved.context) {
      part.position.copy(position)
      movementTargets.set(part.userData.moduleId, target)
    }
    shadowsDirty = true
    camera.position.copy(saved.position)
    orbitControls.target.copy(saved.target)
    orbitControls.update()
    transformControls.enabled = true
    setRoofVisible(saved.roof, saved.frame)
    setSidebarOpen(saved.sidebar)
  },
  refresh() { shadowsDirty = true },
})
let structureSidebar
structureView = createStructureView(app, {
  scene, camera, orbit: orbitControls, modules: [...buildingModules.values()],
  context: [surroundings, frontSite, grid, electrical.ceilings, electrical.fixtures, electrical.routes, columnFinishes.group],
  targets: movementTargets,
  refresh() { shadowsDirty = true },
  enter() {
    walk.stop()
    section.stop()
    structureSidebar = !sidebarPanel.hidden
    setSidebarOpen(false)
    transformControls.detach()
    transformControls.enabled = false
    shadowsDirty = true
  },
  leave() {
    transformControls.enabled = true
    selectModule(selectedModule)
    setSidebarOpen(structureSidebar)
    shadowsDirty = true
  },
})
const portraitViewport = camera.aspect < 1
const focusRoom = MODULES.find(room => furnitureRooms[room.id] === (initialView === 'kamar-mandi' ? 'kamar-1' : initialView))
if (initialView === 'struktur') {
  structureView.start()
} else if (initialView === 'tiang') {
  showLayout()
  columnEditor.start()
} else if (initialView === 'fasad') {
  columnEditor.start('facade')
} else if (initialView === 'rangka-km') {
  frameView.start()
} else if (initialView === 'jendela-kiri' || initialView === 'jendela-kanan') {
  setSidebarOpen(false)
  const side = initialView === 'jendela-kiri' ? -1 : 1
  // Sight directly along the line of the side window heads.
  const limit = orbitControls.maxPolarAngle
  orbitControls.maxPolarAngle = Math.PI / 2
  const trees = surroundings.children.filter(tree => tree.userData.tree && tree.visible &&
    side * tree.position.x > 0 && Math.abs(tree.position.z) < BUILDING.frontZ)
  trees.forEach(tree => { tree.visible = false })
  const distance = Math.max(3.9, 8.4 / camera.aspect) * camera.zoom / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  orbitControls.target.set(side * BUILDING.width / 2, SIDE_WINDOWS.top, FRONT.center - 3)
  camera.position.copy(orbitControls.target).addScaledVector(new THREE.Vector3(side * 0.96, 0, 0.28), distance)
  orbitControls.update()
  function leaveSideView(event) {
    if (!event.target.closest('button, a, select, input')) return
    app.removeEventListener('click', leaveSideView, true)
    orbitControls.maxPolarAngle = limit
    trees.forEach(tree => { tree.visible = true })
    shadowsDirty = true
  }
  app.addEventListener('click', leaveSideView, true)
} else if (initialView === 'roster-kiri' || initialView === 'roster-kanan') {
  setSidebarOpen(false)
  const side = initialView === 'roster-kiri' ? -1 : 1
  const distance = Math.max(2.95, 4.65 / camera.aspect) * camera.zoom / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  orbitControls.target.set(side * (BUILDING.width / 2 - 0.65), 2.42, FRONT.center + 0.8)
  // Look past the tree close to the right wall without moving the landscaping.
  const direction = side > 0 ? new THREE.Vector3(0.38, 0.31, 0.89) : new THREE.Vector3(-0.8, 0.035, 0.6)
  camera.position.copy(orbitControls.target).addScaledVector(direction.normalize(), distance + 1.5)
  orbitControls.update()
} else if (initialView === 'angin-angin' || initialView === 'jendela-depan') {
  setSidebarOpen(false)
  const previewWindows = initialView === 'jendela-depan'
  if (previewWindows) {
    for (const leaf of openingLeaves) {
      if (leaf.userData.opening.frontCenter) setOpening(leaf, true)
    }
  }
  // A longer lens keeps T1/T2 clear of the two rows of breeze blocks.
  const facadeDistance = 26
  const facadeView = () => {
    const half = Math.max(2.95, 5.15 / camera.aspect)
    camera.zoom = facadeDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / half
    camera.updateProjectionMatrix()
  }
  facadeView()
  orbitControls.target.set(0, previewWindows ? 2.04 : 2.45, BUILDING.frontZ)
  camera.position.set(0, previewWindows ? 8.2 : 1.70, BUILDING.frontZ + facadeDistance)
  orbitControls.update()
  window.addEventListener('resize', facadeView)
  // Restore the regular lens before another view computes its camera distance.
  function leaveFacade(event) {
    if (!event.target.closest('button, a, select, input')) return
    window.removeEventListener('resize', facadeView)
    app.removeEventListener('click', leaveFacade, true)
    const zoom = camera.zoom
    updateCameraViewport()
    camera.position.sub(orbitControls.target).multiplyScalar(camera.zoom / zoom).add(orbitControls.target)
    orbitControls.update()
  }
  app.addEventListener('click', leaveFacade, true)
} else if (initialView === 'nat-teras') {
  showLayout()
  const entrance = wallComponents.find(w => w.userData.moduleId === 'wall-front-facade')
  for (const leaf of entrance.userData.passages[0].leaves) setOpening(leaf, true)

  // Look straight down across the sill. Clip above the handles so the header
  // and the porch beams cannot hide the joints, even when zooming in.
  const center = BUILDING.frontZ + 0.65
  const halfHeight = Math.max(TERRACE.front - center + 0.48, (TERRACE.half + 0.55) / camera.aspect)
  const distance = halfHeight * camera.zoom / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  orbitControls.target.set(0, 0, center)
  camera.position.set(0, distance, center + 0.0001)
  orbitControls.update()
  const near = camera.near
  function leaveTileView() {
    orbitControls.removeEventListener('change', clipAboveDoors)
    app.removeEventListener('click', onViewClick, true)
    camera.near = near
    camera.updateProjectionMatrix()
  }
  function onViewClick(event) {
    if (event.target.closest('button, a, select, input')) leaveTileView()
  }
  function clipAboveDoors() {
    if (orbitControls.getPolarAngle() > 0.01) return leaveTileView()
    camera.near = Math.max(near, camera.position.y - 1.30)
    camera.updateProjectionMatrix()
  }
  clipAboveDoors()
  orbitControls.addEventListener('change', clipAboveDoors)
  app.addEventListener('click', onViewClick, true)
} else if (initialView === 'pintu-utama') {
  walk.start({
    point: [0, BUILDING.frontZ + 4.35],
    lookAt: [0, BUILDING.frontZ], pitch: -0.035,
  })
} else if (initialView === 'pintu-samping') {
  walk.start({
    point: [LEFT.center + 0.58, REAR.back + 0.49],
    lookAt: [DINING_EXIT.x, DINING_EXIT.z + 0.30], pitch: -0.15,
  })
} else if (initialView === 'perabot') {
  showLayout()
  furnitureEditor.start()
} else if (focusRoom) {
  showLayout()
  const { position: [x, , z], width, depth } = focusRoom
  const center = z - (initialView === 'kamar-mandi' ? 0.42 : 0)
  const extent = Math.max(depth / 2 + 0.65, (width / 2 + 0.38) / camera.aspect)
  const distance = BUILDING.wallHeight + extent * camera.zoom / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  orbitControls.target.set(x, 0, center)
  camera.position.set(x, distance, center + 0.05)
  orbitControls.update()
} else if (initialView === 'denah') {
  showLayout()
} else if (initialView === 'tanpa-atap') {
  setRoofVisible(false, false)
  if (portraitViewport) setSidebarOpen(false)
  camera.position.set(8, 21, 16)
  orbitControls.target.set(sidebarPanel.hidden ? 0 : -3, 1.7, 2.6)
  orbitControls.update()
} else if (initialView === 'rangka-atap') {
  setRoofVisible(false)
} else if (initialView === 'halaman') {
  camera.position.set(4, 10.4, BUILDING.frontZ + 18.8)
  orbitControls.target.set(portraitViewport ? 0 : -1.9, 1.3, BUILDING.frontZ + 1.9)
  orbitControls.update()
} else if (initialView === 'kanopi' || initialView === 'air-hujan') {
  canopyView.start()
} else if (initialView === 'listrik' || initialView === 'plafon' || initialView === 'lampu') {
  if (initialView === 'plafon') setCeilingsVisible(true)
  else if (initialView === 'listrik') setElectricalRoutesVisible(true)
  else {
    setRoofVisible(false)
    lightingControls.open = true
  }
  camera.position.set(6.3, 26, 16)
  orbitControls.target.set(0, 1.9, (BUILDING.frontZ + BUILDING.backZ) / 2)
  orbitControls.update()
} else if (initialView === 'potongan') {
  section.start()
} else if (initialView === 'air') {
  water.start()
} else if (initialView === 'pondasi') {
  foundation.start()
}

document.querySelector('#resetCameraButton').addEventListener('click', () => {
  walk.stop()
  if (section.active) section.frame()
  else resetModelCamera()
})

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
let pointerDownPosition = null

function visibleInModel(object) {
  for (let current = object; current; current = current.parent) {
    if (!current.visible) return false
  }
  return true
}

renderer.domElement.addEventListener('pointerdown', (event) => {
  if (structureView.active || columnEditor.active || furnitureEditor.active || event.button !== 0 || !event.isPrimary) return
  pointerDownPosition = { x: event.clientX, y: event.clientY, id: event.pointerId, gizmo: transformControls.dragging }
})

renderer.domElement.addEventListener('pointercancel', () => {
  pointerDownPosition = null
})

renderer.domElement.addEventListener('pointerup', (event) => {
  const start = pointerDownPosition
  if (structureView.active || columnEditor.active || furnitureEditor.active || !start || start.id !== event.pointerId) return
  pointerDownPosition = null
  if (start.gizmo || transformControls.dragging) return

  const movement = Math.hypot(
    event.clientX - start.x,
    event.clientY - start.y,
  )

  if (movement > 5) return

  pointer.x = (event.clientX / window.innerWidth) * 2 - 1
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1
  raycaster.setFromCamera(pointer, walk.active ? walk.camera : camera)

  if (canopyView.active) return canopyView.pick(raycaster)
  if (frameView.active) {
    frameView.pick(raycaster)
    return
  }
  if (section.measuring) {
    section.pick(raycaster, visibleInModel)
    return
  }
  if (water.active) {
    water.pick(raycaster)
    return
  }
  if (foundation.active) {
    foundation.pick(raycaster)
    return
  }
  const pickableObjects = [...buildingModules.values()].filter((module) => module.visible)
  if (electrical.ceilings.visible) pickableObjects.push(electrical.ceilings)
  if (electrical.fixtures.visible) {
    pickableObjects.push(...[...electrical.lightingSwitches.keys()].filter((device) => device.visible))
  }
  const hit = raycaster.intersectObjects(pickableObjects, true)
    .find(({ object, point }) => visibleInModel(object) && section.keeps(point))

  if (!hit) {
    selectModule(null)
    return
  }

  let current = hit.object
  let openingLeaf
  while (current && !current.userData.isBuildingModule) {
    if (electrical.lightingSwitches.has(current)) {
      toggleLighting(current)
      return
    }
    if (current.userData.opening) openingLeaf = current
    current = current.parent
  }

  selectModule(current)
  if (openingLeaf) toggleOpening(openingLeaf)
})

window.addEventListener('resize', () => {
  updateCameraViewport()
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  walk.resize()
  foundation.resize()
  water.resize()
  frameView.resize()
  furnitureEditor.resize()
  columnEditor.resize()
  canopyView.frame()
  structureView.frame()
})

function updateAssembly(elapsed) {
  for (const leaf of movingOpenings) {
    shadowsDirty = true
    const { isOpen, openAngle, axis } = leaf.userData.opening
    const targetAngle = isOpen ? openAngle : 0
    leaf.rotation[axis] = THREE.MathUtils.damp(leaf.rotation[axis], targetAngle, 10, elapsed)
    if (Math.abs(leaf.rotation[axis] - targetAngle) < 0.002) {
      leaf.rotation[axis] = targetAngle
      movingOpenings.delete(leaf)
    }
  }

  for (const [moduleId, moduleGroup] of buildingModules) {
    if (transformControls.dragging && selectedModule === moduleGroup) {
      shadowsDirty = true
      continue
    }

    const target = movementTargets.get(moduleId)
    if (canopyView.moving(moduleGroup) || moduleGroup.position.equals(target)) continue
    shadowsDirty = true
    moduleGroup.position.lerp(target, 0.085)
    if (moduleGroup.position.distanceToSquared(target) < 0.000001) moduleGroup.position.copy(target)
  }

  canopyView.update(elapsed)
}

function animate(time) {
  const elapsed = lastFrameTime === undefined ? 0 : Math.min((time - lastFrameTime) / 1000, 0.1)
  lastFrameTime = time

  if (!structureView.active) updateAssembly(elapsed)
  if (columnFinishes.update(!structureView.active && !section.active && !foundation.active && !water.active &&
    !frameView.active && !furnitureEditor.active && !electrical.routes.visible)) shadowsDirty = true
  if (selectedModule) updateSelectionPanel()

  if (walk.active) walk.update(elapsed)
  else if (!furnitureEditor.active) orbitControls.update()
  section.update()
  if (shadowsDirty) {
    renderer.shadowMap.needsUpdate = true
    shadowsDirty = false
  }
  renderer.render(scene, furnitureEditor.active ? furnitureEditor.camera : walk.active ? walk.camera : camera)
  columnEditor.render()
  foundation.renderLabels()
  water.renderLabels()
}

renderer.setAnimationLoop(animate)
