import { Match, type Start } from '../../src/combat/match.ts'
import type { Face } from '../../src/combat/damage.ts'
import type { Loadout, Pair, Side } from '../../src/combat/duel.ts'
import { Pursuit } from '../../src/combat/pursuit.ts'
import { fixedBracket, limitedPivot } from '../../src/combat/weapon.ts'
import { builds, duration, gun, pivot, starts, walls, type Build } from '../../src/combat/yard.ts'
import { dt } from '../../src/sim/spec.ts'

export type MountKind = 'fixed' | 'pivot'
export type FaceHits = Record<Face, number>

export interface Combination {
  readonly mount: MountKind
  readonly bruiserSide: Side
  readonly swappedStarts: boolean
}

export interface RoundResult {
  readonly winner: Build | null
  readonly winningSide: Side | null
  readonly knockoutSeconds: number | null
  readonly hits: FaceHits
}

export interface BalanceSummary extends Combination {
  readonly rounds: number
  readonly wins: Record<Build, number>
  readonly draws: number
  readonly sideWins: Pair<number>
  readonly medianKnockoutSeconds: number | null
  readonly hits: FaceHits
}

const faces: readonly Face[] = ['front', 'rear', 'left', 'right']
const emptyHits = (): FaceHits => ({ front: 0, rear: 0, left: 0, right: 0 })

/** A small integer PRNG keeps start variation repeatable without random or clock state. */
function offsets(seed: number) {
  let state = (seed + 1) >>> 0
  return Array.from({ length: 6 }, () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return ((state >>> 0) / 0x1_0000_0000 - 0.5) * 2
  })
}

/** Both cars remain near their original half of the yard, at least 30 m apart. */
export function balanceStarts(seed: number, swapped: boolean): Pair<Start> {
  if (!Number.isInteger(seed) || seed < 0) throw new Error('seed must be a non-negative integer')
  const noise = offsets(seed)
  const bases = swapped ? [starts[1], starts[0]] : starts
  return bases.map((base, side) => ({
    x: base.x + noise[side * 3] * 3,
    z: base.z + noise[side * 3 + 1] * 2,
    heading: base.heading + noise[side * 3 + 2] * 0.16,
  })) as unknown as Pair<Start>
}

function loadout(name: Build, mount: MountKind): Loadout {
  return {
    mount: mount === 'pivot' ? limitedPivot(pivot) : fixedBracket(pivot),
    gun,
    protection: { armor: builds[name].armor, integrity: 100 },
  }
}

export function playRound(combination: Combination, seed: number): RoundResult {
  const names: Pair<Build> = combination.bruiserSide === 0
    ? ['Bruiser', 'Flanker']
    : ['Flanker', 'Bruiser']
  const match = new Match(
    [loadout(names[0], combination.mount), loadout(names[1], combination.mount)],
    balanceStarts(seed, combination.swappedStarts),
    duration,
    { setups: [builds[names[0]].setup, builds[names[1]].setup], walls },
  )
  try {
    const drivers = [new Pursuit(match.duel, 0), new Pursuit(match.duel, 1)] as const
    const hits = emptyHits()
    while (!match.duel.result) {
      const poses = match.poses()
      const { reports } = match.step([
        drivers[0].drive(match.grounds, poses),
        drivers[1].drive(match.grounds, poses),
      ])
      for (const report of reports) hits[report.face]++
    }
    const { result, tick } = match.duel
    const winningSide = result!.winner
    return {
      winner: winningSide === null ? null : names[winningSide],
      winningSide,
      knockoutSeconds: result!.reason === 'knockout' ? tick * dt : null,
      hits,
    }
  } finally {
    match.free()
  }
}

export function summarize(combination: Combination, rounds: readonly RoundResult[]): BalanceSummary {
  const wins: Record<Build, number> = { Bruiser: 0, Flanker: 0 }
  const sideWins: [number, number] = [0, 0]
  const hits = emptyHits()
  const knockouts: number[] = []
  let draws = 0
  for (const round of rounds) {
    if (round.winner === null) draws++
    else wins[round.winner]++
    if (round.winningSide !== null) sideWins[round.winningSide]++
    if (round.knockoutSeconds !== null) knockouts.push(round.knockoutSeconds)
    for (const face of faces) hits[face] += round.hits[face]
  }
  knockouts.sort((a, b) => a - b)
  const middle = Math.floor(knockouts.length / 2)
  const medianKnockoutSeconds = knockouts.length === 0
    ? null
    : knockouts.length % 2
      ? knockouts[middle]
      : (knockouts[middle - 1] + knockouts[middle]) / 2
  return {
    ...combination,
    rounds: rounds.length,
    wins,
    draws,
    sideWins,
    medianKnockoutSeconds,
    hits,
  }
}

export function runBalance(rounds = 20): BalanceSummary[] {
  if (!Number.isInteger(rounds) || rounds < 1) throw new Error('rounds must be a positive integer')
  const summaries: BalanceSummary[] = []
  for (const mount of ['fixed', 'pivot'] as const) {
    for (const bruiserSide of [0, 1] as const) {
      for (const swappedStarts of [false, true]) {
        const combination = { mount, bruiserSide, swappedStarts }
        const results = Array.from({ length: rounds }, (_, seed) => playRound(combination, seed))
        summaries.push(summarize(combination, results))
      }
    }
  }
  return summaries
}
