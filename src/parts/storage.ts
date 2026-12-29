import type { Blueprint } from './blueprint.ts'
import { exportBlueprint, importBlueprint } from './load.ts'

const prefix = 'realcar:blueprint:'

/** The form names are saved in. Accented letters can be typed two ways that look the same. */
const tidy = (name: string) => name.trim().normalize('NFC')

/** Run a storage call and explain a failure. Any of them can throw when site data is blocked. */
function attempt<T>(failure: string, call: () => T): T {
  try {
    return call()
  } catch (cause) {
    throw Error(failure, { cause })
  }
}

/**
 * Saved blueprints by name, one entry each, so a damaged entry cannot take the others with it.
 * `save` and `has` take a name as typed. `load` and `remove` take a name exactly as `names` lists it.
 */
export class BlueprintStore {
  private readonly storage: Storage

  /** Pass localStorage in the browser. Reading that global can itself throw when site data is blocked. */
  constructor(storage: Storage) {
    this.storage = storage
  }

  /** Names in alphabetical order, including entries that no longer load. */
  names(): string[] {
    const keys = attempt('Could not read saved blueprints. Browser storage is blocked.', () =>
      Array.from({ length: this.storage.length }, (_, i) => this.storage.key(i)),
    )
    return keys
      .filter((key) => key !== null)
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length))
      .sort((a, b) => a.localeCompare(b))
  }

  /** Whether saving under this name would replace a blueprint. */
  has(name: string): boolean {
    const key = tidy(name)
    if (!key) return false
    return attempt(
      'Could not read saved blueprints. Browser storage is blocked.',
      () => this.storage.getItem(prefix + key) !== null,
    )
  }

  /** Save under a name, replacing any blueprint already there. Returns the name as listed. */
  save(name: string, blueprint: Blueprint): string {
    const key = tidy(name)
    if (!key) throw Error('Enter a name for this blueprint.')
    const json = exportBlueprint(blueprint)
    attempt(`Could not save "${key}". Browser storage is full or blocked.`, () =>
      this.storage.setItem(prefix + key, json),
    )
    return key
  }

  /** Read a saved blueprint. Throws when the name is missing or the saved data is damaged. */
  load(name: string): Blueprint {
    const json = attempt(`Could not load "${name}". Browser storage is blocked.`, () =>
      this.storage.getItem(prefix + name),
    )
    if (json === null) throw Error(`No saved blueprint is named "${name}".`)
    try {
      return importBlueprint(json)
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : String(cause)
      throw Error(`Could not load "${name}". ${reason}`, { cause })
    }
  }

  remove(name: string) {
    attempt(`Could not remove "${name}". Browser storage is blocked.`, () =>
      this.storage.removeItem(prefix + name),
    )
  }
}
