import type { FetchErrorKind } from './cache'
import type { Theme, WidgetId } from './data'
import type { DayPart } from './time'

/** Format tanggal dan angka. */
export const LOCALE = 'en-GB'

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

/** Semua teks antarmuka. */
export const strings = {
  appName: 'Localhome',
  common: {
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    add: 'Add',
    edit: (name: string) => `Edit ${name}`,
    remove: (name: string) => `Delete ${name}`,
    updatedAt: (time: string) => `Updated ${time}`,
    loading: 'Loading…',
    saveFailed: "Your change couldn't be saved. Try again in a moment.",
    loadFailed: "Localhome couldn't read your data. Reload this page.",
    widgetFailed: 'Something went wrong with this widget.',
    retry: 'Try again',
  },
  fetchErrors: {
    network: "Can't connect.",
  } satisfies Record<FetchErrorKind, string>,
  onboarding: { submit: 'Open dashboard' },
  clock: {
    greeting: (part: DayPart, name: string) => {
      const greeting = {
        morning: 'Good morning',
        afternoon: 'Good afternoon',
        evening: 'Good evening',
        night: 'Good night',
      }[part]
      return name ? `${greeting}, ${name}` : greeting
    },
  },
  bookmarks: {
    title: 'Bookmarks',
    more: 'More bookmarks',
    empty: 'Empty folder',
    moveFailed: 'Chrome could not move this bookmark.',
    needsReload: 'Reload Localhome in chrome://extensions, then turn on Bookmarks again.',
  },
  search: { placeholder: 'Search the web', submit: 'Search' },
  shortcuts: {
    title: 'Shortcuts',
    empty: 'Add shortcut',
    manage: 'Manage shortcuts',
    description: (max: number) => `Up to ${max} shortcuts.`,
    name: 'Name',
    url: 'Address',
    invalidUrl: 'Invalid address. Example: github.com',
    moveUp: (name: string) => `Move ${name} up`,
    moveDown: (name: string) => `Move ${name} down`,
  },
  todos: {
    title: 'To-do',
    empty: 'Add to-do',
    placeholder: 'Type a to-do, then Enter',
    remaining: (count: number) => `${count} left`,
  },
  weather: {
    reload: 'Reload weather',
    sources: { bmkg: 'Weather data by BMKG', 'open-meteo': 'Weather data by Open-Meteo' },
  },
  city: {
    label: 'City for weather',
    placeholder: 'Type a city name',
    search: 'Search city',
    pick: 'Pick your city:',
    none: 'City not found.',
    clear: 'Remove city',
  },
  settings: {
    title: 'Settings',
    description: 'Changes are saved automatically.',
    name: 'Name',
    theme: 'Theme',
    themes: { system: 'System', light: 'Light', dark: 'Dark' } satisfies Record<Theme, string>,
    clock: 'Clock',
    hour12: '12-hour format',
    showSeconds: 'Show seconds',
    showGreeting: 'Show greeting',
    blurClock: 'Blur card background',
    background: 'Background',
    backgrounds: {
      image: 'Daily image',
      custom: 'Your image',
      theme: 'Theme color',
      '#1e293b': 'Dark blue',
      '#14342b': 'Dark green',
      '#3b1d3a': 'Dark purple',
      '#f3e9dc': 'Cream',
    } as Record<string, string>,
    uploadImage: 'Upload image',
    replaceImage: 'Replace image',
    removeImage: 'Remove image',
    imageInvalid: "This image can't be used. Try a JPG, PNG, or WebP file.",
    widgets: 'Widgets',
    widgetNames: {
      bookmarks: 'Bookmarks',
      clock: 'Clock',
      search: 'Search',
      shortcuts: 'Shortcuts',
      todos: 'To-do',
      weather: 'Weather',
    } satisfies Record<WidgetId, string>,
    data: 'Data',
    export: 'Export',
    import: 'Import',
    importInvalid: "This file isn't a valid Localhome backup.",
    importTitle: 'Replace all data?',
    importSummary: (todos: number, shortcuts: number) =>
      `The file has ${plural(todos, 'to-do')} and ${plural(shortcuts, 'shortcut')}. Your current data will be replaced.`,
    importConfirm: 'Replace data',
    importDone: 'Data restored.',
  },
  weatherNames: {
    clear: 'Clear',
    partlyCloudy: 'Partly cloudy',
    cloudy: 'Cloudy',
    fog: 'Foggy',
    haze: 'Haze',
    drizzle: 'Drizzle',
    rain: 'Rain',
    snow: 'Snow',
    showers: 'Rain showers',
    snowShowers: 'Snow showers',
    thunderstorm: 'Thunderstorm',
  },
}

/** Keterangan cuaca untuk kode WMO. */
export function weatherText(code: number): string {
  const names = strings.weatherNames
  if (code === 0) return names.clear
  if (code <= 2) return names.partlyCloudy
  if (code === 3) return names.cloudy
  if (code === 5 || code === 10) return names.haze
  if (code <= 48) return names.fog
  if (code <= 57) return names.drizzle
  if (code <= 67) return names.rain
  if (code <= 77) return names.snow
  if (code <= 82) return names.showers
  if (code <= 86) return names.snowShowers
  return names.thunderstorm
}
