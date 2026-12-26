import { PencilIcon, Trash2Icon } from 'lucide-react'
import { type FormEvent, useRef, useState } from 'react'
import { WidgetPanel } from '@/components/widget'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { newId, type Todo } from '@/lib/data'
import { todosStore, useStore } from '@/lib/storage'
import { strings } from '@/lib/strings'
import { cn } from '@/lib/utils'

const t = strings.todos

export function Todos() {
  const todos = useStore(todosStore)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const remaining = todos.filter((todo) => !todo.done).length

  const add = (event: FormEvent) => {
    event.preventDefault()
    const value = text.trim()
    if (!value) return
    void todosStore.update((list) => [...list, { id: newId(), text: value, done: false }])
    setText('')
  }

  return (
    <WidgetPanel
      title={t.title}
      action={todos.length > 0 && <span className="text-xs text-muted-foreground">{t.remaining(remaining)}</span>}
    >
      {todos.length === 0 && !adding ? (
        <div className="grid flex-1 place-items-center">
          <Button variant="outline" onClick={() => setAdding(true)}>
            {t.empty}
          </Button>
        </div>
      ) : (
        <>
          <ul className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
            {todos.map((todo) => (
              <TodoItem key={todo.id} todo={todo} />
            ))}
          </ul>
          <form onSubmit={add}>
            <Input
              autoFocus={adding}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t.placeholder}
              aria-label={t.empty}
            />
          </form>
        </>
      )}
    </WidgetPanel>
  )
}

function TodoItem({ todo }: { todo: Todo }) {
  const [draft, setDraft] = useState<string | null>(null)
  const cancelled = useRef(false)

  const change = (values: Partial<Todo>) =>
    void todosStore.update((list) => list.map((item) => (item.id === todo.id ? { ...item, ...values } : item)))

  const finish = () => {
    const value = draft?.trim()
    if (!cancelled.current && value && value !== todo.text) change({ text: value })
    cancelled.current = false
    setDraft(null)
  }

  if (draft !== null) {
    return (
      <li className="py-0.5">
        <Input
          autoFocus
          data-editing
          value={draft}
          aria-label={strings.common.edit(todo.text)}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={finish}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Escape') cancelled.current = true
            if (event.key === 'Escape' || event.key === 'Enter') event.currentTarget.blur()
          }}
        />
      </li>
    )
  }

  return (
    <li className="group flex items-center gap-2 py-0.5">
      <label className="flex min-w-0 flex-1 items-center gap-2">
        <Checkbox checked={todo.done} onCheckedChange={(checked) => change({ done: checked === true })} />
        <span
          title={todo.text}
          className={cn('min-w-0 truncate', todo.done && 'text-muted-foreground line-through')}
        >
          {todo.text}
        </span>
      </label>
      <span className="flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
        <Button size="icon-xs" variant="ghost" aria-label={strings.common.edit(todo.text)} onClick={() => setDraft(todo.text)}>
          <PencilIcon />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={strings.common.remove(todo.text)}
          onClick={() => void todosStore.update((list) => list.filter((item) => item.id !== todo.id))}
        >
          <Trash2Icon />
        </Button>
      </span>
    </li>
  )
}
