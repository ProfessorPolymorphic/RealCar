# Weapons and targeting

[Construction](vehicle-construction.md) · [Controls](controls-and-cameras.md) · [Damage](damage-and-armor.md)

A weapon defines its shot. A mount defines its reachable directions. Sighting and control equipment determine what the operator sees and what assistance is available.

| Equipment | Capability | Constraint |
| --- | --- | --- |
| Fixed bracket | Fires along its installed axis | Follows vehicle pitch, roll and heading |
| Pivot or swivel | Driver or gunner changes bearing | Limited horizontal arc, elevation, speed and clearance |
| Powered turret | Can support full rotation | Power, structural capacity, mass and physical obstructions |
| Sight, optic or electronic gunsight | Physical reference, zoom or reticle | Requires the corresponding installed device |
| Rangefinder, tracker or ballistic computer | Range, target tracking or lead prediction | Sensor visibility, device condition and mount limits |
| Stabilizer | Reduces aim disturbance | Available travel, response speed and power |

## First combat test

Start with a fixed machine gun. Compare the same weapon on a limited pivot, initially a 30° total arc. Test looking sideways, cresting a ramp and requesting aim beyond a stop. Without a gunsight the player uses vehicle orientation, visible hardware and shot feedback. Keep accessibility cues separate from tactical targeting data.

### Current implementation

The [duel rules](../../src/combat/duel.ts) cover the fixed bracket, the 30° pivot, directional armor, one mobility penalty and match results. They have no physics or browser dependency. [Match](../../src/combat/match.ts) connects them to two cars in the driving simulation. Nothing on screen uses it yet.

Each tick drives both cars, fires from their new positions, casts the shots through Rapier, then applies damage. Shots ignore the shooter's own hull. Each cast starts at the gun's pivot, so a barrel cannot poke through a wall or past the other car's armor. They reach their target within the tick. Mobility scales engine torque on the next tick, and a destroyed car coasts even with the throttle held.

| Check on stock cars | Result |
| --- | --- |
| 0–50 km/h, healthy | 2.02 s |
| 0–50 km/h, crippled to 55% torque | 3.40 s |
| Fixed gun tilt over full acceleration and braking | −2.2° to +0.9°, or 0.75 m low to 0.32 m high at 20 m |

For the tilt probe, settle for 2 s, hold full throttle for 2.5 s, then brake fully to 1 m/s and release. Sample every tick after settling. Run all three checks with `npm test -- tests/combat/match.test.ts`.

Damage, armor, fire rate, traverse speed, range and mobility values are untuned placeholders. Shots pass through wheels, which have no collision shape. Elevation control and armor mass are not modeled.

## Later behavior

Allow multiple weapon groups, ammunition storage, reloads, recoil, countermeasures and defensive equipment. Resolve each shot from the actual muzzle pose. Apply physical recoil at the mount. A jammed motor can freeze a turret at its current bearing. A disabled tracker removes assistance while leaving mechanically possible manual operation available.

Validate with human and AI operators. A tracking computer may suggest a heading for a fixed weapon but cannot rotate that weapon.
