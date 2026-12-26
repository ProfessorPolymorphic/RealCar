import type { Hit, Pair, Shot } from '../../src/combat/duel.ts'
import { toBody, toWorld, type Pose, type Quat, type Vec3 } from '../../src/combat/math.ts'

export const vec = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
export const level: Quat = { x: 0, y: 0, z: 0, w: 1 }
/** Positive turns the nose left, matching a right-handed turn about +Y. */
export const yaw = (a: number): Quat => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) })
/** Positive lifts the nose. */
export const pitch = (a: number): Quat => ({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) })
/** Positive drops the left side. */
export const roll = (a: number): Quat => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })
export const at = (x: number, y: number, z: number, rotation = level): Pose => ({ position: vec(x, y, z), rotation })
export const degrees = (d: number) => d * Math.PI / 180

const half = [0.96, 0.5, 2.26]

/** Stand-in for a physics ray cast: one ray against one car-sized oriented box. */
export function castAtBox(origin: Vec3, direction: Vec3, car: Pose): Vec3 | null {
  const p = car.position
  const o = toBody(car.rotation, vec(origin.x - p.x, origin.y - p.y, origin.z - p.z))
  const d = toBody(car.rotation, direction)
  const from = [o.x, o.y, o.z]
  const along = [d.x, d.y, d.z]
  let near = -Infinity
  let far = Infinity
  let axis = 0
  for (let i = 0; i < 3; i++) {
    if (along[i] === 0) {
      if (Math.abs(from[i]) > half[i]) return null
      continue
    }
    const [a, b] = [(-half[i] - from[i]) / along[i], (half[i] - from[i]) / along[i]].sort((m, n) => m - n)
    if (a > near) [near, axis] = [a, i]
    far = Math.min(far, b)
  }
  if (near > far || near < 0) return null
  const normal = [0, 0, 0]
  normal[axis] = -Math.sign(along[axis])
  return toWorld(car.rotation, vec(normal[0], normal[1], normal[2]))
}

export function castShots(shots: readonly Shot[], poses: Pair<Pose>): Hit[] {
  return shots.flatMap(s => {
    const normal = castAtBox(s.origin, s.direction, poses[s.shooter === 0 ? 1 : 0])
    return normal ? [{ shot: s.id, normal }] : []
  })
}
