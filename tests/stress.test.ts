import R from '@dimforge/rapier3d-compat'
import { beforeAll, expect, test } from 'vitest'
import { idle } from '../src/sim/drive.ts'
import { wheels } from '../src/sim/spec.ts'
import { Grounds } from '../src/sim/world.ts'

beforeAll(async () => {
  await R.init()
})

const cases = ['slope', 'turn', 'braking', 'bumps', 'side', 'lost', 'barrier'] as const

test.each(cases)('stock wheel probe — %s', (scenario) => {
  const g = new Grounds('A')
  try {
    const car = g.cars[0],
      body = car.body
    const start = { x: 0, y: 0.62, z: -44 }
    if (scenario === 'slope') {
      const pitch = (5 * Math.PI) / 180
      const q = { x: Math.sin(pitch / 2), y: 0, z: 0, w: Math.cos(pitch / 2) }
      g.world.createCollider(R.ColliderDesc.cuboid(4, 0.2, 12).setTranslation(0, 2.8, -44).setRotation(q))
      start.y += 3
      body.setRotation(q, true)
    }
    if (scenario === 'bumps') {
      start.x = -18
      start.z = -19
    }
    if (scenario === 'barrier') start.z = -385
    body.setTranslation(start, true)
    for (let i = 0; i < 180; i++) g.step([{ ...idle, handbrake: true }])
    const initial = body.translation()
    if (scenario === 'side')
      body.applyImpulseAtPoint({ x: 5900, y: 0, z: 0 }, { ...initial, z: initial.z - 1 }, true)
    else if (scenario === 'lost') car.controller.setWheelChassisConnectionPointCs(0, { ...wheels[0], y: 2 })
    if (['turn', 'braking', 'bumps', 'lost', 'barrier'].includes(scenario)) {
      const speed = scenario === 'turn' ? 5 : scenario === 'barrier' ? 50 / 3.6 : 12
      body.setLinvel({ x: 0, y: 0, z: -speed }, true)
    }
    let peakLoad = 0,
      peakSlip = 0,
      minContacts = 4,
      peakDelta = 0
    for (let i = 0; i < 180; i++) {
      const before = body.linvel()
      g.step([
        {
          ...idle,
          handbrake: scenario === 'slope',
          steer: scenario === 'turn' ? 0.6 : scenario === 'braking' ? 0.43 : 0,
          brake: scenario === 'braking' && i > 20 && car.speed > 0.3 ? 1 : 0,
        },
      ])
      const p = car.snapshot(),
        v = body.linvel()
      minContacts = Math.min(minContacts, p.wheels.filter((w) => w.contact).length)
      peakLoad = Math.max(peakLoad, ...p.wheels.map((w) => w.load))
      peakSlip = Math.max(peakSlip, ...p.wheels.map((w) => Math.abs(w.slip)))
      peakDelta = Math.max(peakDelta, Math.hypot(before.x - v.x, before.y - v.y, before.z - v.z))
      expect(Number.isFinite(p.speed + p.position.y + peakLoad + peakSlip + peakDelta)).toBe(true)
    }
    const end = body.translation()
    const dx = end.x - initial.x,
      dz = end.z - initial.z
    console.log(scenario, { dx, dz, minContacts, peakLoad, peakSlip, peakDelta, speed: car.speed })
    expect(end.y).toBeGreaterThan(0.2)
    switch (scenario) {
      case 'slope':
        expect(Math.abs(dz)).toBeLessThan(0.15)
        break
      case 'turn':
        expect(dx).toBeGreaterThan(3)
        break
      case 'braking':
        expect(Math.abs(car.speed)).toBeLessThan(0.5)
        break
      case 'bumps':
        expect(peakLoad).toBeGreaterThan(5000)
        expect(dz).toBeLessThan(-30)
        break
      case 'side':
        expect(dx).toBeGreaterThan(0.1)
        break
      case 'lost':
        expect(minContacts).toBeLessThan(4)
        break
      case 'barrier':
        expect(end.z).toBeGreaterThan(-386)
        expect(peakDelta).toBeGreaterThan(12)
        break
    }
  } finally {
    g.free()
  }
})
