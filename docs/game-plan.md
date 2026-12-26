# Game plan and roadmap

[RealCar](../README.md) · [Technology choices](technology.md)

## What should a player feel?

The car you build should change how you fight. A reinforced front end invites a head-on pass. A damaged tire makes it harder to turn back for a second run. When the left armor is gone, keeping the right side toward an opponent becomes a tactical decision.

The design draws on the engineering choices of *Car Wars*, the persistent garage of *Autoduel*, the physical consequences of *BeamNG.drive*, the demolition competition of *Wreckfest* and the wasteland atmosphere of *Mad Max*. RealCar will use original vehicles, arenas and game content.

## First playable arena

| Element | Initial target |
| --- | --- |
| Setting | A roughly 300 × 300 meter industrial scrapyard with shipping containers, open lanes and cover |
| Match | One player against three AI drivers, last vehicle standing |
| Vehicle | One muscle car with configurable equipment presets |
| Controls | Keyboard driving, mouse aiming and firing, third-person chase camera |
| Weapons | A machine gun for sustained fire and a rocket launcher with limited ammunition |
| Protection | Separate front, rear, left and right armor |
| Damage | Engine, tires, armor and weapon mounts |
| Platform | Desktop browser, targeting 60 FPS on a modern gaming PC |

The player chooses a preset, enters the yard and fights until one vehicle remains operational. A result screen offers a quick rematch. A good first playtest should reveal whether players can tell which side took a hit, feel the resulting damage and change tactics before the next pass.

## Systems to grow into

**Driving.** Tune suspension, grip, acceleration, braking and drifting. Allow ramming, rollovers and tire failure. Check that extra equipment affects handling through its mass and placement. Measure braking performance under load because grip and brake limits both matter.

**Combat.** Resolve incoming hits against the exposed side. Let penetrating hits affect nearby components. Show consequences through smoke, missing panels, disabled weapons and changes in handling. Later experiments could include cannons, grenades, mines, oil slicks and smoke screens.

**Garage.** Give players a budget, mounting points and limited space. Show the cost, mass, power and protection of a build before a match. A heavier engine may restore acceleration while consuming funds needed for armor. Start with presets so we can test those tradeoffs before building the full editor.

## Development sequence

| Phase | Playable result | Check before moving on |
| --- | --- | --- |
| 1. Driving playground | One car, chase camera, flat test pad, corners and bumps | Repeat a route with and without ballast. Steering is controllable and telemetry explains the difference. |
| 2. Collisions and damage | Ram obstacles and a stationary target | The impact location matters and a damaged component changes how the car behaves. |
| 3. Weapons | Aim and fire at armored targets | The two weapons reward different tactics and the player can identify the damaged side. |
| 4. AI drivers | Fight an opponent that pursues, attacks and recovers | The opponent can navigate cover and rejoin a fight after a collision. |
| 5. Arena | Play a complete four-car elimination match | A winner is declared, the match restarts cleanly and performance is measured on the gaming PC. |
| 6. Garage | Build a vehicle under budget and space constraints | At least two substantially different builds are viable. |
| 7. More content | Switch cars and environments | New vehicles and arenas reuse the existing game rules. |
| 8. Online multiplayer | Complete a small remote match | Test collisions, hits and recovery under network delay. |
| 9. Campaign | Salvage parts, repair a car and carry progress between events | A player can save and resume a garage across sessions. |

Phases 1–5 define the first arena release. Later phases depend on playtesting. Longer-term possibilities include bounty hunting, convoy escorts, roadside ambushes, tournaments and a salvage economy.
