import { Box3, GridHelper, MeshStandardMaterial, Vector3 } from 'three'
import { BUILDING } from './layout.js'

const metre = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const isWindowSpan = ({ axis, from }) =>
  axis === 'z' && ['A', 'D'].includes(from[0]) && Number(from.slice(1)) >= 2

export function createFoundationView(app, { scene, camera, orbit, beam, bathBeams, foundations, bathBase, hasTerrace, enter, leave, refreshShadows }) {
  const toggle = app.querySelector('#foundation-toggle')
  const controls = app.querySelector('#foundation-controls')
  const close = app.querySelector('#foundation-close')
  const filter = app.querySelector('#foundation-filter')
  const picker = app.querySelector('#foundation-picker')
  const count = app.querySelector('#foundation-count')
  const info = app.querySelector('#foundation-selection')
  const angle = app.querySelector('#foundation-angle')
  const labels = app.querySelector('#foundation-tags')
  const grid = new GridHelper(BUILDING.depth + 8, BUILDING.depth + 8, '#9fb3b0', '#c7d3d0')
  const bounds = new Box3()
  for (const poer of foundations) bounds.expandByObject(poer)
  grid.position.set(0, bounds.min.y - 0.018, (BUILDING.backZ + BUILDING.frontZ) / 2)
  grid.visible = false
  scene.add(grid)

  const allBeams = [...beam.children, ...bathBeams.flatMap(p => p.children)].map((mesh) => ({
    ...mesh.userData.sloof, mesh, key: mesh.name, label: mesh.name, material: mesh.material, initiallyVisible: mesh.visible,
  }))
  const allPoers = [...foundations, ...bathBase.filter(p => p.userData.gridCode)].map((root) => {
    const code = root.userData.gridCode
    const members = code === 'K2' ? bathBase : [root]
    const meshes = members.flatMap(p => p.children).filter((mesh) => mesh.geometry?.type === 'BoxGeometry')
    const marker = document.createElement('span')
    marker.textContent = `${code} · ${metre.format(BUILDING.frontZ - root.position.z)} m`
    labels.appendChild(marker)
    const height = Math.max(...members.map(p => bounds.setFromObject(p).max.y)) - root.position.y
    return { root, code, meshes, materials: meshes.map((mesh) => mesh.material), marker, height, key: code, label: `Poer ${code}` }
  })
  const front = document.createElement('span')
  front.className = 'foundation-tags__orientation'
  front.textContent = 'DEPAN · ARAH JALAN'
  labels.appendChild(front)

  const colors = {
    x: new MeshStandardMaterial({ color: '#307c72', roughness: 0.69 }),
    z: new MeshStandardMaterial({ color: '#4d6ca0', roughness: 0.69 }),
    selected: new MeshStandardMaterial({ color: '#d39221', roughness: 0.64 }),
  }
  const elements = new Map([
    ...allPoers.flatMap((poer) => poer.meshes.map((mesh) => [mesh, poer])),
    ...allBeams.map((item) => [item.mesh, item]),
  ])
  const projected = new Vector3()
  let active = false
  let overhead = false
  let selected = null
  let beams = allBeams, poers = allPoers
  let visibleBeams = beams

  function frame() {
    const center = (BUILDING.backZ + BUILDING.frontZ) / 2 + (hasTerrace() ? 1.5 : 0)
    const view = overhead ? new Vector3(0, 23.5, 0.02) : new Vector3(10, 15.8, 16.8)
    if (hasTerrace()) view.multiplyScalar(1.18)
    const direction = view.clone().normalize()
    const screenRight = new Vector3(direction.z, 0, -direction.x).normalize()
    const halfHeight = view.length() * Math.tan(camera.fov * Math.PI / 360) / camera.zoom
    orbit.target.set(0, -0.16, center)
    if (app.clientWidth <= 720) {
      const screenUp = direction.cross(screenRight)
      orbit.target.addScaledVector(screenUp, -halfHeight * 0.72 * controls.offsetHeight / app.clientHeight)
    } else {
      orbit.target.addScaledVector(screenRight, halfHeight * camera.aspect * 0.88 * controls.offsetWidth / app.clientWidth)
    }
    camera.position.copy(orbit.target).add(view)
    orbit.update()
  }

  function setAngle(value) {
    overhead = value
    angle.setAttribute('aria-pressed', String(overhead))
    angle.textContent = overhead ? 'Sudut 3D' : 'Tampak atas'
    frame()
  }

  function select(item) {
    selected = item
    picker.value = item?.key ?? ''
    const links = item?.code ? beams.filter(({ from, to }) => from === item.code || to === item.code) : []
    for (const segment of beams) {
      segment.mesh.material = segment === item || links.includes(segment) ? colors.selected : colors[segment.axis]
    }
    for (const poer of poers) {
      const highlight = poer === item || item?.from === poer.code || item?.to === poer.code
      poer.marker.classList.toggle('is-highlighted', highlight)
      poer.meshes.forEach((mesh, i) => { mesh.material = highlight ? colors.selected : poer.materials[i] })
    }
    if (!item) {
      info.textContent = 'Pilih bentang atau poer pada model atau daftar.'
    } else if (item.code) {
      const { x, z } = item.root.userData.assembled
      const neighbors = links.map(({ from, to }) => from === item.code ? to : from)
      info.textContent = `Poer ${item.code} · X ${metre.format(x)} m · Z ${metre.format(z)} m. Terhubung ke ${neighbors.join(', ')}.`
    } else if (item.grid) {
      info.textContent = item.label + ' · ' + metre.format(item.span) + ' m antarsumbu. Bertemu sloof ' + item.grid + ' dan poer K2. Tumpuan perlu verifikasi.'
    } else {
      const axis = item.axis === 'x' ? 'Melintang' : 'Memanjang'
      info.textContent = `${item.label} · ${axis} · Bentang antarsumbu ${metre.format(item.span)} m. Ujung di poer ${item.from} dan ${item.to}.`
    }
  }

  function updateFilter() {
    const mode = filter.value
    visibleBeams = beams.filter((item) => mode === 'all' || (mode === 'terrace' && item.terrace) || (mode === 'bath' && item.grid) || mode === item.axis || (mode === 'windows' && isWindowSpan(item)))
    for (const item of beams) item.mesh.visible = visibleBeams.includes(item)
    picker.replaceChildren(new Option('Pilih komponen', ''))
    for (const [label, entries] of [
      ['Bentang melintang', visibleBeams.filter(({ axis }) => axis === 'x')],
      ['Bentang memanjang', visibleBeams.filter(({ axis }) => axis === 'z')],
      ['Titik poer', poers],
    ]) {
      if (!entries.length) continue
      const group = document.createElement('optgroup')
      group.label = label
      for (const item of entries) group.append(new Option(item.label, item.key))
      picker.append(group)
    }
    const total = mode === 'all' ? beams.length : `${visibleBeams.length} dari ${beams.length}`
    count.textContent = `${total} bentang · ${poers.length} poer`
    select(selected?.code || visibleBeams.includes(selected) ? selected : null)
    refreshShadows()
  }

  function start() {
    if (active) return
    enter()
    active = true
    app.classList.add('foundation-view')
    controls.hidden = labels.hidden = false
    toggle.setAttribute('aria-expanded', 'true')
    grid.visible = true
    const enabled = hasTerrace()
    filter.querySelector('[value="terrace"]').hidden = !enabled
    beams = allBeams.filter(b => enabled || !b.terrace)
    poers = allPoers.filter(p => enabled || !p.root.userData.terrace)
    for (const p of allPoers) p.marker.hidden = !poers.includes(p)
    filter.value = 'all'
    updateFilter()
    setAngle(false)
    close.focus({ preventScroll: true })
  }

  function stop() {
    if (!active) return
    active = false
    const returnFocus = controls.contains(document.activeElement)
    controls.hidden = labels.hidden = true
    app.classList.remove('foundation-view')
    toggle.setAttribute('aria-expanded', 'false')
    grid.visible = false
    selected = null
    for (const item of beams) {
      item.mesh.visible = item.initiallyVisible
      item.mesh.material = item.material
    }
    for (const poer of poers) {
      poer.meshes.forEach((mesh, i) => { mesh.material = poer.materials[i] })
    }
    leave()
    if (returnFocus) toggle.focus({ preventScroll: true })
  }

  function placeLabel(element, x, y, z) {
    projected.set(x, y, z).project(camera)
    element.hidden = projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1
    if (element.hidden) return
    element.style.left = `${(projected.x + 1) * 50}%`
    element.style.top = `${(1 - projected.y) * 50}%`
  }

  toggle.addEventListener('click', start)
  close.addEventListener('click', stop)
  filter.addEventListener('change', updateFilter)
  picker.addEventListener('change', () => select([...visibleBeams, ...poers].find(({ key }) => key === picker.value)))
  angle.addEventListener('click', () => setAngle(!overhead))

  return {
    get active() { return active },
    start, stop,
    resize: () => { if (active) frame() },
    pick(raycaster) {
      const hit = raycaster.intersectObjects([...elements.keys()].filter((mesh) => mesh.visible && mesh.parent.visible))[0]
      select(hit ? elements.get(hit.object) : null)
    },
    renderLabels() {
      if (!active) return
      for (const { root, height, marker } of poers) {
        const { x, y, z } = root.position
        placeLabel(marker, x, y + height + 0.13, z)
      }
      placeLabel(front, 0, grid.position.y, BUILDING.frontZ + (hasTerrace() ? 4.1 : 1.45))
    },
  }
}
