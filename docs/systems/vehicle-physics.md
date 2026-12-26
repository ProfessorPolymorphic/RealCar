# Vehicle physics

[Architecture](../architecture.md) · [Test course](../design/proving-grounds.md)

Start with one rigid chassis and four independent raycast wheels. Keep Rapier for body motion and contact while evaluating its vehicle controller. Use meters, kilograms, seconds and radians internally. Label display conversions explicitly.

## From parts to handling

- Sum part masses. Compute the center of mass as the sum of each mass times its position divided by total mass. Update inertia for part orientations and offsets. Avoid counting the same mass in the chassis and its colliders.
- Calculate suspension compression and velocity at each wheel. Tune springs, damping, travel limits, ride height and anti-roll response. Measure resulting load transfer before adding any correction.
- Map torque through gearing, differential and driven axles. Expand from rear drive to front and all-wheel drive. Include shifts, engine braking, drag and rolling resistance.
- Evaluate longitudinal slip, slip angle and combined grip under braking or acceleration on different surfaces. Apply brake, steering and tire failures where they occur.
- Feed collision impulses and recoil through their physical locations. A force away from the center of mass should also affect rotation.

## Stock wheel evaluation

Keep the stock Rapier controller for the flat driving test. The [first measurements](../design/proving-grounds.md#first-measurements) resolve the load and roll differences. The parked slope probe still shows creep. Revisit holding torque and single-ray contact before adding grades or relying on wheel side contact. The prototype estimates lateral slip at the ground point. Longitudinal tire slip and combined grip need separate validation.

During v0.1 test a parked car on a slope, low-speed steering, braking in a turn, curbs, a sideways blow, a raised center of mass and a simulated lost tire. Include a repeatable 50 km/h barrier run. Record contact flags, loads, slip, body pose and unexpected impulses.

A single ray samples one line under a wheel. It can miss side contact and abrupt edges. If normal course obstacles repeatedly snag the car, or grip remains unstable after a bounded tuning pass, reproduce the smallest failure. Compare a smoother collision proxy, an alternative ground query or custom tire forces against the same inputs. Change only the failing layer and remeasure tick cost.

Tire heat, wear, fluid slosh, detailed linkages and soft-body deformation are deferred. Keep driving aids such as ABS, traction control, stability control and active suspension dependent on installed equipment.
