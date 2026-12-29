import { derive, type Blueprint } from '../parts/blueprint.ts'
import { chassis, parts } from '../parts/catalog.ts'
import { presets } from '../parts/presets.ts'

export { gravity } from '../parts/blueprint.ts'

// Body origin midway between axles. +X right, +Y up, -Z forward.
export const dt = 1 / 60
export const hullHalfWidth = 0.96
export const axle = chassis.coupe.axle
export const radius = 0.34
export const mount = 0.04
export const rest = 0.34
export const wheels = [-axle, axle].flatMap((z) => [-0.81, 0.81].map((x) => ({ x, y: mount, z })))

export type Setup = keyof typeof presets

/** Anything a car can be built from: a preset letter or a blueprint. */
export type Design = Setup | Blueprint

export function blueprintOf(design: Design): Blueprint {
  return typeof design === 'string' ? presets[design] : design
}

/** Name and ballast placement of each preset, read from its blueprint. */
function summary(id: Setup) {
  const ballast = presets[id].parts.find((p) => p.id === 'ballast')
  if (!ballast) return { name: 'Stock', mass: 0, y: 0, z: 0 }
  const { y, z } = ballast.position
  return { name: ballast.label ?? id, mass: parts['ballast-250'].mass, y, z }
}

export const setups = { A: summary('A'), B: summary('B'), C: summary('C'), D: summary('D') }

export function specification(id: Setup) {
  return { id, ...derive(presets[id]) }
}

export const bumps = Array.from({ length: 12 }, (_, i) => ({
  x: -18 + (i % 2 ? 0.88 : -0.88),
  z: -24 - i * 4,
  height: 0.08,
  width: 1.5,
  length: 1.15,
}))

export const barriers = [
  ...[-1, 1].flatMap((side) => [
    { x: side * 7, z: -6, width: 0.55, length: 32, height: 0.85 },
    { x: side * 7, z: -226, width: 0.55, length: 280, height: 0.85 },
    { x: side * 499, z: 0, width: 2, length: 1000, height: 1 },
    { x: 0, z: side * 499, width: 1000, length: 2, height: 1 },
  ]),
  { x: 0, z: -388, width: 18, length: 0.8, height: 1 },
  { x: -31, z: -60, width: 6, length: 6, height: 0.8 },
  { x: 50, z: -55, width: 18, length: 42, height: 0.8 },
]
