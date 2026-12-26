import {
  CloudDrizzleIcon,
  CloudFogIcon,
  CloudIcon,
  CloudLightningIcon,
  CloudMoonIcon,
  CloudRainIcon,
  CloudSnowIcon,
  CloudSunIcon,
  MoonIcon,
  RotateCwIcon,
  SunIcon,
} from 'lucide-react'
import { useCached } from '@/lib/cache'
import type { City } from '@/lib/data'
import { settingsStore, useStore } from '@/lib/storage'
import { strings, weatherText } from '@/lib/strings'
import { formatUpdated } from '@/lib/time'
import { cn } from '@/lib/utils'
import { fetchWeather, WEATHER_TTL, type Weather as WeatherData, weatherCache } from './api'

const t = strings.weather
const SOURCE_URLS = { bmkg: 'https://www.bmkg.go.id/', 'open-meteo': 'https://open-meteo.com/' }

function iconFor({ code, isDay }: WeatherData) {
  if (code === 0) return isDay ? SunIcon : MoonIcon
  if (code <= 2) return isDay ? CloudSunIcon : CloudMoonIcon
  if (code === 3) return CloudIcon
  if (code <= 48) return CloudFogIcon
  if (code <= 57) return CloudDrizzleIcon
  if (code <= 67) return CloudRainIcon
  if (code <= 77) return CloudSnowIcon
  if (code <= 82) return CloudRainIcon
  if (code <= 86) return CloudSnowIcon
  return CloudLightningIcon
}

/** Tampil di pojok dashboard. Kosong sampai kota dipilih di Settings atau layar awal. */
export function Weather() {
  const { city } = useStore(settingsStore)
  return city && <CityWeather city={city} />
}

function CityWeather({ city }: { city: City }) {
  const { hour12 } = useStore(settingsStore)
  const { data, fetchedAt, error, loading, reload } = useCached(weatherCache, `v2:${city.lat},${city.lon}`, WEATHER_TTL, (signal) =>
    fetchWeather(city, signal),
  )
  const Icon = data && iconFor(data)
  return (
    <section aria-label={strings.settings.widgetNames.weather} className="text-sm">
      <div className="flex items-center gap-2">
        {Icon && <Icon aria-hidden className="size-6" />}
        {data && <span className="text-2xl font-semibold tabular-nums">{Math.round(data.temperature)}°C</span>}
        <span>
          {city.name}
          {data && `, ${weatherText(data.code).toLowerCase()}`}
        </span>
        <button
          type="button"
          onClick={reload}
          aria-busy={loading}
          aria-label={t.reload}
          title={t.reload}
          className="grid size-8 place-items-center rounded-full outline-none hover:bg-current/10 focus-visible:ring-3 focus-visible:ring-ring"
        >
          <RotateCwIcon className={cn('size-4', loading && 'animate-spin')} />
        </button>
      </div>
      <p className="text-xs opacity-80">
        {data
          ? `${error ? `${strings.fetchErrors[error]} ` : ''}${strings.common.updatedAt(formatUpdated(fetchedAt, hour12))} · `
          : `${error ? strings.fetchErrors[error] : strings.common.loading} `}
        {data && (
          <a href={SOURCE_URLS[data.source]} className="underline underline-offset-2">
            {t.sources[data.source]}
          </a>
        )}
      </p>
    </section>
  )
}
