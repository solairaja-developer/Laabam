import { useMemo, useState } from 'react'
import { Card, DateInput, SelectInput, TextArea, TextInput } from '../settings/ui.jsx'
import {
  CURRENCIES,
  INCOTERM_OPTIONS,
  PAYMENT_TERM_OPTIONS,
  PORT_OPTIONS,
  STATUS_TONES,
  VENDORS,
  calcQuotationLine,
  countItems,
  formatDateDisplay,
  formatMoney,
  newQuotation,
  nextDocNumber,
  round2,
  uid,
} from './purchaseData.js'
import {
  AddRowButton,
  PField,
  PurchaseHeader,
  RemoveRowButton,
  SearchSelect,
  SuggestInput,
  SummaryRows,
} from './purchaseUi.jsx'
import { PurchaseListPage } from './purchaseList.jsx'
import { BoxIcon, FileTextIcon, IndianRupeeIcon, UsersIcon } from '../icons.jsx'

const TUTORIAL_STEPS = [
  'Click New Quotation to capture a supplier quote.',
  'Select the vendor and linked RFQ, then add quoted items with price, tax and discount.',
  'Save the quotation and compare it against other quotes in Quotation Comparison.',
]

function quoteTotal(record) {
  return round2(
    (record?.items || []).reduce((sum, row) => sum + calcQuotationLine(row).total, 0),
  )
}

function createRow() {
  return {
    id: uid('vql'),
    itemId: '',
    item: '',
    qty: '1',
    unit: 'pcs',
    unitPrice: '',
    taxPct: '18',
    discPct: '0',
  }
}

export default function QuotationForm({ records, rfqs = [], catalog, onSave, onDelete, toast }) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => ({
    ...newQuotation(),
    docNumber: nextDocNumber('VQ', records),
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const setMaritime = (key, value) => {
    setDraft((prev) => ({ ...prev, maritime: { ...prev.maritime, [key]: value } }))
  }

  const openRecord = (id) => {
    if (!id) {
      setCurrentId(null)
      setDraft({ ...newQuotation(), docNumber: nextDocNumber('VQ', records) })
      setErrors({})
      return
    }
    const record = records.find((item) => item.id === id)
    if (!record) return
    setCurrentId(record.id)
    setDraft({
      ...newQuotation(),
      ...record,
      maritime: { ...newQuotation().maritime, ...(record.maritime || {}) },
      items: record.items?.length ? record.items : [createRow()],
    })
    setErrors({})
  }

  const removeRecord = async (id) => {
    if (!window.confirm('Delete this vendor quotation?')) return
    const deleted = await onDelete(id)
    if (!deleted) return
    const remaining = records.filter((r) => r.id !== id)
    setCurrentId(null)
    setDraft({ ...newQuotation(), docNumber: nextDocNumber('VQ', remaining) })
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
              unitPrice: product.price ? String(product.price) : row.unitPrice,
              taxPct: String(product.taxRate ?? 18),
            }
          : row,
      ),
    }))
  }

  const calcs = useMemo(() => draft.items.map((row) => calcQuotationLine(row)), [draft.items])
  const subtotal = useMemo(() => round2(calcs.reduce((sum, line) => sum + line.gross, 0)), [calcs])
  const totalDiscount = useMemo(
    () => round2(calcs.reduce((sum, line) => sum + line.discount, 0)),
    [calcs],
  )
  const totalTax = useMemo(() => round2(calcs.reduce((sum, line) => sum + line.tax, 0)), [calcs])
  const grandTotal = useMemo(() => round2(calcs.reduce((sum, line) => sum + line.total, 0)), [calcs])
  const totalItems = useMemo(() => countItems(draft.items), [draft.items])

  const productOptions = useMemo(
    () =>
      catalog.map((product) => ({
        value: product.name,
        label: product.name,
        sublabel: `${product.category || 'Other'} · ${product.unit || 'pcs'}`,
      })),
    [catalog],
  )

  const save = async () => {
    const nextErrors = {}
    if (!draft.vendor) nextErrors.vendor = 'Vendor is required.'
    if (!draft.quotationDate) nextErrors.quotationDate = 'Quotation Date is required.'
    if (
      draft.validUntil &&
      draft.quotationDate &&
      draft.validUntil < draft.quotationDate
    ) {
      nextErrors.validUntil = 'Valid Until cannot be before Quotation Date.'
    }
    const hasItem = draft.items.some((row) => row.item.trim() && Number(row.qty) > 0)
    const invalidItem = draft.items.some(
      (row) =>
        String(row.item || '').trim() &&
        (!(Number(row.qty) > 0) ||
          Number(row.unitPrice || 0) < 0 ||
          Number(row.taxPct || 0) < 0 ||
          Number(row.discPct || 0) < 0),
    )
    if (!hasItem) nextErrors.items = 'Add at least one item with an item name and quantity.'
    else if (invalidItem) {
      nextErrors.items = 'Each item needs a quantity greater than 0 and non-negative price, tax and discount.'
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      toast?.('Please fix the highlighted fields')
      return
    }

    setSaving(true)
    try {
      const payload = {
        ...draft,
        status: 'Draft',
        docNumber: draft.docNumber || nextDocNumber('VQ', records),
      }
      const saved = await onSave(payload, currentId)
      setCurrentId(saved.id)
      setDraft((prev) => ({ ...prev, ...saved, items: saved.items?.length ? saved.items : prev.items }))
      setErrors({})
      toast?.(`${saved.docNumber} saved`)
    } catch (err) {
      toast?.(err?.message || 'Could not save vendor quotation')
    } finally {
      setSaving(false)
    }
  }

  if (mode === 'list') {
    const totalValue = round2(records.reduce((sum, record) => sum + quoteTotal(record), 0))
    const vendors = new Set(records.map((record) => record.vendor).filter(Boolean))
    const linked = records.filter((record) => record.linkedRfqId).length
    const rfqNumber = (id) => rfqs.find((rfq) => rfq.id === id)?.docNumber || '—'
    return (
      <PurchaseListPage
        title="Vendor Quotations"
        subtitle="Capture supplier quotes with pricing, discounts, tax and maritime details."
        tutorialSteps={TUTORIAL_STEPS}
        records={records}
        newLabel="New Quotation"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this vendor quotation?"
        searchPlaceholder="Search by quote #, vendor or item..."
        searchKeys={[
          'docNumber',
          'vendor',
          (row) => (row.items || []).map((item) => item.item).join(' '),
        ]}
        filters={[
          { id: 'vendor', label: 'Vendor', options: [...vendors].sort() },
          {
            id: 'linked',
            label: 'Linked RFQ',
            options: [
              { value: 'yes', label: 'Linked to RFQ' },
              { value: 'no', label: 'Not linked' },
            ],
            getValue: (row) => (row.linkedRfqId ? 'yes' : 'no'),
          },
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
            label: 'Sort: Quote #',
            compare: (a, b) => String(a.docNumber || '').localeCompare(String(b.docNumber || '')),
          },
          {
            value: 'amount',
            label: 'Sort: Highest value',
            compare: (a, b) => quoteTotal(b) - quoteTotal(a),
          },
        ]}
        stats={[
          {
            label: 'Total Quotations',
            value: String(records.length),
            hint: `${linked} linked to RFQs`,
            tone: 'cyan',
            icon: <FileTextIcon size={17} />,
          },
          {
            label: 'Quoted Value',
            value: formatMoney(totalValue, 'INR'),
            hint: 'Across all quotations',
            tone: 'green',
            icon: <IndianRupeeIcon size={17} />,
          },
          {
            label: 'Vendors',
            value: String(vendors.size),
            hint: 'Suppliers who quoted',
            tone: 'blue',
            icon: <UsersIcon size={17} />,
          },
          {
            label: 'Quoted Items',
            value: String(records.reduce((sum, record) => sum + countItems(record.items || []), 0)),
            hint: 'Total line items',
            tone: 'amber',
            icon: <BoxIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: 'docNumber',
            label: 'Quote #',
            render: (row) => (
              <div className="pur-cell-stack">
                <span className="pur-doc-no">{row.docNumber}</span>
                <small>{row.linkedRfqId ? `RFQ ${rfqNumber(row.linkedRfqId)}` : 'Direct quote'}</small>
              </div>
            ),
          },
          {
            key: 'vendor',
            label: 'Vendor',
            render: (row) => <span className="pur-cell-clip">{row.vendor || '—'}</span>,
          },
          {
            key: 'quotationDate',
            label: 'Quote Date',
            render: (row) => formatDateDisplay(row.quotationDate),
          },
          {
            key: 'validUntil',
            label: 'Valid Until',
            render: (row) => formatDateDisplay(row.validUntil),
          },
          {
            key: 'items',
            label: 'Items',
            align: 'right',
            render: (row) => countItems(row.items || []),
          },
          {
            key: 'total',
            label: 'Grand Total',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(quoteTotal(row), row.currency || 'INR')}</span>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (row) => (
              <span className={`set-badge is-${STATUS_TONES[row.status || 'Draft'] || 'neutral'}`}>
                {row.status || 'Draft'}
              </span>
            ),
          },
        ]}
        tableTitle="All Vendor Quotations"
        emptyTitle="No vendor quotations yet"
        emptyText="Capture supplier quotes with item pricing, discounts and validity dates."
      />
    )
  }

  return (
    <div className="set-page pur-view">
      <PurchaseHeader
        title="Vendor Quotations"
        subtitle="Capture supplier quotes with item pricing, discounts, tax and delivery terms."
        docNumber={draft.docNumber}
        status={draft.status || 'Draft'}
        records={records}
        currentId={currentId}
        onOpen={openRecord}
        onDelete={removeRecord}
        recordLabel="Quotation"
        onBack={() => setMode('list')}
        actions={
          <button type="button" className="set-btn is-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving...' : 'Save Quotation'}
          </button>
        }
      />

      <Card title="Quotation Basic Details" subtitle="Vendor, linked RFQ, validity and trade terms.">
        <div className="set-grid set-grid-3">
          <PField label="Quotation #">
            <TextInput value={draft.docNumber} readOnly aria-label="Quotation #" />
          </PField>
          <PField label="Vendor" required error={errors.vendor}>
            <SearchSelect
              value={draft.vendor}
              onChange={(value) => setField('vendor', value)}
              options={VENDORS}
              placeholder="Select vendor..."
              ariaLabel="Vendor"
            />
          </PField>
          <PField label="Linked RFQ">
            <SelectInput
              value={draft.linkedRfqId || ''}
              onChange={(event) => setField('linkedRfqId', event.target.value)}
              placeholder="Select RFQ..."
              options={rfqs.map((rfq) => ({
                value: rfq.id,
                label: `${rfq.docNumber}${rfq.title ? ` — ${rfq.title}` : ''}`,
              }))}
              aria-label="Linked RFQ"
            />
          </PField>
          <PField label="Quotation Date" required error={errors.quotationDate}>
            <DateInput
              value={draft.quotationDate}
              onChange={(event) => setField('quotationDate', event.target.value)}
              aria-label="Quotation Date"
            />
          </PField>
          <PField label="Valid Until" error={errors.validUntil}>
            <DateInput
              value={draft.validUntil}
              onChange={(event) => setField('validUntil', event.target.value)}
              aria-label="Valid Until"
            />
          </PField>
          <PField label="Lead Time (days)">
            <TextInput
              type="number"
              min="0"
              step="1"
              value={draft.leadTime}
              onChange={(event) => setField('leadTime', event.target.value)}
              placeholder="e.g. 7"
              aria-label="Lead Time (days)"
            />
          </PField>
          <PField label="Incoterm">
            <SelectInput
              value={draft.incoterm}
              onChange={(event) => setField('incoterm', event.target.value)}
              options={INCOTERM_OPTIONS}
              aria-label="Incoterm"
            />
          </PField>
          <PField label="Payment Terms">
            <SelectInput
              value={draft.paymentTerms}
              onChange={(event) => setField('paymentTerms', event.target.value)}
              options={PAYMENT_TERM_OPTIONS}
              aria-label="Payment Terms"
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

      <Card title="Maritime Details" subtitle="Shipping information for maritime quotations.">
        <div className="set-grid set-grid-3">
          <PField label="Vessel">
            <TextInput
              value={draft.maritime.vessel}
              onChange={(event) => setMaritime('vessel', event.target.value)}
              placeholder="Vessel name"
              aria-label="Vessel"
            />
          </PField>
          <PField label="Voyage #">
            <TextInput
              value={draft.maritime.voyageNo}
              onChange={(event) => setMaritime('voyageNo', event.target.value)}
              placeholder="Voyage number"
              aria-label="Voyage #"
            />
          </PField>
          <PField label="Port of Delivery">
            <SuggestInput
              value={draft.maritime.portOfDelivery}
              onChange={(value) => setMaritime('portOfDelivery', value)}
              suggestions={PORT_OPTIONS}
              placeholder="Search port of delivery..."
              ariaLabel="Port of Delivery"
            />
          </PField>
        </div>
      </Card>

      <Card
        title="Quotation Items"
        subtitle="Enter quoted rates, taxes and discounts for each item."
        actions={<AddRowButton label="Add Item" onClick={addItem} />}
        pad={false}
      >
        <div className="set-table-wrap pur-table-wrap">
          <table className="set-table pur-table pur-table-quotation">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Unit Price</th>
                <th>Tax %</th>
                <th>Disc %</th>
                <th>Total</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {draft.items.map((row, index) => {
                const line = calcs[index]
                return (
                  <tr key={row.id}>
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
                      <span className="pur-unit-label">{row.unit || '—'}</span>
                    </td>
                    <td>
                      <TextInput
                        type="number"
                        min="0"
                        step="any"
                        value={row.unitPrice}
                        onChange={(event) => updateItem(row.id, { unitPrice: event.target.value })}
                        placeholder="0.00"
                        aria-label="Unit Price"
                      />
                    </td>
                    <td>
                      <div className="pur-suffix-input">
                        <TextInput
                          type="number"
                          min="0"
                          step="any"
                          value={row.taxPct}
                          onChange={(event) => updateItem(row.id, { taxPct: event.target.value })}
                          placeholder="0"
                          aria-label="Tax %"
                        />
                        <span>%</span>
                      </div>
                    </td>
                    <td>
                      <div className="pur-suffix-input">
                        <TextInput
                          type="number"
                          min="0"
                          step="any"
                          value={row.discPct}
                          onChange={(event) => updateItem(row.id, { discPct: event.target.value })}
                          placeholder="0"
                          aria-label="Disc %"
                        />
                        <span>%</span>
                      </div>
                    </td>
                    <td className="pur-money-cell">
                      <span className="pur-money">{formatMoney(line.total, draft.currency)}</span>
                    </td>
                    <td className="pur-col-action">
                      <RemoveRowButton
                        label="Remove quotation item"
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

      <Card title="Notes & Summary" subtitle="Add notes for the quote and review its value.">
        <div className="pur-notes-summary">
          <PField label="Notes">
            <TextArea
              rows={6}
              value={draft.notes}
              onChange={(event) => setField('notes', event.target.value)}
              placeholder="Enter any notes about this quotation..."
              aria-label="Notes"
            />
          </PField>
          <div className="pur-summary-box">
            <h4>Summary</h4>
            <SummaryRows
              rows={[
                { label: 'Subtotal', value: formatMoney(subtotal, draft.currency) },
                { label: 'Total Discount', value: formatMoney(totalDiscount, draft.currency) },
                { label: 'Total Tax', value: formatMoney(totalTax, draft.currency) },
                { label: 'Total Items', value: String(totalItems) },
                {
                  label: 'Grand Total',
                  value: formatMoney(grandTotal, draft.currency),
                  strong: true,
                  tone: 'cyan',
                },
              ]}
            />
          </div>
        </div>
      </Card>
    </div>
  )
}
