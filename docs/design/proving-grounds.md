# v0.1 field guide — The Proving Grounds

The facility is a permanent player mode and a developer test environment. Share the same vehicle definitions, tick loop and physics with competitive play. Keep diagnostic overlays optional.

## First runnable increment

1. Scaffold a TypeScript browser build and load Rapier. Display a flat surface, four wheel markers, a rigid chassis and a chase camera. Provide reset.
2. Drive with analog steering and triggers or keyboard equivalents. Add mouse and right-stick orbit, recenter and a visible speed readout.
3. Attach one movable mass to the body. Show total mass, center of mass and static axle loads. Save the baseline measurements before tuning.
4. Run the same course at two rendering rates. Record input and simulation ticks. Compare results and profile before investing in art.

## Expand toward the milestone

Use the yellow No. 27 as a reference. Start with a front-engine, rear-drive coupe, independent suspension and simple torque curve. A 1,500 kg car with a 350 hp V8 and five-speed gearbox is a tuning proposal. Manual selection and automatic shifting can use the same ratios.

Reserve roughly 1 km square for the eventual facility. Lay out a straight with braking markers, a constant-radius turn, a slalom and staggered bumps first. Add grade changes, banked oval, ramps, dirt, gravel, crash barriers and a garage entrance as tests require them. Leave weapon and opponent work to v0.2.

## Repeatable ballast test

| Run | Change | Look for |
| --- | --- | --- |
| A | Reference car on level pavement | Stable ride height and corner loads after settling |
| B | Add a known mass close to the front axle | Higher total load, more front spring compression and reduced acceleration under equal drive force |
| C | Move that same mass rearward | Same total mass as B, rearward load shift and a measurable handling change |
| D | Raise the mass without moving it longitudinally | Comparable static axle loads to C, altered roll response during cornering |

Reset tires, starting pose, gear, surface and aids between trials. Record acceleration time, stopping distance from a fixed speed, turning radius and suspension travel. Braking distance depends on available grip and brake torque, so measure it rather than assuming a direction.

## Instrumentation

Give players speed, RPM, weight distribution and before/after runs. Add development overlays for wheel loads, compression, slip, center of mass, force vectors, torque, tick time and frame time. Restrict diagnostics in competition according to the rules.

Finish the [wheel stress tests](../systems/vehicle-physics.md) and [graphics benchmarks](performance-targets.md). Note unresolved controller or hardware issues before expanding scope.

## First measurements

Build `0.1.0-dev.2` uses Rapier 3D compat 0.21.0 at 60 ticks/s. The [preset](../../src/sim/spec.ts) combines a 1,190 kg shell and running gear, 235 kg engine and 75 kg driver. Rapier combines cuboid mass properties and offsets separately from the collision hull. The 250 kg test mass sits 1.20 m ahead of or behind the axle midpoint. D raises it 0.92 m above C. Spring and damper rates stay fixed across setups.

Press **T** to start the [trial](../../src/sim/trial.ts) from a fresh world. Allow three seconds for the springs to settle. The controller applies full throttle to the first tick at or above 50 km/h, brakes to below 0.1 m/s, accelerates to 10 m/s, then coasts at 55% right steering for three seconds and brakes again. The radius fits the three positions at one-second intervals in the turn. Roll is the peak absolute tilt in that turn. The 60 Hz threshold introduces small speed differences at brake onset.

| Setup | Front / rear compression | 0–50 km/h | Stop | Turn radius | Peak roll |
| --- | --- | --- | --- | --- | --- |
| A · Stock | 100 / 84 mm | 2.02 s | 10.04 m | 12.95 m | 3.36° |
| B · Front | 130 / 85 mm | 2.33 s | 11.42 m | 13.91 m | 3.64° |
| C · Rear | 101 / 115 mm | 2.18 s | 10.72 m | 12.02 m | 3.97° |
| D · Raised rear | 101 / 115 mm | 2.18 s | 10.94 m | 11.83 m | 5.06° |

The front load increases settling compression by about 30 mm. Moving that load aft gives the driven wheels more traction, cuts 0.15 s from the sprint and tightens the measured turn by 1.89 m. Raising it increases peak roll by about 1.1° with little change in static compression. In a separate stress run from 15 m/s, setup D tipped under sustained full steering. Press **R** to recover. These numbers describe this prototype on level pavement.

The [stock controller comparison](../systems/vehicle-physics.md#stock-wheel-evaluation) explains why these results replace the original `0.1.0-dev.1` baseline. Rapier still handles wheel contact and suspension. RealCar applies the tire forces.

The [headless tests](../../tests/grounds.test.ts) record the front-ballast commands by tick. At simulated 30 and 144 Hz they require identical snapshots and event ticks in the same runtime. The [browser test](../../tests/browser.ts) runs A and B with Chrome offline. The [graphics runs](performance-targets.md) cover a separate straight-line route at two display rates. Cross-platform determinism is unverified.

### Wheel probes

Run `npm test -- --reporter=verbose --silent=false tests/stress.test.ts` for the three-second probes. After settling, the stock car crept 0.055 m on a 5° grade with the handbrake applied. At 5 m/s the steering probe displaced the car 8.62 m right. Braking while turning from 12 m/s brought it to rest. The 80 mm staggered steps produced a peak reported wheel load of 8.12 kN with all four rays in contact.

An off-center 5,900 N·s lateral impulse moved the body 2.07 m sideways. Moving the front-left ray out of reach left three contacts. The 50 km/h barrier probe saw a peak single-tick velocity change of 13.86 m/s and no pass-through. The lost-contact case approximates a missing wheel. The rectangular bumps test top contact, leaving sidewall contact with sharp curbs open.

### Limits of this build

Use **I** for static axle loads, center of mass relative to the body origin, wheel loads, compression, side force, estimated slip angle and timing. An asterisk marks lost contact. The controller supplies wheel rotation and suspension length. The lateral slip estimate uses the velocity at each ground contact with a 0.5 m/s floor on the longitudinal speed. Wheel rotation is visual and does not model wheelspin or lockup. Force-vector overlays, a visible driver, audio, physical gamepad tuning and broader hardware checks remain open. The cones, flags and light poles are visual guides. Collision geometry covers the ground, bumps, barriers and building bases.
