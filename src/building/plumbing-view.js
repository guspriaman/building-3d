import * as THREE from 'three'
import { ENSUITE as bath, BUILDING } from './layout.js'
import { networks, plumbingPlan, ports, finishY } from './plumbing-plan.js'

export function createPlumbingView(app, { scene, camera, orbit, pipes, foundations, foundationBeam, bathBeams, bathBase, master,
  movementTargets, context, enter, leave }) {
  const ui = id => app.querySelector('#water-' + id)
  const panel = ui('controls')
  const tags = ui('tags')
  const toggle = ui('toggle')
  const detail = new THREE.Group()
  scene.add(detail)
  detail.visible = false
  const structure = new THREE.Group()
  const fixtures = new THREE.Group()
  detail.add(structure, fixtures)
  const concrete = new THREE.MeshStandardMaterial({ color: '#688387', transparent: true, opacity: 0.34, depthWrite: false })
  const porcelain = new THREE.MeshStandardMaterial({ color: '#bfd6de', transparent: true, opacity: 0.29, depthWrite: false })
  const outline = new THREE.LineBasicMaterial({ color: '#557780', transparent: true, opacity: 0.55 })
  const edges = new THREE.LineBasicMaterial({ color: '#86a0a5', transparent: true, opacity: 0.58 })
  function ghost(source, parent, material, lines) {
    const mesh = new THREE.Mesh(source.geometry, material)
    source.updateWorldMatrix(true, false)
    source.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 32), lines))
    parent.add(mesh)
  }
  const footing = foundations.find(root => root.userData.gridCode === 'A3')
  for (const mesh of footing.children) if (mesh.geometry?.type === 'BoxGeometry') ghost(mesh, structure, concrete, outline)
  for (const group of [...bathBeams, ...bathBase]) ghost(group.children[0], structure, concrete, outline)
  for (const mesh of foundationBeam.children) {
    const span = mesh.userData.sloof
    if (span && [span.from, span.to].includes('A3')) ghost(mesh, structure, concrete, outline)
  }
  for (const name of ['Wastafel dan cermin', 'Pancuran dan pengatur air', 'Kloset duduk', 'Keramik kamar mandi']) {
    const item = master.getObjectByName(name)
    for (const mesh of item.children) {
      if (item.userData.floorFinish && mesh.position.y <= 0) continue
      if (name === 'Wastafel dan cermin' && mesh.position.y > 1) continue
      ghost(mesh, fixtures, porcelain, edges)
      if (name === 'Pancuran dan pengatur air' && mesh.position.y > 1.1) fixtures.children.at(-1).userData.high = true
    }
  }
  const { left, right, front, back, centerX, centerZ } = bath
  const perimeter = new THREE.BufferGeometry().setFromPoints([[left, back], [right, back], [right, front], [left, front]]
    .map(([x, z]) => new THREE.Vector3(x, finishY, z)))
  const boundary = new THREE.LineLoop(perimeter, new THREE.LineDashedMaterial({
    color: '#599087', dashSize: 0.056, gapSize: 0.038,
  }))
  boundary.computeLineDistances()
  fixtures.add(boundary)
  const grid = new THREE.GridHelper(12, 48, '#b6ccca', '#cbdcda')
  grid.position.set(centerX, -0.58, centerZ)
  grid.material.transparent = true
  grid.material.opacity = 0.55
  detail.add(grid)

  let saved, selected, separated, overhead
  const plan = plumbingPlan()
  const labels = []
  function tag(text, point, network, layer) {
    const node = document.createElement('span')
    node.textContent = text
    if (network) node.style.setProperty('--ink', networks.find(n => n.id === network).color)
    tags.appendChild(node)
    labels.push({ node, point: new THREE.Vector3(...point), network, layer })
  }
  for (const { id, title, size, color } of networks) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'button'
    button.dataset.network = id
    button.style.setProperty('--pipe', color)
    button.innerHTML = '<i></i>' + title + '<small>' + size + '</small>'
    ui('systems').append(button)
    button.addEventListener('click', () => filter(selected === id ? null : id))
  }
  tag('Masuk', plan.supply[0].points[0], 'supply')
  tag('Air bekas', plan.grey.at(-2).points.at(-1), 'grey')
  tag('Limbah WC', plan.soil[0].points.at(-1), 'soil')
  tag('Poer A3', [left, BUILDING.floorThickness, back], null, structure)
  tag('Poer K2', [right, -0.25, front], null, structure)
  tag('Wastafel', ports.basin, null, fixtures)
  tag('Pancuran', ports.shower, 'supply', fixtures)
  tag('Kloset', ports.wc, null, fixtures)
  const projection = new THREE.Vector3()
  function renderLabels() {
    if (!saved) return
    const key = [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements, ...pipes.flatMap(p => p.position.toArray()),
      selected, structure.visible, fixtures.visible, app.clientWidth, app.clientHeight, panel.offsetHeight].join(',')
    if (key === saved.frameKey) return
    saved.frameKey = key
    const occupied = [panel.getBoundingClientRect()]
    for (const { node, point, network, layer } of labels) {
      node.hidden = true
      if ((network && selected && selected !== network) || (layer && !layer.visible)) continue
      projection.copy(point)
      if (!layer) {
        const part = pipes.find(p => p.userData.network === network)
        projection.add(part.position).sub(part.userData.assembled)
      }
      projection.project(camera)
      if (Math.abs(projection.z) > 1) continue
      node.style.left = ((1 + projection.x) * 50) + '%'
      node.style.top = ((1 - projection.y) * 50) + '%'
      node.hidden = false
      const box = node.getBoundingClientRect()
      node.hidden = box.top < 1 || box.left < 1 || box.right > app.clientWidth || box.bottom > app.clientHeight ||
        occupied.some(r => box.left < r.right + 3 && box.right > r.left - 3 && box.top < r.bottom + 3 && box.bottom > r.top - 3)
      if (!node.hidden) occupied.push(box)
    }
  }

  function frame() {
    const mobile = app.clientWidth <= 720
    const side = mobile ? 0 : (panel.offsetWidth + 28) / app.clientWidth
    const bottom = mobile ? (panel.offsetHeight + 24) / app.clientHeight : 0
    const direction = overhead ? new THREE.Vector3(0, 1, 0.001) : new THREE.Vector3(-0.47, 0.68, 1).normalize()
    const across = new THREE.Vector3(direction.z, 0, -direction.x).normalize()
    const up = direction.clone().cross(across)
    const focus = new THREE.Vector3(centerX - 0.47, overhead ? 0 : 0.64, centerZ)
    const halfWidth = separated ? 3.3 : 2.25
    const halfHeight = separated ? (overhead ? 3.25 : 2.70) : (overhead ? 1.55 : 2.00)
    const span = Math.max(halfHeight / (1 - bottom), halfWidth / (camera.aspect * (1 - side)))
    const distance = span * camera.zoom / Math.tan(camera.fov * Math.PI / 360)
    orbit.target.copy(focus).addScaledVector(across, span * camera.aspect * side).addScaledVector(up, -span * bottom)
    camera.position.copy(orbit.target).addScaledVector(direction, distance)
    orbit.update()
  }
  function update() {
    structure.visible = ui('base').checked
    fixtures.visible = ui('tools').checked
    for (const mesh of fixtures.children) if (mesh.userData.high) mesh.visible = !overhead
    for (const root of pipes) {
      root.visible = !selected || selected === root.userData.network
      for (const mesh of root.children) if (mesh.userData.flow) mesh.visible = ui('flow').checked
    }
    for (const button of ui('systems').children) {
      button.setAttribute('aria-pressed', String(selected === button.dataset.network))
    }
    ui('info').textContent = networks.find(n => n.id === selected)?.detail ??
      (separated ? 'Tiga jaringan dipisah. Pilih warna untuk melihat satu jalur.' :
        'Buangan melewati bawah sloof A2–A3. Pilih satu jalur untuk melihat rinciannya.')
    ui('top').textContent = overhead ? 'Sudut 3D' : 'Tampak atas'
    ui('top').setAttribute('aria-pressed', String(overhead))
    ui('split').disabled = separated
    ui('join').disabled = !separated
  }
  function filter(id) {
    selected = id
    update()
  }
  function arrange(split) {
    separated = split
    for (const root of pipes) {
      const { moduleId, assembled, network } = root.userData
      const target = assembled.clone()
      if (split) {
        if (network === 'supply') target.z -= 1.95
        if (network === 'soil') target.z += 1.72
      }
      movementTargets.set(moduleId, target)
    }
    filter(null)
    frame()
  }
  function start() {
    if (saved) return
    const sidebar = enter()
    saved = {
      sidebar, background: scene.background, camera: camera.position.clone(), target: orbit.target.clone(),
      visibility: context.map(root => [root, root.visible]),
      positions: pipes.map(p => [p, p.position.clone(), movementTargets.get(p.userData.moduleId).clone()]),
    }
    for (const root of context) root.visible = false
    for (const root of pipes) root.position.copy(root.userData.assembled)
    scene.background = new THREE.Color('#edf4f3')
    app.classList.add('water-view')
    detail.visible = true
    toggle.setAttribute('aria-expanded', 'true')
    panel.hidden = tags.hidden = false
    overhead = false
    for (const name of ['base', 'tools', 'flow']) ui(name).checked = true
    arrange(false)
    ui('close').focus({ preventScroll: true })
  }
  function stop() {
    if (!saved) return
    for (const [root, visible] of saved.visibility) root.visible = visible
    for (const [root, position, target] of saved.positions) {
      root.position.copy(position)
      movementTargets.set(root.userData.moduleId, target)
      for (const mesh of root.children) if (mesh.userData.flow) mesh.visible = false
    }
    scene.background = saved.background
    camera.position.copy(saved.camera)
    orbit.target.copy(saved.target)
    orbit.update()
    detail.visible = false
    app.classList.remove('water-view')
    toggle.setAttribute('aria-expanded', 'false')
    panel.hidden = tags.hidden = true
    leave(saved.sidebar)
    if (saved.sidebar) toggle.focus({ preventScroll: true })
    saved = null
  }
  toggle.addEventListener('click', start)
  ui('close').addEventListener('click', stop)
  ui('split').addEventListener('click', () => arrange(true))
  ui('join').addEventListener('click', () => arrange(false))
  ui('frame').addEventListener('click', frame)
  ui('top').addEventListener('click', () => { overhead = !overhead; update(); frame() })
  for (const id of ['base', 'tools', 'flow']) ui(id).addEventListener('change', update)
  return {
    start, stop, renderLabels, get active() { return Boolean(saved) },
    resize() { if (saved) frame() },
    pick(raycaster) {
      const hit = raycaster.intersectObjects(pipes.filter(p => p.visible)).find(h => h.object.visible)
      filter(hit?.object.parent.userData.network ?? null)
    },
  }
}
