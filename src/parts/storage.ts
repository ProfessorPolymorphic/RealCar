import type { Blueprint } from './blueprint.ts'
import { exportBlueprint, importBlueprint } from './load.ts'

const prefix = 'realcar:blueprint:'

/** Saved blueprints by name, one entry each, so a damaged entry cannot take the others with it. */
export class BlueprintStore {
  private readonly storage: Storage

  /** Pass localStorage in the browser. Reading that global can itself throw when site data is blocked. */
  constructor(storage: Storage) {
    this.storage = storage
  }

  /** Names in alphabetical order, including entries that no longer load. */
  names(): string[] {
    return Array.from({ length: this.storage.length }, (_, i) => this.storage.key(i))
      .filter((key) => key !== null)
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length))
      .sort((a, b) => a.localeCompare(b))
  }

  has(name: string) {
    return this.storage.getItem(prefix + name.trim()) !== null
  }

  /** Save under a name, replacing any blueprint already there. Returns the trimmed name. */
  save(name: string, blueprint: Blueprint): string {
    const key = name.trim()
    if (!key) throw Error('Enter a name for this blueprint.')
    const json = exportBlueprint(blueprint)
    try {
      this.storage.setItem(prefix + key, json)
    } catch (cause) {
      throw Error(`Could not save "${key}". Browser storage is full or blocked.`, { cause })
    }
    return key
  }

  /** Read a saved blueprint. Throws when the name is missing or the saved data is damaged. */
  load(name: string): Blueprint {
    const key = name.trim()
    const json = this.storage.getItem(prefix + key)
    if (json === null) throw Error(`No saved blueprint is named "${key}".`)
    try {
      return importBlueprint(json)
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : String(cause)
      throw Error(`Could not load "${key}". ${reason}`, { cause })
    }
  }

  remove(name: string) {
    this.storage.removeItem(prefix + name.trim())
  }
}
