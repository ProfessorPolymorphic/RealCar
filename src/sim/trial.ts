import { idle, type DriverCommand } from './drive.ts'
import { dt } from './spec.ts'
import type { Pose } from './world.ts'

export interface Result {
  /** Names the tested car in the results. */
  setup: string
  acceleration: number
  braking: number
  radius: number
  roll: number
  front: number
  rear: number
}

type Point = Pick<Pose['position'], 'x' | 'z'>
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

function circumradius(a: Point, b: Point, c: Point) {
  const cross = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
  return (distance(a, b) * distance(b, c) * distance(c, a)) / (2 * Math.abs(cross))
}

const phases = ['Settle', '0–50 km/h', 'Brake', 'Approach', 'Turn', 'Stop', 'Complete'] as const

// A fresh trial consumes the same snapshots as the driver HUD, one per tick.
export class Trial {
  private index = 0
  private ticks = 0
  private points: Point[] = []
  private measurements: Result
  readonly transitions: number[] = []
  private elapsed = 0

  constructor(setup: string) {
    this.measurements = { setup, acceleration: 0, braking: 0, radius: 0, roll: 0, front: 0, rear: 0 }
  }

  get phase() {
    return phases[this.index]
  }
  get result() {
    return this.phase === 'Complete' ? this.measurements : null
  }

  command(): DriverCommand {
    switch (this.phase) {
      case '0–50 km/h':
      case 'Approach':
        return { ...idle, throttle: 1 }
      case 'Stop':
      case 'Brake':
        return { ...idle, brake: 1 }
      case 'Turn':
        return { ...idle, steer: 0.55 }
      default:
        return idle
    }
  }

  private next() {
    this.index++
    this.ticks = 0
    this.transitions.push(this.elapsed)
  }

  observe(p: Pose) {
    this.ticks++
    this.elapsed++
    const m = this.measurements
    switch (this.phase) {
      case 'Settle':
        if (this.ticks === 180) {
          m.front = (p.wheels[0].compression + p.wheels[1].compression) / 2
          m.rear = (p.wheels[2].compression + p.wheels[3].compression) / 2
          this.next()
        }
        break
      case '0–50 km/h':
        if (p.speed >= 50 / 3.6) {
          m.acceleration = this.ticks * dt
          this.points = [p.position]
          this.next()
        }
        break
      case 'Brake':
        if (p.speed < 0.1) {
          m.braking = distance(this.points[0], p.position)
          this.points = []
          this.next()
        }
        break
      case 'Stop':
        if (Math.abs(p.speed) < 0.1) this.next()
        break
      case 'Approach':
        if (p.speed >= 10) this.next()
        break
      case 'Turn': {
        const { x, y, z, w } = p.rotation
        m.roll = Math.max(m.roll, Math.abs(Math.asin(Math.max(-1, Math.min(1, 2 * (x * y + w * z))))))
        if (this.ticks % 60 === 0) this.points.push(p.position)
        if (this.ticks === 180) {
          m.radius = circumradius(this.points[0], this.points[1], this.points[2])
          this.next()
        }
      }
    }
  }
}
