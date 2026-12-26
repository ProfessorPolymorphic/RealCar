// Body origin midway between axles. +X right, +Y up, -Z forward.
export const gravity = 9.81
export const dt = 1 / 60
export const hullHalfWidth = 0.96
export const axle = 1.36
export const radius = 0.34
export const mount = 0.04
export const rest = 0.34
export const wheels = [-axle, axle].flatMap((z) => [-0.81, 0.81].map((x) => ({ x, y: mount, z })))

export const setups = {
  A: { name: 'Stock', mass: 0, y: 0, z: 0 },
  B: { name: 'Front', mass: 250, y: 0, z: -1.2 },
  C: { name: 'Rear', mass: 250, y: 0, z: 1.2 },
  D: { name: 'Raised rear', mass: 250, y: 0.92, z: 1.2 },
}
export type Setup = keyof typeof setups

export function specification(id: Setup) {
  const ballast = setups[id]
  const parts = [
    { name: 'Shell and running gear', mass: 1190, y: -0.06, z: 0.11, half: [0.92, 0.38, 2.2] },
    { name: 'V8', mass: 235, y: 0, z: -1.25, half: [0.37, 0.29, 0.41] },
    { name: 'Driver', mass: 75, y: 0.28, z: 0.04, half: [0.22, 0.35, 0.24] },
  ]
  if (ballast.mass) parts.push({ ...ballast, half: [0.52, 0.08, 0.28] })
  const mass = parts.reduce((sum, p) => sum + p.mass, 0)
  const center = (axis: 'y' | 'z') => parts.reduce((sum, p) => sum + p.mass * p[axis], 0) / mass
  const front = (axle - center('z')) / (2 * axle)
  return {
    id,
    parts,
    mass,
    y: center('y'),
    z: center('z'),
    front,
    frontN: front * mass * gravity,
    rearN: (1 - front) * mass * gravity,
  }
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
