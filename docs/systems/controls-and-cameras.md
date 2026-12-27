# Controls and cameras

Support standard gamepads and keyboard/mouse in the first driving build. Tune proportional steering and pedals on a physical controller. Verify Xbox-style and PlayStation devices where available. Browser mappings can vary.

## Driving prototype

Press **H** for the control sheet. Drag to orbit temporarily in chase mode. Moving the mouse or right stick right looks right, and moving it down looks down. **C** or Y holds the orbit until you switch back. Middle-click or right stick click recenters. **R** or View resets the car. Focus loss or a controller disconnect pauses play. Release the sticks and pedals before resuming. The first 4% of each trigger and 9% of each stick axis count as neutral. The remaining travel is rescaled to full range. A manual reset in free drive preserves held keyboard controls.

Use **B** or the ballast arrows to rebuild the car at the start. **T** starts or cancels the scripted test. **I** toggles the engineering display. These actions are available through the keyboard or HUD.

## Solo duel

Press **V** or gamepad X to switch modes. At setup, click a car and mount or use D-pad left/right for the car and up/down for the mount. Enter or A starts the round. **R** or View restarts it. A manual restart during play preserves held driving keys and clears fire and look input. Pressing **V** or X during a live round pauses first. Press it again to leave, or resume with **Esc** or Menu. To change equipment, choose **Change setup** or press gamepad B while paused or after a result.

Right-drag, **Q / E** or the right stick changes the view and requests pivot aim. Chase holds the pivot bearing within its 15° stops. Middle-click or press the right stick to recenter, including while firing. Orbit allows a full look around while the gun stays within its stops. The fixed gun follows only the car. Hold **F**, left click or the right bumper to fire. Ballast and trial shortcuts are inactive in the yard. After a pause or restart, release and press the fire control again to shoot. The browser tests use synthetic gamepad input. Physical controller tuning is still open.

## Local duel

At setup, use **Switch mode**, **2** or the left bumper to toggle between solo and two players. Player 1 chooses the yellow car’s preset and Player 2 receives the other preset in red. Both cars use the selected mount. The first standard gamepad controls Player 2 and a second pad controls Player 1. Keyboard and mouse remain available.

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Accelerate / brake | W / S | Up / down arrow |
| Steer | A / D | Left / right arrow |
| Handbrake | Space | Right Shift |
| Fire | F or left click | Slash |
| Look / request pivot | Q / E or right drag | Comma / period |
| Camera / recenter | C / middle click | N / M |

Pause, setup and restart apply to both players. Losing an assigned gamepad pauses the round. Returning pads are matched by model and browser index when possible. Two identical pads can be indistinguishable if their indices change. While paused, hold **A** on one pad at a time to see which player it controls. Release the controls before resuming. Buttons held when a pad first appears must be released and pressed again for menu actions. Either player can continue on the keyboard. Multiple simultaneous keys can be limited by the keyboard hardware.

## Proposed bindings for expanded equipment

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
