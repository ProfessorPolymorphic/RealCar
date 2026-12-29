import R from '@dimforge/rapier3d-compat'
import { beforeAll, expect, test } from 'vitest'
import { balanceStarts, playRound, summarize } from './balance.ts'

beforeAll(async () => {
  await R.init()
})

test('the same seed gives the same AI duel twice', () => {
  const combination = { mount: 'pivot', bruiserSide: 0, swappedStarts: false } as const
  expect(playRound(combination, 3)).toEqual(playRound(combination, 3))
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
