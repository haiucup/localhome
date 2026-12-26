import { SearchIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { cardClass } from '@/features/background/background'
import { settingsStore, useStore } from '@/lib/storage'
import { strings } from '@/lib/strings'
import { cn } from '@/lib/utils'

function search(text: string) {
  // chrome.search memakai mesin pencari default pengguna. Cadangannya hanya untuk `npm run dev`.
  if (typeof chrome !== 'undefined' && chrome.search) void chrome.search.query({ text, disposition: 'CURRENT_TAB' })
  else location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`
}

export function Search() {
  const { background } = useStore(settingsStore)
  const [text, setText] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (text.trim()) search(text.trim())
  }
  return (
    <form
      role="search"
      onSubmit={submit}
      className={cn(
        'flex h-12 w-full max-w-2xl items-center rounded-full pr-1.5 pl-4 ring-1 ring-current/40 backdrop-blur-sm focus-within:ring-2 focus-within:ring-current',
        cardClass(background),
      )}
    >
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={strings.search.placeholder}
        aria-label={strings.search.placeholder}
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-current/80"
      />
      <button
        type="submit"
        aria-label={strings.search.submit}
        className="grid size-8 place-items-center rounded-full outline-none hover:bg-current/10 focus-visible:bg-current/20"
      >
        <SearchIcon className="size-4" />
      </button>
    </form>
  )
}
