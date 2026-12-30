// Post jackets cannot travel through the columns. Fade between the two valid poses.
export function createTerraceTransition() {
  const poses = new Map()
  const originals = new Map()
  const copies = new Map()
  let elapsed = 0
  const duration = 0.38

  function copy(material) {
    if (!copies.has(material)) {
      const clone = material.clone()
      clone.transparent = true
      clone.depthWrite = false
      copies.set(material, clone)
    }
    return copies.get(material)
  }
  function place() {
    for (const [root, end] of poses) root.position.copy(end)
  }
  function finish() {
    place()
    for (const [mesh, material] of originals) mesh.material = material
    for (const material of copies.values()) material.dispose()
    originals.clear()
    copies.clear()
    poses.clear()
  }
  function start(parts, destination) {
    finish()
    elapsed = 0
    for (const root of parts) {
      const end = destination(root)
      if (root.position.equals(end)) continue
      poses.set(root, end.clone())
      root.traverse(node => {
        if (!node.material) return
        originals.set(node, node.material)
        node.material = Array.isArray(node.material) ? node.material.map(copy) : copy(node.material)
      })
    }
  }
  function update(dt) {
    if (!poses.size) return false
    elapsed += dt
    if (elapsed >= duration) finish()
    else {
      const t = elapsed / duration
      if (t >= 0.5) place()
      const alpha = Math.max(0, (Math.abs(2 * t - 1) - 0.1) / 0.9)
      for (const [material, clone] of copies) clone.opacity = material.opacity * alpha
    }
    return true
  }
  return { start, finish, update, has: part => poses.has(part) }
}
