import { useMemo, useState } from 'react'
import { INDIAN_STATES } from './data.js'
import {
  FormField,
  Modal,
  PageHeader,
  SelectInput,
  StatusPill,
  TextInput,
  useAsyncSubmit,
} from './ui.jsx'
import {
  Checkbox,
  IconButton,
  PencilIcon,
  SearchInput,
  StatCard,
  StatGrid,
  TextArea,
  TrashIcon,
} from '../settings/ui.jsx'
import { PlusIcon } from '../icons.jsx'

/* ============================================================
   1. Products & Services Listing
   ============================================================ */

export function ProductsListView({
  products,
  categories,
  units,
  onNavigate,
  onEdit,
  onDelete,
}) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      if (typeFilter !== 'All' && p.type !== typeFilter) return false
      if (categoryFilter && p.categoryId !== categoryFilter) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q)
      )
    })
  }, [products, search, typeFilter, categoryFilter])

  const counts = useMemo(
    () => ({
      total: products.length,
      product: products.filter((p) => p.type === 'Product').length,
      service: products.filter((p) => p.type === 'Service').length,
      bundle: products.filter((p) => p.type === 'Bundle').length,
    }),
    [products],
  )

  return (
    <div className="prd-view">
      <PageHeader
        title="Products & Services"
        subtitle="Manage your catalogue of products, services, and bundles."
        actions={
          <>
            <button
              type="button"
              className="set-btn set-btn-ghost"
              onClick={() => onNavigate('add-bundle')}
            >
              + Add Bundle
            </button>
            <button
              type="button"
              className="set-btn set-btn-primary"
              onClick={() => onNavigate('add-product')}
            >
              <PlusIcon size={15} /> + Add Product
            </button>
          </>
        }
      />

      <StatGrid cols={4}>
        <StatCard label="Total Items" value={counts.total} />
        <StatCard label="Products" value={counts.product} />
        <StatCard label="Services" value={counts.service} />
        <StatCard label="Bundles" value={counts.bundle} />
      </StatGrid>

      <div className="prd-card">
        <div className="prd-toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, SKU, or barcode..."
            className="prd-toolbar-grow"
          />
          <div className="prd-segmented">
            {['All', 'Product', 'Service', 'Bundle'].map((t) => (
              <button
                key={t}
                type="button"
                className={typeFilter === t ? 'is-active' : ''}
                onClick={() => setTypeFilter(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <SelectInput
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            placeholder="All categories"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            style={{ width: 200 }}
          />
        </div>

        <div className="prd-table-wrap">
          <table className="prd-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Type</th>
                <th>SKU / Barcode</th>
                <th>Category</th>
                <th>Selling Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="prd-muted">
                    No items match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const cat = categories.find((c) => c.id === item.categoryId)
                  const unit = units.find((u) => u.id === item.unitId)
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.name}</strong>
                      </td>
                      <td>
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
                      </td>
                      <td>
                        <div>{item.sku || '-'}</div>
                        <small className="prd-muted">{item.barcode}</small>
                      </td>
                      <td>{cat?.name || '-'}</td>
                      <td>₹{Number(item.sellingPrice || 0).toFixed(2)}</td>
                      <td>
                        {item.type === 'Product' && item.trackInventory
                          ? `${item.currentStock ?? 0} ${unit?.shortName || ''}`
                          : '-'}
                      </td>
                      <td>
                        <StatusPill active={item.active} />
                      </td>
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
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
              {filtered.map((c) => {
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
              {filtered.map((b) => (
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
              {filtered.map((u) => (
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
              {filtered.map((m) => (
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
              {filtered.map((a) => (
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
