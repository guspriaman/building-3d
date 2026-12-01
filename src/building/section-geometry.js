import { Box3, ShapeUtils, Vector2, Vector3 } from 'three'

const tolerance = 0.00001
const cuttableGeometry = new Set(['BoxGeometry', 'CylinderGeometry', 'ExtrudeGeometry'])
const worldBounds = new Box3()
const corners = [new Vector3(), new Vector3(), new Vector3()]

export function sliceMesh(mesh, axis, position) {
  const { geometry } = mesh
  if (!mesh.isMesh || mesh.isInstancedMesh || !cuttableGeometry.has(geometry.type)) return []
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  worldBounds.copy(geometry.boundingBox).applyMatrix4(mesh.matrixWorld)
  if (position <= worldBounds.min[axis] + tolerance || position >= worldBounds.max[axis] - tolerance) return []

  const points = new Map()
  const along = axis === 'x' ? 'z' : 'x'
  const positions = geometry.getAttribute('position')
  const index = geometry.getIndex()
  function node(point) {
    const key = `${Math.round(point[along] / tolerance)},${Math.round(point.y / tolerance)}`
    if (!points.has(key)) points.set(key, { point, edges: new Set() })
    return points.get(key)
  }

  for (let i = 0; i < (index?.count ?? positions.count); i += 3) {
    for (let j = 0; j < 3; j += 1) {
      corners[j].fromBufferAttribute(positions, index ? index.getX(i + j) : i + j).applyMatrix4(mesh.matrixWorld)
    }
    const distances = corners.map((point) => point[axis] - position)
    if (distances.every((distance) => Math.abs(distance) <= tolerance)) continue
    const intersections = new Set()
    for (let a = 0; a < 3; a += 1) {
      const b = (a + 1) % 3
      const da = distances[a]
      const db = distances[b]
      if (Math.abs(da) <= tolerance) {
        intersections.add(node(corners[a].clone().setComponent(axis === 'x' ? 0 : 2, position)))
      } else if ((da < -tolerance && db > tolerance) || (da > tolerance && db < -tolerance)) {
        intersections.add(node(corners[a].clone().lerp(corners[b], da / (da - db))))
      }
    }
    if (intersections.size === 2) {
      const [a, b] = intersections
      a.edges.add(b)
      b.edges.add(a)
    }
  }

  const visited = new Set()
  const triangles = []
  for (const start of points.values()) {
    if (visited.has(start) || start.edges.size !== 2) continue
    const contour = []
    let current = start
    let previous
    while (!visited.has(current) && current.edges.size === 2) {
      visited.add(current)
      contour.push(current.point)
      const next = [...current.edges].find((edge) => edge !== previous)
      previous = current
      current = next
    }
    if (current !== start || contour.length < 3) continue
    const projected = contour.map((point) => new Vector2(point[along], point.y))
    for (const face of ShapeUtils.triangulateShape(projected, [])) {
      triangles.push(face.map((index) => contour[index]))
    }
  }
  return triangles
}
