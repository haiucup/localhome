import type { Settings } from '@/lib/data'
import { backgroundImageStore, useStore } from '@/lib/storage'
import { dayNumber, useNow } from '@/lib/time'

const IMAGE_COUNT = 8

const isImage = (background: Settings['background']) => background === 'image' || background === 'custom'

/** Teks putih atau hitam, mana yang kontrasnya lebih tinggi (rumus luminans WCAG). */
export function isDarkColor(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.179
}

/** Kelas warna untuk teks yang langsung berada di atas background. */
export function textClass(background: Settings['background']): string {
  if (background === 'theme') return 'text-foreground'
  if (isImage(background)) return 'text-white text-shadow-md'
  return isDarkColor(background) ? 'text-white' : 'text-neutral-950'
}

/** Kartu transparan 20% di belakang jam. Gelap untuk teks putih dan terang untuk teks hitam, supaya tetap kontras. */
export function cardClass(background: Settings['background']): string {
  if (background === 'theme') return 'bg-muted-foreground/20'
  return isImage(background) || isDarkColor(background) ? 'bg-black/20' : 'bg-white/20'
}

export function Background({ background }: { background: Settings['background'] }) {
  const custom = useStore(backgroundImageStore)
  const daily = `/backgrounds/${(dayNumber(useNow()) % IMAGE_COUNT) + 1}.webp`
  // Setelan tersinkron antarperangkat, tetapi gambarnya tidak. Tanpa gambar, pakai gambar harian.
  const image = background === 'custom' && custom ? custom : daily
  if (background === 'theme') return null
  if (!isImage(background)) return <div aria-hidden className="fixed inset-0 -z-10" style={{ background }} />
  return (
    <div
      aria-hidden
      className="fixed inset-0 -z-10 bg-slate-800 bg-cover bg-center"
      style={{
        // Lapisan gelap menjaga teks putih tetap terbaca di gambar yang terang.
        backgroundImage: `linear-gradient(rgb(0 0 0 / 0.5), rgb(0 0 0 / 0.35)), url(${image})`,
      }}
    />
  )
}
