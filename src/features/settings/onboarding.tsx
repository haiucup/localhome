import { type FormEvent, useState } from 'react'
import logoDark from '@/assets/logo-dark.webp'
import logoLight from '@/assets/logo-light.webp'
import { Field } from '@/components/widget'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { CityPicker } from '@/features/weather/city-picker'
import { type City, LIMITS } from '@/lib/data'
import { settingsStore } from '@/lib/storage'
import { strings } from '@/lib/strings'

const t = strings.onboarding

export function Onboarding() {
  const [name, setName] = useState('')
  const [city, setCity] = useState<City | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    void settingsStore.update((settings) => ({ ...settings, name: name.trim(), city, onboarded: true }))
  }

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <Card className="w-full max-w-xl bg-card/75 text-lg backdrop-blur-md [--card-spacing:--spacing(8)]">
        <CardHeader>
          <h1>
            <img src={logoLight} alt={strings.appName} className="mx-auto h-12 dark:hidden" />
            <img src={logoDark} alt={strings.appName} className="mx-auto hidden h-12 dark:block" />
          </h1>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={submit}
            className="grid gap-6 [&_button]:h-12 [&_button]:text-lg [&_button[data-size^=icon]]:w-12 [&_input]:h-12 [&_input]:px-4 [&_input]:text-lg [&_label]:text-lg [&_p]:text-base"
          >
            <Field label={strings.settings.name}>
              <Input
                autoFocus
                required
                value={name}
                maxLength={LIMITS.name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <div className="grid gap-1.5">
              <span className="font-label font-medium">{strings.city.label}</span>
              <CityPicker value={city} onChange={setCity} />
            </div>
            <Button type="submit" disabled={!name.trim()}>
              {t.submit}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
