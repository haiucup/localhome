import { createCacheStore, FetchError, fetchJson } from '@/lib/cache'
import type { City } from '@/lib/data'

export interface Weather {
  temperature: number
  code: number
  isDay: boolean
}

export const WEATHER_TTL = 30 * 60_000
export const weatherCache = createCacheStore<Weather>('weather')

export async function fetchWeather({ lat, lon }: City, signal: AbortSignal): Promise<Weather> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,weather_code,is_day',
  })
  const { response, body } = await fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`, signal)
  const current = (body as { current?: Record<string, unknown> }).current
  if (!response.ok || typeof current?.temperature_2m !== 'number' || typeof current.weather_code !== 'number') {
    throw new FetchError('network')
  }
  return { temperature: current.temperature_2m, code: current.weather_code, isDay: current.is_day === 1 }
}

export async function searchCities(name: string, signal: AbortSignal): Promise<City[]> {
  const params = new URLSearchParams({ name, count: '5', language: 'en' })
  const { response, body } = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`, signal)
  if (!response.ok) throw new FetchError('network')
  const results = (body as { results?: Record<string, unknown>[] }).results ?? []
  return results.map((item) => ({
    name: String(item.name),
    region: [item.admin1, item.country].filter(Boolean).join(', '),
    lat: Number(item.latitude),
    lon: Number(item.longitude),
  }))
}
