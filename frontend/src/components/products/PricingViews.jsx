import { useMemo, useState } from 'react'
import { computeGroupPrice } from './data.js'
import {
  FormField,
  Modal,
  PageHeader,
  SelectInput,
  StatusPill,
  TextInput,
  TutorialModal,
  useAsyncSubmit,
} from './ui.jsx'
import {
  Checkbox,
  IconButton,
  PencilIcon,
  SearchInput,
  StatCard,
  StatGrid,
  TrashIcon,
} from '../settings/ui.jsx'
import { PlusIcon } from '../icons.jsx'

const BASIS_OPTIONS = [
  '% off base',
  '₹ off base',
  '% above base',
  '₹ above base',
  'Fixed price',
]

/* ============================================================
   1. Price Groups Listing & Add Price Group Modal
   ============================================================ */

export function PriceGroupsView({
  priceGroups,
  matrixPrices,
  onSave,
  onDelete,
  onNavigate,
}) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const { submitting, run } = useAsyncSubmit()
  const [form, setForm] = useState({
    name: '',
    code: '',
    sortOrder: 0,
    basis: '% off base',
    value: 0,
    isDefault: false,
    active: true,
  })

  const openCreate = () => {
    setEditing(null)
    setForm({
      name: '',
      code: '',
      sortOrder: 0,
      basis: '% off base',
      value: 0,
      isDefault: false,
      active: true,
    })
    setModalOpen(true)
  }

  const openEdit = (pg) => {
    setEditing(pg)
    setForm({ ...pg })
    setModalOpen(true)
  }

  const counts = useMemo(
    () => ({
      total: priceGroups.length,
      active: priceGroups.filter((g) => g.active).length,
      inactive: priceGroups.filter((g) => !g.active).length,
    }),
    [priceGroups],
  )

  return (
    <div className="prd-view">
      <PageHeader
        title="Price Groups"
        subtitle="Define customer pricing tiers and discount or markup rules."
        actions={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
              Watch Tutorial
            </button>
            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() => onNavigate('pricing-matrix')}
            >
              Pricing Matrix
            </button>
            <button type="button" className="set-btn set-btn-primary" onClick={openCreate}>
              <PlusIcon size={14} /> + Add Price Group
            </button>
          </>
        }
      />

      <StatGrid cols={3}>
        <StatCard label="GROUPS" value={counts.total} />
        <StatCard label="ACTIVE" value={counts.active} />
        <StatCard label="INACTIVE" value={counts.inactive} />
      </StatGrid>

      <div className="prd-card">
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>NAME</th>
                <th>CODE</th>
                <th>BASIS</th>
                <th>VALUE</th>
                <th>PRICED ITEMS</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {priceGroups.map((pg) => {
                const pricedCount = Object.keys(matrixPrices).filter((k) =>
                  k.endsWith(`:${pg.id}`),
                ).length
                return (
                  <tr key={pg.id}>
                    <td>
                      <strong>{pg.name}</strong>{' '}
                      {pg.isDefault && <StatusPill active trueLabel="Default" tone="cyan" />}
                    </td>
                    <td>{pg.code}</td>
                    <td>{pg.basis}</td>
                    <td>
                      {pg.basis.startsWith('%') ? `${pg.value}%` : `₹${Number(pg.value || 0).toFixed(2)}`}
                    </td>
                    <td>{pricedCount}</td>
                    <td>
                      <StatusPill active={pg.active} />
                    </td>
                    <td>
                      <div className="prd-row-actions">
                        <IconButton label="Edit" onClick={() => openEdit(pg)}>
                          <PencilIcon size={15} />
                        </IconButton>
                        <IconButton label="Delete" tone="danger" onClick={() => onDelete(pg.id)}>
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
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Price Group' : 'Add Price Group'}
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
                  if (!form.name.trim()) throw new Error('Price Group Name is required.')
                  const autoCode = form.name.trim().slice(0, 3).toUpperCase()
                  await onSave(
                    {
                      ...form,
                      name: form.name.trim(),
                      code: form.code.trim() || autoCode,
                      sortOrder: Number(form.sortOrder) || 0,
                      value: Number(form.value) || 0,
                    },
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
            <FormField label="Name" required>
              <TextInput
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Wholesaler, Retailer, Dealer"
              />
            </FormField>
            <FormField label="Code" hint="Leave blank to auto-generate.">
              <TextInput
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="e.g. 123"
              />
            </FormField>
            <FormField label="Sort Order">
              <TextInput
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))}
              />
            </FormField>
            <FormField label="Basis">
              <SelectInput
                value={form.basis}
                onChange={(e) => setForm((p) => ({ ...p, basis: e.target.value }))}
                options={BASIS_OPTIONS}
              />
            </FormField>
          </div>

          <FormField label="Value (% / ₹)">
            <TextInput
              type="number"
              value={form.value}
              onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
              placeholder="0"
            />
          </FormField>

          <div className="prd-grid-2">
            <Checkbox
              checked={form.isDefault}
              onChange={(chk) => setForm((p) => ({ ...p, isDefault: chk }))}
              label="Default group"
            />
            <Checkbox
              checked={form.active}
              onChange={(chk) => setForm((p) => ({ ...p, active: chk }))}
              label="Active"
            />
          </div>
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Price Groups Guide"
        steps={[
          'Create customer price tiers like Wholesale, Retailer, or Dealer.',
          'Click Pricing Matrix to set or override item-specific rates.',
        ]}
      />
    </div>
  )
}

/* ============================================================
   2. Pricing Matrix Main Screen & Bulk Fill Prices Modal
   ============================================================ */

export function PricingMatrixView({
  products,
  categories,
  priceGroups,
  matrixPrices,
  onSaveMatrix,
  toast,
}) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [draftEdits, setDraftEdits] = useState({})
  const [page, setPage] = useState(1)
  const pageSize = 8
  const { submitting, run } = useAsyncSubmit()

  // Bulk Fill Modal
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkGroupId, setBulkGroupId] = useState(priceGroups[0]?.id || '')
  const [bulkScope, setBulkScope] = useState('All products')
  const [bulkCategoryId, setBulkCategoryId] = useState('')
  const [bulkOverwrite, setBulkOverwrite] = useState(false)

  const activeGroups = priceGroups.filter((g) => g.active)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      if (categoryId && p.categoryId !== categoryId) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q)
      )
    })
  }, [products, search, categoryId])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)
  const editCount = Object.keys(draftEdits).length

  const previewGroup = priceGroups.find((g) => g.id === bulkGroupId)
  const previewItem = products[0]
  const previewComputed = previewItem && previewGroup
    ? computeGroupPrice(previewItem.sellingPrice, previewGroup)
    : 0

  const applyColumnRule = (group) => {
    const next = { ...draftEdits }
    for (const p of filtered) {
      next[`${p.id}:${group.id}`] = String(computeGroupPrice(p.sellingPrice, group))
    }
    setDraftEdits(next)
    toast?.(`Applied ${group.name} rule to ${filtered.length} item(s)`)
  }

  const handleBulkFill = () => {
    const group = priceGroups.find((g) => g.id === bulkGroupId)
    if (!group) return
    const targets = products.filter(
      (p) => bulkScope === 'All products' || p.categoryId === bulkCategoryId,
    )
    const next = { ...draftEdits }
    let count = 0
    for (const p of targets) {
      const key = `${p.id}:${group.id}`
      const hasSaved = matrixPrices[key] !== undefined && matrixPrices[key] !== ''
      if (!bulkOverwrite && hasSaved) continue
      next[key] = String(computeGroupPrice(p.sellingPrice, group))
      count++
    }
    setDraftEdits(next)
    setBulkOpen(false)
    toast?.(`Filled ${count} cell(s) for ${group.name}`)
  }

  return (
    <div className="prd-view">
      <PageHeader
        title="Pricing Matrix"
        subtitle="Set custom per-item overrides across customer price groups."
        actions={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
              Watch Tutorial
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => toast?.('Exported pricing-matrix.csv')}>
              Export
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => toast?.('Import spreadsheet dialog ready')}>
              Import
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setBulkOpen(true)}>
              Bulk Fill
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={editCount === 0 || submitting}
              onClick={() =>
                run(async () => {
                  await onSaveMatrix(draftEdits, 'Matrix edit')
                  setDraftEdits({})
                })
              }
            >
              {submitting ? 'Saving...' : `Save Changes (${editCount})`}
            </button>
          </>
        }
      />

      <div className="prd-card">
        <div className="prd-toolbar">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Search by name / SKU / barcode..."
            className="prd-toolbar-grow"
          />
          <SelectInput
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value)
              setPage(1)
            }}
            placeholder="All Categories"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            style={{ width: 210 }}
          />
        </div>

        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>COST</th>
                <th>BASE</th>
                {activeGroups.map((g) => (
                  <th key={g.id}>
                    <div>{g.name.toUpperCase()}</div>
                    <button
                      type="button"
                      className="prd-muted"
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: '0.72rem',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                      }}
                      onClick={() => applyColumnRule(g)}
                    >
                      Apply
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageItems.map((p) => {
                const cost = Number(p.purchasePrice) || 0
                const base = Number(p.sellingPrice) || 0
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <div className="prd-muted" style={{ fontSize: '0.75rem' }}>
                        {p.sku || '-'}
                      </div>
                    </td>
                    <td>₹{cost.toFixed(2)}</td>
                    <td>₹{base.toFixed(2)}</td>
                    {activeGroups.map((g) => {
                      const key = `${p.id}:${g.id}`
                      const savedVal = matrixPrices[key]
                      const currentVal =
                        draftEdits[key] !== undefined
                          ? draftEdits[key]
                          : savedVal !== undefined
                            ? String(savedVal)
                            : ''
                      const placeholder = computeGroupPrice(base, g)
                      const numericVal = currentVal === '' ? placeholder : Number(currentVal)
                      const belowCost = numericVal < cost
                      return (
                        <td key={g.id}>
                          <TextInput
                            type="number"
                            value={currentVal}
                            placeholder={`₹${placeholder.toFixed(2)}`}
                            className={belowCost ? 'prd-below-cost' : ''}
                            onChange={(e) => {
                              const val = e.target.value
                              setDraftEdits((prev) => ({ ...prev, [key]: val }))
                            }}
                            style={{ width: 115 }}
                          />
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="prd-footer-actions">
          <button
            type="button"
            className="set-btn set-btn-ghost"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <span className="prd-muted" style={{ alignSelf: 'center', fontSize: '0.84rem' }}>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="set-btn set-btn-ghost"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>

      {/* Bulk Fill Prices Modal */}
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Fill Prices"
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setBulkOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn set-btn-primary" onClick={handleBulkFill}>
              Fill
            </button>
          </>
        }
      >
        <div className="prd-view">
          <FormField label="Price Group">
            <SelectInput
              value={bulkGroupId}
              onChange={(e) => setBulkGroupId(e.target.value)}
              options={priceGroups.map((g) => ({ value: g.id, label: g.name }))}
            />
          </FormField>

          <FormField label="Apply To">
            <SelectInput
              value={bulkScope}
              onChange={(e) => setBulkScope(e.target.value)}
              options={['All products', 'A category']}
            />
          </FormField>

          {bulkScope === 'A category' && (
            <FormField label="Category">
              <SelectInput
                value={bulkCategoryId}
                onChange={(e) => setBulkCategoryId(e.target.value)}
                placeholder="Select category"
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </FormField>
          )}

          <Checkbox
            checked={bulkOverwrite}
            onChange={setBulkOverwrite}
            label="Overwrite cells that already have a saved price"
          />

          {previewItem && previewGroup && (
            <div className="prd-preview-box">
              <strong>Live Preview:</strong> {previewGroup.name} · {previewItem.name}: ₹
              {Number(previewItem.sellingPrice || 0).toFixed(2)} becomes ₹{previewComputed.toFixed(2)}
            </div>
          )}
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Pricing Matrix Guide"
        steps={[
          'Edit any cell directly to override the computed price; clear a cell to revert.',
          'Cells outlined in red warn when the price is below product cost.',
          'Use Bulk Fill to compute and populate prices across all products or a category.',
        ]}
      />
    </div>
  )
}

/* ============================================================
   3. Rate Change History
   ============================================================ */

export function RateChangeHistoryView({ rateHistory, products, priceGroups }) {
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [productQuery, setProductQuery] = useState('')
  const [groupId, setGroupId] = useState('')
  const [source, setSource] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const filtered = useMemo(() => {
    const q = productQuery.trim().toLowerCase()
    return rateHistory.filter((row) => {
      if (groupId && row.priceGroupId !== groupId) return false
      if (source && row.source !== source) return false
      const prod = products.find((p) => p.id === row.productId)
      if (q) {
        const matches =
          (prod?.name || '').toLowerCase().includes(q) ||
          (prod?.sku || '').toLowerCase().includes(q)
        if (!matches) return false
      }
      return true
    })
  }, [rateHistory, products, productQuery, groupId, source])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="prd-view">
      <PageHeader
        title="Rate Change History"
        subtitle="Audit log of price group rate updates."
        actions={
          <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
            Watch Tutorial
          </button>
        }
      />

      <div className="prd-card">
        <div className="prd-toolbar">
          <SearchInput
            value={productQuery}
            onChange={setProductQuery}
            placeholder="Name / SKU"
            className="prd-toolbar-grow"
          />
          <SelectInput
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            placeholder="All Groups"
            options={priceGroups.map((g) => ({ value: g.id, label: g.name }))}
            style={{ width: 160 }}
          />
          <SelectInput
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="All Sources"
            options={['Matrix edit', 'Bulk fill', 'Import']}
            style={{ width: 150 }}
          />
          <TextInput
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            placeholder="From dd-mm-yyyy"
            style={{ width: 150 }}
          />
          <TextInput
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            placeholder="To dd-mm-yyyy"
            style={{ width: 150 }}
          />
          <button
            type="button"
            className="set-btn set-btn-ghost"
            onClick={() => {
              setProductQuery('')
              setGroupId('')
              setSource('')
              setFromDate('')
              setToDate('')
            }}
          >
            Reset
          </button>
        </div>

        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>WHEN</th>
                <th>PRODUCT</th>
                <th>GROUP</th>
                <th>OLD → NEW</th>
                <th>SOURCE</th>
                <th>BY</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="prd-muted">
                    No rate changes match your filters.
                  </td>
                </tr>
              ) : (
                pageItems.map((row) => {
                  const prod = products.find((p) => p.id === row.productId)
                  const grp = priceGroups.find((g) => g.id === row.priceGroupId)
                  return (
                    <tr key={row.id}>
                      <td>{row.when}</td>
                      <td>
                        <strong>{prod?.name || 'Unknown'}</strong>
                      </td>
                      <td>{grp?.name || '-'}</td>
                      <td>
                        ₹{Number(row.oldPrice).toFixed(2)} →{' '}
                        <strong>₹{Number(row.newPrice).toFixed(2)}</strong>
                      </td>
                      <td>{row.source}</td>
                      <td>{row.by}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="prd-footer-actions">
          <button
            type="button"
            className="set-btn set-btn-ghost"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            &lt; Previous
          </button>
          <span className="prd-muted" style={{ alignSelf: 'center', fontSize: '0.84rem' }}>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="set-btn set-btn-ghost"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next &gt;
          </button>
        </div>
      </div>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Rate Change History Guide"
        steps={[
          'Filter by product, price group, source, or date range.',
          'Every edit from the Pricing Matrix or Bulk Fill is recorded here.',
        ]}
      />
    </div>
  )
}
