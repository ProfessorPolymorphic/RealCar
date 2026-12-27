# Design decisions

These are agreed directions. The [first driving build](design/proving-grounds.md#first-measurements) tests the handling and offline decisions. Numerical examples and default mappings can change with testing.

| # | Decision | Consequence |
| --- | --- | --- |
| 1 | [Gamepad and keyboard/mouse from day one](systems/controls-and-cameras.md) | Preserve analog input and independent local players. Test two views before four. |
| 2 | [Physical weapon mounts](systems/weapons-and-targeting.md) | Fixed guns stay fixed. Reticles and assisted targeting require purchased gear. |
| 3 | [Hybrid spatial construction](systems/vehicle-construction.md) | Combine structural hardpoints with spatial placement. Use part data before building the editor. |
| 4 | [Simulation-oriented handling](systems/vehicle-physics.md) | Keep Rapier suspension and apply tire forces at the ground contacts. Allow plausible bad builds. Separate free input adjustments from installed driver aids. |
| 5 | [Localized damage](systems/damage-and-armor.md) and [vulnerable occupants](systems/drivers-and-crew.md) | Invest in vehicle and personal protection. Track crew and vehicle outcomes separately. |
| 6 | [Realistic materials and simplified shapes](design/visual-direction.md) | Test rendering costs early and protect physics fidelity. |
| 7 | [Permanent player-accessible testing facility](design/proving-grounds.md) | Share the simulation with the arena. Keep a useful testing loop even without competition. |
| 8 | [AI with human constraints](systems/artificial-intelligence.md) | Skill influences decisions. Both people and AI can fill crew stations. |
| 9 | [Offline-first multiplayer](systems/multiplayer.md) | Local split-screen precedes authoritative online play. Equal budgets are the competitive default. |
| 10 | [Versioned milestones](roadmap.md) | Driving first, then the duel, a first graphics upgrade (v0.25) and the spatial garage. |
| 11 | [Living documentation](../AGENTS.md) | Update decisions and affected guides together. Keep experiments separate. |

## Boundaries clarified during review

The earlier prototype proposal included weapons and damage in v0.1. The agreed sequence moves those to the duel. The proving grounds remain available for later weapon testing. Ragdolls and evacuation are ambitious v0.9 objectives. Neural-network training remains [unscheduled](research/future-experiments.md). The precise tire model, firing controls, elimination timers and network transport still need evidence.
