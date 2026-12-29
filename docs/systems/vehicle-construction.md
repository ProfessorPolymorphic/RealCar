# Hybrid spatial construction

[Garage milestone](../roadmap.md) · [Physics](vehicle-physics.md) · [Crew](drivers-and-crew.md)

Use the same component descriptions for presets, the proving grounds and the garage. Start with a predefined chassis. Give each component a local transform, occupied volume, mass, cost, attachment requirements, service connections and damage state definition.

| Placement | Examples | Check |
| --- | --- | --- |
| Structural attachment | Engine, gearbox, suspension, hubs, wheels | Compatible anchor, orientation, drivetrain connection and clearance through travel |
| Spatial volume | Battery, tank, ammunition, radio | Containment, non-overlap, access and exposure |
| Supported surface | Armor, mount, accessory | Footprint, support and moving-part clearance |
| Equipment socket | Gun on pivot, wheel on hub | Compatible payload, travel limits and power |
| Crew station | Seat, restraint, controls | Occupant clearance, sight lines and possible exit routes |

## Validate in three passes

1. **Can it be assembled?** Block impossible intersections, incompatible joints and unsupported parts. Restrict firing through the vehicle’s own geometry.
2. **How will it perform?** Report axle loads, center of mass, suspension travel left, power demand and vulnerable components. Allow a slow, top-heavy or poorly protected build to enter the sandbox with warnings.
3. **Can it compete?** Apply the selected event’s budget, mass, safety and equipment restrictions independently. Show the exact violation and the affected part.

## Editing and saving

Offer grid snapping, transparent or hidden panels, section and exploded views, and previews of weight distribution. Display the change from the previous build before installation. Permit a quick test drive and return without losing work.

Save a schema version, catalog version, chassis ID, part IDs, transforms, links and station assignments. Recompute derived values when loading. Reject unknown definitions with useful diagnostics. Test the same plate in front and rear positions, an overlapping tank, an obstructed mount and a valid build over budget.

## Current implementation

The [parts catalog](../../src/parts/catalog.ts) holds one chassis and three parts: the V8, the driver and a 250 kg ballast plate. Each part records its kind, name, mass, occupied box, cost and attachment requirement. Costs are untuned placeholders. The attachment requirement uses the placement classes above and is not enforced yet.

A [blueprint](../../src/parts/blueprint.ts) is plain JSON data with a schema version, catalog version, chassis ID and installed parts. Each installed part has its own ID, a catalog part ID, an optional label, and a position and rotation from the body origin. That origin lies midway between the axles, with +X right, +Y up and -Z forward.

`derive` recomputes mass, center of mass, axle loads and total cost from a blueprint. It rejects unknown part or chassis IDs and unsupported versions with an error naming the problem. It expects well-formed data. Setups A to D are [preset blueprints](../../src/parts/presets.ts), and the simulation reads its mass boxes from the result.

[Loading](../../src/parts/load.ts) checks untrusted data before anything uses it. It rejects unsupported versions, unknown or repeated IDs, missing or non-finite numbers, more than 256 parts, parts more than 10 m from the body origin along any axis and rotations that are not unit quaternions. The error names the affected part. Unknown fields are dropped. Export writes the same JSON that import reads.

The [blueprint store](../../src/parts/storage.ts) saves blueprints by name in browser storage, one entry each. Saves stay in that browser on that machine, so use an exported file to move or back up a design. No screen uses the store yet. Whether parts fit together is not checked.

Service connections, damage states, links, station assignments, clearance checks and event limits remain to be built.
