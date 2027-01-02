import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Badge,
  Card,
  EmptyState,
  Modal,
  SearchInput,
  StatCard,
  StatGrid,
} from '../settings/ui.jsx'
import {
  AlertCircleIcon,
  CheckCircleIcon,
  EditIcon,
  FileTextIcon,
  LeftIcon,
  PlayCircleIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  XIcon,
} from '../icons.jsx'

/* ------------------------------------------------------------------ */
/* Tutorial guide (Watch Tutorial)                                    */
/* ------------------------------------------------------------------ */

const TUTORIAL_GUIDES = {
  statutory: {
    title: 'Statutory Payments Guide',
    steps: [
      'Review ESI, PF, TDS and PT pending balances at the top of the page.',
      'Use Show Filters to narrow dues by month, type or status.',
      'Click Pay on a pending month row to record the government challan payment.',
      'Recorded payments appear in Payment History with challan number and status.',
    ],
  },
  pfreturns: {
    title: 'PF & ESIC Returns Guide',
    steps: [
      'Select the payroll month and year for the return period.',
      'Check the A/C 01 employee, A/C 01 employer and A/C 10 pension totals.',
      'Download the EPFO-compatible ECR .txt file for filing.',
      'Export the combined PF and ESIC breakdown as an Excel .xlsx workbook.',
    ],
  },
  attendance: {
    title: 'Attendance Overview Guide',
    steps: [
      'Switch between Weekly and Monthly views and move across dates with the arrows.',
      'Use Filters to narrow the grid by department, shift or status.',
      'Click any day cell (MON–SUN) to view or update status and check-in/out times.',
      'Use Bulk Mark for fast batch entry and Import to upload attendance CSV files.',
    ],
  },
  biometric: {
    title: 'Biometric Devices Guide',
    steps: [
      'Click + Add Device to register a scanner with IP, port and sync options.',
      'Use Test Connection to verify the device is reachable from the server.',
      'Use Sync Attendance Logs to pull the latest punches.',
      'Map employee users individually or use Bulk User Sync for all employees.',
    ],
  },
  kanban: {
    title: 'Recruitment Kanban Guide',
    steps: [
      'Filter the board by Job Opening or view All Job Openings.',
      'Drag application cards across stages as candidates progress.',
      'Cards show Applicant Name, Application #, Job Title and Source.',
      'Switch to List View to see every application in a table.',
    ],
  },
  stages: {
    title: 'Recruitment Stages Guide',
    steps: [
      'System stages New, Hired and Rejected are locked for consistency.',
      'Use + Add Stage to create custom stages with a name and colour.',
      'Use the up and down arrows to reorder the hiring pipeline.',
      'Edit or delete custom stages at any time.',
    ],
  },
  calendar: {
    title: 'Interview Calendar Guide',
    steps: [
      'Switch between Month, Week and Day views.',
      'Use Previous, Next and Today to navigate the schedule.',
      'Interview blocks are colour-coded by status.',
      'Click a block to view or update the interview details.',
    ],
  },
  runpayroll: {
    title: 'Run Payroll Guide',
    steps: [
      'Choose the payroll period start, period end and payment date.',
      'Filter by department and select employees (or Select All).',
      'Draft slips already generated for the period can be regenerated; paid slips are untouched.',
      'Click Generate Salary Slips to create the payroll for the selected employees.',
    ],
  },
}

export function WatchTutorial({ topic = 'attendance' }) {
  const [open, setOpen] = useState(false)
  const guide = TUTORIAL_GUIDES[topic] || TUTORIAL_GUIDES.attendance
  return (
    <>
      <button
        type="button"
        className="set-btn is-soft is-sm pay-tutorial-btn"
        onClick={() => setOpen(true)}
      >
        <PlayCircleIcon size={15} /> Watch Tutorial
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={guide.title}
        subtitle="Quick walkthrough"
        size="md"
        className="pay-modal"
        footer={
          <button type="button" className="set-btn is-primary" onClick={() => setOpen(false)}>
            Got it
          </button>
        }
      >
        <ol className="pay-tutorial-steps">
          {guide.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </Modal>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Headers, cards and footers                                         */
/* ------------------------------------------------------------------ */

export function PayFormHeader({ title, subtitle, number, badge, backLabel, onBack, actions }) {
  return (
    <header className="set-page-head pur-page-head pay-form-header">
      <div className="set-page-title">
        <div className="pur-title-line">
          <h2>{title}</h2>
          {number && <span className="set-badge is-cyan">{number}</span>}
          {badge && <span className="set-badge is-blue">{badge}</span>}
        </div>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="set-page-actions pur-header-actions">
        {actions}
        {onBack && (
          <button
            type="button"
            className="set-btn is-ghost is-sm pay-back-btn"
            onClick={onBack}
          >
            <LeftIcon size={15} /> {backLabel || 'Back to List'}
          </button>
        )}
      </div>
    </header>
  )
}

export function PaySection({ title, subtitle, children, actions, className = '' }) {
  return (
    <Card title={title} subtitle={subtitle} actions={actions} className={`pay-section ${className}`}>
      {children}
    </Card>
  )
}

export function FormActions({ summary, onCancel, cancelLabel = 'Cancel', onSubmit, submitLabel = 'Save', saving = false, submitDisabled = false, extra }) {
  return (
    <div className="pay-form-footer" role="contentinfo">
      <div className="pay-form-footer-summary">{summary}</div>
      <div className="pay-form-footer-actions">
        {extra}
        <button type="button" className="set-btn is-ghost" onClick={onCancel} disabled={saving}>
          {cancelLabel}
        </button>
        {onSubmit && (
          <button
            type="button"
            className="set-btn is-primary"
            onClick={onSubmit}
            disabled={saving || submitDisabled}
          >
            {saving ? 'Saving...' : submitLabel}
          </button>
        )}
      </div>
    </div>
  )
}

export function BackButton({ label, onClick }) {
  return (
    <button type="button" className="set-btn is-ghost is-sm pay-back-btn" onClick={onClick}>
      <LeftIcon size={15} /> {label}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Generic list page                                                  */
/* ------------------------------------------------------------------ */

function valueOf(row, key) {
  if (typeof key === 'function') return key(row)
  if (Array.isArray(key)) {
    let value = row
    for (const segment of key) value = value?.[segment]
    return value
  }
  return row?.[key]
}

export function PayListPage({
  title,
  subtitle,
  newLabel,
  onNew,
  headerActions,
  stats = [],
  records = [],
  columns = [],
  searchKeys = [],
  searchPlaceholder = 'Search...',
  filters = [],
  onEdit,
  onDelete,
  deleteConfirm = 'Delete this record?',
  editLabel = 'Edit',
  deleteLabel = 'Delete',
  extraActions,
  emptyTitle = 'No records yet',
  emptyText = 'Create your first record to get started.',
  afterTable,
  rowKey = (row) => row.id,
}) {
  const [query, setQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [filterValues, setFilterValues] = useState({})

  const normFilters = useMemo(
    () => (filters || []).map((f) => ({ ...f, id: f.id || f.key })),
    [filters],
  )
  const activeFilters = normFilters.filter((f) => filterValues[f.id]).length

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return records.filter((row) => {
      if (q) {
        const hay = searchKeys
          .map((key) => valueOf(row, key))
          .filter((v) => v !== null && v !== undefined)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      for (const f of normFilters) {
        const wanted = filterValues[f.id]
        if (!wanted) continue
        const actual = f.getValue ? f.getValue(row) : valueOf(row, f.key)
        if (String(actual ?? '') !== String(wanted)) return false
      }
      return true
    })
  }, [records, query, searchKeys, normFilters, filterValues])

  const hasActions = Boolean(onEdit || onDelete || extraActions)

  return (
    <div className="set-page pur-view pay-list-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>{title}</h2>
          </div>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="set-page-actions pur-header-actions">
          {headerActions}
          {onNew && (
            <button type="button" className="set-btn is-primary" onClick={onNew}>
              <PlusIcon size={15} /> {newLabel || 'New'}
            </button>
          )}
        </div>
      </header>

      {stats.length > 0 && (
        <StatGrid cols={stats.length <= 3 ? 3 : 4}>
          {stats.map((stat) => (
            <StatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              hint={stat.hint}
              tone={stat.tone}
              icon={stat.icon}
            />
          ))}
        </StatGrid>
      )}

      <div className="set-card pur-list-toolbar-card">
        <div className="set-card-body">
          <div className="pur-list-toolbar">
            <div className="pur-list-search">
              <SearchInput value={query} onChange={setQuery} placeholder={searchPlaceholder} />
            </div>
            <div className="pur-list-toolbar-right">
              {normFilters.length > 0 && (
                <button
                  type="button"
                  className={`set-btn is-soft is-sm${showFilters ? ' is-active' : ''}`}
                  onClick={() => setShowFilters((prev) => !prev)}
                  aria-expanded={showFilters}
                >
                  {showFilters ? 'Hide Filters' : 'Show Filters'}
                  {activeFilters > 0 && <span className="pur-filter-count">{activeFilters}</span>}
                </button>
              )}
            </div>
          </div>
          {showFilters && normFilters.length > 0 && (
            <div className="pur-filter-panel">
              {normFilters.map((f) => (
                <label className="pur-filter-field" key={f.id}>
                  <span>{f.label}</span>
                  <select
                    className="set-input set-select"
                    value={filterValues[f.id] || ''}
                    onChange={(e) =>
                      setFilterValues((prev) => ({ ...prev, [f.id]: e.target.value }))
                    }
                  >
                    <option value="">All</option>
                    {(f.options || []).map((opt) => {
                      const value = typeof opt === 'string' ? opt : opt.value
                      const label = typeof opt === 'string' ? opt : opt.label
                      return (
                        <option key={String(value)} value={String(value)}>
                          {label}
                        </option>
                      )
                    })}
                  </select>
                </label>
              ))}
              <button
                type="button"
                className="set-btn is-ghost is-sm"
                onClick={() => setFilterValues({})}
                disabled={activeFilters === 0}
              >
                Clear Filters
              </button>
            </div>
          )}
          <div className="pur-list-meta">
            Showing <strong>{filtered.length}</strong> of <strong>{records.length}</strong>{' '}
            {records.length === 1 ? 'record' : 'records'}
          </div>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="set-card pur-list-empty-card">
          <div className="set-card-body">
            <EmptyState
              icon={<span className="pur-empty-icon"><FileTextIcon size={24} /></span>}
              title={emptyTitle}
              text={emptyText}
              action={
                onNew ? (
                  <button type="button" className="set-btn is-primary" onClick={onNew}>
                    <PlusIcon size={15} /> {newLabel || 'New'}
                  </button>
                ) : null
              }
            />
          </div>
        </div>
      ) : (
        <div className="set-card pur-list-table-card">
          <div className="set-card-body is-flush">
            <div className="pur-table-wrap">
              <table className="pur-table pay-table">
                <thead>
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        style={col.width ? { width: col.width } : undefined}
                        className={col.align === 'right' ? 'is-right' : ''}
                      >
                        {col.label}
                      </th>
                    ))}
                    {hasActions && <th className="is-right pay-actions-col">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={columns.length + (hasActions ? 1 : 0)} className="pur-table-empty">
                        No matching records found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((row) => (
                      <tr key={rowKey(row)}>
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={col.align === 'right' ? 'is-right' : ''}
                          >
                            {col.render ? col.render(row) : (valueOf(row, col.key) ?? '—') || '—'}
                          </td>
                        ))}
                        {hasActions && (
                          <td className="is-right">
                            <div className="pur-list-actions pay-row-actions">
                              {extraActions?.(row)}
                              {onEdit && (
                                <button
                                  type="button"
                                  className="set-btn is-ghost is-sm pur-row-btn"
                                  onClick={() => onEdit(row)}
                                  aria-label={`${editLabel} ${row.employeeCode || row.name || row.docNumber || row.id}`}
                                  title={editLabel}
                                >
                                  <EditIcon size={14} />
                                  <span className="pur-row-btn-label">{editLabel}</span>
                                </button>
                              )}
                              {onDelete && (
                                <button
                                  type="button"
                                  className="set-btn is-ghost is-danger is-sm pur-row-btn"
                                  onClick={async () => {
                                    if (!window.confirm(deleteConfirm)) return
                                    await onDelete(row)
                                  }}
                                  aria-label={`${deleteLabel} ${row.employeeCode || row.name || row.docNumber || row.id}`}
                                  title={deleteLabel}
                                >
                                  <TrashIcon size={14} />
                                  <span className="pur-row-btn-label">{deleteLabel}</span>
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {afterTable}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Modal form shell                                                   */
/* ------------------------------------------------------------------ */

export function PayModal({ open, onClose, title, subtitle, size = 'md', onSave, saveLabel = 'Save', saving, children, footerLeft, saveDisabled, cancelLabel = 'Cancel' }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size={size}
      className="pay-modal"
      footer={
        <div className="pay-modal-footer">
          <div className="pay-modal-footer-left">{footerLeft}</div>
          <div className="pay-modal-footer-right">
            <button type="button" className="set-btn is-ghost" onClick={onClose} disabled={saving}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className="set-btn is-primary"
              onClick={onSave}
              disabled={saving || saveDisabled}
            >
              {saving ? 'Saving...' : saveLabel}
            </button>
          </div>
        </div>
      }
    >
      {children}
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Tags input                                                         */
/* ------------------------------------------------------------------ */

export function TagInput({ value = [], onChange, placeholder = 'Type a skill and press Enter' }) {
  const [text, setText] = useState('')
  const add = () => {
    const tag = text.trim()
    if (!tag) return
    if (!value.some((v) => String(v).toLowerCase() === tag.toLowerCase())) {
      onChange([...value, tag])
    }
    setText('')
  }
  return (
    <div className="pay-tags-box">
      <div className="pay-tags-list">
        {value.map((tag) => (
          <span className="pay-tag" key={tag}>
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => onChange(value.filter((v) => v !== tag))}
            >
              <XIcon size={11} />
            </button>
          </span>
        ))}
      </div>
      <div className="pay-tags-entry">
        <input
          type="text"
          className="set-input"
          value={text}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
        />
        <button type="button" className="set-btn is-soft is-sm" onClick={add}>
          <PlusIcon size={13} /> Add
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Lightweight rich text editor                                       */
/* ------------------------------------------------------------------ */

export function RichTextEditor({ value = '', onChange, placeholder = '', ariaLabel = 'Rich text editor' }) {
  const ref = useRef(null)
  const lastValue = useRef(value)

  useEffect(() => {
    if (!ref.current) return
    if (value !== lastValue.current) {
      if (ref.current.innerHTML !== (value || '')) ref.current.innerHTML = value || ''
      lastValue.current = value
    }
  }, [value])

  const exec = (command, arg) => {
    ref.current?.focus()
    try {
      document.execCommand(command, false, arg)
    } catch {
      // Formatting command unavailable in this browser.
    }
    onChange(ref.current?.innerHTML || '')
  }

  return (
    <div className="pay-rte">
      <div className="pay-rte-toolbar" role="toolbar" aria-label={`${ariaLabel} formatting`}>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('bold')} title="Bold"><strong>B</strong></button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('italic')} title="Italic"><em>I</em></button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('underline')} title="Underline"><u>U</u></button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertUnorderedList')} title="Bulleted list">• List</button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertOrderedList')} title="Numbered list">1. List</button>
      </div>
      <div
        ref={ref}
        className="set-input pay-rte-area"
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel}
        data-placeholder={placeholder}
        suppressContentEditableWarning
        onInput={(e) => {
          const html = e.currentTarget.innerHTML
          lastValue.current = html
          onChange(html)
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Address search (OpenStreetMap Nominatim, best effort)              */
/* ------------------------------------------------------------------ */

export function AddressSearch({ label = 'Search address', placeholder = 'Type an address to auto-fill...', onSelect, value = '', onChange }) {
  const [query, setQuery] = useState(value)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])
  const timer = useRef(null)

  useEffect(() => {
    setQuery(value)
  }, [value])

  const search = async (text) => {
    const q = String(text || '').trim()
    if (q.length < 4) return
    setLoading(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`,
        { headers: { Accept: 'application/json' } },
      )
      const data = await res.json()
      setResults(Array.isArray(data) ? data : [])
      if (Array.isArray(data) && data.length) onSelect?.(data[0])
    } catch {
      // Offline / blocked: keep manual address entry available.
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="pay-address-search">
      <div className="pay-address-search-row">
        <div className="set-search pay-address-input">
          <SearchIcon size={16} />
          <input
            className="set-input"
            type="text"
            value={query}
            placeholder={placeholder}
            aria-label={label}
            onChange={(e) => {
              setQuery(e.target.value)
              onChange?.(e.target.value)
              window.clearTimeout(timer.current)
              const next = e.target.value
              if (next.trim().length >= 4) {
                timer.current = window.setTimeout(() => search(next), 900)
              }
            }}
          />
        </div>
        <button type="button" className="set-btn is-soft is-sm" onClick={() => search(query)} disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>
      {results.length > 1 && (
        <div className="pay-address-results">
          {results.map((r) => (
            <button
              type="button"
              key={r.place_id}
              onClick={() => {
                onSelect?.(r)
                setResults([])
              }}
            >
              {r.display_name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Misc UI                                                            */
/* ------------------------------------------------------------------ */

export function StatusPill({ children, tone = 'neutral' }) {
  return <Badge tone={tone}>{children || '—'}</Badge>
}

export function DemoNotice({ children }) {
  return (
    <div className="pay-notice">
      <AlertCircleIcon size={15} />
      <span>{children}</span>
    </div>
  )
}

export function SuccessHint({ children }) {
  return (
    <div className="pay-success-hint">
      <CheckCircleIcon size={15} />
      <span>{children}</span>
    </div>
  )
}

export function formatIdList(records, field, formatter) {
  return (records || []).map((r) => formatter ? formatter(r) : r[field]).filter(Boolean)
}
