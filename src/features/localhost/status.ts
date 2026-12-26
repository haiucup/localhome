import { useCallback, useEffect, useState } from 'react'

const TIMEOUT = 1000
const INTERVAL = 10_000
const PERMISSION = { origins: ['http://localhost/*'] }

export type Status = 'checking' | 'up' | 'down'

/** Respons apa pun, termasuk 404 atau redirect, berarti ada server di port itu. */
export async function checkPort(port: number, signal?: AbortSignal): Promise<'up' | 'down'> {
  const timeout = AbortSignal.timeout(TIMEOUT)
  try {
    await fetch(`http://localhost:${port}/`, {
      method: 'HEAD',
      redirect: 'manual',
      cache: 'no-store',
      credentials: 'omit',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    return 'up'
  } catch {
    return 'down'
  }
}

const permissions = typeof chrome !== 'undefined' ? chrome.permissions : undefined

/** Harus dipanggil langsung dari klik atau submit, karena Chrome mewajibkan gestur pengguna. */
export const requestLocalhost = (): Promise<boolean> =>
  permissions ? permissions.request(PERMISSION).catch(() => false) : Promise.resolve(false)

/** `null` selama izin belum diketahui. */
export function useLocalhostPermission(): boolean | null {
  const [granted, setGranted] = useState<boolean | null>(null)
  useEffect(() => {
    if (!permissions) return setGranted(false)
    const refresh = () => void permissions.contains(PERMISSION).then(setGranted)
    refresh()
    permissions.onAdded.addListener(refresh)
    permissions.onRemoved.addListener(refresh)
    return () => {
      permissions.onAdded.removeListener(refresh)
      permissions.onRemoved.removeListener(refresh)
    }
  }, [])
  return granted
}

/** Status tiap port. Diperiksa ulang berkala, dan berhenti selama tab tersembunyi. */
export function useStatuses(ports: number[], enabled: boolean): (port: number) => Status {
  const [statuses, setStatuses] = useState<Record<number, 'up' | 'down'>>({})
  const key = [...new Set(ports)].sort((a, b) => a - b).join(',')

  useEffect(() => {
    if (!enabled || !key) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setInterval> | undefined

    const check = () => {
      for (const port of key.split(',').map(Number)) {
        void checkPort(port, controller.signal).then((status) => {
          if (!controller.signal.aborted) setStatuses((all) => (all[port] === status ? all : { ...all, [port]: status }))
        })
      }
    }
    const sync = () => {
      clearInterval(timer)
      if (document.hidden) return
      check()
      timer = setInterval(check, INTERVAL)
    }

    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [key, enabled])

  return useCallback((port) => statuses[port] ?? 'checking', [statuses])
}
