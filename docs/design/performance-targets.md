# Performance targets

The targets below apply to gameplay. The [first benchmark](#first-benchmark) covers a short diagnostic route.

| Scenario | Output resolution | Target |
| --- | --- | --- |
| Development gaming PC | 1440p | 60+ FPS |
| M4 Pro MacBook | 1080p | 60 FPS |
| Midrange gaming PC | 1080p | 60 FPS |
| Integrated graphics laptop | 720p to 1080p | 30+ FPS |
| Four local views on gaming PC | 1080p combined | 60 FPS |

## Benchmark procedure

- Record machine, CPU, GPU, memory, OS, browser version, power mode, physical render resolution, pixel ratio, quality settings, build and scenario.
- Warm up shaders and assets. Repeat a recorded route for one car, four simulated cars in one view and the same four cars rendered in four views. Use dummy commands before AI exists.
- Add representative materials, dust, impacts and shadows. Compare against simple geometry. Test the garage close-up separately.
- Report median, 95th and 99th percentile frame time, average FPS, tick cost, catch-up events and memory growth. Record GPU time when available. A 60 FPS frame has roughly 16.7 ms, a 30 FPS frame roughly 33.3 ms.
- Check that steering, braking and collision outcomes hold across quality settings. Share one simulation across views. Reduce shadows, particles, reflections, distant detail and render scale before compromising physics.

## First benchmark

Build `0.1.0-dev.1`, 26 December 2026. MacBook Pro Mac16,7, Apple M4 Pro (14 CPU cores, integrated M4 Pro GPU via ANGLE Metal), 48 GB memory, macOS 26.7.5, AC power, power mode 0. Headless Google Chrome 159.0.8154.113, WebGL 2, device pixel ratio 1, 1920 × 1080 physical pixels combined. Antialiasing, a 2048² PCF sun shadow map, procedural environment lighting and the full course were enabled. The benchmark omits the HUD.

Run `npm run build` then `npm run benchmark`. The [script](../../tests/benchmark.ts) opens each offline scenario. The [route](../../src/benchmark.ts) warms up for 120 ticks, applies full throttle for 300 ticks and brakes for 120. Each car starts in its own lane and receives the same commands. Four views use four 960 × 540 viewports in one WebGL canvas and one physics world. Half-rate draws every other animation frame.

| Run | Cars | Views | Median / p95 / p99 ms | Mean FPS | Mean tick ms | Multi-tick frames |
| --- | --- | --- | --- | --- | --- | --- |
| Solo | 1 | 1 | 16.7 / 16.8 / 16.8 | 60.0 | 0.23 | 20 |
| Half-rate | 1 | 1 | 33.3 / 33.4 / 33.4 | 30.0 | 0.21 | 211 |
| Fleet | 4 | 1 | 16.7 / 16.8 / 16.8 | 60.0 | 0.38 | 14 |
| Quad | 4 | 4 | 16.7 / 16.7 / 16.8 | 60.0 | 0.20 | 0 |

Every car finished at Z = −125.248825 m with zero discarded simulation time. Multi-tick frames include the warm-up boundary and normal scheduling near the tick interval. Tick time includes commands, physics and snapshots. Frame intervals come from animation callbacks. Chrome's coarse JS heap counter reported zero change over each short run. GPU duration and long-term memory growth were not measured.

This is one pass per scenario with a browser frame cap. The variation in tick costs needs repeated samples. Interactive split-screen, collisions under load, effects, physical controllers, Windows and other GPUs remain untested.

## Contact force benchmark

Build `0.1.0-dev.2` used the same machine, power mode, browser, resolution, graphics settings and route as the [first benchmark](#first-benchmark). This pass includes the [revised tire forces](../systems/vehicle-physics.md#stock-wheel-evaluation).

| Run | Cars | Views | Median / p95 / p99 ms | Mean FPS | Mean tick ms | Multi-tick frames |
| --- | --- | --- | --- | --- | --- | --- |
| Solo | 1 | 1 | 16.7 / 16.8 / 16.8 | 60.0 | 0.40 | 5 |
| Half-rate | 1 | 1 | 33.3 / 33.4 / 33.5 | 29.9 | 0.24 | 208 |
| Fleet | 4 | 1 | 16.7 / 16.7 / 16.8 | 60.0 | 0.42 | 0 |
| Quad | 4 | 4 | 16.7 / 16.7 / 16.8 | 60.0 | 0.22 | 29 |

Every car finished at Z = −121.682030 m. No simulation time was dropped. The coarse heap counter reported zero change. The higher solo tick cost (0.40 ms vs 0.23 ms) warrants repeat sampling before attributing the difference to tire calculations. The same measurement limits apply.

## First graphics pass

Build `0.2.0-dev.1`, 27 December 2026. MacBook Pro Mac16,7, Apple M4 Pro (14 CPU cores, integrated GPU via ANGLE Metal), 48 GB, macOS 26.7.5, battery power, power mode 0. Headless Chrome 159.0.8154.113, WebGL 2, 1920 × 1080 combined at pixel ratio 1. Antialiasing, a 2048² PCF sun shadow map, procedural environment lighting, clearcoat, surface wear, asphalt relief and detailed cliffs were enabled.

The [same driving route](#first-benchmark) now includes two cars with two side-by-side 960 × 1080 views. Each camera follows its own car. Each row represents one run with the browser frame cap.

| Run | Cars | Views | Median / p95 / p99 ms | Mean FPS | Mean tick ms | Multi-tick frames |
| --- | --- | --- | --- | --- | --- | --- |
| Solo | 1 | 1 | 16.7 / 16.7 / 16.8 | 60.0 | 0.30 | 0 |
| Half-rate | 1 | 1 | 33.3 / 33.4 / 33.4 | 30.0 | 0.25 | 211 |
| Fleet | 4 | 1 | 16.7 / 16.8 / 16.8 | 60.0 | 0.32 | 3 |
| Split | 2 | 2 | 16.7 / 16.7 / 16.8 | 60.0 | 0.21 | 5 |
| Quad | 4 | 4 | 16.7 / 16.7 / 16.8 | 60.0 | 0.18 | 14 |

All cars finished at Z = −121.682030 m with zero dropped time. The coarse heap delta was zero in each run. These frame intervals exclude the HUD and do not establish GPU headroom, sustained performance or frame times during combat. Other hardware, Windows and physical controllers remain untested.
