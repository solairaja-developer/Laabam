import { useState } from 'react'
import {
  Badge,
  Card,
  Checkbox,
  EmptyState,
  Field,
  Grid,
  InfoBanner,
  Modal,
  NumberInput,
  RadioCards,
  SelectInput,
  SetPage,
  SparkIcon,
  SwitchRow,
  TextInput,
  Toggle,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import { ArrowRightIcon, MailIcon, PlusIcon } from '../icons.jsx'

/* ============================================================
   II.K Inventory Settings
   ============================================================ */

const INVENTORY_SEED = {
  batchNumber: false,
  expiryDate: false,
  mfgDate: false,
  mrp: false,
  trackByDefault: true,
  addTypedItems: true,
  multiUnit: false,
  variants: false,
  saleExceeds: 'allow',
  imeiMismatch: 'warn',
  stockAdjApproval: true,
  discountMethod: 'before_tax',
  autoProductDiscount: true,
}

function normalizeInventory(source) {
  const method = source?.discountMethod
  return {
    ...INVENTORY_SEED,
    ...source,
    discountMethod: method === 'mrp' || method === 'total' ? 'total_mrp' : method || 'before_tax',
  }
}

export function InventorySettings() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('inventorySettings', INVENTORY_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => normalizeInventory(saved))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft(normalizeInventory(saved))
  }

  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))

  const save = () => {
    setSaved(draft)
    toast?.('Inventory settings saved')
  }

  const gotoSettings = () => {
    window.dispatchEvent(new CustomEvent('lb-goto-section', { detail: 'product-settings' }))
  }

  return (
    <SetPage
      title="Inventory Settings"
      subtitle="Stock tracking, batch details, valuations and how discounts are calculated on bills."
      actions={
        <button type="button" className="set-btn is-primary" onClick={save}>
          Save Settings
        </button>
      }
    >
      <Card title="Batch & Expiry Tracking" subtitle="Lets you record batch details against stock and expense items.">
        <div className="set-stack">
          <SwitchRow title="Batch Number Tracking" hint="Record a batch number on purchases and sales." checked={draft.batchNumber} onChange={(value) => set('batchNumber', value)} />
          <SwitchRow title="Expiry Date Tracking" hint="Track expiry dates and get alerts before stock expires." checked={draft.expiryDate} onChange={(value) => set('expiryDate', value)} />
          <SwitchRow title="Manufacturing Date" hint="Record when a batch was manufactured." checked={draft.mfgDate} onChange={(value) => set('mfgDate', value)} />
          <SwitchRow title="MRP (Maximum Retail Price)" hint="Store the printed retail price and cap discounts at MRP." checked={draft.mrp} onChange={(value) => set('mrp', value)} />
          <SwitchRow title="Track inventory by default" hint="New products have inventory tracking switched on." checked={draft.trackByDefault} onChange={(value) => set('trackByDefault', value)} />
          <SwitchRow
            title="Add items typed on a bill to the Product List"
            hint="When a bill mentions an item that is not in your catalogue, add it automatically."
            checked={draft.addTypedItems}
            onChange={(value) => set('addTypedItems', value)}
          />
        </div>
      </Card>

      <Card title="Product Configuration" subtitle="Extras for businesses that sell in multiple units or variants.">
        <div className="set-stack">
          <SwitchRow title="Multi-Unit Configuration" hint="Sell the same product in pieces, boxes, kilograms and more." checked={draft.multiUnit} onChange={(value) => set('multiUnit', value)} />
          <SwitchRow title="Product Variants" hint="Create variants such as size, colour or packaging." checked={draft.variants} onChange={(value) => set('variants', value)} />
          <div>
            <button type="button" className="set-link" onClick={gotoSettings}>
              Product form & defaults <ArrowRightIcon size={14} />
            </button>
          </div>
        </div>
      </Card>

      <Card title="Stock Control" subtitle="What happens when stock is short or details do not match.">
        <div className="set-stack">
          <div className="set-field">
            <span className="set-label">When a sale exceeds available stock</span>
            <RadioCards
              name="saleExceeds"
              value={draft.saleExceeds}
              onChange={(value) => set('saleExceeds', value)}
              options={[
                { value: 'allow', label: 'Allow negative stock', hint: 'Continue invoicing and show the shortage as negative stock.' },
                { value: 'block', label: 'Block sales that would go negative', hint: 'Stop the sale until stock is received.' },
              ]}
            />
          </div>
          <div className="set-field">
            <span className="set-label">When the IMEIs on a document do not check out</span>
            <RadioCards
              name="imeiMismatch"
              value={draft.imeiMismatch}
              onChange={(value) => set('imeiMismatch', value)}
              options={[
                { value: 'warn', label: 'Warn, and save anyway', hint: 'Show a warning but let the document be saved.' },
                { value: 'strict', label: 'Strict IMEI mode — refuse the save', hint: 'Block the document until the IMEIs match stock.' },
              ]}
            />
          </div>
          <Checkbox
            checked={draft.stockAdjApproval}
            onChange={(value) => set('stockAdjApproval', value)}
            label="Stock adjustments need approval"
            hint="An approver must sign off before a manual stock adjustment changes the books."
          />
        </div>
      </Card>

      <Card title="Invoice Calculation" subtitle="How discounts are applied to invoice lines and totals.">
        <div className="set-stack">
          <div className="set-field">
            <span className="set-label">Discount Calculation Method</span>
            <RadioCards
              name="discountMethod"
              cols={2}
              value={draft.discountMethod}
              onChange={(value) => set('discountMethod', value)}
              options={[
                { value: 'before_tax', label: 'Discount before Tax (GST Standard)', hint: 'Discount first, then GST on the net value.' },
                { value: 'total_mrp', label: 'Discount on Total / MRP (Pharma/Retail)', hint: 'GST on the full value, then discount on the total or printed MRP.' },
              ]}
            />
          </div>
          <Checkbox
            checked={draft.autoProductDiscount}
            onChange={(value) => set('autoProductDiscount', value)}
            label="Apply each product's own discount automatically"
            hint="When a product has a discount saved against it, use it on every bill."
          />
        </div>
      </Card>

      <InfoBanner tone="info" title="How it works">
        <ul className="set-bullets">
          <li>Stock is valued using the moving average cost unless a product has its own valuation method.</li>
          <li>Batch, expiry and MRP details appear on invoices only when the matching tracking switches are on.</li>
          <li>Negative stock is allowed by default — switch to blocking sales if you never oversell.</li>
          <li>Discount method affects the taxable value and therefore the GST printed on the invoice.</li>
        </ul>
      </InfoBanner>
    </SetPage>
  )
}

/* ============================================================
   II.L Product Settings
   ============================================================ */

const PRODUCT_FIELD_GROUPS = [
  {
    id: 'basic',
    name: 'Basic Info',
    fields: [
      ['sku', 'SKU'],
      ['principal', 'Principal / Supplier'],
      ['manufacturer', 'Manufacturer'],
      ['description', 'Description'],
      ['images', 'Product images'],
      ['phoneModels', 'Phone models (mobile & accessory shops)'],
    ],
  },
  {
    id: 'pricing',
    name: 'Pricing & Tax',
    fields: [
      ['mrp', 'MRP'],
      ['cess', 'CESS'],
      ['hsn', 'HSN / SAC code'],
      ['vendorPricing', 'Vendors & Purchase Pricing'],
      ['commission', 'Sales Commission'],
    ],
  },
]

const PRODUCT_SEED = {
  offerServices: true,
  offerBundles: true,
  tabInventory: true,
  tabAdditional: true,
  fields: {
    sku: true,
    principal: true,
    manufacturer: true,
    description: true,
    images: true,
    phoneModels: false,
    mrp: true,
    cess: true,
    hsn: true,
    vendorPricing: true,
    commission: true,
  },
  defaults: {
    unitProducts: 'Nos',
    unitServices: 'Hours',
    defaultTax: 'GST 18%',
    margin: 20,
    mrpMarkup: 30,
    roundMrp: 1,
    minStock: 0,
    maxStock: 0,
    warehouse: 'Main Warehouse',
    commission: '',
    hsn: '',
    sac: '',
  },
}

const HSN_SUGGESTIONS = ['8471', '8517', '9403', '6109', '3004', '3926', '7326', '9983']
const SAC_SUGGESTIONS = ['998314', '998315', '998313', '998519', '997212', '004401']

export function ProductSettings() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('productSettings', PRODUCT_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => ({
    ...PRODUCT_SEED,
    ...saved,
    fields: { ...PRODUCT_SEED.fields, ...saved.fields },
    defaults: { ...PRODUCT_SEED.defaults, ...saved.defaults },
  }))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft({
      ...PRODUCT_SEED,
      ...saved,
      fields: { ...PRODUCT_SEED.fields, ...saved.fields },
      defaults: { ...PRODUCT_SEED.defaults, ...saved.defaults },
    })
  }

  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))
  const setField = (key, value) => setDraft((prev) => ({ ...prev, fields: { ...prev.fields, [key]: value } }))
  const setDefault = (key, value) => setDraft((prev) => ({ ...prev, defaults: { ...prev.defaults, [key]: value } }))

  const showAll = () => {
    const all = {}
    Object.keys(PRODUCT_SEED.fields).forEach((key) => {
      all[key] = true
    })
    setDraft((prev) => ({ ...prev, fields: all }))
    toast?.('All product fields switched on — save to keep the change')
  }

  const save = () => {
    setSaved(draft)
    toast?.('Product settings saved')
  }

  return (
    <SetPage
      title="Product Settings"
      subtitle="Choose what appears on the product form and the defaults filled in for every new product."
      actions={
        <>
          <button type="button" className="set-btn is-ghost" onClick={showAll}>
            Show all fields
          </button>
          <button type="button" className="set-btn is-primary" onClick={save}>
            Save Settings
          </button>
        </>
      }
    >
      <Card title="Product types" subtitle="Turn on the kinds of items you sell.">
        <div className="set-stack">
          <SwitchRow title="Offer Services" hint="Sell non-stock services such as labour, consulting or repairs." checked={draft.offerServices} onChange={(value) => set('offerServices', value)} />
          <SwitchRow title="Offer Bundles" hint="Sell kits and combos made from several products." checked={draft.offerBundles} onChange={(value) => set('offerBundles', value)} />
        </div>
      </Card>

      <Card title="Tabs on the product form" subtitle="Choose which tabs appear when adding or editing a product.">
        <div className="set-stack">
          <SwitchRow title="Inventory" hint="Stock levels, warehouse, reorder levels and batch details." checked={draft.tabInventory} onChange={(value) => set('tabInventory', value)} />
          <SwitchRow
            title="Additional Info"
            badge={<Badge tone="neutral">Locked</Badge>}
            hint="Custom fields, notes and documents. This tab is always shown."
            checked={draft.tabAdditional}
            disabled
            onChange={() => {}}
          />
        </div>
      </Card>

      <Card title="Fields on the product form" subtitle="Switch off fields your team does not need to see.">
        <div className="set-toggle-grid">
          {PRODUCT_FIELD_GROUPS.map((group) => (
            <div key={group.id} className="set-field-group">
              <div className="set-subhead">{group.name}</div>
              <div className="set-toggle-panel">
                {group.fields.map(([key, label]) => (
                  <SwitchRow key={key} title={label} checked={!!draft.fields[key]} onChange={(value) => setField(key, value)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Defaults for new products" subtitle="Pre-filled values save time when products are added in bulk.">
        <Grid cols={3}>
          <Field label="Unit for products & bundles">
            <SelectInput
              value={draft.defaults.unitProducts}
              options={['Nos', 'Pcs', 'Kg', 'Litre', 'Metre', 'Box', 'Pack', 'Dozen', 'Set', 'Pair']}
              onChange={(event) => setDefault('unitProducts', event.target.value)}
            />
          </Field>
          <Field label="Unit for services">
            <SelectInput
              value={draft.defaults.unitServices}
              options={['Hours', 'Days', 'Job', 'Visit', 'Month', 'Nos']}
              onChange={(event) => setDefault('unitServices', event.target.value)}
            />
          </Field>
          <Field label="Default tax">
            <SelectInput
              value={draft.defaults.defaultTax}
              options={['GST 0%', 'GST 5%', 'GST 12%', 'GST 18%', 'GST 28%', 'Exempt']}
              onChange={(event) => setDefault('defaultTax', event.target.value)}
            />
          </Field>
          <Field label="Default margin %">
            <NumberInput min="0" step="0.1" value={draft.defaults.margin} onChange={(event) => setDefault('margin', Number(event.target.value))} />
          </Field>
          <Field label="MRP markup on the selling price %">
            <NumberInput min="0" step="0.1" value={draft.defaults.mrpMarkup} onChange={(event) => setDefault('mrpMarkup', Number(event.target.value))} />
          </Field>
          <Field label="Round MRP up to the nearest">
            <NumberInput min="1" value={draft.defaults.roundMrp} onChange={(event) => setDefault('roundMrp', Number(event.target.value))} />
          </Field>
          <Field label="Default minimum stock">
            <NumberInput min="0" value={draft.defaults.minStock} onChange={(event) => setDefault('minStock', Number(event.target.value))} />
          </Field>
          <Field label="Default maximum stock">
            <NumberInput min="0" value={draft.defaults.maxStock} onChange={(event) => setDefault('maxStock', Number(event.target.value))} />
          </Field>
          <Field label="Default warehouse">
            <SelectInput
              value={draft.defaults.warehouse}
              options={['Main Warehouse', 'Shop', 'Godown', 'Branch']}
              onChange={(event) => setDefault('warehouse', event.target.value)}
            />
          </Field>
          <Field label="Default commission">
            <SelectInput
              value={draft.defaults.commission}
              placeholder="No default commission"
              options={['5%', '7.5%', '10%', '15%']}
              onChange={(event) => setDefault('commission', event.target.value)}
            />
          </Field>
          <Field label="Default HSN (goods)" hint="Used for stock items when no HSN is typed.">
            <TextInput
              value={draft.defaults.hsn}
              list="set-hsn-list"
              mono
              placeholder="Search HSN code"
              onChange={(event) => setDefault('hsn', event.target.value)}
            />
            <datalist id="set-hsn-list">
              {HSN_SUGGESTIONS.map((code) => (
                <option key={code} value={code} />
              ))}
            </datalist>
          </Field>
          <Field label="Default SAC (services)" hint="Used for services when no SAC is typed.">
            <TextInput
              value={draft.defaults.sac}
              list="set-sac-list"
              mono
              placeholder="Search SAC code"
              onChange={(event) => setDefault('sac', event.target.value)}
            />
            <datalist id="set-sac-list">
              {SAC_SUGGESTIONS.map((code) => (
                <option key={code} value={code} />
              ))}
            </datalist>
          </Field>
        </Grid>
      </Card>
    </SetPage>
  )
}

/* ============================================================
   II.M Email Configuration
   ============================================================ */

const EMAIL_PROVIDERS = [
  { id: 'laabam', name: 'Laabam Default Email', hint: 'Send transactional emails through the built-in Laabam mail service. No setup needed.' },
  { id: 'smtp', name: 'Custom SMTP', hint: 'Use your own mail server with SMTP host, port and credentials.' },
  { id: 'zepto', name: 'ZeptoMail', hint: 'Transactional email delivery from Zoho.' },
  { id: 'sendgrid', name: 'SendGrid', hint: 'Deliver invoices and reminders through Twilio SendGrid.' },
  { id: 'outlook', name: 'Microsoft Outlook', hint: 'Send from your Microsoft 365 or Outlook.com mailbox.' },
  { id: 'gmail', name: 'Gmail', hint: 'Send through your Google Workspace or Gmail account.' },
]

const EMAIL_SEED = {
  provider: 'laabam',
  smtp: { host: '', port: '587', encryption: 'TLS', username: '', password: '', fromEmail: '', fromName: '' },
  connections: [],
  sync: { calendar: true, email: true, privacy: 'full', provider: 'google' },
}

const PRIVACY_OPTIONS = [
  { value: 'full', label: 'Full Content', badge: 'Recommended', hint: 'Read full email bodies and event details so Laabam can draft replies and link bills.' },
  { value: 'titles', label: 'Titles & Basic Info', hint: 'Only subjects, senders and times — message bodies stay private.' },
  { value: 'minimal', label: 'Minimal (Times Only)', hint: 'Only busy/free times are used for scheduling.' },
]

export function EmailConfiguration() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('emailConfig', EMAIL_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => ({
    ...EMAIL_SEED,
    ...saved,
    smtp: { ...EMAIL_SEED.smtp, ...saved.smtp },
    sync: { ...EMAIL_SEED.sync, ...saved.sync },
  }))
  const [syncOpen, setSyncOpen] = useState(false)
  const [syncForm, setSyncForm] = useState(() => ({ calendar: true, email: true, privacy: 'full', provider: 'google' }))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft({
      ...EMAIL_SEED,
      ...saved,
      smtp: { ...EMAIL_SEED.smtp, ...saved.smtp },
      sync: { ...EMAIL_SEED.sync, ...saved.sync },
    })
  }

  const current = EMAIL_PROVIDERS.find((provider) => provider.id === draft.provider) || EMAIL_PROVIDERS[0]

  const openSync = () => {
    setSyncForm({ ...EMAIL_SEED.sync, ...draft.sync })
    setSyncOpen(true)
  }

  const connectSync = () => {
    if (!syncForm.calendar && !syncForm.email) {
      toast?.('Choose Calendar, Email or both to sync')
      return
    }
    const providerName = syncForm.provider === 'google' ? 'Google' : 'Gmail'
    const connection = {
      id: uid('conn'),
      provider: providerName,
      calendar: syncForm.calendar,
      email: syncForm.email,
      privacy: syncForm.privacy,
      connectedAt: new Date().toISOString(),
    }
    const next = {
      ...draft,
      sync: { ...syncForm },
      connections: [...(draft.connections || []), connection],
    }
    setDraft(next)
    setSaved(next)
    setSyncOpen(false)
    toast?.(`${providerName} connected — syncing ${[syncForm.calendar && 'Calendar', syncForm.email && 'Email'].filter(Boolean).join(' & ')}`)
  }

  const disconnect = (id) => {
    const next = { ...draft, connections: (draft.connections || []).filter((item) => item.id !== id) }
    setDraft(next)
    setSaved(next)
    toast?.('Connection removed')
  }

  const save = () => {
    setSaved(draft)
    toast?.(`Email provider saved — ${current.name}`)
  }

  return (
    <SetPage title="Email Configuration" subtitle="Connect your calendar and mailbox, and decide which email service sends invoices, reminders and payslips.">
      <Card
        title="Calendar & Email Sync"
        subtitle="Bring meetings and mailbox items next to your customers and invoices."
        actions={
          <button type="button" className="set-btn is-primary" onClick={openSync}>
            <PlusIcon size={15} /> Connect Now
          </button>
        }
      >
        {(draft.connections || []).length === 0 ? (
          <EmptyState
            icon={<MailIcon size={22} />}
            title="No connections yet"
            text="Connect Google or Gmail to sync your calendar events and emails with Laabam."
          />
        ) : (
          <div className="set-connection-list">
            {draft.connections.map((conn) => (
              <div key={conn.id} className="set-connection-row">
                <span className="set-mode-icon is-cyan">
                  <MailIcon size={18} />
                </span>
                <div className="set-connection-info">
                  <strong>
                    {conn.provider} <Badge tone="green">Connected</Badge>
                  </strong>
                  <span>
                    {[conn.calendar && 'Calendar', conn.email && 'Email'].filter(Boolean).join(' + ')} ·{' '}
                    {PRIVACY_OPTIONS.find((item) => item.value === conn.privacy)?.label || conn.privacy}
                  </span>
                </div>
                <button type="button" className="set-link is-danger" onClick={() => disconnect(conn.id)}>
                  Disconnect
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Current Email Provider" subtitle="Used for invoices, payment reminders, payslips and system alerts.">
        <div className="set-provider-status">
          <span className="set-mode-icon is-cyan">
            <MailIcon size={18} />
          </span>
          <div>
            <strong>
              {current.name} <Badge tone="cyan">Default</Badge>
            </strong>
            <span>{current.hint}</span>
          </div>
        </div>
      </Card>

      <Card title="Select Email Provider" subtitle="Pick the service that sends email from your company.">
        <div className="set-stack">
          <RadioCards
            name="emailProvider"
            cols={2}
            value={draft.provider}
            onChange={(value) => setDraft((prev) => ({ ...prev, provider: value }))}
            options={EMAIL_PROVIDERS.map((provider) => ({
              value: provider.id,
              label: provider.name,
              hint: provider.hint,
              icon: <MailIcon size={17} />,
            }))}
          />
          {draft.provider === 'smtp' && (
            <div className="set-subpanel">
              <div className="set-subhead">SMTP Server Details</div>
              <Grid cols={3}>
                <Field label="SMTP Host" required>
                  <TextInput
                    value={draft.smtp?.host || ''}
                    placeholder="smtp.yourcompany.com"
                    onChange={(event) => setDraft((prev) => ({ ...prev, smtp: { ...prev.smtp, host: event.target.value } }))}
                  />
                </Field>
                <Field label="Port" required>
                  <TextInput
                    value={draft.smtp?.port || '587'}
                    placeholder="587"
                    mono
                    onChange={(event) => setDraft((prev) => ({ ...prev, smtp: { ...prev.smtp, port: event.target.value } }))}
                  />
                </Field>
                <Field label="Encryption">
                  <SelectInput
                    value={draft.smtp?.encryption || 'TLS'}
                    options={['TLS', 'SSL', 'None']}
                    onChange={(event) => setDraft((prev) => ({ ...prev, smtp: { ...prev.smtp, encryption: event.target.value } }))}
                  />
                </Field>
                <Field label="SMTP Username">
                  <TextInput
                    value={draft.smtp?.username || ''}
                    placeholder="mailer@yourcompany.com"
                    onChange={(event) => setDraft((prev) => ({ ...prev, smtp: { ...prev.smtp, username: event.target.value } }))}
                  />
                </Field>
                <Field label="SMTP Password">
                  <TextInput
                    type="password"
                    value={draft.smtp?.password || ''}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    onChange={(event) => setDraft((prev) => ({ ...prev, smtp: { ...prev.smtp, password: event.target.value } }))}
                  />
                </Field>
                <Field label="From Email">
                  <TextInput
                    type="email"
                    value={draft.smtp?.fromEmail || ''}
                    placeholder="billing@yourcompany.com"
                    onChange={(event) => setDraft((prev) => ({ ...prev, smtp: { ...prev.smtp, fromEmail: event.target.value } }))}
                  />
                </Field>
              </Grid>
            </div>
          )}
          <div className="set-form-actions">
            <button type="button" className="set-btn is-primary" onClick={save}>
              Save Configuration
            </button>
          </div>
        </div>
      </Card>

      <InfoBanner tone="info" title="Need Help?">
        <ul className="set-bullets">
          <li>Laabam Default Email works out of the box — no mail server settings required.</li>
          <li>For Custom SMTP, keep your host, port, username and password ready from your email administrator.</li>
          <li>Syncing Full Content lets Laabam read bills and receipts in your mailbox. You can lower the privacy level anytime.</li>
          <li>Disconnecting a sync stops future syncing; items already linked to customers stay linked.</li>
        </ul>
      </InfoBanner>

      <Modal
        open={syncOpen}
        onClose={() => setSyncOpen(false)}
        title="Sync Calendar & Email"
        size="md"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setSyncOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={connectSync}>
              Connect
            </button>
          </>
        }
      >
        <div className="set-stack">
          <div className="set-field">
            <span className="set-label">What to sync</span>
            <div className="set-toggle-panel">
              <SwitchRow title="Calendar" hint="Events and meetings show against customers and tasks." checked={syncForm.calendar} onChange={(value) => setSyncForm((prev) => ({ ...prev, calendar: value }))} />
              <SwitchRow title="Email" hint="Emails with bills, receipts and enquiries appear in the Mail Box." checked={syncForm.email} onChange={(value) => setSyncForm((prev) => ({ ...prev, email: value }))} />
            </div>
          </div>
          <div className="set-field">
            <span className="set-label">Privacy level</span>
            <RadioCards
              name="privacyLevel"
              cols={1}
              value={syncForm.privacy}
              onChange={(value) => setSyncForm((prev) => ({ ...prev, privacy: value }))}
              options={PRIVACY_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label, badge: opt.badge, hint: opt.hint }))}
            />
          </div>
          <div className="set-field">
            <span className="set-label">Choose provider</span>
            <div className="set-provider-pick">
              {[
                { id: 'google', name: 'Google', hint: 'Calendar + Gmail via Google Sign-In' },
                { id: 'gmail', name: 'Gmail', hint: 'Gmail mailbox only via Google Sign-In' },
              ].map((provider) => (
                <button
                  key={provider.id}
                  type="button"
                  className={`set-provider-card ${syncForm.provider === provider.id ? 'is-selected' : ''}`}
                  onClick={() => setSyncForm((prev) => ({ ...prev, provider: provider.id }))}
                >
                  <span className="set-provider-logo">{provider.name.slice(0, 1)}</span>
                  <strong>{provider.name}</strong>
                  <span>{provider.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </SetPage>
  )
}

/* ============================================================
   II.N Workflow Rules
   ============================================================ */

const TRIGGER_EVENTS = [
  'Invoice created',
  'Invoice paid',
  'Invoice overdue',
  'Quotation accepted',
  'Sales order confirmed',
  'Purchase bill received',
  'Payment received',
  'Customer created',
  'Stock falls below reorder level',
  'Employee onboarded',
]

const CONDITION_OPERATORS = ['equals', 'not equals', 'greater than', 'less than', 'greater or equal', 'less or equal', 'contains', 'is empty', 'is not empty']

const RULE_ACTIONS = [
  'Send email',
  'Send WhatsApp message',
  'Send SMS',
  'Assign to a user',
  'Create a task',
  'Apply a tag',
  'Update a field',
  'Notify the manager',
  'Create a journal entry',
  'Request approval',
]

const EMPTY_RULE = {
  name: '',
  trigger: '',
  conditions: [],
  actions: [{ id: 'act-init', type: '' }],
  active: true,
}

export function WorkflowRules() {
  const { toast } = useSettingsCtx()
  const [rules, setRules] = useSetting('workflowRules', [])
  const [form, setForm] = useState(EMPTY_RULE)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')

  const resetForm = () => {
    setForm({ ...EMPTY_RULE, actions: [{ id: uid('act'), type: '' }] })
    setEditingId(null)
    setError('')
  }

  const setCondition = (id, patch) => setForm((prev) => ({ ...prev, conditions: prev.conditions.map((cond) => (cond.id === id ? { ...cond, ...patch } : cond)) }))
  const addCondition = () => setForm((prev) => ({ ...prev, conditions: [...prev.conditions, { id: uid('cond'), field: '', operator: 'equals', value: '' }] }))
  const removeCondition = (id) => setForm((prev) => ({ ...prev, conditions: prev.conditions.filter((cond) => cond.id !== id) }))

  const setAction = (id, type) => setForm((prev) => ({ ...prev, actions: prev.actions.map((act) => (act.id === id ? { ...act, type } : act)) }))
  const addAction = () => setForm((prev) => ({ ...prev, actions: [...prev.actions, { id: uid('act'), type: '' }] }))
  const removeAction = (id) => setForm((prev) => ({ ...prev, actions: prev.actions.filter((act) => act.id !== id) }))

  const submit = () => {
    if (!form.name.trim()) return setError('Rule Name is required')
    if (!form.trigger) return setError('Trigger Event is required')
    const actions = form.actions.filter((act) => act.type)
    if (actions.length === 0) return setError('Add at least one action')
    const conditions = form.conditions
      .filter((cond) => cond.field.trim())
      .map((cond) => ({ ...cond, field: cond.field.trim(), value: cond.value.trim() }))
    const record = {
      id: editingId || uid('rule'),
      name: form.name.trim(),
      trigger: form.trigger,
      conditions,
      actions,
      active: !!form.active,
      updatedAt: new Date().toISOString(),
    }
    if (editingId) {
      setRules(rules.map((rule) => (rule.id === editingId ? record : rule)))
      toast?.(`${record.name} updated`)
    } else {
      setRules([...rules, record])
      toast?.(`${record.name} rule created`)
    }
    resetForm()
  }

  const editRule = (rule) => {
    setEditingId(rule.id)
    setForm({
      name: rule.name,
      trigger: rule.trigger,
      conditions: (rule.conditions || []).map((cond) => ({ ...cond })),
      actions: rule.actions?.length ? rule.actions.map((act) => ({ ...act })) : [{ id: uid('act'), type: '' }],
      active: !!rule.active,
    })
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const removeRule = (id) => {
    setRules(rules.filter((rule) => rule.id !== id))
    if (editingId === id) resetForm()
    toast?.('Workflow rule deleted')
  }

  const toggleRule = (id, value) => {
    setRules(rules.map((rule) => (rule.id === id ? { ...rule, active: value } : rule)))
  }

  return (
    <SetPage
      title="Workflow Rules"
      subtitle="Automate routine follow-ups — when something happens, check a few conditions and act automatically."
    >
      <Card title={editingId ? 'Edit Rule' : 'Rule Configuration'} subtitle="Build a rule that runs every time the trigger event occurs.">
        <div className="set-stack">
          <Grid cols={2}>
            <Field label="Rule Name" required>
              <TextInput
                value={form.name}
                placeholder="e.g. Thank big customers for paying"
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                  setError('')
                }}
              />
            </Field>
            <Field label="Trigger Event" required>
              <SelectInput
                value={form.trigger}
                placeholder="Select when this rule runs..."
                options={TRIGGER_EVENTS}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, trigger: event.target.value }))
                  setError('')
                }}
              />
            </Field>
          </Grid>

          <div className="set-rule-block">
            <div className="set-rule-head">
              <div>
                <strong>Conditions (optional)</strong>
                <span className="set-hint">Run the actions only when all conditions match. Leave empty to always run.</span>
              </div>
              <button type="button" className="set-link" onClick={addCondition}>
                <PlusIcon size={14} /> Add Condition
              </button>
            </div>
            {form.conditions.length === 0 && <span className="set-hint">No conditions — this rule runs on every trigger.</span>}
            {form.conditions.map((cond) => (
              <div key={cond.id} className="set-rule-row">
                <TextInput value={cond.field} placeholder="Field (e.g. total_amount)" aria-label="Condition field" onChange={(event) => setCondition(cond.id, { field: event.target.value })} />
                <SelectInput value={cond.operator} options={CONDITION_OPERATORS} aria-label="Condition operator" onChange={(event) => setCondition(cond.id, { operator: event.target.value })} />
                <TextInput value={cond.value} placeholder="Value (e.g. 10000)" aria-label="Condition value" onChange={(event) => setCondition(cond.id, { value: event.target.value })} />
                <button type="button" className="set-link is-danger" onClick={() => removeCondition(cond.id)}>
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="set-rule-block">
            <div className="set-rule-head">
              <div>
                <strong>*Actions (required)</strong>
                <span className="set-hint">What Laabam should do when the trigger fires and conditions match.</span>
              </div>
              <button type="button" className="set-link" onClick={addAction}>
                <PlusIcon size={14} /> Add Action
              </button>
            </div>
            {form.actions.map((act, index) => (
              <div key={act.id} className="set-rule-row is-action">
                <span className="set-option-num">{index + 1}.</span>
                <SelectInput
                  value={act.type}
                  placeholder="Select action..."
                  options={RULE_ACTIONS}
                  aria-label={`Action ${index + 1}`}
                  onChange={(event) => setAction(act.id, event.target.value)}
                />
                <button type="button" className="set-link is-danger" onClick={() => removeAction(act.id)} disabled={form.actions.length === 1 && !act.type}>
                  Remove
                </button>
              </div>
            ))}
          </div>

          <Checkbox checked={form.active} onChange={(value) => setForm((prev) => ({ ...prev, active: value }))} label="Rule is active" />
          {error && <span className="set-hint is-error">{error}</span>}

          <div className="set-form-actions">
            <button type="button" className="set-btn is-ghost" onClick={resetForm}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={submit}>
              {editingId ? 'Save Changes' : 'Create Rule'}
            </button>
          </div>
        </div>
      </Card>

      <Card title={`Saved Rules (${rules.length})`} subtitle="Rules that run automatically in the background." pad={false}>
        {rules.length === 0 ? (
          <EmptyState icon={<SparkIcon size={22} />} title="No workflow rules yet" text="Create a rule above to automate follow-ups, notifications and approvals." />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Rule Name</th>
                  <th>Trigger</th>
                  <th>Conditions</th>
                  <th>Actions</th>
                  <th>Status</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule) => (
                  <tr key={rule.id}>
                    <td>
                      <div className="set-cell-main">{rule.name}</div>
                    </td>
                    <td>
                      <Badge tone="cyan">{rule.trigger}</Badge>
                    </td>
                    <td>{rule.conditions.length === 0 ? <span className="set-dash">Always</span> : `${rule.conditions.length} condition${rule.conditions.length === 1 ? '' : 's'}`}</td>
                    <td>
                      <div className="set-chip-row">
                        {rule.actions.map((act) => (
                          <span key={act.id} className="set-chip">
                            {act.type}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="set-status-toggle">
                        <Toggle checked={!!rule.active} onChange={(value) => toggleRule(rule.id, value)} label={`Toggle ${rule.name}`} />
                        <Badge tone={rule.active ? 'green' : 'neutral'}>{rule.active ? 'Active' : 'Paused'}</Badge>
                      </div>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <button type="button" className="set-link" onClick={() => editRule(rule)}>
                          Edit
                        </button>
                        <button type="button" className="set-link is-danger" onClick={() => removeRule(rule.id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </SetPage>
  )
}

