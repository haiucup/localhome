import { describe, expect, it } from 'vitest'
import { isDarkColor } from '@/features/background/background'
import { parseSearch, rateLimitReset } from '@/features/github/api'
import { createBackup, readBackup } from './backup'
import { type CacheEntry, shouldFetch } from './cache'
import { dayNumber, dayPart, formatClock, isIndonesia } from './time'

describe('cache', () => {
  const entry = (values: Partial<CacheEntry<string>>): CacheEntry<string> => ({
    key: 'a', data: 'x', fetchedAt: 1000, error: null, retryAt: 0, ...values,
  })
  it('mengambil ulang hanya kalau kosong, beda key, atau kedaluwarsa', () => {
    expect(shouldFetch(null, 'a', 100, 1000)).toBe(true)
    expect(shouldFetch(entry({}), 'b', 100, 1001)).toBe(true)
    expect(shouldFetch(entry({}), 'a', 100, 1099)).toBe(false)
    expect(shouldFetch(entry({}), 'a', 100, 1100)).toBe(true)
    expect(shouldFetch(entry({ fetchedAt: 9999 }), 'a', 100, 1000)).toBe(true)
  })
  it('menunggu retryAt setelah gagal', () => {
    const failed = entry({ error: 'rate-limit', retryAt: 5000 })
    expect(shouldFetch(failed, 'a', 100, 4999)).toBe(false)
    expect(shouldFetch(failed, 'a', 100, 5000)).toBe(true)
  })
})

describe('waktu', () => {
  it('memformat 12 dan 24 jam', () => {
    const at = (h: number, m: number) => new Date(2026, 0, 1, h, m)
    expect([at(0, 5), at(12, 0), at(20, 45)].map((d) => formatClock(d, true))).toEqual(['12:05 AM', '12:00 PM', '8:45 PM'])
    expect(formatClock(at(0, 5), false)).toBe('00:05')
    const withSeconds = new Date(2026, 0, 1, 20, 45, 7)
    expect([false, true].map((h12) => formatClock(withSeconds, h12, true))).toEqual(['20:45:07', '8:45:07 PM'])
  })
  it('memilih sapaan', () => {
    const parts = (hours: number[], indonesia: boolean) => hours.map((hour) => dayPart(hour, indonesia))
    const expected = ['night', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'night', 'night']
    expect(parts([0, 1, 9, 10, 14, 15, 18, 19, 23], true)).toEqual(expected)
    expect(parts([3, 4, 11, 12, 17, 18, 22, 23, 0], false)).toEqual(expected)
  })
  it('mengenali zona waktu Indonesia', () => {
    expect(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'].every((zone) => isIndonesia(zone))).toBe(true)
    expect(['Asia/Singapore', 'Asia/Bangkok', 'UTC'].some((zone) => isIndonesia(zone))).toBe(false)
  })
  it('berganti hari di tengah malam lokal', () => {
    const before = dayNumber(new Date(2026, 11, 31, 23, 59))
    expect(dayNumber(new Date(2027, 0, 1, 0, 0)) - before).toBe(1)
  })
})

describe('GitHub', () => {
  it('mengambil judul dan repo, dan membuang tautan asing', () => {
    const item = { title: 'Fix', html_url: 'https://github.com/a/b/pull/3' }
    expect(parseSearch({ total_count: 2, items: [item, { html_url: 'javascript:1' }] })).toEqual({
      total: 2,
      items: [{ title: 'Fix', url: item.html_url, repo: 'a/b' }],
    })
    expect(() => parseSearch({ message: 'x' })).toThrow()
  })
  it('membaca waktu reset', () => {
    expect(rateLimitReset(new Headers({ 'retry-after': '30' }), 1000)).toBe(31_000)
    expect(rateLimitReset(new Headers({ 'x-ratelimit-reset': '9', 'x-ratelimit-remaining': '0' }), 0)).toBe(9000)
    expect(rateLimitReset(new Headers(), 0)).toBeUndefined()
  })
})

it('isDarkColor memilih warna teks', () => {
  expect(['#000000', '#1e293b', '#f3e9dc', '#ffffff'].map(isDarkColor)).toEqual([true, true, false, false])
})

describe('cadangan', () => {
  it('menolak file yang bukan cadangan utuh', () => {
    const file = createBackup()
    const { todos: _, ...partial } = file.data
    for (const bad of ['', '{}', '[]', 'null', JSON.stringify({ ...file, schemaVersion: 99 }), JSON.stringify({ ...file, data: partial })]) {
      expect(readBackup(bad)).toBeNull()
    }
  })
  it('cadangan lama tanpa gambar tidak menghapus gambar yang ada', () => {
    const file = createBackup()
    const { backgroundImage: _, ...old } = file.data
    expect(readBackup(JSON.stringify({ ...file, data: old }))).not.toHaveProperty('backgroundImage')
    expect(readBackup(JSON.stringify(file))).toHaveProperty('backgroundImage', null)
  })
  it('membaca ulang hasil ekspor', () => {
    const file = createBackup()
    file.data.todos = [{ id: 'a', text: 'x', done: true }]
    expect(readBackup(JSON.stringify(file))?.todos).toEqual(file.data.todos)
  })
})
