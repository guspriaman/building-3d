import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { loadBuildingSurfaces } from '../building/materials.js'
import { loadFurniture } from '../building/furniture.js'
import { createGuideModel } from './models.js'

export function createViewer(stage, canvasHost, modelId) {
  const model = createGuideModel(modelId)
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  canvasHost.appendChild(renderer.domElement)
  renderer.domElement.setAttribute('aria-label', canvasHost.getAttribute('aria-label'))
  renderer.domElement.setAttribute('role', 'img')

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#dae7e1')
  scene.add(model)
  model.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(model)
  const { center, radius } = bounds.getBoundingSphere(new THREE.Sphere())
  if (!Number.isFinite(radius) || radius <= 0) throw new Error('Model has no visible geometry.')
  const camera = new THREE.PerspectiveCamera(37, 1, Math.max(0.005, radius * 0.002), radius * 25)
  const orbit = new OrbitControls(camera, renderer.domElement)
  orbit.target.copy(center)
  orbit.minDistance = radius * 0.45
  orbit.maxDistance = radius * 10
  orbit.maxPolarAngle = Math.PI * 0.95

  const ambient = new THREE.HemisphereLight('#fffdf3', '#516f63', 2.35)
  const sun = new THREE.DirectionalLight('#fff5e6', 3.8)
  sun.position.copy(center).addScaledVector(new THREE.Vector3(1.2, 1.85, 1.55), radius)
  scene.add(ambient, sun)
  if (modelId !== 'plafon') {
    const grid = new THREE.GridHelper(radius * 6, 32, '#a9bfb5', '#c1d3ca')
    grid.position.set(center.x, bounds.min.y - radius * 0.016, center.z)
    scene.add(grid)
  }

  const elevated = ['denah-lantai', 'ruang-makan', 'ruang-kerja', 'ruang-tamu', 'kamar-tidur', 'instalasi-listrik', 'pondasi-sloof'].includes(modelId)
  const direction = new THREE.Vector3(
    ['jendela-ventilasi', 'ruang-tamu'].includes(modelId) ? 0.88 : modelId === 'pintu' ? 0.22 : 0.83,
    modelId === 'plafon' ? -0.9 : modelId === 'ruang-makan' ? 3.1 : elevated ? 1.23 : 0.72,
    1.55,
  ).normalize()
  if (['kamar-tidur', 'denah-lantai', 'kamar-mandi'].includes(modelId)) direction.set(0, 6, 0.05).normalize()
  const render = () => renderer.render(scene, camera)
  let hasAdjustedView = false
  let adjusting = false

  function frameModel() {
    const vertical = THREE.MathUtils.degToRad(camera.fov / 2)
    const horizontal = Math.atan(Math.tan(vertical) * camera.aspect)
    const distance = (radius / Math.sin(Math.min(vertical, horizontal))) * 1.06
    adjusting = true
    orbit.target.copy(center)
    camera.position.copy(center).addScaledVector(direction, distance)
    orbit.update()
    adjusting = false
    hasAdjustedView = false
    render()
  }

  function resize() {
    if (!stage.clientWidth || !stage.clientHeight) return
    camera.aspect = stage.clientWidth / stage.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(stage.clientWidth, stage.clientHeight)
    if (!hasAdjustedView) frameModel()
    else render()
  }

  resize()
  loadFurniture(model, render).catch((error) => console.warn('Pratinjau perabot memakai bentuk cadangan.', error))
  loadBuildingSurfaces(renderer).then(render).catch(() => {
    // Keep the component preview usable with its base materials.
  })
  orbit.addEventListener('change', () => {
    if (!adjusting) hasAdjustedView = true
    render()
  })
  const observer = new ResizeObserver(resize)
  observer.observe(stage)

  const opensParts = ['pintu', 'jendela-ventilasi', 'ruang-makan', 'kamar-mandi', 'kamar-tidur', 'denah-lantai'].includes(modelId)
  if (opensParts) {
    const ray = new THREE.Raycaster()
    const mouse = new THREE.Vector2()
    let press
    renderer.domElement.addEventListener('pointerdown', (event) => {
      if (event.button === 0 && event.isPrimary) press = { id: event.pointerId, x: event.clientX, y: event.clientY }
    })
    renderer.domElement.addEventListener('pointercancel', () => { press = null })
    renderer.domElement.addEventListener('pointerup', (event) => {
      if (press?.id !== event.pointerId) return
      const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y)
      press = null
      if (distance > 5) return

      const rect = renderer.domElement.getBoundingClientRect()
      mouse.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2)
      ray.setFromCamera(mouse, camera)
      let part = ray.intersectObject(model, true)[0]?.object
      while (part && !part.userData.opening) part = part.parent
      if (!part) return
      const opening = part.userData.opening
      opening.isOpen = !opening.isOpen
      part.rotation[opening.axis] = opening.isOpen ? opening.openAngle : 0
      render()
    })
  }
  return {
    render,
    reset: frameModel,
    help: opensParts
      ? 'Klik daun untuk buka atau tutup. Geser untuk memutar.'
      : 'Geser untuk memutar. Gulir atau cubit untuk memperbesar.',
  }
}
