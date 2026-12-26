import type { HitReport, Pair, Result } from './combat/duel.ts'
import { toWorld } from './combat/math.ts'
import { Pursuit } from './combat/pursuit.ts'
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
  private shots = 0
  private landed = 0
  brakes: Pair<boolean> = [false, false]
  previous: Pair<Pose>
  current: Pair<Pose>
  selecting = true

  constructor(player: Build, swivel: boolean) {
    this.game = yard(player, swivel)
    this.ai = new Pursuit(this.game.match.duel)
    this.previous = this.current = this.game.match.poses()
    for (const [key, pressed] of Object.entries({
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
    show('driver', '27 · ' + player)
    show('opponent', this.game.rival + ' · 84')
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
    this.shots = this.landed = 0
    this.brakes = [false, false]
    this.previous = this.current = this.game.match.poses()
  }

  step(input: Input, view: View) {
    if (this.selecting || this.over) return
    const { match } = this.game
    const [player] = this.current
    const angle = view.look
    const aim = toWorld(player.rotation, { x: Math.sin(angle), y: 0, z: -Math.cos(angle) })
    const human = { drive: input.command(), gun: { aim, fire: input.fire } }
    const bot = this.ai.drive(match.grounds, this.current)
    const { impacts, reports } = match.step([human, bot])
    this.previous = this.current
    this.current = match.poses()
    this.brakes = [braking(human.drive, this.current[0]), braking(bot.drive, this.current[1])]
    for (const impact of impacts) {
      if (impact.shot.shooter === 0) this.shots++
      view.impact(impact)
    }
    for (const report of reports) {
      if (report.target === 1) this.landed++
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
    show('verdict', message.verdict)
    show('outcome', message.outcome)
    show('reason', message.reason)
    show('summary', `${this.landed} hits  /  ${this.shots} shots`)
    el('finish').hidden = false
  }

  draw(view: View, input: Input, alpha: number, elapsed: number) {
    const { match, swivel } = this.game
    const { cars, remaining, tick } = match.duel.snapshot()
    view.duel(
      this.previous,
      this.current,
      cars,
      this.brakes,
      this.over ? 1 : alpha,
      elapsed,
      input.dx,
      input.dy,
      this.selecting,
      this.over,
    )
    if (this.selecting) return
    const seconds = Math.ceil(remaining)
    show('timer', Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'))
    show('trigger', !this.over && input.fire ? 'Firing' : 'Fire')
    show('aim', swivel ? 'Pivot ' + Math.round((cars[0].offset * 180) / Math.PI) + '°' : 'Fixed gun')
    const [own] = cars
    show('power', Math.round(own.mobility * 100) + '% torque')
    el('power').classList.toggle('damaged', own.mobility < 1)
    for (const side of [0, 1] as const) {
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
