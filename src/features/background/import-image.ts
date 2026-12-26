import { backgroundImageStore, settingsStore } from '@/lib/storage'

const MAX_WIDTH = 2560
const MAX_HEIGHT = 1440
/** Batas panjang data URL. chrome.storage.local hanya 10 MB dan dipakai bersama to-do. */
const MAX_LENGTH = 2_000_000

/** Mengecilkan gambar dan mengubahnya ke WebP. Gagal kalau Chrome tidak bisa membaca filenya. */
async function compress(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const quality of [0.82, 0.65, 0.45, 0.25]) {
    const url = canvas.toDataURL('image/webp', quality)
    if (url.length <= MAX_LENGTH) return url
  }
  throw new Error('Image is too large')
}

/** Hasilnya `false` kalau file bukan gambar yang didukung. Kegagalan menyimpan dilaporkan oleh storage. */
export async function importBackground(file: Blob): Promise<boolean> {
  let image: string
  try {
    image = await compress(file)
  } catch {
    return false
  }
  if (await backgroundImageStore.update(() => image)) {
    await settingsStore.update((settings) => ({ ...settings, background: 'custom' }))
  }
  return true
}

export async function removeBackground(): Promise<void> {
  await settingsStore.update((settings) => ({
    ...settings,
    background: settings.background === 'custom' ? 'image' : settings.background,
  }))
  await backgroundImageStore.update(() => null)
}
