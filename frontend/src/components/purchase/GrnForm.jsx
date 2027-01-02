import { useEffect, useMemo, useState } from 'react'
import {
  Card,
  DateInput,
  EmptyState,
  Progress,
  SelectInput,
  TextArea,
  TextInput,
} from '../settings/ui.jsx'
import {
  GRN_REASON_OPTIONS,
  GRN_SAVE_OPTIONS,
  PORT_OPTIONS,
  STATUS_TONES,
  WAREHOUSES,
  formatDateDisplay,
  formatQty,
  newGrn,
  num,
  uid,
} from './purchaseData.js'
import {
  EmptyTableRow,
  ExpandLink,
  FormBottomActions,
  FormStickyFooter,
  PField,
  PurchaseDocHeader,
  RowToolbar,
  SaveMenu,
  SuggestInput,
  SummaryRows,
  useFormHotkeys,
} from './purchaseUi.jsx'
import { PurchaseListPage } from './purchaseList.jsx'
import { BoxIcon, CheckCircleIcon, ClockIcon, FileTextIcon } from '../icons.jsx'

function grnTotals(record) {
  const received = (record?.items || []).reduce((sum, row) => sum + num(row.received), 0)
  const accepted = (record?.items || []).reduce((sum, row) => sum + num(row.accepted), 0)
  return { received, accepted }
}

function itemKey(itemId, product) {
  if (itemId) return `id:${String(itemId)}`
  return `name:${String(product || '').trim().toLowerCase()}`
}

function priorReceivedMap(grns, purchaseOrderId, excludeId) {
  const map = new Map()
  for (const grn of grns) {
    if (String(grn.id) === String(excludeId)) continue
    if (String(grn.purchaseOrderId || '') !== String(purchaseOrderId || '')) continue
    if (grn.status === 'Draft' || grn.status === 'Rejected') continue
    for (const row of grn.items || []) {
      const key = itemKey(row.itemId, row.product)
      map.set(key, (map.get(key) || 0) + num(row.received))
    }
  }
  return map
}

export default function GrnForm({
  records,
  purchaseOrders = [],
  warehouses = WAREHOUSES,
  newSignal,
  onSave,
  onDelete,
  onNavigate,
  toast,
}) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => newGrn())
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const setShipping = (key, value) => {
    setDraft((prev) => ({ ...prev, shipping: { ...prev.shipping, [key]: value } }))
  }

  const normalizeRecord = (record) => {
    const base = newGrn()
    return {
      ...base,
      ...record,
      shipping: { ...base.shipping, ...(record.shipping || {}) },
      items: (record.items || []).map((row) => ({
        ...row,
        id: row.id || uid('grnl'),
        itemId: row.itemId || '',
        product: row.product || '',
        uom: row.uom || row.unit || 'pcs',
        ordered: num(row.ordered ?? row.orderedQty),
        previouslyReceived: num(row.previouslyReceived),
        received: row.received ?? '',
        accepted: row.accepted ?? '',
        rejected: row.rejected ?? '',
        batchNo: row.batchNo || '',
        expiry: row.expiry || '',
        reason: row.reason || '',
      })),
    }
  }

  const openRecord = (id) => {
    if (!id) {
      setCurrentId(null)
      setDraft(newGrn())
      setErrors({})
      return
    }
    const record = records.find((item) => item.id === id)
    if (!record) return
    setCurrentId(record.id)
    setDraft(normalizeRecord(record))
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
    setDraft(newGrn())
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

  const choosePurchaseOrder = (poId) => {
    if (!poId) {
      setDraft((prev) => ({
        ...prev,
        purchaseOrderId: '',
        purchaseOrderNumber: '',
        supplier: '',
        items: [],
      }))
      setErrors((prev) => ({ ...prev, purchaseOrderId: '', items: '' }))
      return
    }
    const po = purchaseOrders.find((item) => item.id === poId)
    if (!po) return
    const prior = priorReceivedMap(records, po.id, currentId)
    const items = (po.items || [])
      .filter((row) => String(row.item || '').trim())
      .map((row, index) => {
        const key = itemKey(row.itemId, row.item)
        return {
          id: uid('grnl'),
          itemId: row.itemId || '',
          product: row.item,
          uom: row.unit || 'pcs',
          ordered: num(row.qty),
          previouslyReceived: prior.get(key) || 0,
          received: '',
          accepted: '',
          rejected: '',
          batchNo: '',
          expiry: '',
          reason: '',
          _rowKey: `${key}-${index}`,
        }
      })
    setDraft((prev) => ({
      ...prev,
      purchaseOrderId: po.id,
      purchaseOrderNumber: po.docNumber || '',
      supplier: po.vendor || '',
      items,
    }))
    setErrors((prev) => ({ ...prev, purchaseOrderId: '', items: '' }))
  }

  const updateItem = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    }))
    setErrors((prev) => ({ ...prev, items: '' }))
  }

  const updateReceived = (id, value) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        if (row.id !== id) return row
        const previousReceived = row.received
        let accepted = row.accepted
        if (
          accepted === '' ||
          accepted === previousReceived ||
          num(accepted) === num(previousReceived)
        ) {
          accepted = value
        }
        const rejected = row.rejected === '' ? '0' : row.rejected
        return { ...row, received: value, accepted, rejected }
      }),
    }))
    setErrors((prev) => ({ ...prev, items: '' }))
  }

  const totals = useMemo(() => {
    const ordered = draft.items.reduce((sum, row) => sum + num(row.ordered), 0)
    const received = draft.items.reduce((sum, row) => sum + num(row.received), 0)
    const accepted = draft.items.reduce((sum, row) => sum + num(row.accepted), 0)
    const rejected = draft.items.reduce((sum, row) => sum + num(row.rejected), 0)
    const fulfillment = ordered > 0 ? Math.min(100, (received / ordered) * 100) : 0
    return { ordered, received, accepted, rejected, fulfillment }
  }, [draft.items])

  const fulfillmentPct = Math.round(totals.fulfillment * 10) / 10
  const stickySummary = `Items: ${draft.items.length} · Received: ${formatQty(totals.received)} · Fulfillment: ${fulfillmentPct}%`
  const isNew = !currentId

  const save = async (status) => {
    const nextErrors = {}
    if (status !== 'Draft') {
      if (!draft.purchaseOrderId) nextErrors.purchaseOrderId = 'Purchase Order is required.'
      if (!draft.receivedDate) nextErrors.receivedDate = 'Received Date is required.'
      if (!draft.items.length) nextErrors.items = 'Select a purchase order with items to receive.'
      const hasReceived = draft.items.some((row) => num(row.received) > 0)
      if (draft.items.length && !hasReceived) {
        nextErrors.items = 'Enter a received quantity for at least one item.'
      }
      const negativeQty = draft.items.some(
        (row) => num(row.received) < 0 || num(row.accepted) < 0 || num(row.rejected) < 0,
      )
      if (!nextErrors.items && negativeQty) {
        nextErrors.items = 'Received, Accepted and Rejected quantities cannot be negative.'
      }
      const overReceived = draft.items.some(
        (row) => num(row.accepted) + num(row.rejected) > num(row.received),
      )
      if (!nextErrors.items && overReceived) {
        nextErrors.items = 'Accepted + Rejected cannot exceed Received for any item.'
      }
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
        status,
        docNumber: isNew ? undefined : draft.docNumber,
        items: draft.items.map(({ _rowKey, ...row }) => row),
      }
      const saved = await onSave(payload, currentId)
      setCurrentId(saved.id)
      setDraft((prev) => {
        const normalized = normalizeRecord(saved)
        return {
          ...prev,
          ...normalized,
          items: normalized.items.length ? normalized.items : prev.items,
        }
      })
      setErrors({})
      toast?.(`${saved.docNumber} saved as ${saved.status || status}`)
    } catch (err) {
      toast?.(err?.message || 'Could not save goods received note')
    } finally {
      setSaving(false)
    }
  }

  const saveDraft = () => save('Draft')

  useFormHotkeys({ onSave: saveDraft })

  if (mode === 'list') {
    const receivedTotal = records.reduce((sum, record) => sum + grnTotals(record).received, 0)
    const acceptedTotal = records.reduce((sum, record) => sum + grnTotals(record).accepted, 0)
    const acceptedCount = records.filter((record) => record.status === 'Accepted').length
    const pendingCount = records.filter((record) =>
      ['Draft', 'Inspected', 'Partial'].includes(record.status || 'Draft'),
    ).length
    return (
      <PurchaseListPage
        title="Goods Received Notes"
        subtitle="Record received goods with accepted, rejected, batch and fulfillment details."
        records={records}
        newLabel="New GRN"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this goods received note?"
        searchPlaceholder="Search by GRN #, PO #, supplier or warehouse..."
        searchKeys={[
          'docNumber',
          'purchaseOrderNumber',
          'supplier',
          'warehouse',
          'deliveryNoteNo',
        ]}
        filters={[
          { id: 'warehouse', label: 'Warehouse', options: warehouses },
          {
            id: 'status',
            label: 'Status',
            options: GRN_SAVE_OPTIONS.map((opt) => opt.status),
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
            label: 'Sort: GRN #',
            compare: (a, b) => String(a.docNumber || '').localeCompare(String(b.docNumber || '')),
          },
          {
            value: 'date',
            label: 'Sort: Received date',
            compare: (a, b) =>
              String(b.receivedDate || '').localeCompare(String(a.receivedDate || '')),
          },
        ]}
        stats={[
          {
            label: 'Total GRNs',
            value: String(records.length),
            hint: `${acceptedCount} accepted`,
            tone: 'cyan',
            icon: <FileTextIcon size={17} />,
          },
          {
            label: 'Quantity Received',
            value: formatQty(receivedTotal),
            hint: 'Across all receipts',
            tone: 'blue',
            icon: <BoxIcon size={17} />,
          },
          {
            label: 'Quantity Accepted',
            value: formatQty(acceptedTotal),
            hint: 'Passed inspection',
            tone: 'green',
            icon: <CheckCircleIcon size={17} />,
          },
          {
            label: 'In Progress',
            value: String(pendingCount),
            hint: 'Draft, inspected or partial',
            tone: 'amber',
            icon: <ClockIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: 'docNumber',
            label: 'GRN #',
            render: (row) => (
              <div className="pur-cell-stack">
                <span className="pur-doc-no">{row.docNumber}</span>
                <small>{row.deliveryNoteNo || 'No delivery note'}</small>
              </div>
            ),
          },
          {
            key: 'po',
            label: 'Purchase Order',
            render: (row) => <span className="pur-doc-no">{row.purchaseOrderNumber || '—'}</span>,
          },
          {
            key: 'supplier',
            label: 'Supplier',
            render: (row) => <span className="pur-cell-clip">{row.supplier || '—'}</span>,
          },
          {
            key: 'receivedDate',
            label: 'Received Date',
            render: (row) => formatDateDisplay(row.receivedDate),
          },
          {
            key: 'warehouse',
            label: 'Warehouse',
            render: (row) => row.warehouse || '—',
          },
          {
            key: 'qty',
            label: 'Received / Accepted',
            align: 'right',
            render: (row) => {
              const itemTotals = grnTotals(row)
              return (
                <div className="pur-cell-stack is-right">
                  <span>{formatQty(itemTotals.received)}</span>
                  <small>{formatQty(itemTotals.accepted)} accepted</small>
                </div>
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
        tableTitle="All Goods Received Notes"
        emptyTitle="No goods received notes yet"
        emptyText="Record a receipt against a purchase order with accepted, rejected and batch details."
      />
    )
  }

  return (
    <div className="set-page pur-view pur-form-view pur-doc-form">
      <PurchaseDocHeader
        title={isNew ? 'New GRN' : 'Goods Received Note'}
        mask="GRN-XXXXXX"
        docNumber={draft.docNumber}
        isNew={isNew}
        status={draft.status || 'Draft'}
        subtitle={
          isNew
            ? 'Record goods received against a purchase order · number auto-assigned on save'
            : 'Update goods received note details, quantities and inspection results'
        }
        onBack={() => setMode('list')}
        actions={
          <>
            <button type="button" className="set-btn is-ghost" onClick={cancel}>
              Cancel
            </button>
            <SaveMenu
              label="Save GRN"
              options={GRN_SAVE_OPTIONS}
              onSelect={save}
              busy={saving}
            />
          </>
        }
      />

      {purchaseOrders.length === 0 ? (
        <Card className="pur-form-card pur-po-empty-card">
          <EmptyState
            icon={
              <span className="pur-empty-icon">
                <BoxIcon size={24} />
              </span>
            }
            title="There are no purchase orders yet"
            text="A goods received note records what arrived against an order, so a purchase order has to exist first."
            action={
              <button
                type="button"
                className="set-btn is-primary"
                onClick={() => onNavigate?.('purchase-orders')}
              >
                Create a purchase order
              </button>
            }
          />
        </Card>
      ) : (
        <>
          <Card className="pur-form-card">
            <div className="pur-form-grid">
              <PField label="Purchase Order" required error={errors.purchaseOrderId}>
                <SelectInput
                  value={draft.purchaseOrderId || ''}
                  onChange={(event) => choosePurchaseOrder(event.target.value)}
                  placeholder="Select purchase order..."
                  options={purchaseOrders.map((po) => ({
                    value: po.id,
                    label: `${po.docNumber} — ${po.vendor || 'No vendor'}`,
                  }))}
                  aria-label="Purchase Order"
                />
              </PField>
              <PField label="Received Date" required error={errors.receivedDate}>
                <DateInput
                  value={draft.receivedDate}
                  onChange={(event) => setField('receivedDate', event.target.value)}
                  aria-label="Received Date"
                />
              </PField>
              <PField label="Delivery Note#">
                <TextInput
                  value={draft.deliveryNoteNo}
                  onChange={(event) => setField('deliveryNoteNo', event.target.value)}
                  placeholder="DN reference"
                  aria-label="Delivery Note#"
                />
              </PField>
              <PField label="Warehouse">
                <SelectInput
                  value={draft.warehouse}
                  onChange={(event) => setField('warehouse', event.target.value)}
                  placeholder="— No warehouse —"
                  options={warehouses}
                  aria-label="Warehouse"
                />
              </PField>
            </div>

            <div className="pur-expand-row">
              <ExpandLink
                open={Boolean(draft.showShipping)}
                onToggle={() => setField('showShipping', !draft.showShipping)}
                showLabel="Show Maritime / Shipping Details"
                hideLabel="Hide Maritime / Shipping Details"
              />
            </div>

            {draft.showShipping && (
              <div className="pur-maritime-panel">
                <div className="pur-form-grid pur-form-grid-4">
                  <PField label="Vessel Name">
                    <TextInput
                      value={draft.shipping.vessel}
                      onChange={(event) => setShipping('vessel', event.target.value)}
                      placeholder="Vessel name"
                      aria-label="Vessel Name"
                    />
                  </PField>
                  <PField label="Voyage#">
                    <TextInput
                      value={draft.shipping.voyageNo}
                      onChange={(event) => setShipping('voyageNo', event.target.value)}
                      placeholder="Voyage number"
                      aria-label="Voyage#"
                    />
                  </PField>
                  <PField label="Port of Receipt">
                    <SuggestInput
                      value={draft.shipping.portOfReceipt}
                      onChange={(value) => setShipping('portOfReceipt', value)}
                      suggestions={PORT_OPTIONS}
                      placeholder="Start typing port name..."
                      ariaLabel="Port of Receipt"
                    />
                  </PField>
                  <PField label="Container#">
                    <TextInput
                      value={draft.shipping.containerNo}
                      onChange={(event) => setShipping('containerNo', event.target.value)}
                      placeholder="Container number"
                      aria-label="Container#"
                    />
                  </PField>
                </div>
              </div>
            )}
          </Card>

          <Card className="pur-form-card" pad={false}>
            <div className="set-card-head">
              <div className="set-card-title">
                <h3>Received Items</h3>
                <p>
                  {draft.purchaseOrderNumber
                    ? `Items from ${draft.purchaseOrderNumber}. Enter received, accepted and rejected quantities.`
                    : 'Select a purchase order above to load its items.'}
                </p>
              </div>
            </div>
            <RowToolbar shortcut={['Ctrl+S', 'Save']} />
            <div className="set-table-wrap pur-table-wrap">
              <table className="set-table pur-table pur-table-grn">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>UOM</th>
                    <th className="is-right">Ordered</th>
                    <th className="is-right">Pending</th>
                    <th>Received</th>
                    <th>Accepted</th>
                    <th>Rejected</th>
                    <th>Batch No</th>
                    <th>Expiry</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.items.length === 0 ? (
                    <EmptyTableRow colSpan={10}>
                      Select a Purchase Order above to load items
                    </EmptyTableRow>
                  ) : (
                    draft.items.map((row) => {
                      const pending = Math.max(
                        0,
                        num(row.ordered) - num(row.previouslyReceived) - num(row.received),
                      )
                      return (
                        <tr key={row.id}>
                          <td>
                            <span className="pur-product-name">{row.product}</span>
                          </td>
                          <td>
                            <span className="pur-unit-label">{row.uom || '—'}</span>
                          </td>
                          <td className="is-right pur-qty-static">{formatQty(row.ordered)}</td>
                          <td className="is-right pur-qty-static">{formatQty(pending)}</td>
                          <td>
                            <TextInput
                              type="number"
                              min="0"
                              step="any"
                              value={row.received}
                              onChange={(event) => updateReceived(row.id, event.target.value)}
                              placeholder="0"
                              aria-label={`Received quantity for ${row.product}`}
                            />
                          </td>
                          <td>
                            <TextInput
                              type="number"
                              min="0"
                              step="any"
                              value={row.accepted}
                              onChange={(event) =>
                                updateItem(row.id, { accepted: event.target.value })
                              }
                              placeholder="0"
                              aria-label={`Accepted quantity for ${row.product}`}
                            />
                          </td>
                          <td>
                            <TextInput
                              type="number"
                              min="0"
                              step="any"
                              value={row.rejected}
                              onChange={(event) =>
                                updateItem(row.id, { rejected: event.target.value })
                              }
                              placeholder="0"
                              aria-label={`Rejected quantity for ${row.product}`}
                            />
                          </td>
                          <td>
                            <TextInput
                              value={row.batchNo}
                              onChange={(event) => updateItem(row.id, { batchNo: event.target.value })}
                              placeholder="Batch no."
                              aria-label={`Batch No for ${row.product}`}
                            />
                          </td>
                          <td>
                            <DateInput
                              value={row.expiry}
                              onChange={(event) => updateItem(row.id, { expiry: event.target.value })}
                              aria-label={`Expiry for ${row.product}`}
                            />
                          </td>
                          <td className="pur-col-reason">
                            <SuggestInput
                              value={row.reason}
                              onChange={(value) => updateItem(row.id, { reason: value })}
                              suggestions={GRN_REASON_OPTIONS}
                              placeholder="Reason"
                              ariaLabel={`Reason for ${row.product}`}
                              menuMinWidth={180}
                            />
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
            {errors.items && <p className="set-hint is-error pur-table-error">{errors.items}</p>}
          </Card>

          <Card className="pur-form-card">
            <div className="pur-notes-summary">
              <PField label="Notes">
                <TextArea
                  rows={6}
                  value={draft.notes}
                  onChange={(event) => setField('notes', event.target.value)}
                  placeholder="Add any notes about this goods receipt..."
                  aria-label="Notes"
                />
              </PField>
              <div className="pur-summary-box">
                <h4>Receipt Summary</h4>
                <SummaryRows
                  rows={[
                    { label: 'Total Ordered', value: formatQty(totals.ordered) },
                    { label: 'Total Received', value: formatQty(totals.received) },
                    { label: 'Total Accepted', value: formatQty(totals.accepted) },
                    { label: 'Total Rejected', value: formatQty(totals.rejected) },
                    { label: 'Fulfillment', value: `${fulfillmentPct}%`, strong: true, tone: 'cyan' },
                  ]}
                />
                <div className="pur-fulfil">
                  <div className="pur-fulfil-head">
                    <span>Fulfillment</span>
                    <strong>{fulfillmentPct}%</strong>
                  </div>
                  <Progress
                    value={totals.fulfillment}
                    tone={totals.fulfillment >= 100 ? 'green' : 'cyan'}
                  />
                </div>
                {draft.receivedDate && (
                  <p className="pur-summary-foot">
                    Received on {formatDateDisplay(draft.receivedDate)}
                  </p>
                )}
              </div>
            </div>
          </Card>

          <div className="pur-bottom-bar">
            <FormBottomActions>
              <button type="button" className="set-btn is-ghost" onClick={cancel}>
                Cancel
              </button>
              <button
                type="button"
                className="set-btn is-primary"
                onClick={saveDraft}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save GRN'}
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
                  label="Save GRN"
                  options={GRN_SAVE_OPTIONS}
                  onSelect={save}
                  busy={saving}
                />
              </>
            }
          />
        </>
      )}
    </div>
  )
}
