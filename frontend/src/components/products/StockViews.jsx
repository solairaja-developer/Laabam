import { useMemo, useState } from 'react'
import {
  ADJUSTMENT_REASONS,
  INDIAN_STATES,
  LOCATION_TYPES,
  STOCK_IN_REASONS,
  STOCK_OUT_REASONS,
  TEMPERATURE_ZONES,
  WAREHOUSE_TYPES,
} from './data.js'
import {
  DataTablePagination,
  FormField,
  Modal,
  PageHeader,
  SearchableSelect,
  SelectInput,
  StatusPill,
  TextInput,
  TutorialModal,
  useAsyncSubmit,
  usePagination,
} from './ui.jsx'
import {
  Checkbox,
  DateInput,
  IconButton,
  PencilIcon,
  SearchInput,
  StatCard,
  StatGrid,
  TextArea,
  TrashIcon,
} from '../settings/ui.jsx'
import { PlusIcon, SearchIcon, XIcon } from '../icons.jsx'

function stockStatusFor(p) {
  const cur = Number(p.currentStock) || 0
  const min = Number(p.minStock) || 0
  const max = Number(p.maxStock) || 0
  if (cur < 0) return 'Negative'
  if (cur === 0) return 'Out of Stock'
  if (min > 0 && cur <= min) return 'Low Stock'
  if (max > 0 && cur > max) return 'Overstock'
  return 'In Stock'
}

/* ============================================================
   1. Create Stock Adjustment
   ============================================================ */

export function CreateStockAdjustmentView({ products, units, onSave, onCancel }) {
  const [adjustmentType, setAdjustmentType] = useState('Stock In')
  const [reason, setReason] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [rows, setRows] = useState([{ productId: '', quantity: '' }])
  const { submitting, run } = useAsyncSubmit()

  const physicalProducts = products.filter((p) => p.type === 'Product')
  const validRows = rows.filter((r) => r.productId && Number(r.quantity) > 0)
  const reasonOptions = adjustmentType === 'Stock In' ? STOCK_IN_REASONS : STOCK_OUT_REASONS

  return (
    <div className="prd-view">
      <PageHeader
        title="Create Stock Adjustment"
        subtitle="Adjust stock levels for multiple products at once"
        backLabel="← BACK"
        onBack={onCancel}
      />

      <div className="prd-card">
        <div className="prd-grid-3">
          <FormField label="Adjustment Type" required>
            <div className="prd-adj-type-row">
              <button
                type="button"
                className={`prd-adj-btn ${adjustmentType === 'Stock In' ? 'is-in' : ''}`}
                onClick={() => {
                  setAdjustmentType('Stock In')
                  setReason('')
                }}
              >
                ↑ Stock In
              </button>
              <button
                type="button"
                className={`prd-adj-btn ${adjustmentType === 'Stock Out' ? 'is-out' : ''}`}
                onClick={() => {
                  setAdjustmentType('Stock Out')
                  setReason('')
                }}
              >
                ↓ Stock Out
              </button>
            </div>
          </FormField>

          <FormField label="Reason" required>
            <SelectInput
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Select reason"
              options={reasonOptions}
            />
          </FormField>

          <FormField label="Date" required>
            <DateInput value={date} onChange={(e) => setDate(e.target.value)} />
          </FormField>
        </div>

        <FormField label="Notes">
          <TextArea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks or reference details..."
          />
        </FormField>

        <div className="prd-header" style={{ paddingBottom: 8 }}>
          <h3 className="prd-section-title">Products</h3>
          <button
            type="button"
            className="set-btn set-btn-ghost"
            onClick={() => setRows((prev) => [...prev, { productId: '', quantity: '' }])}
          >
            <PlusIcon size={14} /> + Add Product
          </button>
        </div>

        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>CURRENT STOCK</th>
                <th>QUANTITY</th>
                <th>UNIT</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const prod = physicalProducts.find((p) => p.id === row.productId)
                const unit = units.find((u) => u.id === prod?.unitId)
                return (
                  <tr key={idx}>
                    <td style={{ minWidth: 240 }}>
                      <SearchableSelect
                        value={row.productId}
                        onChange={(val) => {
                          const next = [...rows]
                          next[idx] = { ...row, productId: val }
                          setRows(next)
                        }}
                        options={physicalProducts.map((p) => ({
                          value: p.id,
                          label: `${p.name} (${p.sku || 'No SKU'})`,
                        }))}
                        placeholder="Search and select product..."
                      />
                    </td>
                    <td>{prod ? `${prod.currentStock ?? 0} ${unit?.shortName || ''}` : '-'}</td>
                    <td>
                      <TextInput
                        type="number"
                        value={row.quantity}
                        onChange={(e) => {
                          const next = [...rows]
                          next[idx] = { ...row, quantity: e.target.value }
                          setRows(next)
                        }}
                        placeholder="0"
                        style={{ width: 110 }}
                      />
                    </td>
                    <td>{unit?.shortName || '-'}</td>
                    <td>
                      <IconButton
                        label="Remove row"
                        tone="danger"
                        onClick={() =>
                          setRows((prev) =>
                            prev.length > 1 ? prev.filter((_, rIdx) => rIdx !== idx) : prev,
                          )
                        }
                      >
                        <XIcon size={14} />
                      </IconButton>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="prd-footer-actions">
          <button type="button" className="set-btn set-btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="set-btn set-btn-primary"
            disabled={submitting}
            onClick={() =>
              run(async () => {
                if (!reason) throw new Error('Please select a Reason.')
                if (!date) throw new Error('Please select a Date.')
                if (validRows.length === 0) {
                  throw new Error('Add at least one product with quantity > 0.')
                }
                await onSave({
                  adjustmentType,
                  reason,
                  date,
                  notes,
                  items: validRows.map((r) => ({
                    productId: r.productId,
                    quantity: Number(r.quantity),
                  })),
                })
              })
            }
          >
            {submitting ? 'Saving...' : `Save Adjustment (${validRows.length})`}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   2. Stock Overview / Stock Listing
   ============================================================ */

const QUICK_FILTERS = [
  'All',
  'Low Stock',
  'Out of Stock',
  'Negative Stock',
  'Overstock',
  'Needs Reorder',
  'No Movement (90d)',
  'High Value',
  'Zero Price',
  'Orphaned Stock',
]

export function StockOverviewView({ products, brands, units, onNavigate, toast }) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState('Summary')
  const [productFilter, setProductFilter] = useState('')
  const [quickFilter, setQuickFilter] = useState('All')

  const physical = products.filter((p) => p.type === 'Product')

  const stats = useMemo(() => {
    let inStock = 0
    let low = 0
    let out = 0
    let neg = 0
    let over = 0
    let orphaned = 0
    let totalVal = 0
    for (const p of physical) {
      const st = stockStatusFor(p)
      if (st === 'In Stock') inStock++
      if (st === 'Low Stock') low++
      if (st === 'Out of Stock') out++
      if (st === 'Negative') neg++
      if (st === 'Overstock') over++
      if (!p.warehouseId) orphaned++
      totalVal += (Number(p.currentStock) || 0) * (Number(p.purchasePrice) || 0)
    }
    return { total: physical.length, inStock, low, out, neg, over, orphaned, totalVal }
  }, [physical])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return physical.filter((p) => {
      if (productFilter && p.id !== productFilter) return false
      const st = stockStatusFor(p)
      const cur = Number(p.currentStock) || 0
      const val = cur * (Number(p.purchasePrice) || 0)
      if (quickFilter === 'Low Stock' && st !== 'Low Stock') return false
      if (quickFilter === 'Out of Stock' && st !== 'Out of Stock') return false
      if (quickFilter === 'Negative Stock' && st !== 'Negative') return false
      if (quickFilter === 'Overstock' && st !== 'Overstock') return false
      if (quickFilter === 'Needs Reorder' && !(cur <= (Number(p.minStock) || 0))) return false
      if (quickFilter === 'No Movement (90d)' && (p.lastMovementDays || 0) < 90) return false
      if (quickFilter === 'High Value' && val < 5000) return false
      if (quickFilter === 'Zero Price' && Number(p.sellingPrice) > 0) return false
      if (quickFilter === 'Orphaned Stock' && p.warehouseId) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q) ||
        (p.hsnSacCode || '').toLowerCase().includes(q)
      )
    })
  }, [physical, search, productFilter, quickFilter])

  const stockPg = usePagination(filtered, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Stock Overview"
        subtitle="Monitor real-time stock quantities, alerts, and total valuation."
        actions={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
              Watch Tutorial
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setShowFilters((p) => !p)}>
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => onNavigate('stock-adjustments')}>
              Stock Register
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => toast?.('Custom report view saved')}>
              Save report
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => window.print()}>
              Print
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => toast?.('Exported stock-overview.csv')}>
              Export CSV
            </button>
            <button type="button" className="set-btn set-btn-primary" onClick={() => onNavigate('create-stock-adjustment')}>
              <PlusIcon size={14} /> + Stock Adjustment
            </button>
          </>
        }
      />

      <StatGrid cols={4}>
        <StatCard label="Total" value={stats.total} />
        <StatCard label="In Stock" value={stats.inStock} />
        <StatCard label="Low Stock" value={stats.low} />
        <StatCard label="Out of Stock" value={stats.out} />
        <StatCard label="Negative" value={stats.neg} />
        <StatCard label="Overstocked" value={stats.over} />
        <StatCard label="Orphaned" value={stats.orphaned} />
        <StatCard label="Total Stock Value" value={`₹${stats.totalVal.toLocaleString('en-IN')}`} />
      </StatGrid>

      <div className="prd-card">
        <div className="prd-toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, SKU, barcode, HSN, or variant..."
            className="prd-toolbar-grow"
          />
          <div className="prd-segmented">
            {['Summary', 'Variants', 'Detailed', 'Sheet'].map((m) => (
              <button
                key={m}
                type="button"
                className={viewMode === m ? 'is-active' : ''}
                onClick={() => setViewMode(m)}
              >
                {m}
              </button>
            ))}
          </div>
          {showFilters && (
            <SelectInput
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              placeholder="All products"
              options={physical.map((p) => ({ value: p.id, label: p.name }))}
              style={{ width: 200 }}
            />
          )}
        </div>

        <div className="set-pills">
          {QUICK_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`set-pill ${quickFilter === f ? 'is-active' : ''}`}
              onClick={() => setQuickFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>BRAND</th>
                <th>SKU</th>
                <th>CURRENT STOCK</th>
                <th>MIN STOCK</th>
                <th>MAX STOCK</th>
                <th>STATUS</th>
                <th>VALUE</th>
              </tr>
            </thead>
            <tbody>
              {stockPg.pagedItems.map((p) => {
                const brand = brands.find((b) => b.id === p.brandId)
                const unit = units.find((u) => u.id === p.unitId)
                const st = stockStatusFor(p)
                const val = (Number(p.currentStock) || 0) * (Number(p.purchasePrice) || 0)
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td>{brand?.name || '-'}</td>
                    <td>{p.sku || '-'}</td>
                    <td>
                      {p.currentStock ?? 0} {unit?.shortName || ''}
                    </td>
                    <td>{p.minStock ?? 0}</td>
                    <td>{p.maxStock ?? 0}</td>
                    <td>
                      <StatusPill
                        active
                        trueLabel={st}
                        tone={
                          st === 'In Stock'
                            ? 'green'
                            : st === 'Low Stock'
                              ? 'amber'
                              : st === 'Out of Stock' || st === 'Negative'
                                ? 'red'
                                : 'blue'
                        }
                      />
                    </td>
                    <td>₹{val.toFixed(2)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={stockPg.page}
          totalPages={stockPg.totalPages}
          pageSize={stockPg.pageSize}
          total={stockPg.total}
          onPageChange={stockPg.setPage}
          onPageSizeChange={stockPg.setPageSize}
        />
      </div>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Stock Overview Guide"
        steps={[
          'Use Quick Filters to spot Low Stock, Out of Stock, or No Movement items.',
          'Switch between Summary, Variants, Detailed, and Sheet view modes.',
          'Click + Stock Adjustment to record Stock In or Stock Out entries.',
        ]}
      />
    </div>
  )
}

/* ============================================================
   3. Stock Adjustments Listing
   ============================================================ */

export function StockAdjustmentsListView({ adjustments, products, onNavigate, onDelete, toast }) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [movementFilter, setMovementFilter] = useState('All')
  const [reasonFilter, setReasonFilter] = useState('All')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return adjustments.filter((a) => {
      if (movementFilter !== 'All' && a.type !== movementFilter) return false
      if (reasonFilter !== 'All' && a.reason !== reasonFilter) return false
      const prod = products.find((p) => p.id === a.productId)
      if (!q) return true
      return (
        (prod?.name || '').toLowerCase().includes(q) ||
        (prod?.sku || '').toLowerCase().includes(q)
      )
    })
  }, [adjustments, products, search, movementFilter, reasonFilter])

  const adjPg = usePagination(filtered, 50)

  const counts = useMemo(
    () => ({
      total: adjustments.length,
      inc: adjustments.filter((a) => a.type === 'Increase').length,
      dec: adjustments.filter((a) => a.type === 'Decrease').length,
    }),
    [adjustments],
  )

  return (
    <div className="prd-view">
      <PageHeader
        title="Stock Adjustments"
        subtitle="Audit log of manual stock increases and decreases."
        actions={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
              Watch Tutorial
            </button>
            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() => toast?.('Physical inventory count started')}
            >
              Physical Count
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              onClick={() => onNavigate('create-stock-adjustment')}
            >
              <PlusIcon size={14} /> + New Adjustment
            </button>
          </>
        }
      />

      <StatGrid cols={3}>
        <StatCard label="TOTAL" value={counts.total} />
        <StatCard label="INCREASES" value={counts.inc} />
        <StatCard label="DECREASES" value={counts.dec} />
      </StatGrid>

      <div className="prd-card">
        <div className="prd-toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by product name or SKU..."
            className="prd-toolbar-grow"
          />
          <SelectInput
            value={movementFilter}
            onChange={(e) => setMovementFilter(e.target.value)}
            options={[
              { value: 'All', label: 'All movements' },
              { value: 'Increase', label: 'Increase' },
              { value: 'Decrease', label: 'Decrease' },
            ]}
            style={{ width: 170 }}
          />
          <SelectInput
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
            options={[{ value: 'All', label: 'All reasons' }, ...ADJUSTMENT_REASONS.map((r) => ({ value: r, label: r }))]}
            style={{ width: 190 }}
          />
        </div>

        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>DATE</th>
                <th>PRODUCT</th>
                <th>SKU</th>
                <th>TYPE</th>
                <th>QUANTITY</th>
                <th>ADJUSTED BY</th>
                <th>NOTES</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {adjPg.pagedItems.map((a) => {
                const prod = products.find((p) => p.id === a.productId)
                return (
                  <tr key={a.id}>
                    <td>{a.date}</td>
                    <td>
                      <strong>{prod?.name || 'Unknown'}</strong>
                    </td>
                    <td>{prod?.sku || '-'}</td>
                    <td>
                      <StatusPill
                        active
                        trueLabel={a.type}
                        tone={a.type === 'Increase' ? 'green' : 'red'}
                      />
                    </td>
                    <td>{a.quantity}</td>
                    <td>{a.adjustedBy}</td>
                    <td>{a.notes || '-'}</td>
                    <td>
                      <div className="prd-row-actions">
                        <IconButton
                          label="View / Edit"
                          onClick={() => toast?.(`${a.type} of ${a.quantity} (${a.reason})`)}
                        >
                          <PencilIcon size={15} />
                        </IconButton>
                        <IconButton label="Delete" tone="danger" onClick={() => onDelete(a.id)}>
                          <TrashIcon size={15} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={adjPg.page}
          totalPages={adjPg.totalPages}
          pageSize={adjPg.pageSize}
          total={adjPg.total}
          onPageChange={adjPg.setPage}
          onPageSizeChange={adjPg.setPageSize}
        />
      </div>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Stock Adjustments Guide"
        steps={[
          'Click + New Adjustment to add Stock In or Stock Out quantities.',
          'Filter by movement type or reason to audit stock changes.',
        ]}
      />
    </div>
  )
}

/* ============================================================
   4. Warehouses Listing & Add New Warehouse Modal
   ============================================================ */

export function WarehousesView({ warehouses, locations = [], onSave, onDelete }) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [addressQuery, setAddressQuery] = useState('')
  const { submitting, run } = useAsyncSubmit()
  const [form, setForm] = useState({
    name: '',
    code: '',
    type: 'Main Warehouse',
    state: '',
    city: '',
    area: '',
    pincode: '',
    streetAddress: '',
    capacitySqft: '',
    managerName: '',
    managerEmail: '',
    managerPhone: '',
    notes: '',
    isPrimary: false,
    active: true,
  })

  const openCreate = () => {
    setEditing(null)
    setAddressQuery('')
    setForm({
      name: '',
      code: '',
      type: 'Main Warehouse',
      state: '',
      city: '',
      area: '',
      pincode: '',
      streetAddress: '',
      capacitySqft: '',
      managerName: '',
      managerEmail: '',
      managerPhone: '',
      notes: '',
      isPrimary: false,
      active: true,
    })
    setModalOpen(true)
  }

  const openEdit = (w) => {
    setEditing(w)
    setAddressQuery('')
    setForm({ ...w })
    setModalOpen(true)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return warehouses.filter((w) => {
      if (typeFilter && w.type !== typeFilter) return false
      if (statusFilter === 'active' && !w.active) return false
      if (statusFilter === 'inactive' && w.active) return false
      if (!q) return true
      return (
        w.name.toLowerCase().includes(q) ||
        (w.code || '').toLowerCase().includes(q) ||
        (w.city || '').toLowerCase().includes(q)
      )
    })
  }, [warehouses, search, typeFilter, statusFilter])

  const whPg = usePagination(filtered, 50)
  const activeCount = warehouses.filter((w) => w.active).length
  const inactiveCount = warehouses.length - activeCount

  return (
    <div className="prd-view">
      <PageHeader
        title="Warehouses"
        subtitle="Manage your warehouse locations and storage facilities"
        actions={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
              Watch Tutorial
            </button>
            <button type="button" className="set-btn set-btn-primary" onClick={openCreate}>
              <PlusIcon size={15} /> Add Warehouse
            </button>
          </>
        }
      />

      <StatGrid cols={3}>
        <StatCard label="TOTAL" value={warehouses.length} />
        <StatCard label="ACTIVE" value={activeCount} tone="green" />
        <StatCard label="INACTIVE" value={inactiveCount} />
      </StatGrid>

      <div className="prd-card">
        <div className="prd-toolbar">
          <div className="prd-inline-row prd-toolbar-grow">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search warehouses..."
              className="prd-toolbar-grow"
            />
            <button type="button" className="set-btn set-btn-primary" aria-label="Search">
              <SearchIcon size={15} />
            </button>
          </div>
          <SelectInput
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            placeholder="All Types"
            options={WAREHOUSE_TYPES}
            style={{ width: 170 }}
          />
          <SelectInput
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="All Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            style={{ width: 140 }}
          />
        </div>

        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>WAREHOUSE</th>
                <th>TYPE</th>
                <th>MANAGER</th>
                <th>LOCATION</th>
                <th>LOCATIONS</th>
                <th>CAPACITY</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {whPg.pagedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="prd-muted">
                    No warehouses found.
                  </td>
                </tr>
              ) : (
                whPg.pagedItems.map((w) => {
                  const locCount = locations.filter((l) => l.warehouseId === w.id).length
                  return (
                    <tr key={w.id}>
                      <td>
                        <strong>{w.name}</strong>{' '}
                        {w.isPrimary && <StatusPill active trueLabel="Primary" tone="cyan" />}
                        <div className="prd-muted" style={{ fontSize: '0.75rem' }}>
                          {w.code || '-'}
                        </div>
                      </td>
                      <td>
                        <StatusPill active trueLabel={w.type} tone="blue" />
                      </td>
                      <td>{w.managerName || '-'}</td>
                      <td>{[w.city, w.state].filter(Boolean).join(', ') || '-'}</td>
                      <td>{locCount}</td>
                      <td>{w.capacitySqft ? `${w.capacitySqft} sq.ft` : '-'}</td>
                      <td>
                        <StatusPill active={w.active} />
                      </td>
                      <td>
                        <div className="prd-row-actions">
                          <IconButton label="Edit" onClick={() => openEdit(w)}>
                            <PencilIcon size={15} />
                          </IconButton>
                          <IconButton label="Delete" tone="danger" onClick={() => onDelete(w.id)}>
                            <TrashIcon size={15} />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <DataTablePagination
          page={whPg.page}
          totalPages={whPg.totalPages}
          pageSize={whPg.pageSize}
          total={whPg.total}
          onPageChange={whPg.setPage}
          onPageSizeChange={whPg.setPageSize}
        />
      </div>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Warehouses Guide"
        steps={[
          'Click + Add Warehouse to create a new storage facility or branch.',
          'Designate one warehouse as Primary for default inventory placement.',
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Warehouse' : 'Add New Warehouse'}
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={submitting}
              onClick={() =>
                run(async () => {
                  if (!form.name.trim()) throw new Error('Warehouse Name is required.')
                  const autoCode = `WH-${String(warehouses.length + 1).padStart(3, '0')}`
                  await onSave(
                    { ...form, name: form.name.trim(), code: form.code.trim() || autoCode },
                    editing?.id,
                  )
                  setModalOpen(false)
                })
              }
            >
              {submitting ? 'Saving...' : editing ? 'Save' : 'Create'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <div className="prd-grid-2">
            <FormField label="Warehouse Name" required>
              <TextInput
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Main Warehouse"
              />
            </FormField>
            <FormField label="Code" hint="Leave blank to auto-generate (WH-001).">
              <TextInput
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="WH-001"
              />
            </FormField>
            <FormField label="Type">
              <SelectInput
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                options={WAREHOUSE_TYPES}
              />
            </FormField>
            <FormField label="Storage Capacity (sq.ft)">
              <TextInput
                type="number"
                value={form.capacitySqft}
                onChange={(e) => setForm((p) => ({ ...p, capacitySqft: e.target.value }))}
                placeholder="5000"
              />
            </FormField>
          </div>

          <FormField label="Search address" hint="Type an address to auto-fill location fields.">
            <TextInput
              value={addressQuery}
              onChange={(e) => {
                const v = e.target.value
                setAddressQuery(v)
                if (v.toLowerCase().includes('madurai')) {
                  setForm((p) => ({ ...p, state: 'Tamil Nadu', city: 'Madurai', pincode: '625020' }))
                }
              }}
              placeholder="Search address..."
            />
          </FormField>

          <div className="prd-grid-2">
            <FormField label="State">
              <SelectInput
                value={form.state}
                onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                placeholder="Select state"
                options={INDIAN_STATES}
              />
            </FormField>
            <FormField label="City">
              <TextInput
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                placeholder="Enter city"
              />
            </FormField>
            <FormField label="Area">
              <TextInput
                value={form.area}
                onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                placeholder="Enter area"
              />
            </FormField>
            <FormField label="PIN Code">
              <TextInput
                value={form.pincode}
                onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))}
                placeholder="625020"
                maxLength={6}
              />
            </FormField>
          </div>

          <FormField label="Street Address">
            <TextInput
              value={form.streetAddress}
              onChange={(e) => setForm((p) => ({ ...p, streetAddress: e.target.value }))}
              placeholder="Building number and street name"
            />
          </FormField>

          <div className="prd-grid-3">
            <FormField label="Manager Name">
              <TextInput
                value={form.managerName}
                onChange={(e) => setForm((p) => ({ ...p, managerName: e.target.value }))}
                placeholder="John Doe"
              />
            </FormField>
            <FormField label="Manager Email">
              <TextInput
                type="email"
                value={form.managerEmail}
                onChange={(e) => setForm((p) => ({ ...p, managerEmail: e.target.value }))}
                placeholder="manager@example.com"
              />
            </FormField>
            <FormField label="Manager Phone">
              <TextInput
                value={form.managerPhone}
                onChange={(e) => setForm((p) => ({ ...p, managerPhone: e.target.value }))}
                placeholder="+91 98765 43210"
              />
            </FormField>
          </div>

          <FormField label="Notes">
            <TextArea
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Additional notes..."
            />
          </FormField>

          <div className="prd-grid-2">
            <Checkbox
              checked={form.isPrimary}
              onChange={(chk) => setForm((p) => ({ ...p, isPrimary: chk }))}
              label="Set as Primary Warehouse"
            />
            <Checkbox
              checked={form.active}
              onChange={(chk) => setForm((p) => ({ ...p, active: chk }))}
              label="Active"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* ============================================================
   5. Stock by Branch
   ============================================================ */

export function StockByBranchView({ products, warehouses, categories, toast }) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [showFilters, setShowFilters] = useState(true)
  const [groupBy, setGroupBy] = useState('Branch and category')
  const [search, setSearch] = useState('')
  const [branchId, setBranchId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const physical = products.filter((p) => p.type === 'Product')

  const filtered = physical.filter((p) => {
    if (branchId && p.warehouseId !== branchId) return false
    if (categoryId && p.categoryId !== categoryId) return false
    const st = stockStatusFor(p)
    if (statusFilter !== 'All' && st !== statusFilter) return false
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)
  })
  const branchPg = usePagination(filtered, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Stock by Branch"
        subtitle="View stock levels across warehouse branches."
        actions={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
              Watch Tutorial
            </button>
            <SelectInput
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              options={['Branch and category', 'Branch only', 'Category only']}
              style={{ width: 190 }}
            />
            <button type="button" className="set-btn set-btn-ghost" onClick={() => window.print()}>
              Print
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => toast?.('Exported PDF')}>
              PDF
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => toast?.('Exported Excel')}>
              Excel
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => toast?.('Exported CSV')}>
              CSV
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setShowFilters((p) => !p)}>
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </button>
          </>
        }
      />

      <div className="prd-card">
        {showFilters && (
          <div className="prd-toolbar">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Product name or SKU"
              className="prd-toolbar-grow"
            />
            <SelectInput
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              placeholder="All Branches"
              options={warehouses.map((w) => ({ value: w.id, label: w.name }))}
              style={{ width: 180 }}
            />
            <SelectInput
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              placeholder="All categories"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              style={{ width: 180 }}
            />
            <SelectInput
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={['All', 'In Stock', 'Low Stock', 'Out of Stock', 'Overstock']}
              style={{ width: 150 }}
            />
            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() => {
                setSearch('')
                setBranchId('')
                setCategoryId('')
                setStatusFilter('All')
              }}
            >
              Reset
            </button>
          </div>
        )}

        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>BRANCH</th>
                <th>PRODUCT</th>
                <th>SKU</th>
                <th>BRANCH QTY</th>
                <th>MIN STOCK</th>
                <th>MAX STOCK</th>
                <th>ALERT AT</th>
                <th>STATUS</th>
                <th>TO ORDER</th>
              </tr>
            </thead>
            <tbody>
              {branchPg.pagedItems.map((p) => {
                const wh = warehouses.find((w) => w.id === p.warehouseId)
                const cur = Number(p.currentStock) || 0
                const min = Number(p.minStock) || 0
                const max = Number(p.maxStock) || 0
                const toOrder = cur < min ? Math.max(0, (max || min) - cur) : 0
                const st = stockStatusFor(p)
                return (
                  <tr key={p.id}>
                    <td>{wh?.name || 'Unassigned'}</td>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td>{p.sku || '-'}</td>
                    <td>{cur}</td>
                    <td>{min}</td>
                    <td>{max}</td>
                    <td>{p.lowStockAlert ?? 0}</td>
                    <td>
                      <StatusPill
                        active
                        trueLabel={st}
                        tone={st === 'In Stock' ? 'green' : st === 'Low Stock' ? 'amber' : 'red'}
                      />
                    </td>
                    <td>{toOrder}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={branchPg.page}
          totalPages={branchPg.totalPages}
          pageSize={branchPg.pageSize}
          total={branchPg.total}
          onPageChange={branchPg.setPage}
          onPageSizeChange={branchPg.setPageSize}
        />
      </div>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Stock by Branch Guide"
        steps={[
          'Filter by branch, category, or stock status.',
          'Use Group downloads by + Print/PDF/Excel/CSV to export branch reports.',
        ]}
      />
    </div>
  )
}

/* ============================================================
   6. Stock Locations & Add New Stock Location Modal
   ============================================================ */

export function StockLocationsView({ locations, warehouses, onSave, onDelete }) {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const { submitting, run } = useAsyncSubmit()
  const [form, setForm] = useState({
    warehouseId: warehouses[0]?.id || '',
    name: '',
    code: '',
    type: 'Rack',
    temperatureZone: 'Ambient (Normal)',
    aisle: '',
    row: '',
    level: '',
    barcode: '',
    capacity: '',
    description: '',
    active: true,
  })

  const openCreate = () => {
    setEditing(null)
    setForm({
      warehouseId: warehouses[0]?.id || '',
      name: '',
      code: '',
      type: 'Rack',
      temperatureZone: 'Ambient (Normal)',
      aisle: '',
      row: '',
      level: '',
      barcode: '',
      capacity: '',
      description: '',
      active: true,
    })
    setModalOpen(true)
  }

  const openEdit = (loc) => {
    setEditing(loc)
    setForm({ ...loc })
    setModalOpen(true)
  }

  const filtered = locations.filter(
    (l) =>
      l.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      (l.code || '').toLowerCase().includes(search.trim().toLowerCase()),
  )
  const locPg = usePagination(filtered, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Stock Locations"
        subtitle="Manage racks, shelves, bins, and temperature zones inside warehouses."
        actions={
          <button type="button" className="set-btn set-btn-primary" onClick={openCreate}>
            <PlusIcon size={15} /> + Add New Stock Location
          </button>
        }
      />

      <div className="prd-card">
        <SearchInput value={search} onChange={setSearch} placeholder="Search locations..." />
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Location Name</th>
                <th>Warehouse</th>
                <th>Type</th>
                <th>Temp Zone</th>
                <th>Aisle / Row / Level</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {locPg.pagedItems.map((l) => {
                const wh = warehouses.find((w) => w.id === l.warehouseId)
                return (
                  <tr key={l.id}>
                    <td>{l.code}</td>
                    <td>
                      <strong>{l.name}</strong>
                    </td>
                    <td>{wh?.name || '-'}</td>
                    <td>{l.type}</td>
                    <td>{l.temperatureZone}</td>
                    <td>{[l.aisle, l.row, l.level].filter(Boolean).join(' / ') || '-'}</td>
                    <td>{l.capacity || '-'}</td>
                    <td>
                      <StatusPill active={l.active} />
                    </td>
                    <td>
                      <div className="prd-row-actions">
                        <IconButton label="Edit" onClick={() => openEdit(l)}>
                          <PencilIcon size={15} />
                        </IconButton>
                        <IconButton label="Delete" tone="danger" onClick={() => onDelete(l.id)}>
                          <TrashIcon size={15} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={locPg.page}
          totalPages={locPg.totalPages}
          pageSize={locPg.pageSize}
          total={locPg.total}
          onPageChange={locPg.setPage}
          onPageSizeChange={locPg.setPageSize}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Stock Location' : 'Add New Stock Location'}
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={submitting}
              onClick={() =>
                run(async () => {
                  if (!form.warehouseId || !form.name.trim()) {
                    throw new Error('Warehouse and Location Name are required.')
                  }
                  const autoCode = `LOC-${String(locations.length + 1).padStart(3, '0')}`
                  await onSave(
                    { ...form, name: form.name.trim(), code: form.code.trim() || autoCode },
                    editing?.id,
                  )
                  setModalOpen(false)
                })
              }
            >
              {submitting ? 'Saving...' : editing ? 'Save' : 'Create'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <div className="prd-grid-2">
            <FormField label="Warehouse" required>
              <SelectInput
                value={form.warehouseId}
                onChange={(e) => setForm((p) => ({ ...p, warehouseId: e.target.value }))}
                options={warehouses.map((w) => ({ value: w.id, label: w.name }))}
              />
            </FormField>
            <FormField label="Location Name" required>
              <TextInput
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Rack A1"
              />
            </FormField>
            <FormField label="Code" hint="Leave blank to auto-generate (LOC-001).">
              <TextInput
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="LOC-001"
              />
            </FormField>
            <FormField label="Type" required>
              <SelectInput
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                options={LOCATION_TYPES}
              />
            </FormField>
            <FormField label="Temperature Zone" required>
              <SelectInput
                value={form.temperatureZone}
                onChange={(e) => setForm((p) => ({ ...p, temperatureZone: e.target.value }))}
                options={TEMPERATURE_ZONES}
              />
            </FormField>
            <FormField label="Capacity (units)">
              <TextInput
                type="number"
                value={form.capacity}
                onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
                placeholder="100"
              />
            </FormField>
          </div>

          <div className="prd-grid-4">
            <FormField label="Aisle">
              <TextInput
                value={form.aisle}
                onChange={(e) => setForm((p) => ({ ...p, aisle: e.target.value }))}
                placeholder="A"
              />
            </FormField>
            <FormField label="Row">
              <TextInput
                value={form.row}
                onChange={(e) => setForm((p) => ({ ...p, row: e.target.value }))}
                placeholder="1"
              />
            </FormField>
            <FormField label="Level">
              <TextInput
                value={form.level}
                onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))}
                placeholder="1"
              />
            </FormField>
            <FormField label="Barcode">
              <TextInput
                value={form.barcode}
                onChange={(e) => setForm((p) => ({ ...p, barcode: e.target.value }))}
                placeholder="LOC123456789"
              />
            </FormField>
          </div>

          <FormField label="Description">
            <TextArea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Additional notes about this location..."
            />
          </FormField>

          <Checkbox
            checked={form.active}
            onChange={(chk) => setForm((p) => ({ ...p, active: chk }))}
            label="Active"
          />
        </div>
      </Modal>
    </div>
  )
}

/* ============================================================
   7. Inventory Valuation
   ============================================================ */

export function InventoryValuationView({ products, categories }) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [search, setSearch] = useState('')

  const physical = products.filter((p) => p.type === 'Product')
  const filtered = physical.filter((p) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)
  })
  const valPg = usePagination(filtered, 50)

  const totalValue = filtered.reduce(
    (sum, p) => sum + (Number(p.currentStock) || 0) * (Number(p.purchasePrice) || 0),
    0,
  )
  const reorderNeeded = filtered.filter((p) => (Number(p.currentStock) || 0) <= (Number(p.minStock) || 0)).length
  const zeroStock = filtered.filter((p) => (Number(p.currentStock) || 0) === 0).length

  const byCategory = useMemo(() => {
    const map = new Map()
    for (const p of filtered) {
      const catName = categories.find((c) => c.id === p.categoryId)?.name || 'Uncategorized'
      const cur = map.get(catName) || { category: catName, products: 0, stock: 0, toReorder: 0, value: 0 }
      cur.products += 1
      cur.stock += Number(p.currentStock) || 0
      if ((Number(p.currentStock) || 0) <= (Number(p.minStock) || 0)) cur.toReorder += 1
      cur.value += (Number(p.currentStock) || 0) * (Number(p.purchasePrice) || 0)
      map.set(catName, cur)
    }
    return Array.from(map.values())
  }, [filtered, categories])

  return (
    <div className="prd-view">
      <PageHeader
        title="Inventory Valuation"
        subtitle="Cost valuation by category and individual product."
        actions={
          <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
            Watch Tutorial
          </button>
        }
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Search products..." />

      <StatGrid cols={4}>
        <StatCard label="Total Inventory Value" value={`₹${totalValue.toLocaleString('en-IN')}`} />
        <StatCard label="Total Items" value={filtered.length} />
        <StatCard label="Reorder Needed" value={reorderNeeded} />
        <StatCard label="Zero Stock" value={zeroStock} />
      </StatGrid>

      <div className="prd-card">
        <h3 className="prd-section-title">Value by Category</h3>
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>CATEGORY</th>
                <th>PRODUCTS</th>
                <th>STOCK</th>
                <th>TO REORDER</th>
                <th>VALUE</th>
                <th>SHARE (%)</th>
              </tr>
            </thead>
            <tbody>
              {byCategory.map((row) => {
                const share = totalValue > 0 ? ((row.value / totalValue) * 100).toFixed(1) : '0.0'
                return (
                  <tr key={row.category}>
                    <td>
                      <strong>{row.category}</strong>
                    </td>
                    <td>{row.products}</td>
                    <td>{row.stock}</td>
                    <td>{row.toReorder}</td>
                    <td>₹{row.value.toFixed(2)}</td>
                    <td>{share}%</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="prd-card">
        <h3 className="prd-section-title">Product Valuation Breakdown</h3>
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>SKU</th>
                <th>QTY ON HAND</th>
                <th>AVG COST</th>
                <th>TOTAL VALUE</th>
                <th>REORDER</th>
              </tr>
            </thead>
            <tbody>
              {valPg.pagedItems.map((p) => {
                const qty = Number(p.currentStock) || 0
                const avg = Number(p.purchasePrice) || 0
                const needs = qty <= (Number(p.minStock) || 0)
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td>{p.sku || '-'}</td>
                    <td>{qty}</td>
                    <td>₹{avg.toFixed(2)}</td>
                    <td>₹{(qty * avg).toFixed(2)}</td>
                    <td>
                      <StatusPill active trueLabel={needs ? 'Reorder' : 'OK'} tone={needs ? 'amber' : 'green'} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={valPg.page}
          totalPages={valPg.totalPages}
          pageSize={valPg.pageSize}
          total={valPg.total}
          onPageChange={valPg.setPage}
          onPageSizeChange={valPg.setPageSize}
        />
      </div>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Inventory Valuation Guide"
        steps={[
          'Total Inventory Value sums Qty on Hand × Average Cost across products.',
          'Review Value by Category to see stock concentration.',
        ]}
      />
    </div>
  )
}

/* ============================================================
   8. Reorder Alerts
   ============================================================ */

export function ReorderAlertsView({ products, units, onUpdateReorder, toast }) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [minStock, setMinStock] = useState('')
  const [lowStockAlert, setLowStockAlert] = useState('')
  const { submitting, run } = useAsyncSubmit()

  const alerts = products.filter((p) => {
    if (p.type !== 'Product') return false
    const cur = Number(p.currentStock) || 0
    const min = Number(p.minStock) || 0
    if (cur > min) return false
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)
  })
  const alertPg = usePagination(alerts, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Reorder Alerts"
        subtitle="Items currently at or below their minimum reorder threshold."
        actions={
          <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
            Watch Tutorial
          </button>
        }
      />

      <div className="prd-card">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by product name or SKU..." />
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>SKU</th>
                <th>UNIT</th>
                <th>CURRENT STOCK</th>
                <th>REORDER LEVEL</th>
                <th>REORDER QTY</th>
                <th>DEFICIT</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {alertPg.pagedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="prd-muted">
                    No products below reorder level.
                  </td>
                </tr>
              ) : (
                alertPg.pagedItems.map((p) => {
                  const unit = units.find((u) => u.id === p.unitId)
                  const cur = Number(p.currentStock) || 0
                  const min = Number(p.minStock) || 0
                  const max = Number(p.maxStock) || min
                  const deficit = Math.max(0, min - cur)
                  const reorderQty = Math.max(0, max - cur)
                  return (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                      </td>
                      <td>{p.sku || '-'}</td>
                      <td>{unit?.shortName || '-'}</td>
                      <td>{cur}</td>
                      <td>{min}</td>
                      <td>{reorderQty}</td>
                      <td>
                        <StatusPill active trueLabel={String(deficit)} tone="red" />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="set-btn set-btn-ghost"
                          onClick={() => {
                            setEditing(p)
                            setMinStock(String(p.minStock ?? 0))
                            setLowStockAlert(String(p.lowStockAlert ?? 0))
                          }}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={alertPg.page}
          totalPages={alertPg.totalPages}
          pageSize={alertPg.pageSize}
          total={alertPg.total}
          onPageChange={alertPg.setPage}
          onPageSizeChange={alertPg.setPageSize}
        />
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit Reorder Settings — ${editing?.name || ''}`}
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={submitting}
              onClick={() =>
                run(async () => {
                  await onUpdateReorder(editing.id, {
                    minStock: Number(minStock) || 0,
                    lowStockAlert: Number(lowStockAlert) || 0,
                  })
                  setEditing(null)
                  toast?.('Reorder threshold updated')
                })
              }
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <FormField label="Minimum Stock (Reorder Level)">
            <TextInput type="number" value={minStock} onChange={(e) => setMinStock(e.target.value)} />
          </FormField>
          <FormField label="Low Stock Alert at">
            <TextInput type="number" value={lowStockAlert} onChange={(e) => setLowStockAlert(e.target.value)} />
          </FormField>
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Reorder Alerts Guide"
        steps={[
          'Products appear here when Current Stock falls at or below Reorder Level.',
          'Click Edit on any row to adjust Minimum Stock and Low Stock Alert thresholds.',
        ]}
      />
    </div>
  )
}

/* ============================================================
   9. Batch Stock Report
   ============================================================ */

export function BatchStockReportView({ onOpenInventorySettings }) {
  const [tutorialOpen, setTutorialOpen] = useState(false)

  return (
    <div className="prd-view">
      <PageHeader
        title="Batch Stock Report"
        subtitle="Track batch numbers, manufacturing dates, and expiry dates."
        actions={
          <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
            Watch Tutorial
          </button>
        }
      />

      <div className="prd-card">
        <div className="set-empty">
          <h4>Batch Tracking is currently Off</h4>
          <p>
            Navigate to Inventory Settings, toggle Batch Tracking ON, and click Save Settings to
            enable batch number and expiry tracking.
          </p>
          <div className="set-empty-action">
            <button
              type="button"
              className="set-btn set-btn-primary"
              onClick={onOpenInventorySettings}
            >
              Open Settings → Inventory
            </button>
          </div>
        </div>
      </div>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Batch Stock Report Guide"
        steps={[
          'Click Open Settings → Inventory to enable Batch Tracking.',
          'Once enabled, batch numbers and expiry dates appear in this report.',
        ]}
      />
    </div>
  )
}
