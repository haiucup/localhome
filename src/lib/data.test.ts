import { describe, expect, it } from 'vitest'
import { isGithubUsername, LIMITS, normalizeUrl, parseBackgroundImage, parsePort, parseProjects, parseSettings, parseShortcuts, parseTodos } from './data'

describe('normalizeUrl', () => {
  it.each([
    ['github.com', 'https://github.com/'],
    ['http://contoh.id/a?b=1', 'http://contoh.id/a?b=1'],
    ['localhost:3000', 'http://localhost:3000/'],
  ])('%s menjadi %s', (input, output) => expect(normalizeUrl(input)).toBe(output))

  it.each(['', 'github', 'a b.com', 'javascript:alert(1)', 'javascript://x.com/%0aalert(1)', 'file:///etc/passwd'])(
    'menolak %j',
    (input) => expect(normalizeUrl(input)).toBeNull(),
  )
})

it('parseBackgroundImage menolak selain data URL gambar', () => {
  expect(parseBackgroundImage('data:image/webp;base64,UklGRg==')).toBe('data:image/webp;base64,UklGRg==')
  const bad = ['https://x.com/a.png', 'data:text/html;base64,AAAA', 'data:image/webp;base64,AA);x:url(', null]
  expect(bad.map(parseBackgroundImage)).toEqual([null, null, null, null])
})

it('parsePort hanya menerima 1 sampai 65535', () => {
  expect(['1', '65535', 3000, ' 80 '].map(parsePort)).toEqual([1, 65535, 3000, 80])
  expect(['0', '65536', '3.5', 'abc', '', -1, null].map(parsePort)).toEqual(Array(7).fill(null))
})

it('isGithubUsername menolak karakter yang bisa mengubah query', () => {
  expect(isGithubUsername('octo-cat')).toBe(true)
  expect(['', '-a', 'a b', 'a+type:pr', 'a'.repeat(40)].some(isGithubUsername)).toBe(false)
})

it('parseSettings memberi nilai bawaan dan membuang nilai yang salah', () => {
  expect(parseSettings(undefined)).toMatchObject({ onboarded: false, showSeconds: true, showGreeting: true, blurClock: true, theme: 'system', background: 'image', city: null })
  const settings = parseSettings({ theme: 'neon', background: 'url(x)', widgets: { github: false }, city: { name: 'X' } })
  expect(settings).toMatchObject({ theme: 'system', background: 'image', city: null })
  expect(settings.widgets).toMatchObject({ github: false, clock: true })
})

it('daftar membuang item rusak, mengganti id kembar, dan mematuhi batas', () => {
  const todos = parseTodos([{ id: 'a', text: 'x' }, { id: 'a', text: 'y', done: true }, { text: ' ' }, null])
  expect(todos.map((todo) => [todo.text, todo.done])).toEqual([['x', false], ['y', true]])
  expect(todos[0].id).not.toBe(todos[1].id)
  expect(parseProjects([{ port: 99999 }, { port: 3000 }])).toMatchObject([{ name: 'localhost:3000', port: 3000 }])
  expect(parseShortcuts(Array(20).fill({ url: 'a.com' }))).toHaveLength(LIMITS.shortcuts)
})

it('data terbesar tetap muat di batas 8 KB per item sync', () => {
  const size = (data: unknown) => JSON.stringify({ schemaVersion: 1, data }).length
  const url = `https://a.com/${'x'.repeat(LIMITS.shortcutUrl - 14)}`
  const shortcuts = parseShortcuts(Array(12).fill({ name: 'n'.repeat(99), url }))
  expect(shortcuts).toHaveLength(12)
  expect(size(shortcuts)).toBeLessThan(8000)
  expect(size(parseProjects(Array(30).fill({ name: 'n'.repeat(99), port: 65535 })))).toBeLessThan(8000)
})
