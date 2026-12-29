import { beforeEach, expect, test } from 'vitest'
import { derive, type Blueprint } from '../../src/parts/blueprint.ts'
import { exportBlueprint, importBlueprint, loadBlueprint } from '../../src/parts/load.ts'
import { presets } from '../../src/parts/presets.ts'
import { BlueprintStore } from '../../src/parts/storage.ts'

class MemoryStorage implements Storage {
  private readonly entries = new Map<string, string>()
  get length() { return this.entries.size }
  key(index: number) { return [...this.entries.keys()][index] ?? null }
  getItem(key: string) { return this.entries.get(key) ?? null }
  setItem(key: string, value: string) { this.entries.set(key, value) }
  removeItem(key: string) { this.entries.delete(key) }
  clear() { this.entries.clear() }
}

const half = Math.PI / 7
const custom: Blueprint = {
  ...presets.A,
  parts: [
    ...presets.A.parts,
    {
      id: 'plate-2',
      part: 'ballast-250',
      label: 'Left sill ✦',
      position: { x: -0.1 - 0.2, y: 1 / 3, z: 1.1 },
      rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
    },
  ],
}

let storage: MemoryStorage
let store: BlueprintStore
beforeEach(() => {
  storage = new MemoryStorage()
  store = new BlueprintStore(storage)
})

test.each([...Object.entries(presets), ['custom', custom] as const])(
  'blueprint %s exports and imports without changing a digit',
  (_, blueprint) => {
    const copy = importBlueprint(exportBlueprint(blueprint))
    expect(copy).toEqual(blueprint)
    expect(derive(copy)).toEqual(derive(blueprint))
  },
)

const [engine] = presets.A.parts
const withPart = (change: object) => ({ ...presets.A, parts: [{ ...engine, ...change }] })
test.each<[string, unknown, string]>([
  ['null', null, 'Blueprint must be an object.'],
  ['a list', [], 'Blueprint must be an object.'],
  ['a missing version', { ...presets.A, schema: undefined }, 'Blueprint schema version must be a finite number.'],
  ['a newer version with a different shape', { schema: 2, body: {} }, 'Unsupported blueprint schema version 2.'],
  ['another catalog', { ...presets.A, catalog: 9 }, 'Unsupported parts catalog version 9.'],
  ['an unknown chassis', { ...presets.A, chassis: 'van' }, 'Unknown chassis "van".'],
  ['parts that are not a list', { ...presets.A, parts: { length: 1 } }, 'Blueprint parts must be a list.'],
  ['a null part', { ...presets.A, parts: [null] }, 'Part 1 must be an object.'],
  ['a blank id', withPart({ id: ' ' }), 'Part 1 id must be text.'],
  ['a repeated id', { ...presets.A, parts: [engine, engine] }, 'Part id "engine" is used more than once.'],
  ['an unknown part', withPart({ part: 'v9' }), 'Unknown part "v9" installed as "engine".'],
  ['a numeric label', withPart({ label: 7 }), 'Part "engine" label must be text.'],
  ['no position', withPart({ position: undefined }), 'Part "engine" position must be an object.'],
  ['a missing axis', withPart({ position: { x: 0, y: 0 } }), 'Part "engine" position z must be a finite number.'],
  ['a NaN position', withPart({ position: { x: NaN, y: 0, z: 0 } }), 'position x must be a finite number.'],
  ['an infinite position', withPart({ position: { x: 0, y: Infinity, z: 0 } }), 'position y must be a finite number.'],
  ['a text position', withPart({ position: { x: '1', y: 0, z: 0 } }), 'position x must be a finite number.'],
  ['a distant part', withPart({ position: { x: 0, y: 0, z: 1e300 } }), 'position z must be within 10 m of the car.'],
  ['a zero rotation', withPart({ rotation: { x: 0, y: 0, z: 0, w: 0 } }), 'rotation must be a unit quaternion.'],
  ['a stretched rotation', withPart({ rotation: { x: 0, y: 1, z: 0, w: 1 } }), 'rotation must be a unit quaternion.'],
])('loading rejects %s', (_, data, message) => {
  expect(() => loadBlueprint(data)).toThrow(message)
})

test('import reports text that is not JSON', () => {
  expect(() => importBlueprint('{"schema": 1,')).toThrow('This is not valid JSON.')
})

test('import accepts a hand-written quarter turn and drops unknown fields', () => {
  const rotation = { x: 0, y: 0.7071, z: 0, w: 0.7071 }
  const json = JSON.stringify({ ...withPart({ rotation, colour: 'red' }), note: 'mine' })
  expect(importBlueprint(json)).toEqual(withPart({ rotation }))
})

test('export refuses a blueprint that could not be imported', () => {
  const position = { x: NaN, y: 0, z: 0 }
  expect(() => exportBlueprint(withPart({ position }))).toThrow('finite number')
})

test('saved blueprints survive a new store over the same storage', () => {
  storage.setItem('unrelated', 'x')
  expect(store.save('  Sill test ', custom)).toBe('Sill test')
  store.save('Bruiser', presets.B)
  const reopened = new BlueprintStore(storage)
  expect(reopened.names()).toEqual(['Bruiser', 'Sill test'])
  expect(reopened.load('Sill test')).toEqual(custom)
  expect(derive(reopened.load('Bruiser'))).toEqual(derive(presets.B))
})

test('saving replaces the same name, and removing leaves other entries alone', () => {
  storage.setItem('unrelated', 'x')
  store.save('One', presets.A)
  store.save('Two', presets.C)
  store.save('One', presets.D)
  expect(store.load('One')).toEqual(presets.D)
  store.remove('One')
  expect(store.has('One')).toBe(false)
  expect(store.names()).toEqual(['Two'])
  expect(storage.getItem('unrelated')).toBe('x')
  expect(() => store.load('One')).toThrow('No saved blueprint is named "One".')
})

test('a damaged entry names itself and leaves the others loadable', () => {
  store.save('Good', presets.A)
  storage.setItem('realcar:blueprint:Bad', '{"schema": 1')
  expect(store.names()).toEqual(['Bad', 'Good'])
  expect(() => store.load('Bad')).toThrow('Could not load "Bad". This is not valid JSON.')
  expect(store.load('Good')).toEqual(presets.A)
})

test('a failed save keeps the previous version', () => {
  store.save('One', presets.A)
  expect(() => store.save(' ', presets.A)).toThrow('Enter a name')
  expect(() => store.save('One', { ...presets.A, chassis: 'van' })).toThrow('Unknown chassis')
  storage.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
  expect(() => store.save('One', presets.B)).toThrow('Could not save "One". Browser storage is full or blocked.')
  expect(store.load('One')).toEqual(presets.A)
})
