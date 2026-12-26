import { useSyncExternalStore } from 'react'
import { parseBackgroundImage, parseProjects, parseSettings, parseShortcuts, parseTodos } from './data'

/** Area penyimpanan minimal, supaya logika di bawah bisa dites tanpa Chrome. */
export interface Area {
  get(key: string): Promise<unknown>
  set(key: string, value: unknown): Promise<void>
  onChange(key: string, callback: () => void): void
}

export type Migrations = Record<number, (data: unknown) => unknown>

export interface Store<T> {
  load(): Promise<void>
  get(): T
  /** Mengubah nilai. Hasilnya `false` kalau gagal disimpan; nilai lama sudah dikembalikan. */
  update(change: (current: T) => T): Promise<boolean>
  subscribe(listener: () => void): () => void
}

interface StoreOptions<T> {
  area: Area
  key: string
  parse: (raw: unknown) => T
  version?: number
  /** `migrations[1]` mengubah data versi 1 menjadi versi 2, dan seterusnya. */
  migrations?: Migrations
}

export function migrate(stored: unknown, version: number, migrations: Migrations): unknown {
  if (typeof stored !== 'object' || stored === null || !('schemaVersion' in stored)) return undefined
  const envelope = stored as { schemaVersion: number; data: unknown }
  let data = envelope.data
  for (let from = envelope.schemaVersion; from < version; from++) {
    const step = migrations[from]
    if (step) data = step(data)
  }
  return data
}

export function createStore<T>({ area, key, parse, version = 1, migrations = {} }: StoreOptions<T>): Store<T> {
  let value = parse(undefined)
  let pending = 0
  let revision = 0
  const listeners = new Set<() => void>()

  const assign = (next: T) => {
    value = next
    revision++
    for (const listener of listeners) listener()
  }

  const load = async () => {
    const startedAt = revision
    const stored = await area.get(key)
    // Kalau pengguna mengubah data selagi dibaca, hasil bacaan ini sudah basi.
    if (pending > 0 || startedAt !== revision) return
    assign(parse(migrate(stored, version, migrations)))
  }

  // Tab lain (atau perangkat lain lewat sync) bisa mengubah data yang sama.
  area.onChange(key, () => {
    if (pending === 0) void load().catch(() => {})
  })

  return {
    load,
    get: () => value,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async update(change) {
      pending++
      assign(change(value))
      let saved = true
      try {
        await area.set(key, { schemaVersion: version, data: value })
      } catch (error) {
        console.error(`Localhome: failed to save "${key}"`, error)
        saved = false
      }
      pending--
      if (pending === 0) await load().catch(() => {})
      if (!saved) saveErrors.dispatchEvent(new Event('error'))
      return saved
    },
  }
}

/** Memancarkan `error` tiap kali penyimpanan gagal, misalnya karena kuota sync. */
export const saveErrors = new EventTarget()

const hasChromeStorage = typeof chrome !== 'undefined' && !!chrome.storage

function chromeArea(name: 'sync' | 'local'): Area {
  const area = chrome.storage[name]
  return {
    get: async (key) => (await area.get(key))[key],
    set: (key, value) => area.set({ [key]: value }),
    onChange: (key, callback) =>
      area.onChanged.addListener((changes) => {
        if (key in changes) callback()
      }),
  }
}

/** Dipakai hanya saat `npm run dev`, ketika halaman dibuka di luar extension. */
function devArea(name: string): Area {
  const prefix = `localhome:${name}:`
  return {
    get: async (key) => JSON.parse(localStorage.getItem(prefix + key) ?? 'null'),
    set: async (key, value) => localStorage.setItem(prefix + key, JSON.stringify(value)),
    onChange: (key, callback) =>
      globalThis.addEventListener?.('storage', (event) => {
        if (event.key === prefix + key) callback()
      }),
  }
}

export const syncArea = hasChromeStorage ? chromeArea('sync') : devArea('sync')
export const localArea = hasChromeStorage ? chromeArea('local') : devArea('local')

export const settingsStore = createStore({ area: syncArea, key: 'settings', parse: parseSettings })
export const shortcutsStore = createStore({ area: syncArea, key: 'shortcuts', parse: parseShortcuts })
export const projectsStore = createStore({ area: syncArea, key: 'projects', parse: parseProjects })
export const todosStore = createStore({ area: localArea, key: 'todos', parse: parseTodos })
export const backgroundImageStore = createStore({
  area: localArea,
  key: 'backgroundImage',
  parse: parseBackgroundImage,
})

export const useStore = <T,>(store: Store<T>): T => useSyncExternalStore(store.subscribe, store.get)
