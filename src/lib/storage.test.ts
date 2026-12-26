import { describe, expect, it, vi } from 'vitest'
import { type Area, createStore, migrate } from './storage'

function fakeArea(initial: unknown = undefined) {
  let stored = initial
  let notify = () => {}
  const area: Area = {
    get: async () => structuredClone(stored),
    set: async (_key, value) => {
      stored = structuredClone(value)
      notify()
    },
    onChange: (_key, callback) => {
      notify = callback
    },
  }
  return {
    area,
    read: () => stored,
    writeFromOtherTab: (value: unknown) => {
      stored = value
      notify()
    },
  }
}

const parse = (raw: unknown) => (Array.isArray(raw) ? (raw as number[]) : [])

describe('migrate', () => {
  it('menjalankan semua langkah dari versi lama secara berurutan', () => {
    const migrations = { 1: (d: unknown) => `${d}b`, 2: (d: unknown) => `${d}c` }
    expect(migrate({ schemaVersion: 1, data: 'a' }, 3, migrations)).toBe('abc')
    expect(migrate({ schemaVersion: 2, data: 'a' }, 3, migrations)).toBe('ac')
    expect(migrate({ schemaVersion: 3, data: 'a' }, 3, migrations)).toBe('a')
  })

  it('menganggap data tanpa versi sebagai kosong', () => {
    expect(migrate(undefined, 1, {})).toBeUndefined()
    expect(migrate('rusak', 1, {})).toBeUndefined()
  })
})

describe('createStore', () => {
  it('menyimpan data bersama versi skemanya', async () => {
    const fake = fakeArea()
    const store = createStore({ area: fake.area, key: 'x', parse })
    expect(await store.update((list) => [...list, 1])).toBe(true)
    expect(fake.read()).toEqual({ schemaVersion: 1, data: [1] })
  })

  it('tidak kehilangan perubahan yang beruntun', async () => {
    const fake = fakeArea({ schemaVersion: 1, data: [0] })
    const store = createStore({ area: fake.area, key: 'x', parse })
    await store.load()
    await Promise.all([1, 2, 3].map((n) => store.update((list) => [...list, n])))
    expect(store.get()).toEqual([0, 1, 2, 3])
    expect(fake.read()).toEqual({ schemaVersion: 1, data: [0, 1, 2, 3] })
  })

  it('mengikuti perubahan dari tab lain', async () => {
    const fake = fakeArea()
    const store = createStore({ area: fake.area, key: 'x', parse })
    const listener = vi.fn()
    store.subscribe(listener)
    fake.writeFromOtherTab({ schemaVersion: 1, data: [7] })
    await vi.waitFor(() => expect(store.get()).toEqual([7]))
    expect(listener).toHaveBeenCalled()
  })

  it('mengembalikan nilai lama kalau gagal disimpan', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const fake = fakeArea({ schemaVersion: 1, data: [1] })
    const store = createStore({ area: fake.area, key: 'x', parse })
    await store.load()
    fake.area.set = () => Promise.reject(new Error('QUOTA_BYTES'))
    expect(await store.update(() => [])).toBe(false)
    expect(store.get()).toEqual([1])
  })
})
