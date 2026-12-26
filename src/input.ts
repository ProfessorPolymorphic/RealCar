import { idle, type DriverCommand } from './sim/drive.ts'
import { dt } from './sim/spec.ts'

export type Action =
  | 'configure'
  | 'build'
  | 'mount'
  | 'duel'
  | 'fight'
  | 'pause'
  | 'reset'
  | 'camera'
  | 'center'
  | 'previous'
  | 'next'
  | 'trial'
  | 'data'
  | 'help'
const shortcuts: Record<string, Action> = {
  Escape: 'pause',
  KeyV: 'duel',
  Enter: 'fight',
  KeyC: 'camera',
  KeyR: 'reset',
  KeyB: 'next',
  KeyT: 'trial',
  KeyH: 'help',
  KeyI: 'data',
}
const dead = (x: number) => Math.sign(x) * Math.max(0, (Math.abs(x) - 0.09) / 0.91)
// Normalize before checking for neutral so a noisy released pedal cannot lock out the pad.
const trigger = (value: number) => Math.min(1, Math.max(0, (value - 0.04) / 0.96))
const strongest = (a: number, b: number) => (Math.abs(a) > Math.abs(b) ? a : b)
const smooth = (from: number, to: number, rate: number) =>
  from + Math.max(-rate * dt, Math.min(rate * dt, to - from))

export function readPad(pad: Pick<Gamepad, 'buttons' | 'axes'>) {
  return {
    fire: !!pad.buttons[5]?.pressed,
    steer: dead(pad.axes[0] ?? 0),
    throttle: trigger(pad.buttons[7]?.value ?? 0),
    brake: trigger(pad.buttons[6]?.value ?? 0),
    handbrake: !!pad.buttons[0]?.pressed,
    lookX: dead(pad.axes[2] ?? 0),
    lookY: dead(pad.axes[3] ?? 0),
  }
}

export class Input {
  private keys = new Set<string>()
  private keyboard = { ...idle }
  private gamepad = { ...idle, fire: false, lookX: 0, lookY: 0 }
  private padIndex?: number
  private previousButtons: boolean[] = []
  private waitForNeutral = false
  private readonly canvas: HTMLCanvasElement
  private pointerId?: number
  private dragging = false
  private firing = false
  combat = false
  selecting = false

  get connected() {
    return this.padIndex !== undefined
  }

  get fire() {
    return this.firing || this.keys.has('KeyF') || this.gamepad.fire
  }

  dx = 0
  dy = 0

  constructor(canvas: HTMLCanvasElement, action: (key: Action) => void, suspend: () => void) {
    this.canvas = canvas
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.code === 'Enter' || e.code === 'Space') && e.target instanceof HTMLButtonElement) return
      if (e.code === 'Space') e.preventDefault()
      if (e.repeat) return
      if (shortcuts[e.code]) action(shortcuts[e.code])
      else this.keys.add(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', suspend)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend()
    })
    window.addEventListener('gamepaddisconnected', (e) => {
      if (e.gamepad.index === this.padIndex) {
        this.padIndex = undefined
        this.previousButtons = []
        suspend()
      }
    })
    // Mouse chords only produce pointerdown for the first button.
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 1) {
        e.preventDefault()
        action('center')
      }
    })
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 2) return
      this.pointerId = e.pointerId
      if (this.combat && e.button === 0) this.firing = true
      else this.dragging = true
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return
      if (this.combat) {
        this.firing = !!(e.buttons & 1)
        this.dragging = !!(e.buttons & 2)
      }
      if (!this.dragging) return
      this.dx += e.movementX * 0.006
      this.dy += e.movementY * 0.004
    })
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      canvas.addEventListener(event, (e) => {
        if (e.pointerId !== this.pointerId) return
        // Chrome can drop capture when just one button of a chord is released.
        if (event === 'lostpointercapture' && e.buttons & 3 && e.pointerType === 'mouse') {
          canvas.setPointerCapture(e.pointerId)
          return
        }
        this.pointerId = undefined
        this.dragging = this.firing = false
      })
    }
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  }

  clear(keepDriving = false) {
    // A held pointer must not revive fire or look on the next mouse movement.
    const id = this.pointerId
    this.pointerId = undefined
    if (id !== undefined && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id)
    for (const code of this.keys) {
      if (!keepDriving || !['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(code)) this.keys.delete(code)
    }
    this.keyboard = { ...idle }
    this.gamepad = { ...idle, fire: false, lookX: 0, lookY: 0 }
    this.dragging = this.firing = false
    this.dx = this.dy = 0
    this.waitForNeutral = true
  }

  poll(action: (key: Action) => void, elapsed: number) {
    if (this.combat) this.dx += (Number(this.keys.has('KeyE')) - Number(this.keys.has('KeyQ'))) * elapsed
    const pad = Array.from(navigator.getGamepads?.() ?? []).find(
      (p) =>
        p?.connected &&
        p.mapping === 'standard' &&
        (this.padIndex === undefined || this.padIndex === p.index),
    )
    if (!pad) {
      this.gamepad = { ...idle, fire: false, lookX: 0, lookY: 0 }
      return
    }
    this.padIndex = pad.index
    const values = readPad(pad)
    if (this.waitForNeutral && !Object.values(values).some(Boolean)) this.waitForNeutral = false
    const buttons = pad.buttons.map((b) => b.pressed)
    const bindings: [number, Action][] = [
      [1, 'configure'],
      [2, 'duel'],
      [3, 'camera'],
      [9, 'pause'],
      [11, 'center'],
      [8, 'reset'],
    ]
    if (this.selecting)
      bindings.push([0, 'fight'], [14, 'build'], [15, 'build'], [12, 'mount'], [13, 'mount'])
    for (const [i, key] of bindings) if (buttons[i] && !this.previousButtons[i]) action(key)
    this.previousButtons = buttons
    if (this.waitForNeutral) return
    this.gamepad = values
    this.dx += values.lookX * 2.9 * elapsed
    this.dy += values.lookY * 1.7 * elapsed
  }

  command(): DriverCommand {
    const held = (code: string) => Number(this.keys.has(code))
    const k = this.keyboard,
      p = this.gamepad
    const target = held('KeyD') - held('KeyA')
    k.steer = smooth(k.steer, target, target ? 3.5 : 6)
    k.throttle = smooth(k.throttle, held('KeyW'), 6)
    k.brake = smooth(k.brake, held('KeyS'), 8)
    return {
      steer: strongest(k.steer, p.steer),
      throttle: Math.max(k.throttle, p.throttle),
      brake: Math.max(k.brake, p.brake),
      handbrake: !!held('Space') || p.handbrake,
    }
  }
}
