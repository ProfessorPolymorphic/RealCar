import * as T from 'three'
import { weather } from './surfaces.ts'
import { barriers, bumps } from '../sim/spec.ts'
import { batch, box, mesh, paint, rod, sign, texture } from './shapes.ts'
import { landscape, pavement, randomSource } from './landscape.ts'

const white = paint(0xf5ead4)
const red = paint(0xd63e27)
const amber = paint(0xffb400)
const steel = paint(0x353d43, 0.42)
const black = paint(0x171a1f)
const orange = paint(0xff5a0a)
const rust = paint(0x9d5234)
const random = randomSource(471)

export function tower(g: T.Group, x: number, z: number) {
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      rod(g, steel, 0.17, [x + 2.5 * s, 0, z + 2.5 * t], [x + 1.9 * s, 11, z + 1.9 * t])
      for (const y of [1, 6]) {
        rod(g, steel, 0.078, [x + 2 * s, y, z + 2 * t], [x - 2 * s, y + 5, z + 2 * t])
        rod(g, steel, 0.078, [x + 2 * s, y, z + 2 * t], [x + 2 * s, y + 5, z - 2 * t])
      }
    }
  rod(g, steel, 3.5, [x, 10.6, z], [x, 11, z], 32)
  rod(g, rust, 2.92, [x, 11, z], [x, 15.8, z], 32)
  for (const y of [11.2, 12, 15, 15.68]) rod(g, steel, 2.963, [x, y, z], [x, y + 0.09, z], 32)
  mesh(g, steel, new T.ConeGeometry(3.34, 1.24, 32), x, 16.41, z)
  // Steel catwalk and guard rail.
  for (let j = 0; j < 24; j++) {
    const at = (index: number, y: number): [number, number, number] => [
      x + 3.43 * Math.cos((index * Math.PI) / 12),
      y,
      z + 3.43 * Math.sin((index * Math.PI) / 12),
    ]
    rod(g, steel, 0.042, at(j, 11), at(j, 12.02))
    for (const y of [11.5, 12.02]) rod(g, steel, 0.034, at(j, y), at(j + 1, y))
  }
  mesh(g, sign('27', 'transparent', '#ffecc4', 125), new T.PlaneGeometry(8.85, 2.79), x, 13.5, z + 2.96)
}

export function hangar(g: T.Group, x: number, z: number) {
  const wall = paint(0xb6aea0)
  box(g, wall, 18, 6, 42, x, 3, z)
  box(g, steel, 19, 0.48, 43, x, 6.14, z)
  box(g, red, 18.2, 0.52, 42.2, x, 5.51, z)
  for (let i = -2; i < 3; i++) {
    box(g, steel, 0.2, 4.5, 6.8, x - 9, 2.25, z + i * 8)
    for (let k = 0; k < 9; k++) box(g, black, 0.22, 0.04, 6.8, x - 9, 0.5 * k, z + i * 8)
  }
  mesh(
    g,
    sign('TEST FACILITY   /   01', '#242931', '#ffffff'),
    new T.PlaneGeometry(12, 2.95),
    x,
    3,
    z + 21.02,
  )
}

function gantry(g: T.Group) {
  const z = -20
  for (const side of [-1, 1]) {
    const x = side * 7
    for (const depth of [-0.38, 0.38]) {
      box(g, steel, 0.3, 7, 0.28, x, 3.5, z + depth)
      for (let j = 0; j < 7; j++) rod(g, steel, 0.054, [x, j, z + depth], [x, j + 1, z - depth])
    }
    box(g, amber, 0.66, 3.52, 1.06, x, 1.76, z)
    for (let i = 0; i < 4; i++)
      box(g, black, 0.74, 0.26, 1.095, x, 0.69 + i * 0.74, z).rotation.z = side * 0.47
  }
  for (const y of [5.36, 7.06])
    for (const dz of [-0.35, 0.35]) {
      box(g, steel, 14.62, 0.137, 0.155, 0, y, z + dz)
      for (let i = -7; i < 7; i++) rod(g, steel, 0.055, [i, y, z + dz], [i + 1, y, z - dz])
    }
  const banner = texture(2048, 256, (c) => {
    c.fillStyle = '#151b22'
    c.fillRect(0, 0, 2048, 256)
    c.fillStyle = '#ffbd09'
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++)
        if ((i + j) % 2 === 0) {
          c.fillRect(i * 51.2, j * 51.2, 52, 52)
          c.fillRect(1792 + i * 51.2, j * 51.2, 52, 52)
        }
    c.font = '700 202px "Barlow"'
    c.textAlign = 'center'
    c.fillStyle = '#ffffff'
    c.fillText('PROVING GROUNDS', 1024, 194, 1400)
  })
  box(g, black, 14, 1.68, 0.6, 0, 6.2, z)
  mesh(
    g,
    new T.MeshBasicMaterial({ map: banner, side: T.DoubleSide }),
    new T.PlaneGeometry(14, 1.69),
    0,
    6.2,
    z + 0.42,
  )
  box(g, black, 3.88, 0.65, 0.44, 0, 5, z)
  const green = new T.MeshBasicMaterial({ color: 0x67ffae })
  for (let i = -2; i <= 2; i++) rod(g, green, 0.167, [i * 0.75, 5, z + 0.22], [i * 0.75, 5, z + 0.24], 16)
}

function details(g: T.Group) {
  for (let i = 0; i < 12; i++) {
    const x = 23 + (i % 2 ? 1.6 : -1.6),
      z = -18 - i * 14
    box(g, black, 0.58, 0.07, 0.58, x, 0.04, z)
    mesh(g, orange, new T.CylinderGeometry(0.053, 0.235, 0.775, 12), x, 0.452, z)
    mesh(g, white, new T.CylinderGeometry(0.108, 0.146, 0.14, 12), x, 0.557, z)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = side * (i % 2 ? 13 : 11),
        z = -11 - i * 41
      rod(g, steel, 0.093, [x, 0, z], [x, 9, z])
      box(g, steel, 1.46, 0.66, 0.23, x, 9, z)
      for (let j = -1; j <= 1; j++) box(g, white, 0.353, 0.431, 0.26, x + 0.45 * j, 9, z)
    }
    for (let i = 1; i <= 7; i++) {
      const z = -50 * i,
        x = side * 6.1
      rod(g, steel, 0.072, [x, 0, z], [x, 2.4, z])
      mesh(g, sign(String(i * 50), '#f5f0dc', '#111827', 117), new T.PlaneGeometry(2, 0.91), x, 1.97, z + 0.1)
    }
    for (let i = 0; i < 5; i++) {
      const x = side * 8.55,
        z = -2 - i * 5.5
      rod(g, steel, 0.046, [x, 0, z], [x, 5, z])
      box(g, i % 2 ? black : amber, 0.845, 3, 0.035, x + side * 0.45, 3.5, z)
      for (let j = 0; j < 3; j++)
        box(g, i % 2 ? amber : black, 0.93, 0.15, 0.044, x + side * 0.45, 2.53 + j * 0.37, z).rotation.z =
          0.38
    }
  }
}

function markings(g: T.Group) {
  const stripe = (m: T.Material, x: number, z: number, width: number, length: number) =>
    box(g, m, width, 0.005, length, x, 0.004, z)
  for (const side of [-1, 1]) {
    stripe(white, side * 4.48, -191, 0.15, 414)
    stripe(amber, side * 4.81, -191, 0.12, 414)
    for (let j = 0; j < 60; j++) stripe(white, side * 2.54, 6 - j * 6.8, 0.11, 3)
    stripe(white, -18 + side * 2.4, -49, 0.13, 73)
    stripe(white, 23 + side * 4.75, -93, 0.13, 183)
    for (let i = 0; i < 12; i++) {
      stripe(i % 2 ? white : red, side * 5.38, 7 - i * 2.46, 0.89, 2.46)
      stripe(i % 2 ? white : red, side * 5.38, -87 - i * 2.46, 0.89, 2.46)
    }
  }
  for (let i = -10; i < 10; i++)
    for (let j = 0; j < 3; j++) {
      stripe((i + j) % 2 === 0 ? white : black, 0.43 * i + 0.215, -4 - j * 0.43, 0.43, 0.43)
    }
  for (let i = 0; i < 7; i++) {
    const z = -12 - i * 50
    for (const s of [-1, 1]) stripe(white, s * 0.531, z, 0.29, 1.58).rotation.y = s * 0.78
  }
  for (const radius of [26, 30, 34]) {
    mesh(
      g,
      radius === 30 ? amber : white,
      new T.RingGeometry(radius, radius + 0.19, 128),
      -63,
      0.006,
      -124,
    ).rotation.x = -Math.PI / 2
  }
  const skid = new T.MeshBasicMaterial({
    color: 0x160e0b,
    transparent: true,
    opacity: 0.125,
    depthWrite: false,
  })
  for (let i = 0; i < 70; i++) {
    const x = (random() - 0.5) * 3,
      z = 12 - random() * 358
    for (const s of [-1, 1])
      box(g, skid, 0.235, 0.002, random() * 29 + 3, x + s * 0.81, 0.008, z).rotation.y = 0.025 * Math.sin(i)
  }
}

export function course(scene: T.Scene) {
  landscape(scene)
  const ground = mesh(scene, pavement(), new T.PlaneGeometry(1000, 1000))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  const outer = mesh(scene, paint(0xc09466), new T.PlaneGeometry(3000, 3000), 0, -0.06, 0)
  outer.rotation.x = -Math.PI / 2

  const g = new T.Group()
  for (const b of barriers) {
    if (b.x === -31) {
      tower(g, b.x, b.z)
      box(g, steel, b.width, b.height, b.length, b.x, b.height / 2, b.z)
      continue
    }
    if (b.x === 50) {
      hangar(g, b.x, b.z)
      continue
    }
    const along = b.length > b.width
    const length = Math.max(b.width, b.length)
    const count = length > 500 ? 1 : Math.ceil(length / 3)
    for (let j = 0; j < count; j++) {
      const offset = ((j + 0.5) * length) / count - length / 2
      const x = b.x + (along ? 0 : offset),
        z = b.z + (along ? offset : 0)
      if (length < 500) {
        box(
          g,
          steel,
          along ? b.width + 0.07 : length / count,
          0.13,
          along ? length / count : b.length + 0.07,
          x,
          0.07,
          z,
        )
        for (const sign of [-1, 1]) {
          const dx = along ? (sign * b.width) / 2 : 0,
            dz = along ? 0 : (sign * b.length) / 2
          rod(g, steel, 0.044, [x + dx, 0.66, z + dz], [x + 1.06 * dx, 0.66, z + 1.06 * dz])
        }
      }
      box(
        g,
        j % 2 ? red : white,
        along ? b.width : length / count,
        b.height,
        along ? length / count : b.length,
        x,
        b.height / 2,
        z,
      )
    }
  }
  for (const b of bumps) {
    box(g, black, b.width, b.height, b.length, b.x, b.height / 2, b.z)
    for (const side of [-1, 1]) box(g, amber, 0.147, 0.01, b.length, b.x + side * 0.54, b.height, b.z)
  }
  gantry(g)
  details(g)
  batch(g)
  weather(g, 4.5)
  const lines = new T.Group()
  markings(lines)
  batch(lines, false)
  weather(lines, 3.5)
  const props = new T.Group()
  props.add(g, lines)
  scene.add(props)
  return props
}
