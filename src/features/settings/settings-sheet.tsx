import { DownloadIcon, ImageUpIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { type ChangeEvent, type ReactNode, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Field } from '@/components/widget'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { importBackground, removeBackground } from '@/features/background/import-image'
import { requestBookmarks, useBookmarksPermission } from '@/features/bookmarks/api'
import { CityPicker } from '@/features/weather/city-picker'
import { type BackupData, createBackup, readBackup, restoreBackup } from '@/lib/backup'
import { LIMITS, type Settings, type Theme, THEMES, WIDGETS } from '@/lib/data'
import { backgroundImageStore, settingsStore, useStore } from '@/lib/storage'
import { strings } from '@/lib/strings'
import { GithubField } from './github-field'

const t = strings.settings

const change = (values: Partial<Settings>) => void settingsStore.update((settings) => ({ ...settings, ...values }))

export function SettingsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="data-[side=right]:sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t.title}</SheetTitle>
          <SheetDescription>{t.description}</SheetDescription>
        </SheetHeader>
        <SettingsForm />
      </SheetContent>
    </Sheet>
  )
}

function SettingsForm() {
  const settings = useStore(settingsStore)
  const bookmarksGranted = useBookmarksPermission()
  const hasImage = useStore(backgroundImageStore) !== null
  return (
    <div className="grid gap-4 overflow-y-auto px-4 pb-6">
      <NameField key={settings.name} value={settings.name} />
      <div className="grid gap-1.5">
        <span className="font-label font-medium">{strings.city.label}</span>
        <CityPicker value={settings.city} onChange={(city) => change({ city })} />
      </div>
      <GithubField
        key={`github-${settings.githubUsername}`}
        value={settings.githubUsername}
        onChange={(githubUsername) => change({ githubUsername })}
      />
      <Choice
        label={t.theme}
        value={settings.theme}
        options={THEMES.map((theme) => [theme, t.themes[theme]])}
        onChange={(theme) => change({ theme: theme as Theme })}
      />
      <Choice
        label={t.background}
        value={settings.background}
        options={Object.entries(t.backgrounds).filter(([id]) => id !== 'custom' || hasImage)}
        onChange={(background) => change({ background })}
      />
      <ImageButtons hasImage={hasImage} />
      <Group title={t.clock}>
        <Toggle label={t.hour12} checked={settings.hour12} onChange={(hour12) => change({ hour12 })} />
        <Toggle
          label={t.showSeconds}
          checked={settings.showSeconds}
          onChange={(showSeconds) => change({ showSeconds })}
        />
        <Toggle
          label={t.showGreeting}
          checked={settings.showGreeting}
          onChange={(showGreeting) => change({ showGreeting })}
        />
        <Toggle label={t.blurClock} checked={settings.blurClock} onChange={(blurClock) => change({ blurClock })} />
      </Group>
      <Toggle
        label={strings.localhost.toggle}
        checked={settings.checkLocalhost}
        onChange={(checkLocalhost) => change({ checkLocalhost })}
      />
      <Group title={t.widgets}>
        {WIDGETS.map((id) => (
          <Toggle
            key={id}
            label={t.widgetNames[id]}
            checked={settings.widgets[id] && (id !== 'bookmarks' || bookmarksGranted)}
            onChange={(visible) => {
              // Izin bookmark baru diminta saat sakelarnya dinyalakan.
              if (id === 'bookmarks' && visible && !bookmarksGranted) void requestBookmarks()
              void settingsStore.update((current) => ({
                ...current,
                widgets: { ...current.widgets, [id]: visible },
              }))
            }}
          />
        ))}
      </Group>
      <Group title={t.data}>
        <BackupButtons />
      </Group>
    </div>
  )
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-2">
    <h3 className="font-label text-base font-medium">{title}</h3>
    {children}
  </section>
)

function NameField({ value }: { value: string }) {
  const [draft, setDraft] = useState(value)
  const commit = () => draft.trim() !== value && change({ name: draft.trim() })
  return (
    <Field label={t.name}>
      <Input
        value={draft}
        maxLength={LIMITS.name}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && commit()}
      />
    </Field>
  )
}

const Toggle = (props: { label: string; checked: boolean; onChange: (checked: boolean) => void }) => (
  <label className="flex items-center justify-between gap-2">
    {props.label}
    <Switch checked={props.checked} onCheckedChange={props.onChange} />
  </label>
)

interface ChoiceProps {
  label: string
  value: string
  options: [value: string, label: string][]
  onChange: (value: string) => void
}

const Choice = ({ label, value, options, onChange }: ChoiceProps) => (
  <div className="flex items-center justify-between gap-2">
    <span className="font-label font-medium">{label}</span>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-40">
        <SelectValue placeholder={value} />
      </SelectTrigger>
      <SelectContent>
        {options.map(([id, name]) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
)

function ImageButtons({ hasImage }: { hasImage: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    if (!(await importBackground(file))) toast.error(t.imageInvalid)
    setBusy(false)
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" className="flex-1" disabled={busy} onClick={() => input.current?.click()}>
        <ImageUpIcon />
        {hasImage ? t.replaceImage : t.uploadImage}
      </Button>
      {hasImage && (
        <Button variant="outline" size="icon" aria-label={t.removeImage} onClick={() => void removeBackground()}>
          <Trash2Icon />
        </Button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label={t.uploadImage}
        hidden
        onChange={(event) => void choose(event)}
      />
    </div>
  )
}

function BackupButtons() {
  const input = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<BackupData | null>(null)

  const exportData = () => {
    const file = createBackup()
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `localhome-${file.exportedAt.slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const data = readBackup(await file.text())
    if (data) setBackup(data)
    else toast.error(t.importInvalid)
  }

  const restore = async () => {
    if (!backup) return
    setBackup(null)
    if (await restoreBackup(backup)) toast.success(t.importDone)
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" className="flex-1" onClick={exportData}>
        <DownloadIcon />
        {t.export}
      </Button>
      <Button variant="outline" className="flex-1" onClick={() => input.current?.click()}>
        <UploadIcon />
        {t.import}
      </Button>
      <input ref={input} type="file" accept="application/json,.json" hidden onChange={(event) => void choose(event)} />
      <Dialog open={backup !== null} onOpenChange={(open) => !open && setBackup(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.importTitle}</DialogTitle>
            <DialogDescription>
              {backup && t.importSummary(backup.todos.length, backup.shortcuts.length, backup.projects.length)}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBackup(null)}>
              {strings.common.cancel}
            </Button>
            <Button onClick={() => void restore()}>{t.importConfirm}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
