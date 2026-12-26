# Gemini Neon — Plan review

Editorial summary of the independent review of the initial planning documents. The reviewer assessed design risks before any implementation or benchmarks existed.

| Concern | Response in the revised plan |
| --- | --- |
| Single-ray wheels may struggle with curbs, high centers of mass, ramming or asymmetric tire loss. | [Test those cases](../systems/vehicle-physics.md) in v0.1. Retain the rigid-body engine if custom tire forces are needed. |
| Independent aiming, camera rotation and digital steering compete for attention. | Define commands early. Compare physical mounts in a duel and offer input smoothing. |
| Build tradeoffs and helpless endgames might emerge late. | Compare two presets before the garage editor. Test explicit recovery and end conditions. |
| Damaged AI vehicles may get stuck in complex yards. | Use open lanes and test reversing and replanning before adding obstacles. |
| Late networking and a high-end performance target could hide major costs. | Separate headless simulation from views and benchmark multiple machines early. |

Neon recommended making the development Mac a firm four-car 60 FPS minimum. We kept that as a [target](../design/performance-targets.md) until measured. We also kept equipment-based survivability and configurable recovery instead of a universal mobility guarantee.
