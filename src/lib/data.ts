/** Bentuk semua data pengguna, plus pembersihan untuk data dari storage atau file impor. */

export const LIMITS = {
  name: 40,
  shortcuts: 12,
  shortcutName: 30,
  // chrome.storage.sync membatasi 8 KB per item; batas ini menjaga 12 shortcut tetap muat.
  shortcutUrl: 500,
  projects: 30,
  projectName: 40,
} as const

export const WIDGETS = ['bookmarks', 'clock', 'search', 'shortcuts', 'todos', 'localhost', 'weather', 'github'] as const
export type WidgetId = (typeof WIDGETS)[number]

export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

export interface City {
  name: string
  region: string
  lat: number
  lon: number
}

export interface Settings {
  onboarded: boolean
  name: string
  hour12: boolean
  showSeconds: boolean
  showGreeting: boolean
  blurClock: boolean
  theme: Theme
  widgets: Record<WidgetId, boolean>
  city: City | null
  githubUsername: string
  checkLocalhost: boolean
  /** 'image' = gambar harian, 'custom' = gambar pengguna, 'theme' = warna tema, selain itu warna hex. */
  background: string
}

export interface Shortcut {
  id: string
  name: string
  url: string
}

export interface Project {
  id: string
  name: string
  port: number
}

export interface Todo {
  id: string
  text: string
  done: boolean
}

type Raw = Record<string, unknown>

const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const text = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

const bool = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback)

export const newId = (): string => crypto.randomUUID().slice(0, 8)

/** Membersihkan daftar: item rusak dibuang, id kosong atau kembar diganti. */
function parseList<T extends { id: string }>(raw: unknown, parseItem: (item: Raw) => Omit<T, 'id'> | null): T[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const result: T[] = []
  for (const item of raw) {
    if (!isRecord(item)) continue
    const parsed = parseItem(item)
    if (!parsed) continue
    let id = text(item.id, 40)
    if (!id || seen.has(id)) id = newId()
    seen.add(id)
    result.push({ ...parsed, id } as T)
  }
  return result
}

/** Melengkapi skema yang kosong. Hanya http dan https yang diterima, jadi `javascript:` ditolak. */
export function normalizeUrl(input: string): string | null {
  const value = input.trim()
  if (!value || /\s/.test(value)) return null
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(value)
  const isLocal = /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(value)
  try {
    const url = new URL(hasScheme ? value : `${isLocal ? 'http' : 'https'}://${value}`)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!hasScheme && !isLocal && !url.hostname.includes('.')) return null
    return url.href.length <= LIMITS.shortcutUrl ? url.href : null
  } catch {
    return null
  }
}

export function parsePort(input: unknown): number | null {
  const value = typeof input === 'string' && /^\d{1,5}$/.test(input.trim()) ? Number(input) : input
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 65535 ? value : null
}

export const isGithubUsername = (value: string): boolean => /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(value)

function parseCity(raw: unknown): City | null {
  if (!isRecord(raw)) return null
  const { lat, lon } = raw
  const name = text(raw.name, 80)
  if (!name || typeof lat !== 'number' || typeof lon !== 'number') return null
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null
  return { name, region: text(raw.region, 120), lat, lon }
}

export function parseSettings(raw: unknown): Settings {
  const value = isRecord(raw) ? raw : {}
  const widgets = isRecord(value.widgets) ? value.widgets : {}
  const github = text(value.githubUsername, 39)
  const background = text(value.background, 10)
  return {
    onboarded: bool(value.onboarded, false),
    name: text(value.name, LIMITS.name),
    hour12: bool(value.hour12, false),
    showSeconds: bool(value.showSeconds, true),
    showGreeting: bool(value.showGreeting, true),
    blurClock: bool(value.blurClock, true),
    theme: THEMES.find((theme) => theme === value.theme) ?? 'system',
    widgets: Object.fromEntries(WIDGETS.map((id) => [id, bool(widgets[id], true)])) as Settings['widgets'],
    city: parseCity(value.city),
    githubUsername: isGithubUsername(github) ? github : '',
    checkLocalhost: bool(value.checkLocalhost, true),
    background: background === 'theme' || background === 'custom' || /^#[\da-f]{6}$/i.test(background) ? background : 'image',
  }
}

/** Hanya data URL gambar base64, jadi aman dipakai di dalam `url()` CSS. */
export const parseBackgroundImage = (raw: unknown): string | null =>
  typeof raw === 'string' && /^data:image\/(webp|png|jpeg);base64,[a-z\d+/]+=*$/i.test(raw) ? raw : null

export const parseShortcuts = (raw: unknown): Shortcut[] =>
  parseList<Shortcut>(raw, (item) => {
    const url = typeof item.url === 'string' ? normalizeUrl(item.url) : null
    return url ? { name: text(item.name, LIMITS.shortcutName) || new URL(url).hostname, url } : null
  }).slice(0, LIMITS.shortcuts)

export const parseProjects = (raw: unknown): Project[] =>
  parseList<Project>(raw, (item) => {
    const port = parsePort(item.port)
    return port ? { name: text(item.name, LIMITS.projectName) || `localhost:${port}`, port } : null
  }).slice(0, LIMITS.projects)

export const parseTodos = (raw: unknown): Todo[] =>
  parseList<Todo>(raw, (item) => {
    const value = text(item.text, 10_000)
    return value ? { text: value, done: item.done === true } : null
  })
