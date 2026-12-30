import { Box3, Color, MathUtils, MeshStandardMaterial, Vector3 } from 'three'

const categories = {
  foundation: 'base', foundationBeam: 'sloof',
  column: 'column', ringBeam: 'beam', lintel: 'beam',
}

// Isolate the actual structural modules. Keep the user's exploded layout and
// movement targets intact for the return to the main model.
export function isolateStructure(modules, context, targets, colors) {
  const visibility = new Map()
  const positions = new Map()
  const materials = new Map()
  const bounds = new Box3()
  for (const root of [...modules, ...context]) {
    const type = root.userData.terrace && !root.visible ? null : categories[root.userData.componentType]
    visibility.set(root, root.visible)
    root.visible = Boolean(type)
    if (!type) continue
    const { moduleId, assembled } = root.userData
    positions.set(root, [root.position.clone(), targets.get(moduleId)])
    root.position.copy(assembled)
    targets.set(moduleId, assembled.clone())
    root.updateMatrixWorld(true)
    root.traverse(child => {
      if (child.isLine || child.isLineSegments2) {
        visibility.set(child, child.visible)
        child.visible = false
      } else if (child.isMesh) {
        materials.set(child, child.material)
        child.material = colors[type]
        bounds.expandByObject(child)
      }
    })
  }
  function restore() {
    for (const [root, visible] of visibility) root.visible = visible
    for (const [mesh, material] of materials) mesh.material = material
    for (const [root, [position, target]] of positions) {
      root.position.copy(position)
      targets.set(root.userData.moduleId, target)
    }
  }
  function setVisible(category, visible) {
    for (const root of positions.keys()) {
      if (categories[root.userData.componentType] === category) root.visible = visible
    }
  }
  return { bounds, restore, setVisible }
}

export function createStructureView(app, { scene, camera, orbit, modules, context, targets, enter, leave, refresh }) {
  const button = app.querySelector('#structureToggle')
  const bar = app.querySelector('#structureBar')
  const home = button.parentElement
  const next = button.nextElementSibling
  const colors = {}
  const controls = [...bar.querySelectorAll('[data-structure]')]
  const empty = bar.querySelector('[role="status"]')
  let saved
  function mark(control, visible) {
    control.setAttribute('aria-pressed', String(visible))
    control.title = (visible ? 'Sembunyikan ' : 'Tampilkan ') + control.textContent.toLowerCase()
  }
  for (const control of controls) {
    const { structure, color } = control.dataset
    colors[structure] = new MeshStandardMaterial({ color, roughness: 0.8 })
    control.style.setProperty('--swatch', color)
    control.addEventListener('click', () => {
      if (!saved) return
      const visible = control.getAttribute('aria-pressed') !== 'true'
      saved.model.setVisible(structure, visible)
      mark(control, visible)
      empty.hidden = controls.some(el => el.getAttribute('aria-pressed') === 'true')
      refresh()
    })
  }
  function frame() {
    if (!saved) return
    const { bounds } = saved.model
    const direction = new Vector3(0.78, 0.64, 1).normalize()
    const right = new Vector3(direction.z, 0, -direction.x).normalize()
    const up = new Vector3().crossVectors(direction, right)
    const size = bounds.getSize(new Vector3()).multiplyScalar(0.5)
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2)) / camera.zoom
    const bottom = bar.offsetHeight + 32
    const aspect = camera.aspect
    const usable = Math.max(0.3, 1 - bottom / innerHeight)
    let distance = 0
    for (const x of [-size.x, size.x]) for (const y of [-size.y, size.y]) for (const z of [-size.z, size.z]) {
      const corner = new Vector3(x, y, z)
      const extent = Math.max(Math.abs(corner.dot(right)) / aspect, Math.abs(corner.dot(up)) / usable)
      distance = Math.max(distance, corner.dot(direction) + extent * 1.12 / tan)
    }
    bounds.getCenter(orbit.target)
    camera.position.copy(orbit.target).addScaledVector(direction, distance)
    camera.setViewOffset(innerWidth, innerHeight, 0, bottom / 2, innerWidth, innerHeight)
    orbit.update()
  }
  function start() {
    if (saved) return
    enter()
    saved = {
      background: scene.background, fog: scene.fog,
      position: camera.position.clone(), target: orbit.target.clone(),
      model: isolateStructure(modules, context, targets, colors),
    }
    scene.background = new Color('#edf3f2')
    scene.fog = null
    app.classList.add('structure-view')
    for (const control of controls) mark(control, true)
    empty.hidden = true
    bar.hidden = false
    bar.append(button)
    button.textContent = 'Kembali ke model'
    button.setAttribute('aria-pressed', 'true')
    button.focus({ preventScroll: true })
    frame()
  }
  function stop() {
    if (!saved) return
    saved.model.restore()
    scene.background = saved.background
    scene.fog = saved.fog
    camera.clearViewOffset()
    camera.position.copy(saved.position)
    orbit.target.copy(saved.target)
    orbit.update()
    saved = null
    home.insertBefore(button, next)
    button.textContent = 'Hanya struktur'
    button.setAttribute('aria-pressed', 'false')
    bar.hidden = true
    app.classList.remove('structure-view')
    leave()
    if (!button.closest('[hidden]')) button.focus({ preventScroll: true })
  }
  button.addEventListener('click', () => saved ? stop() : start())
  return { start, stop, frame, get active() { return Boolean(saved) } }
}
