import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { expect, test } from 'vitest'

const root = resolve(import.meta.dirname, '..')
const markdown = (folder: string, recursive: boolean) =>
  readdirSync(join(root, folder), { recursive, encoding: 'utf8' })
    .filter((name) => name.endsWith('.md'))
    .map((name) => join(root, folder, name))
const read = (file: string) => readFileSync(file, 'utf8').replace(/^```.*?^```/gms, '')

/** Heading anchors as GitHub generates them. */
function anchors(file: string) {
  const seen = new Map<string, number>()
  return [...read(file).matchAll(/^#{1,6} +(.+?)\r?$/gm)].map(([, heading]) => {
    const text = heading.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    const slug = text.toLowerCase().replace(/[^\p{L}\p{N}\p{M} _-]/gu, '').replaceAll(' ', '-')
    const count = seen.get(slug) ?? 0
    seen.set(slug, count + 1)
    return count ? slug + '-' + count : slug
  })
}

function broken(file: string) {
  return [...read(file).matchAll(/\]\(([^)\s]+)\)/g)]
    .map(([, link]) => link)
    .filter((link) => {
      if (/^[a-z]+:/i.test(link)) return false
      const [path, anchor] = decodeURIComponent(link).split('#')
      const target = path ? resolve(dirname(file), path) : file
      if (!existsSync(target)) return true
      return !!anchor && statSync(target).isFile() && target.endsWith('.md') && !anchors(target).includes(anchor)
    })
}

test('relative links, images and heading anchors in the docs resolve', () => {
  const files = [...markdown('.', false), ...markdown('docs', true)]
  expect(files.length).toBeGreaterThan(20)
  expect(files.flatMap((file) => broken(file).map((link) => file.slice(root.length + 1) + ' -> ' + link))).toEqual([])
})
