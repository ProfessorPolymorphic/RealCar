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

## Later behavior

Allow multiple weapon groups, ammunition storage, reloads, recoil, countermeasures and defensive equipment. Resolve each shot from the actual muzzle pose. Apply physical recoil at the mount. A jammed motor can freeze a turret at its current bearing. A disabled tracker removes assistance while leaving mechanically possible manual operation available.

Validate with human and AI operators. A tracking computer may suggest a heading for a fixed weapon but cannot rotate that weapon.
