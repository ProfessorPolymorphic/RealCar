import * as T from 'three'
import { weather } from './surfaces.ts'
import { halfYard, walls, gun, pivot, starts } from '../combat/yard.ts'
import type { Impact } from '../combat/match.ts'
import { tower, hangar } from './course.ts'
import { batch, box, mesh, paint, rod, sign } from './shapes.ts'
import { randomSource } from './landscape.ts'

const dark = paint(0x20262c, 0.24)
const steel = paint(0x606970, 0.58, 0.41)
const cream = paint(0xf1e7cd)
const amber = paint(0xffac09)
const red = paint(0xc43b24)

export function depot() {
  const g = new T.Group()
  const random = randomSource(84)
  tower(g, -26, -56)
  tower(g, 58, 35)
  hangar(g, 63, -18)
  hangar(g, -65, 16)
  const signboard = sign('REALCAR   /   02', '#14191e', '#ffcb1c', 100)
  const lights = new T.MeshBasicMaterial({ color: 0xfff4ce })
  const colors = [red, paint(0x335570), paint(0x9eada8), paint(0xde701d)]
  for (const { x, z, width, height, length } of walls) {
    box(g, dark, width, height, length, x, height / 2, z)
    const edge = new T.Group()
    edge.rotation.y = Math.atan2(-x, -z)
    for (let i = -10; i <= 10; i++) {
      const u = i * 4.2
      box(edge, i % 2 ? amber : cream, 4.12, 0.26, 0.05, u, 1.15, -halfYard)
      box(edge, steel, 4.12, 0.56, 0.05, u, 0.44, -halfYard)
      for (let j = 0; j < 3; j++)
        box(edge, dark, 0.22, 0.59, 0.06, u - 0.5 + j * 0.5, 0.44, -halfYard + 0.01).rotation.z = -0.47
      if (i % 5 === 0) {
        rod(edge, dark, 0.12, [u, 0, -55], [u, 10, -55])
        box(edge, dark, 3.3, 1.2, 0.34, u, 10, -55)
        for (let j = -2; j <= 2; j++) box(edge, lights, 0.51, 0.9, 0.1, u + j * 0.63, 10, -54.8)
      }
    }
    for (const side of [-1, 1]) {
      const u = side * 10
      for (const end of [-5, 5]) box(edge, steel, 0.16, 5.5, 0.15, u + end, 2.75, -55)
      box(edge, dark, 12.4, 3.4, 0.3, u, 4.3, -55)
      mesh(edge, signboard, new T.PlaneGeometry(12, 3), u, 4.3, -54.83)
      for (let k = 0; k < 3; k++) {
        const cx = side * (7 + k * 13)
        const count = 1 + Math.floor(random() * 3)
        for (let n = 0; n < count; n++) {
          const cy = 1.32 + n * 2.64
          const m = colors[Math.floor(random() * colors.length)]
          box(edge, m, 12, 2.6, 2.4, cx, cy, -60)
          for (let j = -13; j <= 13; j++) box(edge, m, 0.22, 2.37, 0.13, cx + j * 0.42, cy, -58.8)
          for (const s of [-1, 1]) box(edge, dark, 12, 0.08, 0.14, cx, cy + s * 1.27, -58.8)
        }
      }
    }
    // Bake each edge in yard coordinates.
    for (const child of [...edge.children]) g.attach(child)
  }
  batch(g)
  weather(g, 4.5)
  const lines = new T.Group()
  const tire = new T.MeshBasicMaterial({
    color: 0x110e09,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  })
  const ring = (material: T.Material, r: number, w: number, x = 0, z = 0, arc = 2 * Math.PI) => {
    mesh(lines, material, new T.RingGeometry(r, r + w, 100, 1, x, arc), x, 0.009, z).rotation.x = -Math.PI / 2
  }
  for (let i = 0; i < 17; i++) {
    const x = random() * 40 - 20,
      z = random() * 40 - 20,
      r = random() * 12 + 6
    const arc = random() * 4 + 1
    for (const d of [0, 1.6]) ring(tire, r + d, 0.29, x, z, arc)
  }
  ring(amber, 10, 0.25)
  ring(cream, 10.6, 0.12)
  ring(cream, 2.6, 0.15)
  for (const side of [-1, 1]) {
    box(lines, amber, 82, 0.004, 0.19, 0, 0.004, side * 41)
    box(lines, amber, 0.19, 0.004, 82, side * 41, 0.004, 0)
    for (let i = 0; i < 10; i++) box(lines, cream, 1.56, 0.004, 0.16, side * (12 + i * 3), 0.004, 0)
  }
  for (const start of starts) {
    const grid = new T.Group()
    grid.position.set(start.x, 0, start.z)
    grid.rotation.y = start.heading
    for (const x of [-2.2, 2.2]) {
      box(grid, cream, 0.14, 0.004, 6.5, x, 0.004, 0)
      for (let i = 0; i < 6; i++)
        box(grid, amber, 0.75, 0.004, 0.32, x * 1.26, 0.004, i - 2.5).rotation.y = Math.sign(x) * 0.6
    }
    for (const child of [...grid.children]) lines.attach(child)
  }
  batch(lines, false)
  weather(lines, 3.5)
  g.add(lines)
  return g
}

export function hardware(root: T.Group) {
  const rig = new T.Group()
  const barrel = new T.Group()
  const plate = new T.Group()
  barrel.position.copy(pivot)
  box(barrel, dark, 0.33, 0.26, 0.46, 0, 0, -0.16)
  rod(barrel, steel, 0.084, [0, 0, -0.3], [0, 0, -gun.barrel], 16)
  for (let i = 0; i < 5; i++) rod(barrel, dark, 0.105, [0, 0, -0.4 - i * 0.06], [0, 0, -0.44 - i * 0.06], 16)
  rod(barrel, dark, 0.123, [0, 0, -0.78], [0, 0, -gun.barrel], 16)
  for (const s of [-1, 1]) {
    box(plate, steel, 0.63, 0.24, 0.17, s * 0.61, -0.11, -2.32)
    for (const y of [0.04, 0.18]) box(plate, dark, 0.61, 0.048, 0.06, s * 0.61, y, -2.34)
    rod(plate, dark, 0.047, [s * 0.5, -0.12, -2.42], [s * 0.39, 0.34, -2.21])
    box(plate, steel, 0.45, 0.07, 0.91, s * 0.55, 0.38, -1.47)
    for (let i = 0; i < 4; i++) box(plate, dark, 0.37, 0.04, 0.052, s * 0.55, 0.42, -1.72 + i * 0.15)
  }
  batch(plate)
  weather(plate, 1.2)
  batch(barrel)
  weather(barrel, 1.2)
  rig.add(barrel, plate)
  root.add(rig)
  return { rig, barrel, plate }
}

// Each shooter has one short-lived trace. Refresh in place even on catch-up frames.
export class Trace {
  private beam = new T.Mesh(new T.BoxGeometry(0.034, 0.034, 1), new T.MeshBasicMaterial({ color: 0xffdd69 }))
  private flash = new T.Mesh(new T.OctahedronGeometry(0.23), new T.MeshBasicMaterial({ color: 0xfff9c2 }))
  private sparks = new T.Group()
  private age = 1

  constructor(scene: T.Group) {
    const glow = new T.MeshBasicMaterial({ color: 0xffac21 })
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const spark = box(this.sparks, glow, 0.037, 0.037, 0.34, 0, 0, 0)
      const dir = new T.Vector3(Math.cos(a), Math.sin(a) + 0.44, Math.cos(3 * a)).normalize()
      spark.position.copy(dir).multiplyScalar(0.45)
      spark.lookAt(dir)
    }
    batch(this.sparks, false)
    scene.add(this.beam, this.flash, this.sparks)
    this.clear()
  }

  clear() {
    this.age = 1
    this.beam.visible = this.flash.visible = this.sparks.visible = false
  }

  fire({ shot, point, struck }: Impact) {
    this.age = 0
    this.flash.position.copy(shot.origin)
    this.beam.position.lerpVectors(shot.origin, point, 0.5)
    this.beam.scale.z = this.flash.position.distanceTo(point)
    this.beam.lookAt(point.x, point.y, point.z)
    this.sparks.position.copy(point)
    this.sparks.visible = !!struck
  }

  update(dt: number) {
    this.beam.visible = this.age < 0.07
    this.flash.visible = this.age < 0.05
    this.sparks.visible &&= this.age < 0.12
    this.sparks.scale.setScalar(0.5 + this.age * 9)
    this.age += dt
  }
}
