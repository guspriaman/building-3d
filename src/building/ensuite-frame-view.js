import * as THREE from 'three'
import { ENSUITE as bath } from './layout.js'

// Detail memakai modul asli dan target animasi rumah. Konteks grid dipotong
// sebatas area A3 agar tidak menutupi sambungan saat kamera diputar.
export function createFrameView(app, { scene, camera, orbit, parts, pipes, foundations, foundationBeam,
  mainRing, context, movementTargets, enter, leave }) {
  const ui = name => app.querySelector('#km-' + name)
  const panel = ui('controls')
  const choice = ui('choice')
  const grid = new THREE.Group()
  const backdrop = new THREE.Group()
  backdrop.add(grid)
  backdrop.visible = false
  scene.add(backdrop)
  const ground = new THREE.GridHelper(10, 40, '#a2b9bd', '#cfdddd')
  ground.position.set(bath.centerX, -1.35, bath.centerZ)
  backdrop.add(ground)
  const clip = new THREE.Box3(new THREE.Vector3(bath.left - 0.56, -1, bath.back - 0.56),
    new THREE.Vector3(bath.right + 0.65, 5, bath.front + 0.65))
  const ghost = new THREE.MeshStandardMaterial({ color: '#557983', transparent: true, opacity: 0.27, depthWrite: false })
  const edge = new THREE.LineBasicMaterial({ color: '#57747d', transparent: true, opacity: 0.45 })
  for (const root of [foundationBeam, mainRing, ...foundations.filter(p => p.userData.gridCode === 'A3'),
    context.find(p => p.userData.moduleId === 'column-a3')]) {
    root.updateMatrixWorld(true)
    for (const mesh of root.children) {
      if (mesh.geometry?.type !== 'BoxGeometry') continue
      const box = new THREE.Box3().setFromObject(mesh).intersect(clip)
      if (box.isEmpty()) continue
      const shape = new THREE.BoxGeometry(...box.getSize(new THREE.Vector3()).toArray())
      const block = new THREE.Mesh(shape, ghost)
      box.getCenter(block.position)
      block.add(new THREE.LineSegments(new THREE.EdgesGeometry(shape), edge))
      grid.add(block)
    }
  }
  const colors = { foundation: '#526579', pedestal: '#84b6b3', column: '#d8ac70', lintel: '#9d633b', foundationBeam: '#34787d', ringBeam: '#527296' }
  const materials = Object.fromEntries(Object.entries(colors).map(([key, color]) =>
    [key, new THREE.MeshStandardMaterial({ color, roughness: 0.72 })]))
  const highlight = new THREE.MeshStandardMaterial({ color: '#f18128', emissive: '#813300' })
  const original = new Map()
  for (const part of parts) {
    original.set(part, part.children[0].material)
    choice.append(new Option(part.name, part.userData.moduleId))
  }
  const separated = new Set()
  let saved, selected, overhead
  function frame() {
    // Geser pusat proyeksi, agar kolom dekat kamera tidak terpotong panel.
    camera.fov = overhead ? 8 : saved.fov
    const width = app.clientWidth, height = app.clientHeight
    const mobile = app.clientWidth <= 720
    const side = mobile ? 0 : (panel.offsetWidth + 35) / app.clientWidth
    const bottom = mobile ? (panel.offsetHeight + 24) / app.clientHeight : 0
    const dir = overhead ? new THREE.Vector3(0, 1, 0.001) : new THREE.Vector3(0.93, 0.58, 1).normalize()
    const focus = new THREE.Vector3(bath.centerX - 0.05, 1.42, bath.centerZ)
    const span = Math.max((overhead ? 2.5 : 4.22) / (1 - bottom), 3.45 / (camera.aspect * (1 - side)))
    const distance = span * camera.zoom / Math.tan(camera.fov * Math.PI / 360)
    camera.setViewOffset(width, height, side * width / 2, bottom * height / 2, width, height)
    orbit.maxDistance = Math.max(saved.maxDistance, distance * 1.25)
    orbit.target.copy(focus)
    camera.position.copy(focus).addScaledVector(dir, distance)
    orbit.update()
    ui('angle').textContent = overhead ? 'Sudut 3D' : 'Tampak atas'
  }
  function update() {
    grid.visible = ui('grid').checked
    for (const p of pipes) p.visible = ui('pipes').checked
    for (const p of parts) p.children[0].material = p === selected ? highlight : materials[p.userData.moduleId === 'km-pedestal' ? 'pedestal' : p.userData.componentType]
    choice.value = selected?.userData.moduleId ?? ''
    ui('info').textContent = selected ? selected.name + (separated.has(selected) ? ' · Terpisah' : ' · Terpasang')
      : separated.size ? separated.size + ' dari ' + parts.length + ' bagian dipisahkan.'
        : 'Poer dan pedestal K2 berada di bawah pertemuan kedua sloof. Pilih bagian di model atau daftar.'
    ui('split').disabled = selected ? separated.has(selected) : separated.size === parts.length
    ui('join').disabled = selected ? !separated.has(selected) : !separated.size
    ui('all').disabled = !selected
  }
  function arrange(split) {
    for (const part of selected ? [selected] : parts) {
      const { assembled, detailOffset, moduleId } = part.userData
      const target = assembled.clone()
      if (split) {
        target.add(detailOffset)
        separated.add(part)
      } else separated.delete(part)
      movementTargets.set(moduleId, target)
    }
    update()
  }
  function start() {
    if (saved) return
    const sidebar = enter()
    saved = { sidebar, fov: camera.fov, maxDistance: orbit.maxDistance, background: scene.background, position: camera.position.clone(), target: orbit.target.clone(),
      visibility: context.map(p => [p, p.visible]),
      positions: [...parts, ...pipes].map(p => [p, p.position.clone(), movementTargets.get(p.userData.moduleId).clone()]) }
    for (const p of context) p.visible = false
    for (const p of [...parts, ...pipes]) {
      p.visible = true
      p.position.copy(p.userData.assembled)
      movementTargets.set(p.userData.moduleId, p.position.clone())
    }
    scene.background = new THREE.Color('#edf4f3')
    app.classList.add('km-view')
    backdrop.visible = true
    panel.hidden = false
    ui('toggle').setAttribute('aria-expanded', 'true')
    overhead = false
    selected = null
    separated.clear()
    update()
    frame()
    ui('close').focus({ preventScroll: true })
  }
  function stop() {
    if (!saved) return
    for (const [p, visible] of saved.visibility) p.visible = visible
    for (const [p, position, target] of saved.positions) {
      p.position.copy(position)
      movementTargets.set(p.userData.moduleId, target)
    }
    for (const [p, material] of original) p.children[0].material = material
    scene.background = saved.background
    camera.fov = saved.fov
    camera.clearViewOffset()
    orbit.maxDistance = saved.maxDistance
    camera.position.copy(saved.position)
    orbit.target.copy(saved.target)
    orbit.update()
    backdrop.visible = false
    panel.hidden = true
    app.classList.remove('km-view')
    ui('toggle').setAttribute('aria-expanded', 'false')
    leave(saved.sidebar)
    if (saved.sidebar) ui('toggle').focus({ preventScroll: true })
    saved = null
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => {
    if (saved && app.clientWidth <= 720) frame()
  }).observe(panel)
  ui('toggle').onclick = start
  ui('close').onclick = stop
  ui('split').onclick = () => arrange(true)
  ui('join').onclick = () => arrange(false)
  ui('angle').onclick = () => { overhead = !overhead; frame() }
  ui('all').onclick = () => { selected = null; update() }
  ui('grid').onchange = ui('pipes').onchange = update
  choice.onchange = () => { selected = parts.find(p => p.userData.moduleId === choice.value); update() }
  return { start, stop, get active() { return Boolean(saved) },
    resize() { if (saved) frame() },
    pick(ray) {
      selected = ray.intersectObjects(parts)[0]?.object.parent
      update()
    },
  }
}
