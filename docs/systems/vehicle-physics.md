# Vehicle physics

[Architecture](../architecture.md) · [Test course](../design/proving-grounds.md)

Start with one rigid chassis and four independent raycast wheels. Keep Rapier for body motion and contact while evaluating its vehicle controller. Use meters, kilograms, seconds and radians internally. Label display conversions explicitly.

## From parts to handling

- Sum part masses. Compute the center of mass as the sum of each mass times its position divided by total mass. Update inertia for part orientations and offsets. Avoid counting the same mass in the chassis and its colliders.
- Calculate suspension compression and velocity at each wheel. Tune springs, damping, travel limits, ride height and anti-roll response. Measure resulting load transfer before adding any correction.
- Map torque through gearing, differential and driven axles. Expand from rear drive to front and all-wheel drive. Include shifts, engine braking, drag and rolling resistance.
- Evaluate longitudinal slip, slip angle and combined grip under braking or acceleration on different surfaces. Apply brake, steering and tire failures where they occur.
- Feed collision impulses and recoil through their physical locations. A force away from the center of mass should also affect rotation.

[Car](../../src/sim/world.ts) builds from a preset letter or any [blueprint](vehicle-construction.md#current-implementation), alone or in a duel. Every part adds its mass at its installed position and rotation. [Tests](../../tests/blueprint-driving.test.ts) compare the mass, center of mass and inertia of off-center and turned plates with hand-derived values, check side-to-side wheel loads at rest and confirm that mirrored builds drive mirrored paths. Wheel positions, the collision hull and the engine's output still come from fixed values. Moving the engine changes the balance and leaves the drivetrain alone.

## Stock wheel evaluation

The [tire calculation](../../src/sim/tires.ts) applies steering, drive and braking forces at each ground contact. Rapier 0.21.0 still runs the suspension, wheel rays, chassis and collisions. Its built-in motor, brake and side impulses are zero. Tests check for double-counting.

### Why change the tire calculation?

In build `0.1.0-dev.1`, the stock handbrake generated 2.50 N of braking force per newton of rear load with the friction setting at 1.25. In a separate turn the outside wheels gained only about 11% of the simple load-transfer estimate (mass × lateral acceleration × center-of-mass height ÷ track width) on A, C and D. Halving the friction setting corrected the straight-line ratio but left the transfer near 11%. The original [trial](../design/proving-grounds.md#first-measurements) showed just 0.46° and 0.55° of roll for C and D.

Build `0.1.0-dev.2` limits the combined longitudinal and lateral force at each tire to 1.25 times the current normal load. Suspension load is capped at 24 kN per wheel. The provisional cornering stiffness is 48 kN/rad, reduced to 6 kN/rad at the rear under handbraking. The model limits damping near zero speed and samples all four wheel velocities before applying impulses. It assumes stationary pavement. Independent wheel angular dynamics, moving contact surfaces and calibration against real tires remain open.

### Repeatable checks

Run `npm test -- --reporter=verbose --silent=false tests/handling.test.ts`. Settle for three seconds, start at 15 m/s and coast with 35% right steering. Average ticks 61–120 of the turn. The simple estimate assumes the contact positions stay fixed under the body. A second check uses the measured distance from each contact to the center of mass to account for body roll.

| Setup | Lateral acceleration | Measured transfer | Simple estimate | Measured / expected roll moment |
| --- | --- | --- | --- | --- |
| A | 7.08 m/s² | 3,630 N | 3,363 N | 1.000 |
| B | 5.54 m/s² | 3,252 N | 2,981 N | 0.999 |
| C | 7.37 m/s² | 4,359 N | 3,994 N | 1.000 |
| D | 7.01 m/s² | 5,336 N | 4,793 N | 0.997 |

The handbrake probe uses the same initial speed and measures deceleration over ticks 31–60. Subtracting aerodynamic drag and front rolling resistance leaves 6,789 N of rear braking on 5,431 N of rear load, a ratio of 1.25. Other tests check combined steering and pedal demand and zero traction at a lifted driven wheel. The [slope probe](../design/proving-grounds.md#wheel-probes) still shows creep.

During v0.1 test a parked car on a slope, low-speed steering, braking in a turn, curbs, a sideways blow, a raised center of mass and a simulated lost tire. Include a repeatable 50 km/h barrier run. Record contact flags, loads, slip, body pose and unexpected impulses.

A single ray samples one line under a wheel. It can miss side contact and abrupt edges. If normal course obstacles repeatedly snag the car, or grip remains unstable after a bounded tuning pass, reproduce the smallest failure. Compare a smoother collision proxy, an alternative ground query or custom tire forces against the same inputs. Change only the failing layer and remeasure tick cost.

Tire heat, wear, fluid slosh, detailed linkages and soft-body deformation are deferred. Keep driving aids such as ABS, traction control, stability control and active suspension dependent on installed equipment.
