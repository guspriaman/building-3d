import './style.css'

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'

import {
  createBuildingModule,
  createColumnComponents,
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
const selectionName = document.querySelector('#selectionName')
const selectionPosition = document.querySelector('#selectionPosition')
const moduleList = document.querySelector('#moduleList')
const roofButton = document.querySelector('#roofButton')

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
orbitControls.minDistance = 10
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
ground.position.y = -0.02
ground.receiveShadow = true
scene.add(ground)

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
const structuralComponents = [
  ...createFoundationComponents(),
  createFoundationBeamComponent(),
  ...wallComponents,
  ...createWallFinishComponents(wallComponents),
  ...createColumnComponents(),
  createUpperRingBeamComponent(),
  createLightSteelRoofFrameComponent(),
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

let selectedModule = null
let roofVisible = true

function formatPosition(position) {
  return `X ${position.x.toFixed(1)} m · Z ${position.z.toFixed(1)} m`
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
    return
  }

  selectedModule = moduleGroup
  selectedModule.userData.dragY = selectedModule.position.y
  transformControls.attach(selectedModule)
  updateSelectionPanel()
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

transformControls.addEventListener('objectChange', () => {
  if (!selectedModule) return

  // Semua pergeseran manual dikunci pada bidang X/Z.
  selectedModule.position.y = selectedModule.userData.dragY
  movementTargets.set(selectedModule.userData.moduleId, selectedModule.position.clone())
  updateSelectionPanel()
})

function moveToPreset(preset) {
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
})

roofButton.addEventListener('click', () => {
  roofVisible = !roofVisible
  roof.visible = roofVisible
  roofButton.textContent = roofVisible ? 'Sembunyikan atap' : 'Tampilkan atap'

  if (!roofVisible && selectedModule === roof) {
    selectModule(null)
  }
})

document.querySelector('#resetCameraButton').addEventListener('click', () => {
  camera.position.set(19, 17, 22)
  orbitControls.target.set(0, 1.7, 0)
  orbitControls.update()
})

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
let pointerDownPosition = null

renderer.domElement.addEventListener('pointerdown', (event) => {
  pointerDownPosition = { x: event.clientX, y: event.clientY }
})

renderer.domElement.addEventListener('pointerup', (event) => {
  if (!pointerDownPosition || transformControls.dragging) return

  const movement = Math.hypot(
    event.clientX - pointerDownPosition.x,
    event.clientY - pointerDownPosition.y,
  )

  pointerDownPosition = null
  if (movement > 5) return

  pointer.x = (event.clientX / window.innerWidth) * 2 - 1
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1
  raycaster.setFromCamera(pointer, camera)

  const visibleModules = [...buildingModules.values()].filter((module) => module.visible)
  const intersections = raycaster.intersectObjects(visibleModules, true)

  if (intersections.length === 0) {
    selectModule(null)
    return
  }

  let current = intersections[0].object
  while (current && !current.userData.isBuildingModule) {
    current = current.parent
  }

  selectModule(current)
})

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

function animate() {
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
