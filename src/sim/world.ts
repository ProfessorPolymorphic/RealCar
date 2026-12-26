import R from '@dimforge/rapier3d-compat'
import { Drive, type DriverCommand } from './drive.ts'
import { barriers, bumps, dt, gravity, radius, rest, specification, wheels, type Setup } from './spec.ts'

export class Car {
  readonly body: R.RigidBody
  readonly controller: R.DynamicRayCastVehicleController
  readonly drive = new Drive()
  readonly spec: ReturnType<typeof specification>

  constructor(world: R.World, setup: Setup, x: number) {
    this.spec = specification(setup)
    const body = (this.body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, 0.62, 0)
        .setCanSleep(false)
        .setCcdEnabled(true)
        .setAngularDamping(0.25),
    ))
    world.createCollider(R.ColliderDesc.cuboid(0.96, 0.28, 2.26).setMass(0), body)
    world.createCollider(
      R.ColliderDesc.cuboid(0.76, 0.24, 0.93).setTranslation(0, 0.52, 0.22).setMass(0),
      body,
    )
    // The mass-only boxes let Rapier combine offset inertia tensors. The hull is massless.
    for (const { half, y, z, mass } of this.spec.parts) {
      world.createCollider(
        R.ColliderDesc.cuboid(half[0], half[1], half[2])
          .setTranslation(0, y, z)
          .setMass(mass)
          .setSensor(true)
          .setCollisionGroups(0),
        body,
      )
    }
    body.recomputeMassPropertiesFromColliders()
    const c = (this.controller = world.createVehicleController(body))
    c.indexUpAxis = 1
    c.setIndexForwardAxis = 2
    wheels.forEach((point, i) => {
      c.addWheel(point, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, rest, radius)
      // Rapier multiplies spring and damper settings by the whole vehicle mass.
      c.setWheelSuspensionStiffness(i, 38000 / this.spec.mass)
      c.setWheelSuspensionCompression(i, 3100 / this.spec.mass)
      c.setWheelSuspensionRelaxation(i, 4400 / this.spec.mass)
      c.setWheelMaxSuspensionTravel(i, 0.21)
      c.setWheelMaxSuspensionForce(i, 24000)
      c.setWheelFrictionSlip(i, 1.25)
      c.setWheelSideFrictionStiffness(i, 1)
    })
  }

  get speed() {
    const { x, y, z, w } = this.body.rotation()
    const v = this.body.linvel()
    return -2 * (x * z + w * y) * v.x - 2 * (y * z - w * x) * v.y - (1 - 2 * (x * x + y * y)) * v.z
  }

  apply(command: DriverCommand) {
    const speed = this.speed
    const { force, pedal, handbrake, coasting } = this.drive.update(command, speed)
    const c = this.controller
    for (let i = 0; i < 4; i++) {
      const rear = i >= 2
      c.setWheelSteering(i, rear ? 0 : -this.drive.angle)
      c.setWheelEngineForce(i, rear && !handbrake ? force / 2 : 0)
      const drag = coasting ? 55 + (rear ? 14 * Math.abs(speed) : 0) : 0
      c.setWheelBrake(i, dt * (rear && handbrake ? 8000 : pedal * (rear ? 2900 : 4800) + drag))
      c.setWheelSideFrictionStiffness(i, rear && handbrake ? 0.12 : 1)
    }
    const v = this.body.linvel()
    const scale = -0.47 * Math.hypot(v.x, v.z) * dt
    this.body.applyImpulse({ x: v.x * scale, y: 0, z: v.z * scale }, true)
    c.updateVehicle(dt, R.QueryFilterFlags.EXCLUDE_SENSORS)
  }

  // Estimate lateral slip from the ground-point velocity, in the wheel's yaw frame.
  // This is diagnostic only. The stock controller does not model free tire spin.
  private slip(i: number, heading: number) {
    const point = this.controller.wheelContactPoint(i)
    if (!point || !this.controller.wheelIsInContact(i)) return 0
    const v = this.body.velocityAtPoint(point)
    const angle = heading + (this.controller.wheelSteering(i) ?? 0)
    const lateral = v.x * Math.cos(angle) - v.z * Math.sin(angle)
    const forward = -v.x * Math.sin(angle) - v.z * Math.cos(angle)
    return Math.atan2(lateral, Math.max(0.5, Math.abs(forward)))
  }

  snapshot() {
    const c = this.controller
    const q = this.body.rotation()
    const heading = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.y * q.y + q.x * q.x))
    return {
      position: this.body.translation(),
      rotation: q,
      speed: this.speed,
      rpm: this.drive.rpm,
      gear: this.drive.gear,
      torque: this.drive.torque,
      angle: this.drive.angle,
      wheels: wheels.map((_, i) => ({
        compression: rest - (c.wheelSuspensionLength(i) ?? rest),
        load: c.wheelSuspensionForce(i) ?? 0,
        contact: c.wheelIsInContact(i),
        slip: this.slip(i, heading),
        spin: c.wheelRotation(i) ?? 0,
        side: (c.wheelSideImpulse(i) ?? 0) / dt,
      })),
    }
  }
}

export type Pose = ReturnType<Car['snapshot']>

export class Grounds {
  readonly world = new R.World({ x: 0, y: -gravity, z: 0 })
  readonly cars: Car[]
  tick = 0

  constructor(setup: Setup, count = 1) {
    this.world.timestep = dt
    this.world.createCollider(R.ColliderDesc.cuboid(500, 1, 500).setTranslation(0, -1, 0))
    for (const b of [...bumps, ...barriers]) {
      this.world.createCollider(
        R.ColliderDesc.cuboid(b.width / 2, b.height / 2, b.length / 2).setTranslation(b.x, b.height / 2, b.z),
      )
    }
    this.cars = Array.from(
      { length: count },
      (_, i) => new Car(this.world, setup, (i - (count - 1) / 2) * 3.1),
    )
  }

  step(commands: readonly DriverCommand[]) {
    for (const [i, car] of this.cars.entries()) car.apply(commands[i])
    this.world.step()
    this.tick++
  }

  free() {
    this.world.free()
  }
}
