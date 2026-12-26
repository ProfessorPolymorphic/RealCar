import { describe, expect, it } from 'vitest'
import { crippledMobility, faceHit, placeholderProtection, type Protection } from '../../src/combat/damage.ts'
import { Duel, type Hit, type Loadout, type Pair } from '../../src/combat/duel.ts'
import type { Pose } from '../../src/combat/math.ts'
import { fixedBracket, limitedPivot, placeholderGun, type GunnerCommand } from '../../src/combat/weapon.ts'
import { at, castAtBox, castShots, degrees, level, pitch, vec, yaw } from './arena.ts'

const mount = fixedBracket(vec(0, 0.3, -0.5))
const bare: Protection = { armor: { front: 0, rear: 0, left: 0, right: 0 }, integrity: 100 }
const car = (protection: Protection, damage = 10): Loadout =>
  ({ mount, gun: { ...placeholderGun, damage }, protection })
const shoot: GunnerCommand = { aim: null, fire: true }
const wait: GunnerCommand = { aim: null, fire: false }
/** Nose to nose, 20 m apart. */
const facing: Pair<Pose> = [at(0, 0.6, 0), at(0, 0.6, -20, yaw(Math.PI))]

function step(duel: Duel, commands: Pair<GunnerCommand>, poses = facing) {
  return duel.resolve(castShots(duel.fire(commands, poses), poses), poses)
}
/** Tick until the next round lands. */
function land(duel: Duel, commands: Pair<GunnerCommand>, poses = facing) {
  for (let i = 0; i < 60; i++) {
    const reports = step(duel, commands, poses)
    if (reports.length) return reports
  }
  throw new Error('No hit within a second')
}

describe('armor faces', () => {
  const diagonal = vec(-Math.SQRT1_2, 0, Math.SQRT1_2)

  it('separates hits a few centimeters either side of a corner', () => {
    const target = at(0, 0, 0)
    const aimAt = (x: number, z: number) => {
      const normal = castAtBox(vec(x - diagonal.x * 10, 0, z - diagonal.z * 10), diagonal, target)
      return faceHit(level, normal!, diagonal)
    }
    expect(aimAt(0.94, -2.26)).toBe('front')
    expect(aimAt(0.96, -2.24)).toBe('right')
  })

  it.each([
    [0, 'front'], [90, 'right'], [180, 'rear'], [-90, 'left'],
  ] as const)('turns with the car: nose %d degrees left of the shooter shows %s', (angle, face) => {
    const target = at(0, 0, 0, yaw(degrees(angle)))
    const direction = vec(0, 0, 1)
    expect(faceHit(target.rotation, castAtBox(vec(0, 0, -10), direction, target)!, direction)).toBe(face)
  })

  it('counts roof hits and missing normals against the side facing the shooter', () => {
    const fromRight = vec(-0.9, -0.3, 0.1)
    expect(faceHit(level, vec(0, 1, 0), fromRight)).toBe('right')
    expect(faceHit(level, vec(0, 0, 0), fromRight)).toBe('right')
  })
})

describe('damage', () => {
  it('spends the struck side first and carries the remainder through once', () => {
    const duel = new Duel([car(bare, 25), car({ ...bare, armor: { ...bare.armor, front: 30 } })], 60)
    expect(land(duel, [shoot, wait])[0]).toMatchObject({ target: 1, face: 'front', absorbed: 25, dealt: 0 })
    expect(land(duel, [shoot, wait])[0]).toMatchObject({ target: 1, face: 'front', absorbed: 5, dealt: 20 })
  })

  it('leaves the other sides intact', () => {
    const duel = new Duel([car(bare), car(placeholderProtection)], 60)
    const flank: Pair<Pose> = [at(0, 0.6, 0), at(0, 0.6, -20, yaw(degrees(90)))]
    expect(land(duel, [shoot, wait], flank)[0].face).toBe('left')
    expect(duel.snapshot().cars[1].armor).toEqual({ ...placeholderProtection.armor, left: 30 })
  })

  it('cripples mobility below half integrity', () => {
    const duel = new Duel([car(bare, 30), car(bare)], 60)
    land(duel, [shoot, wait])
    expect(duel.mobility(1)).toBe(1)
    land(duel, [shoot, wait])
    expect(duel.mobility(1)).toBe(crippledMobility)
    expect(duel.mobility(0)).toBe(1)
  })

  it('applies a shot once despite duplicate, repeated and unknown reports', () => {
    const duel = new Duel([car(bare), car(bare)], 60)
    const [hit] = castShots(duel.fire([shoot, wait], facing), facing)
    expect(duel.resolve([hit, hit, { ...hit, shot: 99 }], facing)).toHaveLength(1)
    expect(duel.resolve([hit], facing)).toHaveLength(0)
    expect(duel.snapshot().cars[1].integrity).toBe(90)
  })

  it('misses when a ramp points a fixed gun over the target', () => {
    const duel = new Duel([car(bare), car(bare)], 60)
    const ramp: Pair<Pose> = [at(0, 0.6, 0, pitch(degrees(15))), facing[1]]
    for (let i = 0; i < 60; i++) expect(step(duel, [shoot, wait], ramp)).toHaveLength(0)
  })
})

describe('match', () => {
  it('awards a knockout, then ignores further fire', () => {
    const duel = new Duel([car(bare, 100), car(bare)], 60)
    land(duel, [shoot, wait])
    expect(duel.result).toEqual({ winner: 0, reason: 'knockout' })
    expect(duel.mobility(1)).toBe(0)
    const over = duel.snapshot()
    for (let i = 0; i < 60; i++) step(duel, [shoot, shoot])
    expect(duel.snapshot()).toEqual(over)
  })

  it.each([
    ['as cast', (hits: Hit[]) => hits], ['reversed', (hits: Hit[]) => hits.toReversed()],
  ])('draws a simultaneous knockout with hits %s', (_, order) => {
    const duel = new Duel([car(bare, 100), car(bare, 100)], 60)
    const hits = castShots(duel.fire([shoot, shoot], facing), facing)
    expect(hits).toHaveLength(2)
    duel.resolve(order(hits), facing)
    expect(duel.result).toEqual({ winner: null, reason: 'knockout' })
  })

  it('draws on the last tick of the clock and not before', () => {
    const duel = new Duel([car(bare), car(bare)], 2)
    for (let i = 0; i < 119; i++) step(duel, [wait, wait])
    expect(duel.result).toBeNull()
    step(duel, [wait, wait])
    expect(duel.result).toEqual({ winner: null, reason: 'time' })
    expect(duel.remaining).toBe(0)
  })

  it('counts a knockout landed on the final tick', () => {
    const duel = new Duel([car(bare, 100), car(bare)], 1)
    for (let i = 0; i < 59; i++) step(duel, [wait, wait])
    step(duel, [shoot, wait])
    expect(duel.result).toEqual({ winner: 0, reason: 'knockout' })
  })

  it('rematches from the original loadouts and rejects hits from the last match', () => {
    const loadouts: Pair<Loadout> = [car(bare, 60), { ...car(placeholderProtection), mount: limitedPivot(mount.position) }]
    const duel = new Duel(loadouts, 60)
    const fresh = duel.snapshot()
    while (!duel.result) step(duel, [shoot, { aim: vec(1, 0, 0), fire: true }])
    expect(duel.snapshot().cars[1].offset).not.toBe(0)
    duel.rematch()
    expect(duel.snapshot()).toEqual(fresh)

    const stale = castShots(duel.fire([shoot, wait], facing), facing)
    duel.rematch()
    expect(duel.resolve(stale, facing)).toHaveLength(0)
    expect(duel.fire([shoot, wait], facing)[0].id).toBe(0)
  })
})

describe('replay', () => {
  /** A weaving pass driven only by the tick index. */
  const scenario = (tick: number) => {
    const t = tick / 60
    const poses: Pair<Pose> = [
      at(Math.sin(t) * 2, 0.6, 0, yaw(Math.sin(t * 1.7) * 0.15)),
      at(Math.cos(t * 0.8) * 3, 0.6, -20, yaw(Math.PI + Math.sin(t * 0.9) * 1.2)),
    ]
    const aim = vec(poses[1].position.x - poses[0].position.x, 0, -20)
    const commands: Pair<GunnerCommand> = [
      { aim, fire: tick % 90 < 60 }, { aim: vec(-aim.x, 0, 20), fire: tick % 70 < 40 },
    ]
    return { poses, commands }
  }
  const run = (duel: Duel) => {
    const log: unknown[] = []
    for (let tick = 0; !duel.result; tick++) {
      const { poses, commands } = scenario(tick)
      log.push(step(duel, commands, poses), duel.snapshot())
    }
    return log
  }

  it('reproduces every hit and state from the same commands, in a new match or a rematch', () => {
    const loadout: Loadout = { ...car(placeholderProtection), mount: limitedPivot(mount.position) }
    const first = new Duel([loadout, loadout], 60)
    const log = run(first)
    expect(log.flat().length).toBeGreaterThan(log.length / 2)
    expect(first.result).toMatchObject({ reason: 'knockout' })
    expect(run(new Duel([loadout, loadout], 60))).toEqual(log)
    first.rematch()
    expect(run(first)).toEqual(log)
  })
})
