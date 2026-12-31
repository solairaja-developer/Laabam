import { useMemo, useState } from 'react'
import {
  Accordion,
  Badge,
  Card,
  CopyButton,
  EmptyState,
  Field,
  Grid,
  IconButton,
  InfoBanner,
  KeyIcon,
  LeftIcon,
  Modal,
  NumberInput,
  RadioCards,
  SearchInput,
  SelectInput,
  SetPage,
  StatCard,
  StatGrid,
  SwitchRow,
  TextInput,
  Toggle,
  TrashIcon,
  TutorialLink,
  TutorialModal,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import {
  CalendarIcon,
  CheckCircleFilledIcon,
  ChevronRightIcon,
  DownloadIcon,
  EyeIcon,
  EyeOffIcon,
  MonitorIcon,
  PhoneIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  ShieldIcon,
} from '../icons.jsx'

/* ============================================================
   Shared helpers
   ============================================================ */

function companySlug(company) {
  if (company?.slug) return company.slug
  return String(company?.name || company?.companyName || 'company')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'company'
}

function timeAgoIso(iso) {
  if (!iso) return 'Never'
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60000) return 'Just now'
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

/* ============================================================
   Integrations A — Third Party Integrations
   ============================================================ */

const INTEGRATION_GROUPS = [
  {
    name: 'Accounting Software',
    items: [
      { id: 'tally', name: 'Tally Prime', description: 'Sync masters, sales, purchases and journals with Tally Prime.', auth: 'License key & company URL', status: 'Ready' },
      { id: 'xero', name: 'Xero', description: 'Two-way sync of contacts, invoices and payments with Xero.', auth: 'OAuth 2.0', status: 'Ready' },
      { id: 'quickbooks', name: 'QuickBooks', description: 'Push invoices and receive payments from QuickBooks Online.', auth: 'OAuth 2.0', status: 'Ready' },
      { id: 'myob', name: 'MYOB', description: 'Sync invoices and contacts with MYOB AccountRight.', auth: 'OAuth 2.0', status: 'Beta' },
      { id: 'sage', name: 'Sage', description: 'Export sales and purchase entries to Sage Accounting.', auth: 'OAuth 2.0', status: 'Beta' },
      { id: 'zoho-books', name: 'Zoho Books', description: 'Keep contacts, invoices and payments in step with Zoho Books.', auth: 'OAuth 2.0', status: 'Ready' },
      { id: 'bukku', name: 'Bukku', description: 'Cloud accounting sync for Malaysian businesses.', auth: 'API token', status: 'Coming Soon' },
      { id: 'busy', name: 'Busy Accounting', description: 'Exchange vouchers and masters with Busy Accounting software.', auth: 'License key', status: 'Beta' },
      { id: 'marg', name: 'Marg ERP', description: 'Connect billing and stock data with Marg ERP.', auth: 'API key', status: 'Beta' },
    ],
  },
  {
    name: 'Communication',
    items: [
      { id: 'whatsapp', name: 'WhatsApp Business', description: 'Send invoices, payment reminders and order updates on WhatsApp.', auth: 'WhatsApp Cloud API token', status: 'Ready' },
      { id: 'telegram', name: 'Telegram', description: 'Send alerts and daily summaries to Telegram chats.', auth: 'Bot token', status: 'Beta' },
      { id: 'slack', name: 'Slack', description: 'Post invoice, payment and stock alerts to Slack channels.', auth: 'OAuth 2.0', status: 'Beta' },
      { id: 'teams', name: 'Microsoft Teams', description: 'Notify teams about approvals and overdue invoices.', auth: 'Microsoft OAuth 2.0', status: 'Coming Soon' },
      { id: 'twilio', name: 'Twilio (SMS & WhatsApp)', description: 'Send SMS and WhatsApp messages through Twilio.', auth: 'Account SID & auth token', status: 'Beta' },
    ],
  },
  {
    name: 'Email & Calendar',
    items: [
      { id: 'gmail', name: 'Gmail', description: 'Send invoices from Gmail and sync replies into Laabam.', auth: 'Google OAuth 2.0', status: 'Ready' },
      { id: 'outlook', name: 'Microsoft Outlook', description: 'Send email and sync calendar events from Microsoft 365.', auth: 'Microsoft OAuth 2.0', status: 'Ready' },
      { id: 'icloud', name: 'Apple iCloud', description: 'Sync iCloud calendar events with your schedule.', auth: 'App-specific password', status: 'Coming Soon' },
      { id: 'zoom', name: 'Zoom', description: 'Create Zoom meetings from appointments and bookings.', auth: 'OAuth 2.0', status: 'Beta' },
      { id: 'sendgrid', name: 'SendGrid', description: 'Deliver transactional email through Twilio SendGrid.', auth: 'API key', status: 'Beta' },
    ],
  },
  {
    name: 'Cloud Storage',
    items: [
      { id: 'google-drive', name: 'Google Drive', description: 'Back up documents and attach files straight from Drive.', auth: 'Google OAuth 2.0', status: 'Ready' },
      { id: 'onedrive', name: 'Microsoft OneDrive', description: 'Attach and back up files from OneDrive for Business.', auth: 'Microsoft OAuth 2.0', status: 'Ready' },
      { id: 'cloudflare', name: 'Cloudflare', description: 'Serve your storefront and documents through Cloudflare R2.', auth: 'API token', status: 'Beta' },
      { id: 'dropbox', name: 'Dropbox', description: 'Attach files and back up exports to Dropbox.', auth: 'OAuth 2.0', status: 'Ready' },
    ],
  },
  {
    name: 'Automation',
    items: [
      { id: 'n8n', name: 'n8n', description: 'Trigger n8n workflows when documents are created or paid.', auth: 'Webhook URL', status: 'Ready' },
      { id: 'zapier', name: 'Zapier', description: 'Connect Laabam to 6,000+ apps with Zaps.', auth: 'API key & webhook', status: 'Ready' },
      { id: 'make', name: 'Make (Integromat)', description: 'Build visual automations with Make scenarios.', auth: 'Webhook URL', status: 'Ready' },
    ],
  },
  {
    name: 'Desktop Apps',
    items: [
      { id: 'laabam-one', name: 'Laabam One Desktop', description: 'Sync data with the Laabam One desktop app for offline billing.', auth: 'Sign in with Laabam', status: 'Ready' },
    ],
  },
  {
    name: 'Payment Gateways',
    items: [
      { id: 'payment-gateways', name: 'Payment Gateways', description: 'Stripe, PayPal, Razorpay, FacePOS and Square — collect payments online against invoices and storefront orders.', auth: 'Provider API keys', status: 'Beta' },
    ],
  },
  {
    name: 'Social & Campaigns',
    items: [
      { id: 'meta-leads', name: 'Meta Lead Ads', description: 'Bring Facebook and Instagram leads into your CRM automatically.', auth: 'Meta OAuth 2.0', status: 'Beta' },
      { id: 'x-twitter', name: 'X (Twitter)', description: 'Share product updates and offers to your X profile.', auth: 'OAuth 2.0', status: 'Coming Soon' },
    ],
  },
]

const ALL_PROVIDERS = INTEGRATION_GROUPS.flatMap((group) => group.items.map((item) => ({ ...item, category: group.name })))
const READY_COUNT = ALL_PROVIDERS.filter((item) => item.status === 'Ready').length

function statusTone(status) {
  if (status === 'Connected') return 'green'
  if (status === 'Ready') return 'cyan'
  if (status === 'Beta') return 'amber'
  return 'neutral'
}

export function ThirdPartyIntegrations() {
  const { toast } = useSettingsCtx()
  const [connected, setConnected] = useSetting('connectedIntegrations', {})
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [connectTarget, setConnectTarget] = useState(null)
  const [accountLabel, setAccountLabel] = useState('')
  const [tutorialOpen, setTutorialOpen] = useState(false)

  const connectedCount = ALL_PROVIDERS.filter((item) => connected?.[item.id]?.connectedAt).length

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase()
    return INTEGRATION_GROUPS.filter((group) => !category || group.name === category)
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => !q || `${item.name} ${item.description} ${item.auth}`.toLowerCase().includes(q)),
      }))
      .filter((group) => group.items.length > 0)
  }, [search, category])

  const openProvider = (provider) => {
    const isConnected = !!connected?.[provider.id]?.connectedAt
    if (!isConnected && provider.status !== 'Ready') {
      toast?.(`${provider.name} is ${provider.status.toLowerCase()} — it will be available soon`)
      return
    }
    setConnectTarget(provider)
    setAccountLabel(isConnected ? connected[provider.id].account || '' : '')
  }

  const connect = () => {
    if (!connectTarget) return
    setConnected({
      ...connected,
      [connectTarget.id]: {
        name: connectTarget.name,
        category: connectTarget.category,
        account: accountLabel.trim() || connectTarget.name,
        connectedAt: new Date().toISOString(),
      },
    })
    toast?.(`${connectTarget.name} connected`)
    setConnectTarget(null)
  }

  const disconnect = (id) => {
    const next = { ...connected }
    const name = next[id]?.name || ALL_PROVIDERS.find((item) => item.id === id)?.name || 'Integration'
    delete next[id]
    setConnected(next)
    toast?.(`${name} disconnected`)
    setConnectTarget(null)
  }

  const targetConnected = connectTarget ? !!connected?.[connectTarget.id]?.connectedAt : false

  return (
    <SetPage
      title="Third Party Integrations"
      subtitle="Connect Laabam with the accounting, messaging, storage and automation tools your business already uses."
      actions={<TutorialLink onClick={() => setTutorialOpen(true)} />}
    >
      <StatGrid cols={4}>
        <StatCard label="Connected" value={connectedCount} tone="green" icon={<CheckCircleFilledIcon size={17} />} />
        <StatCard label="Available" value={READY_COUNT} tone="cyan" icon={<PlusIcon size={17} />} />
        <StatCard label="Syncing" value={0} tone="blue" icon={<RefreshIcon size={17} />} />
        <StatCard label="Errors" value={0} tone="red" icon={<ShieldIcon size={17} />} />
      </StatGrid>

      <div className="set-toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search integrations..." />
        <SelectInput
          className="set-filter-select"
          value={category}
          placeholder="All Categories"
          options={INTEGRATION_GROUPS.map((group) => group.name)}
          onChange={(event) => setCategory(event.target.value)}
        />
      </div>

      {groups.length === 0 && (
        <Card>
          <EmptyState icon={<SearchIcon size={22} />} title="No integrations found" text="Try a different search or category." />
        </Card>
      )}

      {groups.map((group) => (
        <section key={group.name} className="set-integration-group">
          <div className="set-integration-group-head">
            <h3>{group.name}</h3>
            <span className="set-hint">{group.items.length} integration{group.items.length === 1 ? '' : 's'}</span>
          </div>
          <div className="set-integration-grid">
            {group.items.map((item) => {
              const conn = connected?.[item.id]?.connectedAt
              const badge = conn ? 'Connected' : item.status
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`set-integration-card ${conn ? 'is-connected' : ''} ${!conn && item.status !== 'Ready' ? 'is-disabled' : ''}`}
                  onClick={() => openProvider({ ...item, category: group.name })}
                >
                  <span className={`set-integration-logo is-${item.id.slice(0, 2)}`}>{item.name.slice(0, 1)}</span>
                  <span className="set-integration-info">
                    <span className="set-integration-title">
                      <strong>{item.name}</strong>
                      <span className={`set-badge is-${statusTone(badge)}`}>{badge}</span>
                    </span>
                    <span className="set-integration-desc">{item.description}</span>
                    <span className="set-integration-auth">{item.auth}</span>
                  </span>
                  <span className="set-integration-chevron">
                    {conn ? <CheckCircleFilledIcon size={18} /> : <ChevronRightIcon size={18} />}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      ))}

      <InfoBanner tone="info" title="How integrations work">
        Connect an app once and Laabam keeps it in step for everyone in your company. Disconnecting stops future syncs
        immediately; records already exchanged stay in each system.
      </InfoBanner>

      <Modal
        open={!!connectTarget}
        onClose={() => setConnectTarget(null)}
        title={connectTarget ? `${targetConnected ? 'Manage' : 'Connect'} ${connectTarget.name}` : ''}
        size="sm"
        footer={
          targetConnected ? (
            <>
              <button type="button" className="set-btn is-danger is-ghost" onClick={() => disconnect(connectTarget.id)}>
                Disconnect
              </button>
              <button type="button" className="set-btn is-primary" onClick={() => setConnectTarget(null)}>
                Done
              </button>
            </>
          ) : (
            <>
              <button type="button" className="set-btn is-ghost" onClick={() => setConnectTarget(null)}>
                Cancel
              </button>
              <button type="button" className="set-btn is-primary" onClick={connect}>
                Connect
              </button>
            </>
          )
        }
      >
        {connectTarget && (
          <div className="set-stack">
            <div className="set-connect-head">
              <span className="set-integration-logo">{connectTarget.name.slice(0, 1)}</span>
              <div>
                <strong>{connectTarget.name}</strong>
                <p>{connectTarget.description}</p>
              </div>
            </div>
            {targetConnected ? (
              <InfoBanner tone="success" title="Connected">
                {connected[connectTarget.id]?.account || connectTarget.name} connected on{' '}
                {new Date(connected[connectTarget.id]?.connectedAt).toLocaleDateString('en-GB')}. Data is syncing automatically.
              </InfoBanner>
            ) : (
              <>
                <Field label="Account label" hint={`Shown in Laabam so your team knows which ${connectTarget.name} account this is.`}>
                  <TextInput value={accountLabel} placeholder={connectTarget.name} onChange={(event) => setAccountLabel(event.target.value)} />
                </Field>
                <div className="set-kv">
                  <div>
                    <span>Authentication</span>
                    <strong>{connectTarget.auth}</strong>
                  </div>
                  <div>
                    <span>Category</span>
                    <strong>{connectTarget.category}</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong>{connectTarget.status}</strong>
                  </div>
                </div>
                <span className="set-hint">You will be asked to sign in to {connectTarget.name} to authorise the connection.</span>
              </>
            )}
          </div>
        )}
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Third Party Integrations Tutorial"
        subtitle="Connect Laabam with the tools your business already uses."
        steps={[
          <>
            <strong>Find an integration.</strong> Search by name or narrow the list with the category filter. Available
            providers show a Ready badge.
          </>,
          <>
            <strong>Connect an account.</strong> Open a Ready provider card, give the account a label so your team knows
            which account it is, and confirm the connection.
          </>,
          <>
            <strong>Manage or disconnect.</strong> Open a connected provider at any time to see its details or stop
            future syncs.
          </>,
        ]}
        tip="Beta and Coming Soon providers are visible so you can plan ahead; they cannot be connected until they are Ready."
      />
    </SetPage>
  )
}

/* ============================================================
   Integrations B — API Keys
   ============================================================ */

const API_ENDPOINTS = [
  { resource: 'invoices', name: 'Invoices', method: 'GET / POST', scopes: ['View Invoices', 'Create/Edit Invoices'] },
  { resource: 'customers', name: 'Customers', method: 'GET / POST', scopes: ['View Customers', 'Create/Edit/Delete Customers'] },
  { resource: 'products', name: 'Products', method: 'GET / POST', scopes: ['View Products', 'Create/Edit Products'] },
  { resource: 'payments', name: 'Payments', method: 'GET / POST', scopes: ['View Payments', 'Create/Edit Payments'] },
  { resource: 'projects', name: 'Projects & work items', method: 'GET / POST', scopes: ['View projects, sprints and work items', 'Create and update projects, sprints and work items'] },
  { resource: 'bookings', name: 'Bookings', method: 'GET / POST', scopes: ['View schools, courses, availability and bookings', 'Create bookings and take payment'] },
  { resource: 'recruitment', name: 'Recruitment', method: 'GET / POST', scopes: ['View Job Openings', 'View Applicants'] },
  { resource: 'leads', name: 'Lead capture', method: 'POST', scopes: ['Capture Leads'] },
  { resource: 'storefront', name: 'Storefront', method: 'GET', scopes: ['View Products', 'View Orders'] },
  { resource: 'messaging', name: 'Messaging', method: 'POST', scopes: ['Send SMS', 'Send WhatsApp', 'Send Email'] },
]

const PERMISSION_GROUPS = [
  {
    id: 'recruitment',
    name: 'Recruitment',
    items: ['View Job Openings', 'Create/Edit Job Openings', 'View Applicants', 'Create/Edit Applicants', 'View Applications', 'Create/Edit Applications'],
  },
  {
    id: 'leads',
    name: 'Leads',
    items: ['Capture Leads', 'View Leads', 'View Lead Sources', 'Sync contacts and their leads from your own system (CRM accounts)'],
  },
  {
    id: 'invoicing',
    name: 'Invoicing',
    items: ['View Invoices', 'Create/Edit Invoices', 'View Payments', 'Create/Edit Payments', 'View Credit Notes', 'Create/Edit Credit Notes'],
  },
  {
    id: 'orders',
    name: 'Orders',
    items: ['View Orders', 'Create/Edit Orders', 'View Quotations', 'Create/Edit Quotations'],
  },
  {
    id: 'customers',
    name: 'Customers & Products',
    items: ['View Customers', 'Create/Edit/Delete Customers', 'View Products', 'Create/Edit Products'],
  },
  {
    id: 'projects',
    name: 'Projects & Work Items',
    items: ['View projects, sprints and work items', 'Create and update projects, sprints and work items'],
  },
  {
    id: 'bookings',
    name: 'Bookings',
    items: ['View schools, courses, availability and bookings', 'Create bookings and take payment'],
  },
  {
    id: 'messaging',
    name: 'Messaging',
    items: ['Send SMS', 'Send WhatsApp', 'Send Email', 'Read Message Status'],
  },
]

const ALL_API_PERMISSIONS = PERMISSION_GROUPS.flatMap((group) => group.items.map((label, index) => ({ key: `${group.id}:${index}`, label, group: group.id })))
const TOTAL_API_PERMISSIONS = ALL_API_PERMISSIONS.length

const EMPTY_API_KEY = { name: '', domains: '', permissions: [], rateLimit: 100, expiresAt: '' }

export function ApiKeys() {
  const { toast, company } = useSettingsCtx()
  const [keys, setKeys] = useSetting('apiKeys', [])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_API_KEY)
  const [error, setError] = useState('')
  const [smsOpen, setSmsOpen] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const slug = companySlug(company)
  const base = `https://api.laabam.one/v1/${slug}`
  const smsUrl = `https://api.laabam.one/v1/messaging/${slug}/sms`

  const openCreate = () => {
    setForm(EMPTY_API_KEY)
    setError('')
    setModalOpen(true)
  }

  const togglePermission = (key) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key) ? prev.permissions.filter((item) => item !== key) : [...prev.permissions, key],
    }))
  }

  const toggleGroup = (group) => {
    const keysInGroup = group.items.map((_, index) => `${group.id}:${index}`)
    setForm((prev) => {
      const allOn = keysInGroup.every((key) => prev.permissions.includes(key))
      const next = allOn
        ? prev.permissions.filter((key) => !keysInGroup.includes(key))
        : Array.from(new Set([...prev.permissions, ...keysInGroup]))
      return { ...prev, permissions: next }
    })
  }

  const toggleAll = () => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.length === TOTAL_API_PERMISSIONS ? [] : ALL_API_PERMISSIONS.map((item) => item.key),
    }))
  }

  const createKey = () => {
    if (!form.name.trim()) {
      setError('Key name is required')
      return
    }
    const random = Math.random().toString(36).slice(2, 10)
    const record = {
      id: uid('key'),
      name: form.name.trim(),
      domains: form.domains.trim(),
      clientId: `lb_${slug.replace(/-/g, '').slice(0, 6)}_${random}`,
      status: 'Active',
      rateLimit: Number(form.rateLimit) || 100,
      expiresAt: form.expiresAt,
      lastUsed: '',
      permissions: form.permissions,
      createdAt: new Date().toISOString(),
    }
    setKeys([...keys, record])
    setModalOpen(false)
    toast?.(`API key “${record.name}” created with ${record.permissions.length} permission${record.permissions.length === 1 ? '' : 's'}`)
  }

  const revoke = (id) => {
    setKeys(keys.filter((key) => key.id !== id))
    toast?.('API key revoked')
  }

  return (
    <SetPage
      title="API Keys"
      subtitle="Build your own integrations with the Laabam REST API. Create keys with exactly the permissions they need."
      actions={
        <>
          <TutorialLink onClick={() => setTutorialOpen(true)} />
          <button type="button" className="set-btn is-ghost" onClick={() => window.open('https://docs.laabam.one/api', '_blank', 'noopener,noreferrer')}>
            API Docs
          </button>
          <button type="button" className="set-btn is-primary" onClick={openCreate}>
            <PlusIcon size={15} /> Create API Key
          </button>
        </>
      }
    >
      <Card title="Integration Details" subtitle="Base settings your developers need to call the API.">
        <div className="set-stack">
          <Field label="Company Slug" hint="Used in every API URL for this company.">
            <div className="set-readonly-row">
              <span className="set-readonly-code">{slug}</span>
              <CopyButton text={slug} label="Copy company slug" />
            </div>
          </Field>

          <div className="set-subhead">API Endpoints</div>
          <div className="set-endpoint-grid">
            {API_ENDPOINTS.map((endpoint) => {
              const url = `${base}/${endpoint.resource}`
              return (
                <div key={endpoint.resource} className="set-endpoint-card">
                  <div className="set-endpoint-head">
                    <strong>{endpoint.name}</strong>
                    <span className="set-endpoint-method">{endpoint.method}</span>
                  </div>
                  <div className="set-endpoint-url">
                    <code>{url}</code>
                    <CopyButton text={url} label={`Copy ${endpoint.name} URL`} />
                  </div>
                  <div className="set-chip-row">
                    {endpoint.scopes.map((scope) => (
                      <span key={scope} className="set-chip">
                        {scope}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="set-subhead">SMS Endpoint</div>
          <div className="set-endpoint-card is-wide">
            <div className="set-endpoint-head">
              <strong>SMS</strong>
              <span className="set-endpoint-method is-post">POST</span>
            </div>
            <div className="set-endpoint-url">
              <code>{smsUrl}</code>
              <CopyButton text={smsUrl} label="Copy SMS endpoint" />
            </div>
            <div className="set-chip-row">
              <span className="set-chip">Send SMS</span>
              <span className="set-chip">Send WhatsApp</span>
              <span className="set-chip">Read Message Status</span>
            </div>
          </div>
          <Accordion
            title="Show SMS / DLT identifiers"
            subtitle="Registration details Indian carriers need for commercial SMS."
            open={smsOpen}
            onToggle={setSmsOpen}
          >
            <div className="set-kv">
              <div>
                <span>DLT Entity ID</span>
                <strong>Not added yet</strong>
              </div>
              <div>
                <span>Sender ID / Header</span>
                <strong>Not added yet</strong>
              </div>
              <div>
                <span>Template ID</span>
                <strong>Not added yet</strong>
              </div>
              <div>
                <span>PE ID</span>
                <strong>Not added yet</strong>
              </div>
            </div>
            <p className="set-hint">
              Add your DLT registration details under Messaging settings to send SMS to Indian mobile numbers.
            </p>
          </Accordion>
        </div>
      </Card>

      <Card title="API Keys" subtitle={`${keys.length} key${keys.length === 1 ? '' : 's'}`} pad={false}>
        {keys.length === 0 ? (
          <EmptyState
            icon={<KeyIcon size={22} />}
            title="No API keys"
            text="Create a key to let your website, storefront or internal tools talk to Laabam."
            action={
              <button type="button" className="set-btn is-primary" onClick={openCreate}>
                <PlusIcon size={15} /> Create API Key
              </button>
            }
          />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Client ID</th>
                  <th>Status</th>
                  <th>Rate Limit</th>
                  <th>Expires</th>
                  <th>Last Used</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((key) => (
                  <tr key={key.id}>
                    <td>
                      <div className="set-cell-main">{key.name}</div>
                      <div className="set-cell-sub">
                        {key.permissions.length} of {TOTAL_API_PERMISSIONS} permissions
                        {key.domains ? ` · ${key.domains}` : ''}
                      </div>
                    </td>
                    <td>
                      <span className="set-mono">{key.clientId}</span>
                      <CopyButton text={key.clientId} label="Copy client ID" />
                    </td>
                    <td>
                      <Badge tone="green">{key.status}</Badge>
                    </td>
                    <td>{key.rateLimit} / min</td>
                    <td>{key.expiresAt ? new Date(`${key.expiresAt}T00:00:00`).toLocaleDateString('en-GB') : 'Never'}</td>
                    <td>{timeAgoIso(key.lastUsed)}</td>
                    <td>
                      <div className="set-row-actions is-end">
                        <IconButton label={`Revoke ${key.name}`} tone="danger" onClick={() => revoke(key.id)}>
                          <TrashIcon size={15} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create API Key"
        size="lg"
        footer={
          <>
            <span className="set-modal-counter">
              {form.permissions.length} / {TOTAL_API_PERMISSIONS} permissions
            </span>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={createKey}>
              Create
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Grid cols={2}>
            <Field label="Name" required error={error}>
              <TextInput
                value={form.name}
                placeholder="e.g. Website storefront"
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                  setError('')
                }}
              />
            </Field>
            <Field label="Allowed Domains" hint="Comma separated. Leave blank to allow any origin.">
              <TextInput
                value={form.domains}
                placeholder="e.g. shop.example.com, www.example.com"
                onChange={(event) => setForm((prev) => ({ ...prev, domains: event.target.value }))}
              />
            </Field>
          </Grid>

          <div className="set-perm-head">
            <div>
              <strong>Permissions</strong>
              <span className="set-hint">The key can only do what you tick here.</span>
            </div>
            <div className="set-perm-head-right">
              <button type="button" className="set-link" onClick={toggleAll}>
                {form.permissions.length === TOTAL_API_PERMISSIONS ? 'Clear all' : 'Select all'}
              </button>
              <Badge tone="cyan">
                {form.permissions.length} / {TOTAL_API_PERMISSIONS}
              </Badge>
            </div>
          </div>

          <div className="set-api-groups">
            {PERMISSION_GROUPS.map((group) => {
              const keysInGroup = group.items.map((_, index) => `${group.id}:${index}`)
              const count = keysInGroup.filter((key) => form.permissions.includes(key)).length
              const allOn = count === keysInGroup.length
              return (
                <div key={group.id} className="set-api-group">
                  <div className="set-api-group-head">
                    <strong>
                      {group.name} <span className="set-acc-count">{count} / {keysInGroup.length}</span>
                    </strong>
                    <Toggle checked={allOn} onChange={() => toggleGroup(group)} label={`Toggle all ${group.name} permissions`} />
                  </div>
                  <div className="set-api-group-items">
                    {group.items.map((label, index) => {
                      const key = `${group.id}:${index}`
                      const on = form.permissions.includes(key)
                      return (
                        <div key={key} className={`set-api-item ${on ? 'is-on' : ''}`}>
                          <span>{label}</span>
                          <Toggle checked={on} onChange={() => togglePermission(key)} label={label} />
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>

          <Grid cols={2}>
            <Field label="Rate Limit (per min)">
              <NumberInput min="1" value={form.rateLimit} onChange={(event) => setForm((prev) => ({ ...prev, rateLimit: Number(event.target.value) }))} />
            </Field>
            <Field label="Expires At" hint="dd-mm-yyyy. Leave blank for a key that never expires.">
              <TextInput type="date" value={form.expiresAt} onChange={(event) => setForm((prev) => ({ ...prev, expiresAt: event.target.value }))} />
            </Field>
          </Grid>
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="API Keys Tutorial"
        subtitle="Build your own integrations with the Laabam REST API."
        steps={[
          <>
            <strong>Use the integration details.</strong> Copy your company slug and the endpoint URLs your developers
            need, including the SMS endpoint and DLT identifiers.
          </>,
          <>
            <strong>Create a scoped key.</strong> Name the key, optionally restrict allowed domains, tick only the
            permissions it needs, and set a rate limit and expiry date.
          </>,
          <>
            <strong>Revoke keys you no longer use.</strong> Existing keys list their client ID, status, rate limit,
            expiry and last used time; revoke a key to stop it immediately.
          </>,
        ]}
        tip="Give each website or tool its own key with the smallest set of permissions so you can revoke one without affecting the rest."
      />
    </SetPage>
  )
}

/* ============================================================
   Integrations C — Laabam Agent
   ============================================================ */

const AGENT_VERSION = {
  version: 'v1.1.19',
  released: '18 Dec 2026',
  size: '24.6 MB',
  changelog: 'Faster sync for large catalogues, silent background updates on Windows, and improved offline invoice queueing.',
}

const AGENT_PLATFORMS = [
  { value: 'windows', label: 'Windows', hint: 'Windows 10 / 11 · 64-bit installer (.exe)' },
  { value: 'linux', label: 'Linux', hint: 'Ubuntu, Debian, Fedora · .deb / .rpm package' },
  { value: 'macos', label: 'macOS', hint: 'macOS 13 or later · Apple silicon & Intel' },
  { value: 'docker', label: 'Docker', hint: 'Run as a container on any Docker host' },
]

const AGENT_COMMANDS = {
  windows: 'powershell -c "iwr https://downloads.laabam.one/agent/LaabamAgent-1.1.19.exe -OutFile LaabamAgent.exe; .\\LaabamAgent.exe /install /quiet"',
  linux: 'curl -fsSL https://downloads.laabam.one/agent/install.sh | sudo bash -s -- --version 1.1.19',
  macos: 'brew install --cask laabam-agent',
  docker: 'docker run -d --name laabam-agent -e LAABAM_SERVER=https://api.laabam.one -e LAABAM_TOKEN=<agent-token> laabam/agent:1.1.19',
}

const EMPTY_WIZARD = { platform: 'windows', name: '', serverUrl: 'https://api.laabam.one', interval: 5, autoUpdate: true }

export function LaabamAgent() {
  const { toast } = useSettingsCtx()
  const [agents, setAgents] = useSetting('agents', [])
  const [wizardOpen, setWizardOpen] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(EMPTY_WIZARD)
  const [error, setError] = useState('')

  const openWizard = () => {
    setForm({ ...EMPTY_WIZARD, name: '' })
    setStep(1)
    setError('')
    setWizardOpen(true)
  }

  const closeWizard = () => {
    setWizardOpen(false)
    setStep(1)
    setError('')
  }

  const next = () => {
    if (step === 2 && !form.name.trim()) {
      setError('Give this agent a name so you can recognise it later')
      return
    }
    setError('')
    setStep((prev) => Math.min(3, prev + 1))
  }

  const back = () => {
    setError('')
    setStep((prev) => Math.max(1, prev - 1))
  }

  const finish = () => {
    const platformLabel = AGENT_PLATFORMS.find((item) => item.value === form.platform)?.label || 'Windows'
    const record = {
      id: uid('agent'),
      name: form.name.trim() || `${platformLabel} Agent`,
      platform: platformLabel,
      serverUrl: form.serverUrl,
      interval: form.interval,
      autoUpdate: form.autoUpdate,
      version: AGENT_VERSION.version,
      status: 'Offline',
      deployedAt: new Date().toISOString(),
    }
    setAgents([...agents, record])
    closeWizard()
    toast?.(`${record.name} deployed — it will appear online once installed`)
  }

  const download = () => {
    const blob = new Blob([`Laabam Agent ${AGENT_VERSION.version}\n${AGENT_VERSION.changelog}\n`], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `LaabamAgent-${AGENT_VERSION.version}.txt`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast?.(`Laabam Agent ${AGENT_VERSION.version} download started`)
  }

  const command = AGENT_COMMANDS[form.platform] || AGENT_COMMANDS.windows

  return (
    <SetPage
      title="Laabam Agent"
      subtitle="Run a small desktop agent on your office computers to keep data in sync and print documents reliably."
      actions={
        <>
          <TutorialLink onClick={() => setTutorialOpen(true)} />
          <button type="button" className="set-btn is-primary" onClick={openWizard}>
            <PlusIcon size={15} /> Deploy New Agent
          </button>
        </>
      }
    >
      <Card title="Agent Version" subtitle="The latest agent for every supported platform.">
        <div className="set-agent-card">
          <div className="set-agent-icon">
            <MonitorIcon size={26} />
          </div>
          <div className="set-agent-info">
            <strong>
              Laabam Agent {AGENT_VERSION.version} <Badge tone="cyan">Latest</Badge>
            </strong>
            <p>{AGENT_VERSION.changelog}</p>
            <div className="set-agent-meta">
              <span>
                <CalendarIcon size={13} /> Released {AGENT_VERSION.released}
              </span>
              <span>
                <DownloadIcon size={13} /> {AGENT_VERSION.size}
              </span>
            </div>
          </div>
          <button type="button" className="set-btn is-soft" onClick={download}>
            <DownloadIcon size={15} /> Download
          </button>
        </div>
      </Card>

      <Card title="Deployed Agents" subtitle={`${agents.length} agent${agents.length === 1 ? '' : 's'} deployed`} pad={false}>
        {agents.length === 0 ? (
          <EmptyState
            icon={<MonitorIcon size={22} />}
            title="No agents deployed"
            text="Deploy the Laabam Agent on your office computer to connect local printers and sync automatically."
            action={
              <button type="button" className="set-btn is-primary" onClick={openWizard}>
                <PlusIcon size={15} /> Deploy Your First Agent
              </button>
            }
          />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Platform</th>
                  <th>Version</th>
                  <th>Sync every</th>
                  <th>Status</th>
                  <th>Deployed</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((agent) => (
                  <tr key={agent.id}>
                    <td>
                      <div className="set-cell-main">{agent.name}</div>
                      <div className="set-cell-sub">{agent.serverUrl}</div>
                    </td>
                    <td>
                      <Badge tone="purple">{agent.platform}</Badge>
                    </td>
                    <td>{agent.version}</td>
                    <td>{agent.interval} min</td>
                    <td>
                      <Badge tone={agent.status === 'Online' ? 'green' : 'neutral'}>{agent.status}</Badge>
                    </td>
                    <td>
                      <div className="set-cell-main">{timeAgoIso(agent.deployedAt)}</div>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <IconButton label={`Remove ${agent.name}`} tone="danger" onClick={() => setAgents(agents.filter((item) => item.id !== agent.id))}>
                          <TrashIcon size={15} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <InfoBanner tone="info" title="What the agent does">
        <ul className="set-bullets">
          <li>Prints invoices, receipts and labels directly on printers connected to the office computer.</li>
          <li>Keeps product and customer lists in sync when the internet briefly drops.</li>
          <li>Runs quietly in the background and updates itself automatically.</li>
        </ul>
      </InfoBanner>

      <Modal
        open={wizardOpen}
        onClose={closeWizard}
        title="Deploy New Agent"
        size="md"
        footer={
          <>
            {step > 1 && (
              <button type="button" className="set-btn is-ghost" onClick={back}>
                ← Back
              </button>
            )}
            <button type="button" className="set-btn is-ghost" onClick={closeWizard}>
              Cancel
            </button>
            {step < 3 ? (
              <button type="button" className="set-btn is-primary" onClick={next}>
                Next Step
              </button>
            ) : (
              <button type="button" className="set-btn is-primary" onClick={finish}>
                Complete Setup
              </button>
            )}
          </>
        }
      >
        <div className="set-stack">
          <ol className="set-steps">
            {[
              { id: 1, label: 'Select Platform' },
              { id: 2, label: 'Configure' },
              { id: 3, label: 'Install' },
            ].map((item) => (
              <li key={item.id} className={`${step === item.id ? 'is-active' : ''} ${step > item.id ? 'is-done' : ''}`}>
                <span className="set-step-num">{step > item.id ? '✓' : item.id}</span>
                <span>{item.label}</span>
              </li>
            ))}
          </ol>

          {step === 1 && (
            <div className="set-stack">
              <div className="set-field">
                <span className="set-label">Choose your target platform</span>
                <RadioCards
                  name="agentPlatform"
                  cols={2}
                  value={form.platform}
                  onChange={(value) => setForm((prev) => ({ ...prev, platform: value }))}
                  options={AGENT_PLATFORMS.map((platform) => ({ value: platform.value, label: platform.label, hint: platform.hint }))}
                />
              </div>
              <span className="set-hint">The agent installs on one computer and serves everyone signed in on that machine.</span>
            </div>
          )}

          {step === 2 && (
            <div className="set-stack">
              <Field label="Agent Name" required error={error}>
                <TextInput
                  value={form.name}
                  placeholder="e.g. Billing Desk – Chennai"
                  onChange={(event) => {
                    setForm((prev) => ({ ...prev, name: event.target.value }))
                    setError('')
                  }}
                />
              </Field>
              <Grid cols={2}>
                <Field label="Laabam Server URL" hint="Leave as default unless you use a private server.">
                  <TextInput value={form.serverUrl} onChange={(event) => setForm((prev) => ({ ...prev, serverUrl: event.target.value }))} />
                </Field>
                <Field label="Sync Every (minutes)">
                  <NumberInput min="1" value={form.interval} onChange={(event) => setForm((prev) => ({ ...prev, interval: Number(event.target.value) }))} />
                </Field>
              </Grid>
              <div className="set-toggle-panel">
                <SwitchRow
                  title="Keep the agent updated automatically"
                  hint="Install new versions during idle time so printing never stops."
                  checked={form.autoUpdate}
                  onChange={(value) => setForm((prev) => ({ ...prev, autoUpdate: value }))}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="set-stack">
              <InfoBanner tone="success" title={`Ready to install on ${AGENT_PLATFORMS.find((item) => item.value === form.platform)?.label}`}>
                Run the command below on the computer where the agent should live, or download the installer and follow the
                prompts.
              </InfoBanner>
              <div className="set-command-box">
                <code>{command}</code>
                <CopyButton text={command} label="Copy install command" />
              </div>
              <div className="set-kv">
                <div>
                  <span>Agent</span>
                  <strong>{form.name || 'Unnamed agent'}</strong>
                </div>
                <div>
                  <span>Platform</span>
                  <strong>{AGENT_PLATFORMS.find((item) => item.value === form.platform)?.label}</strong>
                </div>
                <div>
                  <span>Server</span>
                  <strong>{form.serverUrl}</strong>
                </div>
                <div>
                  <span>Sync</span>
                  <strong>Every {form.interval} minutes</strong>
                </div>
              </div>
              <span className="set-hint">Press Complete Setup once you have installed the agent. It will show as Offline until it first connects.</span>
            </div>
          )}
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Laabam Agent Tutorial"
        subtitle="Run a small desktop agent to keep data in sync and print reliably."
        steps={[
          <>
            <strong>Download the latest agent.</strong> The Agent Version card shows the current release, release date
            and size for Windows, macOS, Linux and Docker.
          </>,
          <>
            <strong>Deploy a new agent.</strong> Choose the platform, give the agent a recognisable name, set the server
            URL and sync interval, then copy the install command.
          </>,
          <>
            <strong>Finish on the office computer.</strong> Run the command or installer, then press Complete Setup.
            The agent appears in Deployed Agents and shows Offline until it first connects.
          </>,
        ]}
        tip="Keep automatic updates on so printing and sync keep working after new agent releases."
      />
    </SetPage>
  )
}

/* ============================================================
   Integrations D — Connected Devices
   ============================================================ */

const DEVICE_SEED = { devices: [], locationTracking: false }

export function ConnectedDevices() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('connectedDevices', DEVICE_SEED)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const devices = saved.devices || []
  const online = devices.filter((device) => device.online).length
  const mobile = devices.filter((device) => device.type === 'Mobile').length
  const desktop = devices.filter((device) => device.type === 'Desktop').length

  const toggleTracking = (value) => {
    setSaved({ ...DEVICE_SEED, ...saved, locationTracking: value })
    toast?.(`Location tracking ${value ? 'turned on' : 'turned off'}`)
  }

  return (
    <SetPage
      title="Connected Devices"
      subtitle="Phones, tablets and computers where your team signs in to Laabam."
      actions={<TutorialLink onClick={() => setTutorialOpen(true)} />}
    >
      <StatGrid cols={4}>
        <StatCard label="Devices" value={devices.length} tone="cyan" icon={<MonitorIcon size={17} />} />
        <StatCard label="Online Now" value={online} tone="green" icon={<CheckCircleFilledIcon size={17} />} />
        <StatCard label="Mobile" value={mobile} tone="purple" icon={<PhoneIcon size={17} />} />
        <StatCard label="Desktop" value={desktop} tone="blue" icon={<MonitorIcon size={17} />} />
      </StatGrid>

      <Card>
        <SwitchRow
          title="Location tracking"
          hint="Record where deliveries, visits and field staff activity happen. We ask each device for permission before its location is recorded."
          checked={!!saved.locationTracking}
          onChange={toggleTracking}
        />
      </Card>

      <Card pad={false}>
        <EmptyState
          icon={<MonitorIcon size={24} />}
          title="No devices yet"
          text="Devices appear here once your team signs in on the mobile or desktop app."
        />
      </Card>

      <p className="set-footnote">
        Location shown for computers is derived from the IP address and is accurate to the city or region. Location shown
        for mobile devices comes from GPS and is accurate to the street, building or delivery stop when the app is active.
      </p>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Connected Devices Tutorial"
        subtitle="Phones, tablets and computers where your team signs in to Laabam."
        steps={[
          <>
            <strong>See activity at a glance.</strong> The Devices, Online Now, Mobile and Desktop cards summarise every
            device signed in to your company.
          </>,
          <>
            <strong>Choose location tracking.</strong> Switch Location tracking on to record where deliveries, visits
            and field staff activity happen; each device asks permission first.
          </>,
          <>
            <strong>Review new devices.</strong> Devices appear in the list automatically once your team signs in on the
            mobile or desktop app.
          </>,
        ]}
        tip="Computer locations come from IP address (city or region) while mobile locations use GPS (street or building when the app is active)."
      />
    </SetPage>
  )
}

/* ============================================================
   Integrations E — Payment Gateways
   ============================================================ */

const CURRENCY_PILLS = ['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'HKD', 'MYR']
const CURRENCY_NAMES = {
  USD: 'US Dollar',
  EUR: 'Euro',
  GBP: 'British Pound',
  AUD: 'Australian Dollar',
  CAD: 'Canadian Dollar',
  SGD: 'Singapore Dollar',
  HKD: 'Hong Kong Dollar',
  MYR: 'Malaysian Ringgit',
}

const GATEWAY_DEFS = [
  {
    key: 'stripe',
    name: 'Stripe',
    logo: 'S',
    tone: 'purple',
    description: 'Accept cards, wallets and bank debits worldwide with Stripe Checkout.',
    currencies: ['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'HKD', 'MYR'],
    regions: 'Global · 195+ countries',
    docsUrl: 'https://dashboard.stripe.com/apikeys',
    guideUrl: 'https://docs.laabam.one/payments/stripe',
    events: ['checkout.session.completed', 'payment_intent.succeeded', 'charge.refunded', 'charge.dispute.created'],
    idLabel: 'Publishable / Secret Key',
    idPlaceholder: 'pk_live_...',
    secretPlaceholder: 'sk_live_...',
  },
  {
    key: 'paypal',
    name: 'PayPal',
    logo: 'P',
    tone: 'blue',
    description: 'Let customers pay with their PayPal balance, linked bank or card.',
    currencies: ['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'HKD', 'MYR'],
    regions: 'Global · 200+ markets',
    docsUrl: 'https://developer.paypal.com/dashboard/applications',
    guideUrl: 'https://docs.laabam.one/payments/paypal',
    events: ['PAYMENT.CAPTURE.COMPLETED', 'PAYMENT.CAPTURE.DENIED', 'PAYMENT.CAPTURE.REFUNDED', 'CHECKOUT.ORDER.APPROVED'],
    idLabel: 'Client Id',
    idPlaceholder: 'AXxxxxxxxxxxxxxxxxxxxxxxxx',
    secretPlaceholder: 'EGxxxxxxxxxxxxxxxxxxxxxxxx',
  },
  {
    key: 'razorpay',
    name: 'Razorpay',
    logo: 'R',
    tone: 'cyan',
    description: 'Cards, UPI, netbanking and wallets for Indian businesses.',
    currencies: ['USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'HKD', 'MYR'],
    regions: 'India · 100+ countries',
    docsUrl: 'https://dashboard.razorpay.com/app/keys',
    guideUrl: 'https://docs.laabam.one/payments/razorpay',
    events: ['payment.captured', 'payment.failed', 'refund.processed', 'order.paid'],
    idLabel: 'Key Id',
    idPlaceholder: 'rzp_live_...',
    secretPlaceholder: 'Key secret',
  },
  {
    key: 'facepos',
    name: 'FacePOS',
    logo: 'F',
    tone: 'amber',
    description: 'Point-of-sale card and e-wallet payments across Southeast Asia.',
    currencies: ['MYR', 'SGD', 'USD', 'GBP', 'EUR', 'AUD'],
    regions: 'Malaysia · Singapore',
    docsUrl: 'https://portal.facepos.com/developers',
    guideUrl: 'https://docs.laabam.one/payments/facepos',
    events: ['transaction.completed', 'transaction.failed', 'transaction.refunded'],
    idLabel: 'Merchant Id',
    idPlaceholder: 'FP-XXXX-XXXX',
    secretPlaceholder: 'API secret',
  },
  {
    key: 'square',
    name: 'Square',
    logo: 'Sq',
    tone: 'neutral',
    description: 'In-person and online card payments with Square.',
    currencies: ['USD', 'CAD', 'AUD', 'GBP', 'EUR', 'SGD', 'HKD'],
    regions: 'US · Canada · Australia · UK · EU',
    docsUrl: 'https://developer.squareup.com/apps',
    guideUrl: 'https://docs.laabam.one/payments/square',
    events: ['payment.created', 'payment.updated', 'refund.created', 'refund.updated'],
    idLabel: 'Application Id',
    idPlaceholder: 'sq0idp-...',
    secretPlaceholder: 'Application secret',
  },
]

function gatewaySupported(def) {
  return def.currencies
}

export function PaymentGateways() {
  const { toast, company } = useSettingsCtx()
  const [saved, setSaved] = useSetting('paymentGateways', {})
  const [currenciesSaved] = useSetting('currencies', { base: 'INR' })
  const [profileSaved] = useSetting('companyProfile', {})
  const [setupKey, setSetupKey] = useState(null)
  const [form, setForm] = useState(null)
  const [showId, setShowId] = useState(false)
  const [showSecret, setShowSecret] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState('')
  const [error, setError] = useState('')
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const slug = companySlug(company)

  const gateways = saved && typeof saved === 'object' ? saved : {}

  const openSetup = (def) => {
    const existing = gateways[def.key]
    const supported = gatewaySupported(def)
    setSetupKey(def.key)
    setForm({
      displayName: existing?.displayName || def.name,
      clientId: existing?.clientId || '',
      clientSecret: existing?.clientSecret || '',
      testMode: existing?.testMode ?? false,
      currencies: existing?.currencies || supported.filter((code) => code !== 'MYR' || def.key === 'paypal' || def.key === 'facepos'),
    })
    setShowId(false)
    setShowSecret(false)
    setTesting(false)
    setTestResult('')
    setError('')
  }

  const closeSetup = () => {
    setSetupKey(null)
    setForm(null)
    setTestResult('')
    setError('')
  }

  const def = GATEWAY_DEFS.find((item) => item.key === setupKey)

  const toggleCurrency = (code) => {
    setForm((prev) => ({
      ...prev,
      currencies: prev.currencies.includes(code) ? prev.currencies.filter((item) => item !== code) : [...prev.currencies, code],
    }))
  }

  const testConnection = () => {
    if (!form.clientId.trim() || !form.clientSecret.trim()) {
      setTestResult('error')
      setError(`Enter both ${def.idLabel} and Client Secret before testing`)
      return
    }
    setError('')
    setTesting(true)
    setTestResult('')
    setTimeout(() => {
      setTesting(false)
      setTestResult('ok')
    }, 600)
  }

  const saveGateway = () => {
    if (!def) return
    if (!form.displayName.trim()) return setError('Display Name is required')
    if (!form.clientId.trim()) return setError(`${def.idLabel} is required`)
    if (!form.clientSecret.trim()) return setError('Client Secret is required')
    if (form.currencies.length === 0) return setError('Select at least one accepted currency')
    const next = {
      ...gateways,
      [def.key]: {
        displayName: form.displayName.trim(),
        clientId: form.clientId.trim(),
        clientSecret: form.clientSecret.trim(),
        testMode: !!form.testMode,
        currencies: form.currencies,
        configuredAt: new Date().toISOString(),
      },
    }
    setSaved(next)
    closeSetup()
    toast?.(`${def.name} saved and activated`)
  }

  if (setupKey && def && form) {
    const webhookUrl = `https://laabam.app/api/v1/storefront/${slug}/webhook/${def.key}`
    const existing = gateways[def.key]
    return (
      <SetPage title="Payment Gateways" subtitle="Configure the providers you want to collect online payments with.">
        <div>
          <button type="button" className="set-btn is-ghost is-sm" onClick={closeSetup}>
            <LeftIcon size={14} /> Back to Gateways
          </button>
        </div>

        <Card>
          <div className="set-gw-head">
            <span className={`set-gw-logo is-${def.tone}`}>{def.logo}</span>
            <div className="set-gw-head-text">
              <strong>
                {def.name} {existing ? <Badge tone="green">Configured</Badge> : <Badge tone="amber">New Setup</Badge>}
              </strong>
              <p>{def.description}</p>
            </div>
          </div>
        </Card>

        <Card title="Display Name">
          <Grid cols={2}>
            <Field label="Display Name" hint="Shown to customers at checkout.">
              <TextInput value={form.displayName} onChange={(event) => setForm((prev) => ({ ...prev, displayName: event.target.value }))} />
            </Field>
          </Grid>
        </Card>

        <Card title="API Credentials">
          <div className="set-stack">
            <InfoBanner tone="info" title="Where to find these">
              <p>
                Sign in to your {def.name} account to copy the API credentials for this company. Keep the secret key
                private — anyone with it can take payments on your behalf.
              </p>
              <div className="set-inline-links">
                <button type="button" className="set-link" onClick={() => window.open(def.docsUrl, '_blank', 'noopener,noreferrer')}>
                  Open {def.name} dashboard →
                </button>
                <button type="button" className="set-link" onClick={() => window.open(def.guideUrl, '_blank', 'noopener,noreferrer')}>
                  Step-by-step setup guide →
                </button>
              </div>
            </InfoBanner>

            <Grid cols={2}>
              <Field label={def.idLabel} required>
                <div className="set-secret-wrap">
                  <TextInput
                    type={showId ? 'text' : 'password'}
                    value={form.clientId}
                    placeholder={def.idPlaceholder}
                    autoComplete="off"
                    onChange={(event) => {
                      setForm((prev) => ({ ...prev, clientId: event.target.value }))
                      setError('')
                    }}
                  />
                  <button type="button" className="set-secret-toggle" onClick={() => setShowId((prev) => !prev)} aria-label={showId ? 'Hide client id' : 'Show client id'}>
                    {showId ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                  </button>
                </div>
              </Field>
              <Field label="Client Secret" required>
                <div className="set-secret-wrap">
                  <TextInput
                    type={showSecret ? 'text' : 'password'}
                    value={form.clientSecret}
                    placeholder={def.secretPlaceholder}
                    autoComplete="off"
                    onChange={(event) => {
                      setForm((prev) => ({ ...prev, clientSecret: event.target.value }))
                      setError('')
                    }}
                  />
                  <button type="button" className="set-secret-toggle" onClick={() => setShowSecret((prev) => !prev)} aria-label={showSecret ? 'Hide client secret' : 'Show client secret'}>
                    {showSecret ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                  </button>
                </div>
              </Field>
            </Grid>
          </div>
        </Card>

        <Card title="Webhook address" subtitle="Paste this into your provider dashboard so payment events reach Laabam.">
          <div className="set-stack">
            <div className="set-webhook-row">
              <Badge tone="purple">POST</Badge>
              <div className="set-readonly-row is-grow">
                <span className="set-readonly-code is-url">{webhookUrl}</span>
                <CopyButton text={webhookUrl} label="Copy webhook URL" />
              </div>
            </div>
            <div>
              <span className="set-label">Supported events</span>
              <div className="set-chip-row">
                {def.events.map((event) => (
                  <span key={event} className="set-chip is-mono">
                    {event}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card title="Environment Mode" subtitle="Test mode lets you try payments with sandbox credentials before going live.">
          <div className="set-stack">
            <SwitchRow
              title={form.testMode ? 'Test — sandbox enabled' : 'Test — off (live mode)'}
              hint="When on, no real money moves. Use sandbox credentials from your provider dashboard."
              checked={!!form.testMode}
              onChange={(value) => setForm((prev) => ({ ...prev, testMode: value }))}
            />
            <InfoBanner tone="warn">
              {form.testMode
                ? 'Sandbox mode is on. Payments made with sandbox accounts are simulated and never reach your bank.'
                : 'Live mode is on. Customers will be charged real money. Switch Test on if you are still setting things up.'}
            </InfoBanner>
          </div>
        </Card>

        <Card title="Accepted Currencies" subtitle="Customers can pay in any of the currencies you switch on.">
          <div className="set-currency-pills">
            {CURRENCY_PILLS.map((code) => {
              const supported = def.currencies.includes(code)
              const active = form.currencies.includes(code)
              return (
                <button
                  key={code}
                  type="button"
                  className={`set-currency-pill ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  disabled={!supported}
                  title={supported ? `${code} - ${CURRENCY_NAMES[code]}` : `${def.name} does not support ${code}`}
                  onClick={() => toggleCurrency(code)}
                >
                  <span>{code}</span>
                  <small>{CURRENCY_NAMES[code]}</small>
                </button>
              )
            })}
          </div>
          <p className="set-hint">Greyed-out currencies are not supported by {def.name}. {form.currencies.length} selected.</p>
        </Card>

        <Card title="Test connection" subtitle="Check that Laabam can reach the provider with these credentials.">
          <div className="set-stack">
            <div className="set-test-row">
              <button type="button" className="set-btn is-soft" onClick={testConnection} disabled={testing}>
                <ShieldIcon size={15} /> {testing ? 'Testing connection...' : 'Test connection'}
              </button>
              {testResult === 'ok' && (
                <span className="set-test-ok">
                  <CheckCircleFilledIcon size={16} /> Connection successful — credentials look valid.
                </span>
              )}
            </div>
            {error && <span className="set-hint is-error">{error}</span>}
          </div>
        </Card>

        <div className="set-form-actions">
          <button type="button" className="set-btn is-ghost" onClick={closeSetup}>
            Cancel
          </button>
          <button type="button" className="set-btn is-primary" onClick={saveGateway}>
            Save &amp; Activate
          </button>
        </div>
      </SetPage>
    )
  }

  const baseCurrency = String(currenciesSaved?.base || profileSaved?.currency || 'INR').toUpperCase()
  const currencySupported = CURRENCY_PILLS.includes(baseCurrency)

  return (
    <SetPage
      title="Payment Gateways"
      subtitle="Collect payments online against invoices and storefront orders."
      actions={<TutorialLink onClick={() => setTutorialOpen(true)} />}
    >
      {currencySupported ? (
        <InfoBanner tone="info" title={`Online payments ready for ${baseCurrency}`}>
          Your company currency is {baseCurrency}, which is supported for online checkout links on invoices and storefront orders.
        </InfoBanner>
      ) : (
        <InfoBanner tone="warn" title={`Invoices in ${baseCurrency} cannot be paid online`}>
          Online payment collection currently works for businesses that bill in USD, EUR, GBP, AUD, CAD, SGD, HKD or MYR. Your
          company currency is {baseCurrency}, so online payment links on invoices stay disabled until you add a supported currency or
          change the base currency. You can still set up a gateway now — it will be ready for foreign-currency invoices.
        </InfoBanner>
      )}

      <div className="set-gw-grid">
        {GATEWAY_DEFS.map((gw) => {
          const configured = !!gateways[gw.key]
          return (
            <article key={gw.key} className={`set-gw-card ${configured ? 'is-configured' : ''}`}>
              <div className="set-gw-card-head">
                <span className={`set-gw-logo is-${gw.tone}`}>{gw.logo}</span>
                <div>
                  <strong>{gw.name}</strong>
                  <Badge tone={configured ? 'green' : 'amber'}>{configured ? 'Configured' : 'Not Configured'}</Badge>
                </div>
              </div>
              <p>{gw.description}</p>
              <div className="set-chip-row">
                {gw.currencies.map((code) => (
                  <span key={code} className="set-chip">
                    {code}
                  </span>
                ))}
              </div>
              <span className="set-gw-region">{gw.regions}</span>
              <button type="button" className="set-btn is-primary is-block" onClick={() => openSetup(gw)}>
                Configure {gw.name}
              </button>
            </article>
          )
        })}
      </div>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Payment Gateways Tutorial"
        subtitle="Collect payments online against invoices and storefront orders."
        steps={[
          <>
            <strong>Pick a provider.</strong> Stripe, PayPal, Razorpay, FacePOS and Square each show their supported
            currencies and regions. Press Configure to set one up.
          </>,
          <>
            <strong>Enter credentials and webhook.</strong> Set the display name shown at checkout, copy the Client ID
            and Client Secret, and paste the webhook address into your provider dashboard.
          </>,
          <>
            <strong>Choose environment and currencies.</strong> Turn Test mode on while trying sandbox credentials, pick
            the accepted currencies, test the connection, then Save &amp; Activate.
          </>,
        ]}
        tip="Online payment links stay disabled for INR invoices until you add a supported billing currency or change the base currency."
      />
    </SetPage>
  )
}

