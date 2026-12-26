import { dt } from './spec.ts'

export class FixedClock {
  private remaining = 0
  dropped = 0
  catchups = 0

  advance(elapsed: number, step: () => void) {
    elapsed = Math.max(0, elapsed)
    const budget = 6 * dt
    this.dropped += Math.max(0, elapsed - budget)
    this.remaining += Math.min(elapsed, budget)
    let ticks = 0
    while (this.remaining + 1e-10 >= dt) {
      step()
      this.remaining -= dt
      ticks++
    }
    if (ticks > 1) this.catchups++
    return Math.max(0, this.remaining / dt)
  }
}
