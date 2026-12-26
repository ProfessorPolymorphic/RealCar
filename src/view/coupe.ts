import * as T from 'three'
import { axle, mount, radius, rest, setups, wheels, type Setup } from '../sim/spec.ts'
import type { Pose } from '../sim/world.ts'
import { batch, box, mesh, paint, quad, rod, sign, texture, type XYZ } from './shapes.ts'

const yellow = paint(0xffb000, 0.15, 0.31)
const graphite = paint(0x191e23, 0.32, 0.42)
const black = paint(0x090b0e)
const glass = paint(0x162734, 0.56, 0.19)
const chrome = paint(0xc2c4c5, 0.78, 0.26)
const iron = paint(0x4a5053, 0.6, 0.4)
const rubber = paint(0x202124)
const lamp = new T.MeshBasicMaterial({ color: 0xffedbd })

function wheel() {
  const g = new T.Group()
  rod(g, rubber, radius, [-0.14, 0, 0], [0.14, 0, 0], 40)
  for (const s of [-1, 1]) {
    mesh(g, rubber, new T.TorusGeometry(0.286, 0.052, 10, 40), s * 0.119, 0, 0).rotation.y = Math.PI / 2
    rod(g, chrome, 0.236, [s * 0.14, 0, 0], [s * 0.164, 0, 0], 36)
    rod(g, black, 0.21, [s * 0.165, 0, 0], [s * 0.168, 0, 0], 36)
    rod(g, iron, 0.082, [s * 0.165, 0, 0], [s * 0.188, 0, 0], 12)
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3
      box(g, iron, 0.016, 0.15, 0.049, s * 0.174, 0.142 * Math.cos(a), 0.142 * Math.sin(a)).rotation.x = a
      rod(
        g,
        chrome,
        0.011,
        [s * 0.18, 0.054 * Math.cos(a), 0.054 * Math.sin(a)],
        [s * 0.197, 0.054 * Math.cos(a), 0.054 * Math.sin(a)],
      )
    }
  }
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18
    box(g, rubber, 0.271, 0.012, 0.043, 0, 0.336 * Math.cos(a), 0.336 * Math.sin(a)).rotation.x = a
  }
  batch(g)
  return g
}

function body(red: T.MeshStandardMaterial, rival: boolean) {
  const finish = rival ? paint(0xe92918, 0.18, 0.31) : yellow
  const g = new T.Group()
  const number = sign(rival ? '84' : '27', 'transparent', '#fff8e4', 122)
  box(g, black, 1.59, 0.4, 4.37, 0, -0.046, 0)
  box(g, finish, 1.92, 0.13, 4.46, 0, 0.194, 0)
  box(g, finish, 1.94, 0.39, 1.82, 0, -0.055, 0)
  for (const s of [-1, 1]) {
    box(g, finish, 1.92, 0.33, 0.43, 0, -0.03, s * 2.014)
    box(g, graphite, 0.1, 0.11, 1.85, s * 0.93, -0.242, 0)
    for (const z of [-axle, axle]) {
      for (let j = 0; j < 14; j++) {
        const a = (Math.PI * (j + 0.5)) / 14
        const sin = Math.sin(a),
          cos = Math.cos(a)
        const top = 0.41 - Math.sqrt(1 - ((j + 0.5) / 7 - 1) ** 2) * 0.41
        box(
          g,
          finish,
          0.178,
          top + 0.06,
          0.91 / 14,
          s * 0.89,
          0.28 - (top + 0.06) / 2,
          z + 0.455 * (1 - (2 * (j + 0.5)) / 14),
        )
        rod(
          g,
          graphite,
          0.042,
          [s * 0.986, -0.185 + 0.422 * Math.sin(a - Math.PI / 28), z + 0.442 * Math.cos(a - Math.PI / 28)],
          [s * 0.986, -0.185 + 0.422 * Math.sin(a + Math.PI / 28), z + 0.442 * Math.cos(a + Math.PI / 28)],
        )
        if (j % 3 === 1) box(g, chrome, 0.017, 0.024, 0.024, s * 1.024, -0.185 + 0.422 * sin, z + 0.442 * cos)
      }
    }
    // Door panel and race number.
    box(g, graphite, 0.035, 0.531, 1.51, s * 0.964, 0.057, 0.04)
    const n = mesh(g, number, new T.PlaneGeometry(1.68, 0.48), s * 0.985, 0.05, 0.03)
    n.rotation.y = (s * Math.PI) / 2
    for (const h of [-0.161, 0.276])
      for (let i = -2; i <= 2; i++) {
        box(g, chrome, 0.01, 0.023, 0.022, s * 0.986, h, i * 0.326 + 0.04)
      }
    box(g, chrome, 0.054, 0.032, 0.205, s * 0.984, 0.255, 0.56)
    box(g, graphite, 0.16, 0.037, 0.05, s * 0.97, 0.384, -0.62)
    box(g, finish, 0.19, 0.104, 0.135, s * 1.08, 0.427, -0.62)
    box(g, iron, 0.157, 0.08, 0.01, s * 1.08, 0.428, -0.55)
  }

  // Sections run from the nose to the deck. Dark stripes follow the sheet metal.
  const sections = [
    [-2.26, 0.28, 0.93],
    [-1.85, 0.365, 0.97],
    [-0.99, 0.375, 0.968],
    [-0.39, 0.803, 0.711],
    [0.62, 0.79, 0.712],
    [1.56, 0.365, 0.945],
    [2.24, 0.344, 0.958],
  ]
  for (let i = 1; i < sections.length; i++) {
    const [z, y, w] = sections[i - 1],
      [Z, Y, W] = sections[i]
    const window = i === 3 || i === 5
    const spans = [-w, -0.32, -0.285, -0.037, 0.037, 0.285, 0.32, w]
    const end = [-W, ...spans.slice(1, -1), W]
    for (let j = 0; j < 7; j++) {
      quad(
        g,
        window ? glass : j % 2 === 1 ? graphite : finish,
        [spans[j], y, z],
        [end[j], Y, Z],
        [end[j + 1], Y, Z],
        [spans[j + 1], y, z],
      )
    }
    for (const s of [-1, 1]) {
      const a: XYZ = [s * w, y, z],
        b: XYZ = [s * W, Y, Z]
      const side = i >= 3 && i <= 5 ? glass : finish
      side.side = T.DoubleSide
      quad(g, side, [s * 0.955, 0.27, z], [s * 0.955, 0.27, Z], b, a)
      rod(g, finish, window ? 0.046 : 0.021, a, b)
    }
  }
  for (const s of [-1, 1]) {
    rod(g, finish, 0.03, [s * 0.948, 0.318, -0.97], [s * 0.948, 0.318, 1.55])
    rod(g, graphite, 0.048, [s * 0.716, 0.785, 0.45], [s * 0.94, 0.313, 0.54])
    rod(g, finish, 0.077, [s * 0.725, 0.74, 0.674], [s * 0.914, 0.344, 1.04])
    for (let j = 0; j < 4; j++) {
      const y = 0.421 + j * 0.059
      box(g, graphite, 0.03, 0.072, 0.263 - j * 0.04, s * (0.9 - j * 0.03), y, 1.123 - j * 0.077).rotation.z =
        s * 0.47
    }
  }
  for (let i = 0; i < 7; i++) {
    box(g, graphite, 1.4 + i * 0.061, 0.036, 0.109, 0, 0.783 - i * 0.057, 0.694 + i * 0.126).rotation.x = 0.19
  }
  for (const s of [-1, 1]) {
    rod(g, iron, 0.012, [s * 0.46, 0.829, 0.656], [s * 0.54, 0.417, 1.538])
    box(g, graphite, 0.052, 0.15, 0.216, s * 0.582, 0.403, 2.089)
  }
  box(g, graphite, 1.985, 0.05, 0.215, 0, 0.484, 2.152).rotation.x = -0.117
  box(g, finish, 1.974, 0.02, 0.046, 0, 0.508, 2.233)

  // Recessed rear fascia, brake lights, bumper and twin exhausts.
  for (const s of [-1, 1]) {
    box(g, black, 1.883, 0.282, 0.075, 0, 0.103, s * 2.232)
    box(g, iron, 1.965, 0.111, 0.122, 0, -0.092, s * 2.272)
    box(g, chrome, 1.945, 0.027, 0.126, 0, -0.052, s * 2.274)
    box(g, graphite, 1.752, 0.112, 0.112, 0, -0.194, s * 2.198)
    for (let j = 0; j < 3; j++) {
      const x = s * (0.465 + 0.154 * j)
      box(g, iron, 0.132, 0.191, 0.029, x, 0.101, 2.278)
      box(g, red, 0.101, 0.159, 0.029, x, 0.1, 2.295)
      for (const y of [0.069, 0.127]) box(g, graphite, 0.107, 0.009, 0.01, x, y, 2.311)
    }
    for (const x of [0.71, 0.563]) {
      rod(g, chrome, 0.068, [x * s, -0.229, 2.076], [x * s, -0.229, 2.375], 20)
      rod(g, black, 0.054, [x * s, -0.229, 2.376], [x * s, -0.229, 2.38], 20)
    }
    rod(g, iron, 0.142, [s * 0.735, 0.113, -2.245], [s * 0.735, 0.113, -2.288], 24)
    rod(g, lamp, 0.111, [s * 0.735, 0.113, -2.29], [s * 0.735, 0.113, -2.3], 24)
    box(g, graphite, 0.076, 0.222, 0.144, s * 0.426, -0.087, 2.27)
  }
  for (let i = 0; i < 5; i++) box(g, iron, 1.122, 0.013, 0.016, 0, 0.011 + i * 0.049, -2.278)
  mesh(g, sign(rival ? 'RC • 084' : 'RC • 027', '#f3e6c1', '#171822', 108), new T.PlaneGeometry(0.48, 0.146), 0, 0.089, 2.276)
  batch(g)
  return g
}

export class Coupe {
  private readonly lamps = new T.MeshStandardMaterial({
    color: 0xbb0e00,
    emissive: 0xff1804,
    emissiveIntensity: 0.65,
  })
  readonly root: T.Group
  private readonly tires = wheels.map(() => wheel())
  private readonly ballast = new T.Group()
  private readonly shade = new T.Mesh(
    new T.PlaneGeometry(3.28, 7),
    new T.MeshBasicMaterial({
      map: texture(128, 128, (c) => {
        const fade = c.createRadialGradient(64, 64, 22, 64, 64, 64)
        fade.addColorStop(0, '#100b08df')
        fade.addColorStop(1, '#100b0800')
        c.fillStyle = fade
        c.fillRect(0, 0, 128, 128)
      }),
      transparent: true,
      depthWrite: false,
    }),
  )

  constructor(scene: T.Object3D, rival = false) {
    this.root = body(this.lamps, rival)
    this.root.add(...this.tires, this.ballast)
    box(this.ballast, iron, 1.04, 0.16, 0.56, 0, 0, 0)
    for (const s of [-1, 1]) box(this.ballast, yellow, 0.065, 0.17, 0.58, s * 0.347, 0, 0)
    for (const side of [-1, 1]) {
      rod(this.ballast, iron, 0.034, [side * 0.42, -0.08, -0.2], [side * 0.6, -0.34, -0.28])
      rod(this.ballast, iron, 0.034, [side * 0.42, -0.08, 0.2], [side * 0.6, -0.58, 0.33])
    }
    batch(this.ballast)
    this.configure('A')
    scene.add(this.root, this.shade)
  }

  configure(setup: Setup) {
    const part = setups[setup]
    this.ballast.position.set(0, part.y, part.z)
    this.ballast.visible = part.y > 0
  }

  update(a: Pose, b: Pose, t: number, brake: boolean) {
    this.root.position.lerpVectors(a.position, b.position, t)
    this.root.quaternion.copy(a.rotation).slerp(new T.Quaternion().copy(b.rotation), t)
    this.shade.position.set(this.root.position.x, 0.012, this.root.position.z)
    this.shade.rotation.set(-Math.PI / 2, 0, new T.Euler().setFromQuaternion(this.root.quaternion, 'YXZ').y)
    this.lamps.emissiveIntensity = brake ? 3 : 0.8
    const mix = T.MathUtils.lerp
    this.tires.forEach((wheel, i) => {
      const prev = a.wheels[i],
        next = b.wheels[i]
      wheel.position.set(wheels[i].x, mount - rest + mix(prev.compression, next.compression, t), wheels[i].z)
      wheel.rotation.set(-mix(prev.spin, next.spin, t), i < 2 ? -mix(a.angle, b.angle, t) : 0, 0, 'YXZ')
    })
  }
}
