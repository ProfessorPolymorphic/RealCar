import { describe, expect, it } from 'vitest'
import type { Vec3 } from '../../src/combat/math.ts'
import { fixedBracket, limitedPivot, placeholderGun, Weapon } from '../../src/combat/weapon.ts'
import { at, degrees, pitch, vec, yaw } from './arena.ts'

const roof = vec(0, 0.6, -0.5)
const right = vec(1, 0, 0)
const near = (actual: Vec3, expected: Vec3) => {
  expect(actual.x).toBeCloseTo(expected.x, 9)
  expect(actual.y).toBeCloseTo(expected.y, 9)
  expect(actual.z).toBeCloseTo(expected.z, 9)
}
const hold = (weapon: Weapon, aim: Vec3 | null, ticks: number, pose = at(0, 0, 0)) => {
  for (let i = 0; i < ticks; i++) weapon.update({ aim, fire: false }, pose)
}
const firingTicks = (rate: number, ticks: number) => {
  const weapon = new Weapon(fixedBracket(roof), { ...placeholderGun, rate })
  return Array.from({ length: ticks }, (_, i) => i)
    .filter(() => weapon.update({ aim: null, fire: true }, at(0, 0, 0)))
}

describe('mounts', () => {
  it('keeps a fixed gun on its installed axis whatever aim is requested', () => {
    const weapon = new Weapon(fixedBracket(roof), placeholderGun)
    hold(weapon, right, 120)
    near(weapon.muzzle(at(0, 0, 0)).direction, vec(0, 0, -1))
    near(weapon.muzzle(at(0, 0, 0, yaw(degrees(90)))).direction, vec(-1, 0, 0))
  })

  it('stops a pivot at 15 degrees each side when aim goes past the stop', () => {
    const weapon = new Weapon(limitedPivot(roof), placeholderGun)
    hold(weapon, right, 120)
    expect(weapon.offset).toBeCloseTo(degrees(15), 9)
    hold(weapon, vec(-1, 0, 0), 120)
    expect(weapon.offset).toBeCloseTo(degrees(-15), 9)
  })

  it('moves no faster than its traverse speed', () => {
    const weapon = new Weapon(limitedPivot(roof), placeholderGun)
    hold(weapon, right, 6)
    expect(weapon.offset).toBeCloseTo(degrees(6), 9)
  })

  it('centers travel on the installed heading, including across the rear', () => {
    const weapon = new Weapon(limitedPivot(roof, Math.PI), placeholderGun)
    hold(weapon, vec(Math.sin(degrees(-170)), 0, -Math.cos(degrees(-170))), 120)
    expect(weapon.offset).toBeCloseTo(degrees(10), 9)
  })

  it('follows a world direction as the car turns beneath it', () => {
    const weapon = new Weapon(limitedPivot(roof), placeholderGun)
    const pose = at(0, 0, 0, yaw(degrees(10)))
    hold(weapon, vec(0, 0, -1), 120, pose)
    near(weapon.muzzle(pose).direction, vec(0, 0, -1))
  })

  it('holds position when aim is absent, vertical or invalid', () => {
    const weapon = new Weapon(limitedPivot(roof), placeholderGun)
    hold(weapon, right, 6)
    const before = weapon.offset
    for (const aim of [null, vec(0, 1, 0), vec(0, 0, 0), vec(NaN, 0, 0)]) hold(weapon, aim, 10)
    expect(weapon.offset).toBe(before)
  })
})

describe('shots', () => {
  it('leave from the muzzle and follow the car up a ramp', () => {
    const weapon = new Weapon(fixedBracket(roof), placeholderGun)
    const a = degrees(20)
    const shot = weapon.update({ aim: vec(0, 0, -1), fire: true }, at(5, 1, -30, pitch(a)))!
    near(shot.direction, vec(0, Math.sin(a), -Math.cos(a)))
    // Muzzle is 0.6 up and 1.4 ahead of the body origin.
    near(shot.origin, vec(5, 1 + 0.6 * Math.cos(a) + 1.4 * Math.sin(a), -30 + 0.6 * Math.sin(a) - 1.4 * Math.cos(a)))
  })

  it('keep an even cadence when the rate divides the tick rate', () => {
    expect(firingTicks(10, 60)).toEqual([0, 6, 12, 18, 24, 30, 36, 42, 48, 54])
  })

  it.each([7, 8, 11, 13.5])('average %d rounds per second otherwise', rate => {
    expect(Math.abs(firingTicks(rate, 1200).length - rate * 20)).toBeLessThanOrEqual(1)
  })

  it('cannot beat the fire rate by tapping the trigger', () => {
    const weapon = new Weapon(fixedBracket(roof), { ...placeholderGun, rate: 10 })
    let shots = 0
    for (let i = 0; i < 60; i++) if (weapon.update({ aim: null, fire: i % 2 === 0 }, at(0, 0, 0))) shots++
    expect(shots).toBe(10)
  })
})
