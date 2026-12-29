# RealCar

Build a combat vehicle in a browser, take it to the proving grounds, then find out what your engineering decisions cost you in the arena.

**Playable offline · [The Proving Grounds](docs/design/proving-grounds.md) and [The First Duel](#first-duel)**

Drive the yellow No. 27 on the test pad. Try the same 250 kg load over the front and rear axles, then raise it to see what changes in a corner. Press **V** to take on the red No. 84 in the duel yard.

## Run locally

Use **Node.js 26** and **npm 11** from the repository root. Development and verification used Node 26.15.1 and npm 11.21.3. Commit [package-lock.json](package-lock.json) with dependency changes.

```sh
npm ci
npm run dev
```

Open the Vite URL in a WebGL 2 desktop browser. For offline play, run `npm run build` and open `dist/index.html` directly. You can copy this single file to another machine. Chrome was tested on macOS with networking disabled. A standard gamepad may need a button press to appear.

## First drive

- Use **W** to accelerate, **A/D** to steer and **S** to brake. Hold **S** at rest for reverse. **Space** operates the handbrake. On a standard gamepad use the triggers, left stick and A.
- Drag to look around. **C** switches between chase and orbit. Middle-click recenters. **R** resets, **Esc** pauses and **H** shows the [controls](docs/systems/controls-and-cameras.md).
- Press **T** for the automated stock run. After it stops, press **B** to install front ballast and **T** to repeat. The results compare the last two completed runs in this session. **I** shows live telemetry.

## First duel

1. Select **First duel** or press **V**. Pick the Bruiser for extra front armor or the lighter Flanker for acceleration. Your opponent gets the other car. Choose the gun mount for both cars and press **Enter**.
2. Steer to aim the fixed gun. With the pivot, right-drag or tap **Q / E** to swing up to 15° either way. Chase holds the angle until you adjust it or middle-click to recenter. Press **C** for a wider look in orbit. Hold **F** or the left mouse button to fire. Watch the tracers and the hit reports below each car’s integrity bar.
3. Protect any side whose armor reaches zero. Hits there now damage the hull. Below 50 integrity, engine torque drops to 55%. Knock out the opponent within 90 seconds or draw. If you end up on your side or roof, hold still for three seconds and the car is set back on its wheels.
4. Press **R** to restart or **Esc** to pause. Press **V** to leave from pause or results. During a live round, the first **V** pauses so you can still resume.

On a standard gamepad, use **X** like **V**, the D-pad to change car and mount, **A** to start, the right stick to look and aim, the right bumper to fire and **View** to restart. Press **B** on pause or results to change setup.

### Two players on one screen

Press **V**, choose **Switch mode** (or press **2**) until the setup says **Two players**, then press **Enter**. Player 1 drives the yellow car on the left with the usual controls. Player 2 drives the red car on the right using the first gamepad or arrow keys. Use **/** to fire, **comma / period** to aim, **right Shift** for the handbrake, **N** for camera and **M** to recenter. A second gamepad controls Player 1. See [local controls](docs/systems/controls-and-cameras.md#local-duel).

Both modes include the [first graphics pass](docs/design/visual-direction.md#first-graphics-upgrade). Physical gamepad checks, balance tuning and the [duel playtest](docs/game-design.md#first-duel-experiment) remain open.

## Verify a change

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check strict TypeScript |
| `npm test` | Run headless driving, combat, AI, playback and input tests |
| `npm run build` | Type-check and generate the standalone HTML file |
| `npm run preview` | Serve the last production build locally with Vite |
| `npm run test:browser` | Test the built file offline with Playwright and installed Google Chrome |
| `npm run benchmark` | Measure the built file in Chrome with one, two and four vehicles |
| `npm run balance` | Play 160 AI-against-AI duels and print the [balance table](docs/design/duel-balance.md) |

Run the build before browser checks. The browser test runs only locally. To try the [garage inspection prototype](docs/design/garage-prototype.md), run `npm run dev` and open `/garage.html`. See [driving measurements](docs/design/proving-grounds.md#first-measurements), [frame times](docs/design/performance-targets.md) and [asset credits](docs/design/visual-direction.md#prototype-assets).

![Concept art of the yellow No. 27 with its hood and front wheel removed in the workshop](docs/concepts/01-garage.png)

*Concept art for the garage. See [all six visual references](docs/design/visual-direction.md).*

## Explore the design

| Question | Start here |
| --- | --- |
| What makes a good build? | [Vision](docs/vision.md) · [Game design](docs/game-design.md) |
| What have we decided? | [Decision record](docs/decisions.md) · [Roadmap through v1.0](docs/roadmap.md) |
| How will it run? | [Technology choices](docs/technology.md) · [Architecture](docs/architecture.md) · [Performance targets](docs/design/performance-targets.md) |
| How do I contribute? | [Working in this repository](AGENTS.md) · [Changelog](CHANGELOG.md) |
| What informed the plan? | [Neon review](docs/reviews/neon-review.md) · [Opus review](docs/reviews/opus-review.md) · [References](docs/research/references.md) |
| What might come later? | [Experimental modes and research](docs/research/future-experiments.md) |

## System guides

- **Build and drive** — [Construction](docs/systems/vehicle-construction.md), [physics](docs/systems/vehicle-physics.md), [controls and cameras](docs/systems/controls-and-cameras.md)
- **Fight and survive** — [Weapons](docs/systems/weapons-and-targeting.md), [damage](docs/systems/damage-and-armor.md), [drivers and crew](docs/systems/drivers-and-crew.md)
- **Compete** — [AI](docs/systems/artificial-intelligence.md), [multiplayer](docs/systems/multiplayer.md), [match rules](docs/systems/competition-rules.md)
