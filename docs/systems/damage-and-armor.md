# Damage and armor

[Survival](drivers-and-crew.md) · [Match outcomes](competition-rules.md)

For the first duel use front, rear, left and right protection and one noticeable mobility penalty. Give the player enough sound, motion and visual feedback to infer the damaged side. Check whether the first hit leaves room for a useful response.

## Layered model

Follow a hit through intersected volumes in order. External hardware, plates, panels, internal components and occupants can each affect the outcome. Resolve deflection, stopping or remaining effect using game-tuned material rules. Record affected part IDs and avoid counting an event twice. Treat collision damage separately using contact position and severity.

Players choose plate material, thickness and coverage per surface. Salvaged steel, alloy, composite and specialized protection offer different mass, volume, price and durability. Model overlapping plates explicitly. Exposed gaps matter.

| Failure | Simulation response | Possible feedback |
| --- | --- | --- |
| Tire or suspension | Reduced grip or support at one corner | Pulling, leaning, shredded tread |
| Engine or transmission | Reduced torque or lost drive | Misfire, failed shift |
| Radiator | Cooling loss and possible later power reduction | Steam and rising gauge reading |
| Brakes or steering | Uneven deceleration or reduced travel | Pulling under braking or limited lock |
| Power supply | Affected devices go offline as reserve runs out | Dark instruments, stopped motor |
| Fuel or ammunition storage | Leakage, fire risk or lost supply | Visible leak, smoke or failed reload |
| Weapon or sensor | Lost fire, movement or data | Frozen mount or unavailable display |

Use panel swaps, decals and detachable parts first. Keep wrecks as cover when practical. Bound loose debris cost. Test whether run-flat tires, redundant power, fire suppression or a recovery device justify their cost. Emergency help and elimination timers belong to the ruleset. A damaged vehicle can remain dangerous.
