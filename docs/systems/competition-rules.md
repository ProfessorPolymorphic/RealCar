# Competition rules

Default to equal construction budgets. Let hosts choose unrestricted testing, equal-budget events, persistent ownership, campaign economics or unlimited engineering. A competition may limit chassis, mass, equipment, electronics, seats and crew. Show rules before players select a blueprint.

## Separate outcomes

Record vehicle capability, individual crew status, player eligibility and team score independently. Expose each defeat condition as a configurable option as its underlying system arrives.

| Condition | Question for the rules engine |
| --- | --- |
| Mobility kill | Has the vehicle lost useful movement beyond the allowed recovery period? |
| Firepower kill | Can any permitted offensive weapon still operate? |
| System kill | Has a designated essential system failed? |
| Catastrophic destruction | Is this vehicle irrecoverably destroyed? |
| Combat ineffective | Can it still engage through weapons or a viable ram? |
| Crew incapacitation | Is there a qualified occupant able to continue? |
| Surrender | Has a participant conceded under the active rules? |
| Escape or extraction | Has an eligible survivor reached safety? |

## Example presets

- **First duel** — Equal budgets, last combat-effective car, a time limit, a recovery rule and immediate rematch. Start with a draw if time expires without a winner.
- **Demolition derby** — Last mobile vehicle. Define a grace period for temporary obstruction and rollover recovery.
- **Team arena** — Last eligible team. Configure friendly fire, replacement crew and spectator access.
- **Hardcore extraction** — Permit abandonment, vulnerability outside the car and evacuation. Record crew survival even when the vehicle is lost. Make persistence and permanent loss explicit opt-ins.

Test a stationary working turret, a disarmed car with a usable ram, simultaneous eliminations, two stranded cars and a driver escaping a wreck. Resolve outcomes after all events in the tick, so processing order cannot award an accidental win. Validate contradictory settings before starting.

## First duel rollover recovery

[Rollover recovery](../../src/combat/recovery.ts) runs inside [Match](../../src/combat/match.ts) after damage resolution on each fixed tick and applies identically to human and AI cars. [Duel](../../src/combat/duel.ts) remains independent of physics.

- **Trigger** — An intact car tipped at least 60° from upright (`recoveryTilt`) whose 3D linear speed is at most 0.5 m/s (`recoveryLinearSpeed`) and angular speed is at most 0.5 rad/s (`recoveryAngularSpeed`) for 3 continuous seconds (180 ticks, `recoverySeconds` / `recoveryTicks`) is placed back on its wheels at spawn height (0.62 m), keeping its horizontal heading with linear and angular velocity cleared.
- **Limits** — Recovery does not repair armor or integrity. The timer resets if the car rights itself or exceeds either speed threshold. Nothing recovers once the round has a result, and a rematch clears all recovery state.
- **Blocked-spot fallback** — Placement tests an upright clearance box around the hull (0.10 m horizontal margin, clear of the ground). If the current horizontal spot intersects a wall or the other car, search expands deterministically through rings at 0.5, 1, 1.5, 2, 2.5, 3, 4, 5 and 6 m in four cardinal directions (`+X`, `−X`, `+Z`, `−Z`) then four diagonals, keeping the car's heading and rejecting any candidate across a static wall. If every nearby spot is blocked, fallback tries the car's start position (keeping its heading if clear, then start heading and its local rings). If every candidate is still blocked, recovery waits rather than overlapping a wall or car.

The 3-second delay, 60° tilt threshold, 0.5 m/s linear speed threshold and 0.5 rad/s angular speed threshold are untuned placeholders. Upright cars wedged against a wall, manual recovery inputs and roll damage remain open. Headless coverage lives in the [recovery tests](../../tests/combat/recovery.test.ts).
