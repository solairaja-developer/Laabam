import { useMemo, useState } from 'react'
import {
  COMMISSION_RULES,
  GST_RATES,
  HSN_CODES,
  SAC_CODES,
  VENDORS,
  generateBarcode,
} from './data.js'
import {
  FormField,
  Modal,
  PageHeader,
  SearchableSelect,
  SelectInput,
  SwitchField,
  TabBar,
  TextInput,
} from './ui.jsx'
import { Checkbox, IconButton, InputGroup, SearchInput, TextArea, Toggle, TrashIcon } from '../settings/ui.jsx'
import { PlusIcon, XIcon } from '../icons.jsx'

function emptyDraft(initialType = 'Product', initialItem = null) {
  if (initialItem) {
    return {
      ...initialItem,
      images: initialItem.images || [],
      vendors: initialItem.vendors || [],
      components: initialItem.components || [],
    }
  }
  return {
    type: initialType,
    name: '',
    invoiceName: '',
    sku: '',
    barcode: generateBarcode(),
    categoryId: '',
    brandId: '',
    manufacturerId: '',
    unitId: '',
    active: true,
    description: '',
    images: [],
    forSelling: true,
    forBuying: true,
    allowPrioritySales: false,
    allowSecondarySales: false,
    purchasePrice: 0,
    mrpEnabled: false,
    mrp: '',
    sellingPrice: 0,
    discountValue: 0,
    discountType: '%',
    vendors: [],
    cessPercent: 0,
    hsnSacCode: '',
    gstRate: '18',
    taxMode: 'Exclude Tax',
    commissionType: 'No commission',
    trackInventory: initialType === 'Product',
    trackImei: false,
    warehouseId: '',
    locationId: '',
    openingStock: 0,
    openingStockValue: 0,
    minStock: 0,
    maxStock: 0,
    lowStockAlert: 0,
    sessionsGranted: '',
    minutesPerSession: '',
    validityDays: '',
    components: [],
    showInOnlineStore: true,
    minAppQty: '',
    stepAppQty: '',
  }
}

export default function ProductForm({
  initialType = 'Product',
  editingItem = null,
  products,
  categories,
  brands,
  units,
  manufacturers,
  warehouses,
  locations,
  onAddCategory,
  onAddBrand,
  onAddUnit,
  onAddWarehouse,
  onAddLocation,
  onSave,
  onCancel,
  toast,
}) {
  const [draft, setDraft] = useState(() => emptyDraft(initialType, editingItem))
  const [invoiceEdited, setInvoiceEdited] = useState(Boolean(editingItem))
  const [activeTab, setActiveTab] = useState('basic')
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [quickSubmitting, setQuickSubmitting] = useState(false)

  // Quick-add modals
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [catForm, setCatForm] = useState({ name: '', description: '' })
  const [brandModalOpen, setBrandModalOpen] = useState(false)
  const [brandForm, setBrandForm] = useState({ name: '', description: '' })
  const [unitModalOpen, setUnitModalOpen] = useState(false)
  const [unitForm, setUnitForm] = useState({ name: '', shortName: '' })
  const [whModalOpen, setWhModalOpen] = useState(false)
  const [whForm, setWhForm] = useState({ name: '', code: '', notes: '' })
  const [locModalOpen, setLocModalOpen] = useState(false)
  const [locForm, setLocForm] = useState({ name: '', code: '', warehouseId: '', description: '' })

  // Add component modal (Bundle)
  const [compModalOpen, setCompModalOpen] = useState(false)
  const [compFilter, setCompFilter] = useState('All')
  const [compSearch, setCompSearch] = useState('')

  const isProduct = draft.type === 'Product'
  const isService = draft.type === 'Service'
  const isBundle = draft.type === 'Bundle'

  const tabs = useMemo(() => {
    if (isService) {
      return [
        { id: 'basic', label: 'Basic Information' },
        { id: 'pricing', label: 'Pricing & Tax' },
        { id: 'additional', label: 'Additional Info' },
      ]
    }
    if (isBundle) {
      return [
        { id: 'basic', label: 'Basic Information' },
        { id: 'pricing', label: 'Pricing & Tax' },
        { id: 'components', label: 'Bundle Components' },
        { id: 'additional', label: 'Additional Info' },
      ]
    }
    return [
      { id: 'basic', label: 'Basic Information' },
      { id: 'pricing', label: 'Pricing & Tax' },
      { id: 'inventory', label: 'Inventory' },
      { id: 'additional', label: 'Additional Info' },
    ]
  }, [isService, isBundle])

  const setField = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))

  const handleTypeChange = (nextType) => {
    setDraft((prev) => ({
      ...prev,
      type: nextType,
      trackInventory: nextType === 'Product' ? prev.trackInventory : false,
    }))
    if (nextType === 'Service' && (activeTab === 'inventory' || activeTab === 'components')) {
      setActiveTab('basic')
    }
    if (nextType === 'Product' && activeTab === 'components') {
      setActiveTab('basic')
    }
    if (nextType === 'Bundle' && activeTab === 'inventory') {
      setActiveTab('basic')
    }
  }

  const handleNameChange = (val) => {
    setDraft((prev) => ({
      ...prev,
      name: val,
      invoiceName: invoiceEdited ? prev.invoiceName : val,
    }))
  }

  const handleImageUpload = (event) => {
    const files = Array.from(event.target.files || [])
    const remaining = 5 - draft.images.length
    const valid = files.slice(0, remaining).filter((f) => {
      const okType = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(f.type)
      const okSize = f.size <= 2048 * 1024
      return okType && okSize
    })
    if (valid.length < files.slice(0, remaining).length) {
      toast?.('Some files were skipped (JPEG/JPG/PNG/WEBP, max 2048KB).')
    }
    const urls = valid.map((f) => ({ name: f.name, url: URL.createObjectURL(f) }))
    setField('images', [...draft.images, ...urls])
    event.target.value = ''
  }

  const selectedUnit = units.find((u) => u.id === draft.unitId)
  const unitLabel = selectedUnit ? selectedUnit.shortName : 'unit'
  const unitFullName = selectedUnit ? selectedUnit.name : 'Unit'

  const marginPct = useMemo(() => {
    const sell = Number(draft.sellingPrice) || 0
    const buy = Number(draft.purchasePrice) || 0
    if (sell <= 0) return '0.00'
    return (((sell - buy) / sell) * 100).toFixed(2)
  }, [draft.sellingPrice, draft.purchasePrice])

  const markupPct = useMemo(() => {
    const sell = Number(draft.sellingPrice) || 0
    const buy = Number(draft.purchasePrice) || 0
    if (buy <= 0) return '0.00'
    return (((sell - buy) / buy) * 100).toFixed(2)
  }, [draft.sellingPrice, draft.purchasePrice])

  // Bundle pricing calculations
  const componentItems = useMemo(() => {
    return (draft.components || []).map((c) => {
      const item = products.find((p) => p.id === c.productId)
      const qty = Number(c.quantity) || 1
      const unitCost = Number(item?.purchasePrice) || 0
      const unitSell = Number(item?.sellingPrice) || 0
      return {
        ...c,
        item,
        unitCost,
        unitSell,
        lineCost: unitCost * qty,
        lineSell: unitSell * qty,
      }
    })
  }, [draft.components, products])

  const bundleCostSum = useMemo(
    () => componentItems.reduce((sum, c) => sum + c.lineCost, 0),
    [componentItems],
  )

  const suggestedBundlePrice = useMemo(
    () => componentItems.reduce((sum, c) => sum + c.lineSell, 0),
    [componentItems],
  )

  const bundleMarkupPct = useMemo(() => {
    const sell = Number(draft.sellingPrice) || 0
    if (bundleCostSum <= 0) return '0.00'
    return (((sell - bundleCostSum) / bundleCostSum) * 100).toFixed(2)
  }, [draft.sellingPrice, bundleCostSum])

  const bundleMarginPct = useMemo(() => {
    const sell = Number(draft.sellingPrice) || 0
    if (sell <= 0) return '0.00'
    return (((sell - bundleCostSum) / sell) * 100).toFixed(2)
  }, [draft.sellingPrice, bundleCostSum])

  const filteredModalProducts = useMemo(() => {
    const q = compSearch.trim().toLowerCase()
    return products.filter((p) => {
      if (p.type === 'Bundle') return false
      if (compFilter === 'Products' && p.type !== 'Product') return false
      if (compFilter === 'Services' && p.type !== 'Service') return false
      if (!q) return true
      return p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)
    })
  }, [products, compFilter, compSearch])

  const currentTabIndex = tabs.findIndex((t) => t.id === activeTab)
  const goNext = () => {
    if (currentTabIndex < tabs.length - 1) setActiveTab(tabs[currentTabIndex + 1].id)
  }
  const goPrev = () => {
    if (currentTabIndex > 0) setActiveTab(tabs[currentTabIndex - 1].id)
  }

  const isDuplicateName = useMemo(() => {
    const trimmed = draft.name.trim().toLowerCase()
    if (!trimmed) return false
    return products.some(
      (p) => p.id !== editingItem?.id && (p.name || '').trim().toLowerCase() === trimmed,
    )
  }, [draft.name, products, editingItem])

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      if (!draft.name.trim()) {
        setActiveTab('basic')
        throw new Error(`Please enter ${draft.type} Name.`)
      }
      if (isDuplicateName) {
        setActiveTab('basic')
        throw new Error('Product name already exists. Please choose a unique name.')
      }
      if (!draft.invoiceName.trim()) {
        setActiveTab('basic')
        throw new Error('Please enter Invoice Name.')
      }
      if (!draft.unitId) {
        setActiveTab('basic')
        throw new Error('Please select a Unit.')
      }
      await onSave({
        ...draft,
        purchasePrice: isBundle ? bundleCostSum : Number(draft.purchasePrice) || 0,
        sellingPrice: Number(draft.sellingPrice) || 0,
        currentStock: editingItem ? editingItem.currentStock : Number(draft.openingStock) || 0,
      })
    } catch (err) {
      setSubmitting(false)
      window.alert(err?.message || 'Failed to save item.')
    }
  }

  const submitLabel = editingItem
    ? `Update ${draft.type}`
    : isBundle
      ? 'Create Bundle'
      : isService
        ? 'Create Service'
        : 'Create Product'

  return (
    <div className="prd-view">
      <PageHeader
        title={editingItem ? `Edit ${draft.type}` : `Create ${draft.type}`}
        subtitle="Configure basic details, pricing, tax, and inventory or bundle components."
        backLabel="← BACK"
        onBack={onCancel}
      />

      {/* Type (*) Selection */}
      <div className="prd-card">
        <FormField label="Type" required>
          <div className="prd-segmented">
            {['Product', 'Service', 'Bundle'].map((t) => (
              <button
                key={t}
                type="button"
                className={draft.type === t ? 'is-active' : ''}
                onClick={() => handleTypeChange(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </FormField>

        <TabBar tabs={tabs} active={activeTab} onChange={setActiveTab} />

        {/* TAB 1: BASIC INFORMATION */}
        {activeTab === 'basic' && (
          <div className="prd-view">
            <div className="prd-grid-2">
              <FormField
                label={isBundle ? 'Bundle Name' : isService ? 'Service Name' : 'Product Name'}
                required
              >
                <TextInput
                  value={draft.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={`Enter ${draft.type.toLowerCase()} name`}
                />
                {draft.name.trim() && (
                  <span className={isDuplicateName ? 'prd-name-err' : 'prd-name-ok'}>
                    {isDuplicateName ? '✕ Already exists' : '✓ Available'}
                  </span>
                )}
              </FormField>

              <FormField label="Invoice Name" required hint="Auto-fills from name; edit for invoice label.">
                <TextInput
                  value={draft.invoiceName}
                  onChange={(e) => {
                    setInvoiceEdited(true)
                    setField('invoiceName', e.target.value)
                  }}
                  placeholder="Invoice display name"
                />
              </FormField>

              <FormField label="SKU" hint="Optional custom Stock Keeping Unit code.">
                <TextInput
                  value={draft.sku}
                  onChange={(e) => setField('sku', e.target.value)}
                  placeholder="e.g. ATTA-1KG"
                />
              </FormField>

              <FormField label="Barcode">
                <div className="prd-inline-row">
                  <TextInput
                    value={draft.barcode}
                    onChange={(e) => setField('barcode', e.target.value)}
                    placeholder="8834921523335"
                  />
                  <button
                    type="button"
                    className="set-btn set-btn-ghost"
                    onClick={() => setField('barcode', generateBarcode())}
                  >
                    Auto Generate
                  </button>
                </div>
              </FormField>

              <FormField label="Category">
                <SearchableSelect
                  value={draft.categoryId}
                  onChange={(val) => setField('categoryId', val)}
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                  placeholder="Type to search category..."
                  onAddNew={isBundle ? undefined : () => setCatModalOpen(true)}
                  addNewLabel="+ Add New Category"
                />
              </FormField>

              {isProduct && (
                <FormField label="Brand">
                  <SearchableSelect
                    value={draft.brandId}
                    onChange={(val) => setField('brandId', val)}
                    options={brands.map((b) => ({ value: b.id, label: b.name }))}
                    placeholder="Type to search brand..."
                    onAddNew={() => setBrandModalOpen(true)}
                    addNewLabel="+ Add New Brand"
                  />
                </FormField>
              )}

              {isProduct && (
                <FormField label="Manufacturer">
                  <SearchableSelect
                    value={draft.manufacturerId}
                    onChange={(val) => setField('manufacturerId', val)}
                    options={manufacturers.map((m) => ({ value: m.id, label: m.name }))}
                    placeholder="Type to search manufacturer..."
                  />
                </FormField>
              )}

              <FormField label="Unit" required>
                <SearchableSelect
                  value={draft.unitId}
                  onChange={(val) => setField('unitId', val)}
                  options={units.map((u) => ({ value: u.id, label: `${u.name} (${u.shortName})` }))}
                  placeholder="Type to search unit..."
                  onAddNew={isBundle ? undefined : () => setUnitModalOpen(true)}
                  addNewLabel="+ Add New Unit"
                />
              </FormField>
            </div>

            <SwitchField
              label="Status (Active)"
              hint="Toggle Active ON or OFF (defaults to ON)."
              checked={draft.active}
              onChange={(val) => setField('active', val)}
            />

            <FormField label="Description">
              <TextArea
                value={draft.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder={`Enter an optional ${draft.type.toLowerCase()} description...`}
              />
            </FormField>

            <FormField
              label="Product Images (Up to 5 images)"
              hint="JPEG, JPG, PNG, or WEBP format (recommended 800x800px, max 2048KB)."
            >
              <input
                type="file"
                accept=".jpeg,.jpg,.png,.webp"
                multiple
                disabled={draft.images.length >= 5}
                onChange={handleImageUpload}
              />
              {draft.images.length > 0 && (
                <div className="prd-image-grid">
                  {draft.images.map((img, i) => (
                    <div key={i} className="prd-image-thumb">
                      <img src={img.url} alt={img.name} />
                      <button
                        type="button"
                        className="prd-image-remove"
                        onClick={() =>
                          setField(
                            'images',
                            draft.images.filter((_, idx) => idx !== i),
                          )
                        }
                        aria-label="Remove image"
                      >
                        <XIcon size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </FormField>

            <div className="prd-footer-actions">
              <button type="button" className="set-btn set-btn-ghost" onClick={onCancel}>
                Cancel
              </button>
              <button type="button" className="set-btn set-btn-primary" onClick={goNext}>
                Next &gt;
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PRICING & TAX */}
        {activeTab === 'pricing' && (
          <div className="prd-view">
            <h3 className="prd-section-title">Availability Toggles</h3>
            <div className="prd-grid-2">
              <SwitchField
                label="For Selling"
                hint="Allow on sales invoices and quotations."
                checked={draft.forSelling}
                onChange={(v) => setField('forSelling', v)}
              />
              <SwitchField
                label="For Buying"
                hint="Allow on purchase bills and orders."
                checked={draft.forBuying}
                onChange={(v) => setField('forBuying', v)}
              />
            </div>

            {isProduct && (
              <>
                <h3 className="prd-section-title">Sales Options</h3>
                <div className="prd-grid-2">
                  <SwitchField
                    label="Allow Priority Sales"
                    hint="Prioritize this item in sales workflows."
                    checked={draft.allowPrioritySales}
                    onChange={(v) => setField('allowPrioritySales', v)}
                  />
                  <SwitchField
                    label="Allow Secondary Sales"
                    hint="Enable secondary / sub-distribution sales."
                    checked={draft.allowSecondarySales}
                    onChange={(v) => setField('allowSecondarySales', v)}
                  />
                </div>
              </>
            )}

            <div className="prd-grid-3">
              <FormField label={isBundle ? 'Purchase Price (₹)' : 'Purchase Price'}>
                <InputGroup prefix="₹" suffix={unitLabel}>
                  <TextInput
                    type="number"
                    value={draft.purchasePrice}
                    onChange={(e) => {
                      const val = e.target.value
                      const buy = Number(val) || 0
                      const qty = Number(draft.openingStock) || 0
                      setDraft((prev) => ({
                        ...prev,
                        purchasePrice: val,
                        openingStockValue: Number((qty * buy).toFixed(2)),
                      }))
                    }}
                    placeholder="0"
                  />
                </InputGroup>
              </FormField>

              <FormField label={isBundle ? 'Selling Price (₹)' : 'Selling Price'}>
                <InputGroup prefix="₹" suffix={unitLabel}>
                  <TextInput
                    type="number"
                    value={draft.sellingPrice}
                    onChange={(e) => setField('sellingPrice', e.target.value)}
                    placeholder="0"
                  />
                </InputGroup>
                <div className="prd-margin-row">
                  <span className="prd-muted">Margin %</span>
                  <div className="prd-margin-box">
                    <TextInput
                      type="number"
                      value={marginPct}
                      onChange={(e) => {
                        const m = Number(e.target.value)
                        const buy = Number(draft.purchasePrice) || 0
                        if (Number.isFinite(m) && m < 100 && buy > 0) {
                          const newSell = buy / (1 - m / 100)
                          setField('sellingPrice', Number(newSell.toFixed(2)))
                        }
                      }}
                    />
                    <span className="prd-margin-pct">%</span>
                  </div>
                  <span className="prd-muted">
                    on sale price · Markup {markupPct}% on cost
                  </span>
                </div>
              </FormField>

              <FormField label="Discount">
                <div className="prd-inline-row">
                  <TextInput
                    type="number"
                    value={draft.discountValue}
                    onChange={(e) => setField('discountValue', e.target.value)}
                    placeholder="0"
                  />
                  <SelectInput
                    value={draft.discountType}
                    onChange={(e) => setField('discountType', e.target.value)}
                    options={[
                      { value: '%', label: 'Percentage (%)' },
                      { value: '₹', label: 'Flat (₹)' },
                    ]}
                  />
                </div>
              </FormField>
            </div>

            <div className="prd-grid-2">
              <SwitchField
                label="Maximum Retail Price (MRP)"
                hint="Toggle ON to enable and enter the MRP value."
                checked={draft.mrpEnabled}
                onChange={(v) => setField('mrpEnabled', v)}
              />
              {draft.mrpEnabled && (
                <FormField label="MRP Value (₹)">
                  <TextInput
                    type="number"
                    value={draft.mrp}
                    onChange={(e) => setField('mrp', e.target.value)}
                    placeholder="0.00"
                  />
                </FormField>
              )}
            </div>

            <div className="prd-header" style={{ paddingBottom: 8 }}>
              <h3 className="prd-section-title">Vendors &amp; Purchase Pricing (Optional)</h3>
              <button
                type="button"
                className="set-btn set-btn-ghost"
                onClick={() =>
                  setField('vendors', [
                    ...draft.vendors,
                    {
                      id: `vp-${Date.now()}`,
                      vendorId: VENDORS[0].id,
                      preferred: draft.vendors.length === 0,
                      price: 0,
                      currency: 'INR (₹)',
                      vendorSku: '',
                      leadTime: '',
                      moq: '',
                      notes: '',
                    },
                  ])
                }
              >
                <PlusIcon size={14} /> + Add Vendor
              </button>
            </div>

            {draft.vendors.length > 0 && (
              <div className="prd-table-wrap">
                <table className="prd-table">
                  <thead>
                    <tr>
                      <th>Vendor</th>
                      <th>Preferred</th>
                      <th>Purchase Price &amp; Currency</th>
                      <th>Vendor SKU</th>
                      <th>Lead Time (days)</th>
                      <th>MOQ</th>
                      <th>Notes</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {draft.vendors.map((v, idx) => (
                      <tr key={v.id}>
                        <td>
                          <SelectInput
                            value={v.vendorId}
                            onChange={(e) => {
                              const next = [...draft.vendors]
                              next[idx] = { ...v, vendorId: e.target.value }
                              setField('vendors', next)
                            }}
                            options={VENDORS.map((ven) => ({ value: ven.id, label: ven.name }))}
                          />
                        </td>
                        <td>
                          <Checkbox
                            checked={v.preferred}
                            onChange={(chk) => {
                              const next = draft.vendors.map((row, rIdx) => ({
                                ...row,
                                preferred: rIdx === idx ? chk : chk ? false : row.preferred,
                              }))
                              setField('vendors', next)
                            }}
                            label="Preferred"
                          />
                        </td>
                        <td>
                          <div className="prd-inline-row">
                            <TextInput
                              type="number"
                              value={v.price}
                              onChange={(e) => {
                                const next = [...draft.vendors]
                                next[idx] = { ...v, price: e.target.value }
                                setField('vendors', next)
                              }}
                              style={{ width: 90 }}
                            />
                            <SelectInput
                              value={v.currency}
                              onChange={(e) => {
                                const next = [...draft.vendors]
                                next[idx] = { ...v, currency: e.target.value }
                                setField('vendors', next)
                              }}
                              options={['INR (₹)', 'USD ($)', 'EUR (€)']}
                            />
                          </div>
                        </td>
                        <td>
                          <TextInput
                            value={v.vendorSku}
                            onChange={(e) => {
                              const next = [...draft.vendors]
                              next[idx] = { ...v, vendorSku: e.target.value }
                              setField('vendors', next)
                            }}
                            placeholder="SKU"
                          />
                        </td>
                        <td>
                          <TextInput
                            type="number"
                            value={v.leadTime}
                            onChange={(e) => {
                              const next = [...draft.vendors]
                              next[idx] = { ...v, leadTime: e.target.value }
                              setField('vendors', next)
                            }}
                            placeholder="Days"
                            style={{ width: 75 }}
                          />
                        </td>
                        <td>
                          <TextInput
                            type="number"
                            value={v.moq}
                            onChange={(e) => {
                              const next = [...draft.vendors]
                              next[idx] = { ...v, moq: e.target.value }
                              setField('vendors', next)
                            }}
                            placeholder="MOQ"
                            style={{ width: 75 }}
                          />
                        </td>
                        <td>
                          <TextInput
                            value={v.notes}
                            onChange={(e) => {
                              const next = [...draft.vendors]
                              next[idx] = { ...v, notes: e.target.value }
                              setField('vendors', next)
                            }}
                            placeholder="Remarks"
                          />
                        </td>
                        <td>
                          <IconButton
                            label="Remove vendor"
                            tone="danger"
                            onClick={() =>
                              setField(
                                'vendors',
                                draft.vendors.filter((_, rIdx) => rIdx !== idx),
                              )
                            }
                          >
                            <TrashIcon size={15} />
                          </IconButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 className="prd-section-title">Tax &amp; Commission Fields</h3>
            <div className="prd-grid-3">
              <FormField label="Cess %">
                <TextInput
                  type="number"
                  value={draft.cessPercent}
                  onChange={(e) => setField('cessPercent', e.target.value)}
                  placeholder="0"
                />
              </FormField>

              {!isBundle && (
                <FormField label={isService ? 'SAC Code' : 'HSN Code'}>
                  <SearchableSelect
                    value={draft.hsnSacCode}
                    onChange={(val) => setField('hsnSacCode', val)}
                    options={(isService ? SAC_CODES : HSN_CODES).map((c) => ({
                      value: c.code,
                      label: c.label,
                    }))}
                    placeholder={`Type to search ${isService ? 'SAC' : 'HSN'} code...`}
                  />
                </FormField>
              )}

              <FormField label="GST Rate (%)">
                <SearchableSelect
                  value={draft.gstRate}
                  onChange={(val) => setField('gstRate', val)}
                  options={GST_RATES}
                  placeholder="Select GST slab..."
                />
              </FormField>

              <FormField label="Selling Price Tax Mode">
                <div className="prd-segmented">
                  {['Exclude Tax', 'Include Tax'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={draft.taxMode === mode ? 'is-active' : ''}
                      onClick={() => setField('taxMode', mode)}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </FormField>

              <FormField label="Sales Commission — Type">
                <SelectInput
                  value={draft.commissionType}
                  onChange={(e) => setField('commissionType', e.target.value)}
                  options={COMMISSION_RULES}
                />
              </FormField>
            </div>

            <div className="prd-footer-actions">
              <button type="button" className="set-btn set-btn-ghost" onClick={goPrev}>
                &lt; Previous
              </button>
              <button type="button" className="set-btn set-btn-ghost" onClick={onCancel}>
                Cancel
              </button>
              <button type="button" className="set-btn set-btn-primary" onClick={goNext}>
                Next &gt;
              </button>
            </div>
          </div>
        )}

        {/* TAB 3 (PRODUCT): INVENTORY */}
        {activeTab === 'inventory' && isProduct && (
          <div className="prd-view">
            <div className="prd-grid-2">
              <SwitchField
                label="Track Inventory"
                hint="Switch OFF for non-physical items or ON to manage stock levels and warehouses."
                checked={draft.trackInventory}
                onChange={(v) => setField('trackInventory', v)}
              />
              <SwitchField
                label="One IMEI / serial per unit"
                hint="Track unique IMEI or serial numbers per unit on every sale, bill, and adjustment."
                checked={draft.trackImei}
                onChange={(v) => setField('trackImei', v)}
              />
            </div>

            {draft.trackInventory && (
              <div className="prd-grid-3">
                <FormField label="Warehouse">
                  <SearchableSelect
                    value={draft.warehouseId}
                    onChange={(val) => setField('warehouseId', val)}
                    options={warehouses.map((w) => ({ value: w.id, label: w.name }))}
                    placeholder="Type to search warehouse..."
                    onAddNew={() => {
                      setWhForm({ name: '', code: '', notes: '' })
                      setWhModalOpen(true)
                    }}
                    addNewLabel="+ Add New Warehouse"
                  />
                </FormField>

                <FormField label="Location/Rack/Bin">
                  <SearchableSelect
                    value={draft.locationId}
                    onChange={(val) => setField('locationId', val)}
                    options={locations
                      .filter((l) => !draft.warehouseId || l.warehouseId === draft.warehouseId)
                      .map((l) => ({ value: l.id, label: `${l.name} (${l.code})` }))}
                    placeholder="Type to search rack or bin..."
                    onAddNew={() => {
                      setLocForm({
                        name: '',
                        code: '',
                        warehouseId: draft.warehouseId || warehouses[0]?.id || '',
                        description: '',
                      })
                      setLocModalOpen(true)
                    }}
                    addNewLabel="+ Add New Location"
                  />
                </FormField>

                <FormField label={`Opening Stock (${unitFullName})`}>
                  <InputGroup suffix={unitLabel}>
                    <TextInput
                      type="number"
                      value={draft.openingStock}
                      onChange={(e) => {
                        const qty = Number(e.target.value) || 0
                        setDraft((prev) => ({
                          ...prev,
                          openingStock: e.target.value,
                          openingStockValue: Number((qty * (Number(prev.purchasePrice) || 0)).toFixed(2)),
                        }))
                      }}
                      placeholder="0"
                    />
                  </InputGroup>
                </FormField>

                <FormField label="Opening Stock Value" hint="Total value of opening stock inventory">
                  <InputGroup prefix="₹">
                    <TextInput
                      type="number"
                      value={draft.openingStockValue}
                      onChange={(e) => setField('openingStockValue', e.target.value)}
                      placeholder="0.00"
                    />
                  </InputGroup>
                </FormField>

                <FormField label={`Minimum Stock (${unitFullName})`}>
                  <InputGroup suffix={unitLabel}>
                    <TextInput
                      type="number"
                      value={draft.minStock}
                      onChange={(e) => setField('minStock', e.target.value)}
                      placeholder="0"
                    />
                  </InputGroup>
                </FormField>

                <FormField label={`Maximum Stock (${unitFullName})`}>
                  <InputGroup suffix={unitLabel}>
                    <TextInput
                      type="number"
                      value={draft.maxStock}
                      onChange={(e) => setField('maxStock', e.target.value)}
                      placeholder="0"
                    />
                  </InputGroup>
                </FormField>

                <FormField label={`Low Stock Alert at (${unitFullName})`}>
                  <InputGroup suffix={unitLabel}>
                    <TextInput
                      type="number"
                      value={draft.lowStockAlert}
                      onChange={(e) => setField('lowStockAlert', e.target.value)}
                      placeholder="0"
                    />
                  </InputGroup>
                </FormField>
              </div>
            )}

            <div className="prd-footer-actions">
              <button type="button" className="set-btn set-btn-ghost" onClick={goPrev}>
                &lt; Previous
              </button>
              <button type="button" className="set-btn set-btn-ghost" onClick={onCancel}>
                Cancel
              </button>
              <button type="button" className="set-btn set-btn-primary" onClick={goNext}>
                Next &gt;
              </button>
            </div>
          </div>
        )}

        {/* TAB 3 (BUNDLE): BUNDLE COMPONENTS */}
        {activeTab === 'components' && isBundle && (
          <div className="prd-view">
            <h3 className="prd-section-title">Lesson Package (Bookings) — Optional</h3>
            <div className="prd-grid-3">
              <FormField label="Sessions granted">
                <TextInput
                  type="number"
                  value={draft.sessionsGranted}
                  onChange={(e) => setField('sessionsGranted', e.target.value)}
                  placeholder="e.g. 5"
                />
              </FormField>
              <FormField label="Minutes per session">
                <TextInput
                  type="number"
                  value={draft.minutesPerSession}
                  onChange={(e) => setField('minutesPerSession', e.target.value)}
                  placeholder="e.g. 60"
                />
              </FormField>
              <FormField label="Validity (days after purchase)">
                <TextInput
                  type="number"
                  value={draft.validityDays}
                  onChange={(e) => setField('validityDays', e.target.value)}
                  placeholder="Blank = no expiry"
                />
              </FormField>
            </div>

            <div className="prd-header" style={{ paddingBottom: 8 }}>
              <h3 className="prd-section-title">Bundle Components</h3>
              <button
                type="button"
                className="set-btn set-btn-primary"
                onClick={() => setCompModalOpen(true)}
              >
                <PlusIcon size={14} />{' '}
                {draft.components.length === 0 ? '+ Add First Component' : '+ Add Component'}
              </button>
            </div>

            {draft.components.length > 0 && (
              <div className="prd-table-wrap">
                <table className="prd-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Type</th>
                      <th>Unit Cost</th>
                      <th>Quantity</th>
                      <th>Line Cost</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {componentItems.map((c, idx) => (
                      <tr key={c.productId}>
                        <td>{c.item?.name || 'Unknown'}</td>
                        <td>{c.item?.type || '-'}</td>
                        <td>₹{c.unitCost.toFixed(2)}</td>
                        <td>
                          <TextInput
                            type="number"
                            min={1}
                            value={c.quantity}
                            onChange={(e) => {
                              const next = [...draft.components]
                              next[idx] = { ...c, quantity: Math.max(1, Number(e.target.value) || 1) }
                              setField('components', next)
                            }}
                            style={{ width: 90 }}
                          />
                        </td>
                        <td>₹{c.lineCost.toFixed(2)}</td>
                        <td>
                          <IconButton
                            label="Remove component"
                            tone="danger"
                            onClick={() =>
                              setField(
                                'components',
                                draft.components.filter((_, rIdx) => rIdx !== idx),
                              )
                            }
                          >
                            <TrashIcon size={15} />
                          </IconButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 className="prd-section-title">Bundle Pricing</h3>
            <div className="prd-grid-2">
              <FormField label="Purchase Price (Cost)">
                <div className="prd-inline-row">
                  <TextInput readOnly value={`₹${bundleCostSum.toFixed(2)}`} />
                  <button
                    type="button"
                    className="set-btn set-btn-ghost"
                    onClick={() => setShowBreakdown((p) => !p)}
                  >
                    {showBreakdown ? 'Hide Breakdown' : 'View Component Breakdown'}
                  </button>
                </div>
              </FormField>

              <FormField
                label="Sales Price"
                required
                hint={`Markup: ${bundleMarkupPct}% · Margin: ${bundleMarginPct}%`}
              >
                <div className="prd-inline-row">
                  <TextInput
                    type="number"
                    value={draft.sellingPrice}
                    onChange={(e) => setField('sellingPrice', e.target.value)}
                    placeholder="₹ 0"
                  />
                  <button
                    type="button"
                    className="set-btn set-btn-ghost"
                    onClick={() => setField('sellingPrice', suggestedBundlePrice)}
                  >
                    Apply (₹{suggestedBundlePrice.toFixed(2)})
                  </button>
                </div>
              </FormField>
            </div>

            {showBreakdown && componentItems.length > 0 && (
              <div className="prd-preview-box">
                {componentItems.map((c) => (
                  <div key={c.productId}>
                    {c.item?.name} × {c.quantity} = ₹{c.lineCost.toFixed(2)}
                  </div>
                ))}
              </div>
            )}

            <div className="prd-footer-actions">
              <button type="button" className="set-btn set-btn-ghost" onClick={goPrev}>
                &lt; Previous
              </button>
              <button type="button" className="set-btn set-btn-ghost" onClick={onCancel}>
                Cancel
              </button>
              <button type="button" className="set-btn set-btn-primary" onClick={goNext}>
                Next &gt;
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: ADDITIONAL INFO */}
        {activeTab === 'additional' && (
          <div className="prd-view">
            <h3 className="prd-section-title">Online Store Settings</h3>
            <SwitchField
              label="Show in Online Store"
              hint="Display or hide the item in the customer catalog/online store."
              checked={draft.showInOnlineStore}
              onChange={(v) => setField('showInOnlineStore', v)}
            />
            <div className="prd-grid-2">
              <FormField
                label="Minimum quantity in the app"
                hint="Leave empty to follow unit defaults."
              >
                <TextInput
                  type="number"
                  value={draft.minAppQty}
                  onChange={(e) => setField('minAppQty', e.target.value)}
                  placeholder="Optional"
                />
              </FormField>
              <FormField label="Quantity step in the app">
                <TextInput
                  type="number"
                  value={draft.stepAppQty}
                  onChange={(e) => setField('stepAppQty', e.target.value)}
                  placeholder="Optional"
                />
              </FormField>
            </div>

            <div className="prd-footer-actions">
              <button type="button" className="set-btn set-btn-ghost" onClick={goPrev}>
                &lt; Previous
              </button>
              <button type="button" className="set-btn set-btn-ghost" onClick={onCancel}>
                Cancel
              </button>
              <button type="button" className="set-btn set-btn-primary" disabled={submitting} onClick={handleSubmit}>
                {submitting ? 'Saving...' : submitLabel}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick-Add Category Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Add New Category"
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setCatModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={quickSubmitting}
              onClick={async () => {
                setQuickSubmitting(true)
                try {
                  if (!catForm.name.trim()) throw new Error('Category Name is required.')
                  const created = await onAddCategory({
                    name: catForm.name.trim(),
                    description: catForm.description.trim(),
                    parentId: '',
                    displayOrder: 0,
                    active: true,
                  })
                  setField('categoryId', created.id)
                  setCatForm({ name: '', description: '' })
                  setCatModalOpen(false)
                } catch (err) {
                  window.alert(err?.message || 'Failed to create category.')
                } finally {
                  setQuickSubmitting(false)
                }
              }}
            >
              {quickSubmitting ? 'Creating...' : 'Create Category'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <FormField label="Category Name" required>
            <TextInput
              value={catForm.name}
              onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Enter category title"
            />
          </FormField>
          <FormField label="Description">
            <TextArea
              value={catForm.description}
              onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description"
            />
          </FormField>
        </div>
      </Modal>

      {/* Quick-Add Brand Modal */}
      <Modal
        open={brandModalOpen}
        onClose={() => setBrandModalOpen(false)}
        title="Add New Brand"
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setBrandModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={quickSubmitting}
              onClick={async () => {
                setQuickSubmitting(true)
                try {
                  if (!brandForm.name.trim()) throw new Error('Brand Name is required.')
                  const created = await onAddBrand({
                    name: brandForm.name.trim(),
                    description: brandForm.description.trim(),
                    active: true,
                  })
                  setField('brandId', created.id)
                  setBrandForm({ name: '', description: '' })
                  setBrandModalOpen(false)
                } catch (err) {
                  window.alert(err?.message || 'Failed to create brand.')
                } finally {
                  setQuickSubmitting(false)
                }
              }}
            >
              {quickSubmitting ? 'Creating...' : 'Create Brand'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <FormField label="Brand Name" required>
            <TextInput
              value={brandForm.name}
              onChange={(e) => setBrandForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Enter brand title"
            />
          </FormField>
          <FormField label="Description">
            <TextArea
              value={brandForm.description}
              onChange={(e) => setBrandForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description"
            />
          </FormField>
        </div>
      </Modal>

      {/* Quick-Add Unit Modal */}
      <Modal
        open={unitModalOpen}
        onClose={() => setUnitModalOpen(false)}
        title="Add New Unit"
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setUnitModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={quickSubmitting}
              onClick={async () => {
                setQuickSubmitting(true)
                try {
                  if (!unitForm.name.trim() || !unitForm.shortName.trim()) {
                    throw new Error('Unit Name and Short Name are required.')
                  }
                  const created = await onAddUnit({
                    name: unitForm.name.trim(),
                    shortName: unitForm.shortName.trim(),
                    type: draft.type === 'Service' ? 'Service' : 'Product',
                    decimalPlaces: 0,
                    active: true,
                  })
                  setField('unitId', created.id)
                  setUnitForm({ name: '', shortName: '' })
                  setUnitModalOpen(false)
                } catch (err) {
                  window.alert(err?.message || 'Failed to create unit.')
                } finally {
                  setQuickSubmitting(false)
                }
              }}
            >
              {quickSubmitting ? 'Creating...' : 'Create Unit'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <FormField label="Unit Name" required>
            <TextInput
              value={unitForm.name}
              onChange={(e) => setUnitForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Dozen, Kilogram"
            />
          </FormField>
          <FormField label="Short Name" required>
            <TextInput
              value={unitForm.shortName}
              onChange={(e) => setUnitForm((p) => ({ ...p, shortName: e.target.value }))}
              placeholder="e.g. doz, kg"
            />
          </FormField>
        </div>
      </Modal>

      {/* Add New Warehouse Modal (SS3) */}
      <Modal
        open={whModalOpen}
        onClose={() => setWhModalOpen(false)}
        title="Add New Warehouse"
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setWhModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={quickSubmitting}
              onClick={async () => {
                setQuickSubmitting(true)
                try {
                  if (!whForm.name.trim()) throw new Error('Warehouse Name is required.')
                  const created = await onAddWarehouse({
                    name: whForm.name.trim(),
                    code: whForm.code.trim() || `WH-${String(warehouses.length + 1).padStart(3, '0')}`,
                    type: 'Main Warehouse',
                    notes: whForm.notes.trim(),
                    active: true,
                    isPrimary: warehouses.length === 0,
                  })
                  setField('warehouseId', created.id)
                  setWhModalOpen(false)
                } catch (err) {
                  window.alert(err?.message || 'Failed to create warehouse.')
                } finally {
                  setQuickSubmitting(false)
                }
              }}
            >
              {quickSubmitting ? 'Creating...' : 'Create Warehouse'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <FormField label="Warehouse Name" required>
            <TextInput
              value={whForm.name}
              onChange={(e) => setWhForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Enter warehouse name"
            />
          </FormField>
          <FormField label="Warehouse Code">
            <TextInput
              value={whForm.code}
              onChange={(e) => setWhForm((p) => ({ ...p, code: e.target.value }))}
              placeholder="WH-001"
            />
          </FormField>
          <FormField label="Description">
            <TextArea
              value={whForm.notes}
              onChange={(e) => setWhForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Optional description"
            />
          </FormField>
        </div>
      </Modal>

      {/* Add New Location Modal (SS4) */}
      <Modal
        open={locModalOpen}
        onClose={() => setLocModalOpen(false)}
        title="Add New Location"
        footer={
          <>
            <button type="button" className="set-btn set-btn-ghost" onClick={() => setLocModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              disabled={quickSubmitting}
              onClick={async () => {
                setQuickSubmitting(true)
                try {
                  if (!locForm.name.trim()) throw new Error('Location Name is required.')
                  if (!locForm.warehouseId) throw new Error('Warehouse is required.')
                  const created = await onAddLocation({
                    warehouseId: locForm.warehouseId,
                    name: locForm.name.trim(),
                    code: locForm.code.trim() || `LOC-${String(locations.length + 1).padStart(3, '0')}`,
                    type: 'Rack',
                    temperatureZone: 'Ambient (Normal)',
                    description: locForm.description.trim(),
                    active: true,
                  })
                  setField('locationId', created.id)
                  setLocModalOpen(false)
                } catch (err) {
                  window.alert(err?.message || 'Failed to create location.')
                } finally {
                  setQuickSubmitting(false)
                }
              }}
            >
              {quickSubmitting ? 'Creating...' : 'Create Location'}
            </button>
          </>
        }
      >
        <div className="prd-view">
          <FormField label="Location Name" required>
            <TextInput
              value={locForm.name}
              onChange={(e) => setLocForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Rack A1"
            />
          </FormField>
          <FormField label="Location Code">
            <TextInput
              value={locForm.code}
              onChange={(e) => setLocForm((p) => ({ ...p, code: e.target.value }))}
              placeholder="LOC-001"
            />
          </FormField>
          <FormField label="Warehouse" required>
            <SelectInput
              value={locForm.warehouseId}
              onChange={(e) => setLocForm((p) => ({ ...p, warehouseId: e.target.value }))}
              placeholder="Select warehouse"
              options={warehouses.map((w) => ({ value: w.id, label: w.name }))}
            />
          </FormField>
          <FormField label="Description">
            <TextArea
              value={locForm.description}
              onChange={(e) => setLocForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description"
            />
          </FormField>
        </div>
      </Modal>

      {/* Add Component Modal (Bundle) */}
      <Modal
        open={compModalOpen}
        onClose={() => setCompModalOpen(false)}
        title="Add Bundle Component"
        footer={
          <button type="button" className="set-btn set-btn-ghost" onClick={() => setCompModalOpen(false)}>
            Done
          </button>
        }
      >
        <div className="prd-view">
          <div className="prd-toolbar">
            <div className="prd-segmented">
              {['All', 'Products', 'Services'].map((f) => (
                <button
                  key={f}
                  type="button"
                  className={compFilter === f ? 'is-active' : ''}
                  onClick={() => setCompFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <SearchInput
              value={compSearch}
              onChange={setCompSearch}
              placeholder="Search by name or SKU..."
              className="prd-toolbar-grow"
            />
          </div>

          <div className="prd-table-wrap">
            <table className="prd-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Type</th>
                  <th>Price</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredModalProducts.map((item) => {
                  const alreadyAdded = draft.components.some((c) => c.productId === item.id)
                  return (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>{item.sku || '-'}</td>
                      <td>{item.type}</td>
                      <td>₹{Number(item.sellingPrice || 0).toFixed(2)}</td>
                      <td>
                        <button
                          type="button"
                          className="set-btn set-btn-ghost"
                          onClick={() => {
                            if (alreadyAdded) {
                              setField(
                                'components',
                                draft.components.map((c) =>
                                  c.productId === item.id ? { ...c, quantity: c.quantity + 1 } : c,
                                ),
                              )
                            } else {
                              setField('components', [
                                ...draft.components,
                                { productId: item.id, quantity: 1 },
                              ])
                            }
                            toast?.(`Added ${item.name}`)
                          }}
                        >
                          <PlusIcon size={14} /> +
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
    </div>
  )
}
