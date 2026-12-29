# AI drivers and crew

AI uses the same station commands, equipment, reaction opportunities and physical limits as a human. Never give a harder opponent extra grip, hidden target positions or instant turret rotation.

## First opponent

Start in the duel yard with a few waypoints and a visible target. Approach, steer into a firing opportunity, disengage and rejoin. Detect limited progress while trying to move, reverse if clear, then replan. Test against a barrier, a disabled vehicle and a lost line of sight before adding dense cover.

### Solo duel implementation

The [pursuing driver](../../src/combat/pursuit.ts) checks line of sight through the physics world. It can look in any direction. After an initial delay it updates its steering and burst fire every eight ticks. It compares the target’s apparent width with the installed gun’s reachable bearings from the pivot. With a fixed gun, it creeps forward to steer onto a nearby target that is just outside its firing line. It turns to search when it loses sight and checks behind horizontally before reversing. Both players use the same driving and weapon commands, and the same [rollover recovery](competition-rules.md#first-duel-rollover-recovery) rule applies to human and AI cars. Dense cover and route planning remain open.

In the [yard tests](../../tests/combat/yard.test.ts), leave the player parked with a fixed gun and no input. The opponent knocks out the Bruiser in 558 ticks (9.30 s) and the Flanker in 448 ticks (7.47 s). A separate test holds a pivot about 9° right and fires from the parked Bruiser, then verifies that the same commands produce the same victory on rematch. Four more tests park the Bruiser off the firing line, 8–12 m ahead of a fixed-gun Flanker. The driver previously scored no hits in 15 seconds. It now lands the first hit in 81–113 ticks and finishes all four rounds in under 10 seconds. These are regression checks for the current starts and tuning. Human playtesting is still needed.

## Expand in layers

1. **Perception** supplies observations from sight, installed sensors and permitted team communication. Age out stale reports.
2. **Decision** weighs actions such as pursuit, flanking, defending or retreat. Use utility scores when enough actions exist to justify them.
3. **Execution** handles a maneuver with steering behaviors and simple states. Introduce pathfinding or behavior trees as routes and tasks grow.
4. **Skill** affects reaction delay, precision, awareness, judgment, teamwork, discipline, mechanical sympathy and adaptation. Personality sets preferences independently.

A cautious expert and a reckless expert can share handling ability. Try the same driver in a front-armored fixed-gun car and a light swivel-equipped car. Check that engagement angles change. Disable the sensor, damage steering and compare the decisions again.

Mixed crews should support an AI gunner helping a human driver and the inverse. Neural-driver training is a [separate experiment](../research/future-experiments.md).
