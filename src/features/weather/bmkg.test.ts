import { expect, it } from 'vitest'
import table from './areas.txt?raw'
import { isIndonesianCity, nearestArea, parseBmkg } from './bmkg'

const city = (region: string) => ({ name: 'X', region, lat: 0, lon: 0 })

it('mengenali kota di Indonesia dari negaranya', () => {
  expect(isIndonesianCity(city('East Java, Indonesia'))).toBe(true)
  expect(isIndonesianCity(city('Indonesia'))).toBe(true)
  expect(isIndonesianCity(city('Tokyo, Japan'))).toBe(false)
})

it.each([
  ['Surabaya (WIB)', -7.24917, 112.75083, '35.78.'],
  ['Denpasar (WITA)', -8.65, 115.21667, '51.71.'],
  ['Jayapura (WIT)', -2.53371, 140.71813, '91.71.'],
])('menemukan kelurahan terdekat untuk %s', (_name, lat, lon, prefix) => {
  expect(nearestArea(table, { lat, lon })).toMatch(new RegExp(`^${prefix}\\d\\d\\.\\d{4}$`))
})

it('tidak memaksakan kecamatan yang terlalu jauh', () => {
  expect(nearestArea(table, { lat: 35.68, lon: 139.69 })).toBeNull()
})

it('memilih prakiraan terdekat dan menolak yang basi', () => {
  const slot = (datetime: string, t: number, weather: number) => ({ datetime, t, weather })
  const body = { data: [{ cuaca: [[slot('2026-12-26T17:00:00Z', 26, 3)], [slot('2026-12-26T20:00:00Z', 24, 1)]] }] }
  const at = (time: string) => parseBmkg(body, 112.75, Date.parse(time))
  expect(at('2026-12-26T16:10:00Z')).toEqual({ temperature: 26, code: 3, isDay: false, source: 'bmkg' })
  expect(at('2026-12-26T19:00:00Z')).toMatchObject({ temperature: 24, code: 0 })
  expect(at('2026-12-26T23:00:00Z').isDay).toBe(true)
  expect(() => at('2026-12-27T00:00:00Z')).toThrow()
  expect(() => parseBmkg({ error: true }, 112.75, 0)).toThrow()
})
