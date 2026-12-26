import R from '@dimforge/rapier3d-compat'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { crippledMobility, placeholderProtection, type Protection } from '../../src/combat/damage.ts'
import type { Loadout, Pair, Side } from '../../src/combat/duel.ts'
import { castShot, Match, range, type CrewCommand, type Start } from '../../src/combat/match.ts'
import { toBody, type Vec3 } from '../../src/combat/math.ts'
import { fixedBracket, limitedPivot, placeholderGun, Weapon } from '../../src/combat/weapon.ts'
import { Drive, idle, type DriverCommand } from '../../src/sim/drive.ts'
import { Grounds } from '../../src/sim/world.ts'
import { degrees, vec } from './arena.ts'

beforeAll(async () => {
  await R.init()
})

const open: (() => void)[] = []
afterEach(() => open.splice(0).forEach((free) => free()))

const nose = vec(0, 0.1, -1.5)
const bare: Protection = { armor: { front: 0, rear: 0, left: 0, right: 0 }, integrity: 100 }
const car = (position: Vec3 = nose, damage = 1, protection = bare): Loadout => ({
  mount: fixedBracket(position),
  gun: { ...placeholderGun, damage },
  protection,
})
const crew = (drive: Partial<DriverCommand> = {}, fire = false): CrewCommand => ({
  drive: { ...idle, ...drive },
  gun: { aim: null, fire },
})
const parked = crew()
const shooting = crew({}, true)

/** Two cars on open pavement clear of the course, 20 m apart unless told otherwise. */
const shooter: Start = { x: 100, z: 100, heading: 0 }
const facing = (heading: number, z = 80): Pair<Start> => [shooter, { x: 100, z, heading }]
function settled(starts: Pair<Start>, loadouts: Pair<Loadout> = [car(), car()]) {
  const match = new Match(loadouts, starts, 60)
  open.push(() => match.free())
  for (let i = 0; i < 120; i++) match.step([parked, parked])
  return match
}

describe('shots in the physics world', () => {
  it.each([
    [180, 'front'], [0, 'rear'], [90, 'left'], [-90, 'right'],
  ] as const)('strike a target turned %d degrees on its %s', (heading, face) => {
    const { impacts, reports } = settled(facing(degrees(heading))).step([shooting, parked])
    expect(impacts[0].struck).toBe('car')
    expect(reports).toMatchObject([{ target: 1, face, dealt: 1 }])
  })

  it('meet a moving car where it is on this tick', () => {
    const match = settled(facing(0, 85))
    let hits = 0
    for (let i = 0; i < 180; i++) {
      const { impacts } = match.step([shooting, crew({ throttle: 1 })])
      const [, target] = match.poses()
      for (const { struck, point } of impacts) {
        if (struck !== 'car') continue
        const p = target.position
        // One tick of lag would put this out by 0.3 m at the final speed.
        const local = toBody(target.rotation, vec(point.x - p.x, point.y - p.y, point.z - p.z))
        expect(local.z).toBeCloseTo(2.26, 3)
        hits++
      }
    }
    expect(match.grounds.cars[1].speed).toBeGreaterThan(18)
    expect(hits).toBeGreaterThan(20)
  })

  it('leave a moving car from where its muzzle is on this tick', () => {
    const match = settled(facing(0, 0))
    let shots = 0
    for (let i = 0; i < 120; i++) {
      const { impacts } = match.step([crew({ throttle: 1 }, true), parked])
      const [{ position: p, rotation }] = match.poses()
      for (const { origin } of impacts.map(({ shot }) => shot)) {
        const local = toBody(rotation, vec(origin.x - p.x, origin.y - p.y, origin.z - p.z))
        expect(local.y).toBeCloseTo(0.1, 3)
        expect(local.z).toBeCloseTo(-2.4, 3)
        shots++
      }
    }
    expect(match.grounds.cars[0].speed).toBeGreaterThan(12)
    expect(shots).toBe(16)
  })

  it('leave a muzzle inside the hull without striking their own car', () => {
    const { impacts } = settled(facing(0), [car(vec(0, 0.1, 0)), car()]).step([shooting, parked])
    expect(impacts[0].struck).toBe('car')
  })

  it('strike a car touching the muzzle', () => {
    // The barrel tip is 0.14 m past the nose, so it starts inside the other bumper.
    const { reports } = settled(facing(Math.PI, 100 - 4.6)).step([shooting, parked])
    expect(reports).toMatchObject([{ target: 1, face: 'front' }])
  })

  it.each([-1.2, -1.5])('strike the side a barrel pokes through, mounted at z = %d', (z) => {
    // Parked side by side with 13 cm between them and the gun angled 30 degrees right.
    const loadout: Loadout = { ...car(), mount: fixedBracket(vec(0.9, 0.1, z), degrees(30)) }
    const beside: Pair<Start> = [shooter, { x: 102.05, z: 100, heading: 0 }]
    const { impacts, reports } = settled(beside, [loadout, car()]).step([shooting, parked])
    expect(reports).toMatchObject([{ target: 1, face: 'left' }])
    expect(impacts[0].point.x).toBeCloseTo(101.09, 2)
  })

  it('stop at a barrier even when the muzzle reaches past it', () => {
    const across: Pair<Start> = [
      { x: 4.4, z: -6, heading: degrees(-90) }, { x: 14, z: -6, heading: degrees(-90) },
    ]
    const { impacts, reports } = settled(across, [car(vec(0, 0.1, -2.2)), car()]).step([shooting, parked])
    expect(impacts[0].shot.origin.x).toBeGreaterThan(7.275)
    expect(impacts[0]).toMatchObject({ struck: 'scenery', point: { x: expect.closeTo(6.725, 2) } })
    expect(reports).toHaveLength(0)
  })

  it('stop at a barrier and clear it from a higher mount', () => {
    // The lane barrier at x = 7 is 0.85 m tall.
    const across: Pair<Start> = [
      { x: 3, z: -6, heading: degrees(-90) }, { x: 14, z: -6, heading: degrees(-90) },
    ]
    const blocked = settled(across).step([shooting, parked])
    expect(blocked.impacts[0]).toMatchObject({ struck: 'scenery', point: { x: expect.closeTo(6.725, 2) } })
    expect(blocked.reports).toHaveLength(0)
    const over = settled(across, [car(vec(0, 0.7, 0)), car()]).step([shooting, parked])
    expect(over.reports).toMatchObject([{ face: 'rear' }])
  })

  it('end at maximum range when nothing is in the way', () => {
    const { grounds } = settled(facing(0))
    const shot = { id: 0, shooter: 0, origin: vec(100, 2, 100), direction: vec(0, 1, 0), barrel: 1 } as const
    expect(castShot(grounds, shot)).toEqual({ impact: { shot, point: vec(100, 2 + range, 100), struck: null }, hit: null })
  })
})

describe('match setup and tick', () => {
  it('fires and resolves against the poses from this tick', () => {
    const match = settled(facing(0, 85))
    const fire = vi.spyOn(match.duel, 'fire')
    const resolve = vi.spyOn(match.duel, 'resolve')
    for (let i = 0; i < 60; i++) {
      match.step([shooting, crew({ throttle: 1, steer: 1 })])
      expect(fire.mock.lastCall![1]).toEqual(match.poses())
      expect(resolve.mock.lastCall![1]).toEqual(match.poses())
    }
  })

  it.each([{ x: NaN }, { z: Infinity }, { heading: NaN }])('rejects a start with %o', (bad) => {
    expect(() => new Match([car(), car()], [shooter, { ...shooter, ...bad }], 60)).toThrow(RangeError)
  })
})

describe('mobility', () => {
  function single() {
    const grounds = new Grounds('A')
    open.push(() => grounds.free())
    for (let i = 0; i < 120; i++) grounds.step([idle])
    return grounds
  }
  /** Ticks until the condition holds. Fails instead of hanging if it never does. */
  function until(done: () => boolean, step: () => void, most: number) {
    let ticks = 0
    while (!done()) {
      if (++ticks > most) throw new Error(`Not reached within ${most} ticks`)
      step()
    }
    return ticks
  }
  const full: DriverCommand = { ...idle, throttle: 1 }

  it('slows a crippled car and leaves a healthy one unchanged', () => {
    const launch = (power?: number) => {
      const grounds = single()
      const ticks = until(() => grounds.cars[0].speed >= 50 / 3.6,
        () => grounds.step([full], power === undefined ? [] : [power]), 600)
      return ticks / 60
    }
    const stock = launch()
    expect(launch(1)).toBe(stock)
    expect(stock).toBeCloseTo(2.02, 1)
    expect(launch(crippledMobility)).toBeCloseTo(3.4, 1)
  })

  it('still shifts up when crippled', () => {
    const grounds = single()
    until(() => grounds.cars[0].drive.gear === 2, () => grounds.step([full], [crippledMobility]), 600)
  })

  it('lets a wreck coast to rest even with the throttle held', () => {
    const roll = (throttle: number) => {
      const grounds = single()
      const [wreck] = grounds.cars
      until(() => wreck.speed >= 15, () => grounds.step([full]), 600)
      const ticks = until(() => wreck.speed < 0.01, () => grounds.step([{ ...idle, throttle }], [0]), 4000)
      expect(wreck.drive.torque).toBe(0)
      return ticks
    }
    expect(roll(1)).toBe(roll(0))
  })

  it('scales reverse drive but not the brakes', () => {
    const reversing = (power: number, command: Partial<DriverCommand>) => {
      const drive = new Drive()
      for (let i = 0; i < 30; i++) drive.update({ ...idle, brake: 1 }, 0)
      expect(drive.gear).toBe(-1)
      return drive.update({ ...idle, ...command }, -5, power)
    }
    const back = (power: number) => reversing(power, { brake: 1 }).force
    expect(back(1)).toBeLessThan(-5000)
    expect(back(crippledMobility)).toBeCloseTo(back(1) * crippledMobility, 6)
    expect(back(0)).toBeCloseTo(0, 9)
    for (const power of [0, crippledMobility, 1]) {
      expect(reversing(power, { throttle: 1, handbrake: true })).toMatchObject({ pedal: 1, handbrake: true })
    }
  })

  it.each([[2, 1], [-1, 0], [NaN, 0]])('treats a power of %d as %d', (given, used) => {
    const force = (power: number) => new Drive().update(full, 5, power).force
    expect(force(given)).toBe(force(used))
  })

  it('tilts a fixed gun as the body pitches', () => {
    // The probe behind the table in weapons-and-targeting.md: settle for 2 s, full throttle
    // for 2.5 s, then full braking down to 1 m/s and release. Sampled every tick after settling.
    const grounds = single()
    const gun = new Weapon(fixedBracket(nose), placeholderGun)
    const tilt: number[] = []
    for (let i = 0; i < 300; i++) {
      grounds.step([i < 150 ? full : { ...idle, brake: grounds.cars[0].speed > 1 ? 1 : 0 }])
      tilt.push((Math.asin(gun.muzzle(grounds.cars[0].snapshot()).direction.y) * 180) / Math.PI)
    }
    expect(Math.min(...tilt)).toBeCloseTo(-2.16, 1)
    expect(Math.max(...tilt)).toBeCloseTo(0.91, 1)
  })

  it('reaches the drivetrain from damage taken in the match', () => {
    const match = settled(facing(0), [car(nose, 60), car()])
    const torque = () => match.grounds.cars[1].drive.torque
    const go = crew({ throttle: 1 })
    match.step([parked, go])
    const healthy = torque()
    match.step([shooting, go])
    expect(match.duel.mobility(1)).toBe(crippledMobility)
    match.step([parked, go])
    expect(torque() / healthy).toBeCloseTo(crippledMobility, 1)
    until(() => match.duel.result !== null, () => match.step([shooting, go]), 60)
    match.step([parked, go])
    expect(torque()).toBe(0)
  })
})

describe('driven match', () => {
  const loadout: Loadout = {
    mount: limitedPivot(nose), gun: { ...placeholderGun, damage: 7 }, protection: placeholderProtection,
  }
  /** Circle and shoot. A scripted driver for repeatable tests, not the v0.2 opponent. */
  function plan(match: Match, me: Side): CrewCommand {
    const poses = match.poses()
    const from = poses[me], to = poses[me === 0 ? 1 : 0].position
    const aim = vec(to.x - from.position.x, 0, to.z - from.position.z)
    const local = toBody(from.rotation, aim)
    const bearing = Math.atan2(local.x, -local.z)
    const orbit = Math.hypot(local.x, local.z) < 14 ? 1.2 : 0
    return {
      drive: { ...idle, steer: bearing * 2 + orbit, throttle: from.speed > (me === 0 ? 10 : 7) ? 0 : 0.7 },
      gun: { aim, fire: Math.abs(bearing) < 0.3 },
    }
  }
  function play(match: Match) {
    const log: unknown[] = []
    let hits = 0, crippled = 0
    while (!match.duel.result) {
      const { reports } = match.step([plan(match, 0), plan(match, 1)])
      hits += reports.length
      if (match.duel.mobility(1) === crippledMobility) crippled++
      // Shot ids keep counting across a rematch.
      log.push(reports.map(({ shot: _, ...report }) => report), match.duel.snapshot(), match.poses())
    }
    return { log, hits, crippled }
  }

  it('replays identically in a new match and in a rematch, with damage affecting the drive', () => {
    const starts = facing(degrees(90), 60)
    const make = () => {
      const match = new Match([loadout, loadout], starts, 60)
      open.push(() => match.free())
      return match
    }
    const first = make()
    const original = play(first)
    expect(original.hits).toBeGreaterThan(20)
    expect(original.crippled).toBeGreaterThan(600)
    expect(play(make()).log).toEqual(original.log)
    first.rematch()
    expect(play(first).log).toEqual(original.log)
  }, 30000)
})
