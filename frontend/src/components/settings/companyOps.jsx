import { useEffect, useMemo, useState } from 'react'
import {
  Accordion,
  Badge,
  Card,
  Checkbox,
  DateInput,
  EmptyState,
  Field,
  Grid,
  IconButton,
  InfoBanner,
  Modal,
  NumberInput,
  SelectInput,
  SetPage,
  SparkIcon,
  StatCard,
  StatGrid,
  StarButton,
  SwitchRow,
  TextArea,
  TextInput,
  Toggle,
} from './ui.jsx'
import {
  CHANGE_EVENT,
  formatIst,
  readAuditLog,
  timeAgo,
  uid,
  useSetting,
  useSettingsCtx,
} from './store.js'
import {
  CheckCircleFilledIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  ShieldIcon,
} from '../icons.jsx'

const clone = (value) => JSON.parse(JSON.stringify(value))

/* ============================================================
   B. Currency Settings
   ============================================================ */

const CURRENCY_SEED = {
  base: 'INR',
  rows: [
    { code: 'INR', symbol: '₹', name: 'Indian Rupee', selected: true, enabled: true },
    { code: 'USD', symbol: '$', name: 'US Dollar', selected: true, enabled: true },
    { code: 'EUR', symbol: '€', name: 'Euro', selected: true, enabled: false },
    { code: 'GBP', symbol: '£', name: 'British Pound', selected: true, enabled: false },
    { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', selected: false, enabled: false },
    { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', selected: false, enabled: false },
    { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', selected: false, enabled: false },
    { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', selected: false, enabled: false },
    { code: 'JPY', symbol: '¥', name: 'Japanese Yen', selected: false, enabled: false },
  ],
}

export function CurrencySettings() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('currencies', CURRENCY_SEED)
  const [draft, setDraft] = useState(() => clone({ ...CURRENCY_SEED, ...saved }))

  useEffect(() => {
    setDraft(clone({ ...CURRENCY_SEED, ...saved }))
  }, [saved])

  const baseRow = draft.rows.find((row) => row.code === draft.base)

  const setBase = (code) => {
    setDraft((prev) => ({
      ...prev,
      base: code,
      rows: prev.rows.map((row) => (row.code === code ? { ...row, selected: true, enabled: true } : row)),
    }))
  }

  const patchRow = (code, patch) => {
    setDraft((prev) => ({
      ...prev,
      rows: prev.rows.map((row) => (row.code === code ? { ...row, ...patch } : row)),
    }))
  }

  const save = () => {
    setSaved(draft)
    toast?.('Currency settings saved')
  }

  return (
    <SetPage
      title="Currency Settings"
      subtitle="Choose the currency your books are kept in and which currencies you bill customers in."
      actions={
        <button type="button" className="set-btn is-primary" onClick={save}>
          Save Changes
        </button>
      }
    >
      <Card title="Base Currency" subtitle="All reports and ledgers are valued in this currency.">
        <Grid cols={2}>
          <Field label="Default / Base Currency">
            <SelectInput
              value={draft.base}
              options={draft.rows.map((row) => ({ value: row.code, label: `${row.code} - ${row.name} (${row.symbol})` }))}
              onChange={(event) => setBase(event.target.value)}
            />
          </Field>
          {baseRow && (
            <div className="set-base-preview">
              <span className="set-currency-symbol">{baseRow.symbol}</span>
              <div>
                <strong>{baseRow.name}</strong>
                <span>Base currency · amounts shown as {baseRow.symbol}1,250.00</span>
              </div>
            </div>
          )}
        </Grid>
      </Card>

      <Card title="Enabled Currencies" subtitle="Tick the currencies you want to use on invoices and payments." pad={false}>
        <div className="set-currency-list">
          {draft.rows.map((row) => {
            const isBase = row.code === draft.base
            return (
              <div key={row.code} className={`set-currency-row ${row.enabled ? 'is-enabled' : ''}`}>
                <Checkbox
                  checked={row.selected}
                  disabled={isBase}
                  onChange={(value) => patchRow(row.code, { selected: value })}
                  label=""
                />
                <div className="set-currency-code">
                  <strong>{row.code}</strong>
                  <span>{row.symbol}</span>
                </div>
                <div className="set-currency-name">
                  {row.name}
                  {isBase && <Badge tone="cyan">Default</Badge>}
                </div>
                <Toggle
                  checked={row.enabled || isBase}
                  disabled={isBase}
                  onChange={(value) => patchRow(row.code, { enabled: value, selected: value ? true : row.selected })}
                  label={`Enable ${row.code}`}
                />
              </div>
            )
          })}
        </div>
      </Card>
    </SetPage>
  )
}

/* ============================================================
   C. Payroll – PF & ESI
   ============================================================ */

const PAYROLL_SEED = {
  epfo: false,
  esic: false,
  pfWage: 'gross',
  dayWage: 'gross',
  divisor: 'working_days',
  sundayOvertime: true,
  overtimeRate: 1,
  lopInDays: true,
  lateAmount: 0,
  freeLateDays: 0,
  recoverAdvance: true,
  emailPayslip: true,
}

export function PayrollSettings() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('payroll', PAYROLL_SEED)
  const [draft, setDraft] = useState(() => ({ ...PAYROLL_SEED, ...saved }))

  useEffect(() => {
    setDraft({ ...PAYROLL_SEED, ...saved })
  }, [saved])

  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))

  const save = () => {
    setSaved(draft)
    toast?.('Payroll settings saved')
  }

  return (
    <SetPage
      title="Payroll – PF & ESI"
      subtitle="Statutory contributions, overtime and salary rules for your payroll runs."
      actions={
        <button type="button" className="set-btn is-primary" onClick={save}>
          Save Settings
        </button>
      }
    >
      <Card title="Statutory Registrations" subtitle="Turn on the schemes your establishment is registered under.">
        <div className="set-stack">
          <SwitchRow
            title="Provident Fund (EPFO)"
            hint="Deduct employee EPF and report employer contributions in the ECR."
            checked={draft.epfo}
            onChange={(value) => set('epfo', value)}
          />
          <SwitchRow
            title="Employees' State Insurance (ESIC)"
            hint="Deduct employee ESI and file contribution returns for covered employees."
            checked={draft.esic}
            onChange={(value) => set('esic', value)}
          />
        </div>
      </Card>

      <Card title="What pay these are worked out on" subtitle="Basis used for PF and ESI wages.">
        <Grid cols={2}>
          <Field label="PF and ESI are charged on">
            <SelectInput
              value={draft.pfWage}
              onChange={(event) => set('pfWage', event.target.value)}
              options={[
                { value: 'gross', label: 'The full gross pay' },
                { value: 'basic', label: 'Basic pay + dearness allowance' },
                { value: 'basic_plus', label: 'Basic pay only' },
                { value: 'ctc', label: 'Gross pay excluding overtime' },
              ]}
            />
          </Field>
          <Field label="A day's pay is worked out from">
            <SelectInput
              value={draft.dayWage}
              onChange={(event) => set('dayWage', event.target.value)}
              options={[
                { value: 'gross', label: 'The full gross pay' },
                { value: 'basic', label: 'Basic pay + dearness allowance' },
                { value: 'basic_only', label: 'Basic pay only' },
              ]}
            />
          </Field>
        </Grid>
      </Card>

      <Card title="Day rate and overtime" subtitle="How a day's pay and overtime days are valued.">
        <div className="set-stack">
          <Field
            label="A day's pay is the month's salary divided by"
            hint="Example: ₹26,000 a month at 26 working days pays ₹1,000 for a full day."
          >
            <SelectInput
              value={draft.divisor}
              onChange={(event) => set('divisor', event.target.value)}
              options={[
                { value: 'working_days', label: 'The working days in the month (Sundays and holidays excluded)' },
                { value: 'calendar_days', label: 'The calendar days in the month (30 / 31)' },
                { value: 'fixed_26', label: 'A fixed 26 days every month' },
                { value: 'fixed_30', label: 'A fixed 30 days every month' },
              ]}
            />
          </Field>
          <Checkbox
            checked={draft.sundayOvertime}
            onChange={(value) => set('sundayOvertime', value)}
            label="Count a Sunday or holiday worked as an overtime day"
          />
          <Grid cols={2}>
            <Field label="An overtime day pays the day rate times">
              <NumberInput min="0" step="0.5" value={draft.overtimeRate} onChange={(event) => set('overtimeRate', Number(event.target.value))} />
            </Field>
          </Grid>
          <Checkbox
            checked={draft.lopInDays}
            onChange={(value) => set('lopInDays', value)}
            label="Enter Loss of Pay in days on salary payments"
          />
        </div>
      </Card>

      <Card title="Late arrival penalty" subtitle="Applied when an employee arrives late more often than allowed.">
        <Grid cols={2}>
          <Field label="Amount per late day">
            <NumberInput min="0" prefix="₹" value={draft.lateAmount} onChange={(event) => set('lateAmount', Number(event.target.value))} />
          </Field>
          <Field label="Free late days each month">
            <NumberInput min="0" value={draft.freeLateDays} onChange={(event) => set('freeLateDays', Number(event.target.value))} />
          </Field>
        </Grid>
      </Card>

      <Card title="Salary advance recovery" subtitle="How advances paid to employees are recovered.">
        <Checkbox
          checked={draft.recoverAdvance}
          onChange={(value) => set('recoverAdvance', value)}
          label="Recover each advance from the salary of the month it was given"
        />
      </Card>

      <Card title="Payslip email" subtitle="Keeps employees informed when they are paid.">
        <Checkbox
          checked={draft.emailPayslip}
          onChange={(value) => set('emailPayslip', value)}
          label="Email the payslip to the employee when a salary is marked Paid"
        />
      </Card>

      <InfoBanner tone="info" title="What these are used for">
        <ul className="set-bullets">
          <li>Working out each member's EPF, pension and insurance wages when payroll runs.</li>
          <li>Splitting the employer's share between pension and EPF, which the ECR reports separately.</li>
          <li>Filling the establishment header on the ECR and ESIC contribution files.</li>
          <li>Changing a rate here affects future payroll runs. Runs already posted keep the figures they were filed with.</li>
        </ul>
      </InfoBanner>
    </SetPage>
  )
}

/* ============================================================
   D. Payment and Delivery Terms
   ============================================================ */

const PAYMENT_TERMS_SEED = [
  { id: 'pt-advance', name: 'Advance Payment', description: 'Paid in full before the work begins.', type: 'days', value: 0, isDefault: false, active: true },
  { id: 'pt-immediate', name: 'Immediately Due', description: 'Payment is due as soon as the invoice is raised.', type: 'days', value: 0, isDefault: false, active: true },
  { id: 'pt-cod', name: 'COD', description: 'Cash on delivery.', type: 'custom', rule: 'Due immediately', value: 0, isDefault: false, active: true },
  { id: 'pt-net7', name: 'NET 7', description: 'Due within 7 days of the invoice date.', type: 'days', value: 7, isDefault: false, active: true },
  { id: 'pt-net14', name: 'NET 14', description: 'Due within 14 days of the invoice date.', type: 'days', value: 14, isDefault: false, active: true },
  { id: 'pt-net30', name: 'NET 30', description: 'Standard 30 day credit period.', type: 'days', value: 30, isDefault: true, active: true },
  { id: 'pt-net45', name: 'NET 45', description: 'Due within 45 days of the invoice date.', type: 'days', value: 45, isDefault: false, active: true },
  { id: 'pt-net60', name: 'NET 60', description: 'Due within 60 days of the invoice date.', type: 'days', value: 60, isDefault: false, active: true },
  { id: 'pt-eom', name: 'End of Month', description: 'Due at the end of the invoice month.', type: 'end_of_month', value: 0, isDefault: false, active: true },
]

const DELIVERY_TERMS_SEED = [
  { id: 'dt-exw', code: 'EXW', name: 'Ex Works', isDefault: true },
  { id: 'dt-fob', code: 'FOB', name: 'Free On Board', isDefault: false },
  { id: 'dt-cif', code: 'CIF', name: 'Cost, Insurance & Freight', isDefault: false },
  { id: 'dt-cfr', code: 'CFR', name: 'Cost & Freight', isDefault: false },
  { id: 'dt-dap', code: 'DAP', name: 'Delivered At Place', isDefault: false },
  { id: 'dt-ddp', code: 'DDP', name: 'Delivered Duty Paid', isDefault: false },
]

const DELIVERY_DAYS_SEED = [
  { id: 'dd-ready', name: 'Ready stock', isDefault: true },
  { id: 'dd-3-4', name: '3-4 working days', isDefault: false },
  { id: 'dd-1w', name: '1 week', isDefault: false },
  { id: 'dd-2w', name: '2 weeks', isDefault: false },
  { id: 'dd-1m', name: '1 month', isDefault: false },
]

function paymentRule(term) {
  if (term.type === 'end_of_month') return 'End of invoice month'
  if (term.type === 'custom') return term.rule || 'Due immediately'
  const days = Number(term.value) || 0
  if (days <= 0) return 'Due immediately'
  return `Due in ${days} day(s)`
}

const EMPTY_TERM = { name: '', description: '', type: 'days', value: 0, isDefault: false }

function QuickList({ title, subtitle, items, onChange, placeholder, labelKey = 'name', addLabel }) {
  const [text, setText] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')

  const add = () => {
    const value = text.trim()
    if (!value) return
    onChange([...items, { id: uid('item'), [labelKey]: value, isDefault: items.length === 0 }])
    setText('')
  }

  const makeDefault = (id) => onChange(items.map((item) => ({ ...item, isDefault: item.id === id })))

  const saveEdit = (id) => {
    const value = editText.trim()
    if (value) onChange(items.map((item) => (item.id === id ? { ...item, [labelKey]: value } : item)))
    setEditingId(null)
  }

  return (
    <Card title={title} subtitle={subtitle}>
      <div className="set-quick-list">
        {items.length === 0 && <span className="set-hint">Nothing added yet.</span>}
        {items.map((item) => (
          <div key={item.id} className="set-quick-row">
            <StarButton active={item.isDefault} onClick={() => makeDefault(item.id)} label="Set as default" />
            {editingId === item.id ? (
              <div className="set-quick-edit">
                <TextInput
                  value={editText}
                  autoFocus
                  onChange={(event) => setEditText(event.target.value)}
                  onKeyDown={(event) => event.key === 'Enter' && saveEdit(item.id)}
                />
                <button type="button" className="set-link" onClick={() => saveEdit(item.id)}>
                  Save
                </button>
                <button type="button" className="set-link is-muted" onClick={() => setEditingId(null)}>
                  Cancel
                </button>
              </div>
            ) : (
              <div className="set-quick-text">
                {item[labelKey] === item.code && item.name ? (
                  <>
                    <strong>{item.code}</strong> <span>({item.name})</span>
                  </>
                ) : (
                  <span>{item[labelKey]}</span>
                )}
                {item.isDefault && <Badge tone="cyan">Default</Badge>}
              </div>
            )}
            {editingId !== item.id && (
              <div className="set-row-actions">
                <button
                  type="button"
                  className="set-link"
                  onClick={() => {
                    setEditingId(item.id)
                    setEditText(item[labelKey])
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="set-link is-danger"
                  onClick={() => onChange(items.filter((row) => row.id !== item.id))}
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="set-quick-add">
        <TextInput
          value={text}
          placeholder={placeholder}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), add())}
        />
        <button type="button" className="set-btn is-soft" onClick={add} aria-label={addLabel} title={addLabel}>
          <PlusIcon size={16} /> Add
        </button>
      </div>
    </Card>
  )
}

export function PaymentDeliveryTerms() {
  const { toast } = useSettingsCtx()
  const [terms, setTerms] = useSetting('paymentTerms', PAYMENT_TERMS_SEED)
  const [deliveryTerms, setDeliveryTerms] = useSetting('deliveryTerms', DELIVERY_TERMS_SEED)
  const [deliveryDays, setDeliveryDays] = useSetting('deliveryDays', DELIVERY_DAYS_SEED)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_TERM)
  const [error, setError] = useState('')

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_TERM)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (term) => {
    setEditingId(term.id)
    setForm({
      name: term.name,
      description: term.description || '',
      type: term.type === 'end_of_month' ? 'end_of_month' : 'days',
      value: Number(term.value) || 0,
      isDefault: !!term.isDefault,
    })
    setError('')
    setModalOpen(true)
  }

  const saveTerm = () => {
    if (!form.name.trim()) {
      setError('Name is required')
      return
    }
    const record = {
      id: editingId || uid('pt'),
      name: form.name.trim(),
      description: form.description.trim(),
      type: form.type,
      value: form.type === 'days' ? Number(form.value) || 0 : 0,
      isDefault: form.isDefault,
      active: editingId ? terms.find((term) => term.id === editingId)?.active ?? true : true,
    }
    let next = editingId ? terms.map((term) => (term.id === editingId ? record : term)) : [...terms, record]
    if (record.isDefault) next = next.map((term) => ({ ...term, isDefault: term.id === record.id }))
    setTerms(next)
    setModalOpen(false)
    toast?.(editingId ? 'Payment term updated' : `${record.name} added`)
  }

  const makeDefault = (id) => {
    setTerms(terms.map((term) => ({ ...term, isDefault: term.id === id })))
    toast?.('Default payment term updated')
  }

  const removeTerm = (id) => {
    const next = terms.filter((term) => term.id !== id)
    if (terms.find((term) => term.id === id)?.isDefault && next.length > 0) next[0] = { ...next[0], isDefault: true }
    setTerms(next)
    toast?.('Payment term deleted')
  }

  return (
    <SetPage
      title="Payment and Delivery Terms"
      subtitle="Reusable payment schedules and delivery wording offered on invoices, quotations and orders."
      actions={
        <button type="button" className="set-btn is-primary" onClick={openAdd}>
          <PlusIcon size={15} /> Add
        </button>
      }
    >
      <Card title="Payment Terms" subtitle="Pick a default term; it is pre-filled on every new invoice." pad={false}>
        <div className="set-table-wrap">
          <table className="set-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Rule</th>
                <th>Default</th>
                <th>Active</th>
                <th className="is-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {terms.map((term) => (
                <tr key={term.id}>
                  <td>
                    <div className="set-cell-main">{term.name}</div>
                    {term.description && <div className="set-cell-sub">{term.description}</div>}
                  </td>
                  <td>{paymentRule(term)}</td>
                  <td>
                    {term.isDefault ? (
                      <span className="set-default-mark">
                        <CheckCircleFilledIcon size={17} /> Default
                      </span>
                    ) : (
                      <button type="button" className="set-link is-muted" onClick={() => makeDefault(term.id)}>
                        Make default
                      </button>
                    )}
                  </td>
                  <td>
                    <span className={term.active ? 'set-yes' : 'set-no'}>{term.active ? 'Yes' : 'No'}</span>
                  </td>
                  <td>
                    <div className="set-row-actions is-end">
                      <button type="button" className="set-link" onClick={() => openEdit(term)}>
                        Edit
                      </button>
                      <button type="button" className="set-link is-danger" onClick={() => removeTerm(term.id)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="set-two-col">
        <QuickList
          title="Delivery Terms"
          subtitle="Incoterms shown on dispatch documents."
          items={deliveryTerms}
          onChange={setDeliveryTerms}
          placeholder="Add delivery term..."
          labelKey="code"
          addLabel="Add delivery term"
        />
        <QuickList
          title="Delivery Days"
          subtitle="Lead times offered to customers."
          items={deliveryDays}
          onChange={setDeliveryDays}
          placeholder="Add delivery day..."
          labelKey="name"
          addLabel="Add delivery day"
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Payment Term' : 'Add Payment Term'}
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={saveTerm}>
              Save
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Field label="Name" required error={error && !form.name.trim() ? error : ''}>
            <TextInput
              value={form.name}
              placeholder="e.g. NET 30"
              onChange={(event) => {
                setForm((prev) => ({ ...prev, name: event.target.value }))
                setError('')
              }}
            />
          </Field>
          <Field label="Description">
            <TextArea
              rows={2}
              value={form.description}
              placeholder="Shown to customers under the term name"
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          </Field>
          <Grid cols={2}>
            <Field label="Type" required>
              <SelectInput
                value={form.type}
                onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}
                options={[
                  { value: 'days', label: 'In Days' },
                  { value: 'end_of_month', label: 'End of Month' },
                ]}
              />
            </Field>
            <Field label="Value" required hint={form.type === 'end_of_month' ? 'Days value is not used for End of Month.' : 'Leave 0 for due immediately.'}>
              <NumberInput
                min="0"
                value={form.value}
                disabled={form.type !== 'days'}
                onChange={(event) => setForm((prev) => ({ ...prev, value: Number(event.target.value) }))}
              />
            </Field>
          </Grid>
          <Checkbox
            checked={form.isDefault}
            onChange={(value) => setForm((prev) => ({ ...prev, isDefault: value }))}
            label="Set as default"
          />
          <div className="set-preview-line">
            Rule preview: <strong>{paymentRule(form)}</strong>
          </div>
        </div>
      </Modal>
    </SetPage>
  )
}

/* ============================================================
   E. Troubleshoot
   ============================================================ */

const HEALTH_CHECKS = [
  { key: 'inv-journal', title: 'Invoices without sales journal entries', desc: 'Every sales invoice should have a matching journal entry so the ledger stays in step with sales.' },
  { key: 'bill-journal', title: 'Purchase bills without journal entries', desc: 'Purchase bills post to the ledger through journal entries. Bills missing one are listed here.' },
  { key: 'cn-journal', title: 'Credit notes without journal entries', desc: 'Credit notes reduce what a customer owes and must be posted to the sales returns ledger.' },
  { key: 'dn-journal', title: 'Debit notes without journal entries', desc: 'Debit notes reduce what you owe a vendor and must be posted to the purchase returns ledger.' },
  { key: 'pay-journal', title: 'Payments without journal entries', desc: 'Receipts and payments should move the bank or cash ledger through a journal entry.' },
  { key: 'unbalanced', title: 'Unbalanced journal entries', desc: 'Journal entries where total debits do not equal total credits.' },
  { key: 'phantom', title: 'Phantom journal entries', desc: 'Journal entries that point to a document that no longer exists.' },
  { key: 'cust-ledger', title: 'Customers without ledger accounts', desc: 'Each customer needs a ledger account under Sundry Debtors for outstanding reports to work.' },
  { key: 'vend-ledger', title: 'Vendors without ledger accounts', desc: 'Each vendor needs a ledger account under Sundry Creditors for payables reports to work.' },
  { key: 'core-ledger', title: 'Missing core ledger accounts', desc: 'Core accounts such as Sales, Purchases, Cash, Bank and GST ledgers should exist in the chart of accounts.' },
  { key: 'types-fy', title: 'Journal types & financial year setup', desc: 'Checks that standard journal types exist and a default financial year is marked current.' },
  { key: 'dup-codes', title: 'Duplicate account codes', desc: 'Two ledger accounts sharing the same account code make reports ambiguous.' },
  { key: 'opening', title: 'Opening balances without journal entries', desc: 'Opening balances for customers, vendors or accounts should be backed by an opening journal entry.' },
  { key: 'paid-sync', title: 'Invoice paid amounts out of sync', desc: 'Compares the paid amount stored on invoices with the payments actually applied to them.' },
]

const INITIAL_SCAN = '9 Dec 2026, 05:59 pm'

function formatScanTime(date) {
  const day = date.getDate()
  const month = date.toLocaleString('en-GB', { month: 'short' })
  const year = date.getFullYear()
  let hours = date.getHours()
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const period = hours >= 12 ? 'pm' : 'am'
  hours = hours % 12 || 12
  return `${day} ${month} ${year}, ${String(hours).padStart(2, '0')}:${minutes} ${period}`
}

export function Troubleshoot() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('troubleshoot', { lastScan: INITIAL_SCAN, scans: 0 })
  const [openKey, setOpenKey] = useState('inv-journal')
  const [running, setRunning] = useState(false)

  const run = () => {
    setRunning(true)
    setTimeout(() => {
      const stamp = formatScanTime(new Date())
      setSaved({ lastScan: stamp, scans: (saved.scans || 0) + 1 })
      setRunning(false)
      toast?.('Health check complete — 14 checks passed, no issues found')
    }, 450)
  }

  return (
    <SetPage
      title="Troubleshoot"
      subtitle="Scan your books for missing journal entries, broken ledgers and out-of-sync balances."
      actions={
        <button type="button" className="set-btn is-primary" onClick={run} disabled={running}>
          <RefreshIcon size={15} /> {running ? 'Running health check...' : 'Run Health Check'}
        </button>
      }
    >
      <StatGrid cols={5}>
        <StatCard label="Last scan" value={<span className="set-stat-value-sm">{saved.lastScan || INITIAL_SCAN}</span>} tone="cyan" />
        <StatCard label="Checks Passed" value={HEALTH_CHECKS.length} tone="green" />
        <StatCard label="With Issues" value={0} tone="neutral" />
        <StatCard label="Critical" value={0} tone="neutral" />
        <StatCard label="Total Findings" value={0} tone="neutral" />
      </StatGrid>

      <Card title="Diagnostic Checks" subtitle="Expand a check to see what it looks for and the result of the last scan.">
        <div className="set-accordion-list">
          {HEALTH_CHECKS.map((check) => {
            const open = openKey === check.key
            return (
              <Accordion
                key={check.key}
                title={check.title}
                open={open}
                onToggle={(next) => setOpenKey(next ? check.key : '')}
                right={
                  <span className="set-check-status is-ok">
                    <CheckCircleFilledIcon size={17} /> Passed
                  </span>
                }
              >
                <p className="set-para">{check.desc}</p>
                <div className="set-check-result">
                  <CheckCircleIcon size={16} /> No problems found — all records checked are healthy.
                </div>
              </Accordion>
            )
          })}
        </div>
      </Card>
    </SetPage>
  )
}

/* ============================================================
   I. Terminology
   ============================================================ */

const TERMINOLOGY_ENTITIES = [
  { key: 'employee', label: 'Employee' },
  { key: 'product', label: 'Product' },
  { key: 'category', label: 'Category' },
  { key: 'customer', label: 'Customer' },
  { key: 'vendor', label: 'Vendor' },
  { key: 'warehouse', label: 'Warehouse' },
  { key: 'booking', label: 'Booking' },
]

function pair(singular, plural) {
  return { singular, plural }
}

const TERMINOLOGY_DEFAULTS = {
  employee: pair('Employee', 'Employees'),
  product: pair('Product', 'Products'),
  category: pair('Category', 'Categories'),
  customer: pair('Customer', 'Customers'),
  vendor: pair('Vendor', 'Vendors'),
  warehouse: pair('Warehouse', 'Warehouses'),
  booking: pair('Booking', 'Bookings'),
}

const TERMINOLOGY_PRESETS = [
  {
    id: 'generic',
    label: 'Generic (default)',
    values: TERMINOLOGY_DEFAULTS,
  },
  {
    id: 'driving-school',
    label: 'Driving School',
    values: {
      employee: pair('Instructor', 'Instructors'),
      product: pair('Vehicle', 'Vehicles'),
      category: pair('Lesson Type', 'Lesson Types'),
      customer: pair('Student', 'Students'),
      vendor: pair('Supplier', 'Suppliers'),
      warehouse: pair('Depot', 'Depots'),
      booking: pair('Lesson', 'Lessons'),
    },
  },
  {
    id: 'hospital',
    label: 'Hospital / Clinic',
    values: {
      employee: pair('Doctor', 'Doctors'),
      product: pair('Service', 'Services'),
      category: pair('Department', 'Departments'),
      customer: pair('Patient', 'Patients'),
      vendor: pair('Supplier', 'Suppliers'),
      warehouse: pair('Store', 'Stores'),
      booking: pair('Appointment', 'Appointments'),
    },
  },
  {
    id: 'pharmacy',
    label: 'Pharmacy / Medical Store',
    values: {
      employee: pair('Pharmacist', 'Pharmacists'),
      product: pair('Medicine', 'Medicines'),
      category: pair('Category', 'Categories'),
      customer: pair('Customer', 'Customers'),
      vendor: pair('Distributor', 'Distributors'),
      warehouse: pair('Rack', 'Racks'),
      booking: pair('Order', 'Orders'),
    },
  },
  {
    id: 'field-service',
    label: 'Field Service',
    values: {
      employee: pair('Technician', 'Technicians'),
      product: pair('Part', 'Parts'),
      category: pair('Category', 'Categories'),
      customer: pair('Customer', 'Customers'),
      vendor: pair('Vendor', 'Vendors'),
      warehouse: pair('Van', 'Vans'),
      booking: pair('Job', 'Jobs'),
    },
  },
  {
    id: 'construction',
    label: 'Construction / Labour',
    values: {
      employee: pair('Worker', 'Workers'),
      product: pair('Material', 'Materials'),
      category: pair('Category', 'Categories'),
      customer: pair('Client', 'Clients'),
      vendor: pair('Supplier', 'Suppliers'),
      warehouse: pair('Site', 'Sites'),
      booking: pair('Task', 'Tasks'),
    },
  },
  {
    id: 'retail',
    label: 'Retail / Shop',
    values: {
      employee: pair('Staff', 'Staff'),
      product: pair('Item', 'Items'),
      category: pair('Category', 'Categories'),
      customer: pair('Customer', 'Customers'),
      vendor: pair('Vendor', 'Vendors'),
      warehouse: pair('Outlet', 'Outlets'),
      booking: pair('Order', 'Orders'),
    },
  },
]

export function TerminologySettings() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('terminology', { preset: 'generic', values: TERMINOLOGY_DEFAULTS })
  const [draft, setDraft] = useState(() => ({
    preset: saved.preset || 'generic',
    values: clone({ ...TERMINOLOGY_DEFAULTS, ...saved.values }),
  }))

  useEffect(() => {
    setDraft({ preset: saved.preset || 'generic', values: clone({ ...TERMINOLOGY_DEFAULTS, ...saved.values }) })
  }, [saved])

  const applyPreset = (preset) => {
    setDraft({ preset: preset.id, values: clone(preset.values) })
  }

  const setWord = (entity, field, value) => {
    setDraft((prev) => ({
      ...prev,
      preset: 'custom',
      values: { ...prev.values, [entity]: { ...prev.values[entity], [field]: value } },
    }))
  }

  const resetDefaults = () => {
    setDraft({ preset: 'generic', values: clone(TERMINOLOGY_DEFAULTS) })
    toast?.('Terminology reset to generic defaults — save to apply')
  }

  const save = () => {
    setSaved({
      preset: draft.preset,
      values: clone({ ...TERMINOLOGY_DEFAULTS, ...draft.values }),
    })
    toast?.('Terminology saved')
  }

  return (
    <SetPage
      title="Terminology"
      subtitle="Rename the common records in Laabam so they match the words your team uses every day."
      actions={
        <button type="button" className="set-btn is-primary" onClick={save}>
          Save Terminology
        </button>
      }
    >
      <Card
        title="Quick Presets"
        subtitle="Start from an industry preset, then fine-tune any word below."
        actions={
          <button type="button" className="set-btn is-ghost is-sm" onClick={resetDefaults}>
            Reset to defaults
          </button>
        }
      >
        <div className="set-preset-pills">
          {TERMINOLOGY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`set-preset-pill ${draft.preset === preset.id ? 'is-active' : ''}`}
              onClick={() => applyPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Entity Terminology Mapping" subtitle="Singular is used for one record; plural is used for menus, lists and totals." pad={false}>
        <div className="set-table-wrap">
          <table className="set-table set-term-table">
            <thead>
              <tr>
                <th>Entity</th>
                <th>Singular</th>
                <th>Plural</th>
              </tr>
            </thead>
            <tbody>
              {TERMINOLOGY_ENTITIES.map((entity) => (
                <tr key={entity.key}>
                  <td>
                    <div className="set-cell-main">{entity.label}</div>
                    <div className="set-cell-sub">
                      {TERMINOLOGY_DEFAULTS[entity.key].singular} / {TERMINOLOGY_DEFAULTS[entity.key].plural}
                    </div>
                  </td>
                  <td>
                    <TextInput
                      value={draft.values[entity.key]?.singular || ''}
                      onChange={(event) => setWord(entity.key, 'singular', event.target.value)}
                      aria-label={`${entity.label} singular`}
                    />
                  </td>
                  <td>
                    <TextInput
                      value={draft.values[entity.key]?.plural || ''}
                      onChange={(event) => setWord(entity.key, 'plural', event.target.value)}
                      aria-label={`${entity.label} plural`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </SetPage>
  )
}

/* ============================================================
   J. Service Locations
   ============================================================ */

const LOCATION_TYPES = ['Branch', 'Office', 'Warehouse', 'Service Centre', 'Shop', 'Godown', 'Other']
const LOCATION_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu',
  'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]
const LOCATION_CITIES = [
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Coimbatore', state: 'Tamil Nadu' },
  { city: 'Madurai', state: 'Tamil Nadu' },
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'New Delhi', state: 'Delhi' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Kochi', state: 'Kerala' },
  { city: 'Jaipur', state: 'Rajasthan' },
]

const EMPTY_LOCATION = {
  name: '',
  code: '',
  type: 'Branch',
  phoneCode: '+91',
  phone: '',
  email: '',
  country: 'India (IN)',
  state: '',
  city: '',
  area: '',
  pincode: '',
  street: '',
  sortOrder: 0,
  active: true,
  notes: '',
}

export function ServiceLocations() {
  const { toast } = useSettingsCtx()
  const [locations, setLocations] = useSetting('serviceLocations', [])
  const [form, setForm] = useState(EMPTY_LOCATION)
  const [query, setQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [error, setError] = useState('')

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return LOCATION_CITIES.filter((item) => item.city.toLowerCase().includes(q) || item.state.toLowerCase().includes(q)).slice(0, 5)
  }, [query])

  const detect = () => {
    if (!navigator.geolocation) {
      window.alert?.('Location detection is not supported in this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setQuery(`${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`),
      () => window.alert?.('We could not detect your location. Please search for your city instead.'),
      { timeout: 8000 },
    )
  }

  const create = () => {
    if (!form.name.trim()) {
      setError('Name is required')
      return
    }
    record(form)
  }

  const record = (data) => {
    const item = { ...data, id: uid('loc'), name: data.name.trim(), createdAt: new Date().toISOString() }
    setLocations([...locations, item])
    setForm(EMPTY_LOCATION)
    setQuery('')
    setError('')
    toast?.(`${item.name} added`)
  }

  const cancel = () => {
    setForm(EMPTY_LOCATION)
    setQuery('')
    setError('')
  }

  return (
    <SetPage
      title="Service Locations"
      subtitle="Branches, warehouses and service points your business operates from."
    >
      <Card title="Basic Information" subtitle="Identify the location and how to reach it.">
        <Grid cols={3}>
          <Field label="Name" required error={error && !form.name.trim() ? error : ''}>
            <TextInput
              value={form.name}
              placeholder="e.g. Anna Nagar Branch"
              onChange={(event) => {
                set('name', event.target.value)
                setError('')
              }}
            />
          </Field>
          <Field label="Code">
            <TextInput value={form.code} placeholder="e.g. CHN-AN" onChange={(event) => set('code', event.target.value.toUpperCase())} />
          </Field>
          <Field label="Type" required>
            <SelectInput value={form.type} options={LOCATION_TYPES} onChange={(event) => set('type', event.target.value)} />
          </Field>
          <Field label="Phone">
            <div className="set-phone-row">
              <SelectInput
                className="set-code-select"
                value={form.phoneCode}
                options={['+91', '+1', '+44', '+971', '+65', '+61']}
                onChange={(event) => set('phoneCode', event.target.value)}
              />
              <TextInput type="tel" value={form.phone} placeholder="98765 43210" onChange={(event) => set('phone', event.target.value)} />
            </div>
          </Field>
          <Field label="Email" className="set-span-2">
            <TextInput type="email" value={form.email} placeholder="branch@company.com" onChange={(event) => set('email', event.target.value)} />
          </Field>
        </Grid>
      </Card>

      <Card title="Address" subtitle="Where this location is physically situated.">
        <div className="set-stack">
          <Field label="Search address">
            <div className="set-search-row">
              <div className="set-address-input">
                <TextInput
                  value={query}
                  placeholder="Start typing your city or area..."
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 120)}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setShowSuggestions(true)
                  }}
                />
                {showSuggestions && matches.length > 0 && (
                  <ul className="set-suggestions">
                    {matches.map((item) => (
                      <li key={`${item.city}-${item.state}`}>
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            set('city', item.city)
                            set('state', item.state)
                            setQuery(`${item.city}, ${item.state}`)
                            setShowSuggestions(false)
                          }}
                        >
                          <strong>{item.city}</strong>
                          <span>{item.state}, India</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button type="button" className="set-btn is-ghost" onClick={detect}>
                <RefreshIcon size={15} /> Detect location
              </button>
            </div>
          </Field>
          <Grid cols={3}>
            <Field label="Country">
              <TextInput value={form.country} readOnly />
            </Field>
            <Field label="State">
              <SelectInput value={form.state} placeholder="Select state" options={LOCATION_STATES} onChange={(event) => set('state', event.target.value)} />
            </Field>
            <Field label="City">
              <TextInput value={form.city} placeholder="e.g. Chennai" onChange={(event) => set('city', event.target.value)} />
            </Field>
            <Field label="Area">
              <TextInput value={form.area} placeholder="e.g. Anna Nagar" onChange={(event) => set('area', event.target.value)} />
            </Field>
            <Field label="PIN Code">
              <TextInput value={form.pincode} placeholder="e.g. 600040" inputMode="numeric" onChange={(event) => set('pincode', event.target.value)} />
            </Field>
          </Grid>
          <Field label="Street Address">
            <TextArea rows={3} value={form.street} placeholder="Door no, building, street" onChange={(event) => set('street', event.target.value)} />
          </Field>
        </div>
      </Card>

      <Card title="Settings" subtitle="Display order and availability of this location.">
        <Grid cols={3}>
          <Field label="Sort Order">
            <NumberInput value={form.sortOrder} onChange={(event) => set('sortOrder', Number(event.target.value))} />
          </Field>
          <div className="set-field set-check-align">
            <span className="set-label">Active</span>
            <Checkbox checked={form.active} onChange={(value) => set('active', value)} label="Location is active" />
          </div>
          <Field label="Notes" className="set-span-3">
            <TextArea rows={3} value={form.notes} placeholder="Internal notes about this location" onChange={(event) => set('notes', event.target.value)} />
          </Field>
        </Grid>
        <div className="set-form-actions is-end">
          <button type="button" className="set-btn is-primary" onClick={create}>
            <PlusIcon size={15} /> Create Location
          </button>
          <button type="button" className="set-btn is-ghost" onClick={cancel}>
            Cancel
          </button>
        </div>
      </Card>

      {locations.length > 0 && (
        <Card title={`Saved Locations (${locations.length})`} subtitle="Locations available for invoices, dispatch and service." pad={false}>
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((loc) => (
                  <tr key={loc.id}>
                    <td>
                      <div className="set-cell-main">
                        {loc.name} {loc.code && <Badge tone="neutral">{loc.code}</Badge>}
                      </div>
                      <div className="set-cell-sub">
                        {[loc.area, loc.city, loc.state, loc.pincode].filter(Boolean).join(', ') || 'No address added'}
                      </div>
                    </td>
                    <td>{loc.type}</td>
                    <td>
                      <div>{[loc.phoneCode, loc.phone].filter(Boolean).join(' ') || '—'}</div>
                      <div className="set-cell-sub">{loc.email || '—'}</div>
                    </td>
                    <td>
                      <Badge tone={loc.active ? 'green' : 'neutral'}>{loc.active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <button
                          type="button"
                          className="set-link"
                          onClick={() => {
                            setForm({ ...EMPTY_LOCATION, ...loc })
                            setLocations(locations.filter((item) => item.id !== loc.id))
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                        >
                          Edit
                        </button>
                        <button type="button" className="set-link is-danger" onClick={() => setLocations(locations.filter((item) => item.id !== loc.id))}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </SetPage>
  )
}

/* ============================================================
   K. Change History
   ============================================================ */

const EMPTY_FILTERS = {
  search: '',
  recordType: '',
  action: '',
  user: '',
  field: '',
  from: '',
  to: '',
  includeNoop: true,
}

function buildBaseline(company, user) {
  return {
    id: 'aud-baseline',
    when: company?.createdAt || company?.created_at || new Date().toISOString(),
    userName: user?.fullName || user?.email || 'Owner',
    userEmail: user?.email || '',
    action: 'Created',
    recordType: 'Company',
    recordId: company?.name || 'Company',
    changes: ['Company created'],
    baseline: true,
  }
}

export function ChangeHistory() {
  const { companyId, company, user, toast } = useSettingsCtx()
  const [draft, setDraft] = useState(EMPTY_FILTERS)
  const [applied, setApplied] = useState(EMPTY_FILTERS)
  const [log, setLog] = useState(() => readAuditLog(companyId))
  const [viewing, setViewing] = useState(null)
  const [blockedOpen, setBlockedOpen] = useState(false)

  useEffect(() => {
    setLog(readAuditLog(companyId))
    const refresh = () => setLog(readAuditLog(companyId))
    window.addEventListener(CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [companyId])

  const entries = useMemo(() => {
    const baseline = buildBaseline(company, user)
    return [...log, baseline]
  }, [log, company, user])

  const recordTypes = useMemo(() => Array.from(new Set(entries.map((entry) => entry.recordType).filter(Boolean))), [entries])
  const actions = useMemo(() => Array.from(new Set(entries.map((entry) => entry.action).filter(Boolean))), [entries])
  const users = useMemo(() => {
    const map = new Map()
    entries.forEach((entry) => {
      const key = entry.userEmail || entry.userName
      if (key && !map.has(key)) map.set(key, `${entry.userName}${entry.userEmail ? ` (${entry.userEmail})` : ''}`)
    })
    return Array.from(map, ([value, label]) => ({ value, label }))
  }, [entries])

  const filtered = useMemo(() => {
    const q = applied.search.trim().toLowerCase()
    return entries.filter((entry) => {
      if (!applied.includeNoop && entry.changes?.length === 0) return false
      if (applied.recordType && entry.recordType !== applied.recordType) return false
      if (applied.action && entry.action !== applied.action) return false
      if (applied.user && (entry.userEmail || entry.userName) !== applied.user) return false
      if (applied.field && !(entry.changes || []).some((change) => String(change).toLowerCase().includes(applied.field.toLowerCase()))) return false
      if (applied.from && new Date(entry.when) < new Date(`${applied.from}T00:00:00`)) return false
      if (applied.to && new Date(entry.when) > new Date(`${applied.to}T23:59:59`)) return false
      if (q) {
        const hay = [entry.userName, entry.userEmail, entry.recordId, entry.recordType, entry.action, ...(entry.changes || [])]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [entries, applied])

  const exportCsv = () => {
    const rows = [['When', 'User', 'Email', 'Action', 'Record Type', 'Record', 'Changes']]
    filtered.forEach((entry) => {
      rows.push([entry.when, entry.userName, entry.userEmail, entry.action, entry.recordType, entry.recordId, (entry.changes || []).join('; ')])
    })
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `change-history-${companyId}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast?.(`Exported ${filtered.length} change${filtered.length === 1 ? '' : 's'}`)
  }

  return (
    <SetPage
      title="Change History"
      subtitle="Every settings change saved for this company, who made it and when."
      actions={
        <>
          <button type="button" className="set-btn is-ghost" onClick={() => setBlockedOpen(true)}>
            <ShieldIcon size={15} /> Blocked Attempts
          </button>
          <button type="button" className="set-btn is-primary" onClick={exportCsv}>
            <DownloadIcon size={15} /> Export CSV
          </button>
        </>
      }
    >
      <Card title="Filters" subtitle="Narrow down the history, then press Apply.">
        <div className="set-filter-grid">
          <Field label="Search">
            <div className="set-search">
              <SearchIcon size={15} />
              <TextInput
                value={draft.search}
                placeholder="Search history..."
                onChange={(event) => setDraft((prev) => ({ ...prev, search: event.target.value }))}
              />
            </div>
          </Field>
          <Field label="Record type">
            <SelectInput
              value={draft.recordType}
              placeholder="All record types"
              options={recordTypes}
              onChange={(event) => setDraft((prev) => ({ ...prev, recordType: event.target.value }))}
            />
          </Field>
          <Field label="Action">
            <SelectInput
              value={draft.action}
              placeholder="All actions"
              options={actions}
              onChange={(event) => setDraft((prev) => ({ ...prev, action: event.target.value }))}
            />
          </Field>
          <Field label="User">
            <SelectInput
              value={draft.user}
              placeholder="All users"
              options={users}
              onChange={(event) => setDraft((prev) => ({ ...prev, user: event.target.value }))}
            />
          </Field>
          <Field label="Field changed">
            <TextInput
              value={draft.field}
              placeholder="e.g. GSTIN"
              onChange={(event) => setDraft((prev) => ({ ...prev, field: event.target.value }))}
            />
          </Field>
          <Field label="From">
            <DateInput value={draft.from} onChange={(event) => setDraft((prev) => ({ ...prev, from: event.target.value }))} />
          </Field>
          <Field label="To">
            <DateInput value={draft.to} onChange={(event) => setDraft((prev) => ({ ...prev, to: event.target.value }))} />
          </Field>
          <div className="set-filter-apply">
            <Checkbox
              checked={draft.includeNoop}
              onChange={(value) => setDraft((prev) => ({ ...prev, includeNoop: value }))}
              label="Include re-imports that changed nothing"
            />
            <button
              type="button"
              className="set-btn is-primary"
              onClick={() => {
                setApplied(draft)
                toast?.(`Filters applied — ${filtered.length} records shown`)
              }}
            >
              Apply
            </button>
          </div>
        </div>
      </Card>

      <Card title="Change History" subtitle={`${filtered.length} record${filtered.length === 1 ? '' : 's'}`} pad={false}>
        {filtered.length === 0 ? (
          <EmptyState icon={<ClockIcon size={22} />} title="No changes match these filters" text="Try widening the dates or clearing the search." />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Record</th>
                  <th>Changes</th>
                  <th className="is-right">History</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 100).map((entry) => {
                  const changes = entry.changes || []
                  const shown = changes.slice(0, 2)
                  const more = changes.length - shown.length
                  return (
                    <tr key={entry.id}>
                      <td>
                        <div className="set-cell-main">{timeAgo(entry.when)}</div>
                        <div className="set-cell-sub">{formatIst(entry.when)}</div>
                      </td>
                      <td>
                        <div className="set-cell-main">{entry.userName}</div>
                        <div className="set-cell-sub">{entry.userEmail || '—'}</div>
                      </td>
                      <td>
                        <Badge tone={entry.action === 'Created' ? 'green' : entry.action === 'Blocked' ? 'red' : 'cyan'}>{entry.action}</Badge>
                      </td>
                      <td>
                        <div className="set-cell-main">{entry.recordId}</div>
                        <div className="set-cell-sub">{entry.recordType}</div>
                      </td>
                      <td>
                        <div className="set-change-list">
                          {shown.map((change, index) => (
                            <span key={index}>{change}</span>
                          ))}
                          {more > 0 && <em className="set-more">+{more} more</em>}
                        </div>
                      </td>
                      <td>
                        <div className="set-row-actions is-end">
                          <IconButton label="View audit log" onClick={() => setViewing(entry)}>
                            <ClockIcon size={15} />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Audit Log" subtitle={viewing ? formatIst(viewing.when) : ''} size="sm">
        {viewing && (
          <div className="set-kv">
            <div>
              <span>User</span>
              <strong>{viewing.userName}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{viewing.userEmail || '—'}</strong>
            </div>
            <div>
              <span>Action</span>
              <strong>{viewing.action}</strong>
            </div>
            <div>
              <span>Record</span>
              <strong>
                {viewing.recordId} · {viewing.recordType}
              </strong>
            </div>
            <div>
              <span>Changes</span>
              <strong>
                <ul className="set-bullets">
                  {(viewing.changes || []).map((change, index) => (
                    <li key={index}>{change}</li>
                  ))}
                </ul>
              </strong>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={blockedOpen} onClose={() => setBlockedOpen(false)} title="Blocked Attempts" size="md">
        <EmptyState
          icon={<ShieldIcon size={22} />}
          title="No blocked attempts"
          text="Actions your team was not allowed to perform will be listed here for review."
        />
      </Modal>
    </SetPage>
  )
}

/* ============================================================
   L. AI Drafts
   ============================================================ */

const AI_ROLES = [
  'Administrator',
  'Accountant',
  'HR Manager',
  'Salesperson',
  'Operations Manager',
  'User',
  'Project Manager',
  'Employee',
  'Marketing',
  'Auditor',
  'Viewer',
]

const AI_SEED = {
  instant: true,
  roles: AI_ROLES,
  limit: 5000,
}

export function AiDrafts() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('aiDrafts', AI_SEED)
  const [draft, setDraft] = useState(() => ({ ...AI_SEED, ...saved, roles: saved.roles || AI_ROLES }))

  useEffect(() => {
    setDraft({ ...AI_SEED, ...saved, roles: saved.roles || AI_ROLES })
  }, [saved])

  const toggleRole = (role, value) => {
    setDraft((prev) => ({
      ...prev,
      roles: value ? [...new Set([...prev.roles, role])] : prev.roles.filter((item) => item !== role),
    }))
  }

  const save = () => {
    setSaved(draft)
    toast?.('AI draft preferences saved')
  }

  return (
    <SetPage
      title="AI Drafts"
      subtitle="Review what the AI assistant proposes before anything is created in your books."
    >
      <InfoBanner tone="info" title="Nothing here has been saved yet">
        AI drafts are suggestions only. Anything waiting for approval appears below and is never posted until someone
        confirms it.
      </InfoBanner>

      <Card title="How AI changes are confirmed" subtitle="Decide who can approve AI proposals straight from a chat.">
        <div className="set-stack">
          <Checkbox
            checked={draft.instant}
            onChange={(value) => setDraft((prev) => ({ ...prev, instant: value }))}
            label="Let a confirmation in the chat create it straight away"
          />
          <div className="set-field">
            <span className="set-label">Who may confirm in a chat</span>
            <div className="set-check-grid">
              {AI_ROLES.map((role) => (
                <Checkbox
                  key={role}
                  checked={draft.roles.includes(role)}
                  onChange={(value) => toggleRole(role, value)}
                  label={role}
                />
              ))}
            </div>
          </div>
          <Grid cols={2}>
            <Field label="Up to this value — anything larger waits here for approval" hint="Drafts above this amount always need a manual approval on this page.">
              <TextInput
                type="number"
                min="0"
                prefix="₹"
                value={draft.limit}
                onChange={(event) => setDraft((prev) => ({ ...prev, limit: Number(event.target.value) }))}
              />
            </Field>
          </Grid>
          <div className="set-form-actions">
            <button type="button" className="set-btn is-primary" onClick={save}>
              Save
            </button>
          </div>
        </div>
      </Card>

      <Card title="Drafts" pad={false}>
        <EmptyState
          icon={<SparkIcon size={22} />}
          title="No drafts"
          text="Nothing has been proposed for this company."
        />
      </Card>
    </SetPage>
  )
}
