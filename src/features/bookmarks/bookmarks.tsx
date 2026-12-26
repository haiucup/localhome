import { ChevronRightIcon, ChevronsRightIcon, FolderIcon, GlobeIcon } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { type ComponentProps, type DragEvent, type MouseEvent, useLayoutEffect, useRef, useState } from 'react'
import { cardClass } from '@/features/background/background'
import { settingsStore, useStore } from '@/lib/storage'
import { strings } from '@/lib/strings'
import { cn } from '@/lib/utils'
import { type Bookmark, faviconUrl, useBookmarks, useBookmarksPermission } from './api'

const t = strings.bookmarks

const barItem =
  'flex h-8 max-w-44 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs outline-none hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-inset'
const menuItem =
  'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm outline-none data-highlighted:bg-accent'
const menu =
  'z-50 max-h-(--radix-dropdown-menu-content-available-height) w-64 overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10'

/** Chrome memblokir tautan biasa ke alamat seperti chrome://, jadi dibuka lewat API tab. */
function openSpecial(event: MouseEvent, url: string) {
  if (/^https?:/i.test(url) || typeof chrome === 'undefined' || !chrome.tabs) return
  event.preventDefault()
  void chrome.tabs.update({ url })
}

export function Bookmarks() {
  return useBookmarksPermission() ? <BookmarkBar /> : null
}

function SiteIcon({ url }: { url: string }) {
  const [failed, setFailed] = useState(false)
  const source = faviconUrl(url)
  return source && !failed ? (
    <img src={source} alt="" draggable={false} className="size-4 shrink-0" onError={() => setFailed(true)} />
  ) : (
    <GlobeIcon className="size-4 shrink-0" />
  )
}

function BookmarkBar() {
  const { items, move } = useBookmarks()
  const { background } = useStore(settingsStore)
  const list = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(items.length)

  // Item yang tidak muat turun ke baris kedua yang tersembunyi, lalu dipindah ke menu.
  useLayoutEffect(() => {
    const element = list.current
    if (!element) return
    const measure = () => {
      const children = [...element.children] as HTMLElement[]
      const wrapped = children.findIndex((child) => child.offsetTop > children[0].offsetTop)
      setVisible(wrapped < 0 ? children.length : wrapped)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    void document.fonts.ready.then(measure)
    return () => observer.disconnect()
  }, [items])

  const [dragged, setDragged] = useState<string | null>(null)
  /** Celah tempat bookmark akan diletakkan: 0 sebelum item pertama, `visible` sesudah item terakhir. */
  const [gap, setGap] = useState<number | null>(null)
  const endDrag = () => {
    setDragged(null)
    setGap(null)
  }
  const dragOver = (event: DragEvent) => {
    if (!dragged) return
    event.preventDefault()
    const shown = ([...list.current!.children] as HTMLElement[]).slice(0, visible)
    const next = shown.findIndex((child) => {
      const { left, width } = child.getBoundingClientRect()
      return event.clientX < left + width / 2
    })
    const target = next < 0 ? shown.length : next
    const from = items.findIndex((item) => item.id === dragged)
    // Celah di kiri dan kanan item itu sendiri tidak mengubah posisinya.
    setGap(target === from || target === from + 1 ? null : target)
  }
  const drop = (event: DragEvent) => {
    if (!dragged) return
    event.preventDefault()
    if (gap !== null) {
      if (gap < visible) move(dragged, items[gap].id, 'before')
      else move(dragged, items[visible - 1].id, 'after')
    }
    endDrag()
  }

  if (items.length === 0) return null
  return (
    <nav
      aria-label={t.title}
      onDragOver={dragOver}
      onDrop={drop}
      className={cn(
        'flex rounded-xl p-1 backdrop-blur-sm [@media(max-height:700px)]:py-0',
        cardClass(background),
      )}
    >
      <div ref={list} className="relative flex h-8 min-w-0 flex-1 flex-wrap gap-x-1 overflow-hidden">
        {items.map((item, index) => {
          const props = {
            draggable: true,
            onDragStart: () => setDragged(item.id),
            onDragEnd: endDrag,
            className: cn(
              barItem,
              index >= visible && 'invisible',
              item.id === dragged && 'opacity-40',
              gap === index && 'shadow-[inset_2px_0_currentColor]',
              gap === visible && index === visible - 1 && 'shadow-[inset_-2px_0_currentColor]',
            ),
          }
          return item.url ? (
            <a
              key={item.id}
              href={item.url}
              title={item.title}
              onClick={(event) => openSpecial(event, item.url!)}
              {...props}
            >
              <SiteIcon url={item.url} />
              <span className="truncate">{item.title}</span>
            </a>
          ) : (
            <Folder key={item.id} items={item.children} title={item.title} {...props}>
              <FolderIcon className="size-4 shrink-0" />
              <span className="truncate">{item.title}</span>
            </Folder>
          )
        })}
      </div>
      {visible < items.length && (
        <Folder items={items.slice(visible)} title={t.more} className={barItem}>
          <ChevronsRightIcon className="size-4" />
        </Folder>
      )}
    </nav>
  )
}

type FolderProps = Omit<ComponentProps<'button'>, 'title'> & { items: Bookmark[]; title: string }

function Folder({ items, title, ...props }: FolderProps) {
  const [open, setOpen] = useState(false)
  const wasOpen = useRef(false)
  return (
    <DropdownMenu.Root modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger
        aria-label={title}
        title={title}
        // Bawaannya menu terbuka saat tombol mouse ditekan, jadi folder tidak bisa digeser. Di sini menunggu klik.
        onPointerDown={(event) => {
          event.preventDefault()
          wasOpen.current = open
        }}
        onClick={() => {
          setOpen(!wasOpen.current)
          wasOpen.current = false
        }}
        {...props}
      />
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={4} collisionPadding={8} className={menu}>
          <MenuItems items={items} />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function MenuItems({ items }: { items: Bookmark[] }) {
  if (items.length === 0) return <p className="px-2 py-1 text-sm text-muted-foreground">{t.empty}</p>
  return items.map((item) =>
    item.url ? (
      <DropdownMenu.Item key={item.id} asChild>
        <a
          href={item.url}
          title={item.title}
          onClick={(event) => openSpecial(event, item.url!)}
          className={menuItem}
        >
          <SiteIcon url={item.url} />
          <span className="truncate">{item.title}</span>
        </a>
      </DropdownMenu.Item>
    ) : (
      <DropdownMenu.Sub key={item.id}>
        <DropdownMenu.SubTrigger className={menuItem}>
          <FolderIcon className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{item.title}</span>
          <ChevronRightIcon className="size-4 shrink-0" />
        </DropdownMenu.SubTrigger>
        <DropdownMenu.Portal>
          <DropdownMenu.SubContent collisionPadding={8} className={menu}>
            <MenuItems items={item.children} />
          </DropdownMenu.SubContent>
        </DropdownMenu.Portal>
      </DropdownMenu.Sub>
    ),
  )
}
