import { useEffect, useMemo, useState } from 'react'
import {
  Badge,
  Card,
  Checkbox,
  EmptyState,
  Field,
  Grid,
  GripIcon,
  IconButton,
  LeftIcon,
  Modal,
  NumberInput,
  PrinterIcon,
  SearchInput,
  Segmented,
  SelectInput,
  SetPage,
  SparkIcon,
  SwitchRow,
  TextInput,
  TrashIcon,
  UpIcon,
  DownIcon,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import { EditIcon, PlusIcon } from '../icons.jsx'

/* ============================================================
   III.A Print Configurations
   ============================================================ */

const PRINT_MODULES = [
  'Carton Marking',
  'CIPL',
  'Credit Note',
  'Debit Note',
  'Delivery Note',
  'Delivery Order',
  'Estimate',
  'Invoice',
  'Payment Voucher',
  'Payslip',
  'Product Label',
  'Proforma Invoice',
  'Purchase Order',
  'Quotation',
  'Receipt',
  'Sales Order',
  'Service Job',
]

const PRINT_TEMPLATES_LIST = ['Standard', 'Classic', 'Modern', 'Compact', 'GST Tax Invoice', 'Thermal']

const PAPER_SIZES = ['A4', 'A5', 'Letter', 'Legal', 'Thermal 80mm', 'Thermal 4×6']

function seedPrintConfigs() {
  return PRINT_MODULES.map((module, index) => {
    const paper = module === 'Payslip' ? 'A5' : module === 'Carton Marking' ? 'Thermal 4×6' : 'A4'
    const orientation = module === 'Product Label' || module === 'Carton Marking' ? 'Landscape' : 'Portrait'
    return {
      id: `pc-${index + 1}`,
      module,
      template: `${module === 'Invoice' ? 'GST Tax Invoice' : 'Standard'} ${module === 'Invoice' ? '' : module}`.trim(),
      paper,
      orientation,
      printer: module === 'Product Label' || module === 'Carton Marking' ? 'Warehouse Label Printer' : 'Default Printer',
      copies: 1,
      options: 'Confirm, Roll',
      autoPrint: false,
      showDialog: true,
      copiesData: [
        {
          label: 'Original',
          template: `${module === 'Invoice' ? 'GST Tax Invoice' : 'Standard'} ${module === 'Invoice' ? '' : module}`.trim(),
          paper,
          title: module,
          copyType: 'Original',
          footer: 'Thank you for your business.',
          orientation,
          rollPaper: module === 'Carton Marking' || module === 'Product Label',
        },
      ],
    }
  })
}

const PRINT_CONFIG_SEED = {
  showConnectId: true,
  printDraft: true,
  configs: seedPrintConfigs(),
}

function blankCopy(label, moduleName) {
  return {
    label,
    template: 'Standard',
    paper: 'A4',
    title: moduleName || 'Document',
    copyType: label,
    footer: 'Thank you for your business.',
    orientation: 'Portrait',
    rollPaper: false,
  }
}

const EMPTY_PRINT_FORM = {
  module: 'Invoice',
  copies: 1,
  autoPrint: false,
  showDialog: true,
  copiesData: [blankCopy('Original', 'Invoice')],
}

function PrintPreview({ form, showConnectId, printDraft }) {
  const first = form.copiesData[0] || blankCopy('Original', form.module)
  const land = first.orientation === 'Landscape'
  return (
    <div className={`set-print-preview ${land ? 'is-landscape' : ''} ${first.rollPaper ? 'is-roll' : ''}`}>
      <div className="set-print-paper">
        <div className="set-print-top">
          <div>
            <strong>YOUR COMPANY NAME</strong>
            <span>123, Sample Street, Chennai, Tamil Nadu 600001</span>
            {showConnectId && <span>Laabam Connect ID: LAB-MQ2A-85HP</span>}
          </div>
          <div className="set-print-title">
            <em>{printDraft ? 'DRAFT' : ''}</em>
            <strong>{first.title || form.module}</strong>
            <span>{first.copyType || first.label}</span>
          </div>
        </div>
        <div className="set-print-meta">
          <span>No: INV/2026-27/00001</span>
          <span>Date: 30 Dec 2026</span>
          <span>Template: {first.template}</span>
          <span>
            {first.paper} · {first.orientation}
          </span>
        </div>
        <div className="set-print-lines">
          <div className="set-print-line is-head">
            <span>Item</span>
            <span>Qty</span>
            <span>Rate</span>
            <span>Total</span>
          </div>
          <div className="set-print-line">
            <span>Sample item one</span>
            <span>2</span>
            <span>25,000.00</span>
            <span>50,000.00</span>
          </div>
          <div className="set-print-line">
            <span>Sample item two</span>
            <span>1</span>
            <span>50,000.00</span>
            <span>50,000.00</span>
          </div>
          <div className="set-print-line is-total">
            <span>Total</span>
            <span />
            <span />
            <span>₹1,18,000.00</span>
          </div>
        </div>
        <div className="set-print-foot">
          <span>{first.footer}</span>
          <span>Authorised Signatory</span>
        </div>
      </div>
    </div>
  )
}

export function PrintConfigurations() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('printConfig', PRINT_CONFIG_SEED)
  const [draft, setDraft] = useState(() => ({ ...PRINT_CONFIG_SEED, ...saved }))
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_PRINT_FORM)
  const [error, setError] = useState('')

  useEffect(() => {
    setDraft({ ...PRINT_CONFIG_SEED, ...saved })
  }, [saved])

  const persist = (next) => {
    setDraft(next)
    setSaved(next)
  }

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...EMPTY_PRINT_FORM, copiesData: [blankCopy('Original', EMPTY_PRINT_FORM.module)] })
    setError('')
    setModalOpen(true)
  }

  const openEdit = (config) => {
    setEditingId(config.id)
    const copies = Math.max(1, Number(config.copies) || 1)
    const copiesData = Array.from({ length: copies }, (_, index) => {
      const existing = config.copiesData?.[index]
      if (existing) return { ...existing }
      const label = copies === 1 ? 'Original' : index === 0 ? 'Original' : index === 1 ? 'Duplicate' : index === 2 ? 'Triplicate' : `Copy ${index + 1}`
      return {
        label,
        template: config.template,
        paper: config.paper,
        title: config.module,
        copyType: label,
        footer: 'Thank you for your business.',
        orientation: config.orientation,
        rollPaper: false,
      }
    })
    setForm({
      module: config.module,
      copies,
      autoPrint: !!config.autoPrint,
      showDialog: config.showDialog !== false,
      copiesData,
    })
    setError('')
    setModalOpen(true)
  }

  const setFormField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const setModule = (value) => {
    setForm((prev) => ({
      ...prev,
      module: value,
      copiesData: (prev.copiesData || []).map((copy) =>
        !copy.title || copy.title === prev.module ? { ...copy, title: value } : copy,
      ),
    }))
  }

  const setCopies = (value) => {
    const count = Math.max(1, Math.min(5, Number(value) || 1))
    setForm((prev) => {
      const current = prev.copiesData || []
      const next = Array.from({ length: count }, (_, index) => {
        if (current[index]) return current[index]
        const label = count === 1 ? 'Original' : index === 0 ? 'Original' : index === 1 ? 'Duplicate' : index === 2 ? 'Triplicate' : `Copy ${index + 1}`
        const base = current[0] || blankCopy('Original', prev.module)
        return { ...base, label, copyType: label }
      })
      return { ...prev, copies: count, copiesData: next }
    })
  }

  const setCopyField = (index, key, value) => {
    setForm((prev) => ({
      ...prev,
      copiesData: prev.copiesData.map((copy, idx) => (idx === index ? { ...copy, [key]: value } : copy)),
    }))
  }

  const saveConfig = () => {
    if (!form.module) return setError('Module Type is required')
    if (form.copiesData.some((copy) => !copy.template)) return setError('Pick a Print Template for every copy')
    if (form.copiesData.some((copy) => !copy.label.trim())) return setError('Every copy needs a Copy Label')
    const first = form.copiesData[0]
    const record = {
      id: editingId || uid('pc'),
      module: form.module,
      template: first.template,
      paper: first.paper,
      orientation: first.orientation,
      printer: editingId ? draft.configs.find((item) => item.id === editingId)?.printer || 'Default Printer' : 'Default Printer',
      copies: form.copiesData.length,
      options: [form.showDialog && 'Confirm', form.copiesData.some((copy) => copy.rollPaper) && 'Roll'].filter(Boolean).join(', ') || 'Direct',
      autoPrint: form.autoPrint,
      showDialog: form.showDialog,
      copiesData: form.copiesData.map((copy) => ({ ...copy, label: copy.label.trim() })),
    }
    const configs = editingId
      ? draft.configs.map((item) => (item.id === editingId ? record : item))
      : [...draft.configs, record]
    persist({ ...draft, configs })
    setModalOpen(false)
    toast?.(editingId ? `${record.module} configuration updated` : `${record.module} print configuration added`)
  }

  const removeConfig = (config) => {
    persist({ ...draft, configs: draft.configs.filter((item) => item.id !== config.id) })
    toast?.(`${config.module} print configuration deleted`)
  }

  const firstCopy = form.copiesData?.[0] || blankCopy('Original', form.module)

  return (
    <SetPage
      title="Print Configurations"
      subtitle="Choose the template, paper, printer and copies used for each document you print."
      actions={
        <button type="button" className="set-btn is-primary" onClick={openCreate}>
          <PlusIcon size={15} /> New Configuration
        </button>
      }
    >
      <Card title="Global Print Settings" subtitle="Applied to every printout unless a configuration overrides them.">
        <div className="set-stack">
          <SwitchRow
            title="Show your Laabam Connect ID on printouts"
            hint="Prints your connect ID in the footer so customers can find you on Laabam."
            checked={!!draft.showConnectId}
            onChange={(value) => persist({ ...draft, showConnectId: value })}
          />
          <SwitchRow
            title="Print DRAFT on documents that are not final"
            hint="A clear DRAFT watermark is printed on quotations, proforma invoices and unpaid drafts."
            checked={!!draft.printDraft}
            onChange={(value) => persist({ ...draft, printDraft: value })}
          />
        </div>
      </Card>

      <Card title="Print Configurations" subtitle={`${draft.configs.length} modules configured`} pad={false}>
        <div className="set-table-wrap">
          <table className="set-table">
            <thead>
              <tr>
                <th>Module</th>
                <th>Template</th>
                <th>Paper / Orientation</th>
                <th>Printer</th>
                <th className="is-center">Copies</th>
                <th>Options</th>
                <th className="is-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {draft.configs.map((config) => (
                <tr key={config.id}>
                  <td>
                    <div className="set-cell-main">{config.module}</div>
                  </td>
                  <td>{config.template}</td>
                  <td>
                    <div className="set-cell-main">{config.paper}</div>
                    <div className="set-cell-sub">{config.orientation}</div>
                  </td>
                  <td>{config.printer}</td>
                  <td className="is-center">
                    <Badge tone="cyan">{config.copies}</Badge>
                  </td>
                  <td>
                    <Badge tone="purple">{config.options}</Badge>
                  </td>
                  <td>
                    <div className="set-row-actions is-end">
                      <IconButton label={`Edit ${config.module} print configuration`} onClick={() => openEdit(config)}>
                        <EditIcon size={15} />
                      </IconButton>
                      <IconButton label={`Delete ${config.module} print configuration`} tone="danger" onClick={() => removeConfig(config)}>
                        <TrashIcon size={15} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Print Configuration' : 'Add Print Configuration'}
        size="xl"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={saveConfig}>
              Save Configuration
            </button>
          </>
        }
      >
        <div className="set-print-modal">
          <div className="set-stack">
            <Grid cols={2}>
              <Field label="Module Type" required>
                <SelectInput value={form.module} options={PRINT_MODULES} onChange={(event) => setModule(event.target.value)} />
              </Field>
              <Field label="Number of Copies" required hint="Up to 5 copies; each copy can have its own label, title and paper.">
                <NumberInput min="1" max="5" value={form.copies} onChange={(event) => setCopies(event.target.value)} />
              </Field>
            </Grid>

            <div className="set-subhead">Print Options</div>
            <div className="set-toggle-panel">
              <SwitchRow
                title="Auto Print on Save"
                hint="Send the document to the printer immediately after saving."
                checked={form.autoPrint}
                onChange={(value) => setFormField('autoPrint', value)}
              />
              <SwitchRow
                title="Show Print Dialog"
                hint="Let the user pick a printer and page range before printing."
                checked={form.showDialog}
                onChange={(value) => setFormField('showDialog', value)}
              />
            </div>

            {form.copiesData.map((copy, index) => (
              <div key={index} className="set-copy-block">
                <div className="set-copy-head">
                  <strong>Copy Settings ({copy.label || `Copy ${index + 1}`})</strong>
                  <Badge tone="cyan">{index + 1} COPY</Badge>
                </div>
                <Grid cols={2}>
                  <Field label={`Copy Label (${index + 1})`} required>
                    <TextInput value={copy.label} placeholder="e.g. Original" onChange={(event) => setCopyField(index, 'label', event.target.value)} />
                  </Field>
                  <Field label="Print Template" required>
                    <SelectInput value={copy.template} options={PRINT_TEMPLATES_LIST} onChange={(event) => setCopyField(index, 'template', event.target.value)} />
                  </Field>
                  <Field label="Printer" hint="Printer is assigned on the device that prints the document.">
                    <TextInput value={copy.printer || 'Default Printer'} readOnly disabled />
                  </Field>
                  <Field label="Paper Size" required>
                    <SelectInput value={copy.paper} options={PAPER_SIZES} onChange={(event) => setCopyField(index, 'paper', event.target.value)} />
                  </Field>
                  <Field label="Document Title (centered)">
                    <TextInput value={copy.title} placeholder="e.g. Tax Invoice" onChange={(event) => setCopyField(index, 'title', event.target.value)} />
                  </Field>
                  <Field label="Copy Type (right corner)">
                    <TextInput value={copy.copyType} placeholder="e.g. Original for Recipient" onChange={(event) => setCopyField(index, 'copyType', event.target.value)} />
                  </Field>
                  <Field label="Footer Text" className="set-span-2">
                    <TextInput value={copy.footer} placeholder="Printed at the bottom of the page" onChange={(event) => setCopyField(index, 'footer', event.target.value)} />
                  </Field>
                </Grid>
                <div className="set-orientation-row">
                  <div>
                    <span className="set-label">Orientation</span>
                    <Segmented
                      value={copy.orientation}
                      options={['Portrait', 'Landscape']}
                      onChange={(value) => setCopyField(index, 'orientation', value)}
                    />
                  </div>
                  <SwitchRow
                    title="Roll Paper"
                    hint="Use continuous roll paper (thermal printers and label rolls)."
                    checked={!!copy.rollPaper}
                    onChange={(value) => setCopyField(index, 'rollPaper', value)}
                  />
                </div>
              </div>
            ))}
            {error && <span className="set-hint is-error">{error}</span>}
          </div>

          <div className="set-print-preview-col">
            <div className="set-subhead">Live Document Preview</div>
            <PrintPreview form={form} showConnectId={!!draft.showConnectId} printDraft={!!draft.printDraft} />
            <span className="set-hint">
              Preview uses sample data. Copy shown: {firstCopy.label} · {firstCopy.paper} · {firstCopy.orientation}
            </span>
          </div>
        </div>
      </Modal>
    </SetPage>
  )
}

/* ============================================================
   III.B Print Templates
   ============================================================ */

const TEMPLATE_DOC_TYPES = [
  'Invoice',
  'Quotation',
  'Estimate',
  'Proforma Invoice',
  'Sales Order',
  'Purchase Order',
  'Delivery Note',
  'Delivery Order',
  'Credit Note',
  'Debit Note',
  'Receipt',
  'Payment Voucher',
  'Payslip',
  'Product Label',
  'Carton Marking',
  'Service Job',
]

const TEMPLATE_PAPERS = ['A4', 'A5', 'Letter', 'Legal', 'Thermal 80mm', 'Thermal 4×6']

const BLOCK_PALETTE = [
  { type: 'col1', label: '1 Column' },
  { type: 'col2', label: '2 Columns' },
  { type: 'col3', label: '3 Columns' },
  { type: 'col2-3-7', label: '2 Columns 3/7' },
  { type: 'text', label: 'Text' },
  { type: 'link', label: 'Link' },
]

const FIELD_GROUPS = [
  {
    name: 'Company',
    fields: [
      ['company_name', 'Company Name'],
      ['company_address', 'Company Address'],
      ['company_city', 'Company City'],
      ['company_state', 'Company State'],
      ['company_pincode', 'Company PIN Code'],
      ['company_phone', 'Company Phone'],
      ['company_email', 'Company Email'],
      ['company_gstin', 'Company GSTIN'],
    ],
  },
  {
    name: 'Customer',
    fields: [
      ['customer_name', 'Customer Name'],
      ['customer_address', 'Customer Address'],
      ['customer_city', 'Customer City'],
      ['customer_state', 'Customer State'],
      ['customer_gstin', 'Customer GSTIN'],
      ['customer_phone', 'Customer Phone'],
      ['customer_email', 'Customer Email'],
    ],
  },
  {
    name: 'Document',
    fields: [
      ['invoice_number', 'Invoice Number'],
      ['invoice_date', 'Invoice Date'],
      ['due_date', 'Due Date'],
      ['place_of_supply', 'Place of Supply'],
      ['payment_terms', 'Payment Terms'],
      ['salesperson', 'Salesperson'],
    ],
  },
  {
    name: 'Totals',
    fields: [
      ['subtotal', 'Subtotal'],
      ['discount', 'Discount'],
      ['tax_amount', 'Tax Amount'],
      ['total', 'Grand Total'],
      ['amount_paid', 'Amount Paid'],
      ['balance_due', 'Balance Due'],
    ],
  },
]

const DEFAULT_COLUMNS = [
  { id: 'item', label: 'Item', heading: 'Item', visible: true },
  { id: 'description', label: 'Description', heading: 'Description', visible: true },
  { id: 'hsn', label: 'HSN/SAC', heading: 'HSN/SAC', visible: true },
  { id: 'qty', label: 'Quantity', heading: 'Qty', visible: true },
  { id: 'rate', label: 'Rate', heading: 'Rate', visible: true },
  { id: 'tax', label: 'Tax', heading: 'Tax', visible: true },
  { id: 'total', label: 'Total', heading: 'Total', visible: true },
]

const EXTRA_COLUMNS = ['Discount', 'Unit', 'Batch', 'MRP', 'Expiry Date', 'Warehouse']

const BILL_FIELDS = [
  { key: 'company_name', label: 'Company Name' },
  { key: 'company_address', label: 'Company Address' },
  { key: 'company_phone', label: 'Company Phone' },
  { key: 'company_email', label: 'Company Email' },
]

const SAMPLE_VALUES = {
  company_name: 'Your Company Name',
  company_address: '123, Sample Street',
  company_city: 'Chennai',
  company_state: 'Tamil Nadu',
  company_pincode: '600001',
  company_phone: '+91 98765 43210',
  company_email: 'billing@yourcompany.com',
  company_gstin: '33ABCDE1234F1Z5',
  customer_name: 'Sample Customer',
  customer_address: '45, Market Road',
  customer_city: 'Coimbatore',
  customer_state: 'Tamil Nadu',
  customer_gstin: '33AACCS1234B1Z9',
  customer_phone: '+91 90000 12345',
  customer_email: 'customer@example.com',
  invoice_number: 'INV/2026-27/00001',
  invoice_date: '30 Dec 2026',
  due_date: '29 Jan 2027',
  place_of_supply: 'Tamil Nadu (33)',
  payment_terms: 'NET 30',
  salesperson: 'Sales Team',
  subtotal: '₹1,00,000.00',
  discount: '₹0.00',
  tax_amount: '₹18,000.00',
  total: '₹1,18,000.00',
  amount_paid: '₹0.00',
  balance_due: '₹1,18,000.00',
}

function seedBlocks() {
  return [
    { id: uid('blk'), type: 'col2', label: '2 Columns', content: '' },
    { id: uid('blk'), type: 'text', label: 'Text', content: '{{company_name}}\n{{company_address}}, {{company_city}}\n{{company_phone}} · {{company_email}}' },
    { id: uid('blk'), type: 'text', label: 'Text', content: '{{invoice_number}} · {{invoice_date}}' },
    { id: uid('blk'), type: 'text', label: 'Text', content: 'Bill to: {{customer_name}}\n{{customer_address}}, {{customer_city}}' },
  ]
}

function makeSeedTemplate(id, name, docType, paper, description) {
  return {
    id,
    name,
    docType,
    paper,
    description,
    blocks: [
      { id: uid('blk'), type: 'col2', label: '2 Columns', content: '' },
      { id: uid('blk'), type: 'text', label: 'Text', content: '{{company_name}}\n{{company_address}}, {{company_city}}\nGSTIN: {{company_gstin}}' },
      { id: uid('blk'), type: 'text', label: 'Text', content: '{{invoice_number}} · {{invoice_date}}\n{{customer_name}}' },
      { id: uid('blk'), type: 'text', label: 'Text', content: 'Payment terms: {{payment_terms}} · Due: {{due_date}}' },
    ],
    columns: DEFAULT_COLUMNS.map((col) => ({ ...col })),
    totalRows: ['subtotal', 'tax_amount', 'total'],
    billFields: { company_name: '{{company_name}}', company_address: '{{company_address}}', company_phone: '{{company_phone}}', company_email: '{{company_email}}' },
    isDefault: id === 'tpl-classic-invoice',
  }
}

const TEMPLATE_SEEDS = [
  makeSeedTemplate('tpl-classic-invoice', 'Classic Invoice', 'Invoice', 'A4', 'Clean, GST-ready tax invoice with a two column header.'),
  makeSeedTemplate('tpl-modern-invoice', 'Modern Invoice', 'Invoice', 'A4', 'Bold heading with payment terms and bank details.'),
  makeSeedTemplate('tpl-gst-invoice', 'GST Tax Invoice', 'Invoice', 'A4', 'HSN summary and tax breakup for GST filing.'),
  makeSeedTemplate('tpl-minimal-quotation', 'Minimal Quotation', 'Quotation', 'A4', 'Simple quotation layout with validity and terms.'),
  makeSeedTemplate('tpl-purchase-order', 'Purchase Order Standard', 'Purchase Order', 'A4', 'Vendor purchase order with delivery schedule.'),
  makeSeedTemplate('tpl-delivery-note', 'Delivery Note Classic', 'Delivery Note', 'A4', 'Dispatch details, vehicle number and receiver signature.'),
]

const TOTAL_ROW_LABELS = {
  subtotal: 'Subtotal',
  discount: 'Discount',
  tax_amount: 'Tax',
  total: 'Grand Total',
}

function renderRichText(content, withData) {
  if (!content) return null
  const parts = content.split(/(\{\{[a-z0-9_]+\}\})/g)
  return parts.map((part, index) => {
    const match = /^\{\{([a-z0-9_]+)\}\}$/.exec(part)
    if (match) {
      const tag = match[1]
      if (withData) {
        const value = SAMPLE_VALUES[tag] || `{{${tag}}}`
        return (
          <span key={index} className="set-merge-value">
            {value}
          </span>
        )
      }
      return (
        <span key={index} className="set-merge-tag">
          {part}
        </span>
      )
    }
    return <span key={index}>{part}</span>
  })
}

function TemplateCanvas({ template, withData, compact }) {
  const columns = (template.columns || DEFAULT_COLUMNS).filter((col) => col.visible)
  const rows = [1, 2, 3]
  return (
    <div className={`set-tpl-paper ${compact ? 'is-compact' : ''} is-${String(template.paper || 'A4').replace(/[^a-z0-9]/gi, '').toLowerCase()}`}>
      <div className="set-tpl-blocks">
        {(template.blocks || []).map((block) => {
          if (block.type === 'col1') {
            return (
              <div key={block.id} className="set-tpl-block is-col is-col1">
                <span className="set-tpl-col">Column</span>
              </div>
            )
          }
          if (block.type === 'col2' || block.type === 'col3' || block.type === 'col2-3-7') {
            const cols = block.type === 'col3' ? 3 : block.type === 'col2-3-7' ? 2 : 2
            return (
              <div key={block.id} className={`set-tpl-block is-col is-${block.type}`}>
                {Array.from({ length: cols }, (_, index) => (
                  <span key={index} className="set-tpl-col">
                    {block.type === 'col2-3-7' ? (index === 0 ? 'Left 3/10' : 'Right 7/10') : `Column ${index + 1}`}
                  </span>
                ))}
              </div>
            )
          }
          return (
            <div key={block.id} className={`set-tpl-block is-text ${block.type === 'link' ? 'is-link' : ''}`}>
              {(block.content || '').split('\n').map((line, index) => (
                <p key={index}>{renderRichText(line, withData) || <span className="set-tpl-placeholder">Empty text block</span>}</p>
              ))}
            </div>
          )
        })}
      </div>

      <div className="set-tpl-table">
        <div className="set-tpl-tr is-head" style={{ gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(0, 1fr))` }}>
          {columns.map((col) => (
            <span key={col.id}>{col.heading || col.label}</span>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row} className="set-tpl-tr" style={{ gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(0, 1fr))` }}>
            {columns.map((col, index) => (
              <span key={col.id}>{index === 0 ? `Sample item ${row}` : '—'}</span>
            ))}
          </div>
        ))}
      </div>

      {(template.totalRows || []).length > 0 && (
        <div className="set-tpl-totals">
          {(template.totalRows || []).map((key) => (
            <div key={key} className={key === 'total' ? 'is-grand' : ''}>
              <span>{TOTAL_ROW_LABELS[key] || key}</span>
              <span>{withData ? SAMPLE_VALUES[key] || '—' : `{{${key}}}`}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const EMPTY_TEMPLATE = {
  name: '',
  docType: 'Invoice',
  paper: 'A4',
  description: '',
  blocks: [],
  columns: DEFAULT_COLUMNS.map((col) => ({ ...col })),
  totalRows: ['subtotal', 'tax_amount', 'total'],
  billFields: { company_name: '{{company_name}}', company_address: '{{company_address}}', company_phone: '{{company_phone}}', company_email: '{{company_email}}' },
}

export function PrintTemplates() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('printTemplates', TEMPLATE_SEEDS)
  const [defaultSaved, setDefaultSaved] = useSetting('defaultPrintTemplate', 'tpl-classic-invoice')
  const [profile] = useSetting('companyProfile', {})
  const [view, setView] = useState('gallery')
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState(EMPTY_TEMPLATE)
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [sidebarTab, setSidebarTab] = useState('blocks')
  const [fieldSearch, setFieldSearch] = useState('')
  const [withData, setWithData] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [newColumn, setNewColumn] = useState('Discount')
  const [error, setError] = useState('')

  const templates = useMemo(() => (Array.isArray(saved) && saved.length ? saved : TEMPLATE_SEEDS), [saved])

  const categories = useMemo(() => ['All', ...Array.from(new Set(templates.map((tpl) => tpl.docType)))], [templates])

  const filtered = templates.filter((tpl) => {
    if (filter !== 'All' && tpl.docType !== filter) return false
    const q = search.trim().toLowerCase()
    if (q && !`${tpl.name} ${tpl.docType} ${tpl.paper}`.toLowerCase().includes(q)) return false
    return true
  })

  const openEditor = (template) => {
    setEditingId(template ? template.id : null)
    setDraft(
      template
        ? JSON.parse(JSON.stringify({ ...EMPTY_TEMPLATE, ...template }))
        : { ...EMPTY_TEMPLATE, blocks: seedBlocks(), columns: DEFAULT_COLUMNS.map((col) => ({ ...col })) },
    )
    setSidebarTab('blocks')
    setFieldSearch('')
    setWithData(false)
    setError('')
    setView('editor')
  }

  const openAi = () => {
    setEditingId(null)
    setDraft({
      ...EMPTY_TEMPLATE,
      name: 'AI Smart Invoice',
      docType: 'Invoice',
      paper: 'A4',
      description: 'Generated by AI Template Generator — clean header, item table and payment summary.',
      blocks: [
        { id: uid('blk'), type: 'col3', label: '3 Columns', content: '' },
        { id: uid('blk'), type: 'text', label: 'Text', content: '{{company_name}}\n{{company_address}}, {{company_city}} {{company_pincode}}\nGSTIN: {{company_gstin}}' },
        { id: uid('blk'), type: 'text', label: 'Text', content: '{{invoice_number}} · {{invoice_date}}\nDue {{due_date}}' },
        { id: uid('blk'), type: 'text', label: 'Text', content: 'Bill to {{customer_name}}\n{{customer_address}}, {{customer_city}}\n{{customer_gstin}}' },
        { id: uid('blk'), type: 'link', label: 'Link', content: 'Pay online: {{company_email}}' },
      ],
      columns: DEFAULT_COLUMNS.map((col) => ({ ...col, visible: true })),
      totalRows: ['subtotal', 'discount', 'tax_amount', 'total'],
    })
    setSidebarTab('fields')
    setFieldSearch('')
    setWithData(true)
    setError('')
    setView('editor')
  }

  const closeEditor = () => {
    setView('gallery')
    setEditingId(null)
    setError('')
  }

  const addBlock = (type) => {
    const palette = BLOCK_PALETTE.find((item) => item.type === type)
    setDraft((prev) => ({
      ...prev,
      blocks: [
        ...prev.blocks,
        { id: uid('blk'), type, label: palette?.label || type, content: type === 'text' ? 'New text block' : type === 'link' ? 'https://example.com' : '' },
      ],
    }))
  }

  const moveBlock = (index, direction) => {
    const target = index + direction
    if (target < 0 || target >= draft.blocks.length) return
    const next = [...draft.blocks]
    ;[next[index], next[target]] = [next[target], next[index]]
    setDraft((prev) => ({ ...prev, blocks: next }))
  }

  const updateBlock = (id, content) => {
    setDraft((prev) => ({ ...prev, blocks: prev.blocks.map((block) => (block.id === id ? { ...block, content } : block)) }))
  }

  const removeBlock = (id) => {
    setDraft((prev) => ({ ...prev, blocks: prev.blocks.filter((block) => block.id !== id) }))
  }

  const insertField = (tag) => {
    setDraft((prev) => {
      const blocks = [...prev.blocks]
      const last = blocks[blocks.length - 1]
      if (last && (last.type === 'text' || last.type === 'link')) {
        blocks[blocks.length - 1] = { ...last, content: `${last.content}${last.content ? ' ' : ''}{{${tag}}}` }
      } else {
        blocks.push({ id: uid('blk'), type: 'text', label: 'Text', content: `{{${tag}}}` })
      }
      return { ...prev, blocks }
    })
  }

  const setColumn = (id, patch) => {
    setDraft((prev) => ({ ...prev, columns: prev.columns.map((col) => (col.id === id ? { ...col, ...patch } : col)) }))
  }

  const reorderColumn = (index, direction) => {
    const target = index + direction
    if (target < 0 || target >= draft.columns.length) return
    const next = [...draft.columns]
    ;[next[index], next[target]] = [next[target], next[index]]
    setDraft((prev) => ({ ...prev, columns: next }))
  }

  const addColumn = () => {
    const id = newColumn.toLowerCase().replace(/[^a-z0-9]+/g, '_')
    if (draft.columns.some((col) => col.id === id)) {
      toast?.(`${newColumn} column already exists`)
      return
    }
    setDraft((prev) => ({ ...prev, columns: [...prev.columns, { id, label: newColumn, heading: newColumn, visible: true }] }))
  }

  const addTotalRow = (key) => {
    if (draft.totalRows.includes(key)) {
      toast?.(`${TOTAL_ROW_LABELS[key]} row already added`)
      return
    }
    setDraft((prev) => ({ ...prev, totalRows: [...prev.totalRows, key] }))
  }

  const removeTotalRow = (key) => {
    setDraft((prev) => ({ ...prev, totalRows: prev.totalRows.filter((item) => item !== key) }))
  }

  const setBillField = (key, value) => {
    setDraft((prev) => ({ ...prev, billFields: { ...prev.billFields, [key]: value } }))
  }

  const format = (command) => {
    if (command === 'align-left') document.execCommand('justifyLeft', false, null)
    else if (command === 'align-center') document.execCommand('justifyCenter', false, null)
    else if (command === 'align-right') document.execCommand('justifyRight', false, null)
    else document.execCommand(command, false, null)
  }

  const saveTemplate = () => {
    if (!draft.name.trim()) return setError('Template Name is required')
    if (!draft.docType) return setError('Document Type is required')
    if (!draft.paper) return setError('Paper Size is required')
    const record = {
      ...draft,
      id: editingId || uid('tpl'),
      name: draft.name.trim(),
      description: draft.description.trim(),
      isDefault: editingId ? templates.find((tpl) => tpl.id === editingId)?.isDefault || false : false,
    }
    const next = editingId ? templates.map((tpl) => (tpl.id === editingId ? record : tpl)) : [...templates, record]
    setSaved(next)
    setView('gallery')
    toast?.(editingId ? `${record.name} updated` : `${record.name} template created`)
  }

  const setDefault = (id) => {
    setDefaultSaved(id)
    setSaved(templates.map((tpl) => ({ ...tpl, isDefault: tpl.id === id })))
    const tpl = templates.find((item) => item.id === id)
    toast?.(`${tpl?.name || 'Template'} is now the default`)
  }

  const removeTemplate = (id) => {
    const next = templates.filter((tpl) => tpl.id !== id)
    if (next.length > 0 && !next.some((tpl) => tpl.isDefault)) next[0] = { ...next[0], isDefault: true }
    setSaved(next)
    if (defaultSaved === id && next.length > 0) setDefaultSaved(next[0].id)
    toast?.('Template deleted')
  }

  const profileValue = (tag) => {
    const map = {
      company_name: profile.companyName || SAMPLE_VALUES.company_name,
      company_address: profile.street || SAMPLE_VALUES.company_address,
      company_city: profile.city || SAMPLE_VALUES.company_city,
      company_state: profile.state || SAMPLE_VALUES.company_state,
      company_pincode: profile.pincode || SAMPLE_VALUES.company_pincode,
      company_phone: profile.phone ? `${profile.phoneCode || '+91'} ${profile.phone}` : SAMPLE_VALUES.company_phone,
      company_email: profile.email || SAMPLE_VALUES.company_email,
      company_gstin: profile.gstin || SAMPLE_VALUES.company_gstin,
    }
    return map[tag] || ''
  }

  if (view === 'editor') {
    const filteredFields = FIELD_GROUPS.map((group) => ({
      ...group,
      fields: group.fields.filter(([tag, label]) => !fieldSearch.trim() || `${tag} ${label}`.toLowerCase().includes(fieldSearch.trim().toLowerCase())),
    })).filter((group) => group.fields.length > 0)

    const renderedForPreview = {
      ...draft,
    }

    return (
      <SetPage
        title="Print Templates"
        subtitle={editingId ? 'Edit template and save when you are happy with the layout.' : 'Design a new print template.'}
        actions={
          <>
            <button type="button" className="set-btn is-soft" onClick={openAi}>
              <SparkIcon size={15} /> AI Design
            </button>
            <button type="button" className="set-btn is-ghost" onClick={closeEditor}>
              × Close
            </button>
            <button type="button" className="set-btn is-ghost" onClick={() => setPreviewOpen(true)}>
              Preview
            </button>
            <button type="button" className="set-btn is-primary" onClick={saveTemplate}>
              Save Template
            </button>
          </>
        }
      >
        <Card title="Template Metadata">
          <Grid cols={4}>
            <Field label="Template Name" required>
              <TextInput
                value={draft.name}
                placeholder="e.g. Classic Invoice"
                onChange={(event) => {
                  setDraft((prev) => ({ ...prev, name: event.target.value }))
                  setError('')
                }}
              />
            </Field>
            <Field label="Document Type" required>
              <SelectInput value={draft.docType} options={TEMPLATE_DOC_TYPES} onChange={(event) => setDraft((prev) => ({ ...prev, docType: event.target.value }))} />
            </Field>
            <Field label="Paper Size" required>
              <SelectInput value={draft.paper} options={TEMPLATE_PAPERS} onChange={(event) => setDraft((prev) => ({ ...prev, paper: event.target.value }))} />
            </Field>
            <Field label="Description">
              <TextInput value={draft.description} placeholder="What is this template for?" onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))} />
            </Field>
          </Grid>
          {error && <span className="set-hint is-error">{error}</span>}
        </Card>

        <div className="set-builder">
          <aside className="set-builder-side">
            <div className="set-builder-tabs" role="tablist">
              {[
                { id: 'blocks', label: 'Blocks' },
                { id: 'fields', label: 'Fields' },
                { id: 'table', label: 'Table' },
                { id: 'bill', label: 'Bill fields' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={sidebarTab === tab.id}
                  className={`set-builder-tab ${sidebarTab === tab.id ? 'is-active' : ''}`}
                  onClick={() => setSidebarTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="set-builder-panel">
              {sidebarTab === 'blocks' && (
                <>
                  <span className="set-hint">Click a block to add it to the canvas. Reorder blocks with the arrows on the canvas.</span>
                  <div className="set-block-palette">
                    {BLOCK_PALETTE.map((block) => (
                      <button key={block.type} type="button" className="set-block-btn" onClick={() => addBlock(block.type)}>
                        <GripIcon size={14} />
                        <span className={`set-block-preview is-${block.type}`}>
                          {block.type === 'col1' && <i />}
                          {block.type === 'col2' && (
                            <>
                              <i />
                              <i />
                            </>
                          )}
                          {block.type === 'col3' && (
                            <>
                              <i />
                              <i />
                              <i />
                            </>
                          )}
                          {block.type === 'col2-3-7' && (
                            <>
                              <i style={{ flex: 3 }} />
                              <i style={{ flex: 7 }} />
                            </>
                          )}
                          {block.type === 'text' && <b>T</b>}
                          {block.type === 'link' && <u>Link</u>}
                        </span>
                        <strong>{block.label}</strong>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {sidebarTab === 'fields' && (
                <>
                  <SearchInput value={fieldSearch} onChange={setFieldSearch} placeholder="Search variable..." />
                  {filteredFields.map((group) => (
                    <div key={group.name} className="set-field-group">
                      <div className="set-subhead">{group.name}</div>
                      <div className="set-chip-wrap">
                        {group.fields.map(([tag, label]) => (
                          <button
                            key={tag}
                            type="button"
                            className="set-field-chip"
                            title={`${label} — inserts {{${tag}}}`}
                            onClick={() => insertField(tag)}
                          >
                            {`{{${tag}}}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </>
              )}

              {sidebarTab === 'table' && (
                <>
                  <span className="set-hint">Tick a column to show it, edit its heading, and reorder with the arrows.</span>
                  <div className="set-table-config">
                    {draft.columns.map((col, index) => (
                      <div key={col.id} className={`set-table-config-row ${col.visible ? '' : 'is-off'}`}>
                        <Checkbox checked={col.visible} onChange={(value) => setColumn(col.id, { visible: value })} label="" />
                        <div className="set-table-config-fields">
                          <span className="set-cell-sub">{col.label}</span>
                          <TextInput value={col.heading} placeholder={col.label} aria-label={`${col.label} heading`} onChange={(event) => setColumn(col.id, { heading: event.target.value })} />
                        </div>
                        <div className="set-row-actions">
                          <IconButton label={`Move ${col.label} left`} onClick={() => reorderColumn(index, -1)} disabled={index === 0}>
                            <LeftIcon size={14} />
                          </IconButton>
                          <IconButton label={`Move ${col.label} right`} onClick={() => reorderColumn(index, 1)} disabled={index === draft.columns.length - 1}>
                            <LeftIcon size={14} className="is-flip" />
                          </IconButton>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="set-add-column">
                    <SelectInput value={newColumn} options={EXTRA_COLUMNS} aria-label="Add column" onChange={(event) => setNewColumn(event.target.value)} />
                    <button type="button" className="set-btn is-soft is-sm" onClick={addColumn}>
                      <PlusIcon size={14} /> Add
                    </button>
                  </div>
                  <div className="set-field-group">
                    <div className="set-subhead">Total rows</div>
                    <div className="set-total-rows">
                      {['subtotal', 'discount', 'tax_amount', 'total'].map((key) => {
                        const on = draft.totalRows.includes(key)
                        return (
                          <button
                            key={key}
                            type="button"
                            className={`set-total-row-chip ${on ? 'is-on' : ''}`}
                            onClick={() => (on ? removeTotalRow(key) : addTotalRow(key))}
                          >
                            {on ? '✓ ' : '+ '}
                            {TOTAL_ROW_LABELS[key]}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

              {sidebarTab === 'bill' && (
                <>
                  <span className="set-hint">Values on this bill — mapped from your company profile and the document being printed.</span>
                  <div className="set-bill-fields">
                    {BILL_FIELDS.map((item) => (
                      <div key={item.key} className="set-bill-field">
                        <div className="set-bill-field-head">
                          <strong>{item.label}</strong>
                          <span className="set-bill-ok" title="Mapped">
                            ✓
                          </span>
                        </div>
                        <SelectInput
                          value={draft.billFields?.[item.key] || `{{${item.key}}}`}
                          options={[
                            { value: `{{${item.key}}}`, label: `${item.label} from company profile` },
                            { value: '{{company_name}}', label: 'Company Name' },
                            { value: '{{company_address}}', label: 'Company Address' },
                            { value: '{{company_phone}}', label: 'Company Phone' },
                            { value: '{{company_email}}', label: 'Company Email' },
                          ]}
                          onChange={(event) => setBillField(item.key, event.target.value)}
                        />
                        <span className="set-hint">Value: {profileValue(item.key) || 'Not set in company profile'}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </aside>

          <div className="set-builder-canvas">
            <div className="set-canvas-bar">
              <Checkbox checked={withData} onChange={setWithData} label="Show with my data" />
              <div className="set-canvas-tools">
                <button type="button" className="set-rte-btn is-b" title="Bold" onClick={() => format('bold')}>
                  B
                </button>
                <button type="button" className="set-rte-btn is-i" title="Italic" onClick={() => format('italic')}>
                  I
                </button>
                <button type="button" className="set-rte-btn is-u" title="Underline" onClick={() => format('underline')}>
                  U
                </button>
                <span className="set-tool-divider" />
                <button type="button" className="set-rte-btn" title="Align left" onClick={() => format('align-left')}>
                  Left
                </button>
                <button type="button" className="set-rte-btn" title="Align centre" onClick={() => format('align-center')}>
                  Centre
                </button>
                <button type="button" className="set-rte-btn" title="Align right" onClick={() => format('align-right')}>
                  Right
                </button>
              </div>
            </div>

            <div className="set-canvas-wrap">
              <div className="set-canvas-paper">
                <div className="set-canvas-blocks">
                  {draft.blocks.map((block, index) => (
                    <div key={block.id} className={`set-canvas-block is-${block.type}`}>
                      <div className="set-canvas-block-tools">
                        <IconButton label="Move block up" onClick={() => moveBlock(index, -1)} disabled={index === 0}>
                          <UpIcon size={13} />
                        </IconButton>
                        <IconButton label="Move block down" onClick={() => moveBlock(index, 1)} disabled={index === draft.blocks.length - 1}>
                          <DownIcon size={13} />
                        </IconButton>
                        <IconButton label="Delete block" tone="danger" onClick={() => removeBlock(block.id)}>
                          <TrashIcon size={13} />
                        </IconButton>
                      </div>
                      {block.type === 'col1' || block.type === 'col2' || block.type === 'col3' || block.type === 'col2-3-7' ? (
                        <div className={`set-canvas-cols is-${block.type}`}>
                          {Array.from({ length: block.type === 'col3' ? 3 : block.type === 'col1' ? 1 : 2 }, (_, colIndex) => (
                            <span key={colIndex} className="set-canvas-col">
                              {block.label} · column {colIndex + 1}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div
                          className="set-canvas-text"
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(event) => updateBlock(block.id, event.currentTarget.innerText)}
                        >
                          {(block.content || '').split('\n').map((line, lineIndex) => (
                            <p key={lineIndex}>{renderRichText(line, withData) || <br />}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {draft.blocks.length === 0 && (
                    <div className="set-canvas-empty">
                      <PrinterIcon size={24} />
                      <p>Add a block from the left sidebar or insert a field to start designing.</p>
                    </div>
                  )}
                </div>

                <div className="set-canvas-table">
                  <div className="set-tpl-tr is-head" style={{ gridTemplateColumns: `repeat(${Math.max(1, draft.columns.filter((col) => col.visible).length)}, minmax(0, 1fr))` }}>
                    {draft.columns.filter((col) => col.visible).map((col) => (
                      <span key={col.id}>{col.heading || col.label}</span>
                    ))}
                  </div>
                  {[1, 2].map((row) => (
                    <div key={row} className="set-tpl-tr" style={{ gridTemplateColumns: `repeat(${Math.max(1, draft.columns.filter((col) => col.visible).length)}, minmax(0, 1fr))` }}>
                      {draft.columns.filter((col) => col.visible).map((col, index) => (
                        <span key={col.id}>{index === 0 ? `Sample item ${row}` : '—'}</span>
                      ))}
                    </div>
                  ))}
                </div>

                {(draft.totalRows || []).length > 0 && (
                  <div className="set-tpl-totals">
                    {draft.totalRows.map((key) => (
                      <div key={key} className={key === 'total' ? 'is-grand' : ''}>
                        <span>{TOTAL_ROW_LABELS[key] || key}</span>
                        <span>{withData ? SAMPLE_VALUES[key] || '—' : `{{${key}}}`}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="set-canvas-foot">
                  {BILL_FIELDS.filter((item) => item.key === 'company_name' || item.key === 'company_address').map((item) => (
                    <span key={item.key}>
                      {withData ? profileValue(item.key) || SAMPLE_VALUES[item.key] : `{{${item.key}}}`}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={`Preview — ${draft.name || 'Untitled template'}`} size="lg">
          <div className="set-preview-wrap">
            <TemplateCanvas template={renderedForPreview} withData={withData} />
          </div>
        </Modal>
      </SetPage>
    )
  }

  return (
    <SetPage
      title="Print Templates"
      subtitle="Design the look of your invoices, quotations, orders and other printed documents."
      actions={
        <>
          <button type="button" className="set-btn is-primary" onClick={() => openEditor(null)}>
            <PlusIcon size={15} /> New Template
          </button>
          <button type="button" className="set-btn is-soft" onClick={openAi}>
            <SparkIcon size={15} /> AI Template Generator
          </button>
        </>
      }
    >
      <div className="set-toolbar">
        <div className="set-filter-pills">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={`set-preset-pill ${filter === category ? 'is-active' : ''}`}
              onClick={() => setFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <SearchInput value={search} onChange={setSearch} placeholder="Search templates..." className="set-grow" />
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState icon={<PrinterIcon size={22} />} title="No templates found" text="Try another category or search word, or create a new template." />
        </Card>
      ) : (
        <div className="set-tpl-grid">
          {filtered.map((tpl) => {
            const isDefault = tpl.isDefault || tpl.id === defaultSaved
            return (
              <article key={tpl.id} className={`set-tpl-card ${isDefault ? 'is-default' : ''}`}>
                <div className="set-tpl-thumb">
                  <TemplateCanvas template={tpl} withData compact />
                </div>
                <div className="set-tpl-card-body">
                  <div className="set-tpl-card-title">
                    <strong>{tpl.name}</strong>
                    {isDefault && <Badge tone="cyan">Default</Badge>}
                  </div>
                  <div className="set-tpl-card-meta">
                    <Badge tone="purple">{tpl.docType}</Badge>
                    <Badge tone="neutral">{tpl.paper}</Badge>
                  </div>
                  {tpl.description && <p>{tpl.description}</p>}
                  <div className="set-tpl-card-actions">
                    <button type="button" className="set-btn is-ghost is-sm" onClick={() => { setDraft(JSON.parse(JSON.stringify({ ...EMPTY_TEMPLATE, ...tpl }))); setWithData(false); setPreviewOpen(true) }}>
                      Preview
                    </button>
                    <button type="button" className="set-btn is-soft is-sm" onClick={() => openEditor(tpl)}>
                      {isDefault ? 'Use / Edit' : 'Edit'}
                    </button>
                    {isDefault ? (
                      <button type="button" className="set-btn is-ghost is-sm" disabled>
                        Set Default
                      </button>
                    ) : (
                      <button type="button" className="set-btn is-ghost is-sm" onClick={() => setDefault(tpl.id)}>
                        Set Default
                      </button>
                    )}
                    <IconButton label={`Delete ${tpl.name}`} tone="danger" onClick={() => removeTemplate(tpl.id)}>
                      <TrashIcon size={15} />
                    </IconButton>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Modal open={previewOpen && view === 'gallery'} onClose={() => setPreviewOpen(false)} title={`Preview — ${draft.name || 'Template'}`} size="lg">
        <div className="set-preview-wrap">
          <TemplateCanvas template={draft} withData={withData} />
        </div>
      </Modal>
    </SetPage>
  )
}

