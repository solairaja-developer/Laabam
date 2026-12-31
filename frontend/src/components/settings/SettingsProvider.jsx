import { useEffect, useMemo } from 'react'
import {
  CHANGE_EVENT,
  COMPANY_KEYS,
  SettingsCtx,
  TEAM_KEYS,
  auditKey,
  humanizeSettingKey,
  hydrateSettings,
} from './store.js'

export default function SettingsProvider({
  companyId,
  company,
  user,
  toast,
  onCompanyUpdated,
  children,
}) {
  const value = useMemo(
    () => ({ companyId, company, user, toast, onCompanyUpdated }),
    [companyId, company, user, toast, onCompanyUpdated],
  )
  const userName = user?.fullName || user?.email || 'Owner'
  const userEmail = user?.email || ''

  // Load the company's saved settings from SQL Server whenever the Settings module opens.
  useEffect(() => {
    if (!companyId) return
    hydrateSettings(companyId).catch((err) => {
      console.warn('[settings] could not load saved settings from the server:', err?.message || err)
    })
  }, [companyId])

  // Every saved setting is appended to the company's change history.
  useEffect(() => {
    if (!companyId) return undefined
    const prefix = `lb_settings_${companyId}_`
    const onChange = (event) => {
      const storageKey = event.detail?.storageKey
      if (!storageKey || !storageKey.startsWith(prefix)) return
      const key = storageKey.slice(prefix.length)
      const label = humanizeSettingKey(key)
      const recordType = TEAM_KEYS.includes(key)
        ? 'Team'
        : COMPANY_KEYS.includes(key)
          ? 'Company'
          : 'Setting'
      try {
        const logKey = auditKey(companyId)
        const raw = localStorage.getItem(logKey)
        const parsed = raw ? JSON.parse(raw) : []
        const log = Array.isArray(parsed) ? parsed : []
        const entry = {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          when: new Date().toISOString(),
          userName,
          userEmail,
          action: 'Updated',
          recordType,
          recordId: label,
          changes: [`${label} saved`],
        }
        localStorage.setItem(logKey, JSON.stringify([entry, ...log].slice(0, 250)))
      } catch {
        // Audit logging is best-effort and never blocks saving.
      }
    }
    window.addEventListener(CHANGE_EVENT, onChange)
    return () => window.removeEventListener(CHANGE_EVENT, onChange)
  }, [companyId, userName, userEmail])

  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>
}
