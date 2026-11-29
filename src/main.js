import './style.css'

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { createElectricalInstallation } from './building/createElectrical.js'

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
import { BUILDING, MODULES } from './building/layout.js'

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
  if (event.defaultPrevented || event.key !== 'Escape' || sidebarPanel.hidden) return
  setSidebarOpen(false)
})

const scene = new THREE.Scene()
scene.background = new THREE.Color('#9fbab4')
scene.fog = new THREE.Fog('#9fbab4', 32, 74)

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  160,
)
camera.position.set(19, 17, 22)
updateCameraViewport()

function updateCameraViewport() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.zoom = Math.min(1, camera.aspect / 1.05)
  camera.updateProjectionMatrix()
}

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
app.appendChild(renderer.domElement)

const orbitControls = new OrbitControls(camera, renderer.domElement)
orbitControls.enableDamping = true
orbitControls.dampingFactor = 0.055
orbitControls.target.set(0, 1.7, 0)
orbitControls.minDistance = 3
orbitControls.maxDistance = 58
orbitControls.maxPolarAngle = Math.PI / 2.04

const transformControls = new TransformControls(camera, renderer.domElement)
transformControls.setMode('translate')
transformControls.setTranslationSnap(0.5)
transformControls.showY = false
scene.add(transformControls.getHelper())

transformControls.addEventListener('dragging-changed', (event) => {
  orbitControls.enabled = !event.value
})

const hemisphere = new THREE.HemisphereLight('#ffffff', '#405d52', 2.1)
scene.add(hemisphere)

const sun = new THREE.DirectionalLight('#fff5df', 4.4)
sun.position.set(14, 22, 12)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = -30
sun.shadow.camera.right = 30
sun.shadow.camera.top = 30
sun.shadow.camera.bottom = -30
sun.shadow.camera.near = 1
sun.shadow.camera.far = 70
scene.add(sun)

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ color: '#6f8972', roughness: 1 }),
)
ground.rotation.x = -Math.PI / 2
ground.position.y = BUILDING.groundY
ground.receiveShadow = true
scene.add(ground)
scene.add(createFrontSite())

const grid = new THREE.GridHelper(50, 100, '#ecf3ef', '#78958d')
grid.position.y = 0.006
grid.material.transparent = true
grid.material.opacity = 0.24
scene.add(grid)

const buildingModules = new Map()
const movementTargets = new Map()

for (const moduleDefinition of MODULES) {
  const moduleGroup = createBuildingModule(moduleDefinition)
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
const windowFoundationGuides = addWindowFoundationGuides(wallComponents, foundations)
const roofFrame = createLightSteelRoofFrameComponent()
const canopy = createFrontCanopy()
const structuralComponents = [
  ...foundations,
  createFoundationBeamComponent(),
  ...wallComponents,
  ...wallFinishes,
  ...createColumnComponents(),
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

const electrical = createElectricalInstallation(canopy.lighting)
scene.add(electrical.ceilings, electrical.fixtures, electrical.routes)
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
  leaf.userData.opening.isOpen = !leaf.userData.opening.isOpen
  const focusIndex = [...openingActions.children].indexOf(document.activeElement)
  movingOpenings.add(leaf)
  updateOpeningActions()
  if (focusIndex >= 0) openingActions.children[focusIndex]?.focus()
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
  transformControls.attach(selectedModule)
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
  canopy.setVariant(canopyVariant.value)
  const isWide = canopyVariant.value === 'facade'
  const { device, routes } = electrical.canopyLights
  device.visible = isWide
  routes.visible = isWide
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

  // Semua pergeseran manual dikunci pada bidang X/Z.
  selectedModule.position.y = selectedModule.userData.dragY
  movementTargets.set(selectedModule.userData.moduleId, selectedModule.position.clone())
  updateSelectionPanel()
})

function moveToPreset(preset) {
  electrical.fixtures.visible = preset === 'assembled'
  for (const [device, button] of lightingButtons) {
    button.disabled = !electrical.fixtures.visible || !device.visible
  }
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
  for (const componentType of componentTypes) {
    moveComponentTypeToPreset(componentType, preset)
  }
}

document.querySelector('#explodeButton').addEventListener('click', () => {
  moveToPreset('exploded')
})

document.querySelector('#explodeWallsButton').addEventListener('click', () => {
  moveComponentTypesToPreset(['wall', 'wallFinish'], 'exploded')
})

document.querySelector('#explodeWallFinishButton').addEventListener('click', () => {
  moveComponentTypeToPreset('wallFinish', 'exploded')
})

document.querySelector('#explodeColumnsButton').addEventListener('click', () => {
  moveComponentTypeToPreset('column', 'exploded')
})

document.querySelector('#explodeFoundationsButton').addEventListener('click', () => {
  moveComponentTypesToPreset(['foundation', 'foundationBeam'], 'exploded')
})

document.querySelector('#explodeUpperStructureButton').addEventListener('click', () => {
  moveComponentTypesToPreset(['ringBeam', 'roofFrame'], 'exploded')
})

document.querySelector('#assembleButton').addEventListener('click', () => {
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
  })
}

bindGuideToggle(document.querySelector('#wallBeamButton'), document.querySelector('#wallBeamNote'), wallBeamGuides)
bindGuideToggle(document.querySelector('#lintelButton'), document.querySelector('#lintelNote'), lintelGuides)
bindGuideToggle(document.querySelector('#jambButton'), document.querySelector('#jambNote'), jambGuides)
bindGuideToggle(document.querySelector('#windowFoundationButton'), document.querySelector('#windowFoundationNote'), windowFoundationGuides)

function setRoofVisible(visible) {
  roofVisible = visible
  roof.visible = roofVisible
  roofFrame.visible = roofVisible || (!electrical.routes.visible && !electrical.ceilings.visible)
  roofFrameNote.hidden = roofVisible || !roofFrame.visible
  roofButton.textContent = roofVisible ? 'Sembunyikan atap' : 'Tampilkan atap'

  if ((!roofVisible && selectedModule === roof) || (!roofFrame.visible && selectedModule === roofFrame)) {
    selectModule(null)
  }
}

roofButton.addEventListener('click', () => setRoofVisible(!roofVisible))

function setCeilingsVisible(visible) {
  if (visible && !electrical.fixtures.visible) moveToPreset('assembled')
  electrical.ceilings.visible = visible
  ceilingButton.setAttribute('aria-pressed', String(visible))
  setRoofVisible(visible ? false : roofVisible)
}

function setElectricalRoutesVisible(visible) {
  if (visible && !electrical.fixtures.visible) moveToPreset('assembled')
  electrical.routes.visible = visible
  electricalButton.setAttribute('aria-pressed', String(visible))
  electricalNote.hidden = !visible
  setRoofVisible(visible ? false : roofVisible)
}

ceilingButton.addEventListener('click', () => setCeilingsVisible(!electrical.ceilings.visible))
electricalButton.addEventListener('click', () => setElectricalRoutesVisible(!electrical.routes.visible))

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
}

document.querySelector('#resetCameraButton').addEventListener('click', () => {
  camera.position.set(19, 17, 22)
  orbitControls.target.set(0, 1.7, 0)
  orbitControls.update()
})

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
let pointerDownPosition = null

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
  raycaster.setFromCamera(pointer, camera)

  const pickableObjects = [...buildingModules.values()].filter((module) => module.visible)
  if (electrical.ceilings.visible) pickableObjects.push(electrical.ceilings)
  if (electrical.fixtures.visible) {
    pickableObjects.push(...[...electrical.lightingSwitches.keys()].filter((device) => device.visible))
  }
  const intersections = raycaster.intersectObjects(pickableObjects, true)

  if (intersections.length === 0) {
    selectModule(null)
    return
  }

  let current = intersections[0].object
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

function animate(time) {
  const elapsed = lastFrameTime === undefined ? 0 : Math.min((time - lastFrameTime) / 1000, 0.1)
  lastFrameTime = time

  for (const leaf of movingOpenings) {
    const { isOpen, openAngle, axis } = leaf.userData.opening
    const targetAngle = isOpen ? openAngle : 0
    leaf.rotation[axis] = THREE.MathUtils.damp(leaf.rotation[axis], targetAngle, 10, elapsed)
    if (Math.abs(leaf.rotation[axis] - targetAngle) < 0.002) {
      leaf.rotation[axis] = targetAngle
      movingOpenings.delete(leaf)
    }
  }

  for (const [moduleId, moduleGroup] of buildingModules) {
    if (transformControls.dragging && selectedModule === moduleGroup) continue

    const target = movementTargets.get(moduleId)
    moduleGroup.position.lerp(target, 0.085)
  }

  if (selectedModule) updateSelectionPanel()

  orbitControls.update()
  renderer.render(scene, camera)
}

renderer.setAnimationLoop(animate)
