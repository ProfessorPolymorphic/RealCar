import R from '@dimforge/rapier3d-compat'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { Loadout, Pair, Side } from '../../src/combat/duel.ts'
import { Match, type CrewCommand, type Start } from '../../src/combat/match.ts'
import { toWorld, type Quat } from '../../src/combat/math.ts'
import {
  findRecoverySpot,
  isNearlyStill,
  isTipped,
  recoveryAngularSpeed,
  recoveryHeight,
  recoveryLinearSpeed,
  recoveryReach,
  recoverySeconds,
  recoveryTicks,
  recoveryTilt,
  RecoveryTracker,
  spotsOverlap,
  uprightHeading,
  yawQuat,
} from '../../src/combat/recovery.ts'
import { fixedBracket, placeholderGun } from '../../src/combat/weapon.ts'
import { halfYard, yard } from '../../src/combat/yard.ts'
import { recoveryMessage } from '../../src/duel-screen.ts'
import { idle, type DriverCommand } from '../../src/sim/drive.ts'
import { degrees, level, pitch, roll, vec, yaw } from './arena.ts'

beforeAll(async () => {
  await R.init()
})

const open: (() => void)[] = []
afterEach(() => open.splice(0).forEach((free) => free()))

const mulQuat = (a: Quat, b: Quat): Quat => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
})

const crew = (drive: Partial<DriverCommand> = {}, fire = false): CrewCommand => ({
  drive: { ...idle, ...drive },
  gun: { aim: null, fire },
})
const parked = crew()
const shooting = crew({}, true)

const loadout = (damage = 5, frontArmor = 30, integrity = 100): Loadout => ({
  mount: fixedBracket(vec(0, 0.12, -2.17)),
  gun: { ...placeholderGun, damage },
  protection: { armor: { front: frontArmor, rear: 20, left: 35, right: 35 }, integrity },
})

const openStarts: Pair<Start> = [
  { x: 100, z: 100, heading: 0 },
  { x: 120, z: 100, heading: Math.PI },
]

function makeMatch(starts = openStarts, loadouts: Pair<Loadout> = [loadout(), loadout()], seconds = 60) {
  const match = new Match(loadouts, starts, seconds)
  open.push(() => match.free())
  return match
}

/** Place a car tipped onto its roof or side at rest so the countdown begins on the very next tick. */
function tipCar(match: Match, side: Side, rollAngle: number, heading = 0, x?: number, z?: number) {
  const { body } = match.grounds.cars[side]
  const pos = body.translation()
  const y = Math.abs(Math.cos(rollAngle)) > 0.5 ? 0.76 : 0.96
  body.setTranslation({ x: x ?? pos.x, y, z: z ?? pos.z }, true)
  body.setRotation(mulQuat(yaw(heading), roll(rollAngle)), true)
  body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  body.setAngvel({ x: 0, y: 0, z: 0 }, true)
  body.resetForces(true)
  body.resetTorques(true)
}

const angleDiff = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

describe('rollover recovery predicates and pure tracker', () => {
  it('uses named placeholder constants matching 3 seconds at 60 Hz', () => {
    expect(recoverySeconds).toBe(3)
    expect(recoveryTicks).toBe(180)
    expect(recoveryTilt).toBeCloseTo(Math.PI / 3, 6)
    expect(recoveryLinearSpeed).toBeGreaterThan(0)
    expect(recoveryAngularSpeed).toBeGreaterThan(0)
  })

  it('distinguishes upright, tilted, moving and still cars', () => {
    expect(isTipped(level)).toBe(false)
    expect(isTipped(roll(degrees(50)))).toBe(false)
    expect(isTipped(roll(degrees(60)))).toBe(true)
    expect(isTipped(roll(degrees(90)))).toBe(true)
    expect(isTipped(roll(degrees(180)))).toBe(true)
    expect(isNearlyStill(vec(0, 0, 0), vec(0, 0, 0))).toBe(true)
    expect(isNearlyStill(vec(recoveryLinearSpeed + 0.05, 0, 0), vec(0, 0, 0))).toBe(false)
    expect(isNearlyStill(vec(0, 0, 0), vec(0, 0, recoveryAngularSpeed + 0.05))).toBe(false)
  })

  it('preserves heading across roll, roof and nose-vertical orientations', () => {
    for (const h of [0, 0.7, -1.2, Math.PI - 0.1]) {
      expect(angleDiff(uprightHeading(mulQuat(yaw(h), roll(Math.PI))), h)).toBeLessThan(1e-6)
      expect(angleDiff(uprightHeading(mulQuat(yaw(h), roll(Math.PI / 2))), h)).toBeLessThan(1e-6)
      expect(angleDiff(uprightHeading(mulQuat(yaw(h), pitch(Math.PI / 2))), h)).toBeLessThan(1e-6)
      // A settled car rests slightly past vertical, where its nose points backward.
      for (const past of [88, 90.5, 92]) {
        expect(angleDiff(uprightHeading(mulQuat(yaw(h), pitch(degrees(-past)))), h)).toBeLessThan(1e-6)
        expect(angleDiff(uprightHeading(mulQuat(yaw(h), pitch(degrees(past)))), h)).toBeLessThan(1e-6)
      }
    }
  })

  it('formats HUD countdown messages cleanly', () => {
    const tracker = new RecoveryTracker()
    const upright = { rotation: level, linearVelocity: vec(0, 0, 0), angularVelocity: vec(0, 0, 0), destroyed: false }
    const roof = { ...upright, rotation: roll(Math.PI) }
    expect(recoveryMessage(tracker.snapshot()[0])).toBe('')
    tracker.update([roof, upright], false)
    expect(recoveryMessage(tracker.snapshot()[0])).toBe('Righting in 3.0 s')
    for (let i = 1; i < recoveryTicks; i++) tracker.update([roof, upright], false)
    expect(recoveryMessage(tracker.snapshot()[0])).toBe('Waiting to right')
  })
})

describe('rollover recovery in Match', () => {
  it.each([
    ['roof', Math.PI, 0.65],
    ['side', Math.PI / 2, -1.05],
  ] as const)('recovers a car on its %s on tick 180, keeping heading and clearing motion', (_pose, rollAngle, heading) => {
    const match = makeMatch()
    tipCar(match, 0, rollAngle, heading)
    const before = match.grounds.cars[0].body.translation()

    for (let i = 1; i < recoveryTicks; i++) {
      const { recovered } = match.step([parked, parked])
      expect(recovered).toEqual([])
      expect(match.recovery()[0]).toMatchObject({ ticks: i, remainingTicks: recoveryTicks - i, active: true, blocked: false })
    }

    const { recovered } = match.step([parked, parked])
    expect(match.duel.tick).toBe(recoveryTicks)
    expect(recovered).toEqual([0])
    expect(match.recovery()[0]).toMatchObject({ ticks: 0, remainingTicks: 0, active: false, blocked: false })

    const body = match.grounds.cars[0].body
    const up = toWorld(body.rotation(), vec(0, 1, 0))
    expect(up.y).toBeCloseTo(1, 5)
    expect(angleDiff(uprightHeading(body.rotation()), heading)).toBeLessThan(1e-4)
    expect(body.translation().x).toBeCloseTo(before.x, 2)
    expect(body.translation().z).toBeCloseTo(before.z, 2)
    expect(body.translation().y).toBeCloseTo(recoveryHeight, 5)
    expect(body.linvel()).toEqual({ x: 0, y: 0, z: 0 })
    expect(body.angvel()).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('applies the same rule to side 1 (AI or second player)', () => {
    const { match } = yard('Bruiser', false)
    open.push(() => match.free())
    tipCar(match, 1, Math.PI, 0.4, -15, -15)
    for (let i = 1; i < recoveryTicks; i++) {
      expect(match.step([parked, parked]).recovered).toEqual([])
    }
    expect(match.step([parked, parked]).recovered).toEqual([1])
    expect(toWorld(match.grounds.cars[1].body.rotation(), vec(0, 1, 0)).y).toBeCloseTo(1, 5)
    expect(angleDiff(uprightHeading(match.grounds.cars[1].body.rotation()), 0.4)).toBeLessThan(1e-4)
  })

  it('does not repair armor or integrity when recovering', () => {
    const match = makeMatch(
      [
        { x: 100, z: 100, heading: 0 },
        { x: 100, z: 80, heading: Math.PI },
      ],
      [loadout(25, 30, 100), loadout(25, 30, 100)],
    )
    for (let i = 0; i < 60; i++) match.step([parked, parked])
    // Hit car 0 twice on its front (25 * 2 = 50 -> 30 armor gone, 20 hull damage).
    for (let i = 0; i < 16; i++) match.step([parked, shooting])
    const damaged = match.duel.snapshot().cars[0]
    expect(damaged.armor.front).toBe(0)
    expect(damaged.integrity).toBeLessThan(100)
    expect(damaged.integrity).toBeGreaterThan(0)

    tipCar(match, 0, Math.PI, 0, 100, 100)
    let recovered = false
    for (let i = 0; i < recoveryTicks + 5; i++) {
      if (match.step([parked, parked]).recovered.includes(0)) {
        recovered = true
        break
      }
    }
    expect(recovered).toBe(true)
    const after = match.duel.snapshot().cars[0]
    expect(after.armor).toEqual(damaged.armor)
    expect(after.integrity).toBe(damaged.integrity)
  })

  it('resets the timer when the car rights itself or starts moving again', () => {
    const match = makeMatch()
    tipCar(match, 0, Math.PI, 0)
    for (let i = 0; i < 90; i++) match.step([parked, parked])
    expect(match.recovery()[0].ticks).toBe(90)

    // Slide the car above the linear speed threshold for one tick; counter must reset.
    match.grounds.cars[0].body.setLinvel({ x: 3, y: 0, z: 0 }, true)
    match.step([parked, parked])
    expect(match.recovery()[0].ticks).toBe(0)
    expect(match.recovery()[0].active).toBe(false)

    // Stop it again on its roof and count 100 ticks, then right it manually.
    tipCar(match, 0, Math.PI, 0)
    for (let i = 0; i < 100; i++) match.step([parked, parked])
    expect(match.recovery()[0].ticks).toBe(100)
    match.grounds.cars[0].body.setTranslation({ x: 100, y: recoveryHeight, z: 100 }, true)
    match.grounds.cars[0].body.setRotation(yawQuat(0), true)
    match.step([parked, parked])
    expect(match.recovery()[0].ticks).toBe(0)

    // Tip again: must need the full 180 continuous ticks, not the prior partial count.
    tipCar(match, 0, Math.PI, 0)
    for (let i = 1; i < recoveryTicks; i++) {
      expect(match.step([parked, parked]).recovered).toEqual([])
    }
    expect(match.step([parked, parked]).recovered).toEqual([0])
  })

  it('uses the deterministic fallback when blocked by a yard wall, staying inside the yard', () => {
    const { match } = yard('Bruiser', false)
    open.push(() => match.free())
    // On its side hugging the +X yard wall (wall spans x = 44..45), nose facing -Z.
    tipCar(match, 0, Math.PI / 2, 0, halfYard - 0.55, 0)
    for (let i = 1; i < recoveryTicks; i++) match.step([parked, parked])

    const { recovered } = match.step([parked, parked])
    expect(recovered).toEqual([0])
    const pos = match.grounds.cars[0].body.translation()
    // Must move inward (not outside the wall at x > 44) and clear the wall cleanly.
    expect(pos.x).toBeLessThan(halfYard - 0.96)
    expect(pos.x).toBeGreaterThan(halfYard - 3)
    expect(pos.z).toBeCloseTo(0, 1)
    expect(angleDiff(uprightHeading(match.grounds.cars[0].body.rotation()), 0)).toBeLessThan(1e-3)
  })

  it('moves clear of the other car when the current spot is blocked by it', () => {
    const match = makeMatch([
      { x: 100, z: 100, heading: 0 },
      { x: 101.6, z: 100, heading: 0 },
    ])
    // Car 0 on its side 1.6 m left of car 1 — setting it upright in place would overlap car 1.
    tipCar(match, 0, Math.PI / 2, 0, 100, 100)
    for (let i = 1; i < recoveryTicks; i++) match.step([parked, parked])

    const { recovered } = match.step([parked, parked])
    expect(recovered).toEqual([0])
    const a = match.grounds.cars[0].body.translation()
    const b = match.grounds.cars[1].body.translation()
    expect(
      spotsOverlap(
        { x: a.x, z: a.z, heading: uprightHeading(match.grounds.cars[0].body.rotation()) },
        { x: b.x, z: b.z, heading: uprightHeading(match.grounds.cars[1].body.rotation()) },
      ),
    ).toBe(false)
  })

  it('stays close by when pinned in a corner beside the other car', () => {
    for (const heading of [0, 0.4, 0.8, 1.2, Math.PI / 2, 2, 2.4, 2.8]) {
      for (const rival of [0, 0.8, Math.PI / 2, 2.4]) {
        const { match } = yard('Bruiser', false)
        open.push(() => match.free())
        const [car, other] = match.grounds.cars.map(({ body }) => body)
        tipCar(match, 0, Math.PI, heading, 42.4, 41.5)
        other.setTranslation({ x: 39.3, y: other.translation().y, z: 40.4 }, true)
        other.setRotation(yaw(rival), true)
        // Rapier queries see a moved car only after a step.
        match.step([parked, parked])
        const from = car.translation()
        const beside = other.translation()
        const spot = findRecoverySpot(match.grounds, 0, from, heading)
        expect(spot, `heading ${heading}, rival ${rival}`).not.toBeNull()
        expect(Math.hypot(spot!.x - from.x, spot!.z - from.z)).toBeLessThanOrEqual(recoveryReach)
        const parkedRival = { x: beside.x, z: beside.z, heading: uprightHeading(other.rotation()) }
        expect(spotsOverlap(spot!, parkedRival)).toBe(false)
        const reachX = 0.96 * Math.abs(Math.cos(heading)) + 2.26 * Math.abs(Math.sin(heading))
        const reachZ = 0.96 * Math.abs(Math.sin(heading)) + 2.26 * Math.abs(Math.cos(heading))
        expect(Math.abs(spot!.x) + reachX).toBeLessThan(halfYard)
        expect(Math.abs(spot!.z) + reachZ).toBeLessThan(halfYard)
      }
    }
  })

  it('never overlaps when both cars recover on the same tick', () => {
    // Simultaneous recovery of two cars tipped right next to each other must not overlap.
    const pair = makeMatch([
      { x: 100, z: 100, heading: 0 },
      { x: 101.6, z: 100, heading: 0 },
    ])
    tipCar(pair, 0, Math.PI / 2, 0, 100, 100)
    tipCar(pair, 1, Math.PI / 2, 0, 101.6, 100)
    for (let i = 1; i < recoveryTicks; i++) pair.step([parked, parked])
    expect(pair.step([parked, parked]).recovered).toEqual([0, 1])
    const p0 = pair.grounds.cars[0].body.translation()
    const p1 = pair.grounds.cars[1].body.translation()
    expect(
      spotsOverlap(
        { x: p0.x, z: p0.z, heading: uprightHeading(pair.grounds.cars[0].body.rotation()) },
        { x: p1.x, z: p1.z, heading: uprightHeading(pair.grounds.cars[1].body.rotation()) },
      ),
    ).toBe(false)
  })

  it('waits without overlapping when every candidate spot is blocked, then recovers once clear', () => {
    const match = makeMatch([
      { x: 100, z: 100, heading: 0 },
      { x: 140, z: 100, heading: Math.PI },
    ])
    // Cage (100, 100) on all four sides plus a low roof bar inside the upright clearance band.
    const cage = [
      match.grounds.world.createCollider(R.ColliderDesc.cuboid(0.5, 1.5, 12).setTranslation(101.8, 0.75, 100)),
      match.grounds.world.createCollider(R.ColliderDesc.cuboid(0.5, 1.5, 12).setTranslation(98.2, 0.75, 100)),
      match.grounds.world.createCollider(R.ColliderDesc.cuboid(12, 1.5, 0.5).setTranslation(100, 0.75, 103)),
      match.grounds.world.createCollider(R.ColliderDesc.cuboid(12, 1.5, 0.5).setTranslation(100, 0.75, 97)),
      match.grounds.world.createCollider(R.ColliderDesc.cuboid(1.2, 0.2, 2.5).setTranslation(100, 1.25, 100)),
    ]
    tipCar(match, 0, Math.PI, 0, 100, 100)
    for (let i = 0; i < recoveryTicks + 5; i++) {
      expect(match.step([parked, parked]).recovered).toEqual([])
    }
    expect(match.recovery()[0]).toMatchObject({ active: true, blocked: true, remainingTicks: 0 })

    // Remove the overhead blocker so (100, 100) is now clear; car recovers on the very next tick.
    match.grounds.world.removeCollider(cage[4], false)
    expect(match.step([parked, parked]).recovered).toEqual([0])
    expect(toWorld(match.grounds.cars[0].body.rotation(), vec(0, 1, 0)).y).toBeCloseTo(1, 5)
  })

  it('never recovers after a knockout or after time expires', () => {
    // Time expiry on the exact tick recovery would otherwise happen.
    const timed = makeMatch(openStarts, [loadout(), loadout()], recoverySeconds)
    tipCar(timed, 0, Math.PI, 0)
    for (let i = 1; i < recoveryTicks; i++) {
      expect(timed.step([parked, parked]).recovered).toEqual([])
    }
    const end = timed.step([parked, parked])
    expect(timed.duel.result).toEqual({ winner: null, reason: 'time' })
    expect(end.recovered).toEqual([])
    expect(timed.recovery()[0].active).toBe(false)
    expect(toWorld(timed.grounds.cars[0].body.rotation(), vec(0, 1, 0)).y).toBeLessThan(-0.5)
    // Extra post-result steps still must not recover.
    for (let i = 0; i < recoveryTicks + 20; i++) {
      expect(timed.step([parked, parked]).recovered).toEqual([])
    }

    // Knockout: a destroyed car on its roof does not recover.
    const ko = makeMatch(
      [
        { x: 100, z: 100, heading: 0 },
        { x: 100, z: 85, heading: Math.PI },
      ],
      [loadout(5, 0, 100), loadout(100, 0, 100)],
    )
    for (let i = 0; i < 60; i++) ko.step([parked, parked])
    ko.step([parked, shooting])
    expect(ko.duel.result).toEqual({ winner: 1, reason: 'knockout' })
    tipCar(ko, 0, Math.PI, 0, 100, 100)
    for (let i = 0; i < recoveryTicks + 20; i++) {
      expect(ko.step([parked, parked]).recovered).toEqual([])
      expect(ko.recovery()[0].active).toBe(false)
    }
    expect(toWorld(ko.grounds.cars[0].body.rotation(), vec(0, 1, 0)).y).toBeLessThan(-0.5)
  })

  it('clears all recovery state on rematch and reproduces identical outcomes on repeat runs', () => {
    const run = (match: Match) => {
      tipCar(match, 0, Math.PI / 2, 0.5, 43.4, 0)
      const log: unknown[] = []
      for (let i = 0; i < recoveryTicks + 10; i++) {
        const { recovered } = match.step([parked, parked])
        log.push({
          tick: match.duel.tick,
          recovered,
          status: match.recovery(),
          pose: match.poses()[0],
        })
      }
      return log
    }

    const first = yard('Bruiser', false).match
    open.push(() => first.free())
    // Build partial recovery state before rematch to confirm rematch clears it cleanly.
    tipCar(first, 0, Math.PI, 0)
    for (let i = 0; i < 120; i++) first.step([parked, parked])
    expect(first.recovery()[0].ticks).toBe(120)

    first.rematch()
    expect(first.recovery()).toEqual([
      { ticks: 0, remainingTicks: 0, remaining: 0, active: false, blocked: false },
      { ticks: 0, remainingTicks: 0, remaining: 0, active: false, blocked: false },
    ])

    const original = run(first)
    first.rematch()
    expect(run(first)).toEqual(original)

    const second = yard('Bruiser', false).match
    open.push(() => second.free())
    expect(run(second)).toEqual(original)
  })
})
