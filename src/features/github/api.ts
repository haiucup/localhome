import { createCacheStore, FetchError, fetchJson } from '@/lib/cache'

export interface GithubItem {
  title: string
  url: string
  repo: string
}

export interface GithubList {
  total: number
  items: GithubItem[]
}

export interface GithubSummary {
  prs: GithubList
  issues: GithubList
}

export const GITHUB_TTL = 15 * 60_000
export const githubCache = createCacheStore<GithubSummary>('github')

const PER_PAGE = 10

const queryFor = (username: string, type: 'pr' | 'issue') => `author:${username} type:${type} state:open is:public`

export const searchPage = (username: string, type: 'pr' | 'issue') =>
  `https://github.com/search?${new URLSearchParams({
    q: queryFor(username, type),
    type: type === 'pr' ? 'pullrequests' : 'issues',
  })}`

export function parseSearch(body: unknown): GithubList {
  const { total_count: total, items } = body as { total_count?: unknown; items?: unknown }
  if (typeof total !== 'number' || !Array.isArray(items)) throw new FetchError('network')
  return {
    total,
    items: items
      .filter((item) => typeof item?.html_url === 'string' && item.html_url.startsWith('https://github.com/'))
      .map((item) => ({
        title: String(item.title),
        url: item.html_url,
        repo: item.html_url.split('/').slice(3, 5).join('/'),
      })),
  }
}

/** Kapan boleh mencoba lagi setelah kena batas, menurut header GitHub. */
export function rateLimitReset(headers: Headers, now: number): number | undefined {
  const retryAfter = Number(headers.get('retry-after'))
  if (retryAfter > 0) return now + retryAfter * 1000
  const reset = Number(headers.get('x-ratelimit-reset'))
  return reset > 0 && headers.get('x-ratelimit-remaining') === '0' ? reset * 1000 : undefined
}

async function search(username: string, type: 'pr' | 'issue', signal: AbortSignal): Promise<GithubList> {
  const params = new URLSearchParams({ q: queryFor(username, type), per_page: String(PER_PAGE), sort: 'updated' })
  const { response, body } = await fetchJson(`https://api.github.com/search/issues?${params}`, signal)
  if (response.status === 403 || response.status === 429) {
    throw new FetchError('rate-limit', rateLimitReset(response.headers, Date.now()))
  }
  if (response.status === 422) throw new FetchError('not-found', Date.now() + GITHUB_TTL)
  if (!response.ok) throw new FetchError('network')
  return parseSearch(body)
}

export async function fetchGithub(username: string, signal: AbortSignal): Promise<GithubSummary> {
  const [prs, issues] = await Promise.all([search(username, 'pr', signal), search(username, 'issue', signal)])
  return { prs, issues }
}
