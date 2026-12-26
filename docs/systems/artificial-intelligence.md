# AI drivers and crew

AI uses the same station commands, equipment, reaction opportunities and physical limits as a human. Never give a harder opponent extra grip, hidden target positions or instant turret rotation.

## First opponent

Start in the duel yard with a few waypoints and a visible target. Approach, steer into a firing opportunity, disengage and rejoin. Detect limited progress while trying to move, reverse if clear, then replan. Test against a barrier, a disabled vehicle and a lost line of sight before adding dense cover.

## Expand in layers

1. **Perception** supplies observations from sight, installed sensors and permitted team communication. Age out stale reports.
2. **Decision** weighs actions such as pursuit, flanking, defending or retreat. Use utility scores when enough actions exist to justify them.
3. **Execution** handles a maneuver with steering behaviors and simple states. Introduce pathfinding or behavior trees as routes and tasks grow.
4. **Skill** affects reaction delay, precision, awareness, judgment, teamwork, discipline, mechanical sympathy and adaptation. Personality sets preferences independently.

A cautious expert and a reckless expert can share handling ability. Try the same driver in a front-armored fixed-gun car and a light swivel-equipped car. Check that engagement angles change. Disable the sensor, damage steering and compare the decisions again.

Mixed crews should support an AI gunner helping a human driver and the inverse. Neural-driver training is a [separate experiment](../research/future-experiments.md).
