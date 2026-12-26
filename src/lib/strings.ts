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
    'rate-limit': 'GitHub request limit reached. Retrying automatically.',
    'not-found': 'Username not found.',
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
  localhost: {
    title: 'Localhost',
    empty: 'Add project',
    addTitle: 'Add project',
    editTitle: 'Edit project',
    description: 'Chrome will ask for access to localhost to check the status.',
    name: 'Project name',
    namePlaceholder: 'My API',
    port: 'Port',
    invalidPort: 'Port must be a number from 1 to 65535.',
    status: { up: 'running', down: 'stopped', checking: 'checking' },
    needsPermission: 'Status needs access to localhost.',
    grant: 'Allow',
    paused: 'Status checks are off.',
    toggle: 'Check localhost status',
    full: (max: number) => `Up to ${max} projects.`,
  },
  weather: { reload: 'Reload weather', source: 'Weather data by Open-Meteo' },
  city: {
    label: 'City for weather',
    placeholder: 'Type a city name',
    search: 'Search city',
    pick: 'Pick your city:',
    none: 'City not found.',
    clear: 'Remove city',
  },
  github: {
    title: 'GitHub',
    empty: 'Add GitHub username',
    username: 'GitHub username',
    invalidUsername: 'Usernames can only contain letters, numbers, and hyphens.',
    prs: (count: string) => `PRs ${count}`,
    issues: (count: string) => `Issues ${count}`,
    noPrs: 'No open public PRs.',
    noIssues: 'No open public issues.',
    more: 'See all on GitHub',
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
      localhost: 'Localhost',
      weather: 'Weather',
      github: 'GitHub',
    } satisfies Record<WidgetId, string>,
    data: 'Data',
    export: 'Export',
    import: 'Import',
    importInvalid: "This file isn't a valid Localhome backup.",
    importTitle: 'Replace all data?',
    importSummary: (todos: number, shortcuts: number, projects: number) =>
      `The file has ${plural(todos, 'to-do')}, ${plural(shortcuts, 'shortcut')}, and ${plural(projects, 'project')}. Your current data will be replaced.`,
    importConfirm: 'Replace data',
    importDone: 'Data restored.',
  },
  weatherNames: {
    clear: 'Clear',
    partlyCloudy: 'Partly cloudy',
    cloudy: 'Cloudy',
    fog: 'Foggy',
    drizzle: 'Drizzle',
    rain: 'Rain',
    snow: 'Snow',
    showers: 'Rain showers',
    snowShowers: 'Snow showers',
    thunderstorm: 'Thunderstorm',
  },
}

/** Keterangan cuaca untuk kode WMO dari Open-Meteo. */
export function weatherText(code: number): string {
  const names = strings.weatherNames
  if (code === 0) return names.clear
  if (code <= 2) return names.partlyCloudy
  if (code === 3) return names.cloudy
  if (code <= 48) return names.fog
  if (code <= 57) return names.drizzle
  if (code <= 67) return names.rain
  if (code <= 77) return names.snow
  if (code <= 82) return names.showers
  if (code <= 86) return names.snowShowers
  return names.thunderstorm
}
