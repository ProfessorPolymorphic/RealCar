import { idle, type DriverCommand } from './sim/drive.ts'
import { dt } from './sim/spec.ts'

export type Action =
  | 'players'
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

const mappings = [
  ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'KeyQ', 'KeyE', 'KeyF'],
  ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftRight', 'Comma', 'Period', 'Slash'],
] as const

export class Station {
  private keyboard = { ...idle }
  private gamepad = { ...idle, fire: false, lookX: 0, lookY: 0 }
  private waitForNeutral = true
  readonly keys = new Set<string>()
  readonly codes: (typeof mappings)[number]
  firing = false
  dx = 0
  dy = 0

  constructor(side: 0 | 1) {
    this.codes = mappings[side]
  }

  get fire() {
    return this.firing || this.keys.has(this.codes[7]) || this.gamepad.fire
  }

  clear(keepDriving = false) {
    for (const code of this.keys)
      if (!keepDriving || !this.codes.slice(0, 5).some((key) => key === code)) this.keys.delete(code)
    this.keyboard = { ...idle }
    this.firing = false
    this.dx = this.dy = 0
    this.waitForNeutral = true
    this.gamepad = { ...idle, fire: false, lookX: 0, lookY: 0 }
  }

  poll(pad: Gamepad, elapsed: number) {
    const values = readPad(pad)
    if (!Object.values(values).some(Boolean)) this.waitForNeutral = false
    if (this.waitForNeutral) return
    this.gamepad = values
    this.dx += values.lookX * 2.9 * elapsed
    this.dy += values.lookY * 1.7 * elapsed
  }

  look(elapsed: number) {
    this.dx += (Number(this.keys.has(this.codes[6])) - Number(this.keys.has(this.codes[5]))) * elapsed
  }

  command(): DriverCommand {
    const held = (i: number) => Number(this.keys.has(this.codes[i]))
    const k = this.keyboard,
      p = this.gamepad
    const target = held(3) - held(2)
    k.steer = smooth(k.steer, target, target ? 3.5 : 6)
    k.throttle = smooth(k.throttle, held(0), 6)
    k.brake = smooth(k.brake, held(1), 8)
    return {
      steer: strongest(k.steer, p.steer),
      throttle: Math.max(k.throttle, p.throttle),
      brake: Math.max(k.brake, p.brake),
      handbrake: !!held(4) || p.handbrake,
    }
  }
}

interface PadSlot {
  pad?: Gamepad
  last?: Pick<Gamepad, 'index' | 'id'>
  buttons: boolean[]
}

function assignPads(slots: PadSlot[], devices: Gamepad[]) {
  // Match returning pads before giving any remaining device the first free seat.
  // Identical controllers can share an id, and browser indices may be reused.
  const free = devices.filter((device) => !slots.some((slot) => slot.pad === device))
  const assign = (matches: (slot: PadSlot, pad: Gamepad) => boolean) => {
    for (const slot of slots) {
      if (slot.pad) continue
      const index = free.findIndex((pad) => matches(slot, pad))
      if (index < 0) continue
      const [pad] = free.splice(index, 1)
      slot.pad = pad
      // A button held at connection or reassignment is not a new press.
      slot.buttons = pad.buttons.map((button) => button.pressed)
    }
  }
  assign(({ last }, pad) => last?.index === pad.index && last.id === pad.id)
  assign(({ last }, pad) => !!last?.id && last.id === pad.id)
  assign(({ last }, pad) => last?.index === pad.index)
  assign(() => true)
}

export class Input {
  readonly stations = [new Station(0), new Station(1)] as const
  private readonly pads: PadSlot[] = [{ buttons: [] }, { buttons: [] }]
  split = false
  private readonly canvas: HTMLCanvasElement
  private pointerId?: number
  private dragging = false
  combat = false
  selecting = false

  get connected() {
    return this.pads.some((slot) => slot.pad)
  }

  get padOwner() {
    const [red, yellow] = this.pads
    return [yellow, red]
      .flatMap((slot, i) => (slot.pad?.buttons[0]?.pressed ? ['Player ' + (i + 1)] : []))
      .join(' and ')
  }

  constructor(canvas: HTMLCanvasElement, action: (key: Action, side?: 0 | 1) => void, suspend: () => void) {
    this.canvas = canvas
    const [first, second] = this.stations
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.code === 'Enter' || e.code === 'Space') && e.target instanceof HTMLButtonElement) return
      const secondKey = this.split && second.codes.some((key) => key === e.code)
      // Firefox binds Slash to Quick Find, including repeated keydown events.
      if (e.code === 'Space' || secondKey) e.preventDefault()
      if (e.repeat) return
      if (shortcuts[e.code]) action(shortcuts[e.code])
      else if (this.selecting && e.code === 'Digit2') action('players')
      else if (this.split && e.code === 'KeyN') action('camera', 1)
      else if (this.split && e.code === 'KeyM') action('center', 1)
      else if (secondKey) second.keys.add(e.code)
      else first.keys.add(e.code)
    })
    window.addEventListener('keyup', (e) => this.stations.forEach((station) => station.keys.delete(e.code)))
    window.addEventListener('blur', suspend)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend()
    })
    window.addEventListener('gamepaddisconnected', (e) => this.disconnect(e.gamepad.index, suspend))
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
      if (this.combat && e.button === 0) first.firing = true
      else this.dragging = true
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return
      if (this.combat) {
        first.firing = !!(e.buttons & 1)
        this.dragging = !!(e.buttons & 2)
      }
      if (!this.dragging) return
      first.dx += e.movementX * 0.006
      first.dy += e.movementY * 0.004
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
        this.dragging = first.firing = false
      })
    }
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  }

  clear(keepDriving = false) {
    // A held pointer must not revive fire or look on the next mouse movement.
    const id = this.pointerId
    this.pointerId = undefined
    if (id !== undefined && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id)
    this.dragging = false
    this.stations.forEach((station) => station.clear(keepDriving))
  }

  private disconnect(index: number, suspend: () => void) {
    const slot = this.pads.find((p) => p.pad?.index === index)
    if (!slot?.pad) return
    slot.last = { index, id: slot.pad.id }
    slot.pad = undefined
    slot.buttons = []
    suspend()
  }

  poll(action: (key: Action, side?: 0 | 1) => void, elapsed: number, suspend: () => void) {
    const devices = Array.from(navigator.getGamepads?.() ?? []).filter(
      (p): p is Gamepad => !!p?.connected && p.mapping === 'standard',
    )
    if (!this.split && (this.pads[1].pad || this.pads[1].last)) this.pads[1] = { buttons: [] }
    for (const slot of this.pads) {
      const current = slot.pad
      if (!current) continue
      const pad = devices.find((p) => p.index === current.index && p.id === current.id)
      if (pad) slot.pad = pad
      else this.disconnect(current.index, suspend)
    }

    if (devices.length && (!this.pads[0].pad || (this.split && !this.pads[1].pad))) {
      assignPads(this.split ? this.pads : [this.pads[0]], devices)
    }
    for (const i of [0, 1] as const) {
      const slot = this.pads[i]
      const pad = slot.pad
      if (!pad) continue
      const side = this.split && i === 0 ? 1 : 0
      this.stations[side].poll(pad, elapsed)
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
        bindings.push(
          [0, 'fight'],
          [14, 'build'],
          [15, 'build'],
          [12, 'mount'],
          [13, 'mount'],
          [4, 'players'],
        )
      const pressed = bindings.find(([index]) => buttons[index] && !slot.buttons[index])
      slot.buttons = buttons
      if (pressed) {
        action(pressed[1], side)
        return
      }
    }
    if (this.combat) this.stations.forEach((station) => station.look(elapsed))
  }
}
