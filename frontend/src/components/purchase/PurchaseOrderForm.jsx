import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Card,
  DateInput,
  RichText,
  SelectInput,
  SwitchRow,
  TextArea,
  TextInput,
} from '../settings/ui.jsx'
import { PlusIcon } from '../icons.jsx'
import {
  CURRENCIES,
  CUSTOMERS,
  DELIVERY_DAYS_OPTIONS,
  DELIVERY_TERM_OPTIONS,
  PAYMENT_TERM_OPTIONS,
  PO_SAVE_OPTIONS,
  SALESPERSONS,
  STATUS_TONES,
  UNIT_OPTIONS,
  VENDORS,
  addDaysIso,
  calcPoLine,
  countItems,
  currencySymbol,
  formatDateDisplay,
  formatMoney,
  newPurchaseOrder,
  num,
  parseDeliveryDays,
  poTotals,
  round2,
  sumItemQty,
  uid,
} from './purchaseData.js'
import {
  FormBottomActions,
  FormStickyFooter,
  PField,
  PurchaseDocHeader,
  RemoveRowButton,
  RowToolbar,
  SaveMenu,
  SearchSelect,
  SuggestInput,
  SummaryRows,
  useFormHotkeys,
} from './purchaseUi.jsx'
import { PurchaseListPage } from './purchaseList.jsx'
import { readItemFile } from './purchaseTools.js'
import { BoxIcon, CartIcon, CheckCircleIcon, IndianRupeeIcon } from '../icons.jsx'

function createRow() {
  return {
    id: uid('pol'),
    itemId: '',
    item: '',
    qty: '1',
    unit: 'pcs',
    price: '',
    taxRate: 0,
    discount: '0',
    discountType: '%',
  }
}

function calcOrderDiscount(base, value, type) {
  const raw = Math.max(0, num(value))
  if (type === 'Flat') return round2(Math.min(base, raw))
  return round2((base * Math.min(100, raw)) / 100)
}

export default function PurchaseOrderForm({
  records,
  catalog,
  vendors = [],
  newSignal,
  onSave,
  onDelete,
  toast,
}) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => newPurchaseOrder())
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const scanRef = useRef(null)

  const normalizeDraft = (record) => {
    const base = newPurchaseOrder()
    return {
      ...base,
      ...record,
      deliveryTerm: record.deliveryTerm || '',
      hideDiscount: Boolean(record.hideDiscount),
      items: record.items?.length
        ? record.items.map((row) => ({
            ...createRow(),
            ...row,
            taxRate: row.taxRate ?? 0,
            discountType: row.discountType || '%',
          }))
        : [createRow()],
      charges: Array.isArray(record.charges)
        ? record.charges.map((charge) => ({ ...charge, id: charge.id || uid('chg') }))
        : [],
    }
  }

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const setOrderDate = (value) => {
    setDraft((prev) => {
      const days = parseDeliveryDays(prev.deliveryDays)
      return {
        ...prev,
        orderDate: value,
        expectedDelivery:
          days !== null && value ? addDaysIso(value, days) : prev.expectedDelivery,
      }
    })
    setErrors((prev) => ({ ...prev, orderDate: '' }))
  }

  const setDeliveryDays = (value) => {
    setDraft((prev) => {
      const days = parseDeliveryDays(value)
      return {
        ...prev,
        deliveryDays: value,
        expectedDelivery:
          days !== null && prev.orderDate ? addDaysIso(prev.orderDate, days) : prev.expectedDelivery,
      }
    })
  }

  const openRecord = (id) => {
    if (!id) {
      setCurrentId(null)
      setDraft(newPurchaseOrder())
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
    setDraft(newPurchaseOrder())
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
    toast?.(matched ? `Synced ${matched} item${matched === 1 ? '' : 's'} with catalog` : 'No matching catalog items to sync')
  }

  const handleScan = async (event) => {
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
      toast?.(`Imported ${rows.length} item${rows.length === 1 ? '' : 's'} from ${file.name}`)
    } catch (err) {
      toast?.(err?.message || 'Could not scan the selected file')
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

  const calcs = useMemo(() => draft.items.map((row) => calcPoLine(row)), [draft.items])
  const itemsTotal = useMemo(
    () => round2(calcs.reduce((sum, line) => sum + line.total, 0)),
    [calcs],
  )
  const subtotal = useMemo(() => round2(calcs.reduce((sum, line) => sum + line.net, 0)), [calcs])
  const taxTotal = useMemo(() => round2(calcs.reduce((sum, line) => sum + line.tax, 0)), [calcs])
  const orderDiscount = useMemo(
    () => calcOrderDiscount(subtotal, draft.orderDiscount, draft.orderDiscountType),
    [subtotal, draft.orderDiscount, draft.orderDiscountType],
  )
  const appliedOrderDiscount = draft.hideDiscount ? 0 : orderDiscount
  const chargesTotal = useMemo(
    () => round2(draft.charges.reduce((sum, charge) => sum + num(charge.amount), 0)),
    [draft.charges],
  )
  const grandTotal = useMemo(
    () => round2(Math.max(0, subtotal - appliedOrderDiscount) + taxTotal + chargesTotal),
    [subtotal, appliedOrderDiscount, taxTotal, chargesTotal],
  )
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
  const stickySummary = `Items: ${totalItems} · Qty: ${totalQty.toFixed(2)} · Total: ${formatMoney(grandTotal, currency)}`
  const isNew = !currentId
  const discountCols = draft.hideDiscount ? 0 : 1

  const save = async (status) => {
    const nextErrors = {}
    if (status !== 'Draft') {
      if (!draft.vendor) nextErrors.vendor = 'Supplier / Vendor is required.'
      if (!draft.orderDate) nextErrors.orderDate = 'Order Date is required.'
      if (
        draft.expectedDelivery &&
        draft.orderDate &&
        draft.expectedDelivery < draft.orderDate
      ) {
        nextErrors.expectedDelivery = 'Expected Delivery cannot be before Order Date.'
      }
      const hasItem = draft.items.some((row) => row.item.trim() && Number(row.qty) > 0)
      const invalidItem = draft.items.some(
        (row) =>
          String(row.item || '').trim() &&
          (!(num(row.qty) > 0) ||
            num(row.price) < 0 ||
            num(row.taxRate) < 0 ||
            num(row.discount) < 0),
      )
      if (!hasItem) nextErrors.items = 'Add at least one item with an item name and quantity.'
      else if (invalidItem) {
        nextErrors.items = 'Each item needs a quantity greater than 0 and non-negative price, tax and discount.'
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
      }
      const saved = await onSave(payload, currentId)
      setCurrentId(saved.id)
      setDraft((prev) => ({
        ...prev,
        ...saved,
        items: saved.items?.length ? saved.items : prev.items,
        charges: Array.isArray(saved.charges) ? saved.charges : prev.charges,
      }))
      setErrors({})
      toast?.(`${saved.docNumber} saved as ${saved.status || status}`)
    } catch (err) {
      toast?.(err?.message || 'Could not save purchase order')
    } finally {
      setSaving(false)
    }
  }

  const saveAsDraft = () => save('Draft')

  useFormHotkeys({ onSave: saveAsDraft, onAddRow: addItem })

  if (mode === 'list') {
    const totalValue = round2(records.reduce((sum, record) => sum + poTotals(record).total, 0))
    const readyCount = records.filter((record) => record.status === 'Ready').length
    const draftCount = records.filter((record) => !record.status || record.status === 'Draft').length
    const vendorSet = new Set(records.map((record) => record.vendor).filter(Boolean))
    return (
      <PurchaseListPage
        title="Purchase Orders"
        subtitle="Send purchase orders to suppliers and track deliveries."
        records={records}
        newLabel="New Purchase Order"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this purchase order?"
        searchPlaceholder="Search by PO #, vendor, reference or item..."
        searchKeys={[
          'docNumber',
          'vendor',
          'reference',
          (row) => (row.items || []).map((item) => item.item).join(' '),
        ]}
        filters={[
          { id: 'vendor', label: 'Vendor', options: [...vendorSet].sort() },
          {
            id: 'status',
            label: 'Status',
            options: PO_SAVE_OPTIONS.slice(0, 3).map((opt) => opt.status),
          },
          {
            id: 'salesperson',
            label: 'Salesperson',
            options: [
              ...new Set(records.map((row) => row.salesperson).filter(Boolean)),
            ].sort(),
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
            label: 'Sort: PO #',
            compare: (a, b) => String(a.docNumber || '').localeCompare(String(b.docNumber || '')),
          },
          {
            value: 'amount',
            label: 'Sort: Highest value',
            compare: (a, b) => poTotals(b).total - poTotals(a).total,
          },
          {
            value: 'delivery',
            label: 'Sort: Expected delivery',
            compare: (a, b) =>
              String(a.expectedDelivery || '9999').localeCompare(
                String(b.expectedDelivery || '9999'),
              ),
          },
        ]}
        stats={[
          {
            label: 'Total Purchase Orders',
            value: String(records.length),
            hint: `${draftCount} in draft`,
            tone: 'cyan',
            icon: <CartIcon size={17} />,
          },
          {
            label: 'Total PO Value',
            value: formatMoney(totalValue, 'INR'),
            hint: 'Across all orders',
            tone: 'green',
            icon: <IndianRupeeIcon size={17} />,
          },
          {
            label: 'Ready Orders',
            value: String(readyCount),
            hint: 'Approved to send to suppliers',
            tone: 'blue',
            icon: <CheckCircleIcon size={17} />,
          },
          {
            label: 'Vendors',
            value: String(vendorSet.size),
            hint: `${records.reduce((sum, row) => sum + countItems(row.items || []), 0)} items ordered`,
            tone: 'amber',
            icon: <BoxIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: 'docNumber',
            label: 'PO #',
            render: (row) => (
              <div className="pur-cell-stack">
                <span className="pur-doc-no">{row.docNumber}</span>
                <small>{row.reference || 'No reference'}</small>
              </div>
            ),
          },
          {
            key: 'vendor',
            label: 'Supplier / Vendor',
            render: (row) => <span className="pur-cell-clip">{row.vendor || '—'}</span>,
          },
          {
            key: 'orderDate',
            label: 'Order Date',
            render: (row) => formatDateDisplay(row.orderDate),
          },
          {
            key: 'expectedDelivery',
            label: 'Expected Delivery',
            render: (row) => formatDateDisplay(row.expectedDelivery),
          },
          {
            key: 'items',
            label: 'Items',
            align: 'right',
            render: (row) => countItems(row.items || []),
          },
          {
            key: 'total',
            label: 'Total',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(poTotals(row).total, row.currency || 'INR')}</span>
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
        tableTitle="All Purchase Orders"
        emptyTitle="No purchase orders yet"
        emptyText="Create your first purchase order with supplier details, items, pricing and terms."
      />
    )
  }

  return (
    <div className="set-page pur-view pur-form-view pur-doc-form">
      <PurchaseDocHeader
        title={isNew ? 'New Purchase Order' : 'Purchase Order'}
        mask="PO-XXXX"
        docNumber={draft.docNumber}
        isNew={isNew}
        status={draft.status || 'Draft'}
        subtitle={
          isNew
            ? 'Create a new purchase order · number auto-assigned on save'
            : 'Update purchase order details, items, charges and terms'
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
            <SaveMenu
              label="Save Order"
              options={PO_SAVE_OPTIONS}
              onSelect={save}
              busy={saving}
            />
          </>
        }
      />

      <Card className="pur-form-card">
        <div className="pur-form-grid">
          <PField label="Supplier / Vendor" required error={errors.vendor}>
            <SearchSelect
              value={draft.vendor}
              onChange={(value) => setField('vendor', value)}
              options={vendors.length ? vendors : VENDORS}
              placeholder="Select or search supplier..."
              ariaLabel="Supplier / Vendor"
            />
          </PField>
          <PField label="Customer">
            <SelectInput
              value={draft.customer || ''}
              onChange={(event) => setField('customer', event.target.value)}
              placeholder="Select customer (optional)"
              options={CUSTOMERS}
              aria-label="Customer"
            />
          </PField>
          <PField label="Salesperson">
            <SelectInput
              value={draft.salesperson || ''}
              onChange={(event) => setField('salesperson', event.target.value)}
              placeholder="Select salesperson..."
              options={SALESPERSONS}
              aria-label="Salesperson"
            />
          </PField>
          <PField label="Order Date" required error={errors.orderDate}>
            <DateInput
              value={draft.orderDate}
              onChange={(event) => setOrderDate(event.target.value)}
              aria-label="Order Date"
            />
          </PField>
          <PField label="Delivery Days">
            <SuggestInput
              value={draft.deliveryDays}
              onChange={setDeliveryDays}
              suggestions={DELIVERY_DAYS_OPTIONS}
              placeholder="e.g. 3-4 working days"
              ariaLabel="Delivery Days"
            />
          </PField>
          <PField label="Expected Delivery" error={errors.expectedDelivery}>
            <DateInput
              value={draft.expectedDelivery}
              onChange={(event) => setField('expectedDelivery', event.target.value)}
              aria-label="Expected Delivery"
            />
          </PField>
          <PField label="Reference">
            <TextInput
              value={draft.reference}
              onChange={(event) => setField('reference', event.target.value)}
              placeholder="PO reference, shipment no. etc. (Optional)"
              aria-label="Reference"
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
          <PField label="Currency">
            <SelectInput
              value={draft.currency}
              onChange={(event) => setField('currency', event.target.value)}
              options={CURRENCIES}
              aria-label="Currency"
            />
          </PField>
          <PField label="Delivery Term">
            <SuggestInput
              value={draft.deliveryTerm}
              onChange={(value) => setField('deliveryTerm', value)}
              suggestions={DELIVERY_TERM_OPTIONS}
              placeholder="Select or type delivery term..."
              ariaLabel="Delivery Term"
            />
          </PField>
          <div className="pur-span-2">
            <SwitchRow
              title="Hide Discount"
              hint="Hide the discount column and order discount on this purchase order."
              checked={Boolean(draft.hideDiscount)}
              onChange={(value) => setField('hideDiscount', value)}
            />
          </div>
        </div>
      </Card>

      <Card className="pur-form-card" pad={false}>
        <div className="set-card-head">
          <div className="set-card-title">
            <h3>Order Items</h3>
            <p>Add items with quantity, unit, price and line discount.</p>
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
          <table className="set-table pur-table pur-table-po">
            <thead>
              <tr>
                <th className="pur-col-sno">S.No</th>
                <th>Item</th>
                <th>QTY</th>
                <th>Unit</th>
                <th>Price</th>
                {!draft.hideDiscount && <th>Discount</th>}
                <th>Total</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {draft.items.map((row, index) => {
                const line = calcs[index]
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
                    {!draft.hideDiscount && (
                      <td>
                        <div className="pur-discount-cell">
                          <TextInput
                            type="number"
                            min="0"
                            step="any"
                            value={row.discount}
                            onChange={(event) =>
                              updateItem(row.id, { discount: event.target.value })
                            }
                            placeholder="0"
                            aria-label="Discount"
                          />
                          <SelectInput
                            value={row.discountType || '%'}
                            onChange={(event) =>
                              updateItem(row.id, { discountType: event.target.value })
                            }
                            options={[
                              { value: '%', label: '%' },
                              { value: 'Flat', label: currencySymbol(currency) },
                            ]}
                            aria-label="Discount type"
                          />
                        </div>
                      </td>
                    )}
                    <td className="pur-money-cell">
                      <span className="pur-money">{formatMoney(line.total, currency)}</span>
                      <span className="pur-cell-caption">Net + Tax - Disc</span>
                    </td>
                    <td className="pur-col-action">
                      <RemoveRowButton
                        label="Remove order item"
                        onClick={() => removeItem(row.id)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={5 + discountCols}>Items Total <span className="pur-cell-caption">excl. shipping &amp; charges</span></td>
                <td className="pur-money-cell">
                  <span className="pur-money is-strong">{formatMoney(itemsTotal, currency)}</span>
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="pur-table-add-row">
          <button type="button" className="set-link pur-add-charge" onClick={addItem}>
            <PlusIcon size={14} /> Add row
          </button>
        </div>
        {errors.items && <p className="set-hint is-error pur-table-error">{errors.items}</p>}
      </Card>

      <Card className="pur-form-card">
        <div className="pur-notes-summary">
          <div className="pur-notes-col">
            <PField label="Notes">
              <TextArea
                rows={4}
                value={draft.notes}
                onChange={(event) => setField('notes', event.target.value)}
                placeholder="Add any additional notes for this purchase order..."
                aria-label="Notes"
              />
            </PField>
            <PField label="Terms & Conditions">
              <RichText
                value={draft.terms}
                onChange={(value) => setField('terms', value)}
                placeholder="Enter terms and conditions..."
                minHeight={120}
              />
            </PField>
          </div>

          <div className="pur-summary-box pur-po-summary">
            <h4>Order Summary</h4>
            <SummaryRows
              rows={[
                { label: 'Subtotal', value: formatMoney(subtotal, currency) },
                { label: 'Tax', value: formatMoney(taxTotal, currency) },
              ]}
            />

            {!draft.hideDiscount && (
              <div className="pur-summary-row pur-summary-control">
                <span>Discount</span>
                <div className="pur-summary-discount">
                  <TextInput
                    type="number"
                    min="0"
                    step="any"
                    value={draft.orderDiscount}
                    onChange={(event) => setField('orderDiscount', event.target.value)}
                    aria-label="Order Discount"
                  />
                  <div className="pur-type-toggle" role="group" aria-label="Order discount type">
                    <button
                      type="button"
                      className={draft.orderDiscountType !== 'Flat' ? 'is-active' : ''}
                      onClick={() => setField('orderDiscountType', '%')}
                      aria-pressed={draft.orderDiscountType !== 'Flat'}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      className={draft.orderDiscountType === 'Flat' ? 'is-active' : ''}
                      onClick={() => setField('orderDiscountType', 'Flat')}
                      aria-pressed={draft.orderDiscountType === 'Flat'}
                    >
                      {currencySymbol(currency)}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {draft.charges.length > 0 && (
              <div className="pur-charges">
                {draft.charges.map((charge) => (
                  <div className="pur-charge-row" key={charge.id}>
                    <TextInput
                      value={charge.label}
                      onChange={(event) => updateCharge(charge.id, { label: event.target.value })}
                      placeholder="Charge name (e.g. Freight)"
                      aria-label="Charge name"
                    />
                    <TextInput
                      type="number"
                      min="0"
                      step="any"
                      value={charge.amount}
                      onChange={(event) => updateCharge(charge.id, { amount: event.target.value })}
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

            <SummaryRows
              rows={[
                ...(draft.charges.length > 0
                  ? [{ label: 'Charges', value: formatMoney(chargesTotal, currency) }]
                  : []),
                {
                  label: 'Total',
                  value: formatMoney(grandTotal, currency),
                  strong: true,
                  tone: 'cyan',
                },
              ]}
            />
            <p className="pur-summary-foot">
              {totalItems} {totalItems === 1 ? 'item' : 'items'} · Items Total{' '}
              {formatMoney(itemsTotal, currency)}
            </p>
          </div>
        </div>
      </Card>

      <div className="pur-bottom-bar">
        <FormBottomActions>
          <button type="button" className="set-btn is-ghost" onClick={cancel}>
            Cancel
          </button>
          <button type="button" className="set-btn is-primary" onClick={saveAsDraft} disabled={saving}>
            {saving ? 'Saving...' : 'Save Order'}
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
              label="Save Order"
              options={PO_SAVE_OPTIONS}
              onSelect={save}
              busy={saving}
            />
          </>
        }
      />
    </div>
  )
}
