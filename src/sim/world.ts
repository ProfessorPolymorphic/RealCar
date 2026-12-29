import { maxLoad, applyTireForces } from './tires.ts'
import R from '@dimforge/rapier3d-compat'
import { Drive, type DriverCommand } from './drive.ts'
import { derive } from '../parts/blueprint.ts'
import { barriers, blueprintOf, bumps, dt, gravity, hullHalfWidth, radius, rest, wheels, type Design } from './spec.ts'

export class Car {
  readonly body: R.RigidBody
  readonly controller: R.DynamicRayCastVehicleController
  private forces: ReturnType<typeof applyTireForces> = []
  readonly drive = new Drive()
  readonly spec: ReturnType<typeof derive>

  constructor(world: R.World, design: Design, x: number) {
    this.spec = derive(blueprintOf(design))
    const body = (this.body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, 0.62, 0)
        .setCanSleep(false)
        .setCcdEnabled(true)
        .setAngularDamping(0.25),
    ))
    world.createCollider(R.ColliderDesc.cuboid(hullHalfWidth, 0.28, 2.26).setMass(0), body)
    world.createCollider(
      R.ColliderDesc.cuboid(0.76, 0.24, 0.93).setTranslation(0, 0.52, 0.22).setMass(0),
      body,
    )
    // The mass-only boxes let Rapier combine offset inertia tensors. The hull is massless.
    for (const { half, x, y, z, rotation, mass } of this.spec.parts) {
      world.createCollider(
        R.ColliderDesc.cuboid(half[0], half[1], half[2])
          .setTranslation(x, y, z)
          .setRotation(rotation)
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
      c.setWheelMaxSuspensionForce(i, maxLoad)
      // Use Rapier for ground queries and suspension only. Leave the motor and brake at zero.
      c.setWheelSideFrictionStiffness(i, 0)
    })
  }

  get speed() {
    const { x, y, z, w } = this.body.rotation()
    const v = this.body.linvel()
    return -2 * (x * z + w * y) * v.x - 2 * (y * z - w * x) * v.y - (1 - 2 * (x * x + y * y)) * v.z
  }

  apply(command: DriverCommand, power?: number) {
    const speed = this.speed
    const demand = this.drive.update(command, speed, power)
    const c = this.controller
    for (let i = 0; i < 2; i++) c.setWheelSteering(i, -this.drive.angle)
    const v = this.body.linvel()
    const scale = -0.47 * Math.hypot(v.x, v.z) * dt
    this.body.applyImpulse({ x: v.x * scale, y: 0, z: v.z * scale }, true)
    c.updateVehicle(dt, R.QueryFilterFlags.EXCLUDE_SENSORS)
    this.forces = applyTireForces(this.body, c, demand, speed)
  }

  snapshot() {
    const c = this.controller
    const q = this.body.rotation()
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
        load: this.forces[i]?.load ?? 0,
        contact: c.wheelIsInContact(i),
        slip: this.forces[i]?.slip ?? 0,
        spin: c.wheelRotation(i) ?? 0,
        side: this.forces[i]?.side ?? 0,
        forward: this.forces[i]?.forward ?? 0,
      })),
    }
  }
}

export type Pose = ReturnType<Car['snapshot']>

export interface Layout {
  readonly setups: readonly Design[]
  readonly walls: readonly (typeof barriers)[number][]
}

export class Grounds {
  readonly world = new R.World({ x: 0, y: -gravity, z: 0 })
  readonly cars: Car[]
  tick = 0

  /** Build the test course for copies of one design, or a layout with its own walls and cars. */
  constructor(design: Design | Layout, count = 1) {
    this.world.timestep = dt
    this.world.createCollider(R.ColliderDesc.cuboid(500, 1, 500).setTranslation(0, -1, 0))
    const { walls, setups } = typeof design === 'object' && 'setups' in design
      ? design
      : { walls: [...bumps, ...barriers], setups: Array<Design>(count).fill(design) }
    for (const b of walls) {
      this.world.createCollider(
        R.ColliderDesc.cuboid(b.width / 2, b.height / 2, b.length / 2).setTranslation(b.x, b.height / 2, b.z),
      )
    }
    this.cars = setups.map((car, i) => new Car(this.world, car, (i - (setups.length - 1) / 2) * 3.1))
  }

  /** Advance one tick. Power is the share of engine torque each car has left, full by default. */
  step(commands: readonly DriverCommand[], power: readonly number[] = []) {
    for (const [i, car] of this.cars.entries()) car.apply(commands[i], power[i])
    this.world.step()
    this.tick++
  }

  free() {
    this.world.free()
  }
}
