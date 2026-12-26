# Technology choices

[RealCar](../README.md) · [Architecture](architecture.md) · [Roadmap](roadmap.md)

## Proposed stack

Start with **TypeScript, Vite, Three.js and Rapier**. The first build will run locally in a desktop browser. These are proposed choices for the driving prototype. No dependencies or versions are pinned yet.

| Technology | Job in RealCar | Reason for choosing it |
| --- | --- | --- |
| [TypeScript](https://www.typescriptlang.org/) | Vehicle specifications, controls, combat rules, AI and UI | Shared types let the garage, simulation and HUD agree on what a part weighs, where it mounts and what happens when it fails. |
| [Vite](https://vite.dev/guide/) | Local development and production builds | Fast iteration for tuning and a static build we can share through ordinary web hosting. Run TypeScript type checking separately. |
| [Three.js](https://threejs.org/docs/pages/WebGLRenderer.html) with WebGL 2 | Scene, lighting, chase camera, wheel meshes and effects | Gives us control over the camera and damage visuals while keeping the simulation independent of the scene graph. Start with WebGL 2 for desktop browser reach. |
| [Rapier 3D](https://rapier.rs/javascript3d/classes/DynamicRayCastVehicleController.html) | Rigid bodies, collision queries, chassis motion and raycast wheels | Its vehicle controller gives us adjustable suspension, engine force, brakes, steering and tire friction for the first handling test. |
| [WebAssembly](https://rapier.rs/docs/user_guides/javascript/getting_started_js/) | Runs Rapier's physics engine in the browser | Bundled with Rapier. We can keep the game rules in TypeScript and await physics initialization before spawning the car. |
| [Blender](https://www.blender.org/) | Author cars, modular equipment and arena props | Separate wheels, panels and weapons make visual damage and interchangeable parts practical. Use simple shapes until handling works. |
| [glTF 2.0 / GLB](https://www.khronos.org/gltf/) | Move models from Blender into Three.js | Named nodes preserve wheel pivots and mount points. A GLB can package a model and its materials for delivery. |
| [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) | Spatial engines, skids, impacts and weapons | Engine pitch can follow RPM and tire noise can follow slip. Start audio on a player gesture. |
| [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API) | Analog sticks, triggers and local controllers | Normalize devices into the same commands as keyboard and mouse. |

## Supporting tools to evaluate

Use [Vitest](https://vitest.dev/) for parts and simulation tests, [Playwright](https://playwright.dev/) for browser loading and integration checks, and [lil-gui](https://lil-gui.georgealways.com/) for development tuning. Test physical controllers separately. These are candidates and no packages have been installed.

For connected play, evaluate Node.js hosting the same simulation, WebSockets and compact binary snapshots. Consider PostgreSQL if persistent online competitions need it. Keep these choices provisional until the [network tests](systems/multiplayer.md) justify them.

## How a frame works

1. **Read controls.** Convert gamepad and keyboard/mouse input into steering, throttle, brake, aim and fire commands. AI drivers will eventually issue the same commands.
2. **Advance the simulation.** Start with fixed 1/60-second steps. Apply steering and drivetrain inputs, update the raycast vehicle, then step the physics world. Keep a cap on catch-up work after a slow frame or a background tab.
3. **Resolve consequences.** Use contact and hit data to update armor and components. A steering hit can reduce steering range on the next step. Each event should apply damage once.
4. **Present the result.** Interpolate poses for rendering. The camera, wheel meshes, sound and HUD read simulation state. Changing the display refresh rate should leave the handling consistent.

Use meters, kilograms and seconds internally. Store vehicle data separately from visuals. Each installed part needs a mass and mounting position so that moving armor from the floor to the roof can change the center of mass. Use simple collision shapes even when the visible mesh is detailed.

## What we build ourselves

Rapier supplies contact and motion. RealCar owns the tuning, equipment tradeoffs, damage rules and opponent behavior. Start with a rigid chassis and four raycast wheels. Represent a bent hood with a changed mesh and a damaged radiator with a cooling penalty. Full soft-body deformation is outside the initial scope.

The main technical uncertainty is **tire behavior during combat**. Test hard braking while turning, low-speed steering, sideways impacts and wheels crossing curbs. If a problem persists after tuning, isolate the wheel or tire calculation that needs more control. Keep the rest of the simulation intact.

Useful references from Vehicle Fundamentals include [wheel load](https://vehicle-fundamentals.prototypeeverything.com/suspension/wheel-load/), [combined braking and cornering grip](https://vehicle-fundamentals.prototypeeverything.com/tire/friction-circle/) and [vehicle measurement](https://vehicle-fundamentals.prototypeeverything.com/together/measuring/).

## Prototype checks

| Question | Test |
| --- | --- |
| Does the car respond predictably? | Record acceleration time, stopping distance from a fixed speed, turning radius and resting suspension travel. Repeat with front ballast. Check the direction and magnitude of changes with vehicle aids disabled. |
| Does frame rate affect the result? | Replay the same timed inputs at different render rates and compare the measurements. Investigate differences before tuning by feel. |
| Can we share a build? | Open the production build from a static host on the development Mac and gaming PC. Verify the physics module, models and audio load without a local development server. |
| Can four cars run smoothly? | Target 60 FPS on the gaming PC. Record hardware, browser and resolution. Measure physics and rendering separately against a roughly 16.7 ms frame budget. |

Local play must work offline once installed or cached. Verify a cold reload without a network connection before claiming offline support. A private source repository does not determine who can access a future hosted build.
