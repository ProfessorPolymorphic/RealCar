import { check, toBody, type Quat, type Vec3 } from './math.ts'

export type Face = 'front' | 'rear' | 'left' | 'right'

export interface Protection {
  /** Damage each side absorbs before hits reach the car. */
  readonly armor: Readonly<Record<Face, number>>
  readonly integrity: number
}

// Untuned placeholders. Playtest before treating any of these as balance.
export const placeholderProtection: Protection = {
  armor: { front: 60, rear: 20, left: 40, right: 40 }, integrity: 100,
}
export const crippledBelow = 0.5
export const crippledMobility = 0.55

/**
 * Find the armor face from the surface normal at the hit, which stays unambiguous
 * right up to a corner. Hood, roof and floor hits have no side of their own, so they
 * count against the side facing the shooter. Exact ties go to front or rear.
 */
export function faceHit(rotation: Quat, normal: Vec3, direction: Vec3): Face {
  let out = toBody(rotation, normal)
  if (Math.max(Math.abs(out.x), Math.abs(out.z)) <= Math.abs(out.y)) {
    const d = toBody(rotation, direction)
    out = { x: -d.x, y: -d.y, z: -d.z }
  }
  if (Math.abs(out.x) > Math.abs(out.z)) return out.x > 0 ? 'right' : 'left'
  return out.z > 0 ? 'rear' : 'front'
}

/** Runtime condition of one car. The protection it was built from is never modified. */
export class Condition {
  readonly armor: Record<Face, number>
  integrity: number
  private readonly full: number

  constructor(protection: Protection) {
    const { armor, integrity } = protection
    check(Object.values(armor).every(a => a >= 0 && Number.isFinite(a)), 'armor must be zero or more')
    check(integrity > 0 && Number.isFinite(integrity), 'integrity must be above zero')
    this.armor = { ...armor }
    this.integrity = this.full = integrity
  }

  get destroyed() { return this.integrity <= 0 }

  /** Multiplier for the drivetrain: healthy, crippled or stopped. */
  get mobility() {
    if (this.destroyed) return 0
    return this.integrity < this.full * crippledBelow ? crippledMobility : 1
  }

  /** Armor absorbs what it can and the rest carries through on the same hit. */
  apply(face: Face, damage: number) {
    const absorbed = Math.min(this.armor[face], damage)
    const dealt = Math.min(this.integrity, damage - absorbed)
    this.armor[face] -= absorbed
    this.integrity -= dealt
    return { absorbed, dealt }
  }
}
