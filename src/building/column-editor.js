import { Vector3, MathUtils } from 'three'
import { BUILDING, FRONT, REAR, HALL, ROW_OFFSETS } from './layout.js'
import { profiles, recommended, saveProfiles, readProfiles, profileKey } from './column-finishes.js'

export function createColumnEditor(app, camera, orbit, finishes, { enter, leave, refresh, setExterior }) {
  const panel = app.querySelector('#profilePanel')
  const picker = app.querySelector('#profilePicker')
  const markers = app.querySelector('#profileMarkers')
  const sides = app.querySelector('#profileSides')
  const views = app.querySelector('#profileViews')
  const toggle = app.querySelector('#profileButton')
  const note = app.querySelector('#profileNote')
  let current = profiles.find(p => p.code === 'B1')
  let view = 'plan'
  let active = false
  let showingExterior = false
  const state = finishes.state
  const hasOutside = post => post.side !== 0 || post.back || post.front
  const tags = new Map()
  const buttons = new Map()
  const point = new Vector3()
  const status = post => {
    const { inside, outside } = state[post.code]
    return hasOutside(post) && inside !== outside ? 'mixed' : inside ? 'flush' : 'raised'
  }
  const labels = { flush: 'Rata', raised: 'Menonjol', mixed: 'Dua sisi berbeda' }

  // Match the plan orientation, with the back of the house at the top.
  for (const row of [4, 3, 2, 1]) {
    const title = document.createElement('span')
    title.textContent = ROW_OFFSETS[row - 1] + ' m'
    picker.append(title)
    for (const post of profiles.filter(p => p.code.endsWith(row))) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = post.code
      const tag = button.cloneNode(true)
      buttons.set(post, button)
      tags.set(post, tag)
      picker.append(button)
      markers.append(tag)
      for (const control of [button, tag]) control.addEventListener('click', () => {
        current = post
        if (!current.front && view === 'facade') view = 'plan'
        if (!hasOutside(current) && view === 'outside') view = 'inside'
        sync()
        frame()
      })
    }
  }

  function sideControls(face, label) {
    const row = document.createElement('div')
    row.setAttribute('role', 'group')
    row.setAttribute('aria-label', label)
    row.innerHTML = `<span>${label}</span><button type="button">Rata</button><button type="button">Menonjol</button>`
    for (const [i, btn] of row.querySelectorAll('button').entries()) {
      btn.setAttribute('aria-pressed', String(state[current.code][face] === (i === 0)))
      btn.addEventListener('click', () => {
        state[current.code][face] = i === 0
        if (view !== 'facade' || face !== 'outside') view = face
        apply()
        sides.querySelector(`[aria-label="${label}"] button[aria-pressed="true"]`).focus({ preventScroll: true })
      })
    }
    sides.append(row)
  }

  function sync() {
    for (const [post, button] of buttons) {
      const mode = status(post)
      for (const el of [button, tags.get(post)]) {
        el.dataset.mode = mode
        el.setAttribute('aria-pressed', String(current === post))
        el.title = post.label + ' · ' + labels[mode]
        el.setAttribute('aria-label', post.code + ' · ' + el.title)
      }
    }
    panel.querySelector('.profile-current').textContent = current.code + ' · ' + current.label
    sides.replaceChildren()
    sideControls('inside', hasOutside(current) ? 'Dalam' : 'Interior')
    if (hasOutside(current)) sideControls('outside', 'Luar')
    views.querySelector('[data-camera="facade"]').hidden = !current.front
    views.querySelector('[data-camera="outside"]').hidden = !hasOutside(current)
  }

  window.addEventListener('storage', event => {
    if (event.key !== profileKey) return
    Object.assign(state, readProfiles())
    finishes.rebuild()
    if (active) sync()
    refresh()
  })

  function apply() {
    finishes.rebuild()
    const saved = saveProfiles(state)
    note.textContent = saved ? 'Tersimpan di browser. Beton tetap 32 × 32 cm.' : 'Pilihan hanya berlaku selama halaman ini dibuka.'
    sync()
    frame()
    refresh()
  }

  function frame() {
    if (!active) return
    const w = innerWidth, h = innerHeight
    const mobile = w <= 590
    const plan = view === 'plan'
    markers.hidden = !plan
    const right = mobile ? 0 : panel.offsetWidth + 22
    const bottom = mobile ? panel.offsetHeight + 16 : 0
    camera.setViewOffset(w, h, right / 2, bottom / 2, w, h)
    const { x, z, side, back, front } = current
    const exterior = view === 'outside' || view === 'facade'
    if (exterior !== showingExterior) {
      setExterior(exterior)
      showingExterior = exterior
    }
    for (const button of views.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.camera === view))
    }
    if (plan) {
      const half = Math.max(5.45 * w / (w - right) / camera.aspect, (BUILDING.depth / 2 + 0.9) * h / Math.max(120, h - bottom))
      const distance = BUILDING.wallHeight + half * camera.zoom / Math.tan(MathUtils.degToRad(camera.fov / 2))
      const center = (FRONT.front + REAR.back) / 2
      orbit.target.set(0, 0, center)
      camera.position.set(0, distance, center + 0.03)
    } else if (view === 'facade') {
      const half = Math.max(3.45 * h / Math.max(120, h - bottom), 5.1 * w / (w - right) / camera.aspect)
      orbit.target.set(0, 1.95, BUILDING.frontZ)
      camera.position.set(0, 2.5, BUILDING.frontZ + 3 + half * camera.zoom / Math.tan(MathUtils.degToRad(camera.fov / 2)))
    } else {
      const outside = view === 'outside'
      const targetY = 1.48
      orbit.target.set(x, targetY, z)
      if (front) {
        camera.position.set(x - Math.sign(x) * (side ? 1.05 : 0.6), 1.77, z + (outside ? 2.55 : -2.8))
      } else if (outside) {
        camera.position.set(x + (side ? 4.1 * side : 0.55), 1.83, z + (side ? 0.85 : -4.1))
      } else if (z === FRONT.back) {
        camera.position.set(x + (side ? -1.1 * side : 0.54), 1.77, z + 2.62)
      } else if (side) {
        camera.position.set(x - side * 1.85, 1.93, z + (back ? 1.45 : -1.45))
      } else {
        camera.position.set(HALL.center, 1.8, z + (back ? 2.5 : -2.1))
      }
    }
    orbit.update()
  }

  function render() {
    if (!active || view !== 'plan') return
    camera.updateMatrixWorld()
    for (const [post, tag] of tags) {
      point.set(post.x, BUILDING.wallHeight + 0.14, post.z).project(camera)
      tag.hidden = Math.abs(point.z) > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1
      tag.style.left = (1 + point.x) * 50 + '%'
      tag.style.top = (1 - point.y) * 50 + '%'
    }
  }
  function start(initial = 'plan') {
    if (active) return
    enter()
    active = true
    showingExterior = false
    view = initial
    app.classList.add('profile-view')
    panel.hidden = false
    toggle.setAttribute('aria-expanded', 'true')
    sync()
    frame()
    buttons.get(current).focus({ preventScroll: true })
  }
  function stop() {
    if (!active) return
    active = false
    camera.clearViewOffset()
    panel.hidden = markers.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
    app.classList.remove('profile-view')
    leave()
    if (!toggle.closest('[hidden]')) toggle.focus({ preventScroll: true })
  }
  panel.querySelector('#profileClose').addEventListener('click', stop)
  toggle.addEventListener('click', () => start())
  views.addEventListener('click', event => {
    if (!event.target.dataset.camera) return
    view = event.target.dataset.camera
    frame()
  })
  panel.querySelector('#profileReset').addEventListener('click', () => {
    Object.assign(state, recommended())
    view = 'plan'
    apply()
  })
  return { start, stop, render, resize: frame, get active() { return active } }
}
