import R from '@dimforge/rapier3d-compat'
import { idle } from '../sim/drive.ts'
import { dt, hullHalfWidth } from '../sim/spec.ts'
import type { Grounds, Pose } from '../sim/world.ts'
import { clamp, toBody, toWorld, type Vec3 } from './math.ts'
import type { Duel, Pair, Side } from './duel.ts'
import type { Mount } from './weapon.ts'
import type { CrewCommand } from './match.ts'

// The driver may look around the open yard, but cannot see through obstacles.
export function sight(grounds: Grounds, eye: Vec3, target: Vec3, side: Side) {
  const delta = { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z }
  const hit = grounds.world.castRay(
    new R.Ray(eye, delta),
    1,
    true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,
    undefined,
    undefined,
    grounds.cars[side].body,
  )
  return hit?.collider.parent()?.handle === grounds.cars[1 - side].body.handle ? delta : null
}

export class Pursuit {
  private readonly mount: Mount
  private readonly side: Side

  constructor(duel: Duel, side: Side = 1) {
    this.mount = duel.mount(side)
    this.side = side
  }

  private reaction = Math.round(0.55 / dt)
  private burst = 0
  private stuck = 0
  private backing = 0
  private command: CrewCommand = { drive: idle, gun: { aim: null, fire: false } }

  update(self: Pose, visible: Vec3 | null, rearClear: boolean): CrewCommand {
    if (--this.reaction > 0) return this.command
    // Keep eight ticks between steering and fire decisions.
    this.reaction = 8
    const interval = this.reaction * dt
    const local = visible && toBody(self.rotation, visible)
    const angle = local ? Math.atan2(local.x, -local.z) : 0
    const distance = local ? Math.hypot(local.x, local.z) : Infinity
    const turn = clamp(angle * 2.6, -1, 1)
    const speed = Math.abs(self.speed)
    // Aim from the installed pivot. Only park when a reachable shot crosses
    // the target, leaving a margin for motion between steering decisions.
    const { position, heading, arc } = this.mount
    const aim = local && { x: local.x - position.x, y: local.y - position.y, z: local.z - position.z }
    const bearing = aim ? Math.atan2(aim.x, -aim.z) - heading : 0
    const error = Math.abs(Math.atan2(Math.sin(bearing), Math.cos(bearing)))
    const tolerance = aim ? Math.atan2(0.8 * hullHalfWidth, Math.hypot(aim.x, aim.z)) : 0
    const reachable = !!aim && error <= arc / 2 + tolerance
    const approaching = distance > 13 || !reachable
    this.stuck = approaching && speed < 0.55 && !this.backing ? this.stuck + interval : 0
    if ((this.stuck > 1 || distance < 6) && rearClear) this.backing = 1.4
    this.backing = rearClear ? Math.max(0, this.backing - interval) : 0

    // Close the gap, slow for tight turns and settle the suspension to fire.
    const cruise = Math.min(13, 5 + distance * 0.22, 14 - 8 * Math.abs(turn))
    const target = !visible ? 4 : !approaching ? 0 : distance <= 13 && Math.abs(angle) < 0.45 ? 2.5 : cruise
    const reversing = this.backing > 0
    // Give the other driver a chance to turn away between bursts.
    const linedUp = reachable && distance < 34
    const fire = linedUp && this.burst < 6
    this.burst = linedUp ? (this.burst + 1) % 10 : 0
    this.command = {
      drive: {
        steer: !visible ? 0.8 : reversing ? -turn : turn,
        throttle: reversing ? 0 : clamp((target - self.speed) * 0.27, 0, 1),
        brake: reversing ? 0.85 : clamp((self.speed - target - 0.25) * 0.4, 0, 1),
        handbrake: false,
      },
      gun: { aim: aim && toWorld(self.rotation, aim), fire },
    }
    return this.command
  }

  drive(grounds: Grounds, poses: Pair<Pose>) {
    const self = poses[this.side]
    const opponent = poses[1 - this.side]
    const { x, z } = toWorld(self.rotation, { x: 0, y: 0, z: 1 })
    // Chassis pitch must not make level pavement look like a rear obstacle.
    const length = Math.hypot(x, z)
    if (length < 1e-6) return this.update(self, null, false)
    const rear = { x: x / length, y: 0, z: z / length }
    const blocked = grounds.world.castRay(
      new R.Ray(self.position, rear),
      6,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      grounds.cars[this.side].body,
    )
    return this.update(self, sight(grounds, self.position, opponent.position, this.side), !blocked)
  }
}
