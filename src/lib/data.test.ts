import { describe, expect, it } from 'vitest'
import { LIMITS, normalizeUrl, parseBackgroundImage, parseSettings, parseShortcuts, parseTodos } from './data'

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

it('parseSettings memberi nilai bawaan dan membuang nilai yang salah', () => {
  expect(parseSettings(undefined)).toMatchObject({ onboarded: false, showSeconds: true, showGreeting: true, blurClock: true, theme: 'system', background: 'image', city: null })
  const settings = parseSettings({ theme: 'neon', background: 'url(x)', widgets: { weather: false }, city: { name: 'X' } })
  expect(settings).toMatchObject({ theme: 'system', background: 'image', city: null })
  expect(settings.widgets).toMatchObject({ weather: false, clock: true })
})

it('daftar membuang item rusak, mengganti id kembar, dan mematuhi batas', () => {
  const todos = parseTodos([{ id: 'a', text: 'x' }, { id: 'a', text: 'y', done: true }, { text: ' ' }, null])
  expect(todos.map((todo) => [todo.text, todo.done])).toEqual([['x', false], ['y', true]])
  expect(todos[0].id).not.toBe(todos[1].id)
  expect(parseShortcuts(Array(20).fill({ url: 'a.com' }))).toHaveLength(LIMITS.shortcuts)
})

it('data terbesar tetap muat di batas 8 KB per item sync', () => {
  const size = (data: unknown) => JSON.stringify({ schemaVersion: 1, data }).length
  const url = `https://a.com/${'x'.repeat(LIMITS.shortcutUrl - 14)}`
  const shortcuts = parseShortcuts(Array(12).fill({ name: 'n'.repeat(99), url }))
  expect(shortcuts).toHaveLength(12)
  expect(size(shortcuts)).toBeLessThan(8000)
})
