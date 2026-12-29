import R from '@dimforge/rapier3d-compat'
import { beforeAll, expect, test } from 'vitest'
import { starts as bases } from '../../src/combat/yard.ts'
import { balanceStarts, playRound, summarize } from './balance.ts'

beforeAll(async () => {
  await R.init()
})

test('the same seed gives the same AI duel twice', () => {
  const combination = { mount: 'pivot', bruiserSide: 0, swappedStarts: false } as const
  expect(playRound(combination, 3)).toEqual(playRound(combination, 3))
})

test('starts vary both ways on every axis and swapping exchanges the same pair', () => {
  const seeds = Array.from({ length: 20 }, (_, seed) => seed)
  for (const side of [0, 1] as const) {
    for (const axis of ['x', 'z', 'heading'] as const) {
      const shifts = seeds.map((seed) => balanceStarts(seed, false)[side][axis] - bases[side][axis])
      expect(Math.min(...shifts)).toBeLessThan(0)
      expect(Math.max(...shifts)).toBeGreaterThan(0)
    }
  }
  for (const seed of seeds) {
    const [south, north] = balanceStarts(seed, false)
    expect(balanceStarts(seed, true)).toEqual([north, south])
  }
})

test('starts stay in the yard and counting separates wins, draws and faces', () => {
  const starts = balanceStarts(2, true)
  for (const start of starts) {
    expect(Math.abs(start.x)).toBeLessThan(44)
    expect(Math.abs(start.z)).toBeLessThan(44)
  }
  expect(Math.hypot(starts[0].x - starts[1].x, starts[0].z - starts[1].z)).toBeGreaterThan(30)
  const combination = { mount: 'fixed', bruiserSide: 1, swappedStarts: true } as const
  const first = playRound(combination, 0)
  const summary = summarize(combination, [first])
  expect(summary.rounds).toBe(1)
  expect(summary.wins.Bruiser + summary.wins.Flanker + summary.draws).toBe(1)
  expect(summary.sideWins[0] + summary.sideWins[1] + summary.draws).toBe(1)
  expect(Object.values(summary.hits).reduce((sum, hits) => sum + hits, 0)).toBe(
    Object.values(first.hits).reduce((sum, hits) => sum + hits, 0),
  )
})
