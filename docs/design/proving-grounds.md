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
