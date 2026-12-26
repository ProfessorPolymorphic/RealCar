import type { DynamicRayCastVehicleController, RigidBody, Vector } from '@dimforge/rapier3d-compat'
import { dt, wheels } from './spec.ts'
import type { Drive } from './drive.ts'

const grip = 1.25
export const maxLoad = 24000

const dot = (a: Vector, b: Vector) => a.x * b.x + a.y * b.y + a.z * b.z
function cross(a: Vector, b: Vector) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }
}

type Demand = ReturnType<Drive['update']>
const unloaded = { load: 0, side: 0, forward: 0, slip: 0 }

export function applyTireForces(
  body: RigidBody,
  c: DynamicRayCastVehicleController,
  demand: Demand,
  speed: number,
) {
  const { x, y, z, w } = body.rotation()
  const heading = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y))
  const cornerMass = body.mass() / wheels.length
  // Sample every patch before applying any impulses, so left/right order cannot bias the result.
  const patches = wheels.map((_, i) => {
    if (!c.wheelIsInContact(i)) return null
    const point = c.wheelContactPoint(i)
    const normal = c.wheelContactNormal(i)
    if (!point || !normal) return null
    const load = Math.min(maxLoad, Math.max(0, c.wheelSuspensionForce(i) ?? 0))
    const angle = heading + (c.wheelSteering(i) ?? 0)
    const forward = cross(normal, { x: Math.cos(angle), y: 0, z: -Math.sin(angle) })
    const length = Math.hypot(forward.x, forward.y, forward.z)
    if (length < 1e-6) return null
    forward.x /= length
    forward.y /= length
    forward.z /= length
    const right = cross(forward, normal)
    const velocity = body.velocityAtPoint(point)
    const along = dot(forward, velocity)
    const across = dot(right, velocity)
    const slip = Math.atan2(across, Math.max(0.5, Math.abs(along)))
    const rear = i >= 2
    const locked = rear && demand.handbrake
    const drag = demand.coasting ? 55 + (rear ? 14 * Math.abs(speed) : 0) : 0
    const brake = locked ? 8000 : demand.pedal * (rear ? 2900 : 4800) + drag
    const drive = rear && !locked ? demand.force / 2 : 0
    // Limit low-speed damping to avoid reversing the velocity in one tick.
    const longitudinal = drive - Math.sign(along) * Math.min(brake, (Math.abs(along) * cornerMass) / dt)
    const stiffness = locked ? 6000 : 48000 // N/rad, reduced for the sliding rear axle
    const lateral =
      -Math.sign(across) * Math.min(stiffness * Math.abs(slip), (Math.abs(across) * cornerMass * 0.55) / dt)
    // Both axes consume the same friction budget at this contact.
    const requested = Math.hypot(longitudinal, lateral)
    const scale = requested > 0 ? Math.min(1, (grip * load) / requested) : 1
    return {
      point,
      forward,
      right,
      forces: { load, slip, forward: longitudinal * scale, side: lateral * scale },
    }
  })
  return patches.map((p) => {
    if (!p) return unloaded
    const { point, forward, right, forces } = p
    body.applyImpulseAtPoint(
      {
        x: (forward.x * forces.forward + right.x * forces.side) * dt,
        y: (forward.y * forces.forward + right.y * forces.side) * dt,
        z: (forward.z * forces.forward + right.z * forces.side) * dt,
      },
      point,
      true,
    )
    return forces
  })
}
