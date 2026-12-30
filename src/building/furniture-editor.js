import * as THREE from 'three'
import { furnitureRooms, furnitureRoomIds, furnitureItems, fit, footprint, layoutKey, obstacles, overlaps, place, pose,
  readLayout, rotateTo, writeLayout } from './furniture-layout.js'
import { BUILDING } from './layout.js'

const nudges = { ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1] }
const degrees = item => (Math.round(-item.part.rotation.y * 180 / Math.PI) % 360 + 360) % 360
const same = ([x, z, a], [otherX, otherZ, b]) =>
  Math.abs(x - otherX) < 1e-7 && Math.abs(z - otherZ) < 1e-7 && Math.cos(a - b) > 1 - 1e-12

export function createFurnitureEditor(app, { canvas, scene, floors, walls, enter, leave, refresh, initialRoom }) {
  const ui = id => app.querySelector('#furniture-' + id)
  const panel = ui('panel')
  const picker = ui('item')
  const slider = ui('angle')
  const warning = ui('warning')
  const items = furnitureItems(floors)
  const tv = items.find(item => item.television)
  const stand = items.find(item => item.tvStand)
  const rooms = furnitureRoomIds.map(id => items.filter(item => item.room.id === id))
  const bounds = rooms.map(group => obstacles(group[0].room, walls))
  const history = [], future = []
  const indexFor = slug => Math.max(0, furnitureRoomIds.findIndex(id => furnitureRooms[id] === slug))
  let roomIndex = indexFor(initialRoom), selected, drag, turning, active = false
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 45)
  camera.up.set(0, 0, -1)
  const ray = new THREE.Raycaster()
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BUILDING.floorThickness)
  const overlay = new THREE.Group()
  scene.add(overlay)
  overlay.visible = false
  const border = new THREE.MeshBasicMaterial({ color: '#007d70', depthTest: false, depthWrite: false, toneMapped: false })
  const outline = new THREE.Group()
  overlay.add(outline)
  const line = new THREE.BoxGeometry(1, 0.01, 1)
  for (let i = 0; i < 4; i++) {
    const strip = new THREE.Mesh(line, border)
    strip.renderOrder = 102
    outline.add(strip)
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.99, 1.025, 96), border)
  ring.rotation.x = -Math.PI / 2
  ring.renderOrder = 102
  overlay.add(ring)
  const veil = new THREE.MeshBasicMaterial({ color: '#102e30', opacity: 0.65, transparent: true,
    depthTest: false, depthWrite: false, toneMapped: false })
  const shade = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), veil)
    mesh.rotation.x = -Math.PI / 2
    mesh.renderOrder = 100
    overlay.add(mesh)
    return mesh
  })
  function frame() {
    if (!active) return
    const { width, depth, position: [x, , z] } = selected.room
    const w = canvas.clientWidth, h = canvas.clientHeight
    const mobile = w <= 720
    const availableW = mobile ? w : w - panel.offsetWidth - 34
    const availableH = mobile ? h - panel.offsetHeight - 22 : h
    const scale = Math.max((width + 0.9) / availableW, (depth + 0.95) / availableH)
    const cx = x + (w - availableW) / 2 * scale
    const cz = z + (h - availableH) / 2 * scale
    camera.position.set(cx, 16, cz)
    camera.lookAt(cx, 0, cz)
    camera.left = -w * scale / 2
    camera.right = -camera.left
    camera.top = h * scale / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    for (const [i, mesh] of shade.entries()) {
      const sign = i % 2 ? 1 : -1
      const a = width + 0.42, b = depth + 0.42
      mesh.position.set(i < 2 ? x + sign * (a / 2 + 20) : x, 6, i >= 2 ? z + sign * (b / 2 + 20) : z)
      mesh.scale.set(i < 2 ? 40 : a, i < 2 ? 80 : 40, 1)
    }
  }
  function update() {
    const group = rooms[roomIndex]
    const rect = footprint(selected)
    const { position: [x, , z] } = selected.room
    outline.position.set(x + rect.x, 4.5, z + rect.z)
    outline.rotation.y = rect.angle
    outline.visible = !rect.radius
    ring.visible = Boolean(rect.radius)
    if (rect.radius) {
      ring.position.copy(outline.position)
      ring.scale.setScalar(rect.radius + 0.02)
    }
    for (const [i, mesh] of outline.children.entries()) {
      const sign = i % 2 ? 1 : -1
      mesh.position.set(i < 2 ? sign * (rect.w / 2 + 0.022) : 0, 0, i >= 2 ? sign * (rect.d / 2 + 0.022) : 0)
      mesh.scale.set(i < 2 ? 0.026 : rect.w + 0.07, 1, i < 2 ? rect.d + 0.07 : 0.026)
    }
    const conflicts = []
    const check = [selected, ...group.filter(item => item !== selected)]
    for (const [i, item] of check.entries()) {
      const shape = footprint(item)
      const hit = bounds[roomIndex].find(b => overlaps(shape, b))?.name ??
        check.slice(i + 1).find(other => overlaps(shape, footprint(other)))?.part.name
      if (hit) conflicts.push(item.part.name + ' bersinggungan dengan ' + hit.toLowerCase() + '.')
    }
    border.color.set(conflicts.length ? '#dc4e17' : '#00a58d')
    warning.hidden = !conflicts.length
    warning.textContent = conflicts[0] ?? ''
    picker.value = selected.key
    slider.value = degrees(selected)
    ui('degrees').textContent = slider.value + '°'
    ui('undo').disabled = !history.length
    ui('redo').disabled = !future.length
    ui('reset').disabled = same(pose(selected.part), selected.initial)
    ui('reset-room').textContent = furnitureRooms[selected.room.id].startsWith('kamar-') ? 'Reset kamar' : 'Reset ruang'
    ui('align-tv').hidden = selected !== tv && selected !== stand
    ui('align-tv').disabled = same(pose(tv.part), pose(stand.part))
    ui('reset-room').disabled = group.every(item => same(pose(item.part), item.initial))
    refresh()
  }
  function focus(index, item = rooms[index][0]) {
    roomIndex = index
    selected = item
    picker.replaceChildren(...rooms[index].map(obj => new Option(obj.part.name, obj.key)))
    for (const button of panel.querySelectorAll('[data-room]')) {
      button.setAttribute('aria-pressed', String(button.dataset.room === furnitureRooms[item.room.id]))
    }
    update()
    frame()
  }

  function status(ok) {
    ui('status').textContent = ok ? 'Tersimpan otomatis di browser ini' : 'Penyimpanan lokal tidak tersedia. Perubahan hanya di tab ini.'
  }
  function load() {
    try { readLayout(items); status(true) } catch { status(false) }
    history.length = future.length = 0
    if (active) update()
    else refresh()
  }
  function save() {
    try { writeLayout(items); status(true) } catch { status(false) }
  }
  load()
  window.addEventListener('storage', e => {
    if (e.key === layoutKey && !drag && !turning) load()
  })

  // Satu gerakan seret atau satu perubahan penggeser sudut dihitung sebagai satu langkah.
  const snapshot = (list = [selected]) => list.map(item => ({ item, before: pose(item.part) }))
  function commit(changes) {
    const changed = changes.filter(c => !same(c.before, pose(c.item.part)))
    if (changed.length) {
      for (const c of changed) c.after = pose(c.item.part)
      history.push(changed)
      if (history.length > 100) history.shift()
      future.length = 0
      save()
    }
    update()
  }
  function replay(from, to, key) {
    const changes = from.pop()
    if (!changes) return
    for (const c of changes) place(c.item.part, c[key])
    to.push(changes)
    const item = changes[0].item
    focus(furnitureRoomIds.indexOf(item.room.id), item)
    save()
  }
  function change(next) {
    const changes = snapshot()
    place(selected.part, next)
    commit(changes)
  }
  function nudge(key, distance = 0.01) {
    const [dx, dz] = nudges[key]
    const [x, z, angle] = pose(selected.part)
    change(fit(selected, [x + dx * distance, z + dz * distance, angle]))
  }
  function rotate(step) {
    change(rotateTo(selected, -degrees(selected) - step))
  }
  function start(index = roomIndex) {
    if (active) return
    enter()
    active = true
    overlay.visible = true
    app.classList.add('furniture-view')
    panel.hidden = false
    ui('toggle').setAttribute('aria-expanded', 'true')
    focus(index)
    canvas.focus({ preventScroll: true })
  }
  function stop() {
    if (!active) return
    finishDrag()
    finishTurn()
    active = false
    overlay.visible = false
    app.classList.remove('furniture-view')
    panel.hidden = true
    ui('toggle').setAttribute('aria-expanded', 'false')
    leave()
  }
  for (const button of panel.querySelectorAll('[data-room]')) {
    button.onclick = () => focus(indexFor(button.dataset.room))
  }
  for (const button of panel.querySelectorAll('[data-nudge]')) button.onclick = () => nudge(button.dataset.nudge)
  picker.onchange = () => { selected = items.find(item => item.key === picker.value); update() }
  ui('done').onclick = stop
  ui('left').onclick = () => rotate(-90)
  ui('right').onclick = () => rotate(90)
  slider.oninput = () => {
    turning ??= snapshot()
    place(selected.part, rotateTo(selected, -Number(slider.value), turning[0].before))
    update()
  }
  function finishTurn() {
    if (turning) commit(turning)
    turning = null
  }
  slider.onchange = slider.onblur = finishTurn
  ui('undo').onclick = () => replay(history, future, 'before')
  ui('redo').onclick = () => replay(future, history, 'after')
  ui('align-tv').onclick = () => {
    selected = tv
    change(pose(stand.part))
  }
  ui('reset').onclick = () => change(selected.initial)
  ui('reset-room').onclick = () => {
    const changes = snapshot(rooms[roomIndex])
    for (const { item } of changes) place(item.part, item.initial)
    commit(changes)
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera({ x: (event.clientX - rect.left) / rect.width * 2 - 1,
      y: 1 - (event.clientY - rect.top) / rect.height * 2 }, camera)
    return ray.ray.intersectPlane(floorPlane, new THREE.Vector3())
  }
  canvas.addEventListener('pointerdown', event => {
    if (!active || drag || turning || !event.isPrimary || event.button !== 0) return
    const origin = point(event)
    const parts = rooms[roomIndex].map(item => item.part)
    let hit = ray.intersectObjects(parts, true)[0]?.object
    while (hit && !parts.includes(hit)) hit = hit.parent
    if (!hit) return
    canvas.focus({ preventScroll: true })
    selected = rooms[roomIndex].find(item => item.part === hit)
    drag = { id: event.pointerId, origin, changes: snapshot() }
    canvas.setPointerCapture(event.pointerId)
    canvas.classList.add('moving-furniture')
    update()
  })
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return
    const delta = point(event).sub(drag.origin)
    const [x, z, angle] = drag.changes[0].before
    const cm = value => Math.round(value * 100) / 100
    place(selected.part, fit(selected, [x + cm(delta.x), z + cm(delta.z), angle]))
    update()
  })
  function finishDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return
    const { changes, id } = drag
    drag = null
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    canvas.classList.remove('moving-furniture')
    if (event?.type === 'pointercancel') place(selected.part, changes[0].before)
    commit(changes)
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, finishDrag)
  window.addEventListener('keydown', event => {
    if (!active || drag || turning || event.altKey) return
    if (event.key === 'Escape') { stop(); return }
    if (event.target.closest('select,input')) return
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') {
      if (event.shiftKey) ui('redo').click()
      else ui('undo').click()
    } else if (event.ctrlKey || event.metaKey) return
    else if (event.code === 'KeyR') rotate(event.shiftKey ? -90 : 90)
    else if (nudges[event.key]) nudge(event.key, event.shiftKey ? 0.10 : 0.01)
    else return
    event.preventDefault()
  })
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(frame).observe(panel)
  return { camera, start, stop, resize: frame, get active() { return active } }
}
