import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Badge,
  Card,
  Checkbox,
  DrawIcon,
  EmptyState,
  Field,
  Grid,
  IconButton,
  LeftIcon,
  Modal,
  NumberInput,
  RadioCards,
  RichText,
  SelectInput,
  SetPage,
  SparkIcon,
  StarButton,
  SwitchRow,
  TextInput,
  Toggle,
  TypeIcon,
  UploadIcon,
  TrashIcon,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import { EditIcon, PlusIcon, RefreshIcon } from '../icons.jsx'

/* ============================================================
   Tab: Invoice Numbering
   ============================================================ */

const NUMBERING_DOCS = [
  { key: 'invoice', label: 'Invoice', prefix: 'INV' },
  { key: 'quotation', label: 'Quotation', prefix: 'QUO' },
  { key: 'estimate', label: 'Estimate', prefix: 'EST' },
  { key: 'proforma_invoice', label: 'Proforma Invoice', prefix: 'PI' },
  { key: 'credit_note', label: 'Credit Note', prefix: 'CN' },
  { key: 'debit_note', label: 'Debit Note', prefix: 'DN' },
  { key: 'receipt', label: 'Receipt', prefix: 'RCPT' },
  { key: 'payment_voucher', label: 'Payment Voucher', prefix: 'PV' },
  { key: 'delivery_challan', label: 'Delivery Challan', prefix: 'DC' },
  { key: 'purchase_order', label: 'Purchase Order', prefix: 'PO' },
  { key: 'sales_order', label: 'Sales Order', prefix: 'SO' },
  { key: 'purchase_requisition', label: 'Purchase Requisition', prefix: 'PR' },
  { key: 'delivery_order', label: 'Delivery Order', prefix: 'DO' },
  { key: 'job_card', label: 'Job Card', prefix: 'JC' },
  { key: 'request_for_quotation', label: 'Request for Quotation', prefix: 'RFQ' },
  { key: 'vendor_quotation', label: 'Vendor Quotation', prefix: 'VQ' },
  { key: 'goods_received_note', label: 'Goods Received Note', prefix: 'GRN' },
  { key: 'purchase_return', label: 'Purchase Return', prefix: 'PRN' },
  { key: 'service_job_card', label: 'Service Job Card', prefix: 'SJC' },
  { key: 'warranty_claim', label: 'Warranty Claim', prefix: 'WC' },
]

const DEFAULT_PATTERN = '{PREFIX}/{FY}/{NUM:5}'
const RESET_FREQUENCIES = [
  { value: 'never', label: 'Never' },
  { value: 'yearly', label: 'Yearly (1 April)' },
  { value: 'half_yearly', label: 'Half-yearly' },
  { value: 'monthly', label: 'Monthly' },
]

function defaultDocConfig(doc) {
  return {
    prefix: doc.prefix,
    suffix: '',
    pattern: DEFAULT_PATTERN,
    start: 1,
    current: 1,
    reset: 'yearly',
    manual: false,
  }
}

function defaultNumbering() {
  const docs = {}
  NUMBERING_DOCS.forEach((doc) => {
    docs[doc.key] = defaultDocConfig(doc)
  })
  return { docs }
}

function formatDocNumber(pattern, config, date = new Date()) {
  const fyStart = date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1
  const fy = `${fyStart}-${String((fyStart + 1) % 100).padStart(2, '0')}`
  const map = {
    PREFIX: config.prefix || '',
    SUFFIX: config.suffix || '',
    FY: fy,
    YYYY: String(date.getFullYear()),
    YY: String(date.getFullYear()).slice(-2),
    MM: String(date.getMonth() + 1).padStart(2, '0'),
  }
  let out = (pattern || '').replace(/\{(PREFIX|SUFFIX|FY|YYYY|YY|MM)\}/g, (_, key) => map[key] ?? '')
  out = out.replace(/\{NUM(?::(\d+))?\}/g, (_, pad) => String(config.current ?? 1).padStart(Number(pad) || 1, '0'))
  if (!(pattern || '').includes('{NUM')) out = `${out}${out ? ' ' : ''}${config.current ?? 1}`.trim()
  return out.replace(/\/{2,}/g, '/').replace(/^\/+|\/+$/g, '') || String(config.current ?? 1)
}

function NumberingTab() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('invoiceNumbering', defaultNumbering)
  const [series, setSeries] = useSetting('invoiceSeries', [])
  const [configKey, setConfigKey] = useState(null)
  const [form, setForm] = useState(null)
  const [seriesOpen, setSeriesOpen] = useState(false)
  const [seriesForm, setSeriesForm] = useState({
    name: '',
    prefix: '',
    suffix: '',
    pattern: DEFAULT_PATTERN,
    start: 1,
    reset: 'yearly',
    printWith: 'Invoice',
  })

  const docsState = useMemo(() => {
    const out = {}
    NUMBERING_DOCS.forEach((doc) => {
      out[doc.key] = { ...defaultDocConfig(doc), ...(saved?.docs?.[doc.key] || {}) }
    })
    return out
  }, [saved])

  const openConfig = (key) => {
    setConfigKey(key)
    setForm({ ...docsState[key] })
  }

  const saveConfig = () => {
    if (!configKey || !form) return
    if (!form.prefix.trim()) return toast?.('Prefix is required')
    if (!form.pattern.trim()) return toast?.('Number Format Pattern is required')
    if (!/\{NUM(?::\d+)?\}/.test(form.pattern)) return toast?.('Pattern must include {NUM} — for example {NUM:5}')
    if (Number(form.start) < 1) return toast?.('Start Number must be at least 1')
    const next = {
      ...docsState,
      [configKey]: {
        ...form,
        prefix: form.prefix.trim(),
        suffix: (form.suffix || '').trim(),
        pattern: form.pattern.trim(),
        start: Number(form.start) || 1,
        current: Number(form.current) || Number(form.start) || 1,
      },
    }
    setSaved({ docs: next })
    setConfigKey(null)
    toast?.(`${NUMBERING_DOCS.find((doc) => doc.key === configKey)?.label} numbering saved`)
  }

  const createSeries = () => {
    if (!seriesForm.name.trim()) return toast?.('Series name is required')
    if (!seriesForm.prefix.trim()) return toast?.('Series prefix is required')
    if (!/\{NUM/.test(seriesForm.pattern)) return toast?.('Number pattern must include {NUM:5}')
    const record = {
      ...seriesForm,
      id: uid('series'),
      name: seriesForm.name.trim(),
      prefix: seriesForm.prefix.trim(),
      suffix: (seriesForm.suffix || '').trim(),
      start: Number(seriesForm.start) || 1,
      current: Number(seriesForm.start) || 1,
    }
    setSeries([...series, record])
    setSeriesOpen(false)
    setSeriesForm({ name: '', prefix: '', suffix: '', pattern: DEFAULT_PATTERN, start: 1, reset: 'yearly', printWith: 'Invoice' })
    toast?.(`${record.name} series created`)
  }

  if (configKey && form) {
    const doc = NUMBERING_DOCS.find((item) => item.key === configKey)
    const preview = formatDocNumber(form.pattern, { ...form, current: Number(form.current) || 1 })
    return (
      <div className="set-stack">
        <div className="set-subview-head">
          <button type="button" className="set-btn is-ghost is-sm" onClick={() => setConfigKey(null)}>
            <LeftIcon size={14} /> Back to List
          </button>
          <div>
            <h3>{doc?.label} Numbering</h3>
            <p>Control how {doc?.label.toLowerCase()} numbers are generated.</p>
          </div>
        </div>

        <Card title="Next Invoice Number Preview (Live)" tone="cyan">
          <div className="set-number-preview">
            <span className="set-number-badge">{preview}</span>
            <span className="set-hint">This is the next number that will be used for a new {doc?.label.toLowerCase()}.</span>
          </div>
        </Card>

        <Card title="Document Number Configuration">
          <div className="set-stack">
            <Grid cols={2}>
              <Field label="Prefix" required>
                <TextInput value={form.prefix} mono placeholder="INV" onChange={(event) => setForm((prev) => ({ ...prev, prefix: event.target.value.toUpperCase() }))} />
              </Field>
              <Field label="Suffix (Optional)">
                <TextInput value={form.suffix} mono placeholder="e.g. A" onChange={(event) => setForm((prev) => ({ ...prev, suffix: event.target.value.toUpperCase() }))} />
              </Field>
              <Field
                label="Number Format Pattern"
                required
                hint="Use {PREFIX}, {SUFFIX}, {FY}, {YYYY}, {YY}, {MM} and {NUM:5} for a zero-padded running number."
              >
                <TextInput value={form.pattern} mono placeholder="{PREFIX}/{FY}/{NUM:5}" onChange={(event) => setForm((prev) => ({ ...prev, pattern: event.target.value }))} />
              </Field>
              <Field label="Start Number" required>
                <NumberInput min="1" value={form.start} onChange={(event) => setForm((prev) => ({ ...prev, start: Number(event.target.value) }))} />
              </Field>
              <Field label="Current Number" hint="Use Reset to start again from the Start Number.">
                <div className="set-inline-row">
                  <TextInput value={form.current} readOnly mono aria-label="Current number" />
                  <button
                    type="button"
                    className="set-btn is-ghost is-sm"
                    onClick={() => setForm((prev) => ({ ...prev, current: Number(prev.start) || 1 }))}
                  >
                    <RefreshIcon size={14} /> Reset
                  </button>
                </div>
              </Field>
              <Field label="Reset Frequency">
                <SelectInput value={form.reset} options={RESET_FREQUENCIES} onChange={(event) => setForm((prev) => ({ ...prev, reset: event.target.value }))} />
              </Field>
            </Grid>
            <div className="set-toggle-panel">
              <SwitchRow
                title="Allow Manual Number Entry"
                hint="Let users type a different document number when creating a document."
                checked={form.manual}
                onChange={(value) => setForm((prev) => ({ ...prev, manual: value }))}
              />
            </div>
            <div className="set-form-actions">
              <button type="button" className="set-btn is-ghost" onClick={() => setConfigKey(null)}>
                Cancel
              </button>
              <button type="button" className="set-btn is-primary" onClick={saveConfig}>
                Save Invoice Settings
              </button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="set-stack">
      <Card title="Document Number Configuration" subtitle="Number series for every sales and purchase document." pad={false}>
        <div className="set-table-wrap">
          <table className="set-table">
            <thead>
              <tr>
                <th>Document Type</th>
                <th>Prefix</th>
                <th>Current Number</th>
                <th>Preview</th>
                <th className="is-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {NUMBERING_DOCS.map((doc) => {
                const config = docsState[doc.key]
                return (
                  <tr key={doc.key}>
                    <td>
                      <div className="set-cell-main">{doc.label}</div>
                      <div className="set-cell-sub is-mono">{doc.key}</div>
                    </td>
                    <td>
                      <span className="set-mono">{config.prefix}</span>
                    </td>
                    <td>{config.current}</td>
                    <td>
                      <Badge tone="cyan">{formatDocNumber(config.pattern, config)}</Badge>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <button type="button" className="set-btn is-soft is-sm" onClick={() => openConfig(doc.key)}>
                          Configure
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="Invoice Series"
        subtitle="Run parallel number series — for example one per branch, customer type or financial year."
        actions={
          <button type="button" className="set-btn is-soft" onClick={() => setSeriesOpen(true)}>
            <PlusIcon size={15} /> Add series
          </button>
        }
        pad={false}
      >
        {series.length === 0 ? (
          <EmptyState
            icon={<SparkIcon size={22} />}
            title="No extra invoice series"
            text="Documents use the default numbering above. Add a series when you need a separate run of numbers."
            action={
              <button type="button" className="set-btn is-primary" onClick={() => setSeriesOpen(true)}>
                <PlusIcon size={15} /> Add Invoice Series
              </button>
            }
          />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Series</th>
                  <th>Prefix / Suffix</th>
                  <th>Next Number</th>
                  <th>Reset</th>
                  <th>Print with</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {series.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="set-cell-main">{item.name}</div>
                    </td>
                    <td>
                      <span className="set-mono">
                        {item.prefix}
                        {item.suffix ? ` / ${item.suffix}` : ''}
                      </span>
                    </td>
                    <td>
                      <Badge tone="cyan">{formatDocNumber(item.pattern, item)}</Badge>
                    </td>
                    <td>{RESET_FREQUENCIES.find((freq) => freq.value === item.reset)?.label || item.reset}</td>
                    <td>{item.printWith}</td>
                    <td>
                      <div className="set-row-actions is-end">
                        <IconButton label={`Delete ${item.name}`} tone="danger" onClick={() => setSeries(series.filter((row) => row.id !== item.id))}>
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
        open={seriesOpen}
        onClose={() => setSeriesOpen(false)}
        title="Add Invoice Series"
        size="md"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setSeriesOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={createSeries}>
              Create series
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Field label="Name" required>
            <TextInput value={seriesForm.name} placeholder="e.g. Chennai Branch" onChange={(event) => setSeriesForm((prev) => ({ ...prev, name: event.target.value }))} />
          </Field>
          <Grid cols={2}>
            <Field label="Prefix" required>
              <TextInput value={seriesForm.prefix} mono placeholder="e.g. CHN-INV" onChange={(event) => setSeriesForm((prev) => ({ ...prev, prefix: event.target.value.toUpperCase() }))} />
            </Field>
            <Field label="Suffix">
              <TextInput value={seriesForm.suffix} mono placeholder="Optional" onChange={(event) => setSeriesForm((prev) => ({ ...prev, suffix: event.target.value.toUpperCase() }))} />
            </Field>
            <Field label="Number pattern" required hint="{PREFIX}, {FY}, {NUM:5} are supported.">
              <TextInput value={seriesForm.pattern} mono onChange={(event) => setSeriesForm((prev) => ({ ...prev, pattern: event.target.value }))} />
            </Field>
            <Field label="Start at">
              <NumberInput min="1" value={seriesForm.start} onChange={(event) => setSeriesForm((prev) => ({ ...prev, start: Number(event.target.value) }))} />
            </Field>
            <Field label="Reset">
              <SelectInput value={seriesForm.reset} options={RESET_FREQUENCIES} onChange={(event) => setSeriesForm((prev) => ({ ...prev, reset: event.target.value }))} />
            </Field>
            <Field label="Print with">
              <SelectInput
                value={seriesForm.printWith}
                options={NUMBERING_DOCS.map((doc) => doc.label)}
                onChange={(event) => setSeriesForm((prev) => ({ ...prev, printWith: event.target.value }))}
              />
            </Field>
          </Grid>
          <div className="set-series-meta">
            <div>
              <span className="set-label">Preview</span>
              <Badge tone="cyan">{formatDocNumber(seriesForm.pattern, { ...seriesForm, current: Number(seriesForm.start) || 1 })}</Badge>
            </div>
            <div className="set-char-capacity">
              <span className="set-label">Character capacity</span>
              <span className="set-mono">
                {formatDocNumber(seriesForm.pattern, { ...seriesForm, current: Number(seriesForm.start) || 1 }).length} / 30 characters
              </span>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* ============================================================
   Tab: Invoice Settings
   ============================================================ */

const WORKFLOW_TOGGLES = [
  ['autoNumbering', 'Auto Numbering', 'Number documents automatically from the configured series.', true],
  ['restrictEditing', 'Restrict Editing After Save', 'Once a document is saved it can no longer be edited.', false],
  ['lockInvoices', 'Lock Invoices Once Sent', 'Lock an invoice as soon as it is emailed or shared.', false],
  ['einvoicing', 'E-Invoicing (IRN)', 'Generate an Invoice Reference Number with IRP for B2B invoices.', false],
  ['ewayBill', 'E-Way Bill', 'Create and attach e-way bills for goods in transit.', false],
  ['qrCode', 'Show QR Code on Invoices', 'Print a UPI payment QR code on every invoice.', true],
  ['stockValidation', 'Validate Stock Before Saving', 'Warn when an item has less stock than the quantity billed.', true],
  ['creditLimit', 'Enforce Credit Limit', 'Stop invoicing customers beyond their credit limit.', false],
  ['allowDiscount', 'Allow Discount on Invoices', 'Let users apply item and invoice level discounts.', true],
  ['allowRoundOff', 'Allow Round Off', 'Round the invoice total to the nearest rupee.', true],
  ['rateChange', 'Allow Rate Change on Locked Invoices', 'Let permitted users edit rates when rates are locked.', false],
  ['convertQuotation', 'Allow Converting Quotation to Invoice', 'One-click conversion of quotations and orders into invoices.', true],
  ['emailInvoice', 'Send Invoice by Email', 'Email invoices to customers directly from Laabam.', true],
  ['whatsappInvoice', 'Send Invoice on WhatsApp', 'Share invoices on WhatsApp from the invoice screen.', true],
  ['autoReceipt', 'Auto Email Payment Receipt', 'Email a receipt whenever a customer payment is recorded.', true],
  ['approval', 'Require Approval Before Posting', 'Invoices must be approved before they post to the ledger.', false],
  ['backdated', 'Allow Backdated Invoices', 'Allow invoice dates earlier than today.', true],
  ['futureDated', 'Allow Future Dated Invoices', 'Allow invoice dates later than today.', false],
  ['recurring', 'Enable Recurring Invoices', 'Create invoices automatically on a schedule.', false],
  ['showPaymentTerms', 'Show Payment Terms on Invoice', 'Print the payment terms selected on the invoice.', true],
  ['showBankDetails', 'Show Bank Details on Invoice', 'Print your bank account details for payments.', true],
  ['showSignature', 'Show Signature on Invoice', 'Print the authorised signature on invoices.', true],
  ['showHsnSummary', 'Show HSN Summary', 'Print an HSN/SAC wise tax summary below the invoice.', true],
  ['partialPayments', 'Allow Partial Payments', 'Accept part payments and track the balance due.', true],
]

const INVOICE_COLUMNS = [
  'HSN / SAC', 'Quantity', 'Rate', 'Discount', 'Tax', 'Item Description', 'Unit', 'Batch', 'Expiry Date',
  'MRP', 'Warehouse', 'Salesperson', 'Project', 'Delivery Date', 'Vehicle Number', 'Terms & Conditions',
]

const SALES_ORDER_COLUMNS = [
  'Item Description', 'HSN / SAC', 'Quantity', 'Rate', 'Discount', 'Tax', 'Expected Delivery Date', 'Warehouse',
]

const PURCHASE_COLUMNS = [
  'Item Description', 'HSN / SAC', 'Quantity', 'Rate', 'Discount', 'Tax', 'Unit', 'Batch', 'Expiry Date',
  'MRP', 'Warehouse', 'Vendor Code', 'Purchase Ledger', 'Delivery Date', 'Vehicle Number', 'Terms & Conditions',
]

function buildDefaults(columns, off = []) {
  const out = {}
  columns.forEach((col) => {
    out[col] = !off.includes(col)
  })
  return out
}

const INVOICE_SETTINGS_SEED = {
  workflow: Object.fromEntries(WORKFLOW_TOGGLES.map(([key, , , def]) => [key, def])),
  invoiceColumns: buildDefaults(INVOICE_COLUMNS, ['Batch', 'Expiry Date', 'MRP', 'Project', 'Vehicle Number']),
  salesOrderColumns: buildDefaults(SALES_ORDER_COLUMNS),
  purchaseColumns: buildDefaults(PURCHASE_COLUMNS, ['Batch', 'Expiry Date', 'MRP', 'Vendor Code', 'Vehicle Number']),
  taxPriceMode: 'exclusive',
  interStateMode: 'auto',
  defaultDiscount: 'before_tax',
  copyLabels: { original: true, duplicate: true, triplicate: false, office: false },
  defaultPaymentTerms: 'NET 30',
  defaultCurrency: 'INR',
  defaultTaxRate: 'GST 18%',
  applyDefaultTax: true,
  showBankDetails: true,
  showSignatory: true,
  numberingFormat: 'prefix_fy_number',
  zeroPad: true,
  separateFySeries: true,
}

function ColumnToggleGrid({ columns, values, onChange }) {
  return (
    <div className="set-col-grid">
      {columns.map((col) => (
        <div key={col} className={`set-col-row ${values[col] ? 'is-on' : ''}`}>
          <span>{col}</span>
          <Toggle checked={!!values[col]} onChange={(value) => onChange({ ...values, [col]: value })} label={col} />
        </div>
      ))}
    </div>
  )
}

function InvoiceSettingsTab() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('invoiceSettings', INVOICE_SETTINGS_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => ({ ...INVOICE_SETTINGS_SEED, ...saved }))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft({ ...INVOICE_SETTINGS_SEED, ...saved })
  }

  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))

  const save = () => {
    setSaved(draft)
    toast?.('Invoice settings saved')
  }

  return (
    <div className="set-stack">
      <Card title="Document Workflow & Rules" subtitle="Behaviour rules applied while creating and posting invoices.">
        <div className="set-toggle-grid">
          {WORKFLOW_TOGGLES.map(([key, label, hint]) => (
            <div key={key} className="set-toggle-cell">
              <SwitchRow title={label} hint={hint} checked={!!draft.workflow?.[key]} onChange={(value) => set('workflow', { ...draft.workflow, [key]: value })} />
            </div>
          ))}
        </div>
      </Card>

      <Card title="Column & Field Visibility" subtitle="Choose which columns appear on invoice, sales order and purchase screens and printouts.">
        <div className="set-stack">
          <div>
            <div className="set-subhead">Invoice / Document Columns</div>
            <ColumnToggleGrid columns={INVOICE_COLUMNS} values={draft.invoiceColumns || {}} onChange={(value) => set('invoiceColumns', value)} />
          </div>
          <div>
            <div className="set-subhead">Sales Order Columns</div>
            <ColumnToggleGrid columns={SALES_ORDER_COLUMNS} values={draft.salesOrderColumns || {}} onChange={(value) => set('salesOrderColumns', value)} />
          </div>
          <div>
            <div className="set-subhead">Purchase Document Columns</div>
            <ColumnToggleGrid columns={PURCHASE_COLUMNS} values={draft.purchaseColumns || {}} onChange={(value) => set('purchaseColumns', value)} />
          </div>
        </div>
      </Card>

      <Card title="Tax & Pricing Defaults" subtitle="Pre-filled values for new documents and items.">
        <div className="set-stack">
          <div className="set-field">
            <span className="set-label">Default Tax Mode</span>
            <div className="set-two-col">
              <div>
                <span className="set-subhead">Prices on documents</span>
                <RadioCards
                  name="taxPriceMode"
                  cols={1}
                  value={draft.taxPriceMode}
                  onChange={(value) => set('taxPriceMode', value)}
                  options={[
                    { value: 'exclusive', label: 'Tax Exclusive', hint: 'Item prices exclude GST; tax is added on top.' },
                    { value: 'inclusive', label: 'Tax Inclusive', hint: 'Item prices already include GST.' },
                    { value: 'exempt', label: 'Tax Exempt', hint: 'No tax is calculated by default.' },
                  ]}
                />
              </div>
              <div>
                <span className="set-subhead">Inter-state supply</span>
                <RadioCards
                  name="interStateMode"
                  cols={1}
                  value={draft.interStateMode}
                  onChange={(value) => set('interStateMode', value)}
                  options={[
                    { value: 'auto', label: 'Auto-detect from place of supply', hint: 'IGST for other states, CGST + SGST within the state.' },
                    { value: 'igst', label: 'Always IGST', hint: 'Treat every supply as inter-state.' },
                    { value: 'cgst_sgst', label: 'Always CGST + SGST', hint: 'Treat every supply as intra-state.' },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="set-field">
            <span className="set-label">Default Discount</span>
            <RadioCards
              name="defaultDiscount"
              cols={3}
              value={draft.defaultDiscount}
              onChange={(value) => set('defaultDiscount', value)}
              options={[
                { value: 'before_tax', label: 'Discount before tax', hint: 'GST is calculated on the discounted price.' },
                { value: 'after_tax', label: 'Discount after tax', hint: 'GST is calculated first, then the discount is applied.' },
                { value: 'none', label: 'No default discount', hint: 'Start every document without a discount.' },
              ]}
            />
          </div>

          <div className="set-field">
            <span className="set-label">Document Copy Labels</span>
            <div className="set-inline-checks">
              {[
                ['original', 'Original'],
                ['duplicate', 'Duplicate'],
                ['triplicate', 'Triplicate'],
                ['office', 'Office Copy'],
              ].map(([key, label]) => (
                <Checkbox
                  key={key}
                  checked={!!draft.copyLabels?.[key]}
                  onChange={(value) => set('copyLabels', { ...draft.copyLabels, [key]: value })}
                  label={label}
                />
              ))}
            </div>
          </div>

          <Grid cols={3}>
            <Field label="Default Payment Terms">
              <SelectInput
                value={draft.defaultPaymentTerms}
                options={['Advance Payment', 'Immediately Due', 'COD', 'NET 7', 'NET 14', 'NET 30', 'NET 45', 'NET 60', 'End of Month']}
                onChange={(event) => set('defaultPaymentTerms', event.target.value)}
              />
            </Field>
            <Field label="Default Currency">
              <SelectInput
                value={draft.defaultCurrency}
                options={[
                  { value: 'INR', label: 'INR - Indian Rupee (₹)' },
                  { value: 'USD', label: 'USD - US Dollar ($)' },
                  { value: 'EUR', label: 'EUR - Euro (€)' },
                  { value: 'GBP', label: 'GBP - British Pound (£)' },
                ]}
                onChange={(event) => set('defaultCurrency', event.target.value)}
              />
            </Field>
            <Field label="Default Tax Rate">
              <SelectInput
                value={draft.defaultTaxRate}
                options={['GST 0%', 'GST 5%', 'GST 12%', 'GST 18%', 'GST 28%', 'Exempt']}
                onChange={(event) => set('defaultTaxRate', event.target.value)}
              />
            </Field>
          </Grid>
          <Checkbox
            checked={!!draft.applyDefaultTax}
            onChange={(value) => set('applyDefaultTax', value)}
            label="Apply the default tax rate automatically when a new item is added to a document"
          />

          <div className="set-subhead">Bank Details & Signatory</div>
          <div className="set-toggle-panel">
            <SwitchRow
              title="Show bank details on invoices"
              hint="Prints your primary bank name, account number and IFSC below the invoice."
              checked={!!draft.showBankDetails}
              onChange={(value) => set('showBankDetails', value)}
            />
            <SwitchRow
              title="Show authorised signatory on invoices"
              hint="Prints the default signature and the signatory's name on invoices."
              checked={!!draft.showSignatory}
              onChange={(value) => set('showSignatory', value)}
            />
          </div>

          <div className="set-field">
            <span className="set-label">Invoice Numbering Format</span>
            <RadioCards
              name="numberingFormat"
              cols={3}
              value={draft.numberingFormat}
              onChange={(value) => set('numberingFormat', value)}
              options={[
                { value: 'prefix_fy_number', label: 'Prefix / Financial Year / Number', hint: 'e.g. INV/2026-27/00001' },
                { value: 'prefix_number', label: 'Prefix / Number', hint: 'e.g. INV/00001' },
                { value: 'number_only', label: 'Number only', hint: 'e.g. 00001' },
              ]}
            />
            <div className="set-inline-checks">
              <Checkbox checked={!!draft.zeroPad} onChange={(value) => set('zeroPad', value)} label="Zero-pad the running number to 5 digits" />
              <Checkbox
                checked={!!draft.separateFySeries}
                onChange={(value) => set('separateFySeries', value)}
                label="Use a separate series for each financial year"
              />
            </div>
          </div>
        </div>
      </Card>

      <div className="set-form-actions">
        <button type="button" className="set-btn is-primary" onClick={save}>
          Save Invoice Settings
        </button>
      </div>
    </div>
  )
}

/* ============================================================
   Tab: Signatures
   ============================================================ */

const SIGNATURE_SEED = { printOnChallans: false }

function SignaturePad({ value, onChange }) {
  const canvasRef = useRef(null)
  const drawing = useRef(false)
  const last = useRef(null)
  const [dirty, setDirty] = useState(!!value)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = window.devicePixelRatio || 1
    canvas.width = 520 * ratio
    canvas.height = 160 * ratio
    const ctx = canvas.getContext('2d')
    ctx.scale(ratio, ratio)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 520, 160)
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#0f172a'
    if (value) {
      const img = new Image()
      img.onload = () => ctx.drawImage(img, 0, 0, 520, 160)
      img.src = value
    }
  }, [value])

  const pos = (event) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return { x: ((event.clientX - rect.left) / rect.width) * 520, y: ((event.clientY - rect.top) / rect.height) * 160 }
  }

  const start = (event) => {
    event.preventDefault()
    drawing.current = true
    last.current = pos(event)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const move = (event) => {
    if (!drawing.current) return
    const next = pos(event)
    const ctx = canvasRef.current.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(last.current.x, last.current.y)
    ctx.lineTo(next.x, next.y)
    ctx.stroke()
    last.current = next
    setDirty(true)
  }

  const end = () => {
    if (!drawing.current) return
    drawing.current = false
    onChange(canvasRef.current.toDataURL('image/png'))
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 520, 160)
    setDirty(false)
    onChange('')
  }

  return (
    <div className="set-signature-pad">
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: 160, touchAction: 'none' }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
        aria-label="Draw your signature"
      />
      <div className="set-signature-pad-foot">
        <span className="set-hint">{dirty ? 'Looks good — clear and redraw if needed.' : 'Draw your signature above using a mouse, finger or stylus.'}</span>
        <button type="button" className="set-btn is-ghost is-sm" onClick={clear}>
          Clear Signature
        </button>
      </div>
    </div>
  )
}

function SignaturesTab() {
  const { toast } = useSettingsCtx()
  const [signatures, setSignatures] = useSetting('signatures', [])
  const [config, setConfig] = useSetting('signatureSettings', SIGNATURE_SEED)
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [method, setMethod] = useState('draw')
  const [drawn, setDrawn] = useState('')
  const [typed, setTyped] = useState('')
  const [uploaded, setUploaded] = useState('')
  const [uploadName, setUploadName] = useState('')
  const [isDefault, setIsDefault] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  const openModal = () => {
    setName('')
    setMethod('draw')
    setDrawn('')
    setTyped('')
    setUploaded('')
    setUploadName('')
    setIsDefault(signatures.length === 0)
    setError('')
    setModalOpen(true)
  }

  const uploadFile = (file) => {
    if (!file) return
    if (file.size > 512 * 1024) {
      toast?.('Signature image must be 512KB or smaller')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setUploaded(String(reader.result))
      setUploadName(file.name)
    }
    reader.readAsDataURL(file)
  }

  const submit = () => {
    if (!name.trim()) {
      setError('Signature Name is required')
      return
    }
    let image = ''
    if (method === 'draw') image = drawn
    else if (method === 'type') {
      const text = typed.trim()
      if (text) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="140"><rect width="100%" height="100%" fill="#ffffff"/><text x="260" y="88" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="58" fill="#0f172a">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text></svg>`
        image = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
      }
    } else image = uploaded
    if (!image) {
      setError(method === 'draw' ? 'Draw your signature first' : method === 'type' ? 'Type your name to create the signature' : 'Upload a signature image')
      return
    }
    const record = {
      id: uid('sig'),
      name: name.trim(),
      method,
      image,
      text: method === 'type' ? typed.trim() : '',
      isDefault: isDefault || signatures.length === 0,
    }
    let next = [...signatures, record]
    if (record.isDefault) next = next.map((sig) => ({ ...sig, isDefault: sig.id === record.id }))
    setSignatures(next)
    setModalOpen(false)
    toast?.(`${record.name} signature added`)
  }

  const makeDefault = (id) => {
    setSignatures(signatures.map((sig) => ({ ...sig, isDefault: sig.id === id })))
    toast?.('Default signature updated')
  }

  const remove = (id) => {
    const next = signatures.filter((sig) => sig.id !== id)
    if (next.length > 0 && !next.some((sig) => sig.isDefault)) next[0] = { ...next[0], isDefault: true }
    setSignatures(next)
    toast?.('Signature removed')
  }

  return (
    <div className="set-stack">
      <Card
        title="Signatures"
        subtitle="Signatures printed on invoices, quotations and other documents."
        actions={
          <button type="button" className="set-btn is-primary" onClick={openModal}>
            <PlusIcon size={15} /> Add New Signature
          </button>
        }
      >
        <div className="set-toggle-panel">
          <SwitchRow
            title="Print the default signature on delivery challans"
            hint="When on, delivery challans carry the default signature even though they are not tax invoices."
            checked={!!config.printOnChallans}
            onChange={(value) => {
              setConfig({ ...SIGNATURE_SEED, ...config, printOnChallans: value })
              toast?.(`Delivery challan signature ${value ? 'turned on' : 'turned off'}`)
            }}
          />
        </div>
      </Card>

      <Card pad={false}>
        <div className="set-table-wrap">
          <table className="set-table set-sig-table">
            <thead>
              <tr>
                <th>Set as Default</th>
                <th>Signature Name</th>
                <th>Image</th>
                <th className="is-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {signatures.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <EmptyState
                      icon={<EditIcon size={22} />}
                      title="No signatures yet"
                      text="Add a signature to print an authorised signatory on your invoices."
                      action={
                        <button type="button" className="set-btn is-primary" onClick={openModal}>
                          <PlusIcon size={15} /> Add New Signature
                        </button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                signatures.map((sig) => (
                  <tr key={sig.id}>
                    <td>
                      <StarButton active={sig.isDefault} onClick={() => makeDefault(sig.id)} label="Set as default signature" />
                    </td>
                    <td>
                      <div className="set-cell-main">{sig.name}</div>
                      <div className="set-cell-sub">
                        {sig.method === 'draw' ? 'Drawn' : sig.method === 'type' ? 'Typed' : 'Uploaded'}
                        {sig.isDefault ? ' · Default' : ''}
                      </div>
                    </td>
                    <td>
                      <span className="set-sig-thumb">
                        <img src={sig.image} alt={`${sig.name} signature`} />
                      </span>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <IconButton label={`Delete ${sig.name}`} tone="danger" onClick={() => remove(sig.id)}>
                          <TrashIcon size={15} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Signature"
        size="md"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={submit}>
              Add Signature
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Field label="Signature Name" required error={error && !name.trim() ? error : ''}>
            <TextInput
              value={name}
              placeholder="e.g. Managing Director"
              onChange={(event) => {
                setName(event.target.value)
                setError('')
              }}
            />
          </Field>
          <div className="set-field">
            <span className="set-label">Signature Method</span>
            <div className="set-method-pills">
              {[
                { id: 'draw', label: 'Draw', icon: <DrawIcon size={15} /> },
                { id: 'type', label: 'Type', icon: <TypeIcon size={15} /> },
                { id: 'upload', label: 'Upload', icon: <UploadIcon size={15} /> },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`set-method-pill ${method === item.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setMethod(item.id)
                    setError('')
                  }}
                >
                  {item.icon} {item.label}
                </button>
              ))}
            </div>
          </div>

          {method === 'draw' && (
            <div className="set-field">
              <span className="set-label">Draw Your Signature</span>
              <SignaturePad value={drawn} onChange={(value) => { setDrawn(value); setError('') }} />
            </div>
          )}
          {method === 'type' && (
            <Field label="Type your signature" hint="Your name is converted into a signature style image.">
              <TextInput value={typed} placeholder="e.g. R. Kumar" onChange={(event) => { setTyped(event.target.value); setError('') }} />
            </Field>
          )}
          {method === 'type' && typed.trim() && (
            <div className="set-typed-preview">
              <span>{typed.trim()}</span>
            </div>
          )}
          {method === 'upload' && (
            <div className="set-field">
              <span className="set-label">Upload signature image</span>
              <div className="set-upload-box">
                {uploaded ? <img src={uploaded} alt="Uploaded signature preview" /> : <UploadIcon size={22} />}
                <div>
                  <strong>{uploaded ? uploadName : 'PNG or JPG, up to 512KB'}</strong>
                  <span className="set-hint">Transparent PNG works best on printed documents.</span>
                </div>
                <input ref={fileRef} type="file" accept=".png,.jpg,.jpeg,.svg" hidden onChange={(event) => uploadFile(event.target.files?.[0])} />
                <button type="button" className="set-btn is-ghost is-sm" onClick={() => fileRef.current?.click()}>
                  {uploaded ? 'Change file' : 'Choose file'}
                </button>
              </div>
            </div>
          )}

          <Checkbox checked={isDefault} onChange={setIsDefault} label="Set as default signature" />
          {error && (name.trim() || method !== 'draw') && <span className="set-hint is-error">{error}</span>}
        </div>
      </Modal>
    </div>
  )
}

/* ============================================================
   Tab: Notes & Terms
   ============================================================ */

const NOTES_DOC_TYPES = [
  'Invoice',
  'Invoice with no tax',
  'Quotation',
  'Estimate',
  'Proforma Invoice',
  'Sales Order',
  'Delivery Order',
  'Credit Note',
  'Debit Note',
]

const NOTES_SEED = {
  paymentTerms: '<p>Payment is due within 30 days of the invoice date.</p>',
  invoiceNotes: '<p>Thank you for your business!</p>',
  commonTerms: '<p>Goods once sold will not be taken back. Interest at 18% p.a. will be charged on overdue bills. Subject to local jurisdiction.</p>',
  perDoc: {},
}

const QUICK_TEMPLATES = [
  { id: 'standard-terms', title: 'Standard Payment Terms', target: 'paymentTerms', text: '<p>Payment is due within 30 days of the invoice date. Please quote the invoice number with your payment.</p>' },
  { id: 'immediate', title: 'Immediate Payment', target: 'paymentTerms', text: '<p>Payment is due immediately on receipt of this invoice.</p>' },
  { id: 'standard-tc', title: 'Standard Terms & Conditions', target: 'commonTerms', text: '<p>Goods once sold will not be taken back. Interest at 18% p.a. will be charged on overdue bills. Subject to local jurisdiction.</p>' },
  { id: 'thank-you', title: 'Thank You Note', target: 'invoiceNotes', text: '<p>Thank you for your business — we look forward to serving you again.</p>' },
]

function NotesTermsTab() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('notesTerms', NOTES_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => ({ ...NOTES_SEED, ...saved, perDoc: { ...(saved.perDoc || {}) } }))
  const [docTab, setDocTab] = useState('Invoice')

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft({ ...NOTES_SEED, ...saved, perDoc: { ...(saved.perDoc || {}) } })
  }

  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))

  const applyTemplate = (template) => {
    setDraft((prev) => ({ ...prev, [template.target]: template.text }))
    toast?.(`${template.title} template applied — save to keep it`)
  }

  const clearAll = () => {
    setDraft({ paymentTerms: '', invoiceNotes: '', commonTerms: '', perDoc: {} })
    toast?.('All notes and terms cleared — save to keep the change')
  }

  const save = () => {
    setSaved(draft)
    toast?.('Notes & terms saved')
  }

  return (
    <div className="set-stack">
      <Card title="Payment Terms">
        <RichText value={draft.paymentTerms} onChange={(value) => set('paymentTerms', value)} placeholder="Write the payment terms shown on invoices..." />
      </Card>

      <Card title="Default Invoice Notes">
        <RichText value={draft.invoiceNotes} onChange={(value) => set('invoiceNotes', value)} placeholder="A short note printed below every invoice..." />
      </Card>

      <Card title="Common Terms & Conditions">
        <RichText value={draft.commonTerms} onChange={(value) => set('commonTerms', value)} placeholder="Terms printed on the back or bottom of documents..." />
      </Card>

      <Card title="Terms & Conditions per Document Type" subtitle="Override the common terms for a specific type of document.">
        <div className="set-stack">
          <div className="set-doc-pills">
            {NOTES_DOC_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={`set-preset-pill ${docTab === type ? 'is-active' : ''}`}
                onClick={() => setDocTab(type)}
              >
                {type}
                {draft.perDoc?.[type] ? ' •' : ''}
              </button>
            ))}
          </div>
          <RichText
            key={docTab}
            value={draft.perDoc?.[docTab] || ''}
            onChange={(value) => set('perDoc', { ...(draft.perDoc || {}), [docTab]: value })}
            placeholder={`Terms & conditions for ${docTab} — leave blank to use the common terms above.`}
          />
        </div>
      </Card>

      <Card title="Quick Templates" subtitle="Start from a ready-made wording, then edit it to suit your business.">
        <div className="set-template-grid">
          {QUICK_TEMPLATES.map((template) => (
            <button key={template.id} type="button" className="set-template-card" onClick={() => applyTemplate(template)}>
              <strong>{template.title}</strong>
              <span>{template.text.replace(/<[^>]+>/g, '')}</span>
              <em>Use template →</em>
            </button>
          ))}
        </div>
      </Card>

      <div className="set-form-actions is-split">
        <button type="button" className="set-btn is-ghost is-danger" onClick={clearAll}>
          Clear All
        </button>
        <button type="button" className="set-btn is-primary" onClick={save}>
          Save Notes & Terms
        </button>
      </div>
    </div>
  )
}

/* ============================================================
   Shell — II.J Invoice Settings
   ============================================================ */

const INVOICE_TABS = [
  { id: 'numbering', label: 'Invoice Numbering' },
  { id: 'settings', label: 'Invoice Settings' },
  { id: 'signatures', label: 'Signatures' },
  { id: 'notes', label: 'Notes & Terms' },
]

export default function InvoiceSettings() {
  const [tab, setTab] = useState('numbering')
  return (
    <SetPage title="Invoice Settings" subtitle="Numbering, workflow rules, signatures and the notes printed on your documents.">
      <div className="set-tabs is-card" role="tablist">
        {INVOICE_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`set-tab ${tab === item.id ? 'is-active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === 'numbering' && <NumberingTab />}
      {tab === 'settings' && <InvoiceSettingsTab />}
      {tab === 'signatures' && <SignaturesTab />}
      {tab === 'notes' && <NotesTermsTab />}
    </SetPage>
  )
}

