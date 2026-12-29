import R from '@dimforge/rapier3d-compat'
import { dt, hullHalfWidth } from '../sim/spec.ts'
import type { Car, Grounds } from '../sim/world.ts'
import type { Pair, Side } from './duel.ts'
import { check, toWorld, type Quat, type Vec3 } from './math.ts'

// Untuned placeholders. Playtest before treating any of these as balance.
/** Continuous tipped-and-still time before automatic recovery, in seconds. */
export const recoverySeconds = 3
/** Fixed-tick equivalent of recoverySeconds. */
export const recoveryTicks = Math.round(recoverySeconds / dt)
/** Minimum tilt from upright (radians) to count as tipped onto a side or roof. */
export const recoveryTilt = Math.PI / 3
/** Maximum 3D linear speed (m/s) to count as nearly still. */
export const recoveryLinearSpeed = 0.5
/** Maximum angular speed (rad/s) to count as nearly still. */
export const recoveryAngularSpeed = 0.5
/** Upright body-origin height (m) when placed back on its wheels, matching Car spawn height. */
export const recoveryHeight = 0.62
/** Horizontal clearance margin (m) around the hull when testing a recovery spot. */
export const recoveryClearance = 0.1

const hullHalfLength = 2.26
const boxHalfX = hullHalfWidth + recoveryClearance
const boxHalfY = 0.6
const boxHalfZ = hullHalfLength + recoveryClearance
const boxCenterY = 0.84
const upLimit = Math.cos(recoveryTilt)

/** Farthest a recovering car may be moved to find a clear spot, in meters. */
export const recoveryReach = 8
const gridStep = 0.5
const gridCount = recoveryReach / gridStep

/** Offsets to try when the car's own spot is blocked, nearest first. Ties keep a fixed order. */
const nearbyOffsets = Array.from({ length: (2 * gridCount + 1) ** 2 }, (_, i) => ({
  x: ((i % (2 * gridCount + 1)) - gridCount) * gridStep,
  z: (Math.floor(i / (2 * gridCount + 1)) - gridCount) * gridStep,
}))
  .map((offset) => ({ ...offset, distance: Math.hypot(offset.x, offset.z) }))
  .filter(({ distance }) => distance <= recoveryReach)
  .sort((a, b) => a.distance - b.distance)

/** An upright placement on the ground. Heading is in radians: 0 faces -Z, positive turns left. */
export interface Spot {
  readonly x: number
  readonly z: number
  readonly heading: number
}

export interface RecoverySample {
  readonly rotation: Quat
  readonly linearVelocity: Vec3
  readonly angularVelocity: Vec3
  readonly destroyed: boolean
}

export interface RecoveryStatus {
  /** Continuous ticks spent tipped and nearly still (0 when not counting). */
  readonly ticks: number
  /** Ticks remaining until recovery, or 0 when inactive or waiting for a clear spot. */
  readonly remainingTicks: number
  /** Seconds remaining until recovery, or 0 when inactive or waiting for a clear spot. */
  readonly remaining: number
  /** True while counting down or waiting for a clear spot after the countdown elapsed. */
  readonly active: boolean
  /** True once the countdown has elapsed and the car is waiting for a clear spot. */
  readonly blocked: boolean
}

export interface OccupiedSpot {
  readonly handle: number
  readonly spot: Spot
}

const magnitude = (v: Vec3) => Math.hypot(v.x, v.y, v.z)

/** True when the car's body up axis leans at least recoveryTilt away from world +Y. */
export function isTipped(rotation: Quat) {
  return toWorld(rotation, { x: 0, y: 1, z: 0 }).y <= upLimit
}

/** True when both 3D linear speed and angular speed are within the recovery thresholds. */
export function isNearlyStill(linearVelocity: Vec3, angularVelocity: Vec3) {
  return magnitude(linearVelocity) <= recoveryLinearSpeed && magnitude(angularVelocity) <= recoveryAngularSpeed
}

/**
 * Horizontal heading (radians, 0 facing -Z, positive turning left) from any 3D rotation.
 * Uses the body forward axis, or the right axis within about 6 degrees of vertical. A car
 * standing on its nose or tail can rest slightly past vertical, which reverses the forward axis.
 */
export function uprightHeading(rotation: Quat) {
  const forward = toWorld(rotation, { x: 0, y: 0, z: -1 })
  if (Math.hypot(forward.x, forward.z) > 0.1) return Math.atan2(-forward.x, -forward.z)
  const right = toWorld(rotation, { x: 1, y: 0, z: 0 })
  if (Math.hypot(right.x, right.z) > 1e-6) return Math.atan2(-right.z, right.x)
  return 0
}

export const yawQuat = (heading: number): Quat => ({
  x: 0,
  y: Math.sin(heading / 2),
  z: 0,
  w: Math.cos(heading / 2),
})

/**
 * Separating-axis test between a recovering car's clearance box (a) and an already-placed
 * car's hull footprint (b), matching the Rapier clearance check used by findRecoverySpot.
 */
export function spotsOverlap(a: Spot, b: Spot) {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const arx = Math.cos(a.heading),
    arz = -Math.sin(a.heading)
  const abx = Math.sin(a.heading),
    abz = Math.cos(a.heading)
  const brx = Math.cos(b.heading),
    brz = -Math.sin(b.heading)
  const bbx = Math.sin(b.heading),
    bbz = Math.cos(b.heading)
  const axes: readonly (readonly [number, number])[] = [
    [arx, arz],
    [abx, abz],
    [brx, brz],
    [bbx, bbz],
  ]
  for (const [ax, az] of axes) {
    const distance = Math.abs(dx * ax + dz * az)
    const ra = boxHalfX * Math.abs(arx * ax + arz * az) + boxHalfZ * Math.abs(abx * ax + abz * az)
    const rb = hullHalfWidth * Math.abs(brx * ax + brz * az) + hullHalfLength * Math.abs(bbx * ax + bbz * az)
    if (distance >= ra + rb) return false
  }
  return true
}

/**
 * Pure fixed-tick rollover timer for a two-car match.
 * Independent of the physics engine, DOM, Three.js and wall-clock time.
 */
export class RecoveryTracker {
  readonly limit: number
  private ticks: [number, number] = [0, 0]

  constructor(seconds = recoverySeconds) {
    this.limit = Math.round(seconds / dt)
    check(this.limit >= 1 && Number.isFinite(this.limit), 'recovery delay must be at least one tick')
  }

  /** Advance one tick for both cars. Returns the sides whose countdown reached the limit. */
  update(samples: Pair<RecoverySample>, finished: boolean): Side[] {
    if (finished) {
      this.reset()
      return []
    }
    const due: Side[] = []
    for (const side of [0, 1] as const) {
      const sample = samples[side]
      const eligible =
        !sample.destroyed &&
        isTipped(sample.rotation) &&
        isNearlyStill(sample.linearVelocity, sample.angularVelocity)
      if (!eligible) {
        this.ticks[side] = 0
        continue
      }
      this.ticks[side] = Math.min(this.limit, this.ticks[side] + 1)
      if (this.ticks[side] >= this.limit) due.push(side)
    }
    return due
  }

  /** Clear one car's counter once it has been placed back on its wheels. */
  complete(side: Side) {
    this.ticks[side] = 0
  }

  reset() {
    this.ticks = [0, 0]
  }

  snapshot(): Pair<RecoveryStatus> {
    const status = (side: Side): RecoveryStatus => {
      const ticks = this.ticks[side]
      const active = ticks > 0
      const blocked = ticks >= this.limit
      const remainingTicks = active ? Math.max(0, this.limit - ticks) : 0
      return { ticks, remainingTicks, remaining: remainingTicks * dt, active, blocked }
    }
    return [status(0), status(1)]
  }
}

/**
 * Find a clear upright spot for a recovering car without placing it inside a wall or the other car.
 *
 * Tries the car's own spot, then a grid around it from nearest to farthest, always keeping its
 * heading and never crossing a static wall. Returns null if all are blocked, so recovery waits.
 */
export function findRecoverySpot(
  grounds: Grounds,
  side: Side,
  origin: Vec3,
  heading: number,
  occupied: readonly OccupiedSpot[] = [],
): Spot | null {
  const shape = new R.Cuboid(boxHalfX, boxHalfY, boxHalfZ)
  const excluded = new Set<number>([grounds.cars[side].body.handle, ...occupied.map((o) => o.handle)])

  const clear = (spot: Spot) => {
    if (occupied.some((other) => spotsOverlap(spot, other.spot))) return false
    return (
      grounds.world.intersectionWithShape(
        { x: spot.x, y: boxCenterY, z: spot.z },
        yawQuat(spot.heading),
        shape,
        R.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        undefined,
        (collider) => !excluded.has(collider.parent()?.handle ?? -1),
      ) === null
    )
  }

  const wallBetween = (from: { readonly x: number; readonly z: number }, to: Spot) => {
    const dx = to.x - from.x
    const dz = to.z - from.z
    if (dx === 0 && dz === 0) return false
    return (
      grounds.world.castRay(
        new R.Ray({ x: from.x, y: recoveryHeight, z: from.z }, { x: dx, y: 0, z: dz }),
        1,
        true,
        R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS,
      ) !== null
    )
  }

  // The first offset is zero, the car's own spot.
  for (const offset of nearbyOffsets) {
    const candidate: Spot = { x: origin.x + offset.x, z: origin.z + offset.z, heading }
    if (!wallBetween(origin, candidate) && clear(candidate)) return candidate
  }
  return null
}

/** Place a car upright on its wheels at spot and clear all linear and angular motion. */
export function placeRecoveredCar(car: Car, spot: Spot) {
  const { body } = car
  body.setTranslation({ x: spot.x, y: recoveryHeight, z: spot.z }, true)
  body.setRotation(yawQuat(spot.heading), true)
  body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  body.setAngvel({ x: 0, y: 0, z: 0 }, true)
  body.resetForces(true)
  body.resetTorques(true)
}
