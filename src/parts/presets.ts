import { schemaVersion, type Blueprint, type InstalledPart } from './blueprint.ts'
import { catalogVersion } from './catalog.ts'

const upright = { x: 0, y: 0, z: 0, w: 1 }

function build(...extra: InstalledPart[]): Blueprint {
  return {
    schema: schemaVersion,
    catalog: catalogVersion,
    chassis: 'coupe',
    parts: [
      { id: 'engine', part: 'v8', position: { x: 0, y: 0, z: -1.25 }, rotation: upright },
      { id: 'driver', part: 'driver', position: { x: 0, y: 0.28, z: 0.04 }, rotation: upright },
      ...extra,
    ],
  }
}

function ballast(label: string, y: number, z: number): InstalledPart {
  return { id: 'ballast', part: 'ballast-250', label, position: { x: 0, y, z }, rotation: upright }
}

export const presets = {
  A: build(),
  B: build(ballast('Front', 0, -1.2)),
  C: build(ballast('Rear', 0, 1.2)),
  D: build(ballast('Raised rear', 0.92, 1.2)),
}
