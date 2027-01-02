import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Card,
  DateInput,
  SelectInput,
  SwitchRow,
  TextArea,
  TextInput,
  Toggle,
} from '../settings/ui.jsx'
import { PlusIcon } from '../icons.jsx'
import {
  BILL_SAVE_OPTIONS,
  CURRENCIES,
  PAYMENT_MODES,
  PAYMENT_TERM_OPTIONS,
  REVERSE_CHARGE_OPTIONS,
  STATUS_TONES,
  UNIT_OPTIONS,
  billDisplayNumber,
  billSummary,
  billTotals,
  countItems,
  currencySymbol,
  dueDateFromTerm,
  formatDateDisplay,
  formatMoney,
  formatQty,
  newBill,
  num,
  round2,
  sumItemQty,
  todayIso,
  uid,
} from './purchaseData.js'
import {
  FormBottomActions,
  FormStickyFooter,
  PField,
  RemoveRowButton,
  RowToolbar,
  SaveMenu,
  SearchSelect,
  SuggestInput,
  SummaryRows,
  useFormHotkeys,
} from './purchaseUi.jsx'
import { FileDropzone, PurchaseListPage } from './purchaseList.jsx'
import { readItemFile } from './purchaseTools.js'
import { LeftIcon } from '../icons.jsx'
import {
  BanknoteIcon,
  ClockIcon,
  FileTextIcon,
  IndianRupeeIcon,
} from '../icons.jsx'

const BILL_STATUS_FILTERS = ['Draft', 'Unpaid', 'Partial', 'Paid', 'Overdue']
const MAX_ATTACHMENTS = 5
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024

function createRow() {
  return {
    id: uid('billl'),
    itemId: '',
    item: '',
    qty: '1',
    unit: 'pcs',
    price: '',
    taxRate: 0,
  }
}

export default function BillForm({
  records,
  payments = [],
  catalog,
  vendors = [],
  newSignal,
  onSave,
  onDelete,
  onSavePayment,
  toast,
}) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => newBill())
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const scanRef = useRef(null)
  const importRef = useRef(null)
  const attachRef = useRef(null)

  const listRows = useMemo(
    () =>
      records.map((record) => {
        const summary = billSummary(record, payments)
        const display = billDisplayNumber(record)
        return {
          ...record,
          __number: display,
          __label: display,
          __status: summary.status,
          __total: summary.total,
          __paid: summary.paid,
          __due: summary.due,
        }
      }),
    [records, payments],
  )

  const vendorOptions = useMemo(() => {
    const set = new Set(vendors || [])
    for (const record of records) {
      if (record.vendor) set.add(record.vendor)
    }
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [vendors, records])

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
    const base = newBill()
    const vendorBillNo =
      record.billNumber && String(record.billNumber) !== String(record.docNumber)
        ? record.billNumber
        : String(record.billNumber || '')
    return {
      ...base,
      ...record,
      billNumber: vendorBillNo,
      reverseCharge: record.reverseCharge || 'No',
      discountType: record.discountType || '%',
      discount: record.discount ?? '0',
      showDiscount: Boolean(record.showDiscount),
      setSellingPrice: Boolean(record.setSellingPrice),
      items: record.items?.length
        ? record.items.map((row) => ({ ...createRow(), ...row }))
        : [createRow()],
      charges: Array.isArray(record.charges)
        ? record.charges.map((charge) => ({ ...charge, id: charge.id || uid('chg') }))
        : [],
      attachments: Array.isArray(record.attachments) ? record.attachments : [],
      fullyPaid: Boolean(record.fullyPaid),
      paymentNotes: record.paymentNotes || '',
      paymentAmount: record.paymentAmount ?? '',
      paymentMode: record.paymentMode || 'Cash',
    }
  }

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const openRecord = (id) => {
    if (!id) {
      setCurrentId(null)
      setDraft(newBill())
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
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    if (!newSignal) return
    setMode('form')
    setCurrentId(null)
    setDraft(newBill())
    setErrors({})
    window.scrollTo({ top: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newSignal?.nonce])

  const openEdit = (record) => {
    openRecord(record.id)
    setMode('form')
    window.scrollTo({ top: 0 })
  }

  const deleteFromList = async (record) => {
    await onDelete(record.id)
  }

  const cancel = () => setMode('list')

  const setInvoiceDate = (value) => {
    setDraft((prev) => ({
      ...prev,
      invoiceDate: value,
      dueDate: dueDateFromTerm(value, prev.paymentTerm) || prev.dueDate,
    }))
    setErrors((prev) => ({ ...prev, invoiceDate: '', dueDate: '' }))
  }

  const setPaymentTerm = (value) => {
    setDraft((prev) => ({
      ...prev,
      paymentTerm: value,
      dueDate: dueDateFromTerm(prev.invoiceDate, value) || prev.dueDate,
    }))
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
              taxRate: product.taxRate ?? 0,
            }
          : row,
      ),
    }))
  }

  const syncItems = () => {
    let matched = 0
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        const product = catalog.find(
          (item) =>
            (row.itemId && String(item.id) === String(row.itemId)) ||
            (row.item && item.name.toLowerCase() === row.item.toLowerCase()),
        )
        if (!product) return row
        matched += 1
        return {
          ...row,
          itemId: product.id,
          item: product.name,
          unit: product.unit || row.unit || 'pcs',
          price: product.price ? String(product.price) : row.price,
          taxRate: product.taxRate ?? row.taxRate ?? 0,
        }
      }),
    }))
    toast?.(
      matched
        ? `Synced ${matched} item${matched === 1 ? '' : 's'} with catalog`
        : 'No matching catalog items to sync',
    )
  }

  const importItems = async (event, label) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const rows = await readItemFile(file, { priceKey: 'price' })
      if (!rows.length) {
        toast?.('No rows found in the selected file')
        return
      }
      setDraft((prev) => {
        const meaningful = prev.items.filter(
          (row) => String(row.item || '').trim() || num(row.price) > 0,
        )
        return {
          ...prev,
          items: [
            ...meaningful,
            ...rows.map((row) => ({
              ...createRow(),
              ...row,
              taxRate: num(row.tax),
            })),
          ],
        }
      })
      setErrors((prev) => ({ ...prev, items: '' }))
      toast?.(`${label}: imported ${rows.length} item${rows.length === 1 ? '' : 's'} from ${file.name}`)
    } catch (err) {
      toast?.(err?.message || `Could not ${label.toLowerCase()} the selected file`)
    }
  }

  const addCharge = () => {
    setDraft((prev) => ({
      ...prev,
      charges: [...prev.charges, { id: uid('chg'), label: '', amount: '' }],
    }))
  }

  const updateCharge = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      charges: prev.charges.map((charge) =>
        charge.id === id ? { ...charge, ...patch } : charge,
      ),
    }))
  }

  const removeCharge = (id) => {
    setDraft((prev) => ({ ...prev, charges: prev.charges.filter((charge) => charge.id !== id) }))
  }

  const handleAttachments = (rawFiles) => {
    const existing = draft.attachments || []
    const accepted = []
    for (const file of rawFiles || []) {
      if (existing.length + accepted.length >= MAX_ATTACHMENTS) {
        toast?.(`You can attach up to ${MAX_ATTACHMENTS} files`)
        break
      }
      if (file.size > MAX_ATTACHMENT_SIZE) {
        toast?.(`${file.name} is larger than 10MB`)
        continue
      }
      accepted.push({
        id: uid('att'),
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
      })
    }
    if (accepted.length) {
      setField('attachments', [...existing, ...accepted])
    }
  }

  const totals = useMemo(() => billTotals(draft), [draft])
  const totalItems = useMemo(() => countItems(draft.items), [draft.items])
  const totalQty = useMemo(() => sumItemQty(draft.items), [draft.items])
  const currency = draft.currency || 'INR'

  const save = async (action) => {
    const nextErrors = {}
    if (action === 'record') {
      if (!draft.vendor) nextErrors.vendor = 'Vendor / Supplier is required.'
      if (!draft.invoiceDate) nextErrors.invoiceDate = 'Invoice Date is required.'
      if (draft.dueDate && draft.invoiceDate && draft.dueDate < draft.invoiceDate) {
        nextErrors.dueDate = 'Due Date cannot be before Invoice Date.'
      }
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
      const isRecord = action === 'record'
      const resolvedStatus = isRecord ? 'Paid' : draft.fullyPaid ? 'Paid' : 'Draft'
      const payload = {
        ...draft,
        billNumber: String(draft.billNumber || '').trim(),
        docNumber: currentId ? draft.docNumber : undefined,
        status: resolvedStatus,
        fullyPaid: isRecord ? true : Boolean(draft.fullyPaid),
      }
      const saved = await onSave(payload, currentId)
      setCurrentId(saved.id)
      setDraft((prev) => ({
        ...prev,
        ...saved,
        billNumber: saved.billNumber ?? prev.billNumber,
        items: saved.items?.length ? saved.items : prev.items,
        charges: Array.isArray(saved.charges) ? saved.charges : prev.charges,
        attachments: Array.isArray(saved.attachments) ? saved.attachments : prev.attachments,
      }))
      setErrors({})

      const display = billDisplayNumber(saved)
      if (isRecord && onSavePayment) {
        try {
          const existingPayment = payments.find(
            (payment) => String(payment.recordedBillId || '') === String(saved.id),
          )
          const total = round2(billTotals(saved).total)
          const entered = draft.paymentAmount === '' ? 0 : num(draft.paymentAmount)
          const amount = entered > 0 ? round2(entered) : total
          const allocated = round2(Math.min(total, amount))
          await onSavePayment(
            {
              paymentFor: 'Bills',
              paymentDate: existingPayment?.paymentDate || todayIso(),
              vendor: saved.vendor || '',
              paymentMode: draft.paymentMode || existingPayment?.paymentMode || 'Cash',
              reference: display,
              notes:
                String(draft.paymentNotes || '').trim() ||
                `Payment recorded against bill ${display}`,
              attachments: [],
              amountPaid: String(amount),
              allocations:
                total > 0
                  ? [{ billId: saved.id, billNumber: display, amount: allocated }]
                  : [],
              advanceAmount: 0,
              recordedBillId: saved.id,
              status: 'Completed',
            },
            existingPayment?.id,
          )
          toast?.(`${display} saved & payment recorded`)
        } catch (payErr) {
          toast?.(
            `${display} saved, but payment could not be recorded: ${
              payErr?.message || 'Please try again.'
            }`,
          )
        }
      } else {
        toast?.(`${display} saved as ${saved.status || resolvedStatus}`)
      }
    } catch (err) {
      toast?.(err?.message || 'Could not save bill')
    } finally {
      setSaving(false)
    }
  }

  const saveDraft = () => save('draft')

  useFormHotkeys({ onSave: saveDraft, onAddRow: addItem })

  if (mode === 'list') {
    const totalBilled = round2(listRows.reduce((sum, row) => sum + row.__total, 0))
    const totalPaid = round2(listRows.reduce((sum, row) => sum + row.__paid, 0))
    const totalDue = round2(listRows.reduce((sum, row) => sum + row.__due, 0))
    const overdue = listRows.filter((row) => row.__status === 'Overdue')
    return (
      <PurchaseListPage
        title="Bills"
        subtitle="Record supplier bills with GST, track payment status and manage what you owe."
        records={listRows}
        newLabel="New Bill"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this bill?"
        searchPlaceholder="Search by bill #, vendor, reference or item..."
        searchKeys={[
          '__number',
          'docNumber',
          'billNumber',
          'vendor',
          'reference',
          (row) => (row.items || []).map((item) => item.item).join(' '),
        ]}
        filters={[
          {
            id: 'status',
            label: 'Payment Status',
            options: BILL_STATUS_FILTERS,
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
            label: 'Sort: Bill #',
            compare: (a, b) => String(a.__number || '').localeCompare(String(b.__number || '')),
          },
          {
            value: 'due',
            label: 'Sort: Due date',
            compare: (a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')),
          },
          {
            value: 'amount',
            label: 'Sort: Highest total',
            compare: (a, b) => b.__total - a.__total,
          },
        ]}
        stats={[
          {
            label: 'Total Bills',
            value: formatMoney(totalBilled, 'INR'),
            hint: `${listRows.length} ${listRows.length === 1 ? 'bill' : 'bills'} recorded`,
            tone: 'cyan',
            icon: <FileTextIcon size={17} />,
          },
          {
            label: 'Paid',
            value: formatMoney(totalPaid, 'INR'),
            hint: 'Settled with suppliers',
            tone: 'green',
            icon: <BanknoteIcon size={17} />,
          },
          {
            label: 'Outstanding',
            value: formatMoney(totalDue, 'INR'),
            hint: 'Still to be paid',
            tone: 'amber',
            icon: <IndianRupeeIcon size={17} />,
          },
          {
            label: 'Overdue Bills',
            value: String(overdue.length),
            hint: `${formatMoney(
              round2(overdue.reduce((sum, row) => sum + row.__due, 0)),
              'INR',
            )} past due`,
            tone: overdue.length ? 'red' : 'neutral',
            icon: <ClockIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: '__number',
            label: 'Bill #',
            render: (row) => (
              <div className="pur-cell-stack">
                <span className="pur-doc-no">{row.__number}</span>
                <small>{row.reference || 'No reference'}</small>
              </div>
            ),
          },
          {
            key: 'vendor',
            label: 'Vendor / Supplier',
            render: (row) => <span className="pur-cell-clip">{row.vendor || '—'}</span>,
          },
          {
            key: 'invoiceDate',
            label: 'Invoice Date',
            render: (row) => formatDateDisplay(row.invoiceDate),
          },
          {
            key: 'dueDate',
            label: 'Due Date',
            render: (row) => formatDateDisplay(row.dueDate),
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
          {
            key: 'total',
            label: 'Total',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(row.__total, row.currency || 'INR')}</span>
            ),
          },
          {
            key: 'paid',
            label: 'Paid',
            align: 'right',
            render: (row) => formatMoney(row.__paid, row.currency || 'INR'),
          },
          {
            key: 'due',
            label: 'Due',
            align: 'right',
            render: (row) => (
              <span className={row.__due > 0 ? 'pur-due-strong' : ''}>
                {formatMoney(row.__due, row.currency || 'INR')}
              </span>
            ),
          },
        ]}
        tableTitle="All Bills"
        emptyTitle="No bills yet"
        emptyText="Record your first supplier bill with items, tax, discount and payment tracking."
      />
    )
  }

  const isNew = !currentId
  const stickySummary = `Items: ${totalItems} · Qty: ${formatQty(totalQty)} · Tax: ${formatMoney(
    totals.taxTotal,
    currency,
  )} · Total Amount: ${formatMoney(totals.total, currency)} · Includes SGST + CGST`

  return (
    <div className="set-page pur-view pur-form-view pur-doc-form">
      <header className="pur-doc-head">
        <div className="pur-doc-head-main">
          <div className="pur-doc-title-line">
            <button
              type="button"
              className="set-btn is-ghost is-sm pur-back-btn"
              onClick={cancel}
              aria-label="Back to list"
            >
              <LeftIcon size={15} /> Back
            </button>
            <h2>
              {isNew ? 'New Bill' : 'Bill'} <span className="pur-doc-hash">#</span>
            </h2>
            <span className="pur-doc-number" data-doc-number>
              {isNew ? 'BILL-XXXXXX' : draft.docNumber || 'BILL-XXXXXX'}
            </span>
            <span className={`set-badge is-${STATUS_TONES[draft.status || 'Draft'] || 'neutral'}`}>
              {draft.status || 'Draft'}
            </span>
            <label className="pur-vendor-bill-no">
              <span>Vendor&apos;s Bill No.</span>
              <input
                type="text"
                className="set-input"
                value={draft.billNumber}
                onChange={(event) => setField('billNumber', event.target.value)}
                placeholder="Vendor's Bill No."
                aria-label="Vendor's Bill No."
              />
            </label>
          </div>
          <p className="pur-doc-sub">
            {isNew
              ? 'Create a new bill'
              : 'Update supplier bill details, items, tax, attachments and payment'}
          </p>
        </div>
        <div className="pur-doc-actions">
          <input
            ref={scanRef}
            type="file"
            className="pur-drop-input"
            accept=".csv,.txt,.tsv"
            onChange={(event) => importItems(event, 'AI Scan')}
            aria-label="Upload file for AI Scan"
          />
          <button
            type="button"
            className="set-btn is-soft"
            onClick={() => scanRef.current?.click()}
          >
            AI Scan
          </button>
          <button type="button" className="set-btn is-ghost" onClick={cancel}>
            Cancel
          </button>
          <SaveMenu
            label="Save Bill"
            options={BILL_SAVE_OPTIONS}
            onSelect={save}
            busy={saving}
          />
        </div>
      </header>

      <Card className="pur-form-card">
        <div className="pur-form-grid">
          <PField label="Vendor / Supplier" required error={errors.vendor}>
            <SearchSelect
              value={draft.vendor}
              onChange={(value) => setField('vendor', value)}
              options={vendorOptions}
              placeholder="Click to select vendor"
              ariaLabel="Vendor / Supplier"
            />
          </PField>
          <PField label="Invoice Date" required error={errors.invoiceDate}>
            <DateInput
              value={draft.invoiceDate}
              onChange={(event) => setInvoiceDate(event.target.value)}
              aria-label="Invoice Date"
            />
          </PField>
          <PField label="Due Date" error={errors.dueDate}>
            <DateInput
              value={draft.dueDate}
              onChange={(event) => setField('dueDate', event.target.value)}
              aria-label="Due Date"
            />
          </PField>
          <PField label="Payment Term">
            <SelectInput
              value={draft.paymentTerm}
              onChange={(event) => setPaymentTerm(event.target.value)}
              options={PAYMENT_TERM_OPTIONS}
              aria-label="Payment Term"
            />
          </PField>
          <PField label="Reference" className="pur-span-2">
            <TextInput
              value={draft.reference}
              onChange={(event) => setField('reference', event.target.value)}
              placeholder="Reference, e.g. PO Number, Sales Person names, Shipment Number etc... (Optional)"
              aria-label="Reference"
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
              placeholder="e.g. 29AABCT1332L1ZZ"
              aria-label="E-Commerce GSTIN"
            />
          </PField>
          <div className="pur-form-grid pur-form-grid-2 pur-span-all pur-toggle-grid">
            <SwitchRow
              title="Show Discount"
              hint="Show a bill-level discount and apply it before tax."
              checked={Boolean(draft.showDiscount)}
              onChange={(value) => setField('showDiscount', value)}
            />
            <SwitchRow
              title="Set Selling Price"
              hint="Keep item prices aligned with selling prices while billing."
              checked={Boolean(draft.setSellingPrice)}
              onChange={(value) => setField('setSellingPrice', value)}
            />
          </div>
        </div>
      </Card>

      <Card className="pur-form-card" pad={false}>
        <div className="set-card-head">
          <div className="set-card-title">
            <h3>Bill Items</h3>
            <p>Add items with quantity, unit, price and line total.</p>
          </div>
        </div>
        <RowToolbar
          shortcut={['Ctrl+S', 'Save', 'Alt+N', 'New Row']}
          onAddRow={addItem}
          addLabel="Add Item"
        >
          <button type="button" className="set-btn is-soft is-sm" onClick={syncItems}>
            Sync
          </button>
          <input
            ref={importRef}
            type="file"
            className="pur-drop-input"
            accept=".csv,.txt,.tsv"
            onChange={(event) => importItems(event, 'Import Excel')}
            aria-label="Upload file for Import Excel"
          />
          <button
            type="button"
            className="set-btn is-soft is-sm"
            onClick={() => importRef.current?.click()}
          >
            Import Excel
          </button>
        </RowToolbar>
        <div className="set-table-wrap pur-table-wrap">
          <table className="set-table pur-table pur-table-bill">
            <thead>
              <tr>
                <th className="pur-col-sno">S.No</th>
                <th>Item</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Price</th>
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
                    <td className="pur-money-cell">
                      <span className="pur-money">
                        {formatMoney(line?.total || 0, currency)}
                      </span>
                      <span className="pur-cell-caption">Net Amount + Tax</span>
                    </td>
                    <td className="pur-col-action">
                      <RemoveRowButton
                        label="Remove bill item"
                        onClick={() => removeItem(row.id)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="pur-table-add-row">
          <button type="button" className="set-link pur-add-charge" onClick={addItem}>
            <PlusIcon size={14} /> Add row
          </button>
          <div className="pur-table-add-actions">
            <button type="button" className="set-btn is-soft is-sm" onClick={syncItems}>
              Sync
            </button>
            <button
              type="button"
              className="set-btn is-soft is-sm"
              onClick={() => importRef.current?.click()}
            >
              Import Excel
            </button>
            <button
              type="button"
              className="set-btn is-soft is-sm"
              onClick={() => {
                attachRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                attachRef.current?.querySelector('input[type="file"]')?.click()
              }}
            >
              Files
            </button>
          </div>
        </div>
        {errors.items && <p className="set-hint is-error pur-table-error">{errors.items}</p>}
      </Card>

      <Card className="pur-form-card">
        <div className="pur-notes-summary">
          <div className="pur-notes-col">
            <PField label="Notes">
              <TextArea
                rows={6}
                value={draft.notes}
                onChange={(event) => setField('notes', event.target.value)}
                placeholder="Add any additional information for the customer..."
                aria-label="Notes"
              />
            </PField>
            <div ref={attachRef}>
              <div className="pur-attach-label">
                <span>Attachments (optional) - Max {MAX_ATTACHMENTS} files</span>
                <small>
                  {draft.attachments.length}/{MAX_ATTACHMENTS}
                </small>
              </div>
              <FileDropzone
                files={draft.attachments}
                onChange={(files) => setField('attachments', files)}
                onPickRaw={handleAttachments}
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx"
                title="Click to upload or drag and drop"
                hint="PDF, PNG, JPG, DOC, XLS (Max: 10MB)"
                ariaLabel="Bill attachments"
              />
            </div>
          </div>

          <div className="pur-notes-col">
            <div className="pur-summary-box pur-bill-summary">
              <h4>Bill Summary</h4>
              <SummaryRows
                rows={[{ label: 'Subtotal', value: formatMoney(totals.subtotal, currency) }]}
              />

              <div className="pur-summary-row pur-summary-control">
                <span>Discount</span>
                {draft.showDiscount ? (
                  <div className="pur-summary-discount">
                    <TextInput
                      type="number"
                      min="0"
                      step="any"
                      value={draft.discount}
                      onChange={(event) => setField('discount', event.target.value)}
                      aria-label="Discount"
                    />
                    <div className="pur-type-toggle" role="group" aria-label="Discount type">
                      <button
                        type="button"
                        className={draft.discountType !== 'Flat' ? 'is-active' : ''}
                        onClick={() => setField('discountType', '%')}
                        aria-pressed={draft.discountType !== 'Flat'}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        className={draft.discountType === 'Flat' ? 'is-active' : ''}
                        onClick={() => setField('discountType', 'Flat')}
                        aria-pressed={draft.discountType === 'Flat'}
                      >
                        {currencySymbol(currency)}
                      </button>
                    </div>
                  </div>
                ) : (
                  <span className="pur-summary-value">
                    {formatMoney(totals.discount, currency)}
                  </span>
                )}
              </div>

              <SummaryRows
                rows={[
                  {
                    label: 'SGST + CGST',
                    value: formatMoney(totals.taxTotal, currency),
                  },
                ]}
              />

              {draft.charges.length > 0 && (
                <div className="pur-charges">
                  {draft.charges.map((charge) => (
                    <div className="pur-charge-row" key={charge.id}>
                      <TextInput
                        value={charge.label}
                        onChange={(event) =>
                          updateCharge(charge.id, { label: event.target.value })
                        }
                        placeholder="Charge name (e.g. Freight)"
                        aria-label="Charge name"
                      />
                      <TextInput
                        type="number"
                        min="0"
                        step="any"
                        value={charge.amount}
                        onChange={(event) =>
                          updateCharge(charge.id, { amount: event.target.value })
                        }
                        placeholder="0.00"
                        aria-label="Charge amount"
                      />
                      <RemoveRowButton
                        label="Remove charge"
                        onClick={() => removeCharge(charge.id)}
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="pur-add-charge-row">
                <button type="button" className="set-link pur-add-charge" onClick={addCharge}>
                  <PlusIcon size={14} /> Add Charge
                </button>
              </div>

              <div className="pur-summary-row pur-summary-toggle">
                <span>Round Off</span>
                <div className="pur-roundoff-control">
                  {draft.roundOff && (
                    <span className="pur-roundoff-value">
                      {formatMoney(totals.roundOff, currency)}
                    </span>
                  )}
                  <Toggle
                    checked={Boolean(draft.roundOff)}
                    onChange={(value) => setField('roundOff', value)}
                    label="Round Off"
                  />
                </div>
              </div>

              <SummaryRows
                rows={[
                  ...(draft.charges.length > 0
                    ? [{ label: 'Charges', value: formatMoney(totals.charges, currency) }]
                    : []),
                  {
                    label: 'Total',
                    value: formatMoney(totals.total, currency),
                    strong: true,
                    tone: 'cyan',
                  },
                ]}
              />
              <p className="pur-summary-foot">
                {totalItems} {totalItems === 1 ? 'item' : 'items'} ·{' '}
                {formatMoney(totals.subtotal, currency)} before tax
              </p>
            </div>

            <div className="pur-payment-box">
              <h4>Add payment</h4>
              <div className="pur-payment-grid">
                <PField label="Payment Notes">
                  <TextInput
                    value={draft.paymentNotes}
                    onChange={(event) => setField('paymentNotes', event.target.value)}
                    placeholder="Payment notes"
                    aria-label="Payment Notes"
                  />
                </PField>
                <PField label="Amount">
                  <TextInput
                    type="number"
                    min="0"
                    step="any"
                    value={draft.paymentAmount}
                    onChange={(event) => setField('paymentAmount', event.target.value)}
                    placeholder={String(totals.total || '0.00')}
                    aria-label="Payment Amount"
                  />
                </PField>
                <PField label="Mode">
                  <SelectInput
                    value={draft.paymentMode || 'Cash'}
                    onChange={(event) => setField('paymentMode', event.target.value)}
                    options={PAYMENT_MODES.map((mode) => ({
                      value: mode.value,
                      label: mode.label,
                    }))}
                    aria-label="Payment Mode"
                  />
                </PField>
              </div>
            </div>

            <SwitchRow
              title="Mark as fully paid"
              hint="Mark this bill as settled even without recording a separate payment."
              checked={Boolean(draft.fullyPaid)}
              onChange={(value) => setField('fullyPaid', value)}
            />
          </div>
        </div>
      </Card>

      <div className="pur-bottom-bar">
        <FormBottomActions>
          <button type="button" className="set-btn is-ghost" onClick={cancel}>
            Cancel
          </button>
          <button type="button" className="set-btn is-primary" onClick={saveDraft} disabled={saving}>
            {saving ? 'Saving...' : 'Save Bill'}
          </button>
        </FormBottomActions>
      </div>

      <FormStickyFooter
        summary={stickySummary}
        actions={
          <>
            <button type="button" className="set-btn is-ghost is-sm" onClick={cancel}>
              Cancel
            </button>
            <SaveMenu
              label="Save Bill"
              options={BILL_SAVE_OPTIONS}
              onSelect={save}
              busy={saving}
            />
          </>
        }
      />
    </div>
  )
}
