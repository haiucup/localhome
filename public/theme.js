// Dijalankan sebelum React supaya layar tidak berkedip saat tema gelap.
;(() => {
  let theme = null
  try {
    theme = localStorage.getItem('theme')
  } catch {}
  const dark = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
})()
