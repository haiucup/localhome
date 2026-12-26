import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { City } from '@/lib/data'
import { strings } from '@/lib/strings'
import { searchCities } from './api'

const t = strings.city

export function CityPicker({ value, onChange }: { value: City | null; onChange: (city: City | null) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<City[] | null>(null)
  const [message, setMessage] = useState('')
  const request = useRef<AbortController>(null)
  useEffect(() => () => request.current?.abort(), [])

  const searched = useRef('')
  const search = async () => {
    if (!query.trim()) return
    searched.current = query.trim()
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setResults(null)
    setMessage(strings.common.loading)
    try {
      const cities = await searchCities(query.trim(), controller.signal)
      if (controller.signal.aborted) return
      setResults(cities)
      setMessage(cities.length ? t.pick : t.none)
    } catch {
      if (!controller.signal.aborted) setMessage(strings.fetchErrors.network)
    }
  }

  // Dicari setelah berhenti mengetik, jadi tidak setiap huruf terkirim.
  useEffect(() => {
    const text = query.trim()
    if (text.length < 3 || text === searched.current) return
    const timer = setTimeout(() => void search(), 500)
    return () => clearTimeout(timer)
    // `search` hanya bergantung pada `query`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  if (value) {
    return (
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate">
          {value.name}
          <span className="text-muted-foreground"> {value.region}</span>
        </span>
        <Button type="button" size="icon-sm" variant="ghost" aria-label={t.clear} onClick={() => onChange(null)}>
          <XIcon />
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-1.5">
      <div className="flex gap-1.5">
        <Input
          value={query}
          aria-label={t.label}
          placeholder={t.placeholder}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || !query.trim()) return
            event.preventDefault()
            void search()
          }}
        />
        <Button type="button" size="icon" variant="outline" aria-label={t.search} onClick={() => void search()}>
          <SearchIcon />
        </Button>
      </div>
      <p role="status" className="text-xs text-muted-foreground empty:hidden">
        {message}
      </p>
      {results?.map((city) => (
        <Button
          key={`${city.lat},${city.lon}`}
          type="button"
          variant="ghost"
          className="justify-start"
          onClick={() => {
            onChange(city)
            setResults(null)
            setMessage('')
            setQuery('')
            searched.current = ''
          }}
        >
          {city.name}
          <span className="truncate font-normal text-muted-foreground">{city.region}</span>
        </Button>
      ))}
    </div>
  )
}
