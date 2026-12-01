import * as THREE from 'three'
import { BUILDING } from './layout.js'
import { apronMaterial, lawnMaterial, mapBoxSurface } from './materials.js'

export function createDaylight(renderer, scene) {
  const ambient = new THREE.HemisphereLight('#e9f0ff', '#a49e87', 0.82)
  const sun = new THREE.DirectionalLight('#fff2de', 3.05)
  sun.position.set(-14, 18, 19)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 19, bottom: -18, near: 1, far: 66 })
  sun.shadow.normalBias = 0.023
  sun.shadow.bias = -0.00015
  sun.shadow.radius = 2.6
  scene.add(sun, ambient)

  const width = 192
  const height = width / 2
  const pixels = new Uint16Array(width * height * 4)
  const horizon = new THREE.Color('#dce6eb')
  const zenith = new THREE.Color('#78a6cf')
  const groundColor = new THREE.Color('#8e8777')
  const color = new THREE.Color()
  const direction = sun.position.clone().normalize()
  for (let row = 0; row < height; row += 1) {
    const elevation = Math.PI * (row / (height - 1) - 0.5)
    const y = Math.sin(elevation)
    const radial = Math.cos(elevation)
    for (let column = 0; column < width; column += 1) {
      const yaw = Math.PI * 2 * (column / (width - 1) - 0.5)
      const x = radial * Math.cos(yaw)
      const z = radial * Math.sin(yaw)
      if (y > 0) {
        const cloud = Math.sin(x * 14 + Math.cos(z * 10) * 1.9) * 0.55 + Math.sin(z * 24 - x * 8) * 0.29
        color.copy(horizon).lerp(zenith, Math.pow(y, 0.55))
        color.lerp(horizon, Math.max(0, cloud - 0.15) * (1 - y) * 0.37)
      } else {
        color.copy(horizon).lerp(groundColor, Math.min(1, -y * 2.35))
      }
      const facingSun = Math.max(0, x * direction.x + y * direction.y + z * direction.z)
      const glow = Math.pow(facingSun, 35) * 0.29 + Math.pow(facingSun, 400) * 1.5
      const offset = (row * width + column) * 4
      pixels[offset] = THREE.DataUtils.toHalfFloat(color.r + glow)
      pixels[offset + 1] = THREE.DataUtils.toHalfFloat(color.g + glow * 0.84)
      pixels[offset + 2] = THREE.DataUtils.toHalfFloat(color.b + glow * 0.62)
      pixels[offset + 3] = THREE.DataUtils.toHalfFloat(1)
    }
  }
  const sky = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.HalfFloatType)
  sky.mapping = THREE.EquirectangularReflectionMapping
  sky.colorSpace = THREE.LinearSRGBColorSpace
  sky.minFilter = sky.magFilter = THREE.LinearFilter
  sky.needsUpdate = true
  const generator = new THREE.PMREMGenerator(renderer)
  scene.environment = generator.fromEquirectangular(sky).texture
  generator.dispose()
  scene.environmentIntensity = 0.62
  scene.background = sky
  scene.backgroundIntensity = 0.92
  scene.fog = new THREE.Fog('#cbd4d7', 27, 94)
  return { ambient }
}

const leafGeometry = new THREE.IcosahedronGeometry(1, 0)
const leafMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.84 })
const bark = new THREE.MeshStandardMaterial({ color: '#675442', roughness: 0.97 })
const leafColors = ['#425934', '#688044', '#7c9252', '#587642', '#8c9e58'].map((color) => new THREE.Color(color))

function addTree(parent, x, z, scale, variant) {
  const tree = new THREE.Group()
  parent.add(tree)
  tree.position.set(x, BUILDING.groundY, z)
  tree.scale.setScalar(scale)
  let seed = 123 + variant * 359
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.115, 2.1, 7), bark)
  trunk.position.y = 1.05
  trunk.castShadow = trunk.receiveShadow = true
  tree.add(trunk)
  for (let i = 0; i < 4; i += 1) {
    const theta = i * 2.4 + variant
    const end = new THREE.Vector3(Math.cos(theta) * 0.77, 0.82, Math.sin(theta) * 0.77)
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.047, end.length(), 6), bark)
    branch.position.copy(end).multiplyScalar(0.5).y += 1.45
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.normalize())
    branch.castShadow = true
    tree.add(branch)
  }
  const clusters = 16
  const clusterSize = 46
  const foliage = new THREE.InstancedMesh(leafGeometry, leafMaterial, clusters * clusterSize)
  const leaf = new THREE.Object3D()
  for (let cluster = 0; cluster < clusters; cluster += 1) {
    const theta = cluster * 2.4 + variant
    const ring = 1.15 * Math.sin((cluster + 0.75) / clusters * Math.PI) + 0.15
    const y = 1.8 + cluster / clusters * 1.37
    for (let i = 0; i < clusterSize; i += 1) {
      const alpha = random() * Math.PI * 2
      const r = 0.53 * Math.sqrt(random())
      const size = 0.082 + random() * 0.083
      leaf.position.set(Math.sin(theta) * ring + Math.sin(alpha) * r, y + (random() - 0.5) * 0.7,
        Math.cos(theta) * ring + Math.cos(alpha) * r)
      leaf.rotation.set(random() * 3, random() * 6.28, random())
      leaf.scale.set(size, size * 0.28, size * 0.65)
      leaf.updateMatrix()
      const index = cluster * clusterSize + i
      foliage.setMatrixAt(index, leaf.matrix)
      foliage.setColorAt(index, leafColors[Math.floor(random() * leafColors.length)])
    }
  }
  foliage.castShadow = foliage.receiveShadow = true
  tree.add(foliage)
}

export function createSurroundings() {
  const group = new THREE.Group()
  group.name = 'Vegetasi dan konteks jalan'
  const size = 210
  const geometry = new THREE.PlaneGeometry(size, size)
  const uv = geometry.getAttribute('uv')
  const repeat = size / lawnMaterial.userData.repeatMeters
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * repeat, uv.getY(i) * repeat)
  const lawn = new THREE.Mesh(geometry, lawnMaterial)
  lawn.rotation.x = -Math.PI / 2
  lawn.position.y = BUILDING.groundY
  lawn.receiveShadow = true
  group.add(lawn)

  for (const [index, [x, z, scale]] of [
    [-8.3, 5.4, 1.04], [6.6, 5.8, 1.08], [-6.9, -4.8, 1.00], [7.3, -5.8, 1.13],
    [-12, -1.4, 1.34], [9.5, -12.0, 1.31], [-11, 17.7, 1.13], [10.2, 18.1, 1.29],
    [-21, -10, 1.33], [-17, -18, 1.45], [-8.2, -20, 1.45], [1, -18, 1.19], [19, -16, 1.4],
    [21, 6.2, 1.39], [-21, 9.2, 1.3], [16, 18, 1.26],
  ].entries()) addTree(group, x, z, scale, index)

  group.add(createFrontWalkway())
  return group
}

export function createFrontWalkway() {
  const paving = new THREE.BoxGeometry(1.65, 0.06, 1.98)
  mapBoxSurface(paving, apronMaterial, 1.65, 0.06, 1.98)
  const path = new THREE.Mesh(paving, apronMaterial)
  path.name = 'Akses pejalan kaki antara kanopi dan jalan'
  path.position.set(0, 0.005, BUILDING.frontZ + 4.08)
  path.receiveShadow = true
  return path
}
