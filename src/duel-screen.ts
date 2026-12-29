import type { HitReport, Pair, Result } from './combat/duel.ts'
import { toWorld } from './combat/math.ts'
import { Pursuit } from './combat/pursuit.ts'
import type { RecoveryStatus } from './combat/recovery.ts'
import { builds, yard, type Build } from './combat/yard.ts'
import type { Input } from './input.ts'
import type { DriverCommand } from './sim/drive.ts'
import type { Pose } from './sim/world.ts'
import type { View } from './view/scene.ts'
import { el, show } from './ui.ts'

type Hit = { report: HitReport; tick: number }

function braking(cmd: DriverCommand, pose: Pose) {
  return cmd.handbrake || (pose.gear < 0 ? cmd.throttle > 0 : cmd.brake > 0)
}

export function recoveryMessage(status: RecoveryStatus) {
  if (!status.active) return ''
  if (status.blocked) return 'Waiting to right'
  return 'Righting in ' + Math.max(0.1, status.remaining).toFixed(1) + ' s'
}

export function resultMessage({ winner, reason }: Result, rival: Build, face?: HitReport['face']) {
  if (reason === 'time') {
    return { verdict: 'Draw', outcome: 'Time expired', reason: 'Both cars survived the time limit.' }
  }
  if (winner === null) {
    return {
      verdict: 'Draw',
      outcome: 'Double knockout',
      reason: 'Both cars were knocked out on the same tick.',
    }
  }
  const armor = face ? face + ' armor' : 'armor'
  return {
    verdict: winner === 0 ? 'Victory' : 'Defeat',
    outcome: 'Knockout',
    reason:
      winner === 0
        ? `You broke through the ${rival}’s ${armor}.`
        : `The ${rival} broke through your ${armor}.`,
  }
}

export class DuelScreen {
  readonly game: ReturnType<typeof yard>
  private ai: Pursuit
  private hits: [Hit?, Hit?] = []
  private shots = [0, 0]
  private landed = [0, 0]
  readonly split: boolean
  brakes: Pair<boolean> = [false, false]
  previous: Pair<Pose>
  current: Pair<Pose>
  selecting = true

  constructor(player: Build, swivel: boolean, split: boolean) {
    this.split = split
    this.game = yard(player, swivel)
    this.ai = new Pursuit(this.game.match.duel)
    this.previous = this.current = this.game.match.poses()
    for (const [key, pressed] of Object.entries({
      players: split,
      bruiser: player === 'Bruiser',
      flanker: player === 'Flanker',
      fixed: !swivel,
      pivot: swivel,
    })) {
      document.querySelector(`[data-action="${key}"]`)!.setAttribute('aria-pressed', String(pressed))
    }
    show('weight', this.game.match.grounds.cars[0].spec.mass.toLocaleString('en-US') + ' kg')
    show('protection', builds[player].armor.front + ' front armor')
    show(
      'instruction',
      swivel
        ? 'Right-drag or use Q / E to aim. Hold F or left click to fire. Middle-click to recenter.'
        : 'Steer with A / D to line up the gun. Hold F or left click to fire. Use W / S to drive and brake.',
    )
    show('players', split ? 'Two players' : 'Solo vs AI')
    show('car-label', split ? 'Player 1' : 'Your car')
    if (split)
      show(
        'instruction',
        'Player 2 drives the ' +
          this.game.rival +
          ' with the first gamepad or arrow keys. Use / to fire and comma or period to aim.',
      )
    show('driver', (split ? 'P1 ' : '27 ') + player)
    show('opponent', this.game.rival + (split ? ' P2' : ' 84'))
  }

  get over() {
    return !!this.game.match.duel.result
  }

  start() {
    if (!this.selecting) {
      this.game.match.rematch()
      this.ai = new Pursuit(this.game.match.duel)
    }
    this.selecting = false
    this.hits = []
    this.shots = [0, 0]
    this.landed = [0, 0]
    this.brakes = [false, false]
    this.previous = this.current = this.game.match.poses()
    el('recovery-0').hidden = el('recovery-1').hidden = true
  }

  step(input: Input, view: View) {
    if (this.selecting || this.over) return
    const { match } = this.game
    const crew = (side: 0 | 1) => {
      const station = input.stations[side]
      const angle = view.cameras[side].yaw
      const aim = toWorld(this.current[side].rotation, { x: Math.sin(angle), y: 0, z: -Math.cos(angle) })
      return { drive: station.command(), gun: { aim, fire: station.fire } }
    }
    const first = crew(0)
    const second = this.split ? crew(1) : this.ai.drive(match.grounds, this.current)
    const { impacts, reports, recovered } = match.step([first, second])
    const next = match.poses()
    this.previous = [
      recovered.includes(0) ? next[0] : this.current[0],
      recovered.includes(1) ? next[1] : this.current[1],
    ]
    this.current = next
    this.brakes = [braking(first.drive, this.current[0]), braking(second.drive, this.current[1])]
    for (const impact of impacts) {
      this.shots[impact.shot.shooter]++
      view.impact(impact)
    }
    for (const report of reports) {
      this.landed[1 - report.target]++
      this.hits[report.target] = { report, tick: match.duel.tick }
    }
    if (this.over) {
      input.clear()
      this.finish()
    }
  }

  private finish() {
    const { match, rival } = this.game
    const result = match.duel.result!
    const face = this.hits[result.winner === 0 ? 1 : 0]?.report.face
    const message = resultMessage(result, rival, face)
    if (this.split && result.winner !== null) {
      message.verdict = 'Player ' + (result.winner + 1) + ' wins'
      message.reason = `The final shot broke through Player ${2 - result.winner}’s ${face} armor.`
    }
    show('verdict', message.verdict)
    show('outcome', message.outcome)
    show('reason', message.reason)
    const stats = (i: number) => `${this.landed[i]} hits / ${this.shots[i]} shots`
    show('summary', this.split ? 'P1   ' + stats(0) + '\nP2   ' + stats(1) : stats(0))
    el('recovery-0').hidden = el('recovery-1').hidden = true
    el('finish').hidden = false
  }

  draw(view: View, input: Input, alpha: number, elapsed: number) {
    const { match, swivel } = this.game
    const { cars, remaining, tick } = match.duel.snapshot()
    const recovery = match.recovery()
    view.duel(
      this.previous,
      this.current,
      cars,
      this.brakes,
      this.over ? 1 : alpha,
      elapsed,
      input.stations,
      this.split,
      this.selecting,
      this.over,
    )
    if (this.selecting) return
    const seconds = Math.ceil(remaining)
    show('timer', Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'))
    show('trigger', !this.over && input.stations[0].fire ? 'Firing' : 'Fire')
    const mount = (i: number) =>
      swivel ? 'Pivot ' + Math.round((cars[i].offset * 180) / Math.PI) + '°' : 'Fixed gun'
    show('aim', mount(0))
    const [own] = cars
    show('power', Math.round(own.mobility * 100) + '% torque')
    el('power').classList.toggle('damaged', own.mobility < 1)
    for (const side of [0, 1] as const) {
      const status = recovery[side]
      const showRecovery = !this.over && status.active && (side === 0 || this.split)
      el('recovery-' + side).hidden = !showRecovery
      if (showRecovery) show('recovery-' + side, recoveryMessage(status))
      if (this.split) {
        const { armor, mobility } = cars[side]
        const pose = this.current[side]
        show('speed-' + side, Math.round(Math.abs(pose.speed) * 3.6) + ' km/h')
        show('aim-' + side, mount(side) + (input.stations[side].fire ? '   Firing' : ''))
        show('camera-' + side, view.cameras[side].orbit ? 'Orbit' : 'Chase')
        show(
          'armor-' + side,
          `Front ${armor.front}   Left ${armor.left}   Right ${armor.right}   Rear ${armor.rear}`,
        )
        show('power-' + side, Math.round(mobility * 100) + '% torque')
      }
      const prefix = side ? 'enemy-' : ''
      const hp = cars[side].integrity
      show(prefix + 'hp', hp)
      el(prefix + 'life').style.width = hp + '%'
      const hit = this.hits[side]
      const last = hit && tick - hit.tick < 60 ? hit.report : null
      show(
        side ? 'dealt' : 'received',
        !last ? '' : last.face + (last.dealt ? ' · hull −' + last.dealt : ' · armor −' + last.absorbed),
      )
    }
    const impact = this.hits[0]
    for (const [face, value] of Object.entries(own.armor)) {
      const id = 'plate-' + face
      show(id, face + ' ' + value)
      el(id).classList.toggle('breached', !value)
      el(id).classList.toggle('hit', !!impact && tick - impact.tick < 15 && impact.report.face === face)
    }
  }
}
