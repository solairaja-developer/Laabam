import { useMemo, useState } from 'react'
import {
  Card,
  DateInput,
  SelectInput,
  SwitchRow,
  TextArea,
  TextInput,
} from '../settings/ui.jsx'
import {
  CURRENCIES,
  DEBIT_NOTE_REASONS,
  DEBIT_NOTE_SAVE_OPTIONS,
  REVERSE_CHARGE_OPTIONS,
  STATUS_TONES,
  UNIT_OPTIONS,
  billDisplayNumber,
  debitNoteDisplayNumber,
  debitNoteTotals,
  countItems,
  formatDateDisplay,
  formatMoney,
  newDebitNote,
  nextDocNumber,
  num,
  uid,
} from './purchaseData.js'
import {
  AddRowButton,
  PField,
  PurchaseHeader,
  RemoveRowButton,
  SaveMenu,
  SearchSelect,
  SuggestInput,
  SummaryRows,
} from './purchaseUi.jsx'
import { FileDropzone, PurchaseListPage } from './purchaseList.jsx'
import { BanknoteIcon, ClockIcon, FileTextIcon, IndianRupeeIcon } from '../icons.jsx'

const TUTORIAL_STEPS = [
  'Click New Debit Note to raise a debit note against a supplier.',
  'Select the vendor and reason, then add items with quantity, price and tax.',
  'Save as Draft, Save Debit Note or Save & Record Payment from the Save Debit Note menu.',
]

const NOTE_STATUS_FILTERS = ['Draft', 'Saved', 'Paid']

function createRow() {
  return {
    id: uid('dnl'),
    itemId: '',
    item: '',
    qty: '1',
    unit: 'pcs',
    price: '',
    taxRate: 18,
  }
}

export default function DebitNoteForm({
  records,
  bills = [],
  catalog,
  vendors = [],
  onSave,
  onDelete,
  toast,
}) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => ({
    ...newDebitNote(),
    debitNoteNumber: nextDocNumber('DN', records),
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const listRows = useMemo(
    () =>
      records.map((record) => {
        const totals = debitNoteTotals(record)
        const display = debitNoteDisplayNumber(record)
        return {
          ...record,
          __number: display,
          __label: display,
          __total: totals.total,
          __status: record.status || 'Draft',
        }
      }),
    [records],
  )

  const vendorOptions = useMemo(() => {
    const set = new Set(vendors || [])
    for (const record of records) if (record.vendor) set.add(record.vendor)
    for (const bill of bills) if (bill.vendor) set.add(bill.vendor)
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [vendors, records, bills])

  const productOptions = useMemo(
    () =>
      catalog.map((product) => ({
        value: product.name,
        label: product.name,
        sublabel: `${product.category || 'Other'} · ${product.unit || 'pcs'}`,
      })),
    [catalog],
  )

  const normalizeDraft = (record) => {
    const base = newDebitNote()
    return {
      ...base,
      ...record,
      debitNoteNumber:
        record.debitNoteNumber || record.docNumber || nextDocNumber('DN', records),
      reverseCharge: record.reverseCharge || 'No',
      items: record.items?.length
        ? record.items.map((row) => ({ ...createRow(), ...row }))
        : [createRow()],
      attachments: Array.isArray(record.attachments) ? record.attachments : [],
      fullyPaid: Boolean(record.fullyPaid),
    }
  }

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const openRecord = (id) => {
    if (!id) {
      setCurrentId(null)
      setDraft({ ...newDebitNote(), debitNoteNumber: nextDocNumber('DN', records) })
      setErrors({})
      return
    }
    const record = records.find((item) => item.id === id)
    if (!record) return
    setCurrentId(record.id)
    setDraft(normalizeDraft(record))
    setErrors({})
  }

  const openNew = () => {
    openRecord(null)
    setMode('form')
  }

  const openEdit = (record) => {
    openRecord(record.id)
    setMode('form')
  }

  const deleteFromList = async (record) => {
    await onDelete(record.id)
  }

  const removeRecord = async (id) => {
    if (!window.confirm('Delete this debit note?')) return
    const deleted = await onDelete(id)
    if (!deleted) return
    const remaining = records.filter((r) => r.id !== id)
    setCurrentId(null)
    setDraft({ ...newDebitNote(), debitNoteNumber: nextDocNumber('DN', remaining) })
    setErrors({})
  }

  const updateItem = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    }))
    setErrors((prev) => ({ ...prev, items: '' }))
  }

  const addItem = () => {
    setDraft((prev) => ({ ...prev, items: [...prev.items, createRow()] }))
  }

  const removeItem = (id) => {
    setDraft((prev) => {
      const next = prev.items.filter((row) => row.id !== id)
      return { ...prev, items: next.length ? next : [createRow()] }
    })
  }

  const pickProduct = (rowId, productName) => {
    const product = catalog.find((item) => item.name === productName)
    if (!product) {
      updateItem(rowId, { itemId: '', item: productName })
      return
    }
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) =>
        row.id === rowId
          ? {
              ...row,
              itemId: product.id,
              item: product.name,
              unit: product.unit || row.unit || 'pcs',
              price: product.price ? String(product.price) : row.price,
              taxRate: product.taxRate ?? 18,
            }
          : row,
      ),
    }))
  }

  const totals = useMemo(() => debitNoteTotals(draft), [draft])
  const totalItems = useMemo(() => countItems(draft.items), [draft.items])
  const currency = draft.currency || 'INR'

  const invoiceOptions = useMemo(() => {
    const source = draft.vendor
      ? bills.filter((bill) => String(bill.vendor || '') === String(draft.vendor))
      : bills
    return source.map((bill) => ({
      value: bill.id,
      label: `${billDisplayNumber(bill)} — ${bill.vendor || 'No vendor'}`,
    }))
  }, [bills, draft.vendor])

  const chooseInvoice = (billId) => {
    const bill = bills.find((item) => item.id === billId)
    setDraft((prev) => ({
      ...prev,
      againstBillId: billId || '',
      againstInvoice: bill ? billDisplayNumber(bill) : '',
    }))
  }

  const save = async (status) => {
    const nextErrors = {}
    if (status !== 'Draft') {
      if (!draft.vendor) nextErrors.vendor = 'Vendor Name is required.'
      if (!draft.reason) nextErrors.reason = 'Reason is required.'
      if (!draft.debitNoteDate) nextErrors.debitNoteDate = 'Debit Note Date is required.'
      const hasItem = draft.items.some((row) => String(row.item || '').trim() && num(row.qty) > 0)
      const invalidItem = draft.items.some(
        (row) =>
          String(row.item || '').trim() &&
          (!(num(row.qty) > 0) || num(row.price) < 0 || num(row.taxRate) < 0),
      )
      if (!hasItem) nextErrors.items = 'Add at least one item with an item name and quantity.'
      else if (invalidItem) {
        nextErrors.items = 'Each item needs a quantity greater than 0 and non-negative price and tax.'
      }
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      toast?.('Please fix the highlighted fields')
      return
    }

    setSaving(true)
    try {
      const debitNoteNumber =
        String(draft.debitNoteNumber || '').trim() || nextDocNumber('DN', records)
      const payload = {
        ...draft,
        debitNoteNumber,
        status,
        fullyPaid: status === 'Paid' ? true : Boolean(draft.fullyPaid),
      }
      const saved = await onSave(payload, currentId)
      setCurrentId(saved.id)
      setDraft((prev) => ({
        ...prev,
        ...saved,
        debitNoteNumber: saved.debitNoteNumber || debitNoteNumber,
        items: saved.items?.length ? saved.items : prev.items,
        attachments: Array.isArray(saved.attachments) ? saved.attachments : prev.attachments,
      }))
      setErrors({})
      toast?.(`${debitNoteDisplayNumber(saved)} saved as ${saved.status || status}`)
    } catch (err) {
      toast?.(err?.message || 'Could not save debit note')
    } finally {
      setSaving(false)
    }
  }

  if (mode === 'list') {
    const totalValue = listRows.reduce((sum, row) => sum + row.__total, 0)
    const savedCount = listRows.filter((row) => row.__status === 'Saved').length
    const paidCount = listRows.filter((row) => row.__status === 'Paid').length
    return (
      <PurchaseListPage
        title="Debit Notes"
        subtitle="Raise debit notes for supplier returns, price adjustments and billing corrections."
        tutorialSteps={TUTORIAL_STEPS}
        records={listRows}
        newLabel="New Debit Note"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this debit note?"
        searchPlaceholder="Search by debit note #, vendor, reference or item..."
        searchKeys={[
          '__number',
          'docNumber',
          'vendor',
          'reference',
          'reason',
          'againstInvoice',
          (row) => (row.items || []).map((item) => item.item).join(' '),
        ]}
        filters={[
          {
            id: 'status',
            label: 'Status',
            options: NOTE_STATUS_FILTERS,
            getValue: (row) => row.__status,
          },
          { id: 'vendor', label: 'Vendor', options: vendorOptions, key: 'vendor' },
        ]}
        sorts={[
          {
            value: 'newest',
            label: 'Sort: Newest first',
            compare: (a, b) =>
              String(b.createdAt || b.updatedAt || '').localeCompare(
                String(a.createdAt || a.updatedAt || ''),
              ),
          },
          {
            value: 'number',
            label: 'Sort: Debit Note #',
            compare: (a, b) => String(a.__number || '').localeCompare(String(b.__number || '')),
          },
          {
            value: 'date',
            label: 'Sort: Debit Note date',
            compare: (a, b) =>
              String(b.debitNoteDate || '').localeCompare(String(a.debitNoteDate || '')),
          },
          {
            value: 'amount',
            label: 'Sort: Highest total',
            compare: (a, b) => b.__total - a.__total,
          },
        ]}
        stats={[
          {
            label: 'Total Debit Notes',
            value: String(records.length),
            hint: `${listRows.filter((row) => row.__status === 'Draft').length} in draft`,
            tone: 'cyan',
            icon: <FileTextIcon size={17} />,
          },
          {
            label: 'Total Debit Value',
            value: formatMoney(totalValue, 'INR'),
            hint: 'Across all debit notes',
            tone: 'green',
            icon: <IndianRupeeIcon size={17} />,
          },
          {
            label: 'Saved',
            value: String(savedCount),
            hint: 'Confirmed debit notes',
            tone: 'blue',
            icon: <ClockIcon size={17} />,
          },
          {
            label: 'Paid',
            value: String(paidCount),
            hint: 'Settled debit notes',
            tone: 'amber',
            icon: <BanknoteIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: '__number',
            label: 'Debit Note #',
            render: (row) => (
              <div className="pur-cell-stack">
                <span className="pur-doc-no">{row.__number}</span>
                <small>{row.reference || 'No reference'}</small>
              </div>
            ),
          },
          {
            key: 'vendor',
            label: 'Vendor Name',
            render: (row) => <span className="pur-cell-clip">{row.vendor || '—'}</span>,
          },
          {
            key: 'debitNoteDate',
            label: 'Debit Note Date',
            render: (row) => formatDateDisplay(row.debitNoteDate),
          },
          {
            key: 'againstInvoice',
            label: 'Against Invoice',
            render: (row) => <span className="pur-doc-no">{row.againstInvoice || '—'}</span>,
          },
          {
            key: 'reason',
            label: 'Reason',
            render: (row) => row.reason || '—',
          },
          {
            key: 'total',
            label: 'Total Debit',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(row.__total, row.currency || 'INR')}</span>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (row) => (
              <span className={`set-badge is-${STATUS_TONES[row.__status] || 'neutral'}`}>
                {row.__status}
              </span>
            ),
          },
        ]}
        tableTitle="All Debit Notes"
        emptyTitle="No debit notes yet"
        emptyText="Create a debit note with a vendor, reason and items to adjust a supplier balance."
      />
    )
  }

  return (
    <div className="set-page pur-view">
      <PurchaseHeader
        title="Debit Note"
        subtitle="Raise a debit note with vendor, reason, items and tax details."
        numberField={{
          label: 'Debit Note #',
          value: draft.debitNoteNumber,
          onChange: (value) => setField('debitNoteNumber', value),
          ariaLabel: 'Debit Note #',
        }}
        status={draft.status || 'Draft'}
        records={records}
        currentId={currentId}
        onOpen={openRecord}
        onDelete={removeRecord}
        recordLabel="Debit Note"
        onBack={() => setMode('list')}
        tutorialSteps={TUTORIAL_STEPS}
        actions={
          <SaveMenu
            label="Save Debit Note"
            options={DEBIT_NOTE_SAVE_OPTIONS}
            onSelect={save}
            busy={saving}
          />
        }
      />

      <Card title="Debit Note Basic Details" subtitle="Vendor, date, invoice reference and currency.">
        <div className="set-grid set-grid-3">
          <PField label="Vendor Name" required error={errors.vendor}>
            <SearchSelect
              value={draft.vendor}
              onChange={(value) => setField('vendor', value)}
              options={vendorOptions}
              placeholder="Search vendor..."
              ariaLabel="Vendor Name"
            />
          </PField>
          <PField label="Debit Note Date" error={errors.debitNoteDate}>
            <DateInput
              value={draft.debitNoteDate}
              onChange={(event) => setField('debitNoteDate', event.target.value)}
              aria-label="Debit Note Date"
            />
          </PField>
          <PField label="Reference#">
            <TextInput
              value={draft.reference}
              onChange={(event) => setField('reference', event.target.value)}
              placeholder="e.g. Return reference"
              aria-label="Reference#"
            />
          </PField>
          <PField label="Against Invoice">
            <SelectInput
              value={draft.againstBillId || ''}
              onChange={(event) => chooseInvoice(event.target.value)}
              placeholder={bills.length ? 'Select supplier bill...' : 'No bills available'}
              options={invoiceOptions}
              aria-label="Against Invoice"
            />
          </PField>
          <PField label="Currency">
            <SelectInput
              value={draft.currency}
              onChange={(event) => setField('currency', event.target.value)}
              options={CURRENCIES}
              aria-label="Currency"
            />
          </PField>
        </div>
      </Card>

      <Card title="Reason" subtitle="Why is this debit note being raised?">
        <div className="set-grid set-grid-3">
          <PField label="Reason" required error={errors.reason}>
            <SelectInput
              value={draft.reason}
              onChange={(event) => setField('reason', event.target.value)}
              placeholder="Select reason..."
              options={DEBIT_NOTE_REASONS}
              aria-label="Reason"
            />
          </PField>
          <PField label="Reason Description" className="set-span-2">
            <TextInput
              value={draft.reasonDescription}
              onChange={(event) => setField('reasonDescription', event.target.value)}
              placeholder="Add more details about the reason"
              aria-label="Reason Description"
            />
          </PField>
        </div>
      </Card>

      <Card
        title="Debit Note Items"
        subtitle="Add items being debited with quantity, unit, price and tax."
        actions={<AddRowButton label="Add Item" onClick={addItem} />}
        pad={false}
      >
        <div className="set-table-wrap pur-table-wrap">
          <table className="set-table pur-table pur-table-debit">
            <thead>
              <tr>
                <th className="pur-col-sno">S.No</th>
                <th>Item</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Price</th>
                <th>Tax</th>
                <th>Total</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {draft.items.map((row, index) => {
                const line = totals.lines[index]
                return (
                  <tr key={row.id}>
                    <td className="pur-col-sno">
                      <span className="pur-sno">{index + 1}</span>
                    </td>
                    <td className="pur-col-item">
                      <SuggestInput
                        value={row.item}
                        onChange={(value) => updateItem(row.id, { item: value, itemId: '' })}
                        onPick={(opt) => pickProduct(row.id, opt.value)}
                        suggestions={productOptions}
                        placeholder="Search item..."
                        ariaLabel="Item"
                      />
                    </td>
                    <td>
                      <TextInput
                        type="number"
                        min="0"
                        step="any"
                        value={row.qty}
                        onChange={(event) => updateItem(row.id, { qty: event.target.value })}
                        placeholder="0"
                        aria-label="Qty"
                      />
                    </td>
                    <td>
                      <SelectInput
                        value={row.unit || 'pcs'}
                        onChange={(event) => updateItem(row.id, { unit: event.target.value })}
                        options={UNIT_OPTIONS}
                        aria-label="Unit"
                      />
                    </td>
                    <td>
                      <TextInput
                        type="number"
                        min="0"
                        step="any"
                        value={row.price}
                        onChange={(event) => updateItem(row.id, { price: event.target.value })}
                        placeholder="0.00"
                        aria-label="Price"
                      />
                    </td>
                    <td>
                      <span className="set-badge is-blue pur-tax-badge">
                        GST {num(row.taxRate)}%
                      </span>
                    </td>
                    <td className="pur-money-cell">
                      <span className="pur-money">
                        {formatMoney(line?.total || 0, currency)}
                      </span>
                    </td>
                    <td className="pur-col-action">
                      <RemoveRowButton
                        label="Remove debit note item"
                        onClick={() => removeItem(row.id)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {errors.items && <p className="set-hint is-error pur-table-error">{errors.items}</p>}
      </Card>

      <Card title="Tax & Compliance" subtitle="Reverse charge and e-commerce GST details, if applicable.">
        <div className="set-grid set-grid-3">
          <PField label="Reverse Charge">
            <SelectInput
              value={draft.reverseCharge || 'No'}
              onChange={(event) => setField('reverseCharge', event.target.value)}
              options={REVERSE_CHARGE_OPTIONS}
              aria-label="Reverse Charge"
            />
          </PField>
          <PField label="E-Commerce GSTIN">
            <TextInput
              value={draft.ecommerceGstin}
              onChange={(event) => setField('ecommerceGstin', event.target.value)}
              placeholder="e.g. 33ABCDE1234F1Z5"
              aria-label="E-Commerce GSTIN"
            />
          </PField>
        </div>
      </Card>

      <Card title="Notes & Summary" subtitle="Add vendor notes and review the total debit amount.">
        <div className="pur-notes-summary">
          <div className="pur-notes-col">
            <PField label="Vendor Notes">
              <TextArea
                rows={6}
                value={draft.vendorNotes}
                onChange={(event) => setField('vendorNotes', event.target.value)}
                placeholder="Enter notes for the vendor..."
                aria-label="Vendor Notes"
              />
            </PField>
          </div>
          <div className="pur-summary-box pur-bill-summary">
            <h4>Summary</h4>
            <SummaryRows
              rows={[
                { label: 'Subtotal', value: formatMoney(totals.subtotal, currency) },
                {
                  label: 'Total Debit',
                  value: formatMoney(totals.total, currency),
                  strong: true,
                  tone: 'cyan',
                },
              ]}
            />
            <p className="pur-summary-foot">
              {totalItems} {totalItems === 1 ? 'item' : 'items'} · Tax{' '}
              {formatMoney(totals.taxTotal, currency)}
            </p>
          </div>
        </div>
      </Card>

      <Card title="Attachments & Payment" subtitle="Attach supporting files and mark the debit note as fully paid.">
        <div className="pur-attach-section">
          <PField label="Attachments" hint="PDF, image or document files up to 10 MB each.">
            <FileDropzone
              files={draft.attachments}
              onChange={(files) => setField('attachments', files)}
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt"
              title="Drag & drop debit note attachments here, or click to browse"
              hint="PDF, JPG, PNG, DOC, XLS or CSV"
              ariaLabel="Attachments"
            />
          </PField>
          <div className="pur-payment-toggle-card">
            <SwitchRow
              title="Mark as fully paid"
              hint="Mark this debit note as settled."
              checked={Boolean(draft.fullyPaid)}
              onChange={(value) => setField('fullyPaid', value)}
            />
          </div>
        </div>
      </Card>
    </div>
  )
}
