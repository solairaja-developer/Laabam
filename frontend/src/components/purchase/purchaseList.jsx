import { useMemo, useRef, useState } from 'react'
import {
  EmptyState,
  SearchInput,
  StatCard,
  StatGrid,
} from '../settings/ui.jsx'
import {
  EditIcon,
  FileTextIcon,
  PlusIcon,
  SlidersIcon,
  TrashIcon,
  UploadIcon,
  XIcon,
} from '../icons.jsx'
import { formatFileSize, uid } from './purchaseData.js'

/* ------------------------------------------------------------------ */
/* Shared list-first page (header + tutorial + stats + toolbar + table) */
/* ------------------------------------------------------------------ */

function textForRow(row, searchKeys) {
  const parts = []
  for (const key of searchKeys || []) {
    if (typeof key === 'function') {
      parts.push(key(row))
    } else if (Array.isArray(key)) {
      let value = row
      for (const segment of key) value = value?.[segment]
      parts.push(value)
    } else {
      parts.push(row?.[key])
    }
  }
  return parts.filter((part) => part !== null && part !== undefined).join(' ').toLowerCase()
}

function filterValueOf(row, filter) {
  if (typeof filter.getValue === 'function') return filter.getValue(row)
  if (filter.key) return row?.[filter.key]
  return ''
}

export function PurchaseListPage({
  title,
  subtitle,
  newLabel = 'New',
  onNew,
  stats = [],
  records = [],
  columns = [],
  searchKeys = [],
  searchPlaceholder = 'Search...',
  filters = [],
  sorts = [],
  tableTitle,
  tableSubtitle,
  emptyTitle = 'No records yet',
  emptyText = 'Create your first record to get started.',
  emptyIcon,
  rowKey = (row) => row.id,
  onEdit,
  onDelete,
  editLabel = 'Edit',
  deleteLabel = 'Delete',
  deleteConfirm = 'Delete this record?',
  extraActions,
  loading = false,
}) {
  const [query, setQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [filterValues, setFilterValues] = useState({})
  const [sortValue, setSortValue] = useState(() => sorts[0]?.value || '')

  const normalizedFilters = useMemo(
    () =>
      (filters || []).map((filter, index) => ({
        ...filter,
        id: filter.id || filter.key || `filter-${index}`,
        options: (filter.options || []).map((opt) =>
          typeof opt === 'string' || typeof opt === 'number'
            ? { value: String(opt), label: String(opt) }
            : { value: String(opt.value), label: String(opt.label) },
        ),
      })),
    [filters],
  )

  const activeFilterCount = normalizedFilters.filter(
    (filter) => filterValues[filter.id],
  ).length

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let rows = records.filter((row) => {
      if (q && !textForRow(row, searchKeys).includes(q)) return false
      for (const filter of normalizedFilters) {
        const wanted = filterValues[filter.id]
        if (wanted && String(filterValueOf(row, filter) ?? '') !== wanted) return false
      }
      return true
    })
    const sorter = (sorts || []).find((sort) => sort.value === sortValue)
    if (sorter?.compare) rows = [...rows].sort(sorter.compare)
    return rows
  }, [records, query, searchKeys, normalizedFilters, filterValues, sorts, sortValue])

  const hasActions = Boolean(onEdit || onDelete || extraActions)
  const tableColumns = useMemo(() => {
    const cols = (columns || []).map((col) => ({ align: 'left', ...col }))
    if (hasActions) {
      cols.push({
        key: '__actions',
        label: 'Actions',
        align: 'right',
        className: 'pur-list-actions-col',
        render: (row) => (
          <div className="pur-list-actions">
            {extraActions?.(row)}
            {onEdit && (
              <button
                type="button"
                className="set-btn is-ghost is-sm pur-row-btn"
                onClick={() => onEdit(row)}
                aria-label={`${editLabel} ${row.__label || row.docNumber || row.id}`}
                title={editLabel}
              >
                <EditIcon size={14} /> <span className="pur-row-btn-label">Edit</span>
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
                aria-label={`${deleteLabel} ${row.__label || row.docNumber || row.id}`}
                title={deleteLabel}
              >
                <TrashIcon size={14} /> <span className="pur-row-btn-label">Delete</span>
              </button>
            )}
          </div>
        ),
      })
    }
    return cols
  }, [columns, hasActions, onEdit, onDelete, extraActions, editLabel, deleteLabel, deleteConfirm])

  const clearFilters = () => {
    setQuery('')
    setFilterValues({})
  }

  return (
    <div className="set-page pur-view pur-list-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>{title}</h2>
          </div>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="set-page-actions pur-header-actions">
          {onNew && (
            <button type="button" className="set-btn is-primary" onClick={onNew}>
              <PlusIcon size={15} /> {newLabel}
            </button>
          )}
        </div>
      </header>

      {stats.length > 0 && (
        <StatGrid cols={stats.length === 3 ? 3 : 4}>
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
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder={searchPlaceholder}
              />
            </div>
            <div className="pur-list-toolbar-right">
              {normalizedFilters.length > 0 && (
                <button
                  type="button"
                  className={`set-btn is-soft is-sm pur-filter-toggle${
                    showFilters ? ' is-active' : ''
                  }`}
                  onClick={() => setShowFilters((prev) => !prev)}
                  aria-expanded={showFilters}
                >
                  <SlidersIcon size={15} />{' '}
                  {showFilters ? 'Hide Filters' : 'Show Filters'}
                  {activeFilterCount > 0 && (
                    <span className="pur-filter-count">{activeFilterCount}</span>
                  )}
                </button>
              )}
              {sorts.length > 0 && (
                <select
                  className="set-input set-select pur-sort-select"
                  value={sortValue}
                  onChange={(event) => setSortValue(event.target.value)}
                  aria-label="Sort by"
                >
                  {sorts.map((sort) => (
                    <option key={sort.value} value={sort.value}>
                      {sort.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {showFilters && normalizedFilters.length > 0 && (
            <div className="pur-filter-panel">
              {normalizedFilters.map((filter) => (
                <label className="pur-filter-field" key={filter.id}>
                  <span>{filter.label}</span>
                  <select
                    className="set-input set-select"
                    value={filterValues[filter.id] || ''}
                    onChange={(event) =>
                      setFilterValues((prev) => ({
                        ...prev,
                        [filter.id]: event.target.value,
                      }))
                    }
                    aria-label={`Filter by ${filter.label}`}
                  >
                    <option value="">All</option>
                    {filter.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <button
                type="button"
                className="set-btn is-ghost is-sm pur-filter-clear"
                onClick={() => setFilterValues({})}
                disabled={activeFilterCount === 0}
              >
                Clear Filters
              </button>
            </div>
          )}

          <div className="pur-list-meta">
            Showing <strong>{filtered.length}</strong> of <strong>{records.length}</strong>{' '}
            {records.length === 1 ? 'record' : 'records'}
            {(query || activeFilterCount > 0) && (
              <button type="button" className="set-link pur-list-clear" onClick={clearFilters}>
                Clear search & filters
              </button>
            )}
          </div>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="set-card pur-list-empty-card">
          <div className="set-card-body">
            <EmptyState
              icon={
                <span className="pur-empty-icon">
                  {emptyIcon || <FileTextIcon size={24} />}
                </span>
              }
              title={emptyTitle}
              text={emptyText}
              action={
                onNew ? (
                  <button type="button" className="set-btn is-primary" onClick={onNew}>
                    <PlusIcon size={15} /> {newLabel}
                  </button>
                ) : null
              }
            />
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="set-card pur-list-empty-card">
          <div className="set-card-body">
            <EmptyState
              icon={
                <span className="pur-empty-icon">
                  <SlidersIcon size={22} />
                </span>
              }
              title="No matching records"
              text="Try adjusting your search, filters or sort options."
              action={
                <button type="button" className="set-btn is-soft" onClick={clearFilters}>
                  Clear Search & Filters
                </button>
              }
            />
          </div>
        </div>
      ) : (
        <div className="set-card pur-list-table-card">
          {(tableTitle || tableSubtitle) && (
            <header className="set-card-head">
              <div className="set-card-title">
                {tableTitle && <h3>{tableTitle}</h3>}
                {tableSubtitle && <p>{tableSubtitle}</p>}
              </div>
            </header>
          )}
          <div className="set-card-body is-flush">
            <div className="set-table-wrap pur-table-wrap">
              <table className="set-table pur-table pur-list-table">
                <thead>
                  <tr>
                    {tableColumns.map((col) => (
                      <th
                        key={col.key}
                        className={`${col.align === 'right' ? 'is-right' : ''} ${
                          col.headerClassName || ''
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row, index) => (
                    <tr key={rowKey(row, index)}>
                      {tableColumns.map((col) => (
                        <td
                          key={col.key}
                          className={`${col.align === 'right' ? 'is-right' : ''} ${
                            col.className || ''
                          }`}
                        >
                          {col.render
                            ? col.render(row, index)
                            : String(row?.[col.key] ?? '—')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {loading && <p className="pur-loading">Loading...</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* File upload dropzone / upload button                                */
/* ------------------------------------------------------------------ */

export function FileDropzone({
  files = [],
  onChange,
  accept,
  multiple = false,
  title = 'Drag & drop files here, or click to browse',
  hint,
  ariaLabel = 'Upload files',
  variant = 'dropzone',
  disabled = false,
  icon,
  onPickRaw,
}) {
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)

  const addFiles = (fileList) => {
    if (!fileList || !fileList.length) return
    const rawFiles = Array.from(fileList)
    if (onPickRaw) {
      onPickRaw(multiple ? rawFiles : rawFiles.slice(0, 1))
      return
    }
    const picked = rawFiles.map((file) => ({
      id: uid('att'),
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
    }))
    onChange(multiple ? [...(files || []), ...picked] : picked.slice(0, 1))
  }

  const removeFile = (id) => {
    onChange((files || []).filter((file) => file.id !== id))
  }

  const list =
    (files || []).length > 0 ? (
      <ul className="pur-file-list" aria-label="Uploaded files">
        {files.map((file) => (
          <li key={file.id} className="pur-file-item">
            <span className="pur-file-icon">
              <FileTextIcon size={15} />
            </span>
            <span className="pur-file-meta">
              <strong>{file.name}</strong>
              <small>{formatFileSize(file.size)}</small>
            </span>
            {!disabled && (
              <button
                type="button"
                className="set-iconbtn is-danger pur-file-remove"
                onClick={() => removeFile(file.id)}
                aria-label={`Remove ${file.name}`}
                title={`Remove ${file.name}`}
              >
                <XIcon size={14} />
              </button>
            )}
          </li>
        ))}
      </ul>
    ) : null

  if (variant === 'button') {
    return (
      <div className="pur-upload-compact">
        <input
          ref={inputRef}
          id={`upload-${ariaLabel.replace(/\s+/g, '-').toLowerCase()}`}
          type="file"
          className="pur-drop-input"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <button
          type="button"
          className="set-btn is-soft is-sm pur-upload-btn"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          <UploadIcon size={15} /> Upload Documents
        </button>
        {list}
      </div>
    )
  }

  return (
    <div className={`pur-dropzone-wrap${disabled ? ' is-disabled' : ''}`}>
      <input
        ref={inputRef}
        id={`upload-${ariaLabel.replace(/\s+/g, '-').toLowerCase()}`}
        type="file"
        className="pur-drop-input"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(event) => {
          addFiles(event.target.files)
          event.target.value = ''
        }}
      />
      <div
        className={`pur-dropzone${dragOver ? ' is-dragover' : ''}`}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(event) => {
          if (disabled) return
          event.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          if (disabled) return
          event.preventDefault()
          setDragOver(false)
          addFiles(event.dataTransfer?.files)
        }}
      >
        <span className="pur-dropzone-icon">{icon || <UploadIcon size={22} />}</span>
        <span className="pur-dropzone-title">{title}</span>
        {hint && <span className="pur-dropzone-hint">{hint}</span>}
      </div>
      {list}
    </div>
  )
}
