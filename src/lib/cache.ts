import { useCallback, useEffect, useRef, useState } from 'react'
import { createStore, localArea, type Store, useStore } from './storage'

const MINUTE = 60_000
const RETRY_AFTER = MINUTE
const REQUEST_TIMEOUT = 10_000

export type FetchErrorKind = 'network' | 'rate-limit' | 'not-found'

export class FetchError extends Error {
  constructor(
    readonly kind: FetchErrorKind,
    /** Waktu (ms) paling cepat untuk mencoba lagi, kalau server memberitahu. */
    readonly retryAt?: number,
  ) {
    super(kind)
  }
}

export interface CacheEntry<T> {
  /** Untuk apa data ini diambil, misalnya username. Data dengan key lain diabaikan. */
  key: string
  data: T | null
  fetchedAt: number
  error: FetchErrorKind | null
  retryAt: number
}

export type CacheStore<T> = Store<CacheEntry<T> | null>

export const createCacheStore = <T,>(name: string): CacheStore<T> =>
  createStore<CacheEntry<T> | null>({
    area: localArea,
    key: `cache:${name}`,
    parse: (raw) => (raw as CacheEntry<T> | undefined) ?? null,
  })

export function shouldFetch(entry: CacheEntry<unknown> | null, key: string, ttl: number, now: number): boolean {
  if (!entry || entry.key !== key) return true
  if (entry.error) return now >= entry.retryAt
  // Jam perangkat yang dimundurkan tidak boleh membuat cache segar selamanya.
  return now - entry.fetchedAt >= ttl || entry.fetchedAt > now
}

export async function fetchJson(url: string, signal: AbortSignal): Promise<{ response: Response; body: unknown }> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT)]),
      credentials: 'omit',
    })
    return { response, body: await response.json() }
  } catch {
    throw new FetchError('network')
  }
}

/** Menampilkan data tersimpan lebih dulu, lalu memperbaruinya kalau sudah lewat masa cache. */
export function useCached<T>(
  store: CacheStore<T>,
  key: string | null,
  ttl: number,
  fetcher: (signal: AbortSignal) => Promise<T>,
) {
  const stored = useStore(store)
  const [loading, setLoading] = useState(false)
  const forceRefresh = useRef<() => void>(() => {})

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    let running = false

    const refresh = async (force = false) => {
      if (running || document.hidden) return
      const before = store.get()
      if (!force && !shouldFetch(before, key, ttl, Date.now())) return
      running = true
      setLoading(true)
      let entry: CacheEntry<T>
      try {
        const data = await fetcher(controller.signal)
        entry = { key, data, fetchedAt: Date.now(), error: null, retryAt: 0 }
      } catch (error) {
        const failure = error instanceof FetchError ? error : new FetchError('network')
        const old = before?.key === key ? before : null
        entry = {
          key,
          data: old?.data ?? null,
          fetchedAt: old?.fetchedAt ?? 0,
          error: failure.kind,
          retryAt: failure.retryAt ?? Date.now() + RETRY_AFTER,
        }
      }
      running = false
      if (controller.signal.aborted) return
      setLoading(false)
      await store.update(() => entry)
    }

    const check = () => void refresh()
    // Begitu koneksi kembali, kegagalan jaringan tidak perlu menunggu jeda.
    const online = () => void refresh(store.get()?.error === 'network')

    forceRefresh.current = () => void refresh(true)
    check()
    const timer = setInterval(check, MINUTE)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', online)
    return () => {
      controller.abort()
      forceRefresh.current = () => {}
      setLoading(false)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', online)
    }
    // `fetcher` hanya bergantung pada `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, key, ttl])

  /** Mengambil ulang sekarang juga, tanpa menunggu masa cache habis. */
  const reload = useCallback(() => forceRefresh.current(), [])

  const entry = stored?.key === key ? stored : null
  return { data: entry?.data ?? null, fetchedAt: entry?.fetchedAt ?? 0, error: entry?.error ?? null, loading, reload }
}
