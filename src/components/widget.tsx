import { Component, type ReactNode, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { strings } from '@/lib/strings'
import { cn } from '@/lib/utils'

/** Menahan error satu widget supaya halaman lainnya tetap tampil. */
export class WidgetBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="flex items-center gap-2 rounded-xl bg-card p-3 text-sm text-card-foreground">
        {strings.common.widgetFailed}
        <Button size="sm" variant="outline" onClick={() => this.setState({ failed: false })}>
          {strings.common.retry}
        </Button>
      </div>
    )
  }
}

interface WidgetPanelProps {
  title: string
  action?: ReactNode
  /** Menandai widget khas developer. */
  accent?: boolean
  children: ReactNode
}

/** Isi modal sebuah widget. Harus berada di dalam `WidgetDialog`. */
export function WidgetPanel({ title, action, accent, children }: WidgetPanelProps) {
  return (
    <>
      {/* Ruang di kanan untuk tombol tutup milik modal. */}
      <DialogHeader className="min-h-7 flex-row items-center justify-between pr-8">
        <DialogTitle className={cn('text-lg', accent && 'text-brand')}>{title}</DialogTitle>
        {action && <div className="flex items-center gap-1">{action}</div>}
      </DialogHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-2">{children}</div>
    </>
  )
}

interface WidgetDialogProps {
  label: string
  icon: ReactNode
  /** Tinggi tetap untuk widget berisi daftar, supaya modal tidak berubah ukuran saat isinya berubah. */
  tall?: boolean
  children: (close: () => void) => ReactNode
}

/** Tombol di dashboard yang membuka widget dalam modal. */
export function WidgetDialog({ label, icon, tall, children }: WidgetDialogProps) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={dashboardButton}>
        {icon}
        {label}
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className={cn('flex flex-col p-5 sm:max-w-lg', tall && 'h-[min(32rem,85dvh)]')}
        onEscapeKeyDown={(event) => {
          // Escape saat mengubah teks membatalkan perubahannya, bukan menutup modal.
          if (event.target instanceof Element && event.target.closest('[data-editing]')) event.preventDefault()
        }}
      >
        <WidgetBoundary>{children(() => setOpen(false))}</WidgetBoundary>
      </DialogContent>
    </Dialog>
  )
}

/** Tombol yang langsung berada di atas background, jadi warnanya ikut warna teks di sana. */
export const dashboardButton =
  'flex h-10 items-center gap-2 rounded-lg border border-current/70 px-3.5 text-sm outline-none hover:bg-current/10 focus-visible:ring-3 focus-visible:ring-ring [&_svg]:size-4'

export function EmptyState({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="grid flex-1 place-items-center">
      <Button variant="outline" onClick={onClick}>
        {label}
      </Button>
    </div>
  )
}

export function Field({ label, error, children }: { label: string; error?: string | null; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 font-label text-sm font-medium">
      {label}
      {children}
      {error && (
        <span role="alert" className="font-sans font-normal text-destructive">
          {error}
        </span>
      )}
    </label>
  )
}
