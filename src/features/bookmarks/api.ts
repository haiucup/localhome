import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { strings } from '@/lib/strings'

export interface Bookmark {
  id: string
  title: string
  /** Kosong untuk folder. */
  url?: string
  children: Bookmark[]
}

type Node = chrome.bookmarks.BookmarkTreeNode

const PERMISSION = { permissions: ['bookmarks' as const] }

const permissions = typeof chrome !== 'undefined' ? chrome.permissions : undefined

function convert(nodes: Node[]): Bookmark[] {
  return nodes
    // Bookmarklet tidak bisa dijalankan dari halaman extension.
    .filter((node) => !node.url?.startsWith('javascript:'))
    .map((node) => ({
      id: node.id,
      title: node.title || (node.url && URL.parse(node.url)?.hostname) || node.url || '…',
      url: node.url,
      children: convert(node.children ?? []),
    }))
}

/** Isi bookmarks bar. Bisa ada dua bar: milik akun Google dan milik perangkat. */
export function barItems(tree: Node[]): Bookmark[] {
  const folders = tree.flatMap((root) => root.children ?? [])
  // `folderType` baru ada di Chrome 134; sebelumnya id bar selalu '1'.
  const bars = folders.filter((node) => (node.folderType ? node.folderType === 'bookmarks-bar' : node.id === '1'))
  return convert(bars.flatMap((bar) => bar.children ?? []))
}

/** Contoh untuk `npm run dev`, karena bookmark asli hanya bisa dibaca oleh extension. */
const SAMPLE: Bookmark[] = import.meta.env.DEV
  ? [
      ['Sample folder', 'Sample A', 'Sample B'],
      ...[1, 2, 3, 4, 5, 6].map((number) => [`Sample link ${number}`]),
    ].map(([title, ...links], index) => ({
      id: `sample-${index}`,
      title,
      url: links.length ? undefined : 'https://example.com/',
      children: links.map((name) => ({ id: name, title: name, url: 'https://example.com/', children: [] })),
    }))
  : []

/** Harus dipanggil langsung dari klik, karena Chrome mewajibkan gestur pengguna. */
export async function requestBookmarks(): Promise<void> {
  // Chrome menolak dengan error kalau manifest yang aktif masih versi lama.
  const granted = await permissions?.request(PERMISSION).catch((error) => {
    console.error(error)
    toast.error(strings.bookmarks.needsReload, { duration: 10_000 })
    return false
  })
  // Halaman yang dibuka sebelum izin diberikan bisa saja belum punya API-nya.
  if (granted && !chrome.bookmarks) location.reload()
}

export function useBookmarksPermission(): boolean {
  const [granted, setGranted] = useState(!permissions)
  useEffect(() => {
    if (!permissions) return
    const refresh = () => void permissions.contains(PERMISSION).then(setGranted)
    refresh()
    permissions.onAdded.addListener(refresh)
    permissions.onRemoved.addListener(refresh)
    return () => {
      permissions.onAdded.removeListener(refresh)
      permissions.onRemoved.removeListener(refresh)
    }
  }, [])
  return granted
}

/** Ikon situs dari simpanan Chrome sendiri, jadi tidak ada request ke situsnya. */
export const faviconUrl = (pageUrl: string): string | null =>
  permissions ? chrome.runtime.getURL(`/_favicon/?${new URLSearchParams({ pageUrl, size: '32' })}`) : null

/** Hanya dipakai setelah izin diberikan. */
export function useBookmarks(): Bookmark[] {
  const [items, setItems] = useState(permissions ? [] : SAMPLE)
  useEffect(() => {
    const api = permissions && chrome.bookmarks
    if (!api) return
    const refresh = () => void api.getTree().then((tree) => setItems(barItems(tree)), console.error)
    refresh()
    const events = [api.onCreated, api.onRemoved, api.onChanged, api.onMoved, api.onChildrenReordered]
    for (const event of events) event.addListener(refresh)
    return () => {
      for (const event of events) event.removeListener(refresh)
    }
  }, [])
  return items
}
