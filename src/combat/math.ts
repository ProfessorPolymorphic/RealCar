// Same conventions as the vehicle simulation: body origin midway between axles,
// +X right, +Y up, -Z forward. Meters, seconds and radians.
export interface Vec3 { readonly x: number; readonly y: number; readonly z: number }
export interface Quat extends Vec3 { readonly w: number }
export interface Pose { readonly position: Vec3; readonly rotation: Quat }

export const dt = 1 / 60

export const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z })
export const scale = (v: Vec3, s: number): Vec3 => ({ x: v.x * s, y: v.y * s, z: v.z * s })
export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/** Reject a bad setup before the match starts, where the cause is still obvious. */
export function check(ok: boolean, rule: string) {
  if (!ok) throw new RangeError(`Invalid duel setup: ${rule}`)
}

const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x,
})

/** Body direction to world direction, for a unit quaternion. */
export function toWorld(q: Quat, v: Vec3): Vec3 {
  const t = scale(cross(q, v), 2)
  return add(add(v, scale(t, q.w)), cross(q, t))
}

/** World direction to body direction, for a unit quaternion. */
export const toBody = (q: Quat, v: Vec3) => toWorld({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, v)
