import { useMemo, useState } from 'react'
import { INDIAN_STATES, VENDORS } from './data.js'
import {
  DataTablePagination,
  FormField,
  Modal,
  PageHeader,
  SelectInput,
  StatusPill,
  TextInput,
  TutorialModal,
  useAsyncSubmit,
  usePagination,
} from './ui.jsx'
import {
  Checkbox,
  DownIcon,
  IconButton,
  PencilIcon,
  PrinterIcon,
  SearchInput,
  StatCard,
  TextArea,
  TrashIcon,
  UpIcon,
  UploadIcon,
} from '../settings/ui.jsx'
import { BoxIcon, ChevronDownIcon, PlusIcon, SearchIcon } from '../icons.jsx'

const DEFAULT_COLUMNS = [
  { key: 'items', label: 'Items', heading: '', show: true },
  { key: 'brand', label: 'Brand', heading: '', show: true },
  { key: 'sku', label: 'SKU / Barcode', heading: '', show: true },
  { key: 'category', label: 'Category', heading: '', show: true },
  { key: 'rack', label: 'Rack / Bin', heading: '', show: true },
  { key: 'price', label: 'Price', heading: '', show: true },
  { key: 'stock', label: 'Stock', heading: '', show: true },
  { key: 'status', label: 'Status', heading: '', show: true },
]

function downloadCsvFile(filename, rows) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/* ============================================================
   1. Products & Services Listing (SS1 + SS6, SS7, SS8, SS9)
   ============================================================ */

export function ProductsListView({
  products,
  categories,
  brands = [],
  units,
  locations = [],
  onNavigate,
  onEdit,
  onDelete,
  onDeleteByCategory,
  toast,
}) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [brandFilter, setBrandFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priceFilter, setPriceFilter] = useState('')
  const [supplierFilter, setSupplierFilter] = useState('')

  // Quick pill toggles
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [outOfStockOnly, setOutOfStockOnly] = useState(false)
  const [showDeleted, setShowDeleted] = useState(false)
  const [trackedOnly, setTrackedOnly] = useState(false)
  const [newestFirst, setNewestFirst] = useState(true)
  const [hasVariants, setHasVariants] = useState(false)
  const [hasSuppliers, setHasSuppliers] = useState(false)

  // Modals & menus (SS6, SS7, SS8, SS9, Photo, Tutorial)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [columns, setColumns] = useState(DEFAULT_COLUMNS)
  const [draftColumns, setDraftColumns] = useState(DEFAULT_COLUMNS)
  const [printMenuOpen, setPrintMenuOpen] = useState(false)
  const [deleteCatOpen, setDeleteCatOpen] = useState(false)
  const [deleteCatId, setDeleteCatId] = useState('')
  const [photoModalOpen, setPhotoModalOpen] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [importStep, setImportStep] = useState(1)
  const [importFile, setImportFile] = useState(null)
  const { submitting: deletingCat, run: runDeleteCat } = useAsyncSubmit()

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter((p) => {
      if (typeFilter !== 'All' && p.type !== typeFilter) return false
      if (categoryFilter && p.categoryId !== categoryFilter) return false
      if (brandFilter && p.brandId !== brandFilter) return false
      if (statusFilter === 'active' && !p.active) return false
      if (statusFilter === 'inactive' && p.active) return false
      if (priceFilter === 'under100' && Number(p.sellingPrice) >= 100) return false
      if (priceFilter === '100to1000' && (Number(p.sellingPrice) < 100 || Number(p.sellingPrice) > 1000)) return false
      if (priceFilter === 'over1000' && Number(p.sellingPrice) <= 1000) return false
      if (supplierFilter && !(p.vendors || []).some((v) => v.vendorId === supplierFilter)) return false

      const cur = Number(p.currentStock) || 0
      const min = Number(p.minStock) || 0
      if (lowStockOnly && !(p.type === 'Product' && cur > 0 && cur <= min)) return false
      if (outOfStockOnly && !(p.type === 'Product' && cur <= 0)) return false
      if (trackedOnly && !p.trackInventory) return false
      if (hasSuppliers && !(p.vendors || []).length) return false
      if (hasVariants && !p.trackImei) return false
      if (showDeleted && p.active) return false

      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q) ||
        (p.hsnSacCode || '').toLowerCase().includes(q)
      )
    })
    return newestFirst ? list : [...list].reverse()
  }, [
    products,
    search,
    typeFilter,
    categoryFilter,
    brandFilter,
    statusFilter,
    priceFilter,
    supplierFilter,
    lowStockOnly,
    outOfStockOnly,
    trackedOnly,
    hasSuppliers,
    hasVariants,
    showDeleted,
    newestFirst,
  ])

  const stats = useMemo(() => {
    let active = 0
    let inactive = 0
    let low = 0
    let out = 0
    let stockVal = 0
    for (const p of products) {
      if (p.active) active++
      else inactive++
      if (p.type === 'Product') {
        const cur = Number(p.currentStock) || 0
        const min = Number(p.minStock) || 0
        if (cur <= 0) out++
        else if (min > 0 && cur <= min) low++
        stockVal += cur * (Number(p.purchasePrice) || 0)
      }
    }
    return {
      total: products.length,
      active,
      inactive,
      low,
      out,
      stockVal,
      prodCount: products.filter((p) => p.type === 'Product').length,
      srvCount: products.filter((p) => p.type === 'Service').length,
      bndCount: products.filter((p) => p.type === 'Bundle').length,
    }
  }, [products])

  const prodPg = usePagination(filtered, 50)
  const visibleCols = columns.filter((c) => c.show)
  const deleteCatCount = deleteCatId
    ? products.filter((p) => p.categoryId === deleteCatId).length
    : 0

  const moveCol = (index, dir) => {
    const target = index + dir
    if (target < 0 || target >= draftColumns.length) return
    const next = [...draftColumns]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    setDraftColumns(next)
  }

  const exportCsv = (forReimport = false) => {
    const header = forReimport
      ? ['Name', 'Type', 'SKU', 'Barcode', 'Category', 'Purchase Price', 'Selling Price', 'Opening Stock']
      : ['Name', 'Type', 'SKU', 'Barcode', 'Category', 'Brand', 'Selling Price', 'Stock', 'Status']
    const rows = filtered.map((p) => {
      const cat = categories.find((c) => c.id === p.categoryId)?.name || ''
      const brd = brands.find((b) => b.id === p.brandId)?.name || ''
      return forReimport
        ? [p.name, p.type, p.sku, p.barcode, cat, p.purchasePrice, p.sellingPrice, p.currentStock]
        : [p.name, p.type, p.sku, p.barcode, cat, brd, p.sellingPrice, p.currentStock, p.active ? 'Active' : 'Inactive']
    })
    downloadCsvFile(forReimport ? 'products-reimport.csv' : 'products-list.csv', [header, ...rows])
    toast?.('CSV downloaded')
    setPrintMenuOpen(false)
  }

  return (
    <div className="prd-view">
      <PageHeader
        title="Products"
        subtitle="Manage your product catalog and inventory items"
        actions={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setTutorialOpen(true)}>
              Watch Tutorial
            </button>
            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() => {
                setDraftColumns(columns.map((c) => ({ ...c })))
                setColumnsOpen(true)
              }}
            >
              Columns
            </button>

            {/* SS7: Print List Dropdown */}
            <div className="prd-dropdown-wrap">
              <button
                type="button"
                className="set-btn set-btn-ghost"
                onClick={() => setPrintMenuOpen((p) => !p)}
              >
                <PrinterIcon size={15} /> Print List <ChevronDownIcon size={14} />
              </button>
              {printMenuOpen && (
                <div className="prd-dropdown-menu">
                  <button
                    type="button"
                    className="prd-dropdown-item"
                    onClick={() => {
                      setPrintMenuOpen(false)
                      window.print()
                    }}
                  >
                    Print
                  </button>
                  <button
                    type="button"
                    className="prd-dropdown-item"
                    onClick={() => {
                      setPrintMenuOpen(false)
                      window.print()
                    }}
                  >
                    Download PDF
                  </button>
                  <button type="button" className="prd-dropdown-item" onClick={() => exportCsv(false)}>
                    Download CSV
                  </button>
                  <button type="button" className="prd-dropdown-item" onClick={() => exportCsv(true)}>
                    Download CSV for re-import
                  </button>
                </div>
              )}
            </div>

            {/* SS8: Delete by Category */}
            <button
              type="button"
              className="set-btn set-btn-ghost prd-btn-danger-outline"
              onClick={() => {
                setDeleteCatId('')
                setDeleteCatOpen(true)
              }}
            >
              <TrashIcon size={14} /> Delete by Category
            </button>

            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() => setPhotoModalOpen(true)}
            >
              From a photo
            </button>

            {/* SS9: Import */}
            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() => {
                setImportStep(1)
                setImportFile(null)
                setImportModalOpen(true)
              }}
            >
              <UploadIcon size={14} /> Import
            </button>

            <button
              type="button"
              className="set-btn set-btn-primary"
              onClick={() => onNavigate('add-product')}
            >
              <PlusIcon size={15} /> Add Product
            </button>
          </>
        }
      />

      {/* SS1: 6 Summary Cards */}
      <div className="prd-stat-6">
        <StatCard label="Total Items" value={stats.total} />
        <StatCard label="Active" value={stats.active} tone="green" />
        <StatCard label="Inactive" value={stats.inactive} />
        <StatCard label="Low Stock" value={stats.low} tone="red" />
        <StatCard label="Out of Stock" value={stats.out} tone="amber" />
        <StatCard label="Stock Value" value={`₹${stats.stockVal.toFixed(2)}`} tone="purple" />
      </div>

      {/* SS1: Underline Tabs */}
      <div className="prd-underline-tabs" role="tablist">
        {[
          { id: 'All', label: 'All Items', count: stats.total },
          { id: 'Product', label: 'Products', count: stats.prodCount },
          { id: 'Service', label: 'Services', count: stats.srvCount },
          { id: 'Bundle', label: 'Bundles', count: stats.bndCount },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={typeFilter === tab.id}
            className={`prd-underline-tab ${typeFilter === tab.id ? 'is-active' : ''}`}
            onClick={() => setTypeFilter(tab.id)}
          >
            <span>{tab.label}</span>
            <span className="prd-tab-count">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* SS1: Search, Dropdowns & Quick Filter Pills */}
      <div className="prd-card">
        <div className="prd-toolbar">
          <div className="prd-inline-row prd-toolbar-grow">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search by name, SKU, barcode, HSN..."
              className="prd-toolbar-grow"
            />
            <button type="button" className="set-btn set-btn-primary" aria-label="Search">
              <SearchIcon size={15} />
            </button>
          </div>
          <SelectInput
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            placeholder="All Categories"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            style={{ width: 165 }}
          />
          <SelectInput
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            placeholder="All Brands"
            options={brands.map((b) => ({ value: b.id, label: b.name }))}
            style={{ width: 145 }}
          />
          <SelectInput
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="All Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            style={{ width: 130 }}
          />
          <SelectInput
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            placeholder="Any price"
            options={[
              { value: 'under100', label: 'Under ₹100' },
              { value: '100to1000', label: '₹100 – ₹1,000' },
              { value: 'over1000', label: 'Above ₹1,000' },
            ]}
            style={{ width: 135 }}
          />
        </div>

        <div className="set-pills">
          <button
            type="button"
            className={`set-pill ${lowStockOnly ? 'is-active' : ''}`}
            onClick={() => setLowStockOnly((p) => !p)}
          >
            Low Stock Only
          </button>
          <button
            type="button"
            className={`set-pill ${outOfStockOnly ? 'is-active' : ''}`}
            onClick={() => setOutOfStockOnly((p) => !p)}
          >
            Out of Stock Only
          </button>
          <button
            type="button"
            className={`set-pill ${showDeleted ? 'is-active' : ''}`}
            onClick={() => setShowDeleted((p) => !p)}
          >
            Show Deleted
          </button>
          <button
            type="button"
            className={`set-pill ${trackedOnly ? 'is-active' : ''}`}
            onClick={() => setTrackedOnly((p) => !p)}
          >
            {trackedOnly ? 'Tracked Only' : 'All Tracking'}
          </button>
          <button
            type="button"
            className={`set-pill ${newestFirst ? 'is-active' : ''}`}
            onClick={() => setNewestFirst((p) => !p)}
          >
            {newestFirst ? '↓ Newest First' : '↑ Oldest First'}
          </button>
          <button
            type="button"
            className={`set-pill ${hasVariants ? 'is-active' : ''}`}
            onClick={() => setHasVariants((p) => !p)}
          >
            Has Variants
          </button>
          <button
            type="button"
            className={`set-pill ${hasSuppliers ? 'is-active' : ''}`}
            onClick={() => setHasSuppliers((p) => !p)}
          >
            Has Suppliers
          </button>
          <SelectInput
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            placeholder="All Suppliers"
            options={VENDORS.map((v) => ({ value: v.id, label: v.name }))}
            style={{ width: 155 }}
          />
        </div>
      </div>

      {/* SS1: Empty State or Products Table */}
      <div className="prd-card">
        {filtered.length === 0 ? (
          <div className="set-empty">
            <span className="set-empty-icon">
              <BoxIcon size={28} />
            </span>
            <h4>No products found</h4>
            <p>Get started by creating your first product.</p>
            <div className="set-empty-action">
              <button
                type="button"
                className="set-btn set-btn-primary"
                onClick={() => onNavigate('add-product')}
              >
                <PlusIcon size={15} /> Add Product
              </button>
            </div>
          </div>
        ) : (
          <>
          <div className="prd-table-wrap">
            <table className="prd-table">
              <thead>
                <tr>
                  {visibleCols.map((col) => (
                    <th key={col.key}>{(col.heading || col.label).toUpperCase()}</th>
                  ))}
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {prodPg.pagedItems.map((item) => {
                  const cat = categories.find((c) => c.id === item.categoryId)
                  const brd = brands.find((b) => b.id === item.brandId)
                  const unit = units.find((u) => u.id === item.unitId)
                  const loc = locations.find((l) => l.id === item.locationId)
                  const cellMap = {
                    items: (
                      <div>
                        <strong>{item.name}</strong>{' '}
                        <StatusPill
                          active
                          trueLabel={item.type}
                          tone={
                            item.type === 'Bundle'
                              ? 'purple'
                              : item.type === 'Service'
                                ? 'blue'
                                : 'cyan'
                          }
                        />
                        <div className="prd-muted" style={{ fontSize: '0.75rem' }}>
                          Unit: {unit?.shortName || '-'} {item.trackInventory ? '· Tracked' : ''}
                        </div>
                      </div>
                    ),
                    brand: brd?.name || '-',
                    sku: (
                      <div>
                        <div>{item.sku || '-'}</div>
                        <small className="prd-muted">{item.barcode}</small>
                      </div>
                    ),
                    category: cat?.name || '-',
                    rack: loc?.name || '-',
                    price: (
                      <div>
                        <strong>₹{Number(item.sellingPrice || 0).toFixed(2)}</strong>
                        <div className="prd-muted" style={{ fontSize: '0.75rem' }}>
                          Cost: ₹{Number(item.purchasePrice || 0).toFixed(2)}
                        </div>
                      </div>
                    ),
                    stock:
                      item.type === 'Product' && item.trackInventory
                        ? `${item.currentStock ?? 0} ${unit?.shortName || ''}`
                        : '-',
                    status: <StatusPill active={item.active} />,
                  }
                  return (
                    <tr key={item.id}>
                      {visibleCols.map((col) => (
                        <td key={col.key}>{cellMap[col.key] ?? '-'}</td>
                      ))}
                      <td>
                        <div className="prd-row-actions">
                          <IconButton label="Edit" onClick={() => onEdit(item)}>
                            <PencilIcon size={15} />
                          </IconButton>
                          <IconButton label="Delete" tone="danger" onClick={() => onDelete(item.id)}>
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
            page={prodPg.page}
            totalPages={prodPg.totalPages}
            pageSize={prodPg.pageSize}
            total={prodPg.total}
            onPageChange={prodPg.setPage}
            onPageSizeChange={prodPg.setPageSize}
          />
        </>
        )}
      </div>

      {/* SS6: Show, hide and arrange columns Modal */}
      <Modal
        open={columnsOpen}
        onClose={() => setColumnsOpen(false)}
        title="Show, hide and arrange columns"
        footer={
          <>
            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() => setDraftColumns(DEFAULT_COLUMNS.map((c) => ({ ...c })))}
            >
              Standard columns
            </button>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setColumnsOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              onClick={() => {
                setColumns(draftColumns)
                setColumnsOpen(false)
                toast?.('Columns saved')
              }}
            >
              Save
            </button>
          </>
        }
      >
        <div className="prd-view">
          <p className="prd-hint">
            Tick the columns the list shows, arrange their order and type your own headings.
          </p>
          <div className="prd-table-wrap">
            <table className="prd-table">
              <thead>
                <tr>
                  <th>ORDER</th>
                  <th>SHOW</th>
                  <th>COLUMN</th>
                  <th>HEADING</th>
                </tr>
              </thead>
              <tbody>
                {draftColumns.map((col, idx) => (
                  <tr key={col.key}>
                    <td>
                      <div className="prd-row-actions">
                        <IconButton label="Move up" onClick={() => moveCol(idx, -1)}>
                          <UpIcon size={13} />
                        </IconButton>
                        <IconButton label="Move down" onClick={() => moveCol(idx, 1)}>
                          <DownIcon size={13} />
                        </IconButton>
                      </div>
                    </td>
                    <td>
                      <Checkbox
                        checked={col.show}
                        onChange={(chk) => {
                          const next = [...draftColumns]
                          next[idx] = { ...col, show: chk }
                          setDraftColumns(next)
                        }}
                      />
                    </td>
                    <td>{col.label}</td>
                    <td>
                      <TextInput
                        value={col.heading}
                        placeholder={col.label}
                        onChange={(e) => {
                          const next = [...draftColumns]
                          next[idx] = { ...col, heading: e.target.value }
                          setDraftColumns(next)
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() =>
                setDraftColumns((prev) => [
                  ...prev,
                  { key: `custom-${Date.now()}`, label: 'Custom', heading: 'Custom', show: true },
                ])
              }
            >
              + Add column
            </button>
          </div>
        </div>
      </Modal>

      {/* SS8: Delete all products in a category Modal */}
      <Modal
        open={deleteCatOpen}
        onClose={() => setDeleteCatOpen(false)}
        title="Delete all products in a category"
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setDeleteCatOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-danger"
              disabled={!deleteCatId || deleteCatCount === 0 || deletingCat}
              onClick={() =>
                runDeleteCat(async () => {
                  await onDeleteByCategory?.(deleteCatId)
                  setDeleteCatOpen(false)
                })
              }
            >
              {deletingCat ? 'Deleting...' : `Delete ${deleteCatCount} products`}
            </button>
          </>
        }
      >
        <FormField label="Category">
          <SelectInput
            value={deleteCatId}
            onChange={(e) => setDeleteCatId(e.target.value)}
            placeholder="Choose a category"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
        </FormField>
      </Modal>

      {/* SS9: Import Products Modal */}
      <Modal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Import Products — Upload your CSV or Excel file"
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setImportModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={!importFile}
              onClick={() => {
                if (importStep < 4) setImportStep((s) => s + 1)
                else {
                  setImportModalOpen(false)
                  toast?.('Import completed')
                }
              }}
            >
              {importStep < 4 ? '→ Continue' : 'Finish'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <div className="prd-stepper">
            {[
              { n: 1, label: 'Upload File' },
              { n: 2, label: 'Map Columns' },
              { n: 3, label: 'Preview' },
              { n: 4, label: 'Complete' },
            ].map((s) => (
              <span key={s.n} className={`prd-step-item ${importStep === s.n ? 'is-active' : ''}`}>
                <span className="prd-step-num">{s.n}</span>
                <span>{s.label}</span>
              </span>
            ))}
          </div>

          <div className="prd-preview-box prd-inline-row" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong>Need a template?</strong>
              <div>Download our sample CSV template with all supported fields (UTF-8).</div>
            </div>
            <button
              type="button"
              className="set-btn set-btn-primary"
              onClick={() => exportCsv(true)}
            >
              Download Template
            </button>
          </div>

          <div className="prd-dropzone">
            <UploadIcon size={24} />
            <strong>Drag &amp; drop your file</strong>
            <span className="prd-muted">or</span>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
            />
            <small className="prd-muted">
              {importFile ? `Selected: ${importFile.name}` : 'Supported: CSV, Excel (.xlsx, .xls) · Max 10MB'}
            </small>
          </div>
        </div>
      </Modal>

      {/* From a photo Modal */}
      <Modal
        open={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        title="Add Product from a photo"
        footer={
          <button type="button" className="set-btn set-btn-ghost" onClick={() => setPhotoModalOpen(false)}>
            Close
          </button>
        }
      >
        <div className="prd-dropzone">
          <strong>Upload a product or invoice photo</strong>
          <input type="file" accept="image/*" />
        </div>
      </Modal>

      <TutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        title="Products Listing Guide"
        steps={[
          'Use Columns to show, hide, or rename table columns.',
          'Use Print List to print or download PDF/CSV exports.',
          'Click + Add Product to create a Product, Service, or Bundle.',
        ]}
      />
    </div>
  )
}

/* ============================================================
   2. Categories Listing & Create Category Modal
   ============================================================ */

export function CategoriesView({ categories, onSave, onDelete }) {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const { submitting, run } = useAsyncSubmit()
  const [form, setForm] = useState({
    name: '',
    parentId: '',
    description: '',
    displayOrder: 0,
    active: true,
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', parentId: '', description: '', displayOrder: 0, active: true })
    setModalOpen(true)
  }

  const openEdit = (cat) => {
    setEditing(cat)
    setForm({
      name: cat.name,
      parentId: cat.parentId || '',
      description: cat.description || '',
      displayOrder: cat.displayOrder ?? 0,
      active: cat.active,
    })
    setModalOpen(true)
  }

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const catPg = usePagination(filtered, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Categories"
        subtitle="Organize products and services into categories and sub-categories."
        actions={
          <button type="button" className="set-btn set-btn-primary" onClick={openCreate}>
            <PlusIcon size={15} /> + Create Category
          </button>
        }
      />

      <div className="prd-card">
        <SearchInput value={search} onChange={setSearch} placeholder="Search categories..." />
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Parent Category</th>
                <th>Description</th>
                <th>Order</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {catPg.pagedItems.map((c) => {
                const parent = categories.find((p) => p.id === c.parentId)
                return (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                    </td>
                    <td>{parent?.name || 'None (Top-level)'}</td>
                    <td>{c.description || '-'}</td>
                    <td>{c.displayOrder ?? 0}</td>
                    <td>
                      <StatusPill active={c.active} />
                    </td>
                    <td>
                      <div className="prd-row-actions">
                        <IconButton label="Edit" onClick={() => openEdit(c)}>
                          <PencilIcon size={15} />
                        </IconButton>
                        <IconButton label="Delete" tone="danger" onClick={() => onDelete(c.id)}>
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
          page={catPg.page}
          totalPages={catPg.totalPages}
          pageSize={catPg.pageSize}
          total={catPg.total}
          onPageChange={catPg.setPage}
          onPageSizeChange={catPg.setPageSize}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Create Category'}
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
                  if (!form.name.trim()) throw new Error('Category Name is required.')
                  await onSave(
                    { ...form, name: form.name.trim(), displayOrder: Number(form.displayOrder) || 0 },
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
          <FormField label="Name" required>
            <TextInput
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Agricultural Products, Chemicals"
            />
          </FormField>
          <FormField label="Parent category">
            <SelectInput
              value={form.parentId}
              onChange={(e) => setForm((p) => ({ ...p, parentId: e.target.value }))}
              placeholder="None — this is a top-level category"
              options={categories
                .filter((c) => c.id !== editing?.id)
                .map((c) => ({ value: c.id, label: c.name }))}
            />
          </FormField>
          <FormField label="Description">
            <TextArea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description of the category"
            />
          </FormField>
          <FormField label="Display order" hint="1 shows first; 0 sorts alphabetically.">
            <TextInput
              type="number"
              value={form.displayOrder}
              onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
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
   3. Brands Listing & Create Brand Modal
   ============================================================ */

export function BrandsView({ brands, onSave, onDelete }) {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const { submitting, run } = useAsyncSubmit()
  const [form, setForm] = useState({ name: '', description: '', active: true })

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', description: '', active: true })
    setModalOpen(true)
  }

  const openEdit = (b) => {
    setEditing(b)
    setForm({ name: b.name, description: b.description || '', active: b.active })
    setModalOpen(true)
  }

  const filtered = brands.filter((b) =>
    b.name.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const brandPg = usePagination(filtered, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Brands"
        subtitle="Manage product brands."
        actions={
          <button type="button" className="set-btn set-btn-primary" onClick={openCreate}>
            <PlusIcon size={15} /> + Create Brand
          </button>
        }
      />

      <div className="prd-card">
        <SearchInput value={search} onChange={setSearch} placeholder="Search brands..." />
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {brandPg.pagedItems.map((b) => (
                <tr key={b.id}>
                  <td>
                    <strong>{b.name}</strong>
                  </td>
                  <td>{b.description || '-'}</td>
                  <td>
                    <StatusPill active={b.active} />
                  </td>
                  <td>
                    <div className="prd-row-actions">
                      <IconButton label="Edit" onClick={() => openEdit(b)}>
                        <PencilIcon size={15} />
                      </IconButton>
                      <IconButton label="Delete" tone="danger" onClick={() => onDelete(b.id)}>
                        <TrashIcon size={15} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={brandPg.page}
          totalPages={brandPg.totalPages}
          pageSize={brandPg.pageSize}
          total={brandPg.total}
          onPageChange={brandPg.setPage}
          onPageSizeChange={brandPg.setPageSize}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Brand' : 'Create Brand'}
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
                  if (!form.name.trim()) throw new Error('Brand Name is required.')
                  await onSave({ ...form, name: form.name.trim() }, editing?.id)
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
          <FormField label="Name" required>
            <TextInput
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. new brand"
            />
          </FormField>
          <FormField label="Description">
            <TextArea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description of the brand"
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
   4. Units of Measurement Listing & Create Unit Modal
   ============================================================ */

export function UnitsView({ units, onSave, onDelete }) {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const { submitting, run } = useAsyncSubmit()
  const [form, setForm] = useState({
    name: '',
    shortName: '',
    type: 'Product',
    decimalPlaces: 0,
    active: true,
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', shortName: '', type: 'Product', decimalPlaces: 0, active: true })
    setModalOpen(true)
  }

  const openEdit = (u) => {
    setEditing(u)
    setForm({
      name: u.name,
      shortName: u.shortName,
      type: u.type,
      decimalPlaces: u.decimalPlaces ?? 0,
      active: u.active,
    })
    setModalOpen(true)
  }

  const filtered = units.filter(
    (u) =>
      u.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      u.shortName.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const unitPg = usePagination(filtered, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Units of Measurement"
        subtitle="Define measurement units for products and services."
        actions={
          <button type="button" className="set-btn set-btn-primary" onClick={openCreate}>
            <PlusIcon size={15} /> + Create Unit
          </button>
        }
      />

      <div className="prd-card">
        <SearchInput value={search} onChange={setSearch} placeholder="Search units..." />
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Short Name</th>
                <th>Type</th>
                <th>Decimal Places</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {unitPg.pagedItems.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                  </td>
                  <td>{u.shortName}</td>
                  <td>{u.type}</td>
                  <td>{u.decimalPlaces}</td>
                  <td>
                    <StatusPill active={u.active} />
                  </td>
                  <td>
                    <div className="prd-row-actions">
                      <IconButton label="Edit" onClick={() => openEdit(u)}>
                        <PencilIcon size={15} />
                      </IconButton>
                      <IconButton label="Delete" tone="danger" onClick={() => onDelete(u.id)}>
                        <TrashIcon size={15} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={unitPg.page}
          totalPages={unitPg.totalPages}
          pageSize={unitPg.pageSize}
          total={unitPg.total}
          onPageChange={unitPg.setPage}
          onPageSizeChange={unitPg.setPageSize}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Unit' : 'Create Unit'}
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
                  if (!form.name.trim() || !form.shortName.trim()) {
                    throw new Error('Name and Short Name are required.')
                  }
                  await onSave(
                    { ...form, name: form.name.trim(), shortName: form.shortName.trim(), decimalPlaces: Number(form.decimalPlaces) || 0 },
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
          <FormField label="Name" required>
            <TextInput
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Kilogram, Minutes, Session"
            />
          </FormField>
          <FormField label="Short Name" required>
            <TextInput
              value={form.shortName}
              onChange={(e) => setForm((p) => ({ ...p, shortName: e.target.value }))}
              placeholder="e.g. kg, mins, sess"
            />
          </FormField>
          <FormField label="Type" required>
            <div className="prd-segmented">
              {['Product', 'Service', 'Both'].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={form.type === t ? 'is-active' : ''}
                  onClick={() => setForm((p) => ({ ...p, type: t }))}
                >
                  {t}
                </button>
              ))}
            </div>
          </FormField>
          <FormField label="Decimal Places">
            <SelectInput
              value={String(form.decimalPlaces)}
              onChange={(e) => setForm((p) => ({ ...p, decimalPlaces: Number(e.target.value) }))}
              options={[
                { value: '0', label: '0 (Whole numbers)' },
                { value: '1', label: '1 (0.0)' },
                { value: '2', label: '2 (0.00)' },
                { value: '3', label: '3 (0.000)' },
              ]}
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
   5. Manufacturers Listing & Add Manufacturer Modal
   ============================================================ */

export function ManufacturersView({ manufacturers, onSave, onDelete }) {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [addressQuery, setAddressQuery] = useState('')
  const { submitting, run } = useAsyncSubmit()
  const [form, setForm] = useState({
    name: '',
    code: '',
    contactPerson: '',
    email: '',
    phone: '',
    mobile: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    gstin: '',
    pan: '',
    website: '',
    notes: '',
    active: true,
  })

  const nextCode = () => `MFG-${String(manufacturers.length + 1).padStart(3, '0')}`

  const openCreate = () => {
    setEditing(null)
    setAddressQuery('')
    setForm({
      name: '',
      code: nextCode(),
      contactPerson: '',
      email: '',
      phone: '',
      mobile: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      gstin: '',
      pan: '',
      website: '',
      notes: '',
      active: true,
    })
    setModalOpen(true)
  }

  const openEdit = (m) => {
    setEditing(m)
    setAddressQuery('')
    setForm({ ...m })
    setModalOpen(true)
  }

  const filtered = manufacturers.filter(
    (m) =>
      m.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      (m.code || '').toLowerCase().includes(search.trim().toLowerCase()),
  )
  const mfgPg = usePagination(filtered, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Manufacturers"
        subtitle="Manage manufacturers and supplier companies."
        actions={
          <button type="button" className="set-btn set-btn-primary" onClick={openCreate}>
            <PlusIcon size={15} /> + Add Manufacturer
          </button>
        }
      />

      <div className="prd-card">
        <SearchInput value={search} onChange={setSearch} placeholder="Search manufacturers..." />
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Contact Person</th>
                <th>Phone / Mobile</th>
                <th>City / State</th>
                <th>GSTIN</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {mfgPg.pagedItems.map((m) => (
                <tr key={m.id}>
                  <td>{m.code}</td>
                  <td>
                    <strong>{m.name}</strong>
                  </td>
                  <td>{m.contactPerson || '-'}</td>
                  <td>{m.mobile || m.phone || '-'}</td>
                  <td>{[m.city, m.state].filter(Boolean).join(', ') || '-'}</td>
                  <td>{m.gstin || '-'}</td>
                  <td>
                    <StatusPill active={m.active} />
                  </td>
                  <td>
                    <div className="prd-row-actions">
                      <IconButton label="Edit" onClick={() => openEdit(m)}>
                        <PencilIcon size={15} />
                      </IconButton>
                      <IconButton label="Delete" tone="danger" onClick={() => onDelete(m.id)}>
                        <TrashIcon size={15} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={mfgPg.page}
          totalPages={mfgPg.totalPages}
          pageSize={mfgPg.pageSize}
          total={mfgPg.total}
          onPageChange={mfgPg.setPage}
          onPageSizeChange={mfgPg.setPageSize}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Manufacturer' : 'Add Manufacturer'}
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
                  if (!form.name.trim()) throw new Error('Manufacturer Name is required.')
                  await onSave({ ...form, name: form.name.trim() }, editing?.id)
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
                placeholder="Manufacturer or supplier name"
              />
            </FormField>
            <FormField label="Code">
              <TextInput readOnly value={form.code} />
            </FormField>
            <FormField label="Contact Person">
              <TextInput
                value={form.contactPerson}
                onChange={(e) => setForm((p) => ({ ...p, contactPerson: e.target.value }))}
              />
            </FormField>
            <FormField label="Email">
              <TextInput
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            </FormField>
            <FormField label="Phone">
              <TextInput
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </FormField>
            <FormField label="Mobile">
              <TextInput
                value={form.mobile}
                onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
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
                  setForm((p) => ({ ...p, city: 'Madurai', state: 'Tamil Nadu', pincode: '625020' }))
                }
              }}
              placeholder="Search address..."
            />
          </FormField>

          <div className="prd-grid-2">
            <FormField label="Address">
              <TextInput
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              />
            </FormField>
            <FormField label="City">
              <TextInput
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              />
            </FormField>
            <FormField label="State">
              <SelectInput
                value={form.state}
                onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                placeholder="Select state"
                options={INDIAN_STATES}
              />
            </FormField>
            <FormField label="Pincode">
              <TextInput
                value={form.pincode}
                onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))}
                maxLength={6}
              />
            </FormField>
            <FormField label="GSTIN">
              <TextInput
                value={form.gstin}
                onChange={(e) => setForm((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))}
                maxLength={15}
              />
            </FormField>
            <FormField label="PAN">
              <TextInput
                value={form.pan}
                onChange={(e) => setForm((p) => ({ ...p, pan: e.target.value.toUpperCase() }))}
                maxLength={10}
              />
            </FormField>
          </div>

          <FormField label="Website">
            <TextInput
              value={form.website}
              onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
              placeholder="https://"
            />
          </FormField>
          <FormField label="Notes">
            <TextArea
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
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
   6. Product Attributes Listing & New Attribute Modal
   ============================================================ */

export function AttributesView({ attributes, onSave, onDelete }) {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [slugEdited, setSlugEdited] = useState(false)
  const { submitting, run } = useAsyncSubmit()
  const [form, setForm] = useState({
    name: '',
    slug: '',
    displayType: 'Dropdown',
    sortOrder: 0,
    active: true,
  })

  const openCreate = () => {
    setEditing(null)
    setSlugEdited(false)
    setForm({ name: '', slug: '', displayType: 'Dropdown', sortOrder: 0, active: true })
    setModalOpen(true)
  }

  const openEdit = (a) => {
    setEditing(a)
    setSlugEdited(true)
    setForm({ ...a })
    setModalOpen(true)
  }

  const toSlug = (val) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

  const filtered = attributes.filter(
    (a) =>
      a.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      a.slug.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const attrPg = usePagination(filtered, 50)

  return (
    <div className="prd-view">
      <PageHeader
        title="Product Attributes"
        subtitle="Configure variant attributes such as Size, Color, and Material."
        actions={
          <button type="button" className="set-btn set-btn-primary" onClick={openCreate}>
            <PlusIcon size={15} /> + New Attribute
          </button>
        }
      />

      <div className="prd-card">
        <SearchInput value={search} onChange={setSearch} placeholder="Search attributes..." />
        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>Display Type</th>
                <th>Sort Order</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {attrPg.pagedItems.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.name}</strong>
                  </td>
                  <td>
                    <code>{a.slug}</code>
                  </td>
                  <td>{a.displayType}</td>
                  <td>{a.sortOrder}</td>
                  <td>
                    <StatusPill active={a.active} />
                  </td>
                  <td>
                    <div className="prd-row-actions">
                      <IconButton label="Edit" onClick={() => openEdit(a)}>
                        <PencilIcon size={15} />
                      </IconButton>
                      <IconButton label="Delete" tone="danger" onClick={() => onDelete(a.id)}>
                        <TrashIcon size={15} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DataTablePagination
          page={attrPg.page}
          totalPages={attrPg.totalPages}
          pageSize={attrPg.pageSize}
          total={attrPg.total}
          onPageChange={attrPg.setPage}
          onPageSizeChange={attrPg.setPageSize}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Attribute' : 'New Attribute'}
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
                  if (!form.name.trim() || !form.slug.trim()) {
                    throw new Error('Name and Slug are required.')
                  }
                  await onSave(
                    { ...form, name: form.name.trim(), slug: form.slug.trim(), sortOrder: Number(form.sortOrder) || 0 },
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
          <FormField label="Name" required>
            <TextInput
              value={form.name}
              onChange={(e) => {
                const name = e.target.value
                setForm((p) => ({ ...p, name, slug: slugEdited ? p.slug : toSlug(name) }))
              }}
              placeholder="e.g. Size, Color, Material"
            />
          </FormField>
          <FormField label="Slug" required>
            <TextInput
              value={form.slug}
              onChange={(e) => {
                setSlugEdited(true)
                setForm((p) => ({ ...p, slug: e.target.value }))
              }}
              placeholder="e.g. size, color, material"
            />
          </FormField>
          <FormField label="Display Type" required>
            <SelectInput
              value={form.displayType}
              onChange={(e) => setForm((p) => ({ ...p, displayType: e.target.value }))}
              options={['Dropdown', 'Swatch', 'Button']}
            />
          </FormField>
          <FormField label="Sort Order">
            <TextInput
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))}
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
