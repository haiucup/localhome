import { useEffect, useState } from 'react'
import { LOCALE } from './strings'

export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night'

const INDONESIAN_ZONES = ['Asia/Jakarta', 'Asia/Pontianak', 'Asia/Makassar', 'Asia/Ujung_Pandang', 'Asia/Jayapura']

/** Dilihat dari zona waktu perangkat, jadi tidak perlu izin lokasi. */
export const isIndonesia = (timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone): boolean =>
  INDONESIAN_ZONES.includes(timeZone)

/** Jam mulai tiap salam. Sebelum jam `morning`, salamnya masih `night`. */
const GREETING_HOURS = {
  indonesia: { morning: 1, afternoon: 10, evening: 15, night: 19 },
  other: { morning: 4, afternoon: 12, evening: 18, night: 23 },
}

export function dayPart(hour: number, indonesia: boolean): DayPart {
  const start = GREETING_HOURS[indonesia ? 'indonesia' : 'other']
  if (hour < start.morning || hour >= start.night) return 'night'
  if (hour < start.afternoon) return 'morning'
  return hour < start.evening ? 'afternoon' : 'evening'
}

export function formatClock(date: Date, hour12: boolean, withSeconds = false): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const minutes = pad(date.getMinutes()) + (withSeconds ? `:${pad(date.getSeconds())}` : '')
  const hours = date.getHours()
  return hour12
    ? `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`
    : `${pad(hours)}:${minutes}`
}

export function formatUpdated(timestamp: number, hour12: boolean, now = new Date()): string {
  const date = new Date(timestamp)
  const clock = formatClock(date, hour12)
  if (date.toDateString() === now.toDateString()) return clock
  return `${date.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })} ${clock}`
}

/** Nomor hari menurut tanggal lokal, berganti tepat tengah malam di zona waktu perangkat. */
export const dayNumber = (date: Date): number =>
  Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)

/** Waktu sekarang, diperbarui tepat di pergantian menit, atau detik kalau `every` 1000. */
export function useNow(every = 60_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      clearTimeout(timer)
      setNow(new Date())
      timer = setTimeout(tick, every - (Date.now() % every) + 20)
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [every])
  return now
}
