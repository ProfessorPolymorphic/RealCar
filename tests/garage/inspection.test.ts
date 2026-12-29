import { expect, test } from 'vitest'
import { inspect, lift, component } from '../../src/garage/inspection.ts'

test('selection follows the weight across setups and falls back to the shell in stock', () => {
  const front = inspect('B', 'ballast')
  expect(front.part.z).toBe(-1.2)
  expect(inspect('D', component(front.part)).part.y).toBe(0.92)
  expect(component(inspect('A', 'ballast').part)).toBe('shell')
  expect(inspect('C', 'engine').part.name).toBe('V8')
})

test('axle changes use the previous setup and ignore height for static loads', () => {
  const stock = inspect('A', 'shell')
  expect(stock.change).toBeUndefined()
  const front = inspect('B', 'engine', stock.car)
  expect(front.change).toEqual({ from: 'A', front: 2308, rear: 144 })
  const rear = inspect('C', 'engine', front.car)
  expect(rear.change).toEqual({ from: 'B', front: -2164, rear: 2164 })
  expect(inspect('D', 'driver', rear.car).change).toEqual({ from: 'C', front: 0, rear: 0 })
})

test('explosion separates the front weight from the V8 without changing installed coordinates', () => {
  const { car, part } = inspect('B', 'ballast')
  const engine = inspect('B', 'engine').part
  expect(car.parts.every(p => lift(p, false) === 0)).toBe(true)
  expect(lift(car.parts[0], true)).toBe(0)
  expect(part.y + lift(part, true) - part.half[1])
    .toBeGreaterThan(engine.y + lift(engine, true) + engine.half[1])
  expect(part.y).toBe(0)
})
