# Simulation architecture

[Stack](technology.md) · [Controls](systems/controls-and-cameras.md) · [Connected play](systems/multiplayer.md)

The first target is a local match that can also run without a renderer. These boundaries describe responsibilities. Introduce modules as the prototype needs them.

## Data ownership

| Data | Owner | Lifetime |
| --- | --- | --- |
| Part definitions | Versioned catalog | Shared specifications, compatibility and costs |
| Blueprint | Garage or preset | Installed part IDs, transforms, crew stations and connections |
| Vehicle specification | Build validator | Recomputed mass properties, limits, fit and price for a ruleset |
| Match state | Simulation | Bodies, component condition, occupant state, equipment, clock and outcomes |
| Commands | Input adapters | Per tick, player and station, including AI or playback |
| Presentation | Local view | Camera, graphics quality, sound, controls and permitted displays |

The catalog, blueprints and specification live in [src/parts](../src/parts/blueprint.ts). The [construction guide](systems/vehicle-construction.md#current-implementation) lists what they cover so far. The build validator currently checks IDs, versions and the shape of loaded data. It does not check fit.

Keep the saved design separate from the damaged runtime instance. An arena reset rebuilds from the same specification. Campaign rules explicitly commit losses and repairs after the match.

## One fixed tick

1. Collect commands for the tick. Validate station ownership, ranges and operational equipment. Clear stale held actions after input loss.
2. Map commands to steering, drivetrain, braking and physical mount targets. Apply equipment limits and driver aids.
3. Update the wheel controller and apply forces once. Step the physics world using a fixed interval, initially 1/60 second.
4. Resolve contacts and hits in a stable order. Consume damage events once, update component and occupant states, and evaluate match rules.
5. Expose a read-only snapshot and events. Limit each driver’s observations to available senses and equipment. Interpolate previous and current poses for each viewport.

Use a bounded accumulator. In local play pause on extended tab suspension and reset elapsed time on resume. Track dropped catch-up time. A network client cannot pause the authoritative match.

## First reproducibility test

Record a scenario ID, build and catalog versions, initial blueprint, surface, seed and tick-indexed commands. Drive the same sequence headlessly and with rendering at different rates. Compare speed, position, wheel loads and event order within documented tolerances. Investigate drift before promising cross-platform replay. Later snapshots can correct accumulated differences.

## Keep the prototype small

Use a single local world with no server, persistence service or scene dependency in the simulation. Start with a single controllable station and a simple body. Separate the wheel calculation so a tire-model experiment can reuse collision handling, commands and measurements.
