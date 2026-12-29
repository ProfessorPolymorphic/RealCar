import R from '@dimforge/rapier3d-compat'
import { beforeAll, expect, test } from 'vitest'
import { limitedPivot } from '../src/combat/weapon.ts'
import { Match } from '../src/combat/match.ts'
import { gun, pivot, starts, walls } from '../src/combat/yard.ts'
import type { Blueprint, Transform } from '../src/parts/blueprint.ts'
import { chassis, parts as catalog } from '../src/parts/catalog.ts'
import { presets } from '../src/parts/presets.ts'
import { idle, type DriverCommand } from '../src/sim/drive.ts'
import { gravity, wheels, type Design, type Setup } from '../src/sim/spec.ts'
import { Trial } from '../src/sim/trial.ts'
import { Grounds, type Pose } from '../src/sim/world.ts'

beforeAll(async () => {
  await R.init()
})

type Vector = Transform['position']
const upright = { x: 0, y: 0, z: 0, w: 1 }
const turn = (axis: 'x' | 'y' | 'z', degrees: number) => {
  const half = (degrees * Math.PI) / 360
  return { ...upright, [axis]: Math.sin(half), w: Math.cos(half) }
}

function loaded(position: Vector, rotation: Transform['rotation'] = upright): Blueprint {
  return { ...presets.A, parts: [...presets.A.parts, { id: 'plate', part: 'ballast-250', position, rotation }] }
}

function withCar<T>(design: Design, use: (grounds: Grounds) => T) {
  const grounds = new Grounds(design)
  try {
    return use(grounds)
  } finally {
    grounds.free()
  }
}

/** Settle, then follow a repeatable drive on open pavement away from the course. */
function drive(design: Design, steer = 0.35): Pose[] {
  return withCar(design, (g) => {
    g.cars[0].body.setTranslation({ x: 200, y: 0.62, z: 0 }, true)
    return Array.from({ length: 480 }, (_, tick) => {
      const command: DriverCommand = tick < 180 ? idle : { ...idle, throttle: 0.6, steer: tick < 300 ? 0 : steer }
      g.step([command])
      return g.cars[0].snapshot()
    })
  })
}

test.each<Setup>(['A', 'B', 'C', 'D'])('blueprint %s drives exactly like its preset after a JSON round trip', (id) => {
  expect(drive(JSON.parse(JSON.stringify(presets[id])))).toEqual(drive(id))
})

/**
 * Mass, center of mass and upper triangle of the inertia tensor about it, from first principles.
 * Reads the blueprint and catalog directly, so an error in the derived specification shows up.
 */
function expected(blueprint: Blueprint) {
  const parts = [
    { ...chassis.coupe, rotation: upright },
    ...blueprint.parts.map(({ part, position, rotation }) => {
      const { mass, half } = catalog[part as keyof typeof catalog]
      return { mass, half, position, rotation }
    }),
  ]
  const mass = parts.reduce((sum, part) => sum + part.mass, 0)
  const center = (axis: 'x' | 'y' | 'z') => parts.reduce((sum, p) => sum + p.mass * p.position[axis], 0) / mass
  const [x, y, z] = [center('x'), center('y'), center('z')]
  const total = Array.from({ length: 3 }, () => [0, 0, 0])
  for (const part of parts) {
    const { x: i, y: j, z: k, w } = part.rotation
    const axes = [
      [1 - 2 * (j * j + k * k), 2 * (i * j - w * k), 2 * (i * k + w * j)],
      [2 * (i * j + w * k), 1 - 2 * (i * i + k * k), 2 * (j * k - w * i)],
      [2 * (i * k - w * j), 2 * (j * k + w * i), 1 - 2 * (i * i + j * j)],
    ]
    const squares = part.half.map((h) => h * h)
    const box = squares.map((s) => (part.mass / 3) * (squares[0] + squares[1] + squares[2] - s))
    const arm = [part.position.x - x, part.position.y - y, part.position.z - z]
    const reach = arm[0] ** 2 + arm[1] ** 2 + arm[2] ** 2
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        total[r][c] += axes[r].reduce((sum, a, n) => sum + a * box[n] * axes[c][n], 0)
        total[r][c] += part.mass * ((r === c ? reach : 0) - arm[r] * arm[c])
      }
    }
  }
  return {
    mass,
    center: { x, y, z },
    inertia: [total[0][0], total[0][1], total[0][2], total[1][1], total[1][2], total[2][2]],
  }
}

test.each<[string, Vector, Transform['rotation']]>([
  ['off-center', { x: 0.6, y: 0.1, z: 1.1 }, upright],
  ['turned 90°', { x: 0, y: 0, z: 1.2 }, turn('y', 90)],
  ['turned 35° and off-center', { x: -0.5, y: 0.3, z: -0.9 }, turn('y', 35)],
  ['stood on its side and off-center', { x: 0.7, y: 0.4, z: 0.6 }, turn('z', 90)],
])('a plate %s gives the body its mass, center of mass and inertia', (_, position, rotation) => {
  const blueprint = loaded(position, rotation)
  const { mass, center, inertia } = expected(blueprint)
  withCar(blueprint, (g) => {
    const { body, spec } = g.cars[0]
    expect(body.mass()).toBeCloseTo(mass)
    const measured = body.localCom()
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(measured[axis], axis).toBeCloseTo(center[axis], 5)
      expect(spec[axis], axis).toBeCloseTo(center[axis], 8)
    }
    const { elements } = body.effectiveAngularInertia()
    // Within 0.5 kg·m² on moments of roughly 400 to 2,800 kg·m².
    inertia.forEach((value, i) => expect(Math.abs(elements[i] - value), `element ${i}`).toBeLessThan(0.5))
  })
})

test('turning a plate in place changes roll inertia and leaves the static loads alone', () => {
  const read = (rotation: Transform['rotation']) =>
    withCar(loaded({ x: 0, y: 0, z: 1.2 }, rotation), (g) => ({
      frontN: g.cars[0].spec.frontN,
      roll: g.cars[0].body.effectiveAngularInertia().elements[5],
    }))
  const across = read(upright)
  const along = read(turn('y', 90))
  expect(along.frontN).toBe(across.frontN)
  // The plate is 1.04 m wide and 0.56 m long.
  expect(across.roll - along.roll).toBeCloseTo((250 / 12) * (1.04 ** 2 - 0.56 ** 2), 2)
})

test('an off-center plate loads the wheels on its side by the static moment', () => {
  const right = drive(loaded({ x: 0.6, y: 0, z: 0 }))[179].wheels
  const side = (offset: number) => right[offset].load + right[offset + 2].load
  const track = wheels[1].x - wheels[0].x
  const expected = (2 * 250 * 0.6 * gravity) / track
  const measured = side(1) - side(0)
  // Body lean moves the center of mass slightly farther toward the loaded side.
  expect(measured / expected).toBeGreaterThan(0.97)
  expect(measured / expected).toBeLessThan(1.1)
  expect(side(0) + side(1)).toBeCloseTo(1750 * gravity, -2)
})

test('mirrored plates drive mirrored paths when the steering is mirrored', () => {
  const right = drive(loaded({ x: 0.6, y: 0.2, z: 0.4 }), 0.35).at(-1)!
  const left = drive(loaded({ x: -0.6, y: 0.2, z: 0.4 }), -0.35).at(-1)!
  const lateral = right.position.x - 200
  expect(Math.abs(lateral)).toBeGreaterThan(2)
  expect(left.position.x - 200).toBeCloseTo(-lateral, 1)
  expect(left.position.z).toBeCloseTo(right.position.z, 1)
  expect(left.speed).toBeCloseTo(right.speed, 1)
})

test('a trial names a blueprint in its results', () => {
  const result = withCar(loaded({ x: 0.3, y: 0, z: 1 }), (g) => {
    const trial = new Trial('Side load')
    while (!trial.result && g.tick < 900) {
      g.step([trial.command()])
      trial.observe(g.cars[0].snapshot())
    }
    return trial.result
  })
  expect(result).toMatchObject({ setup: 'Side load' })
  expect(result!.radius).toBeGreaterThan(5)
})

test('a duel mixes blueprints and presets and keeps them on rematch', () => {
  const loadout = {
    mount: limitedPivot(pivot),
    gun,
    protection: { armor: { front: 50, left: 35, right: 35, rear: 20 }, integrity: 100 },
  }
  const design = loaded({ x: 0.5, y: 0, z: -1 })
  const match = new Match([loadout, loadout], starts, 90, { setups: [design, 'C'], walls })
  try {
    const centers = () => match.grounds.cars.map((car) => car.body.localCom().x)
    const before = centers()
    expect(before[0]).toBeCloseTo(125 / 1750)
    expect(before[1]).toBeCloseTo(0)
    match.rematch()
    expect(centers()).toEqual(before)
  } finally {
    match.free()
  }
})

test('editing a blueprint during a match does not change the rematch', () => {
  const loadout = {
    mount: limitedPivot(pivot),
    gun,
    protection: { armor: { front: 50, left: 35, right: 35, rear: 20 }, integrity: 100 },
  }
  const design = structuredClone(loaded({ x: 0.5, y: 0, z: 0 }))
  const match = new Match([loadout, loadout], starts, 90, { setups: [design, 'A'], walls })
  try {
    Object.assign(design.parts.at(-1)!.position, { x: -0.5 })
    match.rematch()
    expect(match.grounds.cars[0].body.localCom().x).toBeCloseTo(125 / 1750)
  } finally {
    match.free()
  }
})
