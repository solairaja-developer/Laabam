import { useEffect, useState } from 'react'
import SettingsProvider from './SettingsProvider.jsx'
import { SETTINGS_ITEMS, SETTINGS_NAV_GROUPS } from './nav.js'
import CompanyProfile from './CompanyProfile.jsx'
import {
  AiDrafts,
  ChangeHistory,
  CurrencySettings,
  PaymentDeliveryTerms,
  PayrollSettings,
  ServiceLocations,
  TerminologySettings,
  Troubleshoot,
} from './companyOps.jsx'
import { ModulesSettings, RolesPermissions, UsersRoles } from './access.jsx'
import { PaymentReminders, StatementReminders, TrackingCategory } from './reminders.jsx'
import { CustomTagsSettings, TagsSettings } from './customTags.jsx'
import EmployeeSettings from './employeeSettings.jsx'
import { ChargeTypes, PaymentModes, TaxSettings } from './taxModes.jsx'
import InvoiceSettings from './invoiceSettings.jsx'
import {
  EmailConfiguration,
  InventorySettings,
  ProductSettings,
  WorkflowRules,
} from './inventoryProduct.jsx'
import { PrintConfigurations, PrintTemplates } from './print.jsx'
import {
  ApiKeys,
  ConnectedDevices,
  LaabamAgent,
  PaymentGateways,
  ThirdPartyIntegrations,
} from './integrations.jsx'

/* ============================================================
   Section views (navigation lives in the dashboard sidebar fly-out)
   ============================================================ */

const SECTION_VIEWS = {
  'currency-settings': CurrencySettings,
  payroll: PayrollSettings,
  'payment-terms': PaymentDeliveryTerms,
  troubleshoot: Troubleshoot,
  'users-roles': UsersRoles,
  'roles-permissions': RolesPermissions,
  modules: ModulesSettings,
  terminology: TerminologySettings,
  'service-locations': ServiceLocations,
  'change-history': ChangeHistory,
  'ai-drafts': AiDrafts,
  tags: TagsSettings,
  'custom-tags': CustomTagsSettings,
  'employee-settings': EmployeeSettings,
  'tax-settings': TaxSettings,
  'payment-modes': PaymentModes,
  'charge-types': ChargeTypes,
  'payment-reminders': PaymentReminders,
  reminders: StatementReminders,
  'tracking-category': TrackingCategory,
  'invoice-settings': InvoiceSettings,
  'inventory-settings': InventorySettings,
  'product-settings': ProductSettings,
  'email-config': EmailConfiguration,
  'workflow-rules': WorkflowRules,
  'print-configurations': PrintConfigurations,
  'print-templates': PrintTemplates,
  integrations: ThirdPartyIntegrations,
  'api-keys': ApiKeys,
  'laabam-agent': LaabamAgent,
  'connected-devices': ConnectedDevices,
  'payment-gateways': PaymentGateways,
}

/* ============================================================
   Shell
   ============================================================ */

function SettingsShell({ target, section, onSectionChange }) {
  const [focus, setFocus] = useState(
    target?.section && target?.tab ? { tab: target.tab, nonce: target.nonce || Date.now() } : null,
  )

  const goTo = (id) => {
    if (!id) return
    onSectionChange?.(id)
    setFocus(null)
    window.scrollTo({ top: 0 })
  }

  // External navigation (for example the financial year shortcut in the top bar).
  useEffect(() => {
    if (!target?.section) return
    onSectionChange?.(target.section)
    setFocus(target.tab ? { tab: target.tab, nonce: target.nonce || Date.now() } : null)
    window.scrollTo({ top: 0 })
  }, [target, onSectionChange])

  // In-app jumps, such as Inventory Settings → Product form & defaults.
  useEffect(() => {
    const handler = (event) => {
      const id = event.detail
      if (!id || !SETTINGS_ITEMS.some((item) => item.id === id)) return
      onSectionChange?.(id)
      setFocus(null)
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('lb-goto-section', handler)
    return () => window.removeEventListener('lb-goto-section', handler)
  }, [onSectionChange])

  const currentMeta = SETTINGS_ITEMS.find((item) => item.id === section) || SETTINGS_ITEMS[0]
  const currentGroup = SETTINGS_NAV_GROUPS.find((group) => group.id === currentMeta.group)
  const ActiveView = SECTION_VIEWS[section]

  return (
    <div className="view set-view">
      <div className="set-mobile-nav">
        <label>
          <span className="set-label">Settings section</span>
          <select
            className="set-input set-select"
            value={currentMeta.id}
            aria-label="Choose a settings section"
            onChange={(event) => goTo(event.target.value)}
          >
            {SETTINGS_NAV_GROUPS.map((group) => (
              <optgroup key={group.id} label={group.title}>
                {group.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <span className="set-hint">
          {currentGroup?.title} · {currentMeta.label}
        </span>
      </div>

      {section === 'company-profile' ? (
        <CompanyProfile focusTab={focus?.tab} focusNonce={focus?.nonce} />
      ) : ActiveView ? (
        <ActiveView />
      ) : (
        <CompanyProfile focusTab={focus?.tab} focusNonce={focus?.nonce} />
      )}
    </div>
  )
}

export default function SettingsModule({
  company,
  user,
  toast,
  target,
  section,
  onSectionChange,
  onCompanyUpdated,
}) {
  return (
    <SettingsProvider
      companyId={company?.id}
      company={company}
      user={user}
      toast={toast}
      onCompanyUpdated={onCompanyUpdated}
    >
      <SettingsShell target={target} section={section} onSectionChange={onSectionChange} />
    </SettingsProvider>
  )
}
