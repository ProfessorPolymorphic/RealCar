import { dt } from '../sim/spec.ts'
import { add, check, clamp, scale, toBody, toWorld, type Pose, type Vec3 } from './math.ts'

/** Where a gun can point. An arc of zero is a fixed bracket. */
export interface Mount {
  /** Pivot point in body coordinates. */
  readonly position: Vec3
  /** Installed bearing. 0 is straight ahead and positive is to the right. */
  readonly heading: number
  /** Total horizontal travel, centered on the heading. Must be below a half turn. */
  readonly arc: number
  /** Traverse speed in rad/s. */
  readonly traverse: number
}

export interface Gun {
  /** Damage points per hit. */
  readonly damage: number
  /** Rounds per second, at most one per tick. */
  readonly rate: number
  /** Pivot to muzzle, in meters. */
  readonly barrel: number
}

export interface GunnerCommand {
  /** Requested world direction. Null holds the current bearing. */
  readonly aim: Vec3 | null
  readonly fire: boolean
}

/** World-space ray leaving the muzzle. The direction has unit length. */
export interface Ray {
  readonly origin: Vec3
  readonly direction: Vec3
  /** Distance back to the pivot. Anything along the barrel is in the way too. */
  readonly barrel: number
}

// Untuned placeholders. Playtest before treating any of these as balance.
export const placeholderGun: Gun = { damage: 10, rate: 8, barrel: 0.9 }
export const fixedBracket = (position: Vec3, heading = 0): Mount => ({ position, heading, arc: 0, traverse: 0 })
export const limitedPivot = (position: Vec3, heading = 0): Mount =>
  ({ position, heading, arc: Math.PI / 6, traverse: Math.PI / 3 })

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

export class Weapon {
  readonly mount: Mount
  readonly gun: Gun
  /** Travel away from the installed heading, always within the stops. */
  offset = 0
  /** Ticks until the next round is due, counted before this tick. A rested gun waits at one. */
  private cooldown = 1

  constructor(mount: Mount, gun: Gun) {
    const { position: { x, y, z }, heading, arc, traverse } = mount
    check([x, y, z, heading].every(Number.isFinite), 'mount position and heading must be finite')
    check(arc >= 0 && arc < Math.PI, 'mount arc must be from zero to below a half turn')
    check(traverse >= 0 && Number.isFinite(traverse), 'traverse speed must be zero or more')
    check(gun.rate > 0 && gun.rate * dt <= 1, 'fire rate must be above zero and at most one round per tick')
    check(gun.damage >= 0 && Number.isFinite(gun.damage), 'gun damage must be zero or more')
    check(gun.barrel >= 0 && Number.isFinite(gun.barrel), 'barrel length must be zero or more')
    this.mount = mount
    this.gun = gun
  }

  /** Advance one tick. Returns the muzzle ray if a round left the barrel. */
  update(command: GunnerCommand, pose: Pose): Ray | null {
    if (command.aim) this.traverse(toBody(pose.rotation, command.aim))
    // Fire on the nearest tick and carry the remainder, so any rate is correct on average.
    this.cooldown--
    if (this.cooldown > 0.5) return null
    if (!command.fire) {
      this.cooldown = 1
      return null
    }
    this.cooldown += 1 / (this.gun.rate * dt)
    return this.muzzle(pose)
  }

  muzzle(pose: Pose): Ray {
    const bearing = this.mount.heading + this.offset
    const barrel = { x: Math.sin(bearing), y: 0, z: -Math.cos(bearing) }
    const tip = add(this.mount.position, scale(barrel, this.gun.barrel))
    return {
      origin: add(pose.position, toWorld(pose.rotation, tip)),
      direction: toWorld(pose.rotation, barrel),
      barrel: this.gun.barrel,
    }
  }

  private traverse({ x, z }: Vec3) {
    // Straight up, straight down and invalid input have no bearing to follow.
    if (!(Math.hypot(x, z) > 1e-6)) return
    const { heading, arc, traverse } = this.mount
    const target = clamp(wrap(Math.atan2(x, -z) - heading), -arc / 2, arc / 2)
    this.offset += clamp(target - this.offset, -traverse * dt, traverse * dt)
  }
}
