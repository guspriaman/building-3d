import {
  BufferAttribute, BufferGeometry, DoubleSide, Group, Line, LineBasicMaterial, Mesh,
  MeshBasicMaterial, Plane, SphereGeometry, Vector3,
} from 'three'
import { BUILDING, BUILDING_SECTIONS } from './layout.js'
import { sliceMesh } from './section-geometry.js'

const metre = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const preciseMetre = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
const capOffset = 0.00005
const overlayColor = '#ffcf64'

export function createSectionView(app, { renderer, scene, roots, context, capRoots, camera, orbit, beforeEnter, enter, leave, refreshShadows }) {
  const toggle = app.querySelector('#section-toggle')
  const controls = app.querySelector('#section-controls')
  const picker = app.querySelector('#section-preset')
  const offset = app.querySelector('#section-offset')
  const offsetLabel = app.querySelector('#section-offset-label')
  const side = app.querySelector('#section-side')
  const measure = app.querySelector('#section-measure')
  const clear = app.querySelector('#section-clear')
  const status = app.querySelector('#section-status')
  const sidebar = app.querySelector('#sidebarPanel')
  const values = app.querySelector('#section-values')
  const [distanceValue, horizontalValue, elevationValue] = values.querySelectorAll('dd')
  const canvas = renderer.domElement
  const plane = new Plane()
  const planes = [plane]
  const originals = new Map()
  const faceSources = []
  const cutFaces = new Mesh(new BufferGeometry(), new MeshBasicMaterial({
    vertexColors: true, side: DoubleSide, toneMapped: false,
  }))
  cutFaces.name = 'Bidang potong'
  cutFaces.visible = false
  scene.add(cutFaces)

  const tape = new Group()
  tape.visible = false
  const markerShape = new SphereGeometry(0.052, 12, 8)
  const markers = ['#7df4df', overlayColor].map((color) => {
    const marker = new Mesh(markerShape, new MeshBasicMaterial({ color, depthTest: false, toneMapped: false }))
    marker.renderOrder = 31
    tape.add(marker)
    return marker
  })
  const line = new Line(new BufferGeometry(), new LineBasicMaterial({ color: overlayColor, depthTest: false, toneMapped: false }))
  line.renderOrder = 30
  tape.add(line)
  scene.add(tape)

  let active = false
  let measuring = false
  let preset = 'B'
  let { position, direction } = BUILDING_SECTIONS[preset]
  let dirty = false
  let originalClipping
  const points = []

  function clearMeasurement() {
    points.length = 0
    tape.visible = false
    values.hidden = true
    clear.disabled = true
    status.textContent = measuring ? 'Pilih titik 1 pada permukaan model.' : 'Seret model untuk melihat dari sudut lain.'
  }

  function setMeasuring(enabled) {
    measuring = enabled
    canvas.classList.toggle('is-measuring', enabled)
    measure.setAttribute('aria-pressed', String(enabled))
    clearMeasurement()
  }

  function frame() {
    const isLong = preset === 'A'
    const target = isLong ? new Vector3(position, 2.55, (BUILDING.frontZ + BUILDING.backZ + 5) / 2) : new Vector3(0, 2.55, position)
    const view = isLong ? new Vector3(direction * 28, 3.3, -direction * 1.8) : new Vector3(direction * 1.5, 2.7, direction * 14.5)
    if (preset === 'C') {
      // Beri ruang bagi panel kontrol agar jendela dan kepala pintu tetap terlihat.
      target.x = camera.aspect > 1.2 ? 2.5 + direction * 0.65 : 2.5
      target.y = 2.9
      view.set(direction * 0.5, 1.2, direction * (camera.aspect > 1.2 ? 13.6 : 11))
    }
    if (isLong && camera.aspect < 0.8) view.multiplyScalar(1.15)
    if (isLong && !sidebar.hidden) {
      const halfWidth = view.length() * Math.tan(camera.fov * Math.PI / 360) * camera.aspect / camera.zoom
      target.z += direction * halfWidth * sidebar.clientWidth / canvas.clientWidth
    }
    orbit.target.copy(target)
    camera.position.copy(target).add(view)
    orbit.update()
  }

  function updatePlane() {
    const { axis } = BUILDING_SECTIONS[preset]
    plane.normal.set(axis === 'x' ? -direction : 0, 0, axis === 'z' ? -direction : 0)
    plane.constant = direction * position
    const from = axis === 'z' ? (direction > 0 ? 'depan' : 'belakang') : (direction < 0 ? 'kiri' : 'kanan')
    const coordinate = `${axis.toUpperCase()} ${position > 0 ? '+' : ''}${metre.format(position)} m`
    offsetLabel.textContent = coordinate
    offset.setAttribute('aria-valuetext', coordinate)
    side.textContent = `Balik sisi · dari ${from}`
    clearMeasurement()
    dirty = true
    refreshShadows()
  }

  function setPreset(id = preset) {
    preset = picker.value = id
    const { min, max, position: reference, direction: defaultSide } = BUILDING_SECTIONS[preset]
    offset.min = min
    offset.max = max
    position = reference
    offset.value = position
    direction = defaultSide
    updatePlane()
    frame()
  }

  function syncMaterials() {
    for (const root of [...roots, context]) root.traverse((object) => {
      if (!object.material) return
      for (const material of [].concat(object.material)) {
        if (originals.has(material)) continue
        originals.set(material, { clippingPlanes: material.clippingPlanes, clipShadows: material.clipShadows })
        material.clippingPlanes = planes
        material.clipShadows = true
      }
    })
  }

  function refresh() {
    if (!active) return
    syncMaterials()
    clearMeasurement()
    dirty = true
    refreshShadows()
  }

  function update() {
    if (!active || !dirty) return
    dirty = false
    const { axis } = BUILDING_SECTIONS[preset]
    const vertices = []
    const colors = []
    faceSources.length = 0
    for (const { root, color, directOnly } of capRoots) {
      root.updateWorldMatrix(true, true)
      root.traverseVisible((object) => {
        if (directOnly && object.parent !== root) return
        for (const face of sliceMesh(object, axis, position)) {
          faceSources.push(object.name || root.userData.label || root.name)
          for (const vertex of face) {
            // Bias the cap towards the viewer so the clipped edge stays legible.
            vertices.push(vertex.x - plane.normal.x * capOffset, vertex.y, vertex.z - plane.normal.z * capOffset)
            colors.push(color.r, color.g, color.b)
          }
        }
      })
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
    cutFaces.geometry.dispose()
    cutFaces.geometry = geometry
    cutFaces.visible = vertices.length > 0
  }

  function start() {
    if (active) return
    beforeEnter()
    active = true
    toggle.setAttribute('aria-pressed', 'true')
    controls.hidden = false
    app.classList.add('section-view')
    originalClipping = renderer.localClippingEnabled
    renderer.localClippingEnabled = true
    enter()
    setPreset('B')
    refresh()
  }

  function stop() {
    if (!active) return
    active = false
    if (controls.contains(document.activeElement)) toggle.focus({ preventScroll: true })
    controls.hidden = true
    toggle.setAttribute('aria-pressed', 'false')
    app.classList.remove('section-view')
    setMeasuring(false)
    cutFaces.visible = false
    for (const [material, original] of originals) Object.assign(material, original)
    originals.clear()
    renderer.localClippingEnabled = originalClipping
    leave()
  }

  function keeps(point) {
    return !active || plane.distanceToPoint(point) >= -0.00001
  }

  function pick(raycaster, visibleInModel) {
    update()
    const surface = raycaster.intersectObjects(roots.filter((root) => root.visible), true).find(({ object, point }) =>
      object.isMesh && visibleInModel(object) && keeps(point))
    const face = cutFaces.visible && raycaster.intersectObject(cutFaces)[0]
    const onCut = face && (!surface || face.distance < surface.distance)
    const hit = onCut ? face : surface
    if (!hit) {
      status.textContent = 'Permukaan tidak terpilih. Klik bagian model yang terlihat.'
      return
    }
    if (points.length === 2) clearMeasurement()
    const point = hit.point.clone()
    if (onCut) point[BUILDING_SECTIONS[preset].axis] = position
    let source = hit.object
    while (!source.name && source.parent && !source.parent.isScene) source = source.parent
    const name = onCut ? faceSources[face.faceIndex] : (source.name || 'Permukaan model')
    markers[points.length].position.copy(point)
    points.push(point)
    tape.visible = true
    clear.disabled = false
    markers[1].visible = line.visible = points.length === 2
    if (points.length === 1) {
      status.textContent = `Titik 1 · ${name}. Pilih titik 2.`
      return
    }
    const [first, second] = points
    const delta = second.clone().sub(first)
    line.geometry.dispose()
    line.geometry = new BufferGeometry().setFromPoints(points)
    values.hidden = false
    distanceValue.textContent = `${preciseMetre.format(delta.length())} m`
    horizontalValue.textContent = `${preciseMetre.format(Math.hypot(delta.x, delta.z))} m`
    elevationValue.textContent = `${preciseMetre.format(Math.abs(delta.y))} m`
    status.textContent = `Titik 2 · ${name}. Pilih titik baru untuk mengukur lagi.`
  }

  toggle.addEventListener('click', () => active ? stop() : start())
  picker.addEventListener('change', () => setPreset(picker.value))
  offset.addEventListener('input', () => {
    const { axis } = BUILDING_SECTIONS[preset]
    const next = offset.valueAsNumber
    const movement = next - position
    orbit.target[axis] += movement
    camera.position[axis] += movement
    position = next
    updatePlane()
  })
  side.addEventListener('click', () => {
    direction *= -1
    updatePlane()
    frame()
  })
  measure.addEventListener('click', () => setMeasuring(!measuring))
  clear.addEventListener('click', clearMeasurement)

  return { get active() { return active }, get measuring() { return measuring }, start, stop, frame, refresh, update, keeps, pick }
}
