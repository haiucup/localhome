import { settingsStore, useStore } from '@/lib/storage'
import { strings } from '@/lib/strings'
import { dayPart, formatClock, isIndonesia, useNow } from '@/lib/time'

export function Clock() {
  const { name, hour12, showSeconds, showGreeting } = useStore(settingsStore)
  const now = useNow(showSeconds ? 1000 : 60_000)
  return (
    <div className="text-center">
      <time className="block text-[clamp(3.5rem,10vw,8.5rem)] leading-none font-semibold tracking-tight tabular-nums">
        {formatClock(now, hour12, showSeconds)}
      </time>
      {showGreeting && (
        <h1 className="mt-4 text-2xl">{strings.clock.greeting(dayPart(now.getHours(), isIndonesia()), name)}</h1>
      )}
    </div>
  )
}
