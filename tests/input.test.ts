import { expect, test } from 'vitest'
import { chaseOffset } from '../src/view/scene.ts'
import { resultMessage } from '../src/duel-screen.ts'
import { readPad } from '../src/input.ts'
import { Drive, idle } from '../src/sim/drive.ts'

test('synthetic standard pad preserves analog triggers and signed stick travel', () => {
  const buttons = Array.from({ length: 8 }, (_, i) => ({
    pressed: i === 0,
    touched: true,
    value: i === 7 ? 0.52 : i === 6 ? 0.28 : 0,
  }))
  const pad = readPad({ buttons, axes: [-0.545, 0, 0.08, 1] })
  expect(pad.steer).toBeCloseTo(-0.5)
  expect(pad.lookX).toBe(0)
  expect(pad.lookY).toBe(1)
  expect(pad.throttle).toBeCloseTo(0.5)
  expect(pad.brake).toBeCloseTo(0.25)
  expect(pad.handbrake).toBe(true)
})

test('a held brake only engages reverse after stopping, W brakes before driving forward', () => {
  const drive = new Drive()
  const brake = { ...idle, brake: 0.8 }
  for (let i = 0; i < 60; i++) expect(drive.update(brake, 3).force).toBe(0)
  for (let i = 0; i < 19; i++) expect(drive.update(brake, 0).force).toBe(0)
  for (let i = 0; i < 3; i++) drive.update(brake, 0)
  expect(drive.gear).toBe(-1)
  expect(drive.update(brake, -3).force).toBeLessThan(0)
  expect(drive.update({ ...idle, throttle: 0.5 }, -3).pedal).toBe(0.5)
  expect(drive.update({ ...idle, throttle: 0.5 }, 0).force).toBeGreaterThan(0)
})

test('resting trigger noise clears neutral without cutting torque or selecting reverse', () => {
  const buttons = Array.from({ length: 8 }, () => ({ pressed: false, touched: false, value: 1 / 255 }))
  const pad = readPad({ buttons, axes: [0, 0, 0, 0] })
  expect(Object.values(pad).some(Boolean)).toBe(false)
  const drive = new Drive()
  for (let i = 0; i < 60; i++) drive.update(pad, 0)
  expect(drive.gear).toBe(1)
  buttons[7].value = 1
  const full = readPad({ buttons, axes: [] })
  expect(full.throttle).toBe(1)
  expect(drive.update(full, 0).force).toBeGreaterThan(0)
})

test('a positive look pans right and down relative to the car', () => {
  for (const heading of [0, Math.PI / 2, Math.PI]) {
    const eye = chaseOffset(heading, 0, 0)
    const right = chaseOffset(heading, 0.25, 0)
    const down = chaseOffset(heading, 0, 0.25)
    expect(right.x * Math.cos(heading) - right.z * Math.sin(heading)).toBeLessThan(0)
    expect(down.y).toBeGreaterThan(eye.y)
  }
})

test('the result screen distinguishes a time draw from a double knockout', () => {
  expect(resultMessage({ winner: null, reason: 'time' }, 'Bruiser')).toEqual({
    verdict: 'Draw',
    outcome: 'Time expired',
    reason: 'Both cars survived the time limit.',
  })
  expect(resultMessage({ winner: null, reason: 'knockout' }, 'Flanker', 'front')).toEqual({
    verdict: 'Draw',
    outcome: 'Double knockout',
    reason: 'Both cars were knocked out on the same tick.',
  })
})
