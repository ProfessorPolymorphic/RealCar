# Controls and cameras

Support standard gamepads and keyboard/mouse in the first driving build. Tune proportional steering and pedals on a physical controller. Verify Xbox-style and PlayStation devices where available. Browser mappings can vary.

## Driving prototype

Press **H** for the control sheet. Drag to orbit temporarily in chase mode. Moving the mouse or right stick right looks right, and moving it down looks down. **C** or Y holds the orbit until you switch back. Middle-click or right stick click recenters. **R** or View resets the car. Focus loss or a controller disconnect pauses play. Release the sticks and pedals before resuming. The first 4% of each trigger and 9% of each stick axis count as neutral. The remaining travel is rescaled to full range. A manual reset in free drive preserves held keyboard controls.

Use **B** or the ballast arrows to rebuild the car at the start. **T** starts or cancels the scripted test. **I** toggles the engineering display. These actions are available through the keyboard or HUD. Combat bindings below are reserved for later versions.

## Initial bindings to playtest

| Action | Standard gamepad | Keyboard and mouse |
| --- | --- | --- |
| Steer | Left stick horizontal | A / D |
| Accelerate | Right trigger | W |
| Brake, then reverse when stopped | Left trigger | S |
| Handbrake | A | Space |
| Look and request aim | Right stick | Mouse |
| Recenter | Right stick click | Middle mouse |
| Primary / secondary fire | Right / left bumper | Left / right mouse |
| Defense / cycle weapons | B / X | Q / E |
| Change camera | Y | C |
| Pause | Menu | Escape |

These bindings are proposals. Enable remapping as the controls mature. Reserve D-pad for equipment and left stick click for the horn. Neutralize stuck inputs after disconnect, pause or focus loss. Check reconnection and player ownership before resuming.

## Commands and assistance

Normalize steering to −1 through +1 and pedals to 0 through 1. Route desired aim, trigger state and equipment requests to the assigned station. Keep camera preferences local. Apply stick dead zones, response curves, keyboard smoothing and optional recentering per player. Separate these from equipment that changes traction, braking or aiming.

## Looking versus firing

Follow behind the car by default. Offer free orbit and manual recenter, with adjustable return delay. Looking sideways never turns a fixed gun. A movable mount follows a requested direction only within its physical limits. Test the return behavior during sustained aim. Avoid a free predictive marker in the base vehicle.

Start with chase and orbit. Add hood, cockpit, tactical spectator and replay views later. Test that two players can drive, look, fire and recenter independently without changing the other view.
