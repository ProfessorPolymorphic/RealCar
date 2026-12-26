import { dt } from '../sim/spec.ts'
import { Condition, faceHit, type Face, type Protection } from './damage.ts'
import { check, type Pose, type Vec3 } from './math.ts'
import { Weapon, type Gun, type GunnerCommand, type Mount, type Ray } from './weapon.ts'

export type Side = 0 | 1
export type Pair<T> = readonly [T, T]

export interface Loadout { readonly mount: Mount; readonly gun: Gun; readonly protection: Protection }
export interface Shot extends Ray { readonly id: number; readonly shooter: Side }

/**
 * Reported by whatever casts the shots, when one reaches the opposing car.
 * Report only the closest contact. If a shot is reported twice, the first counts.
 */
export interface Hit {
  readonly shot: number
  /** Outward world-space surface normal. Zero is accepted if the cast has none. */
  readonly normal: Vec3
}

export interface HitReport {
  readonly shot: number
  readonly target: Side
  readonly face: Face
  readonly absorbed: number
  readonly dealt: number
}

export interface CarState {
  readonly armor: Readonly<Record<Face, number>>
  readonly integrity: number
  readonly mobility: number
  /** Mount travel away from its installed heading. */
  readonly offset: number
}

export interface Result { readonly winner: Side | null; readonly reason: 'knockout' | 'time' }

/**
 * One two-car match. Each tick, after the physics step:
 *   1. fire() moves the mounts and returns the shots taken
 *   2. the caller casts those shots against the world
 *   3. resolve() applies the hits, then judges the match once
 * Both cars fire before either takes damage, so neither side benefits from going first.
 * mobility() then applies to the engine force of the next tick.
 */
export class Duel {
  readonly limit: number
  private readonly loadouts: Pair<Loadout>
  private weapons!: Pair<Weapon>
  private conditions!: Pair<Condition>
  /** Shots awaiting resolve(), or null between ticks. */
  private pending: Shot[] | null = null
  private nextShot = 0
  tick = 0
  result: Result | null = null

  /** @param seconds Match length before a draw. */
  constructor(loadouts: Pair<Loadout>, seconds: number) {
    this.loadouts = loadouts
    this.limit = Math.round(seconds / dt)
    check(this.limit >= 1 && Number.isFinite(this.limit), 'match length must be at least one tick')
    this.rematch()
  }

  /** Start over from the original loadouts. Shot ids keep counting, so late hits cannot carry over. */
  rematch() {
    const [a, b] = this.loadouts
    this.weapons = [new Weapon(a.mount, a.gun), new Weapon(b.mount, b.gun)]
    this.conditions = [new Condition(a.protection), new Condition(b.protection)]
    this.pending = null
    this.tick = 0
    this.result = null
  }

  get remaining() { return (this.limit - this.tick) * dt }
  mount(side: Side) { return this.loadouts[side].mount }
  mobility(side: Side) { return this.conditions[side].mobility }

  fire(commands: Pair<GunnerCommand>, poses: Pair<Pose>): readonly Shot[] {
    if (this.result) return []
    if (this.pending) throw new Error('fire() was called again before resolve()')
    const shots: Shot[] = []
    for (const shooter of [0, 1] as const) {
      const ray = this.weapons[shooter].update(commands[shooter], poses[shooter])
      if (ray) shots.push({ ...ray, id: this.nextShot++, shooter })
    }
    return this.pending = shots
  }

  /** Does nothing without a preceding fire(), so a rematch between the two is safe. */
  resolve(hits: readonly Hit[], poses: Pair<Pose>): HitReport[] {
    if (!this.pending) return []
    const reports: HitReport[] = []
    // Walk this tick's shots, not the hits. Repeated, stale and unknown reports fall
    // away, and damage is applied in the same order however the hits arrive.
    for (const shot of this.pending) {
      const hit = hits.find(h => h.shot === shot.id)
      if (!hit) continue
      const target: Side = shot.shooter === 0 ? 1 : 0
      const face = faceHit(poses[target].rotation, hit.normal, shot.direction)
      const damage = this.loadouts[shot.shooter].gun.damage
      reports.push({ shot: shot.id, target, face, ...this.conditions[target].apply(face, damage) })
    }
    this.pending = null
    this.tick++
    this.result = this.judge()
    return reports
  }

  snapshot() {
    const car = (side: Side): CarState => {
      const { armor, integrity, mobility } = this.conditions[side]
      return { armor: { ...armor }, integrity, mobility, offset: this.weapons[side].offset }
    }
    const cars: Pair<CarState> = [car(0), car(1)]
    return { tick: this.tick, remaining: this.remaining, result: this.result, cars }
  }

  /** A knockout on the final tick still counts. */
  private judge(): Result | null {
    const [a, b] = this.conditions
    if (a.destroyed || b.destroyed) {
      return { winner: a.destroyed && b.destroyed ? null : a.destroyed ? 1 : 0, reason: 'knockout' }
    }
    return this.tick >= this.limit ? { winner: null, reason: 'time' } : null
  }
}
