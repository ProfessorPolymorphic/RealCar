# Performance targets

All numbers are goals. No RealCar build has been benchmarked.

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

## Results template

| Build and scene | Hardware and browser | Resolution and views | Cars | Median / p95 / p99 ms | Mean FPS | Tick ms | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pending | — | — | — | — | — | — | — |
