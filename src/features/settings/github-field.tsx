import { useState } from 'react'
import { Field } from '@/components/widget'
import { Input } from '@/components/ui/input'
import { isGithubUsername } from '@/lib/data'
import { strings } from '@/lib/strings'

/** Meneruskan nilai saat selesai diketik, supaya username setengah jadi tidak dikirim ke GitHub. */
export function GithubField({ value, onChange }: { value: string; onChange: (username: string) => void }) {
  const [draft, setDraft] = useState(value)
  const username = draft.trim().replace(/^@/, '')
  const [invalid, setInvalid] = useState(false)
  const commit = () => {
    if (username && !isGithubUsername(username)) return setInvalid(true)
    if (username !== value) onChange(username)
  }
  return (
    <Field label={strings.github.username} error={invalid ? strings.github.invalidUsername : null}>
      <Input
        value={draft}
        aria-invalid={invalid}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => {
          setDraft(event.target.value)
          setInvalid(false)
        }}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && commit()}
      />
    </Field>
  )
}
