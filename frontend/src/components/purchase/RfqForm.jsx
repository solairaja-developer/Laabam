import { useEffect, useMemo, useState } from 'react'
import { Card, DateInput, SelectInput, TextArea, TextInput } from '../settings/ui.jsx'
import {
  CURRENCIES,
  DELIVERY_TERM_OPTIONS,
  INCOTERM_OPTIONS,
  PAYMENT_TERM_OPTIONS,
  PORT_OPTIONS,
  STATUS_TONES,
  UNIT_OPTIONS,
  VENDORS,
  calcSimpleLine,
  countItems,
  emptyMaritime,
  formatDateDisplay,
  formatMoney,
  mergeOptions,
  newRfq,
  round2,
  sumItemQty,
  uid,
} from './purchaseData.js'
import {
  ExpandLink,
  FormBottomActions,
  FormStickyFooter,
  MultiSelect,
  PField,
  PurchaseDocHeader,
  RemoveRowButton,
  RowToolbar,
  SuggestInput,
  SummaryRows,
  useFormHotkeys,
} from './purchaseUi.jsx'
import { PurchaseListPage } from './purchaseList.jsx'
import { ClockIcon, FileTextIcon, IndianRupeeIcon, UsersIcon } from '../icons.jsx'

function rfqTotal(record) {
  return round2(
    (record?.items || []).reduce((sum, row) => sum + calcSimpleLine(row, 'targetPrice').total, 0),
  )
}

function createRow() {
  return {
    id: uid('rfql'),
    itemId: '',
    item: '',
    qty: '1',
    unit: 'pcs',
    targetPrice: '',
    tax: '0',
  }
}

export default function RfqForm({ records, prs = [], catalog, newSignal, onSave, onDelete, toast }) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => newRfq())
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [customVendors, setCustomVendors] = useState([])
  const [vendorInputOpen, setVendorInputOpen] = useState(false)
  const [vendorInput, setVendorInput] = useState('')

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
      setDraft(newRfq())
      setErrors({})
      return
    }
    const record = records.find((item) => item.id === id)
    if (!record) return
    setCurrentId(record.id)
    setDraft({
      ...newRfq(),
      ...record,
      incoterm: record.incoterm || '',
      deliveryTerm: record.deliveryTerm || '',
      vendors: Array.isArray(record.vendors) ? record.vendors : [],
      showMaritime: Boolean(record.showMaritime),
      maritime: { ...emptyMaritime(), ...(record.maritime || {}) },
      items: record.items?.length
        ? record.items.map((row) => ({ ...createRow(), ...row }))
        : [createRow()],
    })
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
    setDraft(newRfq())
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

  const choosePr = (prId) => {
    setField('linkedPrId', prId)
    const pr = prs.find((item) => item.id === prId)
    if (!pr) return
    setDraft((prev) => {
      const rowsEmpty = prev.items.every((row) => !String(row.item || '').trim())
      const nextItems =
        rowsEmpty && pr.items?.length
          ? pr.items.map((row) => ({
              id: uid('rfql'),
              itemId: row.itemId || '',
              item: row.item || '',
              qty: row.qty || '1',
              unit: row.unit || 'pcs',
              targetPrice: row.unitPrice ?? '',
              tax: row.tax ?? '0',
            }))
          : prev.items
      return {
        ...prev,
        linkedPrId: prId,
        currency: pr.currency || prev.currency || 'INR',
        items: nextItems,
      }
    })
    setErrors((prev) => ({ ...prev, items: '' }))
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
              targetPrice: product.price ? String(product.price) : row.targetPrice,
              tax: String(product.taxRate ?? 0),
            }
          : row,
      ),
    }))
  }

  const addCustomVendor = () => {
    const name = vendorInput.trim()
    if (!name) return
    setCustomVendors((prev) => mergeOptions(prev, [name]))
    setDraft((prev) => ({
      ...prev,
      vendors: mergeOptions(prev.vendors, [name]),
    }))
    setErrors((prev) => ({ ...prev, vendors: '' }))
    setVendorInput('')
    setVendorInputOpen(false)
  }

  const vendorOptions = useMemo(() => mergeOptions(VENDORS, customVendors), [customVendors])

  const calcs = useMemo(() => draft.items.map((row) => calcSimpleLine(row, 'targetPrice')), [draft.items])
  const subtotal = useMemo(() => round2(calcs.reduce((sum, line) => sum + line.base, 0)), [calcs])
  const estTotal = useMemo(() => round2(calcs.reduce((sum, line) => sum + line.total, 0)), [calcs])
  const totalItems = useMemo(() => countItems(draft.items), [draft.items])
  const totalQty = useMemo(() => sumItemQty(draft.items), [draft.items])
  const productOptions = useMemo(
    () =>
      catalog.map((product) => ({
        value: product.name,
        label: product.name,
        sublabel: `${product.category || 'Other'} · ${product.unit || 'pcs'}`,
      })),
    [catalog],
  )
  const currency = draft.currency || 'INR'
  const stickySummary = `Items: ${totalItems} · Qty: ${totalQty.toFixed(2)} · Est. Total: ${formatMoney(estTotal, currency)}`
  const isNew = !currentId

  const save = async () => {
    const nextErrors = {}
    if (!draft.title.trim()) nextErrors.title = 'Title is required.'
    if (!draft.issueDate) nextErrors.issueDate = 'Issue Date is required.'
    if (!draft.responseDeadline) nextErrors.responseDeadline = 'Response Deadline is required.'
    else if (draft.issueDate && draft.responseDeadline < draft.issueDate) {
      nextErrors.responseDeadline = 'Response Deadline cannot be before Issue Date.'
    }
    if (!draft.vendors.length) nextErrors.vendors = 'Select at least one vendor.'
    const hasItem = draft.items.some((row) => row.item.trim() && Number(row.qty) > 0)
    const invalidItem = draft.items.some(
      (row) =>
        String(row.item || '').trim() &&
        (!(Number(row.qty) > 0) ||
          Number(row.targetPrice || 0) < 0 ||
          Number(row.tax || 0) < 0),
    )
    if (!hasItem) nextErrors.items = 'Add at least one item with an item name and quantity.'
    else if (invalidItem) {
      nextErrors.items = 'Each item needs a quantity greater than 0 and non-negative target price and tax.'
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
        docNumber: isNew ? undefined : draft.docNumber,
      }
      const saved = await onSave(payload, currentId)
      setCurrentId(saved.id)
      setDraft((prev) => ({
        ...prev,
        ...saved,
        items: saved.items?.length ? saved.items : prev.items,
      }))
      setErrors({})
      toast?.(`${saved.docNumber} saved`)
    } catch (err) {
      toast?.(err?.message || 'Could not save RFQ')
    } finally {
      setSaving(false)
    }
  }

  useFormHotkeys({ onSave: save, onAddRow: addItem })

  if (mode === 'list') {
    const totalValue = round2(records.reduce((sum, record) => sum + rfqTotal(record), 0))
    const totalItemsCount = records.reduce((sum, record) => sum + countItems(record.items || []), 0)
    const totalInvites = records.reduce(
      (sum, record) => sum + (Array.isArray(record.vendors) ? record.vendors.length : 0),
      0,
    )
    const linked = records.filter((record) => record.linkedPrId).length
    return (
      <PurchaseListPage
        title="Requests for Quotation"
        subtitle="Invite selected vendors to quote on the items your team needs."
        records={records}
        newLabel="New RFQ"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this request for quotation?"
        searchPlaceholder="Search by RFQ #, title, vendor or item..."
        searchKeys={[
          'docNumber',
          'title',
          (row) => (row.vendors || []).join(' '),
          (row) => (row.items || []).map((item) => item.item).join(' '),
        ]}
        filters={[
          {
            id: 'linked',
            label: 'Linked PR',
            options: [
              { value: 'yes', label: 'With linked PR' },
              { value: 'no', label: 'Without linked PR' },
            ],
            getValue: (row) => (row.linkedPrId ? 'yes' : 'no'),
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
            label: 'Sort: RFQ #',
            compare: (a, b) => String(a.docNumber || '').localeCompare(String(b.docNumber || '')),
          },
          {
            value: 'deadline',
            label: 'Sort: Response deadline',
            compare: (a, b) =>
              String(a.responseDeadline || '9999').localeCompare(
                String(b.responseDeadline || '9999'),
              ),
          },
          {
            value: 'amount',
            label: 'Sort: Highest value',
            compare: (a, b) => rfqTotal(b) - rfqTotal(a),
          },
        ]}
        stats={[
          {
            label: 'Total RFQs',
            value: String(records.length),
            hint: `${linked} linked to a requisition`,
            tone: 'cyan',
            icon: <FileTextIcon size={17} />,
          },
          {
            label: 'Estimated Value',
            value: formatMoney(totalValue, 'INR'),
            hint: 'Across all RFQs',
            tone: 'green',
            icon: <IndianRupeeIcon size={17} />,
          },
          {
            label: 'Items Requested',
            value: String(totalItemsCount),
            hint: 'Total line items',
            tone: 'blue',
            icon: <ClockIcon size={17} />,
          },
          {
            label: 'Vendor Invites',
            value: String(totalInvites),
            hint: 'Selected across RFQs',
            tone: 'amber',
            icon: <UsersIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: 'docNumber',
            label: 'RFQ #',
            render: (row) => (
              <div className="pur-cell-stack">
                <span className="pur-doc-no">{row.docNumber}</span>
                <small>{row.title || 'No title'}</small>
              </div>
            ),
          },
          {
            key: 'vendors',
            label: 'Vendors',
            render: (row) =>
              row.vendors?.length ? (
                <span className="pur-cell-clip" title={row.vendors.join(', ')}>
                  {row.vendors.length === 1 ? row.vendors[0] : `${row.vendors.length} vendors`}
                </span>
              ) : (
                '—'
              ),
          },
          {
            key: 'issueDate',
            label: 'Issue Date',
            render: (row) => formatDateDisplay(row.issueDate),
          },
          {
            key: 'responseDeadline',
            label: 'Deadline',
            render: (row) => formatDateDisplay(row.responseDeadline),
          },
          {
            key: 'items',
            label: 'Items',
            align: 'right',
            render: (row) => countItems(row.items || []),
          },
          {
            key: 'total',
            label: 'Est. Total',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(rfqTotal(row), row.currency || 'INR')}</span>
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
        tableTitle="All Requests for Quotation"
        emptyTitle="No requests for quotation yet"
        emptyText="Invite vendors to quote by creating your first RFQ with items and target prices."
      />
    )
  }

  const primaryLabel = isNew ? 'Create RFQ' : 'Update RFQ'

  return (
    <div className="set-page pur-view pur-form-view pur-doc-form">
      <PurchaseDocHeader
        title={isNew ? 'New RFQ' : 'Request for Quotation'}
        mask="RFQ-XXXXXX"
        docNumber={draft.docNumber}
        isNew={isNew}
        status={draft.status || 'Draft'}
        subtitle={
          isNew
            ? 'Send an RFQ to vendors · number auto-assigned on save'
            : 'Update RFQ details, vendors, items and terms'
        }
        onBack={() => setMode('list')}
        actions={
          <>
            <button type="button" className="set-btn is-ghost" onClick={cancel}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={save} disabled={saving}>
              {saving ? 'Saving...' : primaryLabel}
            </button>
          </>
        }
      />

      <Card className="pur-form-card">
        <div className="pur-form-grid">
          <PField label="RFQ Number">
            <TextInput
              value={isNew ? 'RFQ-XXXXXX' : draft.docNumber}
              readOnly
              aria-label="RFQ Number"
            />
          </PField>
          <PField label="Title" required error={errors.title}>
            <TextInput
              value={draft.title}
              onChange={(event) => setField('title', event.target.value)}
              placeholder="e.g. Marine Engine Parts"
              aria-label="Title"
            />
          </PField>
          <PField label="Linked PR">
            <SelectInput
              value={draft.linkedPrId || ''}
              onChange={(event) => choosePr(event.target.value)}
              placeholder="None"
              options={prs.map((pr) => ({
                value: pr.id,
                label: `${pr.docNumber}${pr.purpose ? ` — ${pr.purpose}` : ''}`,
              }))}
              aria-label="Linked PR"
            />
          </PField>
          <PField label="Issue Date" required error={errors.issueDate}>
            <DateInput
              value={draft.issueDate}
              onChange={(event) => setField('issueDate', event.target.value)}
              aria-label="Issue Date"
            />
          </PField>
          <PField label="Response Deadline" required error={errors.responseDeadline}>
            <DateInput
              value={draft.responseDeadline}
              onChange={(event) => setField('responseDeadline', event.target.value)}
              aria-label="Response Deadline"
            />
          </PField>
          <PField label="Incoterm">
            <SelectInput
              value={draft.incoterm}
              onChange={(event) => setField('incoterm', event.target.value)}
              placeholder="Select"
              options={INCOTERM_OPTIONS}
              aria-label="Incoterm"
            />
          </PField>
          <PField label="Payment Term">
            <SelectInput
              value={draft.paymentTerm}
              onChange={(event) => setField('paymentTerm', event.target.value)}
              options={PAYMENT_TERM_OPTIONS}
              aria-label="Payment Term"
            />
          </PField>
          <PField label="Delivery Term">
            <SuggestInput
              value={draft.deliveryTerm}
              onChange={(value) => setField('deliveryTerm', value)}
              suggestions={DELIVERY_TERM_OPTIONS}
              placeholder="e.g. DDP Port Klang"
              ariaLabel="Delivery Term"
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

        <div className="pur-expand-row">
          <ExpandLink
            open={Boolean(draft.showMaritime)}
            onToggle={() => setField('showMaritime', !draft.showMaritime)}
            showLabel="Show Maritime Details"
            hideLabel="Hide Maritime Details"
          />
        </div>

        {draft.showMaritime && (
          <div className="pur-maritime-panel">
            <div className="pur-form-grid">
              <PField label="Vessel Name">
                <TextInput
                  value={draft.maritime.vessel}
                  onChange={(event) => setMaritime('vessel', event.target.value)}
                  placeholder="Vessel name"
                  aria-label="Vessel Name"
                />
              </PField>
              <PField label="Voyage Number">
                <TextInput
                  value={draft.maritime.voyageNo}
                  onChange={(event) => setMaritime('voyageNo', event.target.value)}
                  placeholder="Voyage number"
                  aria-label="Voyage Number"
                />
              </PField>
              <PField label="Port of Delivery">
                <SuggestInput
                  value={draft.maritime.portOfDelivery}
                  onChange={(value) => setMaritime('portOfDelivery', value)}
                  suggestions={PORT_OPTIONS}
                  placeholder="Start typing port name..."
                  ariaLabel="Port of Delivery"
                />
              </PField>
            </div>
          </div>
        )}
      </Card>

      <Card className="pur-form-card">
        <div className="pur-field-title-row">
          <span className="set-label">
            Select Vendors<em>*</em>
          </span>
          <button
            type="button"
            className="set-btn is-soft is-sm"
            onClick={() => setVendorInputOpen((prev) => !prev)}
          >
            Add Vendor
          </button>
        </div>
        {vendorInputOpen && (
          <div className="pur-add-vendor-row">
            <TextInput
              value={vendorInput}
              onChange={(event) => setVendorInput(event.target.value)}
              placeholder="Enter vendor name"
              aria-label="New vendor name"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addCustomVendor()
                }
              }}
            />
            <button type="button" className="set-btn is-primary is-sm" onClick={addCustomVendor}>
              Add
            </button>
          </div>
        )}
        <div className="pur-vendors-box">
          <MultiSelect
            value={draft.vendors}
            onChange={(value) => {
              setField('vendors', value)
            }}
            options={vendorOptions}
            placeholder="Click to add vendors"
            ariaLabel="Select Vendors"
          />
          {draft.vendors.length > 0 ? (
            <div className="pur-vendor-chips">
              {draft.vendors.map((vendor) => (
                <span className="pur-vendor-chip" key={vendor}>
                  {vendor}
                  <button
                    type="button"
                    aria-label={`Remove ${vendor}`}
                    onClick={() =>
                      setField(
                        'vendors',
                        draft.vendors.filter((item) => item !== vendor),
                      )
                    }
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <div className="pur-vendors-empty">Click to add vendors</div>
          )}
        </div>
        {errors.vendors && <p className="set-hint is-error">{errors.vendors}</p>}
      </Card>

      <Card className="pur-form-card" pad={false}>
        <div className="set-card-head">
          <div className="set-card-title">
            <h3>RFQ Items</h3>
            <p>List the requested items, quantities and target prices.</p>
          </div>
        </div>
        <RowToolbar
          shortcut={['Alt+N', 'New Row']}
          onAddRow={addItem}
          addLabel="Add Item"
        />
        <div className="set-table-wrap pur-table-wrap">
          <table className="set-table pur-table pur-table-rfq">
            <thead>
              <tr>
                <th>Item</th>
                <th>QTY</th>
                <th>Unit</th>
                <th>Target Price</th>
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
                        value={row.targetPrice}
                        onChange={(event) => updateItem(row.id, { targetPrice: event.target.value })}
                        placeholder="0.00"
                        aria-label="Target Price"
                      />
                    </td>
                    <td className="pur-money-cell">
                      <span className="pur-money">{formatMoney(line.total, currency)}</span>
                      <span className="pur-cell-caption">Est. Amount</span>
                    </td>
                    <td className="pur-col-action">
                      <RemoveRowButton label="Remove RFQ item" onClick={() => removeItem(row.id)} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {errors.items && <p className="set-hint is-error pur-table-error">{errors.items}</p>}
      </Card>

      <Card className="pur-form-card">
        <div className="pur-notes-summary">
          <PField label="Notes">
            <TextArea
              rows={5}
              value={draft.notes}
              onChange={(event) => setField('notes', event.target.value)}
              placeholder="Add any additional information..."
              aria-label="Notes"
            />
          </PField>
          <div className="pur-summary-box">
            <h4>RFQ Summary</h4>
            <SummaryRows
              rows={[
                { label: 'Subtotal', value: formatMoney(subtotal, currency) },
                { label: 'Total Items', value: String(totalItems) },
                {
                  label: 'Est. Total',
                  value: formatMoney(estTotal, currency),
                  strong: true,
                  tone: 'cyan',
                },
              ]}
            />
          </div>
        </div>
      </Card>

      <Card className="pur-form-card">
        <PField label="Terms & Conditions">
          <TextArea
            rows={4}
            value={draft.terms}
            onChange={(event) => setField('terms', event.target.value)}
            placeholder="Enter terms and conditions..."
            aria-label="Terms & Conditions"
          />
        </PField>
      </Card>

      <div className="pur-bottom-bar">
        <FormBottomActions>
          <button type="button" className="set-btn is-ghost" onClick={cancel}>
            Cancel
          </button>
          <button type="button" className="set-btn is-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving...' : primaryLabel}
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
            <button type="button" className="set-btn is-primary is-sm" onClick={save} disabled={saving}>
              {saving ? 'Saving...' : primaryLabel}
            </button>
          </>
        }
      />
    </div>
  )
}
