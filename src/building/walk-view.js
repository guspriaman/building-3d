import { MathUtils, PerspectiveCamera } from 'three'
import { roomAt, tourStops, walkingFloor } from './walk-layout.js'

const keys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const eyeHeight = 1.64
const interiorPitch = -0.17

export function createWalkView(app, canvas, { enter, leave, openDoor }) {
  const stopById = new Map(tourStops.map((stop) => [stop.id, stop]))
  const toggle = app.querySelector('#walk-toggle')
  const controls = app.querySelector('#walk-controls')
  const picker = app.querySelector('#walk-room')
  const status = app.querySelector('#walk-place')
  const movement = app.querySelector('#walk-move')
  const camera = new PerspectiveCamera(60, 1, 0.035, 125)
  const pressed = new Set()
  const touch = new Map()
  let active = false
  let map
  let trip
  let drag
  let x, z, y, yaw, pitch

  canvas.tabIndex = -1
  for (const { id, label } of stopById.values()) picker.add(new Option(label, id))

  function report(text) {
    if (status.textContent !== text) status.textContent = text
  }

  function reportPosition() {
    const id = roomAt(x, z)
    app.dataset.location = id
    picker.value = id
    report(stopById.get(id).label)
  }

  function applyCamera() {
    const plane = Math.cos(pitch)
    camera.position.set(x, y, z)
    camera.lookAt(x + Math.sin(yaw) * plane, y + Math.sin(pitch), z - Math.cos(yaw) * plane)
  }

  function face(point) {
    return Math.atan2(point[0] - x, z - point[1])
  }

  function resize() {
    camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight)
    camera.fov = camera.aspect < 0.75 ? 73 : 60
    camera.updateProjectionMatrix()
  }

  function start(stop = tourStops[0]) {
    if (active) return
    active = true
    app.dataset.view = 'walk'
    app.dataset.travelling = 'false'
    toggle.textContent = 'Kembali ke model'
    toggle.setAttribute('aria-pressed', 'true')
    controls.hidden = movement.hidden = false
    map = enter()
    ;[x, z] = stop.point
    y = walkingFloor(x, z) + eyeHeight
    yaw = face(stop.lookAt)
    pitch = stop.pitch ?? 0
    resize()
    applyCamera()
    reportPosition()
    canvas.focus({ preventScroll: true })
  }

  function stop() {
    if (!active) return
    active = false
    app.dataset.view = 'model'
    app.dataset.travelling = 'false'
    delete app.dataset.location
    toggle.textContent = 'Jelajah rumah'
    toggle.setAttribute('aria-pressed', 'false')
    controls.hidden = movement.hidden = true
    pressed.clear()
    touch.clear()
    drag = trip = map = null
    leave()
    if (document.activeElement === canvas) toggle.focus({ preventScroll: true })
  }

  function cancelTrip() {
    trip = null
    app.dataset.travelling = 'false'
    reportPosition()
  }

  function travel(id) {
    if (!active) start()
    const target = stopById.get(id)
    const route = map.route([x, z], target.point)
    if (!route) {
      cancelTrip()
      report(`Jalur ke ${target.label} terhalang. Mundur sedikit lalu pilih lagi.`)
      return
    }
    const opened = route.doors.map(openDoor).some(Boolean)
    const targetPitch = id === 'teras-depan' || id === 'halaman-belakang' ? 0.028
      : id === 'ensuite' ? -0.51 : id === 'rear-dining' ? -0.39 : interiorPitch
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ;[x, z] = target.point
      y = walkingFloor(x, z) + eyeHeight
      yaw = face(target.lookAt)
      pitch = targetPitch
      cancelTrip()
      applyCamera()
      return
    }
    trip = { target, targetPitch, path: route.path.slice(1), wait: opened ? 0.28 : 0 }
    app.dataset.travelling = 'true'
    report(`Menuju ${target.label.toLowerCase()}…`)
  }

  function followRoute(seconds) {
    if (trip.wait > 0) {
      trip.wait -= seconds
      return
    }
    const next = trip.path[0] ?? trip.target.lookAt
    const targetYaw = face(next)
    const deltaYaw = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw))
    yaw += deltaYaw * (1 - Math.exp(-7 * seconds))
    pitch = MathUtils.damp(pitch, trip.path.length ? -0.045 : trip.targetPitch, 5, seconds)
    if (!trip.path.length) {
      if (Math.abs(deltaYaw) < 0.045 && Math.abs(pitch - trip.targetPitch) < 0.022) cancelTrip()
      return
    }
    const dx = next[0] - x
    const dz = next[1] - z
    const distance = Math.hypot(dx, dz)
    const step = seconds * 2.55
    if (distance <= step) {
      ;[x, z] = trip.path.shift()
    } else {
      x += dx * step / distance
      z += dz * step / distance
    }
  }

  function move(seconds) {
    const has = (key) => pressed.has(key) || [...touch.values()].includes(key)
    const forward = Number(has('KeyW') || has('ArrowUp')) - Number(has('KeyS') || has('ArrowDown'))
    const side = Number(has('KeyD')) - Number(has('KeyA'))
    const turn = Number(has('ArrowRight')) - Number(has('ArrowLeft'))
    yaw += seconds * 1.86 * turn
    const scale = seconds * 1.82 / Math.max(1, Math.hypot(forward, side))
    const nextX = x + scale * (forward * Math.sin(yaw) + side * Math.cos(yaw))
    const nextZ = z + scale * (-forward * Math.cos(yaw) + side * Math.sin(yaw))
    if (!map.blocked(nextX, z)) x = nextX
    if (!map.blocked(x, nextZ)) z = nextZ
    if (forward || side) reportPosition()
  }

  function update(seconds) {
    if (!active) return
    if (trip) followRoute(seconds)
    else if (pressed.size || touch.size) move(seconds)
    y = MathUtils.damp(y, walkingFloor(x, z) + eyeHeight, 14, seconds)
    applyCamera()
  }

  toggle.addEventListener('click', () => active ? stop() : start())
  picker.addEventListener('change', () => {
    travel(picker.value)
    canvas.focus({ preventScroll: true })
  })
  window.addEventListener('keydown', (event) => {
    if (!active || event.altKey || event.ctrlKey || event.metaKey || !keys.has(event.code)
      || event.target.closest?.('select, button, input, textarea, [contenteditable]')) return
    event.preventDefault()
    if (trip) cancelTrip()
    pressed.add(event.code)
  })
  window.addEventListener('keyup', (event) => pressed.delete(event.code))
  window.addEventListener('blur', () => { pressed.clear(); touch.clear(); drag = null })

  for (const button of movement.querySelectorAll('[data-walk-key]')) {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      if (trip) cancelTrip()
      touch.set(event.pointerId, button.dataset.walkKey)
    })
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(event, (pointerEvent) => touch.delete(pointerEvent.pointerId))
    }
    button.addEventListener('click', (event) => {
      if (event.detail || !active) return
      if (trip) cancelTrip()
      pressed.add(button.dataset.walkKey)
      for (let i = 0; i < 8; i += 1) move(0.025)
      pressed.delete(button.dataset.walkKey)
    })
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!active || !event.isPrimary || event.button !== 0) return
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    if (trip) cancelTrip()
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: true }
    yaw += dx * 0.0037
    pitch = MathUtils.clamp(pitch + dy * 0.0037, -1.25, 1.25)
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, () => { drag = null })
  }

  function replaceMap(next) {
    // A restored item can occupy the visitor's position or the current route.
    if (next.blocked(x, z)) return stop()
    map = next
    if (trip) travel(trip.target.id)
  }

  return { get active() { return active }, camera, start, stop, resize, update, travel, replaceMap }
}
