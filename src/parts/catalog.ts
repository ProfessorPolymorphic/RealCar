export type HalfSize = readonly [x: number, y: number, z: number]

/** How a part must be held. Recorded for the garage editor. Nothing enforces it yet. */
export type Attachment = 'structure' | 'volume' | 'surface' | 'socket' | 'station'

export interface PartDefinition {
  readonly kind: 'engine' | 'crew' | 'ballast'
  readonly name: string
  /** kg */
  readonly mass: number
  /** Occupied box as half extents in metres, before the installed rotation. */
  readonly half: HalfSize
  /** Untuned placeholder. */
  readonly cost: number
  readonly attachment: Attachment
}

export interface ChassisDefinition {
  readonly name: string
  readonly mass: number
  readonly half: HalfSize
  /** Center of the mass box from the body origin, which lies midway between the axles. */
  readonly position: { readonly x: number; readonly y: number; readonly z: number }
  /** Distance from the body origin to each axle in metres. */
  readonly axle: number
  /** Untuned placeholder. */
  readonly cost: number
}

/** Raise this when a definition changes in a way that alters saved builds. */
export const catalogVersion = 1

export const chassis = {
  coupe: {
    name: 'Shell and running gear',
    mass: 1190,
    half: [0.92, 0.38, 2.2],
    position: { x: 0, y: -0.06, z: 0.11 },
    axle: 1.36,
    cost: 6000,
  },
} as const satisfies Record<string, ChassisDefinition>

export const parts = {
  v8: {
    kind: 'engine',
    name: 'V8',
    mass: 235,
    half: [0.37, 0.29, 0.41],
    cost: 2500,
    attachment: 'structure',
  },
  driver: {
    kind: 'crew',
    name: 'Driver',
    mass: 75,
    half: [0.22, 0.35, 0.24],
    cost: 0,
    attachment: 'station',
  },
  'ballast-250': {
    kind: 'ballast',
    name: '250 kg ballast',
    mass: 250,
    half: [0.52, 0.08, 0.28],
    cost: 150,
    attachment: 'surface',
  },
} as const satisfies Record<string, PartDefinition>
