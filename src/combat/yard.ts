import type { Loadout, Pair } from './duel.ts'
import { Match, type Start } from './match.ts'
import { fixedBracket, limitedPivot } from './weapon.ts'

export const halfYard = 44
export const walls = [-1, 1].flatMap((side) => [
  { x: side * (halfYard + 0.5), z: 0, width: 1, length: 90, height: 1.35 },
  { x: 0, z: side * (halfYard + 0.5), width: 88, length: 1, height: 1.35 },
])

// Use the measured front ballast as the mass of the Bruiser's extra plate.
export const builds = {
  Bruiser: { setup: 'B', armor: { front: 110, left: 35, right: 35, rear: 20 } },
  Flanker: { setup: 'A', armor: { front: 50, left: 35, right: 35, rear: 20 } },
} as const
export type Build = keyof typeof builds
export const gun = { damage: 5, rate: 8, barrel: 0.9 }
export const pivot = { x: 0, y: 0.12, z: -2.17 }
export const duration = 90
export const starts: Pair<Start> = [
  { x: 0, z: 19, heading: 0 },
  { x: 6, z: -19, heading: Math.PI - 0.48 },
]

export function yard(player: Build, swivel: boolean) {
  const rival: Build = player === 'Bruiser' ? 'Flanker' : 'Bruiser'
  const loadout = (name: Build): Loadout => ({
    mount: swivel ? limitedPivot(pivot) : fixedBracket(pivot),
    gun,
    protection: { armor: builds[name].armor, integrity: 100 },
  })
  const match = new Match([loadout(player), loadout(rival)], starts, duration, {
    setups: [builds[player].setup, builds[rival].setup],
    walls,
  })
  return { match, player, rival, swivel }
}
