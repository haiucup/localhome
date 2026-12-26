import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { githubCache } from './features/github/api'
import { weatherCache } from './features/weather/api'
import './index.css'
import { backgroundImageStore, projectsStore, settingsStore, shortcutsStore, todosStore } from './lib/storage'
import { strings } from './lib/strings'

const root = createRoot(document.getElementById('root')!)
const stores = [settingsStore, shortcutsStore, projectsStore, todosStore, backgroundImageStore, weatherCache, githubCache]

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
