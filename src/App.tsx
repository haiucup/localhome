import { GitPullRequestIcon, ListTodoIcon, ServerIcon, SettingsIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { dashboardButton, WidgetBoundary, WidgetDialog } from '@/components/widget'
import { Toaster } from '@/components/ui/sonner'
import { Background, cardClass, textClass } from '@/features/background/background'
import { Bookmarks } from '@/features/bookmarks/bookmarks'
import { Clock } from '@/features/clock/clock'
import { Github } from '@/features/github/github'
import { Localhost } from '@/features/localhost/localhost'
import { Search } from '@/features/search/search'
import { Onboarding } from '@/features/settings/onboarding'
import { SettingsSheet } from '@/features/settings/settings-sheet'
import { useTheme } from '@/features/settings/use-theme'
import { Shortcuts } from '@/features/shortcuts/shortcuts'
import { Todos } from '@/features/todos/todos'
import { Weather } from '@/features/weather/weather'
import { saveErrors, settingsStore, useStore } from '@/lib/storage'
import { strings } from '@/lib/strings'
import { cn } from '@/lib/utils'

export function App() {
  const settings = useStore(settingsStore)
  const theme = useTheme(settings.theme)

  useEffect(() => {
    const show = () => toast.error(strings.common.saveFailed, { id: 'save-failed' })
    saveErrors.addEventListener('error', show)
    return () => saveErrors.removeEventListener('error', show)
  }, [])

  return (
    <>
      <Background background={settings.background} />
      {settings.onboarded ? <Dashboard /> : <Onboarding />}
      <Toaster theme={theme} position="bottom-center" />
    </>
  )
}

/** Hanya bookmark, cuaca, jam, salam, pencarian, dan shortcut yang selalu tampil. Widget lain dibuka lewat tombol. */
function Dashboard() {
  const { widgets, background, blurClock } = useStore(settingsStore)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const names = strings.settings.widgetNames

  return (
    <div className={cn('flex min-h-dvh flex-col gap-5 px-8 py-4', textClass(background))}>
      {widgets.bookmarks && (
        <WidgetBoundary>
          <Bookmarks />
        </WidgetBoundary>
      )}
      <header className="flex min-h-14 items-start justify-between gap-4">
        <div>
          {widgets.weather && (
            <WidgetBoundary>
              <Weather />
            </WidgetBoundary>
          )}
        </div>
        <button type="button" onClick={() => setSettingsOpen(true)} className={dashboardButton}>
          <SettingsIcon />
          {strings.settings.title}
        </button>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-6">
        {widgets.clock && (
          <div
            className={cn(
              'max-w-full rounded-3xl px-8 py-10 sm:px-16 sm:py-12 [@media(max-height:700px)]:py-6',
              blurClock && 'backdrop-blur-sm',
              cardClass(background),
            )}
          >
            <WidgetBoundary>
              <Clock />
            </WidgetBoundary>
          </div>
        )}
        {widgets.search && (
          <WidgetBoundary>
            <Search />
          </WidgetBoundary>
        )}
        {widgets.shortcuts && (
          <WidgetBoundary>
            <Shortcuts />
          </WidgetBoundary>
        )}
      </main>
      <footer className="flex flex-wrap justify-center gap-3">
        {widgets.todos && (
          <WidgetDialog tall label={names.todos} icon={<ListTodoIcon />}>
            {() => <Todos />}
          </WidgetDialog>
        )}
        {widgets.localhost && (
          <WidgetDialog tall label={names.localhost} icon={<ServerIcon />}>
            {() => <Localhost />}
          </WidgetDialog>
        )}
        {widgets.github && (
          <WidgetDialog tall label={names.github} icon={<GitPullRequestIcon />}>
            {(close) => (
              <Github
                onSetup={() => {
                  close()
                  setSettingsOpen(true)
                }}
              />
            )}
          </WidgetDialog>
        )}
      </footer>
      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  )
}
