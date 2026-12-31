import { useMemo, useState } from 'react'
import {
  Badge,
  Card,
  Checkbox,
  EmptyState,
  Field,
  Grid,
  IconButton,
  Modal,
  NumberInput,
  PencilIcon,
  SearchInput,
  SelectInput,
  SetPage,
  StarButton,
  SwitchRow,
  TextArea,
  TextInput,
  TrashIcon,
  TutorialLink,
  TutorialModal,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import {
  BanknoteIcon,
  BuildingIcon,
  CreditCardIcon,
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  LandmarkIcon,
  PlusIcon,
  ReceiptIcon,
  WalletIcon,
} from '../icons.jsx'

/* ============================================================
   Shared chart of accounts
   ============================================================ */

const ACCOUNTS = [
  '1000 - Cash in Hand',
  '1010 - Bank Account',
  '1020 - Credit Card',
  '1030 - UPI Collection',
  '1040 - Petty Cash',
  '1100 - Sundry Debtors',
  '1200 - Inventory',
  '1300 - Advances to Vendors',
  '2000 - Sundry Creditors',
  '2100 - GST Payable',
  '2101 - Delivery & Freight Charges',
  '2102 - Freight & Cartage Inward',
  '2103 - Loading & Unloading',
  '2200 - Salary Payable',
  '2300 - Loans',
]

const INCOME_ACCOUNTS = [
  '210101 - Delivery & Freight Charges',
  '400100 - Sales',
  '400200 - Service Income',
  '400300 - Other Income',
  '400400 - Interest Income',
]

const EXPENSE_ACCOUNTS = [
  '210102 - Freight & Cartage Inward',
  '210103 - Loading & Unloading',
  '500100 - Purchase',
  '500200 - Courier Expense',
  '500300 - Transport Expense',
  '500400 - Packing Expense',
]

/* ============================================================
   II.D Tax Settings
   ============================================================ */

const TAX_SEED = [
  { id: 'tax-0', name: 'GST 0%', code: 'GST_0', rate: 0, category: 'GST', description: 'Nil rated and exempt goods and services.', compound: false, active: true },
  { id: 'tax-5', name: 'GST 5%', code: 'GST_5', rate: 5, category: 'GST', description: 'Essential goods and services taxed at 5%.', compound: false, active: true },
  { id: 'tax-12', name: 'GST 12%', code: 'GST_12', rate: 12, category: 'GST', description: 'Goods taxed at the 12% slab.', compound: false, active: true },
  { id: 'tax-18', name: 'GST 18%', code: 'GST_18', rate: 18, category: 'GST', description: 'Standard rate for most goods and services.', compound: false, active: true },
  { id: 'tax-28', name: 'GST 28%', code: 'GST_28', rate: 28, category: 'GST', description: 'Luxury and sin goods taxed at 28%.', compound: false, active: true },
]

const EMPTY_TAX = { name: '', code: '', rate: 0, category: 'GST', description: '', compound: false, active: true }

export function TaxSettings() {
  const { toast } = useSettingsCtx()
  const [taxes, setTaxes] = useSetting('taxRates', TAX_SEED)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_TAX)
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return taxes
    return taxes.filter((tax) => `${tax.name} ${tax.code} ${tax.category}`.toLowerCase().includes(q))
  }, [taxes, search])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_TAX)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (tax) => {
    setEditingId(tax.id)
    setForm({
      name: tax.name,
      code: tax.code,
      rate: tax.rate,
      category: tax.category || 'GST',
      description: tax.description || '',
      compound: !!tax.compound,
      active: !!tax.active,
    })
    setError('')
    setModalOpen(true)
  }

  const submit = () => {
    const name = form.name.trim()
    const code = form.code.trim().toUpperCase().replace(/\s+/g, '_')
    if (!name) return setError('Name is required')
    if (!code) return setError('Code is required')
    if (taxes.some((tax) => tax.id !== editingId && tax.code === code)) return setError('This code is already used by another tax type')
    if (form.rate === '' || Number.isNaN(Number(form.rate)) || Number(form.rate) < 0) return setError('Enter a valid rate')
    const record = { ...form, name, code, rate: Number(form.rate), category: form.category || 'GST' }
    if (editingId) {
      setTaxes(taxes.map((tax) => (tax.id === editingId ? { ...tax, ...record } : tax)))
      toast?.(`${name} updated`)
    } else {
      setTaxes([...taxes, { ...record, id: uid('tax') }])
      toast?.(`${name} created`)
    }
    setModalOpen(false)
  }

  const toggleActive = (tax) => {
    setTaxes(taxes.map((item) => (item.id === tax.id ? { ...item, active: !item.active } : item)))
    toast?.(`${tax.name} ${tax.active ? 'deactivated' : 'activated'}`)
  }

  const remove = (tax) => {
    setTaxes(taxes.filter((item) => item.id !== tax.id))
    toast?.(`${tax.name} deleted`)
  }

  return (
    <SetPage
      title="Tax Settings"
      subtitle="Tax rates and codes applied to invoices, bills and items."
      actions={
        <>
          <TutorialLink onClick={() => setTutorialOpen(true)} />
          <button type="button" className="set-btn is-primary" onClick={openCreate}>
            <PlusIcon size={15} /> Add Tax Rate
          </button>
        </>
      }
    >
      <div className="set-toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search tax types..." />
      </div>

      <Card pad={false}>
        {filtered.length === 0 ? (
          <EmptyState icon={<ReceiptIcon size={22} />} title="No tax types found" text="Try another search or add a new tax rate." />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Rate</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tax) => (
                  <tr key={tax.id}>
                    <td>
                      <div className="set-cell-main">{tax.name}</div>
                      {tax.description && <div className="set-cell-sub">{tax.description}</div>}
                    </td>
                    <td>
                      <span className="set-mono">{tax.code}</span>
                    </td>
                    <td>
                      <strong>{tax.rate}%</strong>
                      {tax.compound && <Badge tone="purple">Compound</Badge>}
                    </td>
                    <td>
                      <Badge tone="blue">{tax.category}</Badge>
                    </td>
                    <td>
                      <Badge tone={tax.active ? 'green' : 'neutral'}>{tax.active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <IconButton label={`Edit ${tax.name}`} onClick={() => openEdit(tax)}>
                          <PencilIcon size={15} />
                        </IconButton>
                        <IconButton
                          label={tax.active ? `Deactivate ${tax.name}` : `Activate ${tax.name}`}
                          tone={tax.active ? 'warn' : 'green'}
                          onClick={() => toggleActive(tax)}
                        >
                          {tax.active ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
                        </IconButton>
                        <IconButton label={`Delete ${tax.name}`} tone="danger" onClick={() => remove(tax)}>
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
        title={editingId ? 'Edit Tax Type' : 'Add Tax Type'}
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={submit}>
              {editingId ? 'Save Changes' : 'Create'}
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Grid cols={3}>
            <Field label="Name" required error={error === 'Name is required' ? error : ''}>
              <TextInput
                value={form.name}
                placeholder="e.g. GST 18%"
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                  setError('')
                }}
              />
            </Field>
            <Field label="Code" required error={error === 'Code is required' || error.includes('code') ? error : ''}>
              <TextInput
                value={form.code}
                placeholder="e.g. GST_18"
                mono
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, code: event.target.value.toUpperCase() }))
                  setError('')
                }}
              />
            </Field>
            <Field label="Rate (%)" required error={error.includes('rate') ? error : ''}>
              <NumberInput
                min="0"
                step="0.01"
                value={form.rate}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, rate: event.target.value === '' ? '' : Number(event.target.value) }))
                  setError('')
                }}
              />
            </Field>
          </Grid>
          <Field label="Description">
            <TextArea
              rows={2}
              value={form.description}
              placeholder="Where this rate applies"
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          </Field>
          <Checkbox
            checked={form.compound}
            onChange={(value) => setForm((prev) => ({ ...prev, compound: value }))}
            label="Compound Tax"
            hint="Calculated on top of other taxes already applied."
          />
          <Checkbox
            checked={form.active}
            onChange={(value) => setForm((prev) => ({ ...prev, active: value }))}
            label="Active"
          />
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Tax Settings Tutorial"
        subtitle="Tax rates and codes applied to invoices, bills and items."
        steps={[
          <>
            <strong>Review the seeded GST slabs.</strong> GST 0%, 5%, 12%, 18% and 28% are ready to use on items and
            documents.
          </>,
          <>
            <strong>Add a new tax rate.</strong> Give it a name, code and rate, then optionally add a description and
            mark it as a compound tax.
          </>,
          <>
            <strong>Keep rates under control.</strong> Edit, deactivate or delete a rate whenever the rules change; only
            active rates are offered on documents.
          </>,
        ]}
        tip="Codes must be unique across all tax rates because documents and reports use them to identify the rate."
      />
    </SetPage>
  )
}

/* ============================================================
   II.E Payment Modes
   ============================================================ */

const MODE_TYPES = ['Cash', 'Bank', 'UPI', 'Card', 'Cheque', 'Wallet', 'Other']

function modeIcon(type) {
  switch (type) {
    case 'Cash':
      return <BanknoteIcon size={18} />
    case 'Bank':
      return <LandmarkIcon size={18} />
    case 'UPI':
      return <WalletIcon size={18} />
    case 'Card':
      return <CreditCardIcon size={18} />
    case 'Cheque':
      return <FileTextIcon size={18} />
    default:
      return <BuildingIcon size={18} />
  }
}

function modeTone(type) {
  const map = { Cash: 'green', Bank: 'blue', UPI: 'purple', Card: 'amber', Cheque: 'neutral', Wallet: 'cyan' }
  return map[type] || 'neutral'
}

const PAYMENT_MODE_SEED = [
  { id: 'pm-cash', name: 'Cash', type: 'Cash', account: '1000 - Cash in Hand', description: 'Cash payments', receive: true, pay: true, isDefault: true, active: true },
  { id: 'pm-bank', name: 'Bank Transfer', type: 'Bank', account: '1010 - Bank Account', description: 'NEFT, RTGS and IMPS transfers', receive: true, pay: true, isDefault: false, active: true },
  { id: 'pm-upi', name: 'UPI', type: 'UPI', account: '1010 - Bank Account', description: 'UPI collections and payments', receive: true, pay: true, isDefault: false, active: true },
  { id: 'pm-cheque', name: 'Cheque', type: 'Cheque', account: '1010 - Bank Account', description: 'Cheque payments', receive: true, pay: true, isDefault: false, active: true },
  { id: 'pm-card', name: 'Credit Card', type: 'Card', account: '1020 - Credit Card', description: 'Credit card payments', receive: true, pay: false, isDefault: false, active: true },
]

const EMPTY_MODE = {
  name: '',
  type: 'Cash',
  account: '',
  description: '',
  receive: true,
  pay: true,
  active: true,
  isDefault: false,
}

export function PaymentModes() {
  const { toast } = useSettingsCtx()
  const [modes, setModes] = useSetting('paymentModes', PAYMENT_MODE_SEED)
  const [modalOpen, setModalOpen] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_MODE)
  const [accountSearch, setAccountSearch] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [error, setError] = useState('')

  const accountOptions = useMemo(() => {
    const all = Array.from(new Set([...ACCOUNTS, ...(modes.map((mode) => mode.account).filter(Boolean))]))
    const q = accountSearch.trim().toLowerCase()
    if (!q) return all
    return all.filter((account) => account.toLowerCase().includes(q))
  }, [modes, accountSearch])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_MODE)
    setAccountSearch('')
    setShowAll(false)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (mode) => {
    setEditingId(mode.id)
    setForm({
      name: mode.name,
      type: mode.type,
      account: mode.account,
      description: mode.description || '',
      receive: !!mode.receive,
      pay: !!mode.pay,
      active: !!mode.active,
      isDefault: !!mode.isDefault,
    })
    setAccountSearch('')
    setShowAll(true)
    setError('')
    setModalOpen(true)
  }

  const submit = () => {
    if (!form.name.trim()) return setError('Mode Name is required')
    if (!form.account) return setError('Linked Account is required')
    const record = { ...form, name: form.name.trim() }
    let next = editingId ? modes.map((mode) => (mode.id === editingId ? { ...mode, ...record } : mode)) : [...modes, { ...record, id: uid('pm') }]
    if (record.isDefault) {
      const savedId = editingId || next[next.length - 1].id
      next = next.map((mode) => ({ ...mode, isDefault: mode.id === savedId }))
    }
    setModes(next)
    setModalOpen(false)
    toast?.(editingId ? `${record.name} updated` : `${record.name} added`)
  }

  const makeDefault = (id) => {
    setModes(modes.map((mode) => ({ ...mode, isDefault: mode.id === id })))
    toast?.('Default payment mode updated')
  }

  return (
    <SetPage
      title="Payment Modes"
      subtitle="How customers pay you and how you pay vendors. Each mode posts to its own ledger account."
      actions={
        <>
          <TutorialLink onClick={() => setTutorialOpen(true)} />
          <button type="button" className="set-btn is-primary" onClick={openCreate}>
            <PlusIcon size={15} /> Add Payment Mode
          </button>
        </>
      }
    >
      <Card pad={false}>
        <div className="set-table-wrap">
          <table className="set-table">
            <thead>
              <tr>
                <th>Mode Name</th>
                <th>Linked Account</th>
                <th>Type</th>
                <th className="is-center">Receive</th>
                <th className="is-center">Pay</th>
                <th className="is-center">Default</th>
                <th>Status</th>
                <th className="is-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {modes.map((mode) => (
                <tr key={mode.id}>
                  <td>
                    <div className="set-user-cell">
                      <span className={`set-mode-icon is-${modeTone(mode.type)}`}>{modeIcon(mode.type)}</span>
                      <div>
                        <div className="set-cell-main">{mode.name}</div>
                        <div className="set-cell-sub">{mode.description || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td>{mode.account}</td>
                  <td>
                    <Badge tone={modeTone(mode.type)}>{mode.type}</Badge>
                  </td>
                  <td className="is-center">
                    <Badge tone={mode.receive ? 'green' : 'neutral'}>{mode.receive ? 'Yes' : 'No'}</Badge>
                  </td>
                  <td className="is-center">
                    <Badge tone={mode.pay ? 'green' : 'neutral'}>{mode.pay ? 'Yes' : 'No'}</Badge>
                  </td>
                  <td className="is-center">
                    <StarButton active={mode.isDefault} onClick={() => makeDefault(mode.id)} label="Set as default payment mode" />
                  </td>
                  <td>
                    <Badge tone={mode.active ? 'green' : 'neutral'}>{mode.active ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td>
                    <div className="set-row-actions is-end">
                      <IconButton label={`Edit ${mode.name}`} onClick={() => openEdit(mode)}>
                        <PencilIcon size={15} />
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
        title={editingId ? 'Edit Payment Mode' : 'Add Payment Mode'}
        size="md"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={submit}>
              {editingId ? 'Save Changes' : 'Create'}
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Grid cols={2}>
            <Field label="Mode Name" required>
              <TextInput
                value={form.name}
                placeholder="e.g. NEFT / RTGS"
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                  setError('')
                }}
              />
            </Field>
            <Field label="Mode Type" required>
              <SelectInput value={form.type} options={MODE_TYPES} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))} />
            </Field>
          </Grid>
          <div className="set-field">
            <span className="set-label">
              Linked Account<em>*</em>
            </span>
            <div className="set-combo">
              <input
                className="set-input"
                type="search"
                value={accountSearch}
                placeholder="Search accounts by code or name..."
                onChange={(event) => setAccountSearch(event.target.value)}
              />
              <select
                className="set-input set-select"
                value={form.account}
                size={Math.min(6, Math.max(3, accountOptions.length))}
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, account: event.target.value }))
                  setError('')
                }}
              >
                {accountOptions.map((account) => (
                  <option key={account} value={account}>
                    {account}
                  </option>
                ))}
              </select>
            </div>
            <div className="set-combo-foot">
              <span className="set-hint">{form.account ? `Selected: ${form.account}` : 'No account selected yet'}</span>
              <Checkbox
                checked={showAll}
                onChange={(value) => {
                  setShowAll(value)
                  if (!value) setAccountSearch('')
                }}
                label="Show All Accounts"
              />
            </div>
            {showAll && !accountSearch && (
              <span className="set-hint">All {ACCOUNTS.length}+ ledger accounts from the chart of accounts are listed. Type above to narrow the list.</span>
            )}
          </div>
          <Field label="Description">
            <TextArea
              rows={2}
              value={form.description}
              placeholder="Shown under the mode name"
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          </Field>
          <div className="set-toggle-panel">
            <SwitchRow
              title="Show on Receive"
              hint="Offer this mode when recording money received from customers."
              checked={form.receive}
              onChange={(value) => setForm((prev) => ({ ...prev, receive: value }))}
            />
            <SwitchRow
              title="Show on Pay"
              hint="Offer this mode when recording money paid to vendors or expenses."
              checked={form.pay}
              onChange={(value) => setForm((prev) => ({ ...prev, pay: value }))}
            />
          </div>
          <div className="set-inline-checks">
            <Checkbox checked={form.active} onChange={(value) => setForm((prev) => ({ ...prev, active: value }))} label="Active" />
            <Checkbox checked={form.isDefault} onChange={(value) => setForm((prev) => ({ ...prev, isDefault: value }))} label="Set as Default" />
          </div>
          {error && <span className="set-hint is-error">{error}</span>}
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Payment Modes Tutorial"
        subtitle="How customers pay you and how you pay vendors."
        steps={[
          <>
            <strong>Use the seeded modes.</strong> Cash, Bank Transfer, UPI, Cheque and Credit Card are ready to use and
            each posts to its own ledger account.
          </>,
          <>
            <strong>Add a payment mode.</strong> Pick a mode name and type, search the chart of accounts for the linked
            account, and choose whether it appears on Receive, Pay or both.
          </>,
          <>
            <strong>Choose a default.</strong> Use the star to set the mode selected automatically on new receipts and
            payments.
          </>,
        ]}
        tip="Turn off a mode that is still used on old documents instead of deleting it, so history stays intact."
      />
    </SetPage>
  )
}

/* ============================================================
   II.F Charge Types
   ============================================================ */

const CHARGE_SEED = [
  { id: 'ct-transport', name: 'Transport Charges', taxable: false, income: '210101 - Delivery & Freight Charges', expense: '210102 - Freight & Cartage Inward', active: true },
  { id: 'ct-courier', name: 'Courier Bills', taxable: false, income: '210101 - Delivery & Freight Charges', expense: '210102 - Freight & Cartage Inward', active: true },
  { id: 'ct-loading', name: 'Loading / Unloading Charges', taxable: false, income: '210101 - Delivery & Freight Charges', expense: '210102 - Freight & Cartage Inward', active: true },
]

const EMPTY_CHARGE = { name: '', taxable: false, income: '', expense: '', active: true }

function chargeIcon(name) {
  const lower = name.toLowerCase()
  if (lower.includes('courier')) return <FileTextIcon size={18} />
  if (lower.includes('loading')) return <BuildingIcon size={18} />
  return <LandmarkIcon size={18} />
}

export function ChargeTypes() {
  const { toast } = useSettingsCtx()
  const [charges, setCharges] = useSetting('chargeTypes', CHARGE_SEED)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_CHARGE)
  const [error, setError] = useState('')

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_CHARGE)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (charge) => {
    setEditingId(charge.id)
    setForm({
      name: charge.name,
      taxable: !!charge.taxable,
      income: charge.income,
      expense: charge.expense,
      active: !!charge.active,
    })
    setError('')
    setModalOpen(true)
  }

  const canSubmit = !!form.name.trim() && !!form.income && !!form.expense

  const submit = () => {
    if (!canSubmit) return
    if (charges.some((charge) => charge.id !== editingId && charge.name.trim().toLowerCase() === form.name.trim().toLowerCase())) {
      setError('A charge type with this name already exists')
      return
    }
    const record = { ...form, name: form.name.trim() }
    if (editingId) {
      setCharges(charges.map((charge) => (charge.id === editingId ? { ...charge, ...record } : charge)))
      toast?.(`${record.name} updated`)
    } else {
      setCharges([...charges, { ...record, id: uid('ct') }])
      toast?.(`${record.name} created`)
    }
    setModalOpen(false)
  }

  const remove = (charge) => {
    setCharges(charges.filter((item) => item.id !== charge.id))
    toast?.(`${charge.name} deleted`)
  }

  return (
    <SetPage
      title="Charge Types"
      subtitle="Extra charges such as freight, courier and loading that can be added on top of invoices and bills."
      actions={
        <button type="button" className="set-btn is-primary" onClick={openCreate}>
          <PlusIcon size={15} /> Add Charge Type
        </button>
      }
    >
      <Card pad={false}>
        {charges.length === 0 ? (
          <EmptyState icon={<ReceiptIcon size={22} />} title="No charge types yet" text="Add a charge type to use it on sales and purchase documents." />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th className="is-center">Taxable</th>
                  <th>Income Account (Sales)</th>
                  <th>Expense Account (Purchase)</th>
                  <th>Status</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {charges.map((charge) => (
                  <tr key={charge.id}>
                    <td>
                      <div className="set-user-cell">
                        <span className="set-mode-icon is-cyan">{chargeIcon(charge.name)}</span>
                        <div className="set-cell-main">{charge.name}</div>
                      </div>
                    </td>
                    <td className="is-center">
                      <Badge tone={charge.taxable ? 'green' : 'neutral'}>{charge.taxable ? 'Yes' : 'No'}</Badge>
                    </td>
                    <td>{charge.income}</td>
                    <td>{charge.expense}</td>
                    <td>
                      <Badge tone={charge.active ? 'green' : 'neutral'}>{charge.active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <IconButton label={`Edit ${charge.name}`} onClick={() => openEdit(charge)}>
                          <PencilIcon size={15} />
                        </IconButton>
                        <IconButton label={`Delete ${charge.name}`} tone="danger" onClick={() => remove(charge)}>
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
        title={editingId ? 'Edit Charge Type' : 'Add Charge Type'}
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={submit} disabled={!canSubmit}>
              {editingId ? 'Save Changes' : 'Create'}
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Field label="Name" required>
            <TextInput
              value={form.name}
              placeholder="e.g. Freight Charges"
              onChange={(event) => {
                setForm((prev) => ({ ...prev, name: event.target.value }))
                setError('')
              }}
            />
          </Field>
          <div className="set-toggle-panel">
            <SwitchRow
              title="Taxable"
              hint="Charge GST on this charge when it is added to a document."
              checked={form.taxable}
              onChange={(value) => setForm((prev) => ({ ...prev, taxable: value }))}
            />
          </div>
          <Field label="Income Account (used on sales)" required>
            <SelectInput
              value={form.income}
              placeholder="Select income account"
              options={INCOME_ACCOUNTS}
              onChange={(event) => setForm((prev) => ({ ...prev, income: event.target.value }))}
            />
          </Field>
          <Field label="Expense Account (used on purchases)" required>
            <SelectInput
              value={form.expense}
              placeholder="Select expense account"
              options={EXPENSE_ACCOUNTS}
              onChange={(event) => setForm((prev) => ({ ...prev, expense: event.target.value }))}
            />
          </Field>
          <Checkbox checked={form.active} onChange={(value) => setForm((prev) => ({ ...prev, active: value }))} label="Active" />
          {error && <span className="set-hint is-error">{error}</span>}
        </div>
      </Modal>
    </SetPage>
  )
}

