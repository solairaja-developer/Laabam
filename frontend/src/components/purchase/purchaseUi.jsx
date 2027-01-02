import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  EyeIcon,
  FileTextIcon,
  LeftIcon,
  PlusIcon,
  ReceiptIcon,
  XIcon,
} from '../icons.jsx'
import { STATUS_TONES } from './purchaseData.js'

/* ------------------------------------------------------------------ */
/* Field wrapper                                                       */
/* ------------------------------------------------------------------ */

export function PField({ label, required, hint, error, children, className = '' }) {
  return (
    <div className={`set-field pur-field ${className}`}>
      {label && (
        <span className="set-label">
          {label}
          {required && <em>*</em>}
        </span>
      )}
      {children}
      {error ? (
        <span className="set-hint is-error">{error}</span>
      ) : hint ? (
        <span className="set-hint">{hint}</span>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Floating portal menu (never clipped by tables/cards)                */
/* ------------------------------------------------------------------ */

export function FloatingMenu({
  anchorRef,
  open,
  onClose,
  children,
  minWidth = 220,
  matchWidth = false,
  align = 'left',
}) {
  const menuRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const [rect, setRect] = useState(null)

  useEffect(() => {
    if (!open) {
      setRect(null)
      return undefined
    }
    const update = () => {
      const anchor = anchorRef.current
      if (!anchor) return
      const box = anchor.getBoundingClientRect()
      const viewportW = window.innerWidth || 1200
      const viewportH = window.innerHeight || 800
      const width = matchWidth
        ? Math.max(box.width, minWidth)
        : Math.max(minWidth, Math.min(360, viewportW - 16))
      let left = align === 'right' ? box.right - width : box.left
      left = Math.max(8, Math.min(left, viewportW - width - 8))
      const menuH = Math.min(320, menuRef.current?.offsetHeight || 250)
      let top = box.bottom + 4
      if (top + menuH > viewportH - 8) {
        top = Math.max(8, box.top - menuH - 4)
      }
      setRect((prev) => {
        if (
          prev &&
          Math.abs(prev.top - top) < 0.5 &&
          Math.abs(prev.left - left) < 0.5 &&
          Math.abs(prev.width - width) < 0.5
        ) {
          return prev
        }
        return { top, left, width }
      })
    }
    update()
    const timer = window.setTimeout(update, 0)

    const handleDown = (event) => {
      if (menuRef.current?.contains(event.target)) return
      if (anchorRef.current?.contains(event.target)) return
      onCloseRef.current?.()
    }
    const handleKey = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.()
    }
    document.addEventListener('mousedown', handleDown)
    document.addEventListener('keydown', handleKey)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('mousedown', handleDown)
      document.removeEventListener('keydown', handleKey)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, anchorRef, matchWidth, minWidth, align])

  if (!open || !rect) return null

  return createPortal(
    <div
      ref={menuRef}
      className="pur-pop"
      style={{
        position: 'fixed',
        top: rect.top,
        left: rect.left,
        width: rect.width,
        zIndex: 240,
      }}
    >
      {children}
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ */
/* Searchable single select                                           */
/* ------------------------------------------------------------------ */

function normalizeOptions(options) {
  return (options || []).map((opt) =>
    typeof opt === 'string' || typeof opt === 'number'
      ? { value: String(opt), label: String(opt) }
      : { value: String(opt.value), label: String(opt.label), sublabel: opt.sublabel },
  )
}

export function SearchSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  ariaLabel,
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const anchorRef = useRef(null)
  const opts = useMemo(() => normalizeOptions(options), [options])
  const selected = opts.find((opt) => opt.value === String(value ?? ''))

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return opts
    return opts.filter((opt) => `${opt.label} ${opt.sublabel || ''}`.toLowerCase().includes(q))
  }, [opts, query])

  const close = () => {
    setOpen(false)
    setQuery('')
  }

  return (
    <div className={`pur-select-wrap ${className}`} ref={anchorRef}>
      <button
        type="button"
        className="set-input pur-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={selected ? 'pur-trigger-value' : 'pur-trigger-value prd-muted'}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDownIcon size={15} />
      </button>

      <FloatingMenu anchorRef={anchorRef} open={open} onClose={close} matchWidth minWidth={200}>
        <div className="pur-pop-search">
          <input
            type="text"
            className="set-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Type to search..."
            aria-label={`Search ${ariaLabel || 'options'}`}
            autoFocus
          />
          {query && (
            <button
              type="button"
              className="pur-pop-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <XIcon size={13} />
            </button>
          )}
        </div>
        <ul className="pur-pop-list" role="listbox" aria-label={ariaLabel}>
          {filtered.length === 0 ? (
            <li className="pur-pop-empty">No matches found</li>
          ) : (
            filtered.map((opt) => (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={opt.value === String(value ?? '')}
                  className={`pur-pop-option${opt.value === String(value ?? '') ? ' is-selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value)
                    close()
                  }}
                >
                  <span>{opt.label}</span>
                  {opt.sublabel && <small>{opt.sublabel}</small>}
                </button>
              </li>
            ))
          )}
        </ul>
      </FloatingMenu>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Searchable text input / combobox with suggestions                   */
/* ------------------------------------------------------------------ */

export function SuggestInput({
  value,
  onChange,
  suggestions = [],
  onPick,
  placeholder = 'Type to search...',
  ariaLabel,
  disabled = false,
  className = '',
  menuMinWidth = 260,
}) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef(null)
  const opts = useMemo(() => normalizeOptions(suggestions), [suggestions])
  const filtered = useMemo(() => {
    const q = String(value || '').trim().toLowerCase()
    if (!q) return opts
    return opts.filter((opt) => `${opt.label} ${opt.sublabel || ''}`.toLowerCase().includes(q))
  }, [opts, value])

  const close = () => setOpen(false)

  return (
    <div className={`pur-suggest-wrap ${className}`} ref={anchorRef}>
      <input
        type="text"
        className="set-input pur-suggest-input"
        value={value ?? ''}
        onChange={(event) => {
          onChange(event.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        disabled={disabled}
        autoComplete="off"
      />
      <button
        type="button"
        className="pur-suggest-arrow"
        tabIndex={-1}
        aria-label={`Show ${ariaLabel || 'suggestions'}`}
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((prev) => !prev)}
      >
        <ChevronDownIcon size={14} />
      </button>

      <FloatingMenu
        anchorRef={anchorRef}
        open={open && filtered.length > 0}
        onClose={close}
        minWidth={menuMinWidth}
      >
        <ul className="pur-pop-list" role="listbox" aria-label={ariaLabel}>
          {filtered.map((opt) => (
            <li key={opt.value}>
              <button
                type="button"
                role="option"
                className="pur-pop-option"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(opt.value)
                  onPick?.(opt)
                  close()
                }}
              >
                <span>{opt.label}</span>
                {opt.sublabel && <small>{opt.sublabel}</small>}
              </button>
            </li>
          ))}
        </ul>
      </FloatingMenu>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Searchable multi-select                                             */
/* ------------------------------------------------------------------ */

export function MultiSelect({
  value = [],
  onChange,
  options = [],
  placeholder = 'Select...',
  ariaLabel,
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const anchorRef = useRef(null)
  const opts = useMemo(() => normalizeOptions(options), [options])
  const selectedSet = new Set((value || []).map((item) => String(item)))
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return opts
    return opts.filter((opt) => opt.label.toLowerCase().includes(q))
  }, [opts, query])

  const toggle = (val) => {
    const id = String(val)
    const next = selectedSet.has(id)
      ? value.filter((item) => String(item) !== id)
      : [...value, id]
    onChange(next)
  }

  const close = () => {
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="pur-select-wrap" ref={anchorRef}>
      <button
        type="button"
        className="set-input pur-multi-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="pur-multi-values">
          {value.length === 0 ? (
            <span className="prd-muted">{placeholder}</span>
          ) : (
            value.map((item) => (
              <span className="pur-chip" key={String(item)}>
                {opts.find((opt) => opt.value === String(item))?.label || String(item)}
              </span>
            ))
          )}
        </span>
        <ChevronDownIcon size={15} />
      </button>

      <FloatingMenu anchorRef={anchorRef} open={open} onClose={close} matchWidth minWidth={260}>
        <div className="pur-pop-search">
          <input
            type="text"
            className="set-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search vendors..."
            aria-label={`Search ${ariaLabel || 'options'}`}
            autoFocus
          />
          {query && (
            <button
              type="button"
              className="pur-pop-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <XIcon size={13} />
            </button>
          )}
        </div>
        <ul className="pur-pop-list" role="listbox" aria-multiselectable="true" aria-label={ariaLabel}>
          {filtered.length === 0 ? (
            <li className="pur-pop-empty">No matches found</li>
          ) : (
            filtered.map((opt) => {
              const active = selectedSet.has(opt.value)
              return (
                <li key={opt.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`pur-pop-option pur-pop-check${active ? ' is-selected' : ''}`}
                    onClick={() => toggle(opt.value)}
                  >
                    <span className="pur-pop-checkbox">{active && <CheckIcon size={12} />}</span>
                    <span>{opt.label}</span>
                  </button>
                </li>
              )
            })
          )}
        </ul>
        <div className="pur-pop-foot">
          <span className="pur-pop-count">{value.length} selected</span>
          <div className="pur-pop-foot-actions">
            <button
              type="button"
              className="set-btn is-ghost is-sm"
              onClick={() => onChange([])}
              disabled={value.length === 0}
            >
              Clear
            </button>
            <button type="button" className="set-btn is-soft is-sm" onClick={close}>
              Done
            </button>
          </div>
        </div>
      </FloatingMenu>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Header + record picker + save dropdowns                             */
/* ------------------------------------------------------------------ */

export function RecordControls({ records = [], currentId, onOpen, onDelete, label = 'Record' }) {
  return (
    <div className="pur-record-controls">
      <select
        className="set-input set-select pur-record-select"
        value={currentId || ''}
        aria-label={`Open saved ${label}`}
        onChange={(event) => {
          const next = event.target.value
          if (!next) onOpen(null)
          else onOpen(next)
        }}
      >
        <option value="">+ New {label}</option>
        {records.map((record) => (
          <option key={record.id} value={record.id}>
            {record.docNumber} — {record.status || 'Draft'}
          </option>
        ))}
      </select>
      {currentId && onDelete && (
        <button
          type="button"
          className="set-btn is-ghost is-danger is-sm"
          onClick={() => onDelete(currentId)}
        >
          Delete
        </button>
      )}
    </div>
  )
}

export function PurchaseHeader({
  title,
  subtitle,
  docNumber,
  status,
  records,
  currentId,
  onOpen,
  onDelete,
  recordLabel,
  actions,
  onBack,
  numberField,
}) {
  return (
    <header className="set-page-head pur-page-head">
      <div className="set-page-title">
        <div className="pur-title-line">
          {onBack && (
            <button
              type="button"
              className="set-btn is-ghost is-sm pur-back-btn"
              onClick={onBack}
              aria-label="Back to list"
            >
              <LeftIcon size={15} /> Back
            </button>
          )}
          <h2>{title}</h2>
          {!numberField && docNumber && <span className="set-badge is-cyan">{docNumber}</span>}
          {status && (
            <span className={`set-badge is-${STATUS_TONES[status] || 'neutral'}`}>{status}</span>
          )}
          {numberField && (
            <label className="pur-header-number">
              <span>{numberField.label}</span>
              <input
                type="text"
                className="set-input pur-header-number-input"
                value={numberField.value ?? ''}
                onChange={(event) => numberField.onChange?.(event.target.value)}
                readOnly={numberField.readOnly}
                placeholder={numberField.placeholder}
                aria-label={numberField.ariaLabel || numberField.label}
              />
            </label>
          )}
        </div>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="set-page-actions pur-header-actions">
        {records && (
          <RecordControls
            records={records}
            currentId={currentId}
            onOpen={onOpen}
            onDelete={onDelete}
            label={recordLabel || title}
          />
        )}
        {actions}
      </div>
    </header>
  )
}

function saveOptionMeta(option) {
  const value = String(option.value ?? option.status ?? option.label ?? '').trim().toLowerCase()
  if (option.icon) return { Icon: option.icon, tone: option.tone || 'neutral' }
  if (value === 'draft') return { Icon: FileTextIcon, tone: 'neutral' }
  if (value.includes('pending')) return { Icon: ClockIcon, tone: 'amber' }
  if (value === 'ready') return { Icon: CheckCircleIcon, tone: 'green' }
  if (value === 'inspected') return { Icon: EyeIcon, tone: 'blue' }
  if (value === 'accepted') return { Icon: CheckCircleIcon, tone: 'green' }
  if (value === 'partial') return { Icon: ClockIcon, tone: 'amber' }
  if (value === 'rejected') return { Icon: AlertCircleIcon, tone: 'red' }
  if (value === 'paid' || value === 'record') return { Icon: ReceiptIcon, tone: 'green' }
  if (value === 'saved') return { Icon: CheckIcon, tone: 'cyan' }
  return { Icon: CheckIcon, tone: 'cyan' }
}

export function SaveMenu({ label, options = [], onSelect, busy = false }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handleDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false)
    }
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleDown)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div className="pur-save-wrap" ref={wrapRef}>
      <button
        type="button"
        className="set-btn is-primary pur-save-btn"
        onClick={() => setOpen((prev) => !prev)}
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {busy ? 'Saving...' : label}
        <ChevronDownIcon size={15} />
      </button>
      {open && !busy && (
        <div className="pur-save-menu" role="menu" aria-label={label}>
          {options.map((option) => {
            const optionValue = option.value ?? option.status
            const { Icon, tone } = saveOptionMeta(option)
            return (
              <button
                key={option.key ?? optionValue}
                type="button"
                role="menuitem"
                className="pur-save-item"
                onClick={() => {
                  setOpen(false)
                  onSelect(optionValue)
                }}
              >
                <span className={`pur-save-item-icon is-${tone}`} aria-hidden="true">
                  <Icon size={16} />
                </span>
                <span className="pur-save-item-text">
                  <span className="pur-save-item-label">{option.label}</span>
                  {option.hint && <small className="pur-save-item-hint">{option.hint}</small>}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function ExpandLink({ open, onToggle, showLabel, hideLabel }) {
  return (
    <button
      type="button"
      className="pur-expand-link"
      onClick={onToggle}
      aria-expanded={open}
    >
      <ChevronRightIcon size={15} className={open ? 'pur-chevron-open' : ''} />
      <span>{open ? hideLabel : showLabel}</span>
    </button>
  )
}

export function AddRowButton({ label = 'Add Item', onClick }) {
  return (
    <button type="button" className="set-btn is-soft is-sm" onClick={onClick}>
      <PlusIcon size={14} /> {label}
    </button>
  )
}

export function RemoveRowButton({ label = 'Remove row', onClick }) {
  return (
    <button
      type="button"
      className="set-iconbtn is-danger pur-row-remove"
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <XIcon size={15} />
    </button>
  )
}

export function SummaryRows({ rows = [] }) {
  return (
    <div className="pur-summary">
      {rows.map((row) => (
        <div
          key={row.key || row.label}
          className={`pur-summary-row${row.strong ? ' is-strong' : ''}${row.tone ? ` is-${row.tone}` : ''}`}
        >
          <span>{row.label}</span>
          <span className="pur-summary-value">{row.value}</span>
        </div>
      ))}
    </div>
  )
}

export function EmptyTableRow({ colSpan, children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="pur-table-empty">
        {children}
      </td>
    </tr>
  )
}

/* ------------------------------------------------------------------ */
/* Reference-style document header, item toolbars and sticky footers   */
/* ------------------------------------------------------------------ */

export function PurchaseDocHeader({
  title,
  mask,
  docNumber,
  subtitle,
  status,
  isNew,
  onBack,
  actions,
}) {
  return (
    <header className="pur-doc-head">
      <div className="pur-doc-head-main">
        <div className="pur-doc-title-line">
          {onBack && (
            <button
              type="button"
              className="set-btn is-ghost is-sm pur-back-btn"
              onClick={onBack}
              aria-label="Back to list"
            >
              <LeftIcon size={15} /> Back
            </button>
          )}
          <h2>
            {title} <span className="pur-doc-hash">#</span>
          </h2>
          <span className="pur-doc-number" data-doc-number>
            {isNew ? mask : docNumber || mask}
          </span>
          {status && (
            <span className={`set-badge is-${STATUS_TONES[status] || 'neutral'}`}>{status}</span>
          )}
        </div>
        {subtitle && <p className="pur-doc-sub">{subtitle}</p>}
      </div>
      {actions && <div className="pur-doc-actions">{actions}</div>}
    </header>
  )
}

export function RowToolbar({ shortcut, onAddRow, addLabel = 'Add Item', children }) {
  return (
    <div className="pur-items-toolbar">
      <div className="pur-items-toolbar-left">
        {shortcut && (
          <span className="pur-kbd-hint">
            {shortcut.map((part) => (
              <span className="pur-kbd-chip" key={part}>
                {part}
              </span>
            ))}
          </span>
        )}
        {onAddRow && <AddRowButton label={addLabel} onClick={onAddRow} />}
        {children}
      </div>
    </div>
  )
}

export function FormStickyFooter({ summary, actions }) {
  return (
    <div className="pur-sticky-footer" role="contentinfo">
      <span className="pur-sticky-summary">{summary}</span>
      {actions && <div className="pur-sticky-actions">{actions}</div>}
    </div>
  )
}

export function FormBottomActions({ children }) {
  return <div className="pur-form-actions">{children}</div>
}

export function useFormHotkeys({ onSave, onAddRow }) {
  useEffect(() => {
    const handler = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        onSave?.()
      }
      if (event.altKey && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        onAddRow?.()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onSave, onAddRow])
}
