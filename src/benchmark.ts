import { FixedClock } from './sim/clock.ts'
import { idle } from './sim/drive.ts'
import { Grounds } from './sim/world.ts'
import type { View } from './view/scene.ts'

// A diagnostic route only. All viewports read one world's snapshots.
export function benchmark(view: View, scenario: string, output: HTMLElement) {
  const count = scenario.startsWith('solo') ? 1 : scenario === 'split' ? 2 : 4
  const views = scenario === 'quad' || scenario === 'split' ? count : 1
  const grounds = new Grounds('A', count)
  const clock = new FixedClock()
  const frames: number[] = []
  let previous = grounds.cars.map((car) => car.snapshot()),
    current = previous
  let last = 0,
    tickMs = 0,
    catchups = 0,
    dropped = 0
  const route = Array.from({ length: 540 }, (_, tick) => ({
    ...idle,
    throttle: tick >= 120 && tick < 420 ? 1 : 0,
    brake: tick >= 420 ? 1 : 0,
  }))
  const cars = view.fleet(count)
  const heap = () =>
    (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
  let firstHeap: number | undefined
  function frame(now: number) {
    if (grounds.tick >= 120 && last) frames.push(now - last)
    const alpha = clock.advance(last ? (now - last) / 1000 : 0, () => {
      if (grounds.tick === route.length) return
      if (grounds.tick === 120) {
        firstHeap = heap()
        catchups = clock.catchups
        dropped = clock.dropped
      }
      const cmd = route[grounds.tick]
      const start = performance.now()
      grounds.step(grounds.cars.map(() => cmd))
      previous = current
      current = grounds.cars.map((car) => car.snapshot())
      if (grounds.tick > 120) tickMs += performance.now() - start
    })
    last = now
    cars.forEach((car, i) => car.update(previous[i], current[i], alpha, grounds.tick > 420))
    view.draw(cars.slice(0, views))
    if (grounds.tick < route.length) {
      if (scenario === 'solo-half') requestAnimationFrame(() => requestAnimationFrame(frame))
      else requestAnimationFrame(frame)
      return
    }
    const finalHeap = heap()
    frames.sort((a, b) => a - b)
    const quantile = (q: number) => frames[Math.ceil(frames.length * q) - 1]
    output.textContent = JSON.stringify({
      scenario,
      count,
      views,
      frames: frames.length,
      ms: [0.5, 0.95, 0.99].map(quantile),
      fps: (1000 * frames.length) / frames.reduce((a, b) => a + b, 0),
      tickMs: tickMs / 420,
      catchups: clock.catchups - catchups,
      dropped: clock.dropped - dropped,
      heapChange: firstHeap && finalHeap ? finalHeap - firstHeap : null,
      z: current.map((c) => c.position.z),
    })
    grounds.free()
    output.hidden = false
  }
  requestAnimationFrame(frame)
}
