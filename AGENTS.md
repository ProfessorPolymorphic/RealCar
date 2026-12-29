# Working on RealCar

Read [decisions](docs/decisions.md), the [roadmap](docs/roadmap.md) and the relevant system guide linked from the [README](README.md). The roadmap defines delivery order. System guides describe the longer-term design. Flag conflicts and update the affected documents together when a decision changes.

## Getting set up

Use the Node version in [.nvmrc](.nvmrc) and the commands in the [README](README.md#verify-a-change). Run `npm ci` in each new worktree. Keep paths portable between macOS and Windows.

## Branches and parallel sessions

- Give each session its own branch and Git worktree. Leave the main checkout's uncommitted work alone, because another session may own it.
- Merge to `main` through a pull request once [Checks](.github/workflows/checks.yml) pass. GitHub blocks direct pushes to `main` and merges with failing checks.
- This repository is public. Keep credentials, personal details and private paths out of commits, pull requests and logs.
- Before starting, compare the files you expect to change with open pull requests and other worktrees. Split the work by file where possible.

## Engineering conventions

- Use strict TypeScript. Keep simulation code independent of the DOM, Three.js, browser input and wall-clock time. Use SI units internally and fixed simulation ticks.
- Route gamepads, keyboard/mouse, AI and replay through station commands. Preserve analog input. Run one simulation for all local views.
- Derive physical behavior from installed parts and their positions. Keep physical limits, information access and competition rules consistent for human and AI crews.
- Keep local modes playable offline. Avoid adding a server dependency to the first prototype.
- Prefer an isolated test of the uncertain behavior before replacing a library or building a framework. Keep future experiments outside milestone scope unless explicitly scheduled.
- Use original or licensed assets and document provenance. The concepts are visual targets. Keep the full-resolution reference PNGs out of runtime bundles.

## Verification

For documentation, run `npm test`, which checks relative links, image paths and heading anchors, and review the staged diff. For implementation, run the type check, tests, production build and browser test. Checks repeats the first three on Linux and Windows for every pull request. The browser test runs only locally: run `npm run build` then `npm run test:browser` before merging and give the result in the pull request. Do not add Mac jobs to GitHub Actions. Cover physics changes with repeatable inputs and measured results. Report hardware, browser, resolution, number of views and frame times for performance claims. Distinguish physical controller tests from synthetic input. Record anything untested.
