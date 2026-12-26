# Working on RealCar

Read [decisions](docs/decisions.md), the [roadmap](docs/roadmap.md) and the relevant system guide linked from the [README](README.md). The roadmap defines delivery order. System guides describe the longer-term design. Flag conflicts and update the affected documents together when a decision changes.

## First development session

The repository starts with documentation and PNG references. There are no install, build or test commands yet. Begin with the [v0.1 driving test](docs/design/proving-grounds.md). Record the chosen runtime, package manager, lockfile and working commands in the README as the project takes shape. Keep paths portable between macOS and Windows.

## Engineering conventions

- Use strict TypeScript. Keep simulation code independent of the DOM, Three.js, browser input and wall-clock time. Use SI units internally and fixed simulation ticks.
- Route gamepads, keyboard/mouse, AI and replay through station commands. Preserve analog input. Run one simulation for all local views.
- Derive physical behavior from installed parts and their positions. Keep physical limits, information access and competition rules consistent for human and AI crews.
- Keep local modes playable offline. Avoid adding a server dependency to the first prototype.
- Prefer an isolated test of the uncertain behavior before replacing a library or building a framework. Keep future experiments outside milestone scope unless explicitly scheduled.
- Use original or licensed assets and document provenance. The concepts are visual targets. Keep the full-resolution reference PNGs out of runtime bundles.

## Verification

For documentation, check relative links, image paths and the staged diff. For implementation, run the relevant type checks, tests and production build as they become available. Cover physics changes with repeatable inputs and measured results. Report hardware, browser, resolution, number of views and frame times for performance claims. Distinguish physical controller tests from synthetic input. Record anything untested.
