import { specification, type Setup } from '../sim/spec.ts'

export type Car = ReturnType<typeof specification>
export type Part = Car['parts'][number]

export function component(part: Part) {
  switch (part.name) {
    case 'Shell and running gear': return 'shell'
    case 'V8': return 'engine'
    case 'Driver': return 'driver'
    // The optional weight takes its name from the active setup.
    default: return 'ballast'
  }
}

export type Component = ReturnType<typeof component>

export function inspect(id: Setup, selected: Component, previous?: Car) {
  const car = specification(id)
  const part = car.parts.find(p => component(p) === selected) ?? car.parts[0]
  const change = previous && {
    from: previous.id,
    front: Math.round(car.frontN - previous.frontN),
    rear: Math.round(car.rearN - previous.rearN),
  }
  return { car, part, change }
}

// Display-only translations in metres. Lift front ballast above the engine.
export function lift(part: Part, exploded: boolean) {
  if (!exploded) return 0
  switch (component(part)) {
    case 'shell': return 0
    case 'engine': return 1
    case 'driver': return 1.12
    case 'ballast': return (part.z < 0 ? 1.65 : 1.2) - part.y
  }
}
