// Theme preference: 'light' | 'dark' | 'system'.
// The resolved theme ('light' | 'dark') is written to <html data-theme="..."> and all
// colours are driven from CSS variables, so switching is instant and survives reloads.

const STORAGE_KEY = 'lb_theme'
export const THEME_PREFERENCES = ['light', 'dark', 'system']

const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

export function getStoredTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return THEME_PREFERENCES.includes(value) ? value : 'dark'
  } catch {
    return 'dark'
  }
}

export function resolveTheme(preference) {
  if (preference === 'system') return systemQuery().matches ? 'dark' : 'light'
  return preference === 'light' ? 'light' : 'dark'
}

export function applyTheme(preference) {
  const resolved = resolveTheme(preference)
  const root = document.documentElement
  root.dataset.theme = resolved
  root.dataset.themePreference = preference
  root.style.colorScheme = resolved
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', resolved === 'light' ? '#f2f5fa' : '#0b1425')
  return resolved
}

export function setStoredTheme(preference) {
  try {
    localStorage.setItem(STORAGE_KEY, preference)
  } catch {
    // Storage can be unavailable (private mode / blocked) — the theme still applies for this visit.
  }
}

/** Calls `callback` whenever the OS colour scheme changes (for the System option). */
export function watchSystemTheme(callback) {
  const query = systemQuery()
  const handler = () => callback()
  query.addEventListener('change', handler)
  return () => query.removeEventListener('change', handler)
}
