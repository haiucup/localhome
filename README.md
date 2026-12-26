<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/logo-dark.webp">
  <img src="src/assets/logo-light.webp" alt="Localhome" height="48">
</picture>

Extension Chrome yang mengganti halaman New Tab dengan dashboard untuk developer. Semua data tersimpan di browser, tanpa akun dan tanpa server.

## Fitur

- **Jam dan salam:** format 12 atau 24 jam, detik, salam, dan blur card bisa diatur.
- **Pencarian:** memakai mesin pencari default Chrome.
- **Shortcut:** sampai 12 situs, bisa diurutkan.
- **Bookmark:** isi bookmarks bar Chrome, termasuk folder dan ikon situs.
- **Cuaca:** suhu dan kondisi kota pilihan, tanpa izin lokasi.
- **To-do:** daftar tugas yang tetap ada setelah Chrome ditutup.
- **Localhost:** daftar proyek lokal dengan status menyala atau mati, diperiksa tiap 10 detik selama widget dibuka.
- **GitHub:** PR dan issue publik yang masih terbuka berdasarkan username.
- **Tampilan:** tema terang, gelap, atau ikut sistem. Background memakai gambar harian, gambar sendiri, atau warna polos.
- **Cadangan:** semua data bisa diekspor ke satu file JSON dan dipulihkan.

## Memasang

Butuh Node.js 22.12 atau lebih baru, dan Chrome 120 atau lebih baru.

```bash
npm install
npm run build
```

1. Buka `chrome://extensions` dan aktifkan **Developer mode**.
2. Klik **Load unpacked**, lalu pilih folder `dist`.
3. Buka tab baru.

Chrome membaca extension langsung dari folder `dist`, jadi jangan dipindahkan atau dihapus.

## Pengembangan

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Pratinjau di browser dengan hot reload |
| `npx vite build --watch` | Build ulang `dist` otomatis tiap kode berubah |
| `npm run build` | Cek tipe, lalu build ke `dist` |
| `npm test` | Tes logika |
| `python3 scripts/make-images.py` | Membuat ulang background dan ikon (butuh Pillow) |
| `python3 scripts/make-logo.py` | Membuat ulang logo tema terang dan gelap (butuh Pillow) |

`npm run dev` berjalan sebagai halaman web biasa. Bookmark yang tampil hanya contoh, status localhost tidak aktif, dan datanya terpisah dari extension. Untuk mencoba semua fitur, pakai versi extension.

Setelah kode berubah, cukup buka tab baru. Kalau `manifest.json` berubah, klik ikon muat ulang di kartu Localhome di `chrome://extensions`.

### Struktur

```text
public/            manifest, ikon, dan background
scripts/           pembuat gambar dan logo
src/
  components/      komponen bersama dan shadcn/ui
  features/        satu folder untuk tiap fitur
  lib/
    data.ts        bentuk dan validasi data
    storage.ts     baca, tulis, dan migrasi data
    cache.ts       cache untuk cuaca dan GitHub
    backup.ts      ekspor dan impor
    strings.ts     semua teks antarmuka
```

Dibuat dengan React, TypeScript, Vite, Tailwind CSS, dan shadcn/ui.

## Izin

| Izin | Kegunaan | Kapan diminta |
| --- | --- | --- |
| `storage` | Menyimpan setelan dan data | Saat dipasang |
| `search` | Mencari lewat mesin pencari default | Saat dipasang |
| `favicon` | Menampilkan ikon situs di bookmark | Saat dipasang |
| `bookmarks` | Membaca bookmarks bar | Saat widget Bookmarks dinyalakan |
| `http://localhost/*` | Memeriksa status proyek lokal | Saat proyek pertama ditambah |

## Privasi

Localhome tidak memakai analytics. Data yang keluar dari browser hanya:

- nama kota yang dicari dan koordinat kota pilihan, ke [Open-Meteo](https://open-meteo.com/)
- username GitHub, ke API GitHub
- kata kunci pencarian, ke mesin pencari

Setelan, shortcut, dan daftar proyek disimpan di `chrome.storage.sync`, jadi ikut tersinkron kalau sinkronisasi Chrome aktif. To-do, gambar background, dan cache hanya ada di perangkat. Data di perangkat terhapus saat extension dihapus, jadi ekspor dulu sebelum menghapusnya.
