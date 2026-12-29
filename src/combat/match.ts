import R from '@dimforge/rapier3d-compat'
import { idle, type DriverCommand } from '../sim/drive.ts'
import type { Design } from '../sim/spec.ts'
import { Grounds, type Pose, type Layout } from '../sim/world.ts'
import { Duel, type Hit, type HitReport, type Loadout, type Pair, type Shot, type Side } from './duel.ts'
import { add, check, scale, type Vec3 } from './math.ts'
import {
  findRecoverySpot,
  placeRecoveredCar,
  RecoveryTracker,
  uprightHeading,
  type OccupiedSpot,
  type RecoveryStatus,
} from './recovery.ts'
import type { GunnerCommand } from './weapon.ts'

/** Longest shot in meters, measured from the muzzle. An untuned placeholder until weapons have their own range. */
export const range = 300

export interface CrewCommand {
  readonly drive: DriverCommand
  readonly gun: GunnerCommand
}

/** Heading is in radians. 0 faces -Z and positive turns the nose left. */
export interface Start {
  readonly x: number
  readonly z: number
  readonly heading: number
}

/** Where a shot ended, for tracers and impact effects. */
export interface Impact {
  readonly shot: Shot
  readonly point: Vec3
  readonly struck: 'car' | 'scenery' | null
}

/**
 * Find what a shot reaches first. The cast starts at the pivot, because a barrel can poke
 * through a thin wall or into the other car. An impact can therefore be behind the muzzle.
 */
export function castShot(grounds: Grounds, shot: Shot): { impact: Impact; hit: Hit | null } {
  const { origin, direction, barrel, shooter, id } = shot
  const pivot = add(origin, scale(direction, -barrel))
  const contact = grounds.world.castRayAndGetNormal(
    new R.Ray(pivot, direction),
    barrel + range,
    true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,
    undefined,
    undefined,
    // The gun can sit inside the shooter's own hull.
    grounds.cars[shooter].body,
  )
  const point = add(pivot, scale(direction, contact?.timeOfImpact ?? barrel + range))
  const target = grounds.cars[shooter === 0 ? 1 : 0].body
  const struck = !contact ? null : contact.collider.parent()?.handle === target.handle ? 'car' : 'scenery'
  return {
    impact: { shot, point, struck },
    hit: contact && struck === 'car' ? { shot: id, normal: contact.normal } : null,
  }
}

export interface Arena extends Layout {
  readonly setups: Pair<Design>
}

/** A duel between two cars in the physics world. Call free() when finished with it. */
export class Match {
  readonly duel: Duel
  private readonly starts: Pair<Start>
  private readonly rollover = new RecoveryTracker()
  private world: Grounds
  private readonly arena?: Arena

  constructor(loadouts: Pair<Loadout>, starts: Pair<Start>, seconds: number, arena?: Arena) {
    // Copy the designs, so editing one in the garage cannot change the car on a rematch.
    this.arena = structuredClone(arena)
    this.duel = new Duel(loadouts, seconds)
    const placed = starts.every(({ x, z, heading }) => [x, z, heading].every(Number.isFinite))
    check(placed, 'start position and heading must be finite')
    this.starts = starts
    this.world = this.spawn()
  }

  get grounds() {
    return this.world
  }

  /** Advance one tick. Driving continues after the result so a wreck can roll to rest. */
  step(crews: Pair<CrewCommand>): { impacts: Impact[]; reports: HitReport[]; recovered: Side[] } {
    const { duel, world } = this
    world.step([crews[0].drive, crews[1].drive], [duel.mobility(0), duel.mobility(1)])
    const poses = this.poses()
    const casts = duel.fire([crews[0].gun, crews[1].gun], poses).map((shot) => castShot(world, shot))
    const reports = duel.resolve(
      casts.flatMap(({ hit }) => hit ?? []),
      poses,
    )
    const recovered = this.recover()
    return { impacts: casts.map(({ impact }) => impact), reports, recovered }
  }

  poses(): Pair<Pose> {
    return [this.world.cars[0].snapshot(), this.world.cars[1].snapshot()]
  }

  recovery(): Pair<RecoveryStatus> {
    return this.rollover.snapshot()
  }

  /** Rebuild the world as well as the rules, so no motion or contact carries over. */
  rematch() {
    this.world.free()
    this.world = this.spawn()
    this.duel.rematch()
    this.rollover.reset()
  }

  free() {
    this.world.free()
  }

  private recover(): Side[] {
    const { duel, world } = this
    if (duel.result !== null) {
      this.rollover.reset()
      return []
    }
    const sample = (side: Side) => {
      const { body } = world.cars[side]
      return {
        rotation: body.rotation(),
        linearVelocity: body.linvel(),
        angularVelocity: body.angvel(),
        destroyed: duel.mobility(side) === 0,
      }
    }
    const due = this.rollover.update([sample(0), sample(1)], false)
    if (!due.length) return []
    const recovered: Side[] = []
    const occupied: OccupiedSpot[] = []
    for (const side of due) {
      const car = world.cars[side]
      const origin = car.body.translation()
      const heading = uprightHeading(car.body.rotation())
      const spot = findRecoverySpot(world, side, origin, heading, occupied)
      if (!spot) continue
      placeRecoveredCar(car, spot)
      this.rollover.complete(side)
      occupied.push({ handle: car.body.handle, spot })
      recovered.push(side)
    }
    return recovered
  }

  private spawn() {
    const grounds = this.arena ? new Grounds(this.arena) : new Grounds('A', 2)
    this.starts.forEach(({ x, z, heading }, i) => {
      const { body } = grounds.cars[i]
      body.setTranslation({ x, y: body.translation().y, z }, true)
      body.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true)
    })
    // Settle the displayed cars before the match clock starts, including on rematch.
    if (this.arena) for (let i = 0; i < 90; i++) grounds.step([idle, idle])
    return grounds
  }
}
