import { catalogVersion, chassis, parts, type ChassisDefinition, type PartDefinition } from './catalog.ts'

export const schemaVersion = 1
export const gravity = 9.81

/** Position in metres and unit quaternion, relative to the body origin. +X right, +Y up, -Z forward. */
export interface Transform {
  readonly position: { readonly x: number; readonly y: number; readonly z: number }
  readonly rotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number }
}

export interface InstalledPart extends Transform {
  /** Names this installation within the blueprint. */
  readonly id: string
  /** Part ID in the catalog. */
  readonly part: string
  /** Shown instead of the catalog name. */
  readonly label?: string
}

/** A saved design. Plain JSON data: derived values are recomputed on load and never stored. */
export interface Blueprint {
  readonly schema: number
  readonly catalog: number
  readonly chassis: string
  readonly parts: readonly InstalledPart[]
}

/** Throws unless a saved version matches this build. */
export function supported(name: string, found: number, expected: number) {
  if (found !== expected) throw Error(`Unsupported ${name} version ${found}. This build supports ${expected}.`)
}

/** Vehicle specification for a blueprint. Throws on unknown IDs and unsupported versions. */
export function derive(blueprint: Blueprint) {
  supported('blueprint schema', blueprint.schema, schemaVersion)
  supported('parts catalog', blueprint.catalog, catalogVersion)
  if (!Object.hasOwn(chassis, blueprint.chassis)) throw Error(`Unknown chassis "${blueprint.chassis}".`)
  const base: ChassisDefinition = chassis[blueprint.chassis as keyof typeof chassis]
  const place = (
    { name, mass, half }: ChassisDefinition | PartDefinition,
    { x, y, z }: Transform['position'],
    rotation: Transform['rotation'],
  ) => ({ name, mass, x, y, z, rotation: { ...rotation }, half: [...half] })

  const placed = [place(base, base.position, { x: 0, y: 0, z: 0, w: 1 })]
  let cost = base.cost
  for (const { id, part, label, position, rotation } of blueprint.parts) {
    if (!Object.hasOwn(parts, part)) throw Error(`Unknown part "${part}" installed as "${id}".`)
    const definition: PartDefinition = parts[part as keyof typeof parts]
    placed.push({ ...place(definition, position, rotation), name: label ?? definition.name })
    cost += definition.cost
  }

  const mass = placed.reduce((sum, p) => sum + p.mass, 0)
  const center = (axis: 'x' | 'y' | 'z') => placed.reduce((sum, p) => sum + p.mass * p[axis], 0) / mass
  const front = (base.axle - center('z')) / (2 * base.axle)
  return {
    parts: placed,
    mass,
    /** Sum of untuned placeholder costs. */
    cost,
    x: center('x'),
    y: center('y'),
    z: center('z'),
    front,
    frontN: front * mass * gravity,
    rearN: (1 - front) * mass * gravity,
  }
}
