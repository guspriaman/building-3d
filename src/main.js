import './style.css'

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { createElectricalInstallation } from './building/createElectrical.js'
import { createDaylight, createSurroundings } from './building/daylight.js'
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
  createBuildingModule,
  createColumnComponents,
  createFrontCanopy,
  createFrontSite,
  createFoundationBeamComponent,
  createFoundationComponents,
  createLightSteelRoofFrameComponent,
  createUpperRingBeamComponent,
  createWallComponents,
  createWallFinishComponents,
} from './building/createModule.js'
import { createRoof } from './building/createRoof.js'
import { MODULES } from './building/layout.js'

const app = document.querySelector('#app')
const sidebarPanel = document.querySelector('#sidebarPanel')
const menuToggle = document.querySelector('#menuToggle')
const selectionName = document.querySelector('#selectionName')
const selectionPosition = document.querySelector('#selectionPosition')
const moduleList = document.querySelector('#moduleList')
const openingActions = document.querySelector('#openingActions')
const roofButton = document.querySelector('#roofButton')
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
  if (walk?.active) walk.stop()
  else if (section?.active) section.stop()
  else if (foundation?.active) foundation.stop()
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
  camera.position.set(-12.5, 7.3, 18.2)
  orbitControls.target.set(camera.aspect > 1.15 && !sidebarPanel.hidden ? -2.0 : 0, 1.95, 1.35)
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

const wallComponents = createWallComponents()
const wallFinishes = createWallFinishComponents(wallComponents)
const wallBeamGuides = addFrontWallBeamGuides(wallComponents, wallFinishes)
const lintelGuides = addLintelGuides(wallComponents, wallFinishes)
const jambGuides = addOpeningJambGuides(wallComponents, wallFinishes)
const foundations = createFoundationComponents()
const foundationBeam = createFoundationBeamComponent()
const windowFoundationGuides = addWindowFoundationGuides(wallComponents, foundations)
const roofFrame = createLightSteelRoofFrameComponent()
const canopy = createFrontCanopy()
const columns = createColumnComponents()
const structuralComponents = [
  ...foundations,
  foundationBeam,
  ...wallComponents,
  ...wallFinishes,
  ...columns,
  createUpperRingBeamComponent(),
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
  const wideCanopy = canopyVariant.value === 'facade'
  const exteriorOption = electricalFilter.querySelector('option[value="L2"]')
  exteriorOption.disabled = !wideCanopy
  if (!wideCanopy && electricalFilter.value === 'L2') electricalFilter.value = 'all'
  const selected = electricalFilter.value
  const exists = (id) => id !== 'L2' || wideCanopy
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
  electricalCount.textContent = `${wideCanopy ? 5 : 4} kelompok sirkit usulan`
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
  foundationBeam: 'SLOOF PONDASI',
  wall: 'PANEL DINDING',
  wallFinish: 'LAPISAN DINDING PUTIH',
  column: 'TIANG STRUKTUR',
  ringBeam: 'RING BALOK ATAS',
  roofFrame: 'RANGKA BAJA RINGAN',
  canopy: 'KANOPI DEPAN',
  roof: 'ATAP',
}
const componentTypeColors = {
  floor: '#9de1d4',
  foundation: '#777b7c',
  foundationBeam: '#b5b2aa',
  wall: '#e7e4dd',
  wallFinish: '#f4f3ee',
  column: '#d0a46e',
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
    componentTypeColors[componentType],
  )
  button.addEventListener('click', () => selectModule(moduleGroup))
  moduleList.appendChild(button)
}

const canopyButton = moduleList.querySelector('[data-module-id="front-canopy"]')
function updateCanopyVariant() {
  walk?.stop()
  canopy.setVariant(canopyVariant.value)
  shadowsDirty = true
  const isWide = canopyVariant.value === 'facade'
  const { device } = electrical.canopyLights
  device.visible = isWide
  updateElectricalDisplay()
  const lightButton = lightingButtons.get(device)
  lightButton.hidden = !isWide
  lightButton.disabled = !isWide || !electrical.fixtures.visible
  canopyButton.textContent = canopy.group.userData.label
  canopyButton.disabled = !canopy.group.visible
  if (selectedModule === canopy.group) selectModule(canopy.group)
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
  moveComponentTypesToPreset(['wall', 'wallFinish'], 'exploded')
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
  moveComponentTypesToPreset(['ringBeam', 'roofFrame'], 'exploded')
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

function setRoofVisible(visible) {
  shadowsDirty = true
  roofVisible = visible
  roof.visible = roofVisible
  roofFrame.visible = section?.active || roofVisible || (!electrical.routes.visible && !electrical.ceilings.visible)
  roofFrameNote.hidden = roofVisible || !roofFrame.visible
  roofButton.textContent = roofVisible ? 'Sembunyikan atap' : 'Tampilkan atap'

  if ((!roofVisible && selectedModule === roof) || (!roofFrame.visible && selectedModule === roofFrame)) {
    selectModule(null)
  }
  section?.refresh()
}

roofButton.addEventListener('click', () => {
  walk?.stop()
  setRoofVisible(!roofVisible)
})

function setCeilingsVisible(visible) {
  if (visible && !electrical.fixtures.visible) moveToPreset('assembled')
  electrical.ceilings.visible = visible
  ceilingButton.setAttribute('aria-pressed', String(visible))
  setRoofVisible(visible && !section?.active ? false : roofVisible)
}

function setElectricalRoutesVisible(visible) {
  if (visible && (!electrical.fixtures.visible || [...buildingModules].some(([id, group]) =>
    !movementTargets.get(id).equals(group.userData.assembled)))) {
    moveToPreset('assembled')
  }
  electrical.routes.visible = visible
  electricalButton.setAttribute('aria-pressed', String(visible))
  electricalNote.hidden = !visible
  setRoofVisible(visible && !section?.active ? false : roofVisible)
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
    ceiling: electrical.ceilings.visible,
    routes: electrical.routes.visible,
    fixtures: electrical.fixtures.visible,
    sidebar: !sidebarPanel.hidden,
    parts: [...buildingModules].map(([id, module]) => [id, module.position.clone(), movementTargets.get(id).clone()]),
  }
}

function restoreModelView(view) {
  for (const [id, position, target] of view.parts) {
    buildingModules.get(id).position.copy(position)
    movementTargets.set(id, target)
  }
  electrical.fixtures.visible = view.fixtures
  syncLightingControls()
  setCeilingsVisible(view.ceiling)
  setElectricalRoutesVisible(view.routes)
  setRoofVisible(view.roof)
  setSidebarOpen(view.sidebar)
}

function placeAssembled() {
  moveToPreset('assembled')
  for (const [id, module] of buildingModules) module.position.copy(movementTargets.get(id))
}

let savedModelView
walk = createWalkView(app, renderer.domElement, {
  enter() {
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
    return createWalkMap(wallComponents, floorModules, columns, canopy.group)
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
  wall: '#9e735b', wallFinish: '#e2dbc9', column: '#627b7e', ringBeam: '#627b7e',
  foundation: '#627b7e', foundationBeam: '#627b7e', floor: '#85999a', roof: '#4e646c',
  roofFrame: '#557679', canopy: '#627b7e',
}
const sectionCaps = [...buildingModules.values()].map((root) => {
  const type = root.userData.componentType
  return { root, color: new THREE.Color(sectionCapColors[type]), directOnly: type !== 'canopy' }
})
sectionCaps.push(
  { root: frontSite, color: new THREE.Color('#8c9995'), directOnly: true },
  { root: electrical.ceilings, color: new THREE.Color('#d8e6e0'), directOnly: true },
)
let savedSectionView
section = createSectionView(app, {
  renderer, scene, camera, orbit: orbitControls, context: surroundings,
  roots: [...buildingModules.values(), frontSite, electrical.ceilings, electrical.fixtures, electrical.routes],
  capRoots: sectionCaps,
  beforeEnter: () => {
    walk.stop()
    foundation.stop()
  },
  enter() {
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

const foundationParts = [foundationBeam, ...foundations]
const foundationContext = [
  ...[...buildingModules.values()].filter((module) => !foundationParts.includes(module)),
  surroundings, frontSite, grid, electrical.ceilings, electrical.fixtures, electrical.routes,
]
let savedFoundationView
foundation = createFoundationView(app, {
  scene, camera, orbit: orbitControls, beam: foundationBeam, foundations,
  enter() {
    walk.stop()
    section.stop()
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

const initialView = new URLSearchParams(window.location.search).get('tampilan')
const portraitViewport = camera.aspect < 1
if (initialView === 'rangka-atap') {
  setRoofVisible(false)
} else if (initialView === 'halaman') {
  camera.position.set(4, 10.4, 23.8)
  orbitControls.target.set(portraitViewport ? 0 : -1.9, 1.3, 6.9)
  orbitControls.update()
} else if (initialView === 'kanopi') {
  camera.position.set(2.4, 7.6, 20.5)
  orbitControls.target.set(portraitViewport ? 0 : -1.7, 1.8, 4.4)
  orbitControls.update()
  lightingControls.open = true
} else if (initialView === 'listrik' || initialView === 'plafon' || initialView === 'lampu') {
  if (initialView === 'plafon') setCeilingsVisible(true)
  else if (initialView === 'listrik') setElectricalRoutesVisible(true)
  else {
    setRoofVisible(false)
    lightingControls.open = true
  }
  camera.position.set(6.3, 23, 13)
  orbitControls.target.set(0, 1.9, -0.3)
  orbitControls.update()
} else if (initialView === 'potongan') {
  section.start()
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
  if (event.button !== 0 || !event.isPrimary) return
  pointerDownPosition = { x: event.clientX, y: event.clientY, id: event.pointerId, gizmo: transformControls.dragging }
})

renderer.domElement.addEventListener('pointercancel', () => {
  pointerDownPosition = null
})

renderer.domElement.addEventListener('pointerup', (event) => {
  const start = pointerDownPosition
  if (!start || start.id !== event.pointerId) return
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

  if (section.measuring) {
    section.pick(raycaster, visibleInModel)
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
})

function animate(time) {
  const elapsed = lastFrameTime === undefined ? 0 : Math.min((time - lastFrameTime) / 1000, 0.1)
  lastFrameTime = time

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
    if (moduleGroup.position.equals(target)) continue
    shadowsDirty = true
    moduleGroup.position.lerp(target, 0.085)
    if (moduleGroup.position.distanceToSquared(target) < 0.000001) moduleGroup.position.copy(target)
  }

  if (selectedModule) updateSelectionPanel()

  if (walk.active) walk.update(elapsed)
  else orbitControls.update()
  section.update()
  if (shadowsDirty) {
    renderer.shadowMap.needsUpdate = true
    shadowsDirty = false
  }
  renderer.render(scene, walk.active ? walk.camera : camera)
  foundation.renderLabels()
}

renderer.setAnimationLoop(animate)
