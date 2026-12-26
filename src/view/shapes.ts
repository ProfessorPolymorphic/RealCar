import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type XYZ = [number, number, number]
export const paint = (color: number, metalness = 0, roughness = 0.8) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })

export function mesh(
  parent: T.Object3D,
  material: T.Material,
  geometry: T.BufferGeometry,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

export function box(
  parent: T.Object3D,
  material: T.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  return mesh(parent, material, new T.BoxGeometry(w, h, d), x, y, z)
}

export function rod(parent: T.Object3D, material: T.Material, radius: number, a: XYZ, b: XYZ, sides = 8) {
  const start = new T.Vector3(...a)
  const dir = new T.Vector3(...b).sub(start)
  const mid = start.addScaledVector(dir, 0.5)
  const m = mesh(
    parent,
    material,
    new T.CylinderGeometry(radius, radius, dir.length(), sides),
    mid.x,
    mid.y,
    mid.z,
  )
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
  return m
}

export function quad(parent: T.Object3D, material: T.Material, a: XYZ, b: XYZ, c: XYZ, d: XYZ) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...d], 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.computeVertexNormals()
  return mesh(parent, material, g)
}

export function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

export function sign(text: string, bg: string, ink: string, size = 100) {
  const map = texture(512, 128, (ctx) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 128)
    ctx.fillStyle = ink
    ctx.font = 'italic 800 ' + size + 'px "Barlow Condensed", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 64 + size * 0.35, 490)
  })
  return new T.MeshBasicMaterial({ map, transparent: bg === 'transparent', side: T.DoubleSide })
}

// Bake rigid pieces together once. Wheels and chassis are batched separately.
export function batch(group: T.Group, shadows = true) {
  const sets = new Map<T.Material, T.BufferGeometry[]>()
  for (const child of [...group.children]) {
    if (!(child instanceof T.Mesh)) continue
    child.updateMatrix()
    const geometry = child.geometry.applyMatrix4(child.matrix)
    const list = sets.get(child.material) ?? []
    list.push(geometry.index ? geometry.toNonIndexed() : geometry)
    sets.set(child.material, list)
    group.remove(child)
  }
  for (const [material, geometries] of sets) {
    const m = mesh(group, material, mergeGeometries(geometries))
    m.receiveShadow = true
    m.castShadow = shadows
  }
}
