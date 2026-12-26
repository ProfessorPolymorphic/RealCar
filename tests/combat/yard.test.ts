import R from '@dimforge/rapier3d-compat'
import { beforeAll, expect, test } from 'vitest'
import { Pursuit, sight } from '../../src/combat/pursuit.ts'
import { duration, halfYard, yard, type Build } from '../../src/combat/yard.ts'
import { toWorld } from '../../src/combat/math.ts'
import type { Match } from '../../src/combat/match.ts'
import { idle } from '../../src/sim/drive.ts'

beforeAll(async () => {
  await R.init()
})

function run(match: Match, fire = false) {
  const bot = new Pursuit()
  const hits = [0, 0]
  while (!match.duel.result && match.duel.tick < 900) {
    const [player, rival] = match.poses()
    const aim = toWorld(player.rotation, { x: 0.157, y: 0, z: -1 })
    const crew = bot.drive(match.grounds, rival, player)
    const { reports } = match.step([{ drive: idle, gun: { aim, fire } }, crew])
    for (const report of reports) hits[report.target]++
  }
  return { hits, ...match.duel.snapshot() }
}

test.each([
  ['Bruiser', 1750, 110, 42, 558],
  ['Flanker', 1500, 50, 30, 448],
] as const)('pursuit and front armor on a parked %s', (name: Build, mass, front, hits, ticks) => {
  const { match } = yard(name, false)
  try {
    expect(match.grounds.cars[0].body.mass()).toBeCloseTo(mass)
    expect(match.duel.snapshot().cars[0].armor.front).toBe(front)
    const result = run(match)
    expect(result.result).toEqual({ winner: 1, reason: 'knockout' })
    expect(result.hits).toEqual([hits, 0])
    expect(result.tick).toBe(ticks)
    expect(result.cars[0].armor).toEqual({ front: 0, rear: 20, left: 35, right: 35 })
    expect(match.poses()[1].position.z).toBeGreaterThan(5)
  } finally {
    match.free()
  }
})

test('a manually aimed pivot wins and repeats after a clean rematch', () => {
  const { match } = yard('Bruiser', true)
  try {
    const initial = match.poses()
    const result = run(match, true)
    expect(result.result).toEqual({ winner: 0, reason: 'knockout' })
    expect(result.hits[1]).toBe(30)
    match.rematch()
    expect(match.duel.remaining).toBe(duration)
    expect(match.poses()).toEqual(initial)
    expect(run(match, true)).toEqual(result)
  } finally {
    match.free()
  }
})

test('an obstruction cuts sight and fire, and the driver only backs up with clearance', () => {
  const { match } = yard('Flanker', false)
  try {
    const grounds = match.grounds
    const [player, rival] = match.poses()
    const see = () => sight(grounds, rival.position, player.position)
    expect(see()).not.toBeNull()
    grounds.world.createCollider(R.ColliderDesc.cuboid(8, 2, 0.5))
    grounds.step([idle, idle])
    expect(see()).toBeNull()
    const bot = new Pursuit()
    const ahead = toWorld(rival.rotation, { x: 0, y: 0, z: -25 })
    const repeat = (visible: typeof ahead | null, clear: boolean, ticks: number) => {
      let cmd
      for (let i = 0; i < ticks; i++) cmd = bot.update(rival, visible, clear)
      return cmd!
    }
    expect(repeat(ahead, false, 40).gun.fire).toBe(true)
    expect(repeat(null, false, 90).gun).toEqual({ aim: null, fire: false })
    expect(repeat(null, false, 10).drive.brake).toBe(0)
    expect(repeat(null, true, 10).drive.brake).toBeGreaterThan(0)
    expect(repeat(null, false, 10).drive.brake).toBe(0)
  } finally {
    match.free()
  }
})

test('the front load pitches the parked gun down into the pavement before the far wall', () => {
  const { match } = yard('Bruiser', false)
  try {
    const { impacts } = match.step([
      { drive: idle, gun: { aim: null, fire: true } },
      { drive: idle, gun: { aim: null, fire: false } },
    ])
    expect(impacts[0].point.y).toBeCloseTo(0, 4)
    expect(impacts[0].point.z).toBeCloseTo(-20.87, 1)
  } finally {
    match.free()
  }
})

test('the open lane replaces the test course and stops shots and cars at the yard wall', () => {
  const { match } = yard('Flanker', false)
  try {
    const parked = { drive: idle, gun: { aim: null, fire: false } }
    const { impacts } = match.step([{ ...parked, gun: { aim: null, fire: true } }, parked])
    expect(impacts[0].struck).toBe('scenery')
    expect(impacts[0].point.z).toBeCloseTo(-halfYard, 3)
    const forward = { ...parked, drive: { ...idle, throttle: 1 } }
    let closest = Infinity
    for (let t = 0; t < 360; t++) {
      match.step([forward, parked])
      closest = Math.min(closest, match.poses()[0].position.z)
    }
    expect(closest).toBeLessThan(-40)
    expect(closest).toBeGreaterThan(-halfYard)
  } finally {
    match.free()
  }
})
