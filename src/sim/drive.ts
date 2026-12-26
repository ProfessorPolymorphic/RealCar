import { dt, radius } from './spec.ts'

export interface DriverCommand {
  steer: number
  throttle: number
  brake: number
  handbrake: boolean
}
export const idle: DriverCommand = { steer: 0, throttle: 0, brake: 0, handbrake: false }
const ratios = [3.1, 2.05, 1.46, 1.08, 0.83]
const rpmAt = (speed: number, ratio: number) =>
  Math.max(900, (Math.abs(speed) * ratio * 3.55 * 30) / (Math.PI * radius))
const limit = (value: number, low = 0) => (Number.isFinite(value) ? Math.max(low, Math.min(1, value)) : 0)

export class Drive {
  gear = 1
  rpm = 900
  torque = 0
  angle = 0
  private shiftTime = 0
  private stopped = 0

  /** @param power Share of engine torque still available, from 0 for a wreck to 1. */
  update(cmd: DriverCommand, speed: number, power = 1) {
    const throttle = limit(cmd.throttle)
    const brake = limit(cmd.brake)
    if (throttle < 0.05 && brake >= 0.05 && Math.abs(speed) < 0.25) this.stopped += dt
    else this.stopped = 0
    if (this.stopped >= 0.35) this.gear = -1
    if (this.gear < 0 && throttle >= 0.05 && speed > -0.25) this.gear = 1

    this.shiftTime = Math.max(0, this.shiftTime - dt)
    if (this.gear > 0 && !this.shiftTime) {
      const last = this.gear
      if (this.rpm > 6100 && this.gear < ratios.length) this.gear++
      if (this.rpm < 2950 && this.gear > 1) this.gear--
      if (last !== this.gear) this.shiftTime = 0.16
    }
    const reverse = this.gear < 0
    const ratio = reverse ? -2.8 : ratios[this.gear - 1]
    this.rpm = rpmAt(speed, Math.abs(ratio))
    const gas = (reverse ? brake : throttle) * limit(power)
    const pedal = reverse ? throttle : brake
    const curve = 475 - 0.000017 * (this.rpm - 3950) ** 2
    this.torque = this.shiftTime || pedal >= 0.05 || this.rpm > 6600 || (reverse && speed < -12) ? 0 : curve * gas
    const force = (this.torque * ratio * 3.55 * 0.88) / radius
    const lock = 0.53 / (1 + (speed / 15) ** 2)
    const target = limit(cmd.steer, -1) * lock
    this.angle += Math.max(-1.55 * dt, Math.min(1.55 * dt, target - this.angle))
    return { force, pedal, handbrake: cmd.handbrake, coasting: gas === 0 }
  }
}
