import { EmptyState, WidgetPanel } from '@/components/widget'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCached } from '@/lib/cache'
import { settingsStore, useStore } from '@/lib/storage'
import { LOCALE, strings } from '@/lib/strings'
import { formatUpdated } from '@/lib/time'
import { fetchGithub, GITHUB_TTL, githubCache, type GithubList, searchPage } from './api'

const t = strings.github

export function Github({ onSetup }: { onSetup: () => void }) {
  const { githubUsername } = useStore(settingsStore)
  return githubUsername ? (
    <GithubSummary username={githubUsername} />
  ) : (
    <WidgetPanel accent title={t.title}>
      <EmptyState label={t.empty} onClick={onSetup} />
    </WidgetPanel>
  )
}

function GithubSummary({ username }: { username: string }) {
  const { hour12 } = useStore(settingsStore)
  const { data, fetchedAt, error } = useCached(githubCache, username.toLowerCase(), GITHUB_TTL, (signal) =>
    fetchGithub(username, signal),
  )
  const count = (list: GithubList) => list.total.toLocaleString(LOCALE)
  return (
    <WidgetPanel
      accent
      title={t.title}
      action={
        <a href={`https://github.com/${username}`} className="text-xs text-muted-foreground hover:underline">
          @{username}
        </a>
      }
    >
      {data ? (
        <Tabs defaultValue="prs" className="min-h-0 flex-1">
          <TabsList className="w-full">
            <TabsTrigger value="prs">{t.prs(count(data.prs))}</TabsTrigger>
            <TabsTrigger value="issues">{t.issues(count(data.issues))}</TabsTrigger>
          </TabsList>
          <TabsContent value="prs" className="min-h-0 overflow-y-auto">
            <ItemList list={data.prs} empty={t.noPrs} moreUrl={searchPage(username, 'pr')} />
          </TabsContent>
          <TabsContent value="issues" className="min-h-0 overflow-y-auto">
            <ItemList list={data.issues} empty={t.noIssues} moreUrl={searchPage(username, 'issue')} />
          </TabsContent>
        </Tabs>
      ) : (
        !error && <p className="flex-1 text-muted-foreground">{strings.common.loading}</p>
      )}
      <p className="text-xs text-muted-foreground" role="status">
        {error && `${strings.fetchErrors[error]} `}
        {data && strings.common.updatedAt(formatUpdated(fetchedAt, hour12))}
      </p>
    </WidgetPanel>
  )
}

function ItemList({ list, empty, moreUrl }: { list: GithubList; empty: string; moreUrl: string }) {
  if (list.total === 0) return <p className="text-muted-foreground">{empty}</p>
  return (
    <ul>
      {list.items.map((item) => (
        <li key={item.url}>
          <a
            href={item.url}
            title={item.title}
            className="block rounded-md px-1 py-1 -outline-offset-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="block truncate">{item.title}</span>
            <span className="block truncate text-xs text-muted-foreground">{item.repo}</span>
          </a>
        </li>
      ))}
      {list.total > list.items.length && (
        <li>
          <a href={moreUrl} className="block px-1 py-1 text-xs underline underline-offset-2">
            {t.more}
          </a>
        </li>
      )}
    </ul>
  )
}
