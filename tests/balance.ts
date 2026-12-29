import R from '@dimforge/rapier3d-compat'
import { runBalance, type BalanceSummary } from './combat/balance.ts'

function format(rows: readonly BalanceSummary[]) {
  const lines = [
    '| Mount | Bruiser side | Starts | Rounds | Bruiser wins | Flanker wins | Draws | Side 0 wins | Side 1 wins | Median KO (s) | Front hits | Rear hits | Left hits | Right hits |',
    '| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ]
  for (const row of rows) {
    lines.push(`| ${row.mount} | ${row.bruiserSide} | ${row.swappedStarts ? 'swapped' : 'original'} | ${row.rounds} | ${row.wins.Bruiser} | ${row.wins.Flanker} | ${row.draws} | ${row.sideWins[0]} | ${row.sideWins[1]} | ${row.medianKnockoutSeconds?.toFixed(2) ?? '—'} | ${row.hits.front} | ${row.hits.rear} | ${row.hits.left} | ${row.hits.right} |`)
  }
  return lines.join('\n')
}

await R.init()
console.log('AI vs AI duel balance: 20 deterministic starts per combination; median covers knockouts only.')
console.log(format(runBalance()))
