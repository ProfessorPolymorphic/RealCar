import { expect, test } from 'vitest'
import { derive, type Blueprint } from '../../src/parts/blueprint.ts'
import { presets } from '../../src/parts/presets.ts'
import { setups, specification, type Setup } from '../../src/sim/spec.ts'

// Recorded from the hard-coded specification that the blueprints replaced.
const ids: Setup[] = ['A', 'B', 'C', 'D']
const shared = [
  { name: 'Shell and running gear', mass: 1190, y: -0.06, z: 0.11, half: [0.92, 0.38, 2.2] },
  { name: 'V8', mass: 235, y: 0, z: -1.25, half: [0.37, 0.29, 0.41] },
  { name: 'Driver', mass: 75, y: 0.28, z: 0.04, half: [0.22, 0.35, 0.24] },
]
const recorded = {
  A: { mass: 1500, y: -0.0336, z: -0.1065666667, front: 0.5391789216, frontN: 7934.0178308824, rearN: 6780.9821691176 },
  B: { mass: 1750, y: -0.0288, z: -0.2627714286, front: 0.5966071429, frontN: 10242.253125, rearN: 6925.246875 },
  C: { mass: 1750, y: -0.0288, z: 0.0800857143, front: 0.470556722689, frontN: 8078.2825367647, rearN: 9089.2174632353 },
  D: { mass: 1750, y: 0.1026285714, z: 0.0800857143, front: 0.470556722689, frontN: 8078.2825367647, rearN: 9089.2174632353 },
}
const plates = {
  A: { name: 'Stock', mass: 0, y: 0, z: 0 },
  B: { name: 'Front', mass: 250, y: 0, z: -1.2 },
  C: { name: 'Rear', mass: 250, y: 0, z: 1.2 },
  D: { name: 'Raised rear', mass: 250, y: 0.92, z: 1.2 },
}

test.each(ids)('setup %s keeps its parts, mass, center of mass and axle loads', (id) => {
  const spec = specification(id)
  const plate = plates[id]
  const expected = plate.mass ? [...shared, { ...plate, half: [0.52, 0.08, 0.28] }] : shared
  expect(spec.id).toBe(id)
  expect(spec.parts).toHaveLength(expected.length)
  expect(spec.parts).toMatchObject(expected)
  for (const [key, value] of Object.entries(recorded[id])) {
    expect(spec[key as keyof typeof recorded.A], key).toBeCloseTo(value, 8)
  }
  expect(spec.x).toBe(0)
  expect(setups[id]).toEqual(plate)
})

test('changing a returned specification leaves the presets and later specifications alone', () => {
  const before = ids.map((id) => structuredClone(specification(id)))
  for (const part of specification('D').parts) {
    Object.assign(part.rotation, { y: Math.SQRT1_2, w: Math.SQRT1_2 })
    part.half[0] = 9
    part.x = 9
  }
  expect(ids.map((id) => specification(id))).toEqual(before)
})

test('cost adds the chassis and every installed part', () => {
  expect(ids.map((id) => specification(id).cost)).toEqual([8500, 8650, 8650, 8650])
})

test.each(ids)('blueprint %s survives a JSON round trip with identical derived values', (id) => {
  const loaded: Blueprint = JSON.parse(JSON.stringify(presets[id]))
  expect(loaded).toEqual(presets[id])
  expect(derive(loaded)).toEqual(derive(presets[id]))
})

const [engine] = presets.A.parts
test.each<[string, Partial<Blueprint>, string]>([
  ['part', { parts: [{ ...engine, part: 'v9' }] }, 'Unknown part "v9" installed as "engine".'],
  ['inherited part name', { parts: [{ ...engine, part: 'toString' }] }, 'Unknown part "toString"'],
  ['chassis', { chassis: 'van' }, 'Unknown chassis "van".'],
  ['schema version', { schema: 2 }, 'Unsupported blueprint schema version 2.'],
  ['catalog version', { catalog: 0 }, 'Unsupported parts catalog version 0.'],
])('an unknown %s is rejected by name', (_, change, message) => {
  expect(() => derive({ ...presets.A, ...change })).toThrow(message)
})
