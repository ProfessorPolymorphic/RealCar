import R from '@dimforge/rapier3d-compat'
import { beforeAll, expect, test } from 'vitest'
import { idle } from '../src/sim/drive.ts'
import { dt, wheels, type Setup } from '../src/sim/spec.ts'
import { Grounds } from '../src/sim/world.ts'

beforeAll(async () => {
  await R.init()
})

function rolling(setup: Setup) {
  const g = new Grounds(setup)
  const car = g.cars[0]
  car.body.setTranslation({ x: 100, y: 0.62, z: 0 }, true)
  for (let i = 0; i < 180; i++) g.step([idle])
  car.body.setLinvel({ x: 0, y: 0, z: -15 }, true)
  return g
}

test.each(['A', 'B', 'C', 'D'] as const)(
  'steady load transfer follows the ground-level roll moment in %s',
  (setup) => {
    const g = rolling(setup)
    try {
      const car = g.cars[0]
      const track = wheels[1].x - wheels[0].x
      let measured = 0,
        predicted = 0,
        accel = 0,
        moment = 0
      for (let i = 0; i < 120; i++) {
        const q = car.body.rotation()
        const yaw = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.y * q.y + q.x * q.x))
        const center = car.body.worldCom()
        const v = car.body.linvel()
        g.step([{ ...idle, steer: 0.35 }])
        if (i < 60) continue
        const next = car.body.linvel()
        const lateral = ((next.x - v.x) * Math.cos(yaw) - (next.z - v.z) * Math.sin(yaw)) / dt
        const loads = car.snapshot().wheels
        const [fl, fr, rl, rr] = loads
        // A rolling body shifts the contact points sideways relative to its center of mass.
        // Use their actual lever arms for the stricter torque-balance check.
        for (const [j, wheel] of loads.entries()) {
          const point = car.controller.wheelContactPoint(j)!
          const arm = (center.x - point.x) * Math.cos(yaw) - (center.z - point.z) * Math.sin(yaw)
          moment += wheel.load * arm
        }
        measured += (fl.load + rl.load - fr.load - rr.load) / 2
        predicted += (car.spec.mass * lateral * center.y) / track
        accel += lateral
      }
      console.log({
        setup,
        acceleration: accel / 60,
        measured: measured / 60,
        predicted: predicted / 60,
        ratio: measured / predicted,
        momentRatio: moment / (predicted * track),
      })
      expect(accel / 60).toBeGreaterThan(4)
      expect(moment / (predicted * track)).toBeCloseTo(1, 1)
      expect(measured / predicted).toBeGreaterThan(0.85)
      expect(measured / predicted).toBeLessThan(1.15)
    } finally {
      g.free()
    }
  },
)

test('handbrake force respects the rear axle load', () => {
  const g = rolling('A')
  try {
    const car = g.cars[0]
    let force = 0,
      load = 0
    for (let i = 0; i < 60; i++) {
      const speed = -car.body.linvel().z
      g.step([{ ...idle, handbrake: true }])
      if (i < 30) continue
      // Subtract aerodynamic drag and rolling resistance on the two front wheels.
      force += ((speed + car.body.linvel().z) * car.spec.mass) / dt - 0.47 * speed ** 2 - 110
      const [, , rl, rr] = car.snapshot().wheels
      load += rl.load + rr.load
    }
    console.log({ brake: force / 30, normal: load / 30, grip: force / load })
    expect(force / load).toBeCloseTo(1.25, 1)
  } finally {
    g.free()
  }
})

test.each(['throttle', 'brake'] as const)(
  'combined steering and %s stay inside each tire’s friction circle',
  (pedal) => {
    const g = rolling('A')
    try {
      const car = g.cars[0]
      let saturated = false
      for (let i = 0; i < 45; i++) {
        g.step([{ ...idle, steer: 0.8, [pedal]: 1 }])
        for (const [j, wheel] of car.snapshot().wheels.entries()) {
          const used = Math.hypot(wheel.forward, wheel.side)
          const limit = 1.25 * wheel.load
          expect(used).toBeLessThanOrEqual(limit + 1e-6)
          if (Math.abs(wheel.side) > 100 && Math.abs(wheel.forward) > 100 && used >= limit - 1e-6)
            saturated = true
          expect(car.controller.wheelForwardImpulse(j)).toBeCloseTo(0)
          expect(car.controller.wheelSideImpulse(j)).toBeCloseTo(0)
        }
      }
      expect(saturated).toBe(true)
    } finally {
      g.free()
    }
  },
)

test('a lifted driven wheel cannot supply grip', () => {
  const g = rolling('A')
  try {
    const car = g.cars[0]
    car.controller.setWheelChassisConnectionPointCs(2, { ...wheels[2], y: 2 })
    g.step([{ ...idle, throttle: 1, steer: 0.5 }])
    const [, , left, right] = car.snapshot().wheels
    expect(left).toMatchObject({ contact: false, load: 0, side: 0, forward: 0 })
    expect(right.forward).toBeGreaterThan(0)
  } finally {
    g.free()
  }
})
