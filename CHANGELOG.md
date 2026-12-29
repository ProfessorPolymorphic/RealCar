# RealCar changelog

## Unreleased — Garage foundations and duel recovery

- Added a versioned [parts catalog and blueprints](docs/systems/vehicle-construction.md#current-implementation). Setups A to D are now blueprints with derived mass, center of mass, axle loads and placeholder cost. Driving is unchanged.
- Cars and duels can now be built from any blueprint, including off-center and turned parts. Setups A to D drive exactly as before. No screen offers this yet.
- Added [validation, JSON export and local saves](docs/systems/vehicle-construction.md#current-implementation) for blueprints, ready for the garage editor.
- Added a development-only [garage inspection page](docs/design/garage-prototype.md) for selecting No. 27 parts in 3D and comparing axle loads across the four setups.
- Added [rollover recovery](docs/systems/competition-rules.md#first-duel-rollover-recovery) to the duel. A flipped car is set back on its wheels after three seconds, with a countdown and no repairs.
- Added a repeatable [AI-against-AI balance report](docs/design/duel-balance.md). The Bruiser wins all 160 rounds against the current pursuing driver. No balance values changed.
- Moved the browser test from hosted Mac runners to a [local step](AGENTS.md#verification) before merging.

## Unreleased — Local duel and first graphics pass

- Added [two-player split-screen](README.md#two-players-on-one-screen) with independent cameras, aim and driving controls, shared match results and a rematch. The offline check covers keyboard input, two simulated gamepads and disconnection.
- Fixed repeated menu actions on gamepad reassignment, restored controller assignments on reconnect where identifiable and added a player check to the pause screen. Fixed the Firefox slash shortcut conflict and cleared pending camera movement before reset.
- Simplified the HUD and signs to upright Barlow, moved shortcuts into Controls and kept the UTF-8 declaration ahead of the embedded licenses.
- Added a [graphics milestone](docs/roadmap.md) before the garage. Refined bodywork, wheels, paint, asphalt, trackside structures, cliffs, sky and shadows. Added a two-view benchmark.

## Unreleased — The First Duel

- Added a [solo duel](README.md#first-duel) against a pursuing driver in an enclosed yard. Pick the Bruiser or Flanker and compare a fixed machine gun with a limited pivot.
- Connected the [duel rules](docs/systems/weapons-and-targeting.md#current-implementation) to two simulated cars. Added tracers, hit feedback, armor and torque readouts, a timer, results and immediate rematches.
- Fixed sustained pivot aim, mouse capture on pause and restart, and fixed-gun pursuit against nearby targets off the firing line. Added a pause before leaving a live duel and gamepad access to setup from pause and results.
- Added [repeatable yard tests](tests/combat/yard.test.ts) and offline Chrome coverage using keyboard, mouse and synthetic gamepad input.

## Unreleased — The Proving Grounds

- Added a standalone desktop browser build with a rear-drive coupe, a marked course, standard gamepad and keyboard/mouse input, chase and orbit cameras, reset and pause.
- Added four [ballast setups and measured trials](docs/design/proving-grounds.md#first-measurements), live suspension telemetry, headless replay checks and [graphics benchmarks](docs/design/performance-targets.md).
- Filtered resting trigger noise, corrected orbit direction and brake feedback, and kept held driving keys active on manual reset.
- Replaced the stock tire forces after [load-transfer and braking tests](docs/systems/vehicle-physics.md#stock-wheel-evaluation). Retained Rapier suspension and updated the ballast measurements.
- Recorded the toolchain, offline build and checks in the [README](README.md).

## Design review

- Adopted the [versioned roadmap](docs/roadmap.md), including a first duel before the garage editor and local play before networked competition.
- Recorded decisions on controls, construction, physics, equipment, crew, competition and offline play. Added architecture guidance, review summaries and a benchmark plan.
- Added five No. 27 scene concepts and the original style comparison. Preserved neural-driver training as a future experiment.

## Initial plan

The [first commit](https://github.com/ProfessorPolymorphic/RealCar/commit/275c863) proposed the browser stack, single-player arena and initial sequence of prototypes.
