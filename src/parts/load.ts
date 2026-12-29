import { catalogVersion } from './catalog.ts'
import { derive, schemaVersion, supported, type Blueprint, type InstalledPart } from './blueprint.ts'

/** Farthest a part may sit from the body origin on each axis, in metres. Catches corrupt data, not poor fit. */
export const reach = 10

/** Far above any sensible car. Each part adds work to every tick, and many thousands crash the physics engine. */
export const maxParts = 256

type Fields = Record<string, unknown>

function check(ok: boolean, problem: string): asserts ok {
  if (!ok) throw Error(problem)
}

function fields(value: unknown, name: string): Fields {
  check(typeof value === 'object' && value !== null && !Array.isArray(value), `${name} must be an object.`)
  return value as Fields
}

function text(value: unknown, name: string) {
  check(typeof value === 'string', `${name} must be text.`)
  check(value.trim() !== '', `${name} must not be blank.`)
  return value
}

function number(value: unknown, name: string) {
  check(typeof value === 'number' && Number.isFinite(value), `${name} must be a finite number.`)
  // JSON has no negative zero, so drop it here to keep round trips exact.
  return value === 0 ? 0 : value
}

function installed(value: unknown, index: number): InstalledPart {
  const part = fields(value, `Part ${index + 1}`)
  const id = text(part.id, `Part ${index + 1} id`)
  const name = `Part "${id}"`
  const p = fields(part.position, `${name} position`)
  const q = fields(part.rotation, `${name} rotation`)
  const along = (axis: 'x' | 'y' | 'z') => {
    const distance = number(p[axis], `${name} position ${axis}`)
    check(Math.abs(distance) <= reach, `${name} position ${axis} must be within ${reach} m of the car.`)
    return distance
  }
  const turn = (axis: 'x' | 'y' | 'z' | 'w') => number(q[axis], `${name} rotation ${axis}`)
  const position = { x: along('x'), y: along('y'), z: along('z') }
  const rotation = { x: turn('x'), y: turn('y'), z: turn('z'), w: turn('w') }
  const length = Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w)
  // Loose enough for a hand-written 0.7071.
  check(Math.abs(length - 1) < 1e-4, `${name} rotation must be a unit quaternion.`)
  return {
    id,
    part: text(part.part, `${name} catalog part`),
    ...(part.label === undefined ? {} : { label: text(part.label, `${name} label`) }),
    position,
    rotation,
  }
}

/**
 * Turn untrusted data into a blueprint the simulation can use. Throws an error naming the first
 * problem. Unknown fields are dropped. Whether the parts fit together is a separate check.
 */
export function loadBlueprint(data: unknown): Blueprint {
  const source = fields(data, 'Blueprint')
  // Check versions first. Other versions may arrange the rest differently.
  const schema = number(source.schema, 'Blueprint schema version')
  supported('blueprint schema', schema, schemaVersion)
  const catalog = number(source.catalog, 'Parts catalog version')
  supported('parts catalog', catalog, catalogVersion)
  const chassis = text(source.chassis, 'Chassis')
  check(Array.isArray(source.parts), 'Blueprint parts must be a list.')
  const count = source.parts.length
  check(count <= maxParts, `Blueprint has ${count} parts. The limit is ${maxParts}.`)
  // Unlike map, from visits gaps in the list.
  const parts = Array.from(source.parts, installed)
  const seen = new Set<string>()
  for (const { id } of parts) {
    check(!seen.has(id), `Part id "${id}" is used more than once.`)
    seen.add(id)
  }
  const blueprint = { schema, catalog, chassis, parts }
  // Rejects unknown chassis and catalog parts.
  derive(blueprint)
  return blueprint
}

/** Read a blueprint from exported JSON. */
export function importBlueprint(json: string): Blueprint {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    throw Error('This is not valid JSON.')
  }
  return loadBlueprint(data)
}

/** Write a blueprint as readable JSON. Refuses anything that could not be imported again. */
export function exportBlueprint(blueprint: Blueprint): string {
  return JSON.stringify(loadBlueprint(blueprint), null, 2)
}
