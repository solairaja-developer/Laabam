import { useEffect, useMemo, useRef, useState } from 'react'
import { Card, DateInput, SelectInput, TextArea, TextInput } from '../settings/ui.jsx'
import {
  CATEGORY_OPTIONS,
  CURRENCIES,
  PORT_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_TONES,
  VENDORS,
  calcSimpleLine,
  countItems,
  emptyMaritime,
  formatDateDisplay,
  formatMoney,
  newRequisition,
  num,
  round2,
  sumItemQty,
  uid,
} from './purchaseData.js'
import {
  ExpandLink,
  FormBottomActions,
  FormStickyFooter,
  PField,
  PurchaseDocHeader,
  RemoveRowButton,
  RowToolbar,
  SuggestInput,
  SummaryRows,
  useFormHotkeys,
} from './purchaseUi.jsx'
import { PurchaseListPage } from './purchaseList.jsx'
import { readItemFile } from './purchaseTools.js'
import { BoxIcon, ClockIcon, FileTextIcon, IndianRupeeIcon } from '../icons.jsx'

function requisitionTotal(record) {
  return round2(
    (record?.items || []).reduce((sum, row) => sum + calcSimpleLine(row, 'unitPrice').total, 0),
  )
}

function createRow() {
  return {
    id: uid('prl'),
    itemId: '',
    item: '',
    preferredVendor: '',
    category: 'Raw Materials',
    qty: '1',
    unit: 'pcs',
    unitPrice: '',
    tax: '0',
  }
}

function requesterName(user) {
  return String(
    user?.full_name || user?.fullName || user?.name || user?.email || '',
  ).trim()
}

export default function RequisitionForm({
  records,
  catalog,
  user,
  newSignal,
  onSave,
  onDelete,
  toast,
}) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => newRequisition(requesterName(user)))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const scanRef = useRef(null)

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
      setDraft(newRequisition(requesterName(user)))
      setErrors({})
      return
    }
    const record = records.find((item) => item.id === id)
    if (!record) return
    setCurrentId(record.id)
    setDraft({
      ...newRequisition(requesterName(user)),
      ...record,
      priority: record.priority || 'Normal',
      showMaritime: Boolean(record.showMaritime),
      maritime: { ...emptyMaritime(), ...(record.maritime || {}) },
      items: record.items?.length
        ? record.items.map((row) => ({ ...createRow(), ...row, preferredVendor: row.preferredVendor || '' }))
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
    setDraft(newRequisition(requesterName(user)))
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

  const cancel = () => {
    setMode('list')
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
              category: CATEGORY_OPTIONS.includes(product.category) ? product.category : 'Other',
              unit: product.unit || row.unit || 'pcs',
              unitPrice: product.price ? String(product.price) : row.unitPrice,
              tax: String(product.taxRate ?? 0),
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
          unitPrice: product.price ? String(product.price) : row.unitPrice,
          tax: String(product.taxRate ?? row.tax ?? 0),
        }
      }),
    }))
    toast?.(matched ? `Synced ${matched} item${matched === 1 ? '' : 's'} with catalog` : 'No matching catalog items to sync')
  }

  const handleScan = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const rows = await readItemFile(file, { priceKey: 'unitPrice' })
      if (!rows.length) {
        toast?.('No rows found in the selected file')
        return
      }
      setDraft((prev) => {
        const meaningful = prev.items.filter(
          (row) => String(row.item || '').trim() || num(row.unitPrice) > 0,
        )
        return { ...prev, items: [...meaningful, ...rows] }
      })
      toast?.(`Imported ${rows.length} item${rows.length === 1 ? '' : 's'} from ${file.name}`)
    } catch (err) {
      toast?.(err?.message || 'Could not scan the selected file')
    }
  }

  const calcs = useMemo(() => draft.items.map((row) => calcSimpleLine(row, 'unitPrice')), [draft.items])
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
  const vendorOptions = useMemo(
    () => [
      { value: '', label: '— none —' },
      ...VENDORS.map((vendor) => ({ value: vendor, label: vendor })),
    ],
    [],
  )
  const currency = draft.currency || 'INR'
  const stickySummary = `Items: ${totalItems} · Qty: ${totalQty.toFixed(2)} · Est. Total: ${formatMoney(estTotal, currency)}`
  const isNew = !currentId

  const save = async () => {
    const nextErrors = {}
    const hasItem = draft.items.some((row) => row.item.trim() && Number(row.qty) > 0)
    const invalidItem = draft.items.some(
      (row) =>
        String(row.item || '').trim() &&
        (!(num(row.qty) > 0) || num(row.unitPrice) < 0 || num(row.tax) < 0),
    )
    if (!hasItem) nextErrors.items = 'Add at least one item with an item name and quantity.'
    else if (invalidItem) {
      nextErrors.items = 'Each item needs a quantity greater than 0 and non-negative price and tax.'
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
      toast?.(err?.message || 'Could not save purchase requisition')
    } finally {
      setSaving(false)
    }
  }

  useFormHotkeys({ onSave: save, onAddRow: addItem })

  if (mode === 'list') {
    const totalValue = round2(records.reduce((sum, record) => sum + requisitionTotal(record), 0))
    const totalItemsCount = records.reduce((sum, record) => sum + countItems(record.items || []), 0)
    const drafts = records.filter((record) => (record.status || 'Draft') === 'Draft').length
    return (
      <PurchaseListPage
        title="Purchase Requisitions"
        subtitle="Raise internal purchase requests with priority, items and estimated totals."
        records={records}
        newLabel="New Requisition"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this purchase requisition?"
        searchPlaceholder="Search by PR #, requester, department or item..."
        searchKeys={[
          'docNumber',
          'requestedBy',
          'department',
          'purpose',
          (row) => (row.items || []).map((item) => item.item).join(' '),
        ]}
        filters={[
          {
            id: 'priority',
            label: 'Priority',
            options: PRIORITY_OPTIONS,
            getValue: (row) => row.priority || 'Normal',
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
            label: 'Sort: PR #',
            compare: (a, b) => String(a.docNumber || '').localeCompare(String(b.docNumber || '')),
          },
          {
            value: 'amount',
            label: 'Sort: Highest value',
            compare: (a, b) => requisitionTotal(b) - requisitionTotal(a),
          },
        ]}
        stats={[
          {
            label: 'Total Requisitions',
            value: String(records.length),
            hint: `${drafts} in draft`,
            tone: 'cyan',
            icon: <FileTextIcon size={17} />,
          },
          {
            label: 'Estimated Value',
            value: formatMoney(totalValue, 'INR'),
            hint: 'Across all requisitions',
            tone: 'green',
            icon: <IndianRupeeIcon size={17} />,
          },
          {
            label: 'Items Requested',
            value: String(totalItemsCount),
            hint: 'Total line items',
            tone: 'blue',
            icon: <BoxIcon size={17} />,
          },
          {
            label: 'Drafts',
            value: String(drafts),
            hint: 'Waiting to be processed',
            tone: 'amber',
            icon: <ClockIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: 'docNumber',
            label: 'Requisition #',
            render: (row) => <span className="pur-doc-no">{row.docNumber}</span>,
          },
          {
            key: 'requester',
            label: 'Requested By',
            render: (row) => (
              <div className="pur-cell-stack">
                <span>{row.requestedBy || '—'}</span>
                <small>{row.department || 'No department'}</small>
              </div>
            ),
          },
          {
            key: 'priority',
            label: 'Priority',
            render: (row) => {
              const priority = row.priority || 'Normal'
              const tone =
                priority === 'Urgent'
                  ? 'red'
                  : priority === 'High'
                    ? 'amber'
                    : priority === 'Low'
                      ? 'neutral'
                      : 'blue'
              return <span className={`set-badge is-${tone}`}>{priority}</span>
            },
          },
          {
            key: 'requiredDate',
            label: 'Required Date',
            render: (row) => formatDateDisplay(row.requiredDate),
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
              <span className="pur-money">{formatMoney(requisitionTotal(row), row.currency || 'INR')}</span>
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
        tableTitle="All Purchase Requisitions"
        emptyTitle="No purchase requisitions yet"
        emptyText="Raise your first internal purchase request with items, priority and estimated rates."
      />
    )
  }

  const primaryLabel = isNew ? 'Create Requisition' : 'Update Requisition'

  return (
    <div className="set-page pur-view pur-form-view pur-doc-form">
      <PurchaseDocHeader
        title={isNew ? 'New Purchase Requisition' : 'Purchase Requisition'}
        mask="PR-XXXXXX"
        docNumber={draft.docNumber}
        isNew={isNew}
        status={draft.status || 'Draft'}
        subtitle={
          isNew
            ? 'Submit a new purchase requisition · number auto-assigned on save'
            : 'Update purchase requisition details, items and estimated totals'
        }
        onBack={() => setMode('list')}
        actions={
          <>
            <input
              ref={scanRef}
              type="file"
              className="pur-drop-input"
              accept=".csv,.txt,.tsv"
              onChange={handleScan}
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
            <button type="button" className="set-btn is-primary" onClick={save} disabled={saving}>
              {saving ? 'Saving...' : primaryLabel}
            </button>
          </>
        }
      />

      <Card className="pur-form-card">
        <div className="pur-form-grid">
          <PField label="Requested By">
            <TextInput
              value={draft.requestedBy}
              onChange={(event) => setField('requestedBy', event.target.value)}
              placeholder="e.g. solai raja"
              aria-label="Requested By"
            />
          </PField>
          <PField label="Department">
            <TextInput
              value={draft.department}
              onChange={(event) => setField('department', event.target.value)}
              placeholder="e.g. Engineering, Marine Ops"
              aria-label="Department"
            />
          </PField>
          <PField label="Priority">
            <SelectInput
              value={draft.priority}
              onChange={(event) => setField('priority', event.target.value)}
              options={PRIORITY_OPTIONS}
              aria-label="Priority"
            />
          </PField>
          <PField label="Required Date">
            <DateInput
              value={draft.requiredDate}
              onChange={(event) => setField('requiredDate', event.target.value)}
              aria-label="Required Date"
            />
          </PField>
          <PField label="Purpose" className="pur-span-2">
            <TextInput
              value={draft.purpose}
              onChange={(event) => setField('purpose', event.target.value)}
              placeholder="Brief description of why items are needed"
              aria-label="Purpose"
            />
          </PField>
          <PField label="Currency" className="pur-span-all">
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

      <Card className="pur-form-card" pad={false}>
        <div className="set-card-head">
          <div className="set-card-title">
            <h3>Requisition Items</h3>
            <p>Add the items you need, quantities and estimated prices.</p>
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
        </RowToolbar>
        <div className="set-table-wrap pur-table-wrap">
          <table className="set-table pur-table pur-table-requisition">
            <thead>
              <tr>
                <th>Item</th>
                <th>Preferred Vendor</th>
                <th>QTY / Unit</th>
                <th>Price</th>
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
                        placeholder="Search or create an item..."
                        ariaLabel="Item"
                      />
                    </td>
                    <td>
                      <div className="pur-preferred-vendor">
                        <SelectInput
                          value={row.preferredVendor || ''}
                          onChange={(event) =>
                            updateItem(row.id, { preferredVendor: event.target.value })
                          }
                          options={vendorOptions}
                          aria-label="Preferred Vendor"
                        />
                      </div>
                    </td>
                    <td>
                      <div className="pur-qty-unit-cell">
                        <TextInput
                          type="number"
                          min="0"
                          step="any"
                          value={row.qty}
                          onChange={(event) => updateItem(row.id, { qty: event.target.value })}
                          placeholder="0"
                          aria-label="Qty"
                        />
                        <span className="pur-unit-label">{row.unit || '—'}</span>
                      </div>
                    </td>
                    <td>
                      <TextInput
                        type="number"
                        min="0"
                        step="any"
                        value={row.unitPrice}
                        onChange={(event) => updateItem(row.id, { unitPrice: event.target.value })}
                        placeholder="0.00"
                        aria-label="Price"
                      />
                    </td>
                    <td className="pur-money-cell">
                      <span className="pur-money">{formatMoney(line.total, currency)}</span>
                      <span className="pur-cell-caption">Net Amount + Tax</span>
                    </td>
                    <td className="pur-col-action">
                      <RemoveRowButton
                        label="Remove requisition item"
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

      <Card className="pur-form-card">
        <div className="pur-notes-summary">
          <PField label="Notes">
            <TextArea
              rows={5}
              value={draft.notes}
              onChange={(event) => setField('notes', event.target.value)}
              placeholder="Add any additional information for the customer..."
              aria-label="Notes"
            />
          </PField>
          <div className="pur-summary-box">
            <h4>Requisition Summary</h4>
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
