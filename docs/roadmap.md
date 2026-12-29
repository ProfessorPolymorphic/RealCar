# RealCar roadmap

[Decisions](decisions.md) · [First development session](design/proving-grounds.md)

Each version describes a playable outcome and a test for deciding what to improve next. No version has shipped. The sequence is a plan, with no delivery dates.

## v0.1 — The Proving Grounds

Build a desktop browser driving test with TypeScript, Vite, Three.js and Rapier. Include gamepad and keyboard/mouse, chase and orbit cameras, suspension, tires, basic engine and gears, movable ballast, telemetry and a repeatable course. Test four physics bodies with vehicle controllers and representative graphics early.

**Check** — can someone enjoy driving a single car, predict the result of moving ballast and repeat the test? Record [performance](design/performance-targets.md) and decide whether the stock wheel controller is adequate.

## v0.2 — The First Duel

Try two presets in a small yard with one fixed gun, a limited-arc alternative, directional armor, simple damage and one pursuing AI. Add two-player split-screen, a match clock, a result and immediate rematch.

**Progress** — [Solo and two-player duels](../README.md#first-duel) are playable offline. The HUD uses one upright type family and keeps key lists in Controls. A flipped car now [recovers](systems/competition-rules.md#first-duel-rollover-recovery) after three seconds. In the [AI balance report](design/duel-balance.md) the Bruiser wins every round, so balance needs human evidence next. Physical controller checks, balance tuning and the human playtest remain open.

**Check** — use the [duel playtest](game-design.md). Look for different tactics, understood losses and voluntary rematches. Address camera confusion and helpless endgames here.

## v0.25 — First graphics upgrade

This is a design milestone between the duel and the garage. Use the [No. 27 references](design/visual-direction.md) to improve the car silhouette, wheels, surfaces, lighting, shadows and terrain while preserving the fixed-tick simulation and offline build. The first pass uses original Three.js geometry and generated materials in both playable modes.

**Check** — inspect the wheel openings, bodywork and mounted hardware in orbit and at the duel setup. Read the road, opponents and instruments from both sides of a split-screen match. Compare the [frame times](design/performance-targets.md) for one, two and four views and repeat the driving trials. Review the look in motion with players before settling the close-up detail for the garage.

## v0.3 — The Engineering Garage

Expose the parts model through a spatial editor with detailed, individually selectable mechanical components. Include hardpoints, placement volumes, individual armor panels, clearance feedback, power, cost, axle loads, saved blueprints and rapid test drives.

**Progress** — The [parts catalog and blueprint format](systems/vehicle-construction.md#current-implementation) are in place and supply the four existing setups. The simulation can drive any blueprint, and blueprints can be validated, exported and saved in the browser. An [inspection prototype](design/garage-prototype.md) tests selecting parts in 3D. No screen connects these yet. Moving parts, clearance checks, save and load controls and test drives remain open.

**Check** — build two viable cars on the same chassis. Save, reload and verify that placements, derived values and handling survive the round trip.

## v0.4 — Destruction

Add layered armor, localized failures, cooling and electrical dependencies, detachable parts, visible damage, seated occupants, injuries and protective gear.

**Check** — replay a controlled impact with different part locations and safety equipment. Explain changes in vehicle function and crew outcome from the recorded damage.

## v0.5 — Weapons and Electronics

Expand ammunition, weapon classes, recoil, pivots, turrets, sights, targeting computers, sensors and countermeasures.

**Check** — demonstrate that mount limits constrain both manual and assisted fire. Remove or disable each aid and confirm that its benefit disappears.

## v0.6 — The Arena

Target the first public playtest here. Refine arena lighting and environmental effects. Add four-car matches, multiple arenas, AI skill and personality, up to four local views, cooperative stations, budgets, configurable rules, spectator cameras, statistics and basic replays.

**Check** — complete and restart solo, split-screen and shared-vehicle matches. Measure the busiest four-view scene. Confirm that each station controls only its assigned equipment.

## v0.7 — The Championship

Expand chassis and parts, championship events, persistent garages, repair and salvage costs, recruitment, progression and vehicle sharing.

**Check** — resume a saved championship after a loss. Reconcile funds, crew, damaged parts and available replacements. Validate imported designs.

## v0.8 — Connected Combat

Bring up LAN and private online matches, authoritative hosting, remote cooperative stations, spectator support and server-side build validation.

**Check** — compare outcomes under latency, disconnect and reconnect. Reject invalid designs and commands. Local sessions must still work without a service.

## v0.9 — Hardcore Survival

Explore evacuation, on-foot cover, extraction, crew rescue, persistent injuries, optional permanent death and physics-based ragdolls. Prioritize playable abandonment and extraction if articulated bodies prove too expensive.

**Check** — allow a surviving occupant to escape a disabled vehicle under the relevant rules. Record the lost car and recovered crew independently.

## v1.0 — Release target

Refine handling, balance, content, campaign, accessibility, tutorials and engineering guides. Stabilize multiplayer and saves, optimize graphics and expand regression coverage.

**Check** — reproduce a build on both development machines, run the supported hardware and input matrix, and publish known limits with measured results.

[Future research](research/future-experiments.md) stays outside the release criteria.
