import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { weatherCache } from './features/weather/api'
import './index.css'
import { backgroundImageStore, settingsStore, shortcutsStore, todosStore } from './lib/storage'
import { strings } from './lib/strings'

const root = createRoot(document.getElementById('root')!)
const stores = [settingsStore, shortcutsStore, todosStore, backgroundImageStore, weatherCache]

// Semua data lokal dibaca dulu. Kalau gagal, dashboard kosong tidak ditampilkan
// supaya pengguna tidak menimpa data yang sebenarnya masih ada.
Promise.all(stores.map((store) => store.load())).then(
  () =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  (error) => {
    console.error(error)
    root.render(<p role="alert">{strings.common.loadFailed}</p>)
  },
)
