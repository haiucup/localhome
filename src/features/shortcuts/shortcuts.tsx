import { ArrowDownIcon, ArrowUpIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Field } from '@/components/widget'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { LIMITS, newId, normalizeUrl, type Shortcut } from '@/lib/data'
import { shortcutsStore, useStore } from '@/lib/storage'
import { strings } from '@/lib/strings'

const t = strings.shortcuts

export function Shortcuts() {
  const shortcuts = useStore(shortcutsStore)
  const [open, setOpen] = useState(false)
  return (
    <nav aria-label={t.title} className="flex flex-wrap items-start justify-center gap-1">
      {shortcuts.map((shortcut) => (
        <a
          key={shortcut.id}
          href={shortcut.url}
          title={shortcut.url}
          className="flex w-22 flex-col items-center gap-1 rounded-lg p-1.5 text-xs outline-none hover:bg-current/10 focus-visible:ring-3 focus-visible:ring-ring"
        >
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-full bg-card/92 text-base font-semibold text-card-foreground uppercase"
          >
            {Array.from(shortcut.name)[0]}
          </span>
          <span className="w-full truncate text-center">{shortcut.name}</span>
        </a>
      ))}
      {shortcuts.length === 0 ? (
        <Button variant="outline" className="text-foreground" onClick={() => setOpen(true)}>
          {t.empty}
        </Button>
      ) : (
        <button
          type="button"
          aria-label={t.manage}
          title={t.manage}
          onClick={() => setOpen(true)}
          className="mt-2 grid size-9 place-items-center rounded-full outline-none hover:bg-current/10 focus-visible:ring-3 focus-visible:ring-ring"
        >
          <PencilIcon className="size-4" />
        </button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <ShortcutManager shortcuts={shortcuts} />
        </DialogContent>
      </Dialog>
    </nav>
  )
}

function ShortcutManager({ shortcuts }: { shortcuts: Shortcut[] }) {
  const [editing, setEditing] = useState<Shortcut | null>(null)

  const move = (id: string, step: -1 | 1) =>
    shortcutsStore.update((list) => {
      const from = list.findIndex((item) => item.id === id)
      const target = list[from + step]
      if (from < 0 || !target) return list
      const next = [...list]
      next[from + step] = list[from]
      next[from] = target
      return next
    })

  const save = (values: Omit<Shortcut, 'id'>) => {
    void shortcutsStore.update((list) =>
      editing
        ? list.map((item) => (item.id === editing.id ? { ...item, ...values } : item))
        : [...list, { id: newId(), ...values }].slice(0, LIMITS.shortcuts),
    )
    setEditing(null)
  }

  const remove = (id: string) => {
    if (editing?.id === id) setEditing(null)
    void shortcutsStore.update((list) => list.filter((item) => item.id !== id))
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t.manage}</DialogTitle>
        <DialogDescription>{t.description(LIMITS.shortcuts)}</DialogDescription>
      </DialogHeader>
      {shortcuts.length > 0 && (
        <ul className="max-h-64 overflow-y-auto">
          {shortcuts.map((shortcut, index) => (
            <li key={shortcut.id} className="flex items-center gap-0.5">
              <span className="min-w-0 flex-1 truncate">{shortcut.name}</span>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t.moveUp(shortcut.name)}
                disabled={index === 0}
                onClick={() => move(shortcut.id, -1)}
              >
                <ArrowUpIcon />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t.moveDown(shortcut.name)}
                disabled={index === shortcuts.length - 1}
                onClick={() => move(shortcut.id, 1)}
              >
                <ArrowDownIcon />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={strings.common.edit(shortcut.name)}
                onClick={() => setEditing(shortcut)}
              >
                <PencilIcon />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={strings.common.remove(shortcut.name)}
                onClick={() => remove(shortcut.id)}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {(editing || shortcuts.length < LIMITS.shortcuts) && (
        <ShortcutForm
          key={editing?.id ?? `new-${shortcuts.length}`}
          initial={editing}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}
    </>
  )
}

interface ShortcutFormProps {
  initial: Shortcut | null
  onSave: (values: Omit<Shortcut, 'id'>) => void
  onCancel: () => void
}

function ShortcutForm({ initial, onSave, onCancel }: ShortcutFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [url, setUrl] = useState(initial?.url ?? '')
  const [invalid, setInvalid] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const href = normalizeUrl(url)
    if (!href) return setInvalid(true)
    onSave({ url: href, name: name.trim() || new URL(href).hostname.replace(/^www\./, '').slice(0, LIMITS.shortcutName) })
  }

  return (
    <form onSubmit={submit} className="grid gap-3 border-t pt-4">
      <Field label={t.url} error={invalid ? t.invalidUrl : null}>
        <Input
          autoFocus
          value={url}
          aria-invalid={invalid}
          placeholder="github.com"
          onChange={(event) => {
            setUrl(event.target.value)
            setInvalid(false)
          }}
        />
      </Field>
      <Field label={t.name}>
        <Input
          value={name}
          maxLength={LIMITS.shortcutName}
          placeholder="GitHub"
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <div className="flex justify-end gap-2">
        {initial && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {strings.common.cancel}
          </Button>
        )}
        <Button type="submit">
          {!initial && <PlusIcon />}
          {initial ? strings.common.save : strings.common.add}
        </Button>
      </div>
    </form>
  )
}
