import { FetchError, fetchJson } from '@/lib/cache'
import type { City } from '@/lib/data'
import type { Weather } from './api'
import areasUrl from './areas.txt?url'

const HOUR = 3_600_000
/** Prakiraan BMKG berjarak 3 jam, jadi yang terdekat paling jauh 3 jam dari sekarang. */
const MAX_GAP = 3 * HOUR
/** Kira-kira 55 km. Lebih jauh dari ini, kecamatannya tidak lagi mewakili kota pilihan. */
const MAX_DISTANCE = 0.5

/** Pencarian kota selalu menaruh nama negara di akhir `region`. */
export const isIndonesianCity = ({ region }: City): boolean => /(^|, )Indonesia$/.test(region)

/** Kode kelurahan (adm4) yang terdekat, dari baris `kode,lintang,bujur`. */
export function nearestArea(table: string, { lat, lon }: Pick<City, 'lat' | 'lon'>): string | null {
  let best: string | null = null
  let bestDistance = MAX_DISTANCE
  for (const row of table.trim().split('\n')) {
    const [code, areaLat, areaLon] = row.split(',')
    // Indonesia berada di khatulistiwa, jadi satu derajat bujur hampir sama dengan satu derajat lintang.
    const distance = Math.hypot(Number(areaLat) - lat, Number(areaLon) - lon)
    if (distance < bestDistance) [best, bestDistance] = [code, distance]
  }
  return best && best.replace(/^(..)(..)(..)(....)$/, '$1.$2.$3.$4')
}

/** Kode cuaca BMKG mirip WMO, kecuali 1 (cerah) dan 4 (berawan tebal). */
const toWmo = (code: number): number => (code === 1 ? 0 : code === 4 ? 3 : code)

/** Prakiraan yang waktunya paling dekat dengan `now`. */
export function parseBmkg(body: unknown, lon: number, now: number): Weather {
  const days = (body as { data?: { cuaca?: unknown }[] } | null)?.data?.[0]?.cuaca
  const slots = (Array.isArray(days) ? days.flat() : []) as { datetime?: string; t?: unknown; weather?: unknown }[]
  let best: Weather | null = null
  let bestGap = MAX_GAP
  for (const { datetime, t, weather } of slots) {
    const gap = Math.abs(Date.parse(String(datetime)) - now)
    if (!(gap <= bestGap) || typeof t !== 'number' || typeof weather !== 'number') continue
    bestGap = gap
    // Siang hampir tepat 12 jam sepanjang tahun, jadi cukup memakai jam matahari di bujur ini.
    const solarHour = (now / HOUR + lon / 15) % 24
    best = { temperature: t, code: toWmo(weather), isDay: solarHour >= 6 && solarHour < 18, source: 'bmkg' }
  }
  if (!best) throw new FetchError('network')
  return best
}

export async function fetchBmkg(city: City, signal: AbortSignal): Promise<Weather> {
  const table = await fetch(areasUrl, { signal }).then((response) => response.text())
  const area = nearestArea(table, city)
  if (!area) throw new FetchError('network')
  const { response, body } = await fetchJson(`https://www.bmkg.go.id/publik/cuaca/${area}`, signal)
  if (!response.ok) throw new FetchError('network')
  return parseBmkg(body, city.lon, Date.now())
}
