import { useMemo, useRef, useState } from 'react'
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
  TutorialLink,
  TutorialModal,
  UpIcon,
  DownIcon,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import { EditIcon, PlusIcon } from '../icons.jsx'

/* ============================================================
   Shared Company & Document Sample Data
   ============================================================ */

function getCompanyValues(company, profile) {
  const p = profile && typeof profile === 'object' ? profile : {}
  const name = p.invoiceDisplayName || p.companyName || company?.name || 'Your Company Name'
  const phoneCode = p.phoneCode || company?.mobileCountryCode || '+91'
  const phoneNum = p.phone || company?.mobileNumber || '98765 43210'
  return {
    company_name: name,
    company_tagline: p.tagline || '',
    company_address: p.street || '123, Sample Street, Anna Salai',
    company_city: p.city || 'Chennai',
    company_state: p.state || 'Tamil Nadu',
    company_pincode: p.pincode || '600001',
    company_phone: `${phoneCode} ${phoneNum}`.trim(),
    company_email: p.email || 'billing@yourcompany.com',
    company_gstin: p.gstin || company?.gstin || '33ABCDE1234F1Z5',
    company_website: p.website || 'www.yourcompany.com',
    connect_id: p.connectId || 'LAB-MQ2A-85HP',
    logo: p.logo || '',
  }
}

const SAMPLE_DOC_VALUES = {
  customer_name: 'Sri Murugan Enterprises',
  customer_address: '45, Avinashi Road, Peelamedu',
  customer_city: 'Coimbatore',
  customer_state: 'Tamil Nadu',
  customer_gstin: '33AACCS1234B1Z9',
  customer_phone: '+91 90000 12345',
  customer_email: 'accounts@srimurugan.in',
  invoice_number: 'INV/2026-27/00042',
  po_number: 'PO/2026-27/00018',
  quote_number: 'QUO/2026-27/00027',
  delivery_number: 'DC/2026-27/00019',
  invoice_date: '30 Dec 2026',
  due_date: '29 Jan 2027',
  place_of_supply: 'Tamil Nadu (33)',
  payment_terms: 'NET 30',
  salesperson: 'Karthik R.',
  subtotal: '₹1,00,000.00',
  discount: '₹2,500.00',
  cgst_amount: '₹8,775.00',
  sgst_amount: '₹8,775.00',
  tax_amount: '₹17,550.00',
  total: '₹1,15,050.00',
  amount_paid: '₹50,000.00',
  balance_due: '₹65,050.00',
}

const SAMPLE_LINE_ITEMS = [
  {
    item: 'Laabam ERP Pro Suite',
    description: 'Annual multi-branch business license (5 users)',
    hsn: '998314',
    qty: '2',
    unit: 'Lic',
    rate: '₹25,000.00',
    discount: '₹1,000.00',
    tax: '18%',
    batch: 'B-2026-01',
    mrp: '₹28,000.00',
    expiry_date: 'Dec 2027',
    warehouse: 'Main',
    total: '₹57,820.00',
  },
  {
    item: 'Thermal Receipt Printer 80mm',
    description: 'High-speed USB + LAN POS thermal printer',
    hsn: '844332',
    qty: '3',
    unit: 'Nos',
    rate: '₹12,000.00',
    discount: '₹1,500.00',
    tax: '18%',
    batch: 'TP-8842',
    mrp: '₹13,500.00',
    expiry_date: '—',
    warehouse: 'Chennai',
    total: '₹40,710.00',
  },
  {
    item: 'Barcode Scanner Handheld',
    description: '2D wireless USB scanner with stand',
    hsn: '847160',
    qty: '2',
    unit: 'Nos',
    rate: '₹7,000.00',
    discount: '₹0.00',
    tax: '18%',
    batch: 'BS-4109',
    mrp: '₹8,200.00',
    expiry_date: '—',
    warehouse: 'Chennai',
    total: '₹16,520.00',
  },
]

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

const PRINT_TEMPLATE_STYLES = ['Standard', 'Classic', 'Modern', 'Compact', 'GST Tax Invoice', 'Thermal']
const PAPER_SIZES = ['A4', 'A5', 'Letter', 'Legal', 'Thermal 80mm', 'Thermal 4×6']

function defaultTemplateForModule(module) {
  if (module === 'Invoice') return 'GST Tax Invoice'
  if (module === 'Quotation' || module === 'Estimate') return 'Minimal Quotation'
  if (module === 'Purchase Order') return 'Purchase Order Standard'
  if (module === 'Delivery Note' || module === 'Delivery Order') return 'Delivery Note Classic'
  if (module === 'Product Label' || module === 'Carton Marking') return 'Thermal'
  if (module === 'Payslip' || module === 'Receipt' || module === 'Payment Voucher') return 'Compact'
  return 'Classic Invoice'
}

function seedPrintConfigs() {
  return PRINT_MODULES.map((module, index) => {
    const isLabel = module === 'Product Label' || module === 'Carton Marking'
    const paper = module === 'Payslip' ? 'A5' : module === 'Carton Marking' ? 'Thermal 4×6' : module === 'Product Label' ? 'Thermal 80mm' : 'A4'
    const orientation = isLabel ? 'Landscape' : 'Portrait'
    const printer = isLabel ? 'Warehouse Label Printer' : 'Default Printer'
    const template = defaultTemplateForModule(module)
    return {
      id: `pc-${index + 1}`,
      module,
      template,
      paper,
      orientation,
      printer,
      copies: 1,
      options: isLabel ? 'Confirm, Roll' : 'Confirm',
      autoPrint: false,
      showDialog: true,
      copiesData: [
        {
          label: 'Original',
          template,
          paper,
          printer,
          title: module === 'Invoice' ? 'Tax Invoice' : module,
          copyType: 'Original for Recipient',
          footer: 'Thank you for your business.',
          orientation,
          rollPaper: isLabel,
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

function normalizePrintConfig(config, validTemplates) {
  const printer = config.printer || 'Default Printer'
  const fallbackTpl = defaultTemplateForModule(config.module)
  const template = validTemplates.includes(config.template) ? config.template : fallbackTpl
  const copiesData = Array.isArray(config.copiesData) && config.copiesData.length > 0
    ? config.copiesData.map((copy, idx) => ({
        label: copy.label || (idx === 0 ? 'Original' : `Copy ${idx + 1}`),
        template: validTemplates.includes(copy.template) ? copy.template : template,
        paper: copy.paper || config.paper || 'A4',
        printer: copy.printer || printer,
        title: copy.title || config.module,
        copyType: copy.copyType || copy.label || 'Original',
        footer: copy.footer ?? 'Thank you for your business.',
        orientation: copy.orientation || config.orientation || 'Portrait',
        rollPaper: Boolean(copy.rollPaper),
      }))
    : [
        {
          label: 'Original',
          template,
          paper: config.paper || 'A4',
          printer,
          title: config.module,
          copyType: 'Original',
          footer: 'Thank you for your business.',
          orientation: config.orientation || 'Portrait',
          rollPaper: false,
        },
      ]
  return {
    ...config,
    template: copiesData[0].template,
    paper: copiesData[0].paper,
    orientation: copiesData[0].orientation,
    printer,
    copies: copiesData.length,
    copiesData,
  }
}

function blankCopy(label, moduleName, printer = 'Default Printer') {
  return {
    label,
    template: defaultTemplateForModule(moduleName),
    paper: 'A4',
    printer,
    title: moduleName === 'Invoice' ? 'Tax Invoice' : moduleName || 'Document',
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

function PrintPreview({ form, copyIndex, showConnectId, printDraft, companyValues }) {
  const copy = form.copiesData[copyIndex] || form.copiesData[0] || blankCopy('Original', form.module)
  const land = copy.orientation === 'Landscape'
  const isThermal = copy.rollPaper || String(copy.paper || '').toLowerCase().includes('thermal')
  const tplLower = String(copy.template || '').toLowerCase()
  const styleClass = tplLower.includes('modern')
    ? 'is-modern'
    : tplLower.includes('gst')
      ? 'is-gst'
      : tplLower.includes('compact')
        ? 'is-compact'
        : ''

  return (
    <div className={`set-print-preview ${land ? 'is-landscape' : ''} ${isThermal ? 'is-roll' : ''}`}>
      <div className={`set-print-paper ${styleClass}`}>
        <div className="set-print-top">
          <div className="set-print-brand">
            {companyValues.logo && <img src={companyValues.logo} alt="" className="set-print-logo" />}
            <div>
              <strong>{companyValues.company_name.toUpperCase()}</strong>
              <span>
                {companyValues.company_address}, {companyValues.company_city}, {companyValues.company_state} {companyValues.company_pincode}
              </span>
              <span>
                GSTIN: {companyValues.company_gstin} · {companyValues.company_phone}
              </span>
              {showConnectId && <span className="set-print-connect">Connect ID: {companyValues.connect_id}</span>}
            </div>
          </div>
          <div className="set-print-title">
            {printDraft && <em>DRAFT</em>}
            <strong>{copy.title || form.module}</strong>
            <span>{copy.copyType || copy.label}</span>
          </div>
        </div>

        <div className="set-print-meta">
          <span>
            <b>No:</b> INV/2026-27/00042
          </span>
          <span>
            <b>Date:</b> 30 Dec 2026
          </span>
          <span>
            <b>Template:</b> {copy.template}
          </span>
          <span>
            <b>Paper:</b> {copy.paper} · {copy.orientation}
          </span>
        </div>

        <div className="set-print-billto">
          <span>
            <b>Bill To:</b> {SAMPLE_DOC_VALUES.customer_name}
          </span>
          <span>
            {SAMPLE_DOC_VALUES.customer_city}, {SAMPLE_DOC_VALUES.customer_state} · GSTIN: {SAMPLE_DOC_VALUES.customer_gstin}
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
            <span>Laabam ERP Pro Suite</span>
            <span>2</span>
            <span>25,000.00</span>
            <span>57,820.00</span>
          </div>
          <div className="set-print-line">
            <span>Thermal Printer 80mm</span>
            <span>3</span>
            <span>12,000.00</span>
            <span>40,710.00</span>
          </div>
          <div className="set-print-line is-total">
            <span>Grand Total (incl. GST)</span>
            <span />
            <span />
            <span>₹1,15,050.00</span>
          </div>
        </div>

        <div className="set-print-foot">
          <span>{copy.footer || 'Thank you for your business.'}</span>
          <span>Authorised Signatory</span>
        </div>
      </div>
    </div>
  )
}

export function PrintConfigurations() {
  const { toast, company } = useSettingsCtx()
  const [saved, setSaved] = useSetting('printConfig', PRINT_CONFIG_SEED)
  const [savedTemplates] = useSetting('printTemplates', TEMPLATE_SEEDS)
  const [profile] = useSetting('companyProfile', {})

  const templateOptions = useMemo(() => {
    const customNames = Array.isArray(savedTemplates) ? savedTemplates.map((t) => t.name).filter(Boolean) : []
    return Array.from(new Set([...customNames, ...PRINT_TEMPLATE_STYLES]))
  }, [savedTemplates])

  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => ({
    ...PRINT_CONFIG_SEED,
    ...saved,
    configs: (saved?.configs || PRINT_CONFIG_SEED.configs).map((c) => normalizePrintConfig(c, templateOptions)),
  }))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft({
      ...PRINT_CONFIG_SEED,
      ...saved,
      configs: (saved?.configs || PRINT_CONFIG_SEED.configs).map((c) => normalizePrintConfig(c, templateOptions)),
    })
  }

  const [modalOpen, setModalOpen] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_PRINT_FORM)
  const [previewCopyIdx, setPreviewCopyIdx] = useState(0)
  const [error, setError] = useState('')

  const companyValues = useMemo(() => getCompanyValues(company, profile), [company, profile])

  const persist = (next) => {
    setDraft(next)
    setSaved(next)
  }

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...EMPTY_PRINT_FORM, copiesData: [blankCopy('Original', EMPTY_PRINT_FORM.module)] })
    setPreviewCopyIdx(0)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (config) => {
    const norm = normalizePrintConfig(config, templateOptions)
    setEditingId(norm.id)
    setForm({
      module: norm.module,
      copies: norm.copies,
      autoPrint: !!norm.autoPrint,
      showDialog: norm.showDialog !== false,
      copiesData: norm.copiesData.map((c) => ({ ...c })),
    })
    setPreviewCopyIdx(0)
    setError('')
    setModalOpen(true)
  }

  const setFormField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const setModule = (value) => {
    setForm((prev) => ({
      ...prev,
      module: value,
      copiesData: (prev.copiesData || []).map((copy) =>
        !copy.title || copy.title === prev.module || copy.title === 'Tax Invoice'
          ? { ...copy, title: value === 'Invoice' ? 'Tax Invoice' : value, template: defaultTemplateForModule(value) }
          : copy,
      ),
    }))
  }

  const setCopies = (value) => {
    const count = Math.max(1, Math.min(5, Number(value) || 1))
    setForm((prev) => {
      const current = prev.copiesData || []
      const next = Array.from({ length: count }, (_, index) => {
        if (current[index]) return current[index]
        const label =
          count === 1
            ? 'Original'
            : index === 0
              ? 'Original'
              : index === 1
                ? 'Duplicate'
                : index === 2
                  ? 'Triplicate'
                  : `Copy ${index + 1}`
        const base = current[0] || blankCopy('Original', prev.module)
        return { ...base, label, copyType: `${label} Copy` }
      })
      return { ...prev, copies: count, copiesData: next }
    })
    setPreviewCopyIdx((idx) => Math.min(idx, count - 1))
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
    const existingPrinter = editingId ? draft.configs.find((item) => item.id === editingId)?.printer : null
    const record = {
      id: editingId || uid('pc'),
      module: form.module,
      template: first.template,
      paper: first.paper,
      orientation: first.orientation,
      printer: existingPrinter || first.printer || 'Default Printer',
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

  const activeCopy = form.copiesData?.[previewCopyIdx] || form.copiesData?.[0] || blankCopy('Original', form.module)

  return (
    <SetPage
      title="Print Configurations"
      subtitle="Choose the template, paper, printer and copies used for each document you print."
      actions={
        <>
          <TutorialLink onClick={() => setTutorialOpen(true)} />
          <button type="button" className="set-btn is-primary" onClick={openCreate}>
            <PlusIcon size={15} /> New Configuration
          </button>
        </>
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
                  <td>
                    <Badge tone="blue">{config.template}</Badge>
                  </td>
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
                  <strong>Copy Settings</strong>
                  <Badge tone="cyan">Copy {index + 1}</Badge>
                </div>
                <Grid cols={2}>
                  <Field label={`Copy Label (${index + 1})`} required>
                    <TextInput value={copy.label} placeholder="e.g. Original" onChange={(event) => setCopyField(index, 'label', event.target.value)} />
                  </Field>
                  <Field label="Print Template" required>
                    <SelectInput value={copy.template} options={templateOptions} onChange={(event) => setCopyField(index, 'template', event.target.value)} />
                  </Field>
                  <Field label="Printer" hint="Printer is assigned on the device that prints the document.">
                    <TextInput value={copy.printer || 'Default Printer'} readOnly disabled />
                  </Field>
                  <Field label="Paper Size" required>
                    <SelectInput value={copy.paper} options={PAPER_SIZES} onChange={(event) => setCopyField(index, 'paper', event.target.value)} />
                  </Field>
                  <Field label="Document Title (right header)">
                    <TextInput value={copy.title} placeholder="e.g. Tax Invoice" onChange={(event) => setCopyField(index, 'title', event.target.value)} />
                  </Field>
                  <Field label="Copy Type (subtitle)">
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
            <div className="set-print-preview-head">
              <div className="set-subhead">Live Document Preview</div>
              {form.copiesData.length > 1 && (
                <div className="set-print-copy-tabs">
                  {form.copiesData.map((copy, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`set-preset-pill ${previewCopyIdx === idx ? 'is-active' : ''}`}
                      onClick={() => setPreviewCopyIdx(idx)}
                    >
                      {copy.label || `Copy ${idx + 1}`}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <PrintPreview
              form={form}
              copyIndex={previewCopyIdx}
              showConnectId={!!draft.showConnectId}
              printDraft={!!draft.printDraft}
              companyValues={companyValues}
            />
            <span className="set-hint">
              Preview uses your company profile + sample line items. Showing: {activeCopy.label} · {activeCopy.paper} · {activeCopy.orientation}
            </span>
          </div>
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Print Configurations Tutorial"
        subtitle="Choose the template, paper, printer and copies used for each document you print."
        steps={[
          <>
            <strong>Set the global print options.</strong> Decide whether your Laabam Connect ID and a DRAFT watermark
            appear on printouts.
          </>,
          <>
            <strong>Add or edit a configuration.</strong> Pick the module type and number of copies, then set the copy
            label, template, paper size, orientation, title and footer for each copy.
          </>,
          <>
            <strong>Check the live preview.</strong> Switch between copies in the preview on the right as you adjust settings before
            you save.
          </>,
        ]}
        tip="Each document module can have its own configuration; any custom template you create in Print Templates is available here."
      />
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
  'CIPL',
  'Service Job',
]

const TEMPLATE_PAPERS = ['A4', 'A5', 'Letter', 'Legal', 'Thermal 80mm', 'Thermal 4×6']

const ACCENT_COLORS = [
  { id: '#0891b2', label: 'Ocean Cyan' },
  { id: '#2563eb', label: 'Royal Blue' },
  { id: '#0f172a', label: 'Slate Ink' },
  { id: '#059669', label: 'Emerald' },
  { id: '#4f46e5', label: 'Indigo' },
]

const HEADER_STYLES = [
  { value: 'clean', label: 'Clean Accent' },
  { value: 'banner', label: 'Accent Banner' },
  { value: 'boxed', label: 'Formal GST Box' },
]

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
      ['po_number', 'PO Number'],
      ['quote_number', 'Quotation Number'],
      ['delivery_number', 'Delivery Challan No.'],
      ['invoice_date', 'Document Date'],
      ['due_date', 'Due / Valid Date'],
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

const TOTAL_ROW_LABELS = {
  subtotal: 'Subtotal',
  discount: 'Discount',
  tax_amount: 'Tax (GST)',
  total: 'Grand Total',
  amount_paid: 'Amount Paid',
  balance_due: 'Balance Due',
}

function makeColCell(content = '', opts = {}) {
  return {
    content,
    align: opts.align || 'left',
    bold: Boolean(opts.bold),
    italic: Boolean(opts.italic),
    underline: Boolean(opts.underline),
    size: opts.size || 'md',
  }
}

function colCountForType(type) {
  if (type === 'col3') return 3
  if (type === 'col2' || type === 'col2-3-7') return 2
  return 1
}

function makeSeedTemplates() {
  return [
    {
      id: 'tpl-classic-invoice',
      name: 'Classic Invoice',
      docType: 'Invoice',
      paper: 'A4',
      description: 'Clean, GST-ready tax invoice with a two-column header and signatory footer.',
      headerStyle: 'clean',
      accentColor: '#0891b2',
      showLogo: true,
      showSignature: true,
      showBankDetails: true,
      isDefault: true,
      blocks: [
        {
          id: 'blk-ci-1',
          type: 'col2',
          label: '2 Columns',
          columns: [
            makeColCell('{{company_name}}\n{{company_address}}, {{company_city}}, {{company_state}} - {{company_pincode}}\nGSTIN: {{company_gstin}}\n{{company_phone}} · {{company_email}}'),
            makeColCell('TAX INVOICE\nInvoice No: {{invoice_number}}\nDate: {{invoice_date}}\nDue Date: {{due_date}}', { align: 'right', bold: true }),
          ],
        },
        {
          id: 'blk-ci-2',
          type: 'col2',
          label: '2 Columns',
          columns: [
            makeColCell('BILL TO\n{{customer_name}}\n{{customer_address}}, {{customer_city}}, {{customer_state}}\nGSTIN: {{customer_gstin}}'),
            makeColCell('Place of Supply: {{place_of_supply}}\nPayment Terms: {{payment_terms}}\nSalesperson: {{salesperson}}', { align: 'right' }),
          ],
        },
      ],
      columns: DEFAULT_COLUMNS.map((c) => ({ ...c })),
      totalRows: ['subtotal', 'tax_amount', 'total'],
      billFields: {
        company_name: '{{company_name}}',
        company_address: '{{company_address}}',
        company_phone: '{{company_phone}}',
        company_email: '{{company_email}}',
      },
    },
    {
      id: 'tpl-modern-invoice',
      name: 'Modern Invoice',
      docType: 'Invoice',
      paper: 'A4',
      description: 'Bold accent header with three-column summary, discount row and payment details.',
      headerStyle: 'banner',
      accentColor: '#2563eb',
      showLogo: true,
      showSignature: true,
      showBankDetails: true,
      isDefault: false,
      blocks: [
        {
          id: 'blk-mi-1',
          type: 'col2-3-7',
          label: '2 Columns 3/7',
          columns: [
            makeColCell('INVOICE\n{{invoice_number}}', { bold: true, size: 'lg' }),
            makeColCell('{{company_name}}\n{{company_address}}, {{company_city}} {{company_pincode}}\n{{company_phone}} · {{company_email}} · GSTIN: {{company_gstin}}', { align: 'right' }),
          ],
        },
        {
          id: 'blk-mi-2',
          type: 'col3',
          label: '3 Columns',
          columns: [
            makeColCell('Billed To\n{{customer_name}}\n{{customer_address}}, {{customer_city}}'),
            makeColCell('Contact\n{{customer_phone}}\n{{customer_email}}\nGSTIN: {{customer_gstin}}'),
            makeColCell('Invoice Date: {{invoice_date}}\nDue Date: {{due_date}}\nTerms: {{payment_terms}}', { align: 'right' }),
          ],
        },
      ],
      columns: DEFAULT_COLUMNS.map((c) => ({ ...c, visible: c.id !== 'hsn' })),
      totalRows: ['subtotal', 'discount', 'tax_amount', 'total'],
      billFields: {
        company_name: '{{company_name}}',
        company_address: '{{company_address}}',
        company_phone: '{{company_phone}}',
        company_email: '{{company_email}}',
      },
    },
    {
      id: 'tpl-gst-invoice',
      name: 'GST Tax Invoice',
      docType: 'Invoice',
      paper: 'A4',
      description: 'Formal GST-compliant layout with HSN/SAC codes, seller & buyer GSTIN and balance due.',
      headerStyle: 'boxed',
      accentColor: '#0f172a',
      showLogo: true,
      showSignature: true,
      showBankDetails: true,
      isDefault: false,
      blocks: [
        {
          id: 'blk-gi-1',
          type: 'col2',
          label: '2 Columns',
          columns: [
            makeColCell('{{company_name}}\n{{company_address}}, {{company_city}}, {{company_state}} - {{company_pincode}}\nGSTIN: {{company_gstin}} | Phone: {{company_phone}}'),
            makeColCell('TAX INVOICE\nInvoice No: {{invoice_number}}\nDated: {{invoice_date}}\nPlace of Supply: {{place_of_supply}}', { align: 'right', bold: true }),
          ],
        },
        {
          id: 'blk-gi-2',
          type: 'col2',
          label: '2 Columns',
          columns: [
            makeColCell('Buyer (Bill To)\n{{customer_name}}\n{{customer_address}}, {{customer_city}}, {{customer_state}}\nBuyer GSTIN: {{customer_gstin}}'),
            makeColCell('Payment Terms: {{payment_terms}}\nDue Date: {{due_date}}\nSalesperson: {{salesperson}}', { align: 'right' }),
          ],
        },
      ],
      columns: DEFAULT_COLUMNS.map((c) => ({ ...c })),
      totalRows: ['subtotal', 'tax_amount', 'total', 'amount_paid', 'balance_due'],
      billFields: {
        company_name: '{{company_name}}',
        company_address: '{{company_address}}',
        company_phone: '{{company_phone}}',
        company_email: '{{company_email}}',
      },
    },
    {
      id: 'tpl-minimal-quotation',
      name: 'Minimal Quotation',
      docType: 'Quotation',
      paper: 'A4',
      description: 'Simple quotation layout with prepared-for details, validity date and acceptance line.',
      headerStyle: 'clean',
      accentColor: '#059669',
      showLogo: true,
      showSignature: true,
      showBankDetails: false,
      isDefault: false,
      blocks: [
        {
          id: 'blk-mq-1',
          type: 'col2',
          label: '2 Columns',
          columns: [
            makeColCell('{{company_name}}\n{{company_address}}, {{company_city}}\n{{company_phone}} · {{company_email}}'),
            makeColCell('QUOTATION\nQuote No: {{quote_number}}\nDate: {{invoice_date}}\nValid Until: {{due_date}}', { align: 'right', bold: true }),
          ],
        },
        {
          id: 'blk-mq-2',
          type: 'text',
          label: 'Text',
          content: 'Prepared For: {{customer_name}} · {{customer_address}}, {{customer_city}} · {{customer_phone}}',
          align: 'left',
          bold: false,
        },
      ],
      columns: DEFAULT_COLUMNS.map((c) => ({ ...c, visible: c.id !== 'hsn' })),
      totalRows: ['subtotal', 'discount', 'tax_amount', 'total'],
      billFields: {
        company_name: '{{company_name}}',
        company_address: '{{company_address}}',
        company_phone: '{{company_phone}}',
        company_email: '{{company_email}}',
      },
    },
    {
      id: 'tpl-purchase-order',
      name: 'Purchase Order Standard',
      docType: 'Purchase Order',
      paper: 'A4',
      description: 'Vendor purchase order with supplier address, delivery warehouse and tax summary.',
      headerStyle: 'boxed',
      accentColor: '#4f46e5',
      showLogo: true,
      showSignature: true,
      showBankDetails: false,
      isDefault: false,
      blocks: [
        {
          id: 'blk-po-1',
          type: 'col2',
          label: '2 Columns',
          columns: [
            makeColCell('{{company_name}}\n{{company_address}}, {{company_city}}, {{company_state}} - {{company_pincode}}\nGSTIN: {{company_gstin}}'),
            makeColCell('PURCHASE ORDER\nPO No: {{po_number}}\nOrder Date: {{invoice_date}}\nExpected Delivery: {{due_date}}', { align: 'right', bold: true }),
          ],
        },
        {
          id: 'blk-po-2',
          type: 'col2',
          label: '2 Columns',
          columns: [
            makeColCell('Vendor\n{{customer_name}}\n{{customer_address}}, {{customer_city}}\nGSTIN: {{customer_gstin}}'),
            makeColCell('Deliver To\n{{company_name}} — Main Warehouse\n{{company_address}}, {{company_city}}\nPayment Terms: {{payment_terms}}', { align: 'right' }),
          ],
        },
      ],
      columns: DEFAULT_COLUMNS.map((c) => ({ ...c })),
      totalRows: ['subtotal', 'tax_amount', 'total'],
      billFields: {
        company_name: '{{company_name}}',
        company_address: '{{company_address}}',
        company_phone: '{{company_phone}}',
        company_email: '{{company_email}}',
      },
    },
    {
      id: 'tpl-delivery-note',
      name: 'Delivery Note Classic',
      docType: 'Delivery Note',
      paper: 'A4',
      description: 'Dispatch challan with consignee details, item quantities and receiver acknowledgement.',
      headerStyle: 'clean',
      accentColor: '#0891b2',
      showLogo: true,
      showSignature: true,
      showBankDetails: false,
      isDefault: false,
      blocks: [
        {
          id: 'blk-dn-1',
          type: 'col2',
          label: '2 Columns',
          columns: [
            makeColCell('{{company_name}}\n{{company_address}}, {{company_city}}, {{company_state}}\n{{company_phone}} · GSTIN: {{company_gstin}}'),
            makeColCell('DELIVERY CHALLAN\nChallan No: {{delivery_number}}\nDispatch Date: {{invoice_date}}\nOrder Ref: {{invoice_number}}', { align: 'right', bold: true }),
          ],
        },
        {
          id: 'blk-dn-2',
          type: 'text',
          label: 'Text',
          content: 'Consignee: {{customer_name}}\nDelivery Address: {{customer_address}}, {{customer_city}}, {{customer_state}} · {{customer_phone}}',
          align: 'left',
          bold: false,
        },
      ],
      columns: [
        { id: 'item', label: 'Item', heading: 'Item', visible: true },
        { id: 'description', label: 'Description', heading: 'Description', visible: true },
        { id: 'hsn', label: 'HSN/SAC', heading: 'HSN/SAC', visible: true },
        { id: 'unit', label: 'Unit', heading: 'Unit', visible: true },
        { id: 'qty', label: 'Quantity', heading: 'Qty', visible: true },
      ],
      totalRows: [],
      billFields: {
        company_name: '{{company_name}}',
        company_address: '{{company_address}}',
        company_phone: '{{company_phone}}',
        company_email: '{{company_email}}',
      },
    },
  ]
}

const TEMPLATE_SEEDS = makeSeedTemplates()
const SEED_MAP = Object.fromEntries(TEMPLATE_SEEDS.map((t) => [t.id, t]))

function isLegacyBrokenSeed(tpl) {
  if (!tpl || !SEED_MAP[tpl.id]) return false
  const blocks = tpl.blocks || []
  return blocks.some((b) => (b.type === 'col1' || b.type === 'col2' || b.type === 'col3' || b.type === 'col2-3-7') && !Array.isArray(b.columns))
}

function normalizeBlock(block) {
  if (block.type === 'col1' || block.type === 'col2' || block.type === 'col3' || block.type === 'col2-3-7') {
    const count = colCountForType(block.type)
    const existingCols = Array.isArray(block.columns) ? block.columns : []
    const columns = Array.from({ length: count }, (_, idx) => {
      const c = existingCols[idx]
      return c ? makeColCell(c.content ?? '', c) : makeColCell(idx === 0 && block.content ? block.content : '')
    })
    return { ...block, columns }
  }
  return {
    ...block,
    content: block.content ?? '',
    align: block.align || 'left',
    bold: Boolean(block.bold),
    italic: Boolean(block.italic),
    underline: Boolean(block.underline),
    size: block.size || 'md',
  }
}

function normalizeTemplate(tpl) {
  if (!tpl || typeof tpl !== 'object') return TEMPLATE_SEEDS[0]
  if (isLegacyBrokenSeed(tpl)) {
    return { ...SEED_MAP[tpl.id], isDefault: !!tpl.isDefault }
  }
  const seed = SEED_MAP[tpl.id]
  return {
    ...tpl,
    headerStyle: tpl.headerStyle || seed?.headerStyle || 'clean',
    accentColor: tpl.accentColor || seed?.accentColor || '#0891b2',
    showLogo: tpl.showLogo !== undefined ? tpl.showLogo : true,
    showSignature: tpl.showSignature !== undefined ? tpl.showSignature : true,
    showBankDetails: tpl.showBankDetails !== undefined ? tpl.showBankDetails : tpl.docType === 'Invoice',
    blocks: (tpl.blocks || []).map(normalizeBlock),
    columns: (tpl.columns || DEFAULT_COLUMNS).map((c) => ({ ...c })),
    totalRows: Array.isArray(tpl.totalRows) ? tpl.totalRows : ['subtotal', 'tax_amount', 'total'],
    billFields: tpl.billFields || {
      company_name: '{{company_name}}',
      company_address: '{{company_address}}',
      company_phone: '{{company_phone}}',
      company_email: '{{company_email}}',
    },
  }
}

function renderRichText(content, withData, mergeValues) {
  if (!content) return null
  const parts = String(content).split(/(\{\{[a-z0-9_]+\}\})/g)
  return parts.map((part, index) => {
    const match = /^\{\{([a-z0-9_]+)\}\}$/.exec(part)
    if (match) {
      const tag = match[1]
      if (withData) {
        const value = mergeValues[tag] ?? `{{${tag}}}`
        return (
          <span key={index} className="set-tpl-resolved">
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

function cellClasses(cell) {
  return [
    cell.bold ? 'is-bold' : '',
    cell.italic ? 'is-italic' : '',
    cell.underline ? 'is-underline' : '',
    cell.size === 'lg' ? 'is-lg' : cell.size === 'sm' ? 'is-sm' : '',
    cell.align === 'right' ? 'is-right' : cell.align === 'center' ? 'is-center' : 'is-left',
  ]
    .filter(Boolean)
    .join(' ')
}

function sampleCellValue(col, rowIdx, withData) {
  const row = SAMPLE_LINE_ITEMS[rowIdx % SAMPLE_LINE_ITEMS.length]
  const id = String(col.id || col.label || '').toLowerCase()
  if (!withData) {
    if (id === 'item') return `{{item_${rowIdx + 1}}}`
    if (id === 'description') return `{{description}}`
    if (id === 'hsn') return `{{hsn_sac}}`
    if (id === 'qty') return `{{qty}}`
    if (id === 'rate') return `{{rate}}`
    if (id === 'tax') return `{{tax}}`
    if (id === 'discount') return `{{discount}}`
    if (id === 'unit') return `{{unit}}`
    if (id === 'batch') return `{{batch}}`
    if (id === 'mrp') return `{{mrp}}`
    if (id === 'expiry_date') return `{{expiry}}`
    if (id === 'warehouse') return `{{warehouse}}`
    if (id === 'total') return `{{line_total}}`
    return `{{${id}}}`
  }
  if (id === 'item') return row.item
  if (id === 'description') return row.description
  if (id === 'hsn') return row.hsn
  if (id === 'qty') return row.qty
  if (id === 'rate') return row.rate
  if (id === 'tax') return row.tax
  if (id === 'discount') return row.discount
  if (id === 'unit') return row.unit
  if (id === 'batch') return row.batch
  if (id === 'mrp') return row.mrp
  if (id === 'expiry_date') return row.expiry_date
  if (id === 'warehouse') return row.warehouse
  if (id === 'total') return row.total
  return '—'
}

function columnAlignment(col) {
  const id = String(col.id || '').toLowerCase()
  if (['rate', 'discount', 'tax', 'mrp', 'total'].includes(id)) return 'is-right'
  if (['hsn', 'qty', 'unit'].includes(id)) return 'is-center'
  return 'is-left'
}

function gridWeights(columns) {
  return columns
    .map((col) => {
      const id = String(col.id || '').toLowerCase()
      if (id === 'item') return '1.5fr'
      if (id === 'description') return '2.1fr'
      if (id === 'qty' || id === 'unit' || id === 'tax') return '0.65fr'
      if (id === 'hsn') return '0.85fr'
      return '1fr'
    })
    .join(' ')
}

function TemplateCanvas({ template, withData, mergeValues, defaultSignature, compact }) {
  const tpl = normalizeTemplate(template)
  const columns = (tpl.columns || DEFAULT_COLUMNS).filter((col) => col.visible)
  const rows = compact ? [0, 1] : [0, 1, 2]
  const colTemplate = gridWeights(columns)
  const accent = tpl.accentColor || '#0891b2'
  const paperClass = String(tpl.paper || 'A4').replace(/[^a-z0-9]/gi, '').toLowerCase()

  const resolvedBill = (key) => {
    const raw = tpl.billFields?.[key] || `{{${key}}}`
    if (!withData) return raw
    return raw.replace(/\{\{([a-z0-9_]+)\}\}/g, (_, tag) => mergeValues[tag] ?? `{{${tag}}}`)
  }

  return (
    <div
      className={`set-tpl-paper ${compact ? 'is-compact' : ''} is-${paperClass} is-style-${tpl.headerStyle || 'clean'}`}
      style={{ '--tpl-accent': accent }}
    >
      <div className="set-tpl-accent-bar" />

      {tpl.showLogo && (
        <div className="set-tpl-logo-strip">
          {mergeValues.logo ? (
            <img src={mergeValues.logo} alt="" className="set-tpl-logo-img" />
          ) : (
            <span className="set-tpl-logo-mark">{(mergeValues.company_name || 'LB').slice(0, 2).toUpperCase()}</span>
          )}
          <div className="set-tpl-logo-text">
            <strong>{resolvedBill('company_name')}</strong>
            <span>
              {resolvedBill('company_phone')} · {resolvedBill('company_email')}
            </span>
          </div>
          <span className="set-tpl-doc-pill">{tpl.docType || 'Document'}</span>
        </div>
      )}

      <div className="set-tpl-blocks">
        {(tpl.blocks || []).map((block) => {
          if (block.type === 'col1' || block.type === 'col2' || block.type === 'col3' || block.type === 'col2-3-7') {
            return (
              <div key={block.id} className={`set-tpl-block is-col is-${block.type}`}>
                {(block.columns || []).map((col, idx) => (
                  <div key={idx} className={`set-tpl-col-cell ${cellClasses(col)}`}>
                    {(col.content || '').split('\n').map((line, lIdx) => (
                      <p key={lIdx}>{renderRichText(line, withData, mergeValues) || <span className="set-tpl-placeholder">Empty column</span>}</p>
                    ))}
                  </div>
                ))}
              </div>
            )
          }
          return (
            <div key={block.id} className={`set-tpl-block is-text ${block.type === 'link' ? 'is-link' : ''} ${cellClasses(block)}`}>
              {(block.content || '').split('\n').map((line, index) => (
                <p key={index}>{renderRichText(line, withData, mergeValues) || <span className="set-tpl-placeholder">Empty text block</span>}</p>
              ))}
            </div>
          )
        })}
      </div>

      {columns.length > 0 && (
        <div className="set-tpl-table">
          <div className="set-tpl-tr is-head" style={{ gridTemplateColumns: colTemplate }}>
            {columns.map((col) => (
              <span key={col.id} className={columnAlignment(col)}>
                {col.heading || col.label}
              </span>
            ))}
          </div>
          {rows.map((rowIdx) => (
            <div key={rowIdx} className="set-tpl-tr" style={{ gridTemplateColumns: colTemplate }}>
              {columns.map((col) => (
                <span key={col.id} className={columnAlignment(col)}>
                  {sampleCellValue(col, rowIdx, withData)}
                </span>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="set-tpl-summary-row">
        <div className="set-tpl-notes-col">
          {tpl.showBankDetails && (
            <div className="set-tpl-bank">
              <strong>Bank Details</strong>
              <span>HDFC Bank · A/C: 50200012345678 · IFSC: HDFC0000123</span>
            </div>
          )}
          <div className="set-tpl-terms">
            <strong>Terms &amp; Notes</strong>
            <span>{resolvedBill('company_address')}</span>
          </div>
        </div>

        {(tpl.totalRows || []).length > 0 && (
          <div className="set-tpl-totals">
            {(tpl.totalRows || []).map((key) => (
              <div key={key} className={key === 'total' ? 'is-grand' : ''}>
                <span>{TOTAL_ROW_LABELS[key] || key}</span>
                <span>{withData ? mergeValues[key] || '—' : `{{${key}}}`}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="set-tpl-footer">
        <div className="set-tpl-foot-bill">
          <span>{resolvedBill('company_name')}</span>
          <span>{resolvedBill('company_email')}</span>
        </div>
        {tpl.showSignature && (
          <div className="set-tpl-signatory">
            {defaultSignature?.image ? (
              <img src={defaultSignature.image} alt="" className="set-tpl-sig-img" />
            ) : (
              <div className="set-tpl-sig-line" />
            )}
            <span>{defaultSignature?.name || 'Authorised Signatory'}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function seedBlocks() {
  return [
    {
      id: uid('blk'),
      type: 'col2',
      label: '2 Columns',
      columns: [
        makeColCell('{{company_name}}\n{{company_address}}, {{company_city}}\n{{company_phone}} · {{company_email}}'),
        makeColCell('TAX INVOICE\n{{invoice_number}}\nDate: {{invoice_date}}', { align: 'right', bold: true }),
      ],
    },
    {
      id: uid('blk'),
      type: 'text',
      label: 'Text',
      content: 'Bill To: {{customer_name}}\n{{customer_address}}, {{customer_city}}',
      align: 'left',
      bold: false,
    },
  ]
}

const EMPTY_TEMPLATE = {
  name: '',
  docType: 'Invoice',
  paper: 'A4',
  description: '',
  headerStyle: 'clean',
  accentColor: '#0891b2',
  showLogo: true,
  showSignature: true,
  showBankDetails: true,
  blocks: [],
  columns: DEFAULT_COLUMNS.map((col) => ({ ...col })),
  totalRows: ['subtotal', 'tax_amount', 'total'],
  billFields: {
    company_name: '{{company_name}}',
    company_address: '{{company_address}}',
    company_phone: '{{company_phone}}',
    company_email: '{{company_email}}',
  },
}

export function PrintTemplates() {
  const { toast, company } = useSettingsCtx()
  const [saved, setSaved] = useSetting('printTemplates', TEMPLATE_SEEDS)
  const [defaultSaved, setDefaultSaved] = useSetting('defaultPrintTemplate', 'tpl-classic-invoice')
  const [profile] = useSetting('companyProfile', {})
  const [signatures] = useSetting('signatures', [])

  const [view, setView] = useState('gallery')
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState(EMPTY_TEMPLATE)
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [sidebarTab, setSidebarTab] = useState('blocks')
  const [fieldSearch, setFieldSearch] = useState('')
  const [withData, setWithData] = useState(true)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewTemplate, setPreviewTemplate] = useState(null)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [newColumn, setNewColumn] = useState('Discount')
  const [error, setError] = useState('')

  // Tracks which block (and column index if multi-column) is currently selected for formatting & tag insertion.
  const [activeTarget, setActiveTarget] = useState({ blockId: null, colIdx: null })
  const activeTextareaRef = useRef(null)
  const previewPrintRef = useRef(null)

  const templates = useMemo(() => {
    const raw = Array.isArray(saved) && saved.length ? saved : TEMPLATE_SEEDS
    return raw.map(normalizeTemplate)
  }, [saved])

  const mergeValues = useMemo(
    () => ({ ...SAMPLE_DOC_VALUES, ...getCompanyValues(company, profile) }),
    [company, profile],
  )

  const defaultSignature = useMemo(() => {
    if (!Array.isArray(signatures) || signatures.length === 0) return null
    return signatures.find((s) => s.isDefault) || signatures[0]
  }, [signatures])

  const categories = useMemo(() => ['All', ...Array.from(new Set(templates.map((tpl) => tpl.docType)))], [templates])

  const filtered = templates.filter((tpl) => {
    if (filter !== 'All' && tpl.docType !== filter) return false
    const q = search.trim().toLowerCase()
    if (q && !`${tpl.name} ${tpl.docType} ${tpl.paper}`.toLowerCase().includes(q)) return false
    return true
  })

  const openEditor = (template) => {
    setEditingId(template ? template.id : null)
    const nextDraft = template
      ? normalizeTemplate(JSON.parse(JSON.stringify({ ...EMPTY_TEMPLATE, ...template })))
      : normalizeTemplate({ ...EMPTY_TEMPLATE, blocks: seedBlocks(), columns: DEFAULT_COLUMNS.map((col) => ({ ...col })) })
    setDraft(nextDraft)
    const firstBlock = nextDraft.blocks[0]
    setActiveTarget({
      blockId: firstBlock?.id || null,
      colIdx: firstBlock?.columns ? 0 : null,
    })
    setSidebarTab('blocks')
    setFieldSearch('')
    setWithData(false)
    setError('')
    setView('editor')
  }

  const openAi = (preserveEditing = false) => {
    if (!preserveEditing) setEditingId(null)
    const docType = preserveEditing ? draft.docType || 'Invoice' : 'Invoice'
    const numTag = docType === 'Purchase Order' ? '{{po_number}}' : docType === 'Quotation' ? '{{quote_number}}' : '{{invoice_number}}'
    const blocks = [
      {
        id: uid('blk'),
        type: 'col2-3-7',
        label: '2 Columns 3/7',
        columns: [
          makeColCell(`${docType.toUpperCase()}\n${numTag}\nDate: {{invoice_date}}`, { bold: true, size: 'lg' }),
          makeColCell('{{company_name}}\n{{company_address}}, {{company_city}} {{company_pincode}}\nGSTIN: {{company_gstin}} · {{company_phone}}', { align: 'right' }),
        ],
      },
      {
        id: uid('blk'),
        type: 'col2',
        label: '2 Columns',
        columns: [
          makeColCell('Bill To\n{{customer_name}}\n{{customer_address}}, {{customer_city}}\n{{customer_phone}} · GSTIN: {{customer_gstin}}'),
          makeColCell('Place of Supply: {{place_of_supply}}\nPayment Terms: {{payment_terms}}\nDue Date: {{due_date}}', { align: 'right' }),
        ],
      },
    ]
    setDraft((prev) => ({
      ...(preserveEditing ? prev : EMPTY_TEMPLATE),
      name: preserveEditing && prev.name ? prev.name : 'AI Smart Invoice',
      docType,
      paper: preserveEditing ? prev.paper : 'A4',
      headerStyle: 'banner',
      accentColor: '#2563eb',
      showLogo: true,
      showSignature: true,
      showBankDetails: docType === 'Invoice',
      description: 'AI-structured layout with clear party header, itemised GST table and payment summary.',
      blocks,
      columns: DEFAULT_COLUMNS.map((col) => ({ ...col, visible: true })),
      totalRows: docType === 'Delivery Note' ? [] : ['subtotal', 'discount', 'tax_amount', 'total'],
    }))
    setActiveTarget({ blockId: blocks[0].id, colIdx: 0 })
    setSidebarTab('fields')
    setFieldSearch('')
    setWithData(true)
    setError('')
    setView('editor')
    toast?.('AI layout applied — review and save when ready')
  }

  const closeEditor = () => {
    setView('gallery')
    setEditingId(null)
    setError('')
  }

  const addBlock = (type) => {
    const palette = BLOCK_PALETTE.find((item) => item.type === type)
    const id = uid('blk')
    let newBlock
    if (type === 'col1' || type === 'col2' || type === 'col3' || type === 'col2-3-7') {
      const count = colCountForType(type)
      newBlock = {
        id,
        type,
        label: palette?.label || type,
        columns: Array.from({ length: count }, (_, idx) => makeColCell(`Column ${idx + 1}`)),
      }
    } else {
      newBlock = {
        id,
        type,
        label: palette?.label || type,
        content: type === 'text' ? 'New text block' : 'Pay online: {{company_email}}',
        align: 'left',
        bold: false,
        italic: false,
        underline: false,
        size: 'md',
      }
    }
    setDraft((prev) => ({ ...prev, blocks: [...prev.blocks, newBlock] }))
    setActiveTarget({ blockId: id, colIdx: newBlock.columns ? 0 : null })
  }

  const moveBlock = (index, direction) => {
    const target = index + direction
    if (target < 0 || target >= draft.blocks.length) return
    const next = [...draft.blocks]
    ;[next[index], next[target]] = [next[target], next[index]]
    setDraft((prev) => ({ ...prev, blocks: next }))
  }

  const updateBlockText = (blockId, colIdx, content) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((block) => {
        if (block.id !== blockId) return block
        if (colIdx !== null && Array.isArray(block.columns)) {
          return {
            ...block,
            columns: block.columns.map((col, idx) => (idx === colIdx ? { ...col, content } : col)),
          }
        }
        return { ...block, content }
      }),
    }))
  }

  const patchActiveStyle = (patch) => {
    if (!activeTarget.blockId) {
      toast?.('Click a text block or column on the canvas first')
      return
    }
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((block) => {
        if (block.id !== activeTarget.blockId) return block
        if (activeTarget.colIdx !== null && Array.isArray(block.columns)) {
          return {
            ...block,
            columns: block.columns.map((col, idx) => {
              if (idx !== activeTarget.colIdx) return col
              const next = { ...col }
              Object.entries(patch).forEach(([k, v]) => {
                next[k] = v === 'toggle' ? !col[k] : v
              })
              return next
            }),
          }
        }
        const next = { ...block }
        Object.entries(patch).forEach(([k, v]) => {
          next[k] = v === 'toggle' ? !block[k] : v
        })
        return next
      }),
    }))
  }

  const removeBlock = (id) => {
    setDraft((prev) => ({ ...prev, blocks: prev.blocks.filter((block) => block.id !== id) }))
    if (activeTarget.blockId === id) setActiveTarget({ blockId: null, colIdx: null })
  }

  const insertField = (tag) => {
    const token = `{{${tag}}}`
    // If a block/cell is selected and its textarea ref is active, insert at cursor position.
    if (activeTarget.blockId) {
      const el = activeTextareaRef.current
      const start = el && typeof el.selectionStart === 'number' ? el.selectionStart : null
      const end = el && typeof el.selectionEnd === 'number' ? el.selectionEnd : null
      setDraft((prev) => ({
        ...prev,
        blocks: prev.blocks.map((block) => {
          if (block.id !== activeTarget.blockId) return block
          if (activeTarget.colIdx !== null && Array.isArray(block.columns)) {
            return {
              ...block,
              columns: block.columns.map((col, idx) => {
                if (idx !== activeTarget.colIdx) return col
                const cur = col.content || ''
                const nextText =
                  start !== null && end !== null
                    ? `${cur.slice(0, start)}${token}${cur.slice(end)}`
                    : `${cur}${cur ? ' ' : ''}${token}`
                return { ...col, content: nextText }
              }),
            }
          }
          const cur = block.content || ''
          const nextText =
            start !== null && end !== null
              ? `${cur.slice(0, start)}${token}${cur.slice(end)}`
              : `${cur}${cur ? ' ' : ''}${token}`
          return { ...block, content: nextText }
        }),
      }))
      return
    }
    setDraft((prev) => {
      const blocks = [...prev.blocks]
      const last = blocks[blocks.length - 1]
      if (last && (last.type === 'text' || last.type === 'link')) {
        blocks[blocks.length - 1] = { ...last, content: `${last.content}${last.content ? ' ' : ''}${token}` }
      } else {
        blocks.push({ id: uid('blk'), type: 'text', label: 'Text', content: token, align: 'left', bold: false, size: 'md' })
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

  const openPreviewModal = (tpl, initialWithData = true) => {
    setPreviewTemplate(normalizeTemplate(tpl))
    setWithData(initialWithData)
    setPreviewOpen(true)
  }

  const printPreviewDoc = () => {
    const node = previewPrintRef.current
    if (!node) return
    const win = window.open('', '_blank', 'width=900,height=1000')
    if (!win) {
      toast?.('Allow pop-ups to open the print dialog')
      return
    }
    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join('\n')
    win.document.write(
      `<!doctype html><html><head><title>${previewTemplate?.name || draft.name || 'Print Preview'}</title>${styles}<style>body{background:#fff!important;margin:0;padding:18px;display:flex;justify-content:center}.set-tpl-paper{box-shadow:none!important;max-width:740px!important;width:100%!important;border:1px solid #e2e8f0}</style></head><body>${node.innerHTML}<script>window.onload=function(){window.focus();window.print();};</script></body></html>`,
    )
    win.document.close()
  }

  const activeBlock = draft.blocks.find((b) => b.id === activeTarget.blockId)
  const activeStyleSource =
    activeBlock && activeTarget.colIdx !== null && activeBlock.columns
      ? activeBlock.columns[activeTarget.colIdx]
      : activeBlock

  if (view === 'editor') {
    const filteredFields = FIELD_GROUPS.map((group) => ({
      ...group,
      fields: group.fields.filter(([tag, label]) => !fieldSearch.trim() || `${tag} ${label}`.toLowerCase().includes(fieldSearch.trim().toLowerCase())),
    })).filter((group) => group.fields.length > 0)

    const visibleCols = draft.columns.filter((col) => col.visible)
    const colTemplate = gridWeights(visibleCols)

    return (
      <SetPage
        title="Print Templates"
        subtitle={editingId ? `Editing “${draft.name || 'Template'}” — click any text block or column on the paper to edit content and formatting.` : 'Design a new print template.'}
        actions={
          <>
            <button type="button" className="set-btn is-soft" onClick={() => openAi(true)}>
              <SparkIcon size={15} /> AI Design
            </button>
            <button type="button" className="set-btn is-ghost" onClick={closeEditor}>
              × Close
            </button>
            <button type="button" className="set-btn is-ghost" onClick={() => openPreviewModal(draft, withData)}>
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
            <Field label="Header Style">
              <SelectInput value={draft.headerStyle || 'clean'} options={HEADER_STYLES} onChange={(event) => setDraft((prev) => ({ ...prev, headerStyle: event.target.value }))} />
            </Field>
            <Field label="Description" className="set-span-2">
              <TextInput value={draft.description} placeholder="What is this template for?" onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))} />
            </Field>
            <div className="set-field">
              <span className="set-label">Accent Colour</span>
              <div className="set-tpl-accents">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    title={c.label}
                    aria-label={c.label}
                    className={`set-tpl-accent-dot ${(draft.accentColor || '#0891b2') === c.id ? 'is-selected' : ''}`}
                    style={{ background: c.id }}
                    onClick={() => setDraft((prev) => ({ ...prev, accentColor: c.id }))}
                  />
                ))}
              </div>
            </div>
            <div className="set-field">
              <span className="set-label">Document Sections</span>
              <div className="set-inline-checks">
                <Checkbox checked={draft.showLogo !== false} onChange={(value) => setDraft((prev) => ({ ...prev, showLogo: value }))} label="Logo" />
                <Checkbox checked={draft.showBankDetails !== false} onChange={(value) => setDraft((prev) => ({ ...prev, showBankDetails: value }))} label="Bank" />
                <Checkbox checked={draft.showSignature !== false} onChange={(value) => setDraft((prev) => ({ ...prev, showSignature: value }))} label="Signature" />
              </div>
            </div>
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
                  <span className="set-hint">Click a block to add it to the paper. Click inside any column or text block to edit it.</span>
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
                  <span className="set-hint">Click any tag to insert it into the selected block or column.</span>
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
                            onMouseDown={(event) => event.preventDefault()}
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
                      {Object.keys(TOTAL_ROW_LABELS).map((key) => {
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
                  <span className="set-hint">Values on this bill — mapped from your company profile and rendered on the header &amp; footer.</span>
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
                        <span className="set-hint">Value: {mergeValues[item.key] || 'Not set in company profile'}</span>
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
                <button
                  type="button"
                  className={`set-rte-btn is-b ${activeStyleSource?.bold ? 'is-active' : ''}`}
                  title="Bold"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => patchActiveStyle({ bold: 'toggle' })}
                >
                  B
                </button>
                <button
                  type="button"
                  className={`set-rte-btn is-i ${activeStyleSource?.italic ? 'is-active' : ''}`}
                  title="Italic"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => patchActiveStyle({ italic: 'toggle' })}
                >
                  I
                </button>
                <button
                  type="button"
                  className={`set-rte-btn is-u ${activeStyleSource?.underline ? 'is-active' : ''}`}
                  title="Underline"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => patchActiveStyle({ underline: 'toggle' })}
                >
                  U
                </button>
                <span className="set-tool-divider" />
                <button
                  type="button"
                  className={`set-rte-btn ${activeStyleSource?.align === 'left' || !activeStyleSource?.align ? 'is-active' : ''}`}
                  title="Align left"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => patchActiveStyle({ align: 'left' })}
                >
                  Left
                </button>
                <button
                  type="button"
                  className={`set-rte-btn ${activeStyleSource?.align === 'center' ? 'is-active' : ''}`}
                  title="Align centre"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => patchActiveStyle({ align: 'center' })}
                >
                  Centre
                </button>
                <button
                  type="button"
                  className={`set-rte-btn ${activeStyleSource?.align === 'right' ? 'is-active' : ''}`}
                  title="Align right"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => patchActiveStyle({ align: 'right' })}
                >
                  Right
                </button>
                <span className="set-tool-divider" />
                {['sm', 'md', 'lg'].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`set-rte-btn ${(activeStyleSource?.size || 'md') === sz ? 'is-active' : ''}`}
                    title={`Text size ${sz.toUpperCase()}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => patchActiveStyle({ size: sz })}
                  >
                    {sz.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="set-canvas-wrap">
              <div
                className={`set-canvas-paper is-style-${draft.headerStyle || 'clean'}`}
                style={{ '--tpl-accent': draft.accentColor || '#0891b2' }}
              >
                <div className="set-tpl-accent-bar" />

                {draft.showLogo !== false && (
                  <div className="set-tpl-logo-strip is-editor">
                    {mergeValues.logo ? (
                      <img src={mergeValues.logo} alt="" className="set-tpl-logo-img" />
                    ) : (
                      <span className="set-tpl-logo-mark">{(mergeValues.company_name || 'LB').slice(0, 2).toUpperCase()}</span>
                    )}
                    <div className="set-tpl-logo-text">
                      <strong>{withData ? mergeValues.company_name : draft.billFields?.company_name || '{{company_name}}'}</strong>
                      <span>
                        {withData
                          ? `${mergeValues.company_phone} · ${mergeValues.company_email}`
                          : `${draft.billFields?.company_phone || '{{company_phone}}'} · ${draft.billFields?.company_email || '{{company_email}}'}`}
                      </span>
                    </div>
                    <span className="set-tpl-doc-pill">{draft.docType || 'Invoice'}</span>
                  </div>
                )}

                <div className="set-canvas-blocks">
                  {draft.blocks.map((block, index) => {
                    const isBlockSelected = activeTarget.blockId === block.id
                    return (
                      <div key={block.id} className={`set-canvas-block is-${block.type} ${isBlockSelected ? 'is-selected' : ''}`}>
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
                            {(block.columns || []).map((col, colIdx) => {
                              const cellSelected = isBlockSelected && activeTarget.colIdx === colIdx
                              return (
                                <div
                                  key={colIdx}
                                  className={`set-canvas-col-cell ${cellSelected ? 'is-selected' : ''}`}
                                  onClick={() => setActiveTarget({ blockId: block.id, colIdx })}
                                >
                                  {withData ? (
                                    <div className={`set-canvas-rendered ${cellClasses(col)}`}>
                                      {(col.content || '').split('\n').map((line, lIdx) => (
                                        <p key={lIdx}>{renderRichText(line, true, mergeValues) || <br />}</p>
                                      ))}
                                    </div>
                                  ) : (
                                    <textarea
                                      ref={(el) => {
                                        if (cellSelected && el) activeTextareaRef.current = el
                                      }}
                                      rows={Math.max(2, (col.content || '').split('\n').length)}
                                      className={`set-canvas-textarea ${cellClasses(col)}`}
                                      value={col.content || ''}
                                      placeholder={`Column ${colIdx + 1} — type or click a field tag...`}
                                      onFocus={(event) => {
                                        activeTextareaRef.current = event.currentTarget
                                        setActiveTarget({ blockId: block.id, colIdx })
                                      }}
                                      onChange={(event) => updateBlockText(block.id, colIdx, event.target.value)}
                                    />
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        ) : (
                          <div
                            className={`set-canvas-text-wrap ${isBlockSelected ? 'is-selected' : ''}`}
                            onClick={() => setActiveTarget({ blockId: block.id, colIdx: null })}
                          >
                            {withData ? (
                              <div className={`set-canvas-rendered ${block.type === 'link' ? 'is-link' : ''} ${cellClasses(block)}`}>
                                {(block.content || '').split('\n').map((line, lIdx) => (
                                  <p key={lIdx}>{renderRichText(line, true, mergeValues) || <br />}</p>
                                ))}
                              </div>
                            ) : (
                              <textarea
                                ref={(el) => {
                                  if (isBlockSelected && activeTarget.colIdx === null && el) activeTextareaRef.current = el
                                }}
                                rows={Math.max(2, (block.content || '').split('\n').length)}
                                className={`set-canvas-textarea ${block.type === 'link' ? 'is-link' : ''} ${cellClasses(block)}`}
                                value={block.content || ''}
                                placeholder="Type text or click a field tag on the left..."
                                onFocus={(event) => {
                                  activeTextareaRef.current = event.currentTarget
                                  setActiveTarget({ blockId: block.id, colIdx: null })
                                }}
                                onChange={(event) => updateBlockText(block.id, null, event.target.value)}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}

                  {draft.blocks.length === 0 && (
                    <div className="set-canvas-empty">
                      <PrinterIcon size={24} />
                      <p>Add a block from the left sidebar or insert a field to start designing.</p>
                    </div>
                  )}
                </div>

                {visibleCols.length > 0 && (
                  <div className="set-canvas-table">
                    <div className="set-tpl-tr is-head" style={{ gridTemplateColumns: colTemplate }}>
                      {visibleCols.map((col) => (
                        <span key={col.id} className={columnAlignment(col)}>
                          {col.heading || col.label}
                        </span>
                      ))}
                    </div>
                    {[0, 1].map((rowIdx) => (
                      <div key={rowIdx} className="set-tpl-tr" style={{ gridTemplateColumns: colTemplate }}>
                        {visibleCols.map((col) => (
                          <span key={col.id} className={columnAlignment(col)}>
                            {sampleCellValue(col, rowIdx, withData)}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                <div className="set-tpl-summary-row">
                  <div className="set-tpl-notes-col">
                    {draft.showBankDetails !== false && (
                      <div className="set-tpl-bank">
                        <strong>Bank Details</strong>
                        <span>HDFC Bank · A/C: 50200012345678 · IFSC: HDFC0000123</span>
                      </div>
                    )}
                    <div className="set-tpl-terms">
                      <strong>Terms &amp; Notes</strong>
                      <span>{withData ? mergeValues.company_address : draft.billFields?.company_address || '{{company_address}}'}</span>
                    </div>
                  </div>
                  {(draft.totalRows || []).length > 0 && (
                    <div className="set-tpl-totals">
                      {draft.totalRows.map((key) => (
                        <div key={key} className={key === 'total' ? 'is-grand' : ''}>
                          <span>{TOTAL_ROW_LABELS[key] || key}</span>
                          <span>{withData ? mergeValues[key] || '—' : `{{${key}}}`}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="set-tpl-footer">
                  <div className="set-tpl-foot-bill">
                    <span>{withData ? mergeValues.company_name : draft.billFields?.company_name || '{{company_name}}'}</span>
                    <span>{withData ? mergeValues.company_email : draft.billFields?.company_email || '{{company_email}}'}</span>
                  </div>
                  {draft.showSignature !== false && (
                    <div className="set-tpl-signatory">
                      {defaultSignature?.image ? (
                        <img src={defaultSignature.image} alt="" className="set-tpl-sig-img" />
                      ) : (
                        <div className="set-tpl-sig-line" />
                      )}
                      <span>{defaultSignature?.name || 'Authorised Signatory'}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <Modal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title={`Preview — ${previewTemplate?.name || draft.name || 'Untitled template'}`}
          size="lg"
          footer={
            <>
              <button type="button" className="set-btn is-ghost" onClick={() => setPreviewOpen(false)}>
                Close
              </button>
              <button type="button" className="set-btn is-primary" onClick={printPreviewDoc}>
                <PrinterIcon size={15} /> Print / Save PDF
              </button>
            </>
          }
        >
          <div className="set-stack">
            <div className="set-preview-bar">
              <div className="set-inline-row">
                <Badge tone="purple">{(previewTemplate || draft).docType}</Badge>
                <Badge tone="neutral">{(previewTemplate || draft).paper}</Badge>
              </div>
              <Checkbox checked={withData} onChange={setWithData} label="Show with sample data" />
            </div>
            <div className="set-preview-wrap" ref={previewPrintRef}>
              <TemplateCanvas
                template={previewTemplate || draft}
                withData={withData}
                mergeValues={mergeValues}
                defaultSignature={defaultSignature}
              />
            </div>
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
          <TutorialLink onClick={() => setTutorialOpen(true)} />
          <button type="button" className="set-btn is-primary" onClick={() => openEditor(null)}>
            <PlusIcon size={15} /> New Template
          </button>
          <button type="button" className="set-btn is-soft" onClick={() => openAi(false)}>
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
                <div
                  className="set-tpl-thumb"
                  role="button"
                  tabIndex={0}
                  title={`Preview ${tpl.name}`}
                  onClick={() => openPreviewModal(tpl, true)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      openPreviewModal(tpl, true)
                    }
                  }}
                >
                  <div className="set-tpl-thumb-scale">
                    <TemplateCanvas
                      template={tpl}
                      withData
                      mergeValues={mergeValues}
                      defaultSignature={defaultSignature}
                      compact
                    />
                  </div>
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
                    <button type="button" className="set-btn is-ghost is-sm" onClick={() => openPreviewModal(tpl, true)}>
                      Preview
                    </button>
                    <button type="button" className="set-btn is-soft is-sm" onClick={() => openEditor(tpl)}>
                      Use / Edit
                    </button>
                    {isDefault ? (
                      <button type="button" className="set-btn is-ghost is-sm" disabled>
                        Default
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

      <Modal
        open={previewOpen && view === 'gallery'}
        onClose={() => setPreviewOpen(false)}
        title={`Preview — ${previewTemplate?.name || 'Template'}`}
        size="lg"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setPreviewOpen(false)}>
              Close
            </button>
            <button
              type="button"
              className="set-btn is-soft"
              onClick={() => {
                setPreviewOpen(false)
                if (previewTemplate) openEditor(previewTemplate)
              }}
            >
              Edit Template
            </button>
            <button type="button" className="set-btn is-primary" onClick={printPreviewDoc}>
              <PrinterIcon size={15} /> Print / Save PDF
            </button>
          </>
        }
      >
        <div className="set-stack">
          <div className="set-preview-bar">
            <div className="set-inline-row">
              <Badge tone="purple">{previewTemplate?.docType}</Badge>
              <Badge tone="neutral">{previewTemplate?.paper}</Badge>
            </div>
            <Checkbox checked={withData} onChange={setWithData} label="Show with sample data" />
          </div>
          <div className="set-preview-wrap" ref={previewPrintRef}>
            {previewTemplate && (
              <TemplateCanvas
                template={previewTemplate}
                withData={withData}
                mergeValues={mergeValues}
                defaultSignature={defaultSignature}
              />
            )}
          </div>
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Print Templates Tutorial"
        subtitle="Design the look of your invoices, quotations, orders and other printed documents."
        steps={[
          <>
            <strong>Pick a starting template.</strong> Browse the gallery by document category or search, click any card
            to preview it, or open it in the editor with Use / Edit.
          </>,
          <>
            <strong>Customise the layout.</strong> In the editor, add multi-column Blocks, insert merge Fields into any
            selected column, choose Table columns and set Bill fields and accent styles.
          </>,
          <>
            <strong>Preview, print and save.</strong> Switch on Show with my data for a live realistic preview, use
            Print / Save PDF to verify paper output, then press Save Template.
          </>,
        ]}
        tip="Set a template as Default to use it automatically across your company, or assign any template per document in Print Configurations."
      />
    </SetPage>
  )
}
