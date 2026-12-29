import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { weather } from './surfaces.ts'
import { axle, blueprintOf, mount, radius, rest, wheels, type Design } from '../sim/spec.ts'
import type { Pose } from '../sim/world.ts'
import { batch, box, mesh, paint, quad, rod, sign, texture, type XYZ } from './shapes.ts'

const enamel = (color: number) =>
  new T.MeshPhysicalMaterial({
    color,
    metalness: 0.13,
    roughness: 0.37,
    clearcoat: 0.38,
    clearcoatRoughness: 0.21,
    side: T.DoubleSide,
  })
const yellow = enamel(0xffb509)
const graphite = paint(0x191e23, 0.32, 0.42)
const black = paint(0x090b0e)
const glass = paint(0x162534, 0.69, 0.11)
const chrome = paint(0xc2c4c5, 0.78, 0.26)
const iron = paint(0x4a5053, 0.6, 0.4)
const rubber = paint(0x202124)
const lamp = new T.MeshBasicMaterial({ color: 0xffedbd })

function trim(
  g: T.Group,
  material: T.Material,
  w: number,
  h: number,
  d: number,
  r: number,
  x: number,
  y: number,
  z: number,
) {
  return mesh(g, material, new RoundedBoxGeometry(w, h, d, 2, r), x, y, z)
}

function wheel() {
  const g = new T.Group()
  rod(g, rubber, radius, [-0.14, 0, 0], [0.14, 0, 0], 40)
  for (const s of [-1, 1]) {
    mesh(g, rubber, new T.TorusGeometry(0.286, 0.052, 10, 40), s * 0.119, 0, 0).rotation.y = Math.PI / 2
    rod(g, chrome, 0.236, [s * 0.14, 0, 0], [s * 0.164, 0, 0], 36)
    rod(g, black, 0.21, [s * 0.165, 0, 0], [s * 0.168, 0, 0], 36)
    rod(g, iron, 0.082, [s * 0.165, 0, 0], [s * 0.188, 0, 0], 12)
    for (const r of [0.22, 0.234, 0.258, 0.295]) {
      mesh(g, r < 0.24 ? chrome : black, new T.TorusGeometry(r, 0.005, 5, 40), s * 0.17, 0, 0).rotation.y =
        Math.PI / 2
    }
    rod(g, iron, 0.17, [s * 0.168, 0, 0], [s * 0.17, 0, 0], 32)
    rod(g, chrome, 0.043, [s * 0.186, 0, 0], [s * 0.198, 0, 0], 12)
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3
      box(g, graphite, 0.019, 0.15, 0.049, s * 0.18, 0.142 * Math.cos(a), 0.142 * Math.sin(a)).rotation.x = a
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
  weather(g, 1.6)
  return g
}

function body(red: T.MeshStandardMaterial, rival: boolean) {
  const finish = rival ? enamel(0xf02f19) : yellow
  const g = new T.Group()
  const number = sign(rival ? '84' : '27', 'transparent', '#fff8e4', 122)
  box(g, black, 1.59, 0.4, 4.37, 0, -0.046, 0)
  trim(g, finish, 1.94, 0.15, 4.46, 0.065, 0, 0.203, 0)
  box(g, finish, 1.94, 0.39, 1.82, 0, -0.055, 0)
  for (const s of [-1, 1]) {
    box(g, finish, 1.92, 0.33, 0.43, 0, -0.03, s * 2.014)
    box(g, graphite, 0.1, 0.11, 1.85, s * 0.93, -0.242, 0)
    for (const z of [-axle, axle]) {
      // Rolled wheel openings with a flared shoulder and a recessed inner lip.
      const rim = (j: number, radius: number, width: number): XYZ => {
        const a = (Math.PI * j) / 24
        return [s * width, -0.185 + radius * Math.sin(a), z + radius * Math.cos(a)]
      }
      const shoulder = (j: number): XYZ => [
        s * 0.95,
        0.28 + 0.047 * Math.sin((Math.PI * j) / 24),
        z + 0.46 * Math.cos((Math.PI * j) / 24),
      ]
      for (let j = 0; j < 24; j++) {
        const a = rim(j, 0.425, 1.015),
          b = rim(j + 1, 0.425, 1.015)
        const c = rim(j, 0.46, 1.01),
          d = rim(j + 1, 0.46, 1.01)
        quad(g, finish, a, b, d, c)
        quad(g, finish, c, d, shoulder(j + 1), shoulder(j))
        quad(g, graphite, a, b, rim(j + 1, 0.425, 0.91), rim(j, 0.425, 0.91))
        rod(g, graphite, 0.012, a, b)
        if (j % 4 === 2) rod(g, chrome, 0.011, rim(j, 0.443, 1.012), rim(j, 0.443, 1.019))
      }
    }
    // Door panel and race number.
    trim(g, graphite, 0.04, 0.559, 1.51, 0.018, s * 0.964, 0.057, 0.04)
    const n = mesh(g, number, new T.PlaneGeometry(1.68, 0.48), s * 0.987, 0.05, 0.03)
    n.rotation.y = (s * Math.PI) / 2
    for (const h of [-0.161, 0.276])
      for (let i = -2; i <= 2; i++) {
        box(g, chrome, 0.01, 0.023, 0.022, s * 0.986, h, i * 0.326 + 0.04)
      }
    box(g, chrome, 0.054, 0.032, 0.205, s * 0.984, 0.255, 0.56)
    box(g, graphite, 0.16, 0.037, 0.05, s * 0.97, 0.384, -0.62)
    trim(g, chrome, 0.19, 0.104, 0.135, 0.043, s * 1.08, 0.427, -0.62)
    box(g, iron, 0.157, 0.08, 0.01, s * 1.08, 0.428, -0.55)
  }

  // The lower shell and roof meet at the belt line.
  graphite.side = T.DoubleSide
  for (const s of [-1, 1]) {
    rod(g, chrome, 0.012, [s * 0.967, 0.29, -2.14], [s * 0.967, 0.29, 2.14])
    for (const z of [-0.76, 0.84]) {
      rod(g, iron, 0.014, [s * 0.984, -0.23, z], [s * 0.984, 0.33, z])
    }
    for (const end of [-1, 1]) {
      for (const offset of [0.9, 1.82]) {
        const at = end * offset
        quad(
          g,
          finish,
          [s * 0.96, -0.185, at],
          [s * 1.01, -0.185, at],
          [s * 0.95, 0.28, at],
          [s * 0.96, 0.27, at],
        )
      }
    }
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
    const spans = [-w, -0.41, -0.385, -0.303, 0.303, 0.385, 0.41, w]
    const end = [-W, ...spans.slice(1, -1), W]
    const crown = (x: number, width: number) => 0.044 * (1 - (x / width) ** 2)
    for (let j = 0; j < 7; j++) {
      quad(
        g,
        window ? glass : j % 2 === 1 ? graphite : finish,
        [spans[j], y + crown(spans[j], w), z],
        [end[j], Y + crown(end[j], W), Z],
        [end[j + 1], Y + crown(end[j + 1], W), Z],
        [spans[j + 1], y + crown(spans[j + 1], w), z],
      )
    }
    // Close the curved sheet metal above the flat grille and rear light panel.
    if (i === 1 || i === sections.length - 1) {
      const [at, base, width] = i === 1 ? sections[0] : sections[i]
      const xs = i === 1 ? spans : end
      for (let j = 1; j < xs.length; j++) {
        const l = xs[j - 1],
          r = xs[j]
        quad(
          g,
          finish,
          [l, 0.24, at],
          [r, 0.24, at],
          [r, base + crown(r, width), at],
          [l, base + crown(l, width), at],
        )
      }
    }
    for (const s of [-1, 1]) {
      const a: XYZ = [s * w, y, z],
        b: XYZ = [s * W, Y, Z]
      const side = i >= 3 && i <= 5 ? glass : finish
      side.side = T.DoubleSide
      quad(g, side, [s * 0.955, 0.27, z], [s * 0.955, 0.27, Z], b, a)
      rod(g, finish, window ? 0.039 : 0.021, a, b)
      if (window || i === 4) rod(g, chrome, 0.009, [a[0], a[1] + 0.038, a[2]], [b[0], b[1] + 0.038, b[2]])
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
    box(g, graphite, 1.4 + i * 0.061, 0.036, 0.109, 0, 0.838 - i * 0.057, 0.694 + i * 0.126).rotation.x = 0.19
  }
  for (const s of [-1, 1]) {
    rod(g, iron, 0.012, [s * 0.46, 0.864, 0.656], [s * 0.54, 0.463, 1.538])
    box(g, graphite, 0.052, 0.15, 0.216, s * 0.582, 0.403, 2.089)
  }
  trim(g, graphite, 1.985, 0.05, 0.215, 0.02, 0, 0.484, 2.152).rotation.x = -0.117
  trim(g, finish, 1.974, 0.02, 0.046, 0.009, 0, 0.508, 2.233)

  // Exposed spoiler brackets, diffuser fins, window seals and wipers.
  for (const s of [-1, 1]) {
    trim(g, iron, 0.024, 0.112, 0.29, 0.01, s * 0.986, 0.489, 2.154)
    for (const z of [2.08, 2.21]) rod(g, chrome, 0.013, [s * 0.99, 0.49, z], [s * 1.004, 0.49, z])
    for (let j = 0; j < 3; j++)
      box(g, graphite, 0.018, 0.116, 0.31, s * (0.075 + j * 0.145), -0.248, 2.19).rotation.x = -0.16
    rod(g, black, 0.012, [s * 0.045, 0.44, -0.96], [s * 0.72, 0.414, -0.94])
    rod(g, iron, 0.008, [s * 0.19, 0.417, -0.992], [s * 0.43, 0.443, -0.94])
    rod(g, chrome, 0.01, [s * 0.952, 0.358, -0.95], [s * 0.952, 0.357, 1.46])
  }

  // Recessed rear fascia, brake lights, bumper and twin exhausts.
  for (const s of [-1, 1]) {
    trim(g, iron, 1.965, 0.111, 0.122, 0.04, 0, -0.092, s * 2.272)
    trim(g, chrome, 1.945, 0.027, 0.126, 0.013, 0, -0.052, s * 2.274)
    box(g, graphite, 1.752, 0.112, 0.112, 0, -0.194, s * 2.198)
    box(g, black, 1.883, 0.282, 0.075, 0, 0.103, s * 2.232)
    for (let j = 0; j < 3; j++) {
      const x = s * (0.465 + 0.154 * j)
      box(g, iron, 0.132, 0.191, 0.029, x, 0.101, 2.278)
      trim(g, red, 0.105, 0.159, 0.029, 0.012, x, 0.1, 2.295)
      for (let k = 0; k < 5; k++) box(g, red, 0.006, 0.142, 0.004, x + (k - 2) * 0.018, 0.1, 2.31)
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
  trim(g, chrome, 0.53, 0.179, 0.032, 0.015, 0, 0.089, 2.257)
  for (const s of [-1, 1]) {
    for (const x of [0.306, 0.868]) {
      rod(g, chrome, 0.013, [s * x, 0.16, 2.273], [s * x, 0.16, 2.285])
      rod(g, chrome, 0.013, [s * x, 0.045, 2.273], [s * x, 0.045, 2.285])
    }
    mesh(g, chrome, new T.TorusGeometry(0.112, 0.009, 6, 32), s * 0.735, 0.113, -2.303)
  }
  mesh(
    g,
    sign(rival ? 'RC • 084' : 'RC • 027', '#f3e6c1', '#171822', 108),
    new T.PlaneGeometry(0.48, 0.146),
    0,
    0.089,
    2.276,
  )
  batch(g)
  weather(g, 1.6)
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
  /** Templates for one ballast plate and its legs. Installed copies share their geometry. */
  private readonly plate = new T.Group()
  private readonly legs = new T.Group()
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
    box(this.plate, iron, 1.04, 0.16, 0.56, 0, 0, 0)
    for (const s of [-1, 1]) box(this.plate, yellow, 0.065, 0.17, 0.58, s * 0.347, 0, 0)
    for (const side of [-1, 1]) {
      rod(this.legs, iron, 0.034, [side * 0.42, -0.08, -0.2], [side * 0.6, -0.34, -0.28])
      rod(this.legs, iron, 0.034, [side * 0.42, -0.08, 0.2], [side * 0.6, -0.58, 0.33])
    }
    batch(this.plate)
    batch(this.legs)
    this.configure('A')
    scene.add(this.root, this.shade)
  }

  /** Show the ballast this design installs. The other parts are still drawn as part of the body. */
  configure(design: Design) {
    this.ballast.clear()
    for (const { part, position, rotation } of blueprintOf(design).parts) {
      if (part !== 'ballast-250') continue
      // The bodywork hides whatever fits inside it. Only a raised plate stands on legs.
      const plate = this.plate.clone()
      if (position.y > 0) plate.add(this.legs.clone())
      plate.position.copy(position)
      plate.quaternion.copy(rotation)
      this.ballast.add(plate)
    }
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
