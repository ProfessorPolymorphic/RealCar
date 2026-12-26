import { expect, test } from 'vitest'
import { readPad } from '../src/input.ts'
import { Drive, idle } from '../src/sim/drive.ts'

test('synthetic standard pad preserves analog triggers and signed stick travel', () => {
  const buttons = Array.from({ length: 8 }, (_, i) => ({
    pressed: i === 0,
    touched: true,
    value: i === 7 ? 0.62 : i === 6 ? 0.24 : 0,
  }))
  const pad = readPad({ buttons, axes: [-0.545, 0, 0.08, 1] })
  expect(pad.steer).toBeCloseTo(-0.5)
  expect(pad.lookX).toBe(0)
  expect(pad.lookY).toBe(1)
  expect(pad.throttle).toBe(0.62)
  expect(pad.brake).toBe(0.24)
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
