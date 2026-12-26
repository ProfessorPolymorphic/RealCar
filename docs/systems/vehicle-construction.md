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
