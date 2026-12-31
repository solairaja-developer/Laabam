import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { getToken, settingsApi } from '../../api/auth.js'

/* ============================================================
   Settings store — per-company persistence
   SQL Server (dbo.CompanySettings) is the source of truth; localStorage
   is a fast per-company cache that keeps the UI instant while saving.
   ============================================================ */

export const SettingsCtx = createContext(null)
export const CHANGE_EVENT = 'lb-settings-change'
export const RESET_EVENT = 'lb-settings-reset'
export const HYDRATE_EVENT = 'lb-settings-hydrated'

export function settingsKey(companyId, key) {
  return `lb_settings_${companyId}_${key}`
}

export function auditKey(companyId) {
  return `lb_audit_${companyId}`
}

/* ============================================================
   Backend sync
   ============================================================ */

// One sequential queue per company+key so rapid saves land on the server in order.
const saveQueues = new Map()

function pushSettingToServer(companyId, key, value) {
  const token = getToken()
  if (!companyId || !token) return Promise.resolve(true)

  const queueId = `${companyId}:${key}`
  const previous = saveQueues.get(queueId) || Promise.resolve()
  const next = previous.catch(() => {}).then(() => settingsApi.saveKey(companyId, key, value, token))
  saveQueues.set(queueId, next)
  next
    .catch((err) => {
      console.warn(`[settings] could not save "${key}" to the server:`, err?.message || err)
    })
    .finally(() => {
      if (saveQueues.get(queueId) === next) saveQueues.delete(queueId)
    })

  // Callers that want to react to a failed sync get `false`; the UI never sees an unhandled rejection.
  return next.then(
    () => true,
    () => false,
  )
}

/**
 * Loads every saved settings section for a company from the server into the local cache and
 * notifies mounted `useSetting` hooks. Settings that only exist on this device (from before
 * server persistence) are pushed up on first run so nothing is lost.
 */
export async function hydrateSettings(companyId) {
  const token = getToken()
  if (!companyId || !token) return false

  const result = await settingsApi.get(companyId, token)
  const serverSettings =
    result?.settings && typeof result.settings === 'object' && !Array.isArray(result.settings)
      ? result.settings
      : {}
  const prefix = `lb_settings_${companyId}_`

  for (const [key, value] of Object.entries(serverSettings)) {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value))
    } catch {
      // Cache writes are best-effort; the value is still delivered to hooks below.
    }
  }

  const localOnly = []
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const fullKey = localStorage.key(i)
      if (!fullKey || !fullKey.startsWith(prefix)) continue
      const key = fullKey.slice(prefix.length)
      if (!Object.prototype.hasOwnProperty.call(serverSettings, key)) localOnly.push(key)
    }
  } catch {
    // Storage may be unavailable.
  }
  for (const key of localOnly) {
    try {
      const raw = localStorage.getItem(prefix + key)
      if (raw !== null) pushSettingToServer(companyId, key, JSON.parse(raw))
    } catch {
      // Skip malformed local values.
    }
  }

  window.dispatchEvent(new CustomEvent(HYDRATE_EVENT, { detail: { companyId } }))
  return true
}

export function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

export const SETTING_LABELS = {
  companyProfile: 'Company Profile',
  currencies: 'Currency Settings',
  payroll: 'Payroll – PF & ESI',
  paymentTerms: 'Payment Terms',
  deliveryTerms: 'Delivery Terms',
  deliveryDays: 'Delivery Days',
  troubleshoot: 'Troubleshoot',
  teamMembers: 'Users & Roles',
  customRoles: 'Roles and Permissions',
  moduleMenus: 'Module Menus',
  extraModules: 'Modules',
  terminology: 'Terminology',
  serviceLocations: 'Service Locations',
  aiDrafts: 'AI Drafts',
  tags: 'Tags',
  customFields: 'Custom Tags',
  employeeSettings: 'Employee Settings',
  taxRates: 'Tax Settings',
  paymentModes: 'Payment Modes',
  chargeTypes: 'Charge Types',
  paymentReminders: 'Payment Reminders',
  statementReminders: 'Statement of Account Reminders',
  trackingCategories: 'Tracking Category',
  invoiceNumbering: 'Invoice Numbering',
  invoiceSeries: 'Invoice Series',
  invoiceSettings: 'Invoice Settings',
  signatures: 'Signatures',
  notesTerms: 'Notes & Terms',
  inventorySettings: 'Inventory Settings',
  productSettings: 'Product Settings',
  emailConfig: 'Email Configuration',
  emailSync: 'Calendar & Email Sync',
  workflowRules: 'Workflow Rules',
  printConfig: 'Print Configurations',
  printTemplates: 'Print Templates',
  defaultPrintTemplate: 'Default Print Template',
  apiKeys: 'API Keys',
  connectedIntegrations: 'Third Party Integrations',
  agents: 'Laabam Agent',
  devices: 'Connected Devices',
  locationTracking: 'Location Tracking',
  paymentGateways: 'Payment Gateways',
}

export const COMPANY_KEYS = [
  'companyProfile',
  'currencies',
  'payroll',
  'terminology',
  'serviceLocations',
  'paymentTerms',
  'deliveryTerms',
  'deliveryDays',
]

export const TEAM_KEYS = ['teamMembers', 'customRoles']

export function humanizeSettingKey(key) {
  if (SETTING_LABELS[key]) return SETTING_LABELS[key]
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (char) => char.toUpperCase())
    .trim()
}

export function useSettingsCtx() {
  return useContext(SettingsCtx) || {}
}

function mergeInitial(initial, stored) {
  if (
    initial &&
    typeof initial === 'object' &&
    !Array.isArray(initial) &&
    stored &&
    typeof stored === 'object' &&
    !Array.isArray(stored)
  ) {
    return { ...initial, ...stored }
  }
  return stored
}

function readStoredSetting(storageKey, initial) {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw !== null) return mergeInitial(initial, JSON.parse(raw))
  } catch {
    // Malformed storage falls back to the defaults.
  }
  return initial
}

export function useSetting(key, initial) {
  const { companyId } = useSettingsCtx()
  const storageKey = settingsKey(companyId, key)
  const initialRef = useRef(initial)
  useEffect(() => {
    initialRef.current = initial
  })

  const [state, setState] = useState(() => ({
    storageKey,
    value: readStoredSetting(storageKey, initial),
  }))

  // If the company (storageKey) changes, derive the new cached value synchronously during render.
  const value = state.storageKey === storageKey ? state.value : readStoredSetting(storageKey, initial)
  if (state.storageKey !== storageKey) {
    setState({ storageKey, value })
  }

  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  }, [value])

  useEffect(() => {
    const onChange = (event) => {
      if (event.detail?.storageKey !== storageKey) return
      valueRef.current = event.detail.value
      setState({ storageKey, value: event.detail.value })
    }
    const onReset = (event) => {
      if (event.detail?.companyId && String(event.detail.companyId) !== String(companyId)) return
      const next = readStoredSetting(storageKey, initialRef.current)
      valueRef.current = next
      setState({ storageKey, value: next })
    }
    const onHydrate = (event) => {
      if (String(event.detail?.companyId) !== String(companyId)) return
      const next = readStoredSetting(storageKey, initialRef.current)
      valueRef.current = next
      setState({ storageKey, value: next })
    }
    window.addEventListener(CHANGE_EVENT, onChange)
    window.addEventListener(RESET_EVENT, onReset)
    window.addEventListener(HYDRATE_EVENT, onHydrate)
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange)
      window.removeEventListener(RESET_EVENT, onReset)
      window.removeEventListener(HYDRATE_EVENT, onHydrate)
    }
  }, [storageKey, companyId])

  const setValue = useCallback(
    (next) => {
      const resolved = typeof next === 'function' ? next(valueRef.current) : next
      valueRef.current = resolved
      try {
        localStorage.setItem(storageKey, JSON.stringify(resolved))
      } catch {
        // Storage may be unavailable; the value still works for this session.
      }
      setState({ storageKey, value: resolved })
      window.dispatchEvent(
        new CustomEvent(CHANGE_EVENT, { detail: { storageKey, value: resolved } }),
      )
      // Resolves to true when the section reached SQL Server, false when the sync failed.
      return pushSettingToServer(companyId, key, resolved)
    },
    [storageKey, companyId, key],
  )

  return [value, setValue]
}

export async function resetAllSettings(companyId) {
  try {
    const prefix = `lb_settings_${companyId}_`
    const remove = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i)
      if (k && k.startsWith(prefix)) remove.push(k)
    }
    remove.forEach((k) => localStorage.removeItem(k))
  } catch {
    // Ignore storage errors.
  }
  window.dispatchEvent(new CustomEvent(RESET_EVENT, { detail: { companyId } }))

  const token = getToken()
  if (!companyId || !token) return true
  try {
    await settingsApi.clear(companyId, token)
    return true
  } catch (err) {
    console.warn('[settings] could not clear settings on the server:', err?.message || err)
    return false
  }
}

/* ============================================================
   Audit log
   ============================================================ */

export function readAuditLog(companyId) {
  try {
    const raw = localStorage.getItem(auditKey(companyId))
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/* ============================================================
   Formatting helpers
   ============================================================ */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatNumber(value) {
  return new Intl.NumberFormat('en-IN').format(Number(value) || 0)
}

export function formatDayMonthYear(iso) {
  if (!iso) return '—'
  const date = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export function formatIst(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).formatToParts(date)
  const get = (type) => parts.find((part) => part.type === type)?.value || ''
  const day = Number(get('day'))
  const month = MONTHS[Number(get('month')) - 1] || ''
  const year = get('year')
  const hour = String(Number(get('hour')) || 12).padStart(2, '0')
  const minute = get('minute')
  const second = get('second')
  const period = get('dayPeriod').toLowerCase()
  return `${day} ${month} ${year}, ${hour}:${minute}:${second} ${period} IST`
}

export function timeAgo(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const diff = Date.now() - date.getTime()
  if (diff < 45000) return 'just now'
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`
  const years = Math.floor(months / 12)
  return `${years} year${years === 1 ? '' : 's'} ago`
}
