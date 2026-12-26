import { parseBackgroundImage, parseProjects, parseSettings, parseShortcuts, parseTodos } from './data'
import { backgroundImageStore, projectsStore, settingsStore, shortcutsStore, todosStore } from './storage'

const BACKUP_VERSION = 1

export function createBackup(now = new Date()) {
  return {
    app: 'localhome',
    schemaVersion: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    data: {
      settings: settingsStore.get(),
      shortcuts: shortcutsStore.get(),
      projects: projectsStore.get(),
      todos: todosStore.get(),
      backgroundImage: backgroundImageStore.get(),
    },
  }
}

type FullData = ReturnType<typeof createBackup>['data']
/** Cadangan lama belum punya `backgroundImage`; gambar yang ada sekarang dibiarkan. */
export type BackupData = Omit<FullData, 'backgroundImage'> & Partial<Pick<FullData, 'backgroundImage'>>

/** Membaca isi file cadangan. Hasilnya `null` kalau file ini bukan cadangan Localhome yang didukung. */
export function readBackup(content: string): BackupData | null {
  let file
  try {
    file = JSON.parse(content)
  } catch {
    return null
  }
  if (file?.app !== 'localhome' || typeof file.data !== 'object' || file.data === null) return null
  if (typeof file.schemaVersion !== 'number' || file.schemaVersion > BACKUP_VERSION) return null
  // Bagian yang hilang berarti file rusak; menganggapnya kosong akan menghapus data pengguna.
  const { settings, shortcuts, projects, todos } = file.data
  if (typeof settings !== 'object' || settings === null) return null
  if (![shortcuts, projects, todos].every(Array.isArray)) return null
  return {
    settings: { ...parseSettings(settings), onboarded: true },
    shortcuts: parseShortcuts(shortcuts),
    projects: parseProjects(projects),
    todos: parseTodos(todos),
    ...('backgroundImage' in file.data && { backgroundImage: parseBackgroundImage(file.data.backgroundImage) }),
  }
}

export async function restoreBackup(data: BackupData): Promise<boolean> {
  const { backgroundImage } = data
  const results = await Promise.all([
    backgroundImage === undefined || backgroundImageStore.update(() => backgroundImage),
    todosStore.update(() => data.todos),
    shortcutsStore.update(() => data.shortcuts),
    projectsStore.update(() => data.projects),
    settingsStore.update(() => data.settings),
  ])
  return results.every(Boolean)
}
