import R from '@dimforge/rapier3d-compat'
import { idle } from '../sim/drive.ts'
import { dt } from '../sim/spec.ts'
import type { Grounds, Pose } from '../sim/world.ts'
import { clamp, toBody, toWorld, type Vec3 } from './math.ts'
import type { CrewCommand } from './match.ts'

// The driver may look around the open yard, but cannot see through obstacles.
export function sight(grounds: Grounds, eye: Vec3, target: Vec3) {
  const delta = { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z }
  const hit = grounds.world.castRay(
    new R.Ray(eye, delta),
    1,
    true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,
    undefined,
    undefined,
    grounds.cars[1].body,
  )
  return hit?.collider.parent()?.handle === grounds.cars[0].body.handle ? delta : null
}

export class Pursuit {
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
    const approaching = distance > 13 || Math.abs(angle) > 0.25
    this.stuck = approaching && speed < 0.55 && !this.backing ? this.stuck + interval : 0
    if ((this.stuck > 1 || distance < 6) && rearClear) this.backing = 1.4
    this.backing = rearClear ? Math.max(0, this.backing - interval) : 0

    // Close the gap, slow for tight turns and settle the suspension to fire.
    const target = !visible ? 4 : approaching ? Math.min(13, 5 + distance * 0.22, 14 - 8 * Math.abs(turn)) : 0
    const reversing = this.backing > 0
    // Give the other driver a chance to turn away between bursts.
    const linedUp = !!visible && Math.abs(angle) < 0.3 && distance < 34
    const fire = linedUp && this.burst < 6
    this.burst = linedUp ? (this.burst + 1) % 10 : 0
    this.command = {
      drive: {
        steer: !visible ? 0.8 : reversing ? -turn : turn,
        throttle: reversing ? 0 : clamp((target - self.speed) * 0.27, 0, 1),
        brake: reversing ? 0.85 : clamp((self.speed - target - 0.25) * 0.4, 0, 1),
        handbrake: false,
      },
      gun: { aim: visible, fire },
    }
    return this.command
  }

  drive(grounds: Grounds, self: Pose, opponent: Pose) {
    const rear = toWorld(self.rotation, { x: 0, y: 0, z: 1 })
    const blocked = grounds.world.castRay(
      new R.Ray(self.position, rear),
      6,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      grounds.cars[1].body,
    )
    return this.update(self, sight(grounds, self.position, opponent.position), !blocked)
  }
}
