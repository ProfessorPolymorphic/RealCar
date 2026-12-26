# Design and implementation references

[Stack and library links](../technology.md) · [Agreed decisions](../decisions.md)

## Vehicle behavior

Use [Vehicle Fundamentals](https://vehicle-fundamentals.prototypeeverything.com/) as a guide to game vehicle physics. Its [wheel-load discussion](https://vehicle-fundamentals.prototypeeverything.com/suspension/wheel-load/) informs the ballast test. [Combined slip](https://vehicle-fundamentals.prototypeeverything.com/tire/friction-circle/) motivates the braking-in-a-turn experiment. [Measuring a vehicle](https://vehicle-fundamentals.prototypeeverything.com/together/measuring/) helps define repeatable tuning runs.

Consult the [Rapier wheel controller API](https://rapier.rs/javascript3d/classes/DynamicRayCastVehicleController.html) when testing what can be done with existing wheel settings. Record the actual dependency version with results.

## Design influences

| Reference | Question to bring to RealCar |
| --- | --- |
| Car Wars | Can a construction budget make armor, firepower and trained crew compete for the same resources? |
| Autoduel | How might repairs and salvage change the next build? |
| [BeamNG vehicle structures](https://documentation.beamng.com/modding/vehicle/intro_jbeam/) | Which local failures can players read from motion and appearance? |
| [Wreckfest 2](https://store.steampowered.com/app/1203190/Wreckfest_2/) | How do arena layouts create recoverable collisions and pursuit opportunities? |
| Mad Max | How can improvised equipment and wear convey a vehicle’s history? |

Develop original vehicles, environments, rules text and assets. Keep a record of provenance and terms for any imported material.
