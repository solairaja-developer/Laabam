import { useMemo, useState } from 'react'
import {
  Badge,
  Card,
  Checkbox,
  EmptyState,
  Field,
  Grid,
  GripIcon,
  IconButton,
  Modal,
  SearchInput,
  SelectInput,
  SetPage,
  Tabs,
  TextArea,
  TextInput,
  Toggle,
  UpIcon,
  DownIcon,
  TrashIcon,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import { EditIcon, PlusIcon, SearchIcon } from '../icons.jsx'

/* ============================================================
   II.A Tags
   ============================================================ */

const TAG_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899']

const EMPTY_TAG = { name: '', color: TAG_COLORS[6], description: '' }

export function TagsSettings() {
  const { toast } = useSettingsCtx()
  const [tags, setTags] = useSetting('tags', [])
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_TAG)
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return tags
    return tags.filter((tag) => `${tag.name} ${tag.description || ''}`.toLowerCase().includes(q))
  }, [tags, search])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_TAG)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (tag) => {
    setEditingId(tag.id)
    setForm({ name: tag.name, color: tag.color || TAG_COLORS[6], description: tag.description || '' })
    setError('')
    setModalOpen(true)
  }

  const submit = () => {
    const name = form.name.trim()
    if (!name) {
      setError('Tag name is required')
      return
    }
    if (tags.some((tag) => tag.id !== editingId && tag.name.toLowerCase() === name.toLowerCase())) {
      setError('A tag with this name already exists')
      return
    }
    if (editingId) {
      setTags(tags.map((tag) => (tag.id === editingId ? { ...tag, ...form, name } : tag)))
      toast?.(`${name} updated`)
    } else {
      setTags([...tags, { ...form, name, id: uid('tag'), usage: 0, createdAt: new Date().toISOString() }])
      toast?.(`${name} created`)
    }
    setModalOpen(false)
  }

  const remove = (id) => {
    setTags(tags.filter((tag) => tag.id !== id))
    toast?.('Tag deleted')
  }

  return (
    <SetPage
      title="Tags"
      subtitle="Colour-code customers, invoices and products so your team can spot what matters at a glance."
      actions={
        <button type="button" className="set-btn is-primary" onClick={openCreate}>
          <PlusIcon size={15} /> Add Tag
        </button>
      }
    >
      <div className="set-toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search tags..." />
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<SearchIcon size={22} />}
            title={tags.length === 0 ? 'No tags yet' : 'No tags found'}
            text={tags.length === 0 ? 'Create your first tag to label records across the workspace.' : 'Try a different search word.'}
            action={
              tags.length === 0 ? (
                <button type="button" className="set-btn is-primary" onClick={openCreate}>
                  <PlusIcon size={15} /> Add Tag
                </button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="set-tag-grid">
          {filtered.map((tag) => (
            <div key={tag.id} className="set-tag-card">
              <div className="set-tag-top">
                <span className="set-tag-dot" style={{ background: tag.color }} />
                <strong>{tag.name}</strong>
                <div className="set-row-actions">
                  <IconButton label={`Edit ${tag.name}`} onClick={() => openEdit(tag)}>
                    <EditIcon size={15} />
                  </IconButton>
                  <IconButton label={`Delete ${tag.name}`} tone="danger" onClick={() => remove(tag.id)}>
                    <TrashIcon size={15} />
                  </IconButton>
                </div>
              </div>
              {tag.description && <p>{tag.description}</p>}
              <span className="set-tag-usage">
                {tag.usage || 0} record{tag.usage === 1 ? '' : 's'} tagged
              </span>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Tag' : 'Create Tag'}
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={submit}>
              {editingId ? 'Save Changes' : 'Create'}
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Field label="Name" required error={error}>
            <TextInput
              value={form.name}
              placeholder="e.g. Priority Customer"
              onChange={(event) => {
                setForm((prev) => ({ ...prev, name: event.target.value }))
                setError('')
              }}
            />
          </Field>
          <div className="set-field">
            <span className="set-label">Color</span>
            <div className="set-swatch-row">
              <label className="set-swatch-custom" title="Custom colour">
                <input type="color" value={form.color} onChange={(event) => setForm((prev) => ({ ...prev, color: event.target.value }))} />
                <span style={{ background: form.color }} />
                <small>Custom</small>
              </label>
              {TAG_COLORS.map((color) => (
                <label key={color} className={`set-swatch ${form.color.toLowerCase() === color ? 'is-selected' : ''}`} title={color}>
                  <input
                    type="radio"
                    name="tag-color"
                    value={color}
                    checked={form.color.toLowerCase() === color}
                    onChange={() => setForm((prev) => ({ ...prev, color }))}
                  />
                  <span style={{ background: color }} />
                </label>
              ))}
            </div>
          </div>
          <Field label="Description">
            <TextArea
              rows={3}
              value={form.description}
              placeholder="What is this tag used for?"
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          </Field>
        </div>
      </Modal>
    </SetPage>
  )
}

/* ============================================================
   II.B Custom Tags (Custom Fields)
   ============================================================ */

const ENTITY_TABS = [
  { id: 'products', label: 'Products' },
  { id: 'customers', label: 'Customers' },
  { id: 'employees', label: 'Employees' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'company', label: 'Company' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'leads', label: 'Leads' },
]

const FIELD_TYPES = ['Text', 'Number', 'Date', 'Dropdown', 'Checkbox', 'Email', 'Phone', 'Textarea']

const CUSTOM_FIELD_SEED = {
  products: [
    {
      id: 'cf-warranty',
      label: 'Warranty Period',
      key: 'warranty_period',
      type: 'Text',
      description: 'Warranty offered on the product, e.g. 1 year',
      options: '',
      required: false,
      unique: false,
      showInList: true,
      staffEditable: false,
      active: true,
    },
  ],
  customers: [],
  employees: [
    {
      id: 'cf-emp-code',
      label: 'Employee Code',
      key: 'employee_code',
      type: 'Text',
      description: 'Internal staff number',
      options: '',
      required: true,
      unique: true,
      showInList: true,
      staffEditable: false,
      active: true,
    },
  ],
  vendors: [],
  company: [],
  bookings: [],
  contacts: [],
  leads: [],
}

const EMPTY_FIELD = {
  label: '',
  type: 'Text',
  description: '',
  options: '',
  required: false,
  unique: false,
  showInList: true,
  staffEditable: false,
}

function toKey(label) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

export function CustomTagsSettings() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('customFields', CUSTOM_FIELD_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [fields, setFields] = useState(() => ({ ...CUSTOM_FIELD_SEED, ...saved }))
  const [tab, setTab] = useState('employees')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FIELD)
  const [error, setError] = useState('')
  const [dragIndex, setDragIndex] = useState(null)
  const [overIndex, setOverIndex] = useState(null)

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setFields({ ...CUSTOM_FIELD_SEED, ...saved })
  }

  const persist = (next) => {
    setFields(next)
    setSaved(next)
  }

  const list = fields[tab] || []

  const commit = (nextList) => persist({ ...fields, [tab]: nextList })

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FIELD)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (field) => {
    setEditingId(field.id)
    setForm({
      label: field.label,
      type: field.type,
      description: field.description || '',
      options: field.options || '',
      required: !!field.required,
      unique: !!field.unique,
      showInList: !!field.showInList,
      staffEditable: !!field.staffEditable,
    })
    setError('')
    setModalOpen(true)
  }

  const submit = () => {
    const label = form.label.trim()
    if (!label) {
      setError('Field label is required')
      return
    }
    const key = toKey(label)
    if (list.some((field) => field.id !== editingId && field.key === key)) {
      setError('A field with this label already exists for this module')
      return
    }
    if (editingId) {
      commit(list.map((field) => (field.id === editingId ? { ...field, ...form, label, key: field.key } : field)))
      toast?.(`${label} updated`)
    } else {
      commit([
        ...list,
        {
          ...form,
          label,
          key,
          id: uid('cf'),
          active: true,
          order: list.length,
        },
      ])
      toast?.(`${label} field created`)
    }
    setModalOpen(false)
  }

  const move = (index, direction) => {
    const target = index + direction
    if (target < 0 || target >= list.length) return
    const next = [...list]
    ;[next[index], next[target]] = [next[target], next[index]]
    commit(next)
  }

  const reorder = (from, to) => {
    if (from === null || to === null || from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return
    const next = [...list]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    commit(next)
  }

  const endDrag = () => {
    setDragIndex(null)
    setOverIndex(null)
  }

  const toggleActive = (id, value) => {
    commit(list.map((field) => (field.id === id ? { ...field, active: value } : field)))
  }

  const remove = (id) => {
    commit(list.filter((field) => field.id !== id))
    toast?.('Custom field deleted')
  }

  return (
    <SetPage
      title="Custom Tags"
      subtitle="Add your own fields to products, customers, employees and other records."
      actions={
        <button type="button" className="set-btn is-primary" onClick={openCreate}>
          <PlusIcon size={15} /> Add Custom Field
        </button>
      }
    >
      <div className="set-entity-tabs">
        <Tabs
          tabs={ENTITY_TABS.map((item) => ({
            id: item.id,
            label: item.label,
            badge: (fields[item.id] || []).length > 0 ? (fields[item.id] || []).length : undefined,
          }))}
          active={tab}
          onChange={setTab}
        />
      </div>

      <Card pad={false}>
        {list.length === 0 ? (
          <EmptyState
            icon={<PlusIcon size={22} />}
            title={`No custom fields for ${ENTITY_TABS.find((item) => item.id === tab)?.label}`}
            text="Add a field to capture extra information on this record."
            action={
              <button type="button" className="set-btn is-primary" onClick={openCreate}>
                <PlusIcon size={15} /> Add Custom Field
              </button>
            }
          />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Reorder</th>
                  <th>Field Label</th>
                  <th>Field Type</th>
                  <th>Options</th>
                  <th>Status</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((field, index) => (
                  <tr
                    key={field.id}
                    className={`${dragIndex === index ? 'is-dragging' : ''} ${overIndex === index && dragIndex !== index ? 'is-drag-over' : ''}`}
                    onDragOver={(event) => {
                      if (dragIndex === null) return
                      event.preventDefault()
                      event.dataTransfer.dropEffect = 'move'
                      if (overIndex !== index) setOverIndex(index)
                    }}
                    onDrop={(event) => {
                      event.preventDefault()
                      const from = dragIndex ?? Number(event.dataTransfer.getData('text/plain'))
                      if (!Number.isNaN(from)) reorder(from, index)
                      endDrag()
                    }}
                  >
                    <td>
                      <div className="set-reorder">
                        <span
                          className="set-grip"
                          title="Drag to reorder"
                          draggable
                          onDragStart={(event) => {
                            setDragIndex(index)
                            event.dataTransfer.effectAllowed = 'move'
                            event.dataTransfer.setData('text/plain', String(index))
                          }}
                          onDragEnd={endDrag}
                        >
                          <GripIcon size={16} />
                        </span>
                        <IconButton label="Move up" onClick={() => move(index, -1)} disabled={index === 0}>
                          <UpIcon size={14} />
                        </IconButton>
                        <IconButton label="Move down" onClick={() => move(index, 1)} disabled={index === list.length - 1}>
                          <DownIcon size={14} />
                        </IconButton>
                      </div>
                    </td>
                    <td>
                      <div className="set-cell-main">
                        {field.label}
                        {field.required && <Badge tone="amber">Required</Badge>}
                      </div>
                      <div className="set-cell-sub is-mono">{field.key}</div>
                    </td>
                    <td>
                      <Badge tone="cyan">{field.type}</Badge>
                    </td>
                    <td>
                      {field.type === 'Dropdown' && field.options ? (
                        <div className="set-chip-row">
                          {field.options.split(',').map((opt) => opt.trim()).filter(Boolean).map((opt) => (
                            <span key={opt} className="set-chip">
                              {opt}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="set-dash">—</span>
                      )}
                    </td>
                    <td>
                      <Badge tone={field.active ? 'green' : 'neutral'}>{field.active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <IconButton label={`Edit ${field.label}`} onClick={() => openEdit(field)}>
                          <EditIcon size={15} />
                        </IconButton>
                        <Toggle checked={field.active} onChange={(value) => toggleActive(field.id, value)} label={`Toggle ${field.label}`} />
                        <IconButton label={`Delete ${field.label}`} tone="danger" onClick={() => remove(field.id)}>
                          <TrashIcon size={15} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Custom Field' : 'Create Custom Field'}
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={submit} disabled={!form.label.trim()}>
              {editingId ? 'Save Changes' : 'Create Field'}
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Field label="Field Label" required error={error}>
            <TextInput
              value={form.label}
              placeholder="e.g. GST Exempt"
              onChange={(event) => {
                setForm((prev) => ({ ...prev, label: event.target.value }))
                setError('')
              }}
            />
          </Field>
          <Field label="Field Type" required>
            <SelectInput value={form.type} options={FIELD_TYPES} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))} />
          </Field>
          {form.type === 'Dropdown' && (
            <Field label="Options" hint="Separate each option with a comma.">
              <TextInput
                value={form.options}
                placeholder="e.g. Small, Medium, Large"
                onChange={(event) => setForm((prev) => ({ ...prev, options: event.target.value }))}
              />
            </Field>
          )}
          <Field label="Description (Optional)">
            <TextArea
              rows={2}
              value={form.description}
              placeholder="Helper text shown under this field"
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          </Field>
          <Grid cols={2}>
            <Checkbox checked={form.required} onChange={(value) => setForm((prev) => ({ ...prev, required: value }))} label="Required Field" />
            <Checkbox checked={form.unique} onChange={(value) => setForm((prev) => ({ ...prev, unique: value }))} label="Unique Values" />
            <Checkbox checked={form.showInList} onChange={(value) => setForm((prev) => ({ ...prev, showInList: value }))} label="Show in List" />
            <Checkbox checked={form.staffEditable} onChange={(value) => setForm((prev) => ({ ...prev, staffEditable: value }))} label="Staff can edit their own" />
          </Grid>
        </div>
      </Modal>
    </SetPage>
  )
}
