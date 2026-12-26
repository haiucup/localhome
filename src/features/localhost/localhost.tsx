import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { EmptyState, Field, WidgetPanel } from '@/components/widget'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { LIMITS, newId, parsePort, type Project } from '@/lib/data'
import { projectsStore, settingsStore, useStore } from '@/lib/storage'
import { strings } from '@/lib/strings'
import { cn } from '@/lib/utils'
import { requestLocalhost, type Status, useLocalhostPermission, useStatuses } from './status'

const t = strings.localhost

export function Localhost() {
  const projects = useStore(projectsStore)
  const { checkLocalhost } = useStore(settingsStore)
  const granted = useLocalhostPermission()
  const showStatus = granted === true && checkLocalhost
  const statusOf = useStatuses(
    projects.map((project) => project.port),
    showStatus,
  )
  const [dialog, setDialog] = useState<{ project: Project | null } | null>(null)

  const save = (values: Omit<Project, 'id'>) => {
    // Dipanggil sebelum hal lain supaya masih terhitung gestur pengguna.
    if (!granted) void requestLocalhost()
    const project = dialog?.project
    void projectsStore.update((list) =>
      project
        ? list.map((item) => (item.id === project.id ? { ...item, ...values } : item))
        : [...list, { id: newId(), ...values }].slice(0, LIMITS.projects),
    )
    setDialog(null)
  }

  const isFull = projects.length >= LIMITS.projects

  return (
    <WidgetPanel
      accent
      title={t.title}
      action={
        projects.length > 0 && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={t.addTitle}
            title={isFull ? t.full(LIMITS.projects) : t.addTitle}
            disabled={isFull}
            onClick={() => setDialog({ project: null })}
          >
            <PlusIcon />
          </Button>
        )
      }
    >
      {projects.length === 0 ? (
        <EmptyState label={t.empty} onClick={() => setDialog({ project: null })} />
      ) : (
        <ul className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          {projects.map((project) => (
            <li key={project.id} className="group flex items-center gap-1">
              <a
                href={`http://localhost:${project.port}/`}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1 truncate">{project.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">:{project.port}</span>
                {showStatus && <StatusLabel status={statusOf(project.port)} />}
              </a>
              <span className="flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={strings.common.edit(project.name)}
                  onClick={() => setDialog({ project })}
                >
                  <PencilIcon />
                </Button>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={strings.common.remove(project.name)}
                  onClick={() => void projectsStore.update((list) => list.filter((item) => item.id !== project.id))}
                >
                  <Trash2Icon />
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {projects.length > 0 && !checkLocalhost && <p className="text-xs text-muted-foreground">{t.paused}</p>}
      {projects.length > 0 && checkLocalhost && granted === false && (
        <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          {t.needsPermission}
          <Button size="xs" variant="outline" onClick={() => void requestLocalhost()}>
            {t.grant}
          </Button>
        </p>
      )}
      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialog?.project ? t.editTitle : t.addTitle}</DialogTitle>
            <DialogDescription className={cn(granted && 'sr-only')}>{t.description}</DialogDescription>
          </DialogHeader>
          <ProjectForm initial={dialog?.project ?? null} onSave={save} />
        </DialogContent>
      </Dialog>
    </WidgetPanel>
  )
}

function StatusLabel({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        'flex w-22 items-center gap-1.5 text-xs',
        status === 'up' ? 'font-medium text-brand' : 'text-muted-foreground',
      )}
    >
      <span
        aria-hidden
        className={cn('size-2 rounded-full border border-current', status === 'up' && 'bg-current')}
      />
      {t.status[status]}
    </span>
  )
}

function ProjectForm({ initial, onSave }: { initial: Project | null; onSave: (v: Omit<Project, 'id'>) => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [port, setPort] = useState(initial ? String(initial.port) : '')
  const [invalid, setInvalid] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = parsePort(port)
    if (!value) return setInvalid(true)
    onSave({ name: name.trim() || `localhost:${value}`, port: value })
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <Field label={t.name}>
        <Input
          autoFocus
          value={name}
          maxLength={LIMITS.projectName}
          placeholder={t.namePlaceholder}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <Field label={t.port} error={invalid ? t.invalidPort : null}>
        <Input
          value={port}
          inputMode="numeric"
          aria-invalid={invalid}
          placeholder="3001"
          onChange={(event) => {
            setPort(event.target.value)
            setInvalid(false)
          }}
        />
      </Field>
      <Button type="submit" className="justify-self-end">
        {strings.common.save}
      </Button>
    </form>
  )
}
