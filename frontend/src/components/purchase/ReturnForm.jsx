import { useMemo, useState } from 'react'
import { Card, DateInput, SelectInput, TextArea, TextInput } from '../settings/ui.jsx'
import {
  RETURN_REASON_OPTIONS,
  STATUS_TONES,
  VENDORS,
  formatDateDisplay,
  formatMoney,
  newReturn,
  nextDocNumber,
  num,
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
} from './purchaseUi.jsx'
import { PurchaseListPage } from './purchaseList.jsx'
import { BoxIcon, DownloadIcon, IndianRupeeIcon, UsersIcon } from '../icons.jsx'

const TUTORIAL_STEPS = [
  'Click New Return to send goods back to a supplier.',
  'Link a purchase order or GRN, set the return reason and confirm returned items.',
  'Save the return to keep it in Draft and review it from the purchase returns list.',
]

function returnValue(record) {
  return round2(
    (record?.items || []).reduce(
      (sum, row) => sum + num(row.returnQty) * num(row.unitPrice),
      0,
    ),
  )
}

function createRow() {
  return {
    id: uid('rtl'),
    itemId: '',
    item: '',
    returnQty: '1',
    unitPrice: '',
    reason: '',
  }
}

function matchPoItem(po, row) {
  const items = po?.items || []
  if (row.itemId) {
    const byId = items.find((item) => String(item.itemId || '') === String(row.itemId))
    if (byId) return byId
  }
  const key = String(row.item || row.product || '').trim().toLowerCase()
  return items.find((item) => String(item.item || '').trim().toLowerCase() === key)
}

export default function ReturnForm({
  records,
  purchaseOrders = [],
  grns = [],
  catalog,
  onSave,
  onDelete,
  toast,
}) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => ({
    ...newReturn(),
    docNumber: nextDocNumber('PRN', records),
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const normalizeRecord = (record) => {
    const base = newReturn()
    return {
      ...base,
      ...record,
      items: record.items?.length
        ? record.items.map((row) => ({ ...createRow(), ...row }))
        : [createRow()],
    }
  }

  const openRecord = (id) => {
    if (!id) {
      setCurrentId(null)
      setDraft({ ...newReturn(), docNumber: nextDocNumber('PRN', records) })
      setErrors({})
      return
    }
    const record = records.find((item) => item.id === id)
    if (!record) return
    setCurrentId(record.id)
    setDraft(normalizeRecord(record))
    setErrors({})
  }

  const removeRecord = async (id) => {
    if (!window.confirm('Delete this purchase return?')) return
    const deleted = await onDelete(id)
    if (!deleted) return
    const remaining = records.filter((r) => r.id !== id)
    setCurrentId(null)
    setDraft({ ...newReturn(), docNumber: nextDocNumber('PRN', remaining) })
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

  const choosePurchaseOrder = (poId) => {
    const po = purchaseOrders.find((item) => item.id === poId)
    setDraft((prev) => {
      const currentGrn = grns.find((grn) => grn.id === prev.grnId)
      const keepGrn =
        poId && currentGrn && String(currentGrn.purchaseOrderId || '') === String(poId)
      const sourceRows = (po?.items || []).filter((row) => String(row.item || '').trim())
      const nextItems = sourceRows.length
        ? sourceRows.map((row) => ({
            id: uid('rtl'),
            itemId: row.itemId || '',
            item: row.item,
            returnQty: '1',
            unitPrice: row.price ?? '',
            reason: '',
          }))
        : prev.items
      return {
        ...prev,
        purchaseOrderId: poId || '',
        vendor: po?.vendor || prev.vendor,
        grnId: keepGrn ? prev.grnId : '',
        items: nextItems,
      }
    })
    setErrors((prev) => ({ ...prev, purchaseOrderId: '', vendor: '', items: '' }))
  }

  const chooseGrn = (grnId) => {
    const grn = grns.find((item) => item.id === grnId)
    if (!grn) {
      setDraft((prev) => ({ ...prev, grnId: '' }))
      setErrors((prev) => ({ ...prev, grnId: '' }))
      return
    }
    setDraft((prev) => {
      const poId = prev.purchaseOrderId || grn.purchaseOrderId || ''
      const po = purchaseOrders.find((item) => String(item.id) === String(poId))
      const sourceRows = (grn.items || []).filter(
        (row) => num(row.accepted ?? row.received) > 0 || String(row.product || '').trim(),
      )
      const nextItems = sourceRows.length
        ? sourceRows.map((row) => {
            const poItem = matchPoItem(po, row)
            const acceptedQty = num(row.accepted ?? row.received)
            return {
              id: uid('rtl'),
              itemId: row.itemId || poItem?.itemId || '',
              item: row.product || row.item || '',
              returnQty: acceptedQty > 0 ? String(acceptedQty) : '1',
              unitPrice: poItem?.price ?? prev.items.find((r) => r.item === (row.product || row.item))?.unitPrice ?? '',
              reason: row.reason && row.reason !== 'Good Condition' ? row.reason : '',
            }
          })
        : prev.items
      return {
        ...prev,
        grnId,
        purchaseOrderId: poId,
        vendor: grn.supplier || prev.vendor,
        items: nextItems,
      }
    })
    setErrors((prev) => ({ ...prev, grnId: '', vendor: '', items: '' }))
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
              unitPrice: product.price ? String(product.price) : row.unitPrice,
            }
          : row,
      ),
    }))
  }

  const productOptions = useMemo(
    () =>
      catalog.map((product) => ({
        value: product.name,
        label: product.name,
        sublabel: `${product.category || 'Other'} · ${product.unit || 'pcs'}`,
      })),
    [catalog],
  )

  const orderCurrency =
    purchaseOrders.find((po) => String(po.id) === String(draft.purchaseOrderId || ''))
      ?.currency || 'INR'

  const grnOptions = useMemo(() => {
    const source = draft.purchaseOrderId
      ? grns.filter(
          (grn) => String(grn.purchaseOrderId || '') === String(draft.purchaseOrderId),
        )
      : grns
    return source.map((grn) => ({
      value: grn.id,
      label: `${grn.docNumber}${grn.supplier ? ` — ${grn.supplier}` : ''}`,
    }))
  }, [grns, draft.purchaseOrderId])

  const save = async () => {
    const nextErrors = {}
    if (!draft.vendor) nextErrors.vendor = 'Vendor is required.'
    if (!draft.returnDate) nextErrors.returnDate = 'Return Date is required.'
    if (!draft.returnReason) nextErrors.returnReason = 'Return Reason is required.'
    const hasItem = draft.items.some((row) => row.item.trim() && Number(row.returnQty) > 0)
    const invalidItem = draft.items.some(
      (row) =>
        String(row.item || '').trim() &&
        (!(num(row.returnQty) > 0) || num(row.unitPrice) < 0),
    )
    if (!hasItem) nextErrors.items = 'Add at least one product with a return quantity.'
    else if (invalidItem) {
      nextErrors.items = 'Each item needs a return quantity greater than 0 and a non-negative price.'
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
        docNumber: draft.docNumber || nextDocNumber('PRN', records),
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
      toast?.(err?.message || 'Could not save purchase return')
    } finally {
      setSaving(false)
    }
  }

  if (mode === 'list') {
    const totalValue = round2(records.reduce((sum, record) => sum + returnValue(record), 0))
    const vendors = new Set(records.map((record) => record.vendor).filter(Boolean))
    const totalQty = records.reduce(
      (sum, record) =>
        sum + (record.items || []).reduce((inner, row) => inner + num(row.returnQty), 0),
      0,
    )
    const poNumber = (id) => purchaseOrders.find((po) => po.id === id)?.docNumber || '—'
    return (
      <PurchaseListPage
        title="Purchase Returns"
        subtitle="Return goods to suppliers and adjust your purchase bills."
        tutorialSteps={TUTORIAL_STEPS}
        records={records}
        newLabel="New Return"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this purchase return?"
        searchPlaceholder="Search by return #, vendor, PO # or item..."
        searchKeys={[
          'docNumber',
          'vendor',
          'returnReason',
          'creditNoteNo',
          (row) => (row.items || []).map((item) => item.item).join(' '),
        ]}
        filters={[
          { id: 'vendor', label: 'Vendor', options: [...vendors].sort() },
          { id: 'reason', label: 'Return Reason', options: RETURN_REASON_OPTIONS, key: 'returnReason' },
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
            label: 'Sort: Return #',
            compare: (a, b) => String(a.docNumber || '').localeCompare(String(b.docNumber || '')),
          },
          {
            value: 'amount',
            label: 'Sort: Highest value',
            compare: (a, b) => returnValue(b) - returnValue(a),
          },
          {
            value: 'date',
            label: 'Sort: Return date',
            compare: (a, b) =>
              String(b.returnDate || '').localeCompare(String(a.returnDate || '')),
          },
        ]}
        stats={[
          {
            label: 'Total Returns',
            value: String(records.length),
            hint: `${vendors.size} ${vendors.size === 1 ? 'vendor' : 'vendors'}`,
            tone: 'cyan',
            icon: <DownloadIcon size={17} />,
          },
          {
            label: 'Return Value',
            value: formatMoney(totalValue, 'INR'),
            hint: 'Across all returns',
            tone: 'green',
            icon: <IndianRupeeIcon size={17} />,
          },
          {
            label: 'Units Returned',
            value: String(round2(totalQty)),
            hint: 'Total returned quantity',
            tone: 'blue',
            icon: <BoxIcon size={17} />,
          },
          {
            label: 'Vendors',
            value: String(vendors.size),
            hint: 'Suppliers with returns',
            tone: 'amber',
            icon: <UsersIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: 'docNumber',
            label: 'Return #',
            render: (row) => (
              <div className="pur-cell-stack">
                <span className="pur-doc-no">{row.docNumber}</span>
                <small>{row.creditNoteNo || 'No credit note'}</small>
              </div>
            ),
          },
          {
            key: 'vendor',
            label: 'Vendor',
            render: (row) => <span className="pur-cell-clip">{row.vendor || '—'}</span>,
          },
          {
            key: 'po',
            label: 'Purchase Order',
            render: (row) => <span className="pur-doc-no">{poNumber(row.purchaseOrderId)}</span>,
          },
          {
            key: 'returnDate',
            label: 'Return Date',
            render: (row) => formatDateDisplay(row.returnDate),
          },
          {
            key: 'reason',
            label: 'Reason',
            render: (row) => row.returnReason || '—',
          },
          {
            key: 'items',
            label: 'Items',
            align: 'right',
            render: (row) => (row.items || []).length,
          },
          {
            key: 'total',
            label: 'Value',
            align: 'right',
            render: (row) => {
              const currency =
                purchaseOrders.find((po) => po.id === row.purchaseOrderId)?.currency || 'INR'
              return (
                <span className="pur-money">{formatMoney(returnValue(row), currency)}</span>
              )
            },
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
        tableTitle="All Purchase Returns"
        emptyTitle="No purchase returns yet"
        emptyText="Return goods to a supplier against a purchase order or GRN and capture credit details."
      />
    )
  }

  return (
    <div className="set-page pur-view">
      <PurchaseHeader
        title="Purchase Return"
        subtitle="Return goods to a supplier against a purchase order or GRN and capture credit details."
        docNumber={draft.docNumber}
        status={draft.status || 'Draft'}
        records={records}
        currentId={currentId}
        onOpen={openRecord}
        onDelete={removeRecord}
        recordLabel="Return"
        onBack={() => setMode('list')}
        actions={
          <button type="button" className="set-btn is-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving...' : 'Save Return'}
          </button>
        }
      />

      <Card title="Basic Details" subtitle="Link the return to a purchase order or GRN and provide the return reason.">
        <div className="set-grid set-grid-3">
          <PField label="Return #">
            <TextInput value={draft.docNumber} readOnly aria-label="Return #" />
          </PField>
          <PField label="Purchase order">
            <SearchSelect
              value={draft.purchaseOrderId || ''}
              onChange={choosePurchaseOrder}
              options={purchaseOrders.map((po) => ({
                value: po.id,
                label: `${po.docNumber}${po.vendor ? ` — ${po.vendor}` : ''}`,
              }))}
              placeholder={
                purchaseOrders.length ? 'Search purchase order...' : 'No purchase orders available'
              }
              ariaLabel="Purchase order"
            />
          </PField>
          <PField label="Vendor" required error={errors.vendor}>
            <SearchSelect
              value={draft.vendor}
              onChange={(value) => setField('vendor', value)}
              options={VENDORS}
              placeholder="Search vendor..."
              ariaLabel="Vendor"
            />
          </PField>
          <PField label="GRN">
            <SelectInput
              value={draft.grnId || ''}
              onChange={(event) => chooseGrn(event.target.value)}
              placeholder="Select GRN..."
              options={grnOptions}
              aria-label="GRN"
            />
          </PField>
          <PField label="Return Date" required error={errors.returnDate}>
            <DateInput
              value={draft.returnDate}
              onChange={(event) => setField('returnDate', event.target.value)}
              aria-label="Return Date"
            />
          </PField>
          <PField label="Return Reason" required error={errors.returnReason}>
            <SelectInput
              value={draft.returnReason}
              onChange={(event) => setField('returnReason', event.target.value)}
              placeholder="Select return reason..."
              options={RETURN_REASON_OPTIONS}
              aria-label="Return Reason"
            />
          </PField>
          <PField label="Credit Note #">
            <TextInput
              value={draft.creditNoteNo}
              onChange={(event) => setField('creditNoteNo', event.target.value)}
              placeholder="e.g. CN-1024"
              aria-label="Credit Note #"
            />
          </PField>
        </div>
      </Card>

      <Card
        title="Return Items"
        subtitle="Choose the products being returned with quantities, prices and item reasons."
        actions={<AddRowButton label="Add Item" onClick={addItem} />}
        pad={false}
      >
        <div className="set-table-wrap pur-table-wrap">
          <table className="set-table pur-table pur-table-return">
            <thead>
              <tr>
                <th>Product</th>
                <th>Return Qty</th>
                <th>Unit Price</th>
                <th>Total</th>
                <th>Reason</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {draft.items.map((row) => {
                const total = round2(num(row.returnQty) * num(row.unitPrice))
                return (
                  <tr key={row.id}>
                    <td className="pur-col-item">
                      <SuggestInput
                        value={row.item}
                        onChange={(value) => updateItem(row.id, { item: value, itemId: '' })}
                        onPick={(opt) => pickProduct(row.id, opt.value)}
                        suggestions={productOptions}
                        placeholder="Search product..."
                        ariaLabel="Product"
                      />
                    </td>
                    <td>
                      <TextInput
                        type="number"
                        min="0"
                        step="any"
                        value={row.returnQty}
                        onChange={(event) => updateItem(row.id, { returnQty: event.target.value })}
                        placeholder="0"
                        aria-label="Return Qty"
                      />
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
                    <td className="pur-money-cell">
                      <span className="pur-money">{formatMoney(total, orderCurrency)}</span>
                    </td>
                    <td>
                      <TextInput
                        value={row.reason}
                        onChange={(event) => updateItem(row.id, { reason: event.target.value })}
                        placeholder="Reason for this item"
                        aria-label="Reason"
                      />
                    </td>
                    <td className="pur-col-action">
                      <RemoveRowButton
                        label="Remove return item"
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

      <Card title="Notes" subtitle="Add internal notes about this return or credit note.">
        <PField label="Notes">
          <TextArea
            rows={5}
            value={draft.notes}
            onChange={(event) => setField('notes', event.target.value)}
            placeholder="Enter any notes for this purchase return..."
            aria-label="Notes"
          />
        </PField>
      </Card>
    </div>
  )
}
