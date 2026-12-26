import R from '@dimforge/rapier3d-compat'
import { beforeAll, expect, test } from 'vitest'
import { FixedClock } from '../src/sim/clock.ts'
import { idle, type DriverCommand } from '../src/sim/drive.ts'
import { dt, gravity, type Setup } from '../src/sim/spec.ts'
import { Trial } from '../src/sim/trial.ts'
import { Grounds, type Pose } from '../src/sim/world.ts'

beforeAll(async () => {
  await R.init()
})

function run(setup: Setup) {
  const grounds = new Grounds(setup)
  try {
    const car = grounds.cars[0]
    const trial = new Trial(setup)
    const commands: DriverCommand[] = []
    const poses: Pose[] = []
    while (!trial.result && grounds.tick < 900) {
      const cmd = trial.command()
      commands.push(cmd)
      grounds.step([cmd])
      const pose = car.snapshot()
      poses.push(pose)
      trial.observe(pose)
      if (grounds.tick === 180) {
        const { frontN, rearN, mass, y, z } = car.spec
        expect(car.body.mass()).toBeCloseTo(mass)
        expect(car.body.localCom()).toMatchObject({ y: expect.closeTo(y), z: expect.closeTo(z) })
        expect(frontN + rearN).toBeCloseTo(mass * gravity)
        pose.wheels.forEach((w, i) => {
          expect(w.contact).toBe(true)
          expect(w.load).toBeCloseTo((i < 2 ? frontN : rearN) / 2, -2)
        })
        expect(Math.abs(pose.position.y - poses[119].position.y)).toBeLessThan(0.001)
      }
    }
    if (!trial.result) throw Error('Trial timed out')
    return { commands, poses, transitions: trial.transitions, result: trial.result }
  } finally {
    grounds.free()
  }
}

test('the stock car settles, accelerates, brakes and turns within the baseline envelope', () => {
  const { result } = run('A')
  expect(result.acceleration).toBeCloseTo(2.02, 1)
  expect(result.braking).toBeCloseTo(10.04, 1)
  expect(result.radius).toBeCloseTo(12.95, 1)
  expect(result.front).toBeCloseTo(0.1, 2)
  expect(result.rear).toBeCloseTo(0.084, 2)
})

test('moving one mass changes axle loads, handling and roll', () => {
  const [a, b, c, d] = (['A', 'B', 'C', 'D'] as const).map((id) => run(id).result)
  console.table([a, b, c, d])
  expect(b.front - a.front).toBeGreaterThan(0.025)
  expect(b.acceleration - a.acceleration).toBeGreaterThan(0.25)
  expect(b.acceleration - c.acceleration).toBeGreaterThan(0.1)
  expect(c.rear - b.rear).toBeGreaterThan(0.025)
  expect(b.radius - c.radius).toBeGreaterThan(0.25)
  expect(c.front).toBeCloseTo(d.front, 3)
  expect(c.rear).toBeCloseTo(d.rear, 3)
  expect(d.roll).toBeGreaterThan(c.roll * 1.1)
  for (const run of [a, b, c, d]) {
    expect(run.roll).toBeLessThan(0.15)
    expect(run.radius).toBeGreaterThan(10)
    expect(run.radius).toBeLessThan(16)
  }
})

test.each([30, 144])('tick-indexed playback at %i Hz matches every headless pose and transition', (hz) => {
  const tape = {
    scenario: 'ballast',
    build: '0.1.0-dev.2',
    catalog: 1,
    surface: 'asphalt',
    setup: 'B' as const,
    seed: 0,
    ...run('B'),
  }
  const world = new Grounds(tape.setup)
  const trial = new Trial(tape.setup)
  const clock = new FixedClock()
  const poses: Pose[] = []
  try {
    for (let frame = 0; frame < 15 * hz && !trial.result; frame++) {
      clock.advance(1 / hz, () => {
        if (trial.result) return
        world.step([tape.commands[world.tick]])
        const pose = world.cars[0].snapshot()
        poses.push(pose)
        trial.observe(pose)
      })
    }
    expect(poses).toEqual(tape.poses)
    expect(trial.transitions).toEqual(tape.transitions)
    expect(trial.result).toEqual(tape.result)
    expect(clock.dropped).toBe(0)
  } finally {
    world.free()
  }
})

test('four cars share one world and respond only to their own stations', () => {
  const g = new Grounds('A', 4)
  try {
    for (let i = 0; i < 240; i++) {
      g.step([idle, { ...idle, throttle: 0.4 }, { ...idle, brake: 1 }, { ...idle, throttle: 1 }])
    }
    const [a, b, c, d] = g.cars
    expect(Math.abs(a.speed)).toBeLessThan(0.01)
    expect(b.speed).toBeGreaterThan(5)
    expect(c.speed).toBeLessThan(-5)
    expect(d.speed).toBeGreaterThan(b.speed)
  } finally {
    g.free()
  }
})

test('a suspended frame cannot trigger unbounded work', () => {
  const clock = new FixedClock()
  let ticks = 0
  clock.advance(5, () => ticks++)
  expect(ticks).toBe(6)
  expect(clock.dropped).toBeCloseTo(5 - ticks * dt)
})
