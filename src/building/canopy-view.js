import { Box3, Box3Helper, MathUtils, Vector3 } from 'three'

import { createTerraceTransition } from './terrace-transition.js'

export function createCanopyView(app, { canopy, camera, orbit, scene, terrace, shades, targets, enter, leave, refresh }) {
  const dock = app.querySelector('#canopyDock')
  const toggle = app.querySelector('#canopyToggle')
  const picker = dock.querySelector('select')
  const separate = dock.querySelector('#canopySeparate')
  const assemble = dock.querySelector('#canopyAssemble')
  const status = dock.querySelector('output')
  const outline = new Box3Helper(new Box3(), 0xffb955)
  outline.visible = false
  scene.add(outline)
  const origin = new Vector3()
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let active = false
  let front = false

  const integrated = () => canopy.group.userData.integrated
  const transition = createTerraceTransition()
  const parts = () => [...(integrated() ? terrace : []), ...canopy.parts, ...shades]
  const destination = part => part.userData.moduleId ? targets.get(part.userData.moduleId)
    : part.userData.separated ? part.userData.canopyOffset : origin
  const selected = () => parts().find(part => part.name === picker.value)
  const selection = () => selected() ? [selected()] : parts()
  const isOut = ({ userData: data }) => data.moduleId
    ? !targets.get(data.moduleId).equals(data.assembled) : data.separated
  function sync() {
    if (!active) return
    const partsList = parts()
    const chosen = selection()
    separate.disabled = chosen.every(isOut)
    assemble.disabled = !chosen.some(isOut)
    status.textContent = partsList.filter(isOut).length + ' / ' + partsList.length + ' terpisah'
    outline.visible = Boolean(selected())
    if (outline.visible) outline.box.setFromObject(selected(), true).expandByScalar(0.022)
  }
  function frame() {
    if (!active) return
    const spread = parts().some(isOut)
    const w = innerWidth, h = innerHeight
    const reserved = dock.offsetHeight + 30
    const joinedSpread = integrated() && terrace.some(p =>
      ['roof', 'roofFrame'].includes(p.userData.componentType) && isOut(p))
    const half = Math.max((joinedSpread ? 11.5 : spread ? 7.55 : 5.65) / camera.aspect,
      (joinedSpread ? 10 : spread ? 4.45 : integrated() && !front ? 3.88 : 3.55) * h / Math.max(120, h - reserved))
    const distance = half * camera.zoom / Math.tan(MathUtils.degToRad(camera.fov / 2)) + (spread ? 3.6 : 1.6)
    const targetY = joinedSpread ? 7.35 : spread ? 3.15 : 2.46
    orbit.target.set(0, targetY, joinedSpread ? 5.5 : canopy.group.position.z + (spread ? 2.55 : 1.65))
    const direction = front ? new Vector3(0, 0.035, 1) : new Vector3(integrated() ? 0.32 : 0.42, spread ? 0.30 : integrated() ? 0.235 : 0.13, 1)
    camera.position.copy(orbit.target).addScaledVector(direction.normalize(), distance)
    camera.setViewOffset(w, h, 0, reserved / 2, w, h)
    orbit.update()
  }
  function start() {
    if (active || !parts().length) return
    enter()
    active = true
    front = !integrated()
    dock.querySelector('strong').textContent = !canopy.parts.length ? 'Kanopi jendela'
      : (integrated() ? 'Teras ' : 'Kanopi ') + canopy.group.userData.axes
    dock.querySelector('#canopyAngle').textContent = front ? 'Perspektif' : 'Tampak depan'
    app.classList.add('canopy-view')
    dock.hidden = false
    toggle.setAttribute('aria-expanded', 'true')
    picker.replaceChildren(new Option('Semua komponen', ''), ...parts().map(part => new Option(part.name)))
    sync()
    frame()
  }
  function stop() {
    if (!active) return
    transition.finish()
    active = outline.visible = false
    app.classList.remove('canopy-view')
    dock.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
    camera.clearViewOffset()
    leave()
  }
  function pick(ray) {
    const candidates = parts()
    let hit = ray.intersectObjects(candidates)[0]?.object
    while (hit && !candidates.includes(hit)) hit = hit.parent
    picker.value = hit?.name ?? ''
    sync()
  }
  function setParts(out) {
    transition.finish()
    const chosen = selection()
    canopy.setSeparated(out, chosen.filter(p => !p.userData.moduleId))
    for (const { userData: data } of chosen) {
      if (data.moduleId) targets.set(data.moduleId, (out ? data.exploded : data.assembled).clone())
    }
    if (integrated()) {
      transition.start(chosen, destination)
      if (reducedMotion.matches) transition.finish()
      refresh()
    }
    frame()
    sync()
  }
  function update(dt) {
    let moved = transition.update(dt)
    for (const part of canopy.parts) {
      if (transition.has(part)) continue
      const dest = destination(part)
      if (part.position.equals(dest)) continue
      moved = true
      part.position.lerp(dest, reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 9))
      if (part.position.distanceToSquared(dest) < 0.000001) part.position.copy(dest)
    }
    if (moved) refresh()
    if (outline.visible && (moved || selected()?.userData.moduleId)) {
      selected().updateWorldMatrix(true, true)
      outline.box.setFromObject(selected(), true).expandByScalar(0.022)
    }
  }
  picker.addEventListener('change', sync)
  separate.addEventListener('click', () => setParts(true))
  assemble.addEventListener('click', () => setParts(false))
  dock.querySelector('#canopyAngle').addEventListener('click', event => {
    front = !front
    event.currentTarget.textContent = front ? 'Perspektif' : 'Tampak depan'
    frame()
  })
  dock.querySelector('#canopyClose').addEventListener('click', stop)
  toggle.addEventListener('click', start)
  return { start, stop, pick, update, frame, moving: transition.has, get active() { return active } }
}
