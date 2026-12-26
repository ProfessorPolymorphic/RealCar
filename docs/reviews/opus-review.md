# Claude Opus 5.6 — Plan review

Editorial summary of the independent planning review. No code or playtest data existed. The central objection was that the original sequence could validate driving for months before testing whether a build changes combat tactics.

## Recommendations carried forward

- Keep fixed ticks, shared human and AI commands, simple chassis geometry and presets before the garage editor.
- Bound the vehicle-controller experiment. Test curbs, lateral impacts and braking while cornering before investing in detailed tuning.
- Follow driving with a small [duel](../game-design.md). Use a moving opponent, one gun, contrasting builds, directional damage and a limited mobility penalty.
- Compare aiming schemes. Watch for camera disorientation and whether a freely rotating turret reduces the value of facing.
- Define disablement, recovery and stalemate rules. Measure four vehicles and slow frames earlier than the full arena.
- Invite five to eight new players. Observe recognition of hit direction, spontaneous tactical changes and voluntary rematches.

## Decisions after review

The first comparison starts with fixed versus limited traverse. Full turrets remain equipment upgrades. A one-on-one duel precedes more opponents. Single-player and local competition come first, with a renderer-independent simulation to reduce the risk of a later networking rewrite. The proposed playtest is still pending.
