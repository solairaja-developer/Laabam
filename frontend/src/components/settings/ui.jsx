import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSettingsCtx } from './store.js'
import { CheckIcon, SearchIcon, StarIcon, XIcon } from '../icons.jsx'

/* ============================================================
   Inline icons
   ============================================================ */

function Svg({ children, size = 16, className = '', ...rest }) {
  return (
    <svg
      className={`set-svg ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const CopyIcon = (p) => (
  <Svg {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </Svg>
)
export const TrashIcon = (p) => (
  <Svg {...p}>
    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M10 11v6M14 11v6" />
  </Svg>
)
export const GripIcon = (p) => (
  <Svg {...p}>
    <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth="2.6" />
  </Svg>
)
export const UpIcon = (p) => (
  <Svg {...p}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Svg>
)
export const DownIcon = (p) => (
  <Svg {...p}>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Svg>
)
export const LeftIcon = (p) => (
  <Svg {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
)
export const ExternalIcon = (p) => (
  <Svg {...p}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
  </Svg>
)
export const UploadIcon = (p) => (
  <Svg {...p}>
    <path d="M12 16V4M7 9l5-5 5 5M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </Svg>
)
export const SparkIcon = (p) => (
  <Svg {...p}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" />
  </Svg>
)
export const LinkIcon = (p) => (
  <Svg {...p}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5" />
  </Svg>
)
export const DrawIcon = (p) => (
  <Svg {...p}>
    <path d="M3 21c3 0 5-1 6.5-3.5L19 8a2.1 2.1 0 0 0-3-3L6.5 14.5C4 16 3 18 3 21z" />
  </Svg>
)
export const TypeIcon = (p) => (
  <Svg {...p}>
    <path d="M5 6V4h14v2M12 4v16M8 20h8" />
  </Svg>
)
export const InfoCircleIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Svg>
)
export const PrinterIcon = (p) => (
  <Svg {...p}>
    <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z" />
  </Svg>
)
export const PencilIcon = (p) => (
  <Svg {...p}>
    <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17l-1 3zM14.5 7.5l3 3" />
  </Svg>
)
export const ImageIcon = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="M21 16l-5-5-8 8" />
  </Svg>
)
export const KeyIcon = (p) => (
  <Svg {...p}>
    <circle cx="8" cy="15" r="4" />
    <path d="M10.8 12.2L20 3M16 7l3 3M13 10l2 2" />
  </Svg>
)
export const MapPinIcon = (p) => (
  <Svg {...p}>
    <path d="M12 21s7-6.1 7-11a7 7 0 0 0-14 0c0 4.9 7 11 7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </Svg>
)

/* ============================================================
   Page + card shells
   ============================================================ */

export function SetPage({ title, subtitle, actions, children }) {
  return (
    <section className="set-page">
      <header className="set-page-head">
        <div className="set-page-title">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions && <div className="set-page-actions">{actions}</div>}
      </header>
      <div className="set-page-body">{children}</div>
    </section>
  )
}

export function Card({ title, subtitle, actions, children, className = '', tone, pad = true }) {
  return (
    <section className={`set-card ${tone ? `is-${tone}` : ''} ${className}`}>
      {(title || actions) && (
        <header className="set-card-head">
          <div className="set-card-title">
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="set-card-actions">{actions}</div>}
        </header>
      )}
      <div className={pad ? 'set-card-body' : 'set-card-body is-flush'}>{children}</div>
    </section>
  )
}

export function Field({ label, required, hint, error, children, className = '', style }) {
  return (
    <label className={`set-field ${className}`} style={style}>
      {label && (
        <span className="set-label">
          {label}
          {required && <em>*</em>}
        </span>
      )}
      {children}
      {hint && !error && <span className="set-hint">{hint}</span>}
      {error && <span className="set-hint is-error">{error}</span>}
    </label>
  )
}

export function Grid({ cols = 2, children, className = '' }) {
  return (
    <div className={`set-grid set-grid-${cols} ${className}`}>
      {children}
    </div>
  )
}

/* ============================================================
   Inputs
   ============================================================ */

export function TextInput({ className = '', mono, ...props }) {
  return <input className={`set-input ${mono ? 'is-mono' : ''} ${className}`} {...props} />
}

export function NumberInput({ className = '', ...props }) {
  return <input type="number" className={`set-input ${className}`} {...props} />
}

export function DateInput({ className = '', ...props }) {
  return <input type="date" className={`set-input ${className}`} {...props} />
}

export function TextArea({ className = '', rows = 3, ...props }) {
  return <textarea className={`set-input set-textarea ${className}`} rows={rows} {...props} />
}

export function SelectInput({ options = [], placeholder, className = '', children, ...props }) {
  return (
    <select className={`set-input set-select ${className}`} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((opt) => {
        const value = typeof opt === 'string' ? opt : opt.value
        const label = typeof opt === 'string' ? opt : opt.label
        return (
          <option key={String(value)} value={value}>
            {label}
          </option>
        )
      })}
      {children}
    </select>
  )
}

export function InputGroup({ prefix, suffix, children, className = '' }) {
  return (
    <div className={`set-input-group ${className}`}>
      {prefix && <span className="set-input-addon">{prefix}</span>}
      {children}
      {suffix && <span className="set-input-addon is-suffix">{suffix}</span>}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <div className={`set-search ${className}`}>
      <SearchIcon size={16} />
      <input
        className="set-input"
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

export function Checkbox({ checked, onChange, label, hint, disabled, className = '' }) {
  return (
    <label className={`set-check ${disabled ? 'is-disabled' : ''} ${className}`}>
      <input
        type="checkbox"
        checked={!!checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="set-check-box" aria-hidden="true">
        <CheckIcon size={12} />
      </span>
      <span className="set-check-text">
        {label && <span>{label}</span>}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  )
}

export function Toggle({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      disabled={disabled}
      className={`set-toggle ${checked ? 'is-on' : ''} ${disabled ? 'is-locked' : ''}`}
      onClick={() => !disabled && onChange(!checked)}
    >
      <span className="set-toggle-knob" />
    </button>
  )
}

export function SwitchRow({ title, hint, checked, onChange, disabled, badge, children }) {
  return (
    <div className={`set-switch-row ${disabled ? 'is-locked' : ''}`}>
      <div className="set-switch-text">
        <span className="set-switch-title">
          {title}
          {badge}
        </span>
        {hint && <span className="set-hint">{hint}</span>}
        {children}
      </div>
      <Toggle checked={checked} onChange={onChange} disabled={disabled} label={title} />
    </div>
  )
}

export function RadioCards({ name, value, onChange, options, cols = 2, className = '' }) {
  return (
    <div className={`set-radio-cards set-radio-cols-${cols} ${className}`} role="radiogroup">
      {options.map((opt) => {
        const active = value === opt.value
        return (
          <label key={opt.value} className={`set-radio-card ${active ? 'is-selected' : ''}`}>
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={active}
              onChange={() => onChange(opt.value)}
            />
            {opt.icon && <span className="set-radio-icon">{opt.icon}</span>}
            <span className="set-radio-text">
              <span className="set-radio-title">
                {opt.label}
                {opt.badge && <Badge tone="cyan">{opt.badge}</Badge>}
              </span>
              {opt.hint && <small>{opt.hint}</small>}
            </span>
            <span className="set-radio-dot" aria-hidden="true" />
          </label>
        )
      })}
    </div>
  )
}

export function RadioPills({ name, value, onChange, options, className = '' }) {
  return (
    <div className={`set-pills ${className}`} role="radiogroup">
      {options.map((opt) => (
        <label key={opt.value} className={`set-pill ${value === opt.value ? 'is-selected' : ''}`}>
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
          />
          {opt.label}
        </label>
      ))}
    </div>
  )
}

export function Segmented({ value, onChange, options, className = '' }) {
  return (
    <div className={`set-segmented ${className}`} role="tablist">
      {options.map((opt) => {
        const id = typeof opt === 'string' ? opt : opt.value
        const label = typeof opt === 'string' ? opt : opt.label
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={value === id}
            className={`set-segment ${value === id ? 'is-active' : ''}`}
            onClick={() => onChange(id)}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

export function Tabs({ tabs, active, onChange, className = '' }) {
  return (
    <div className={`set-tabs ${className}`} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={`set-tab ${active === tab.id ? 'is-active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {tab.badge !== undefined && <span className="set-tab-badge">{tab.badge}</span>}
        </button>
      ))}
    </div>
  )
}

/* ============================================================
   Small display pieces
   ============================================================ */

const TONES = ['neutral', 'cyan', 'green', 'amber', 'red', 'purple', 'blue']

export function Badge({ tone = 'neutral', children, className = '' }) {
  const t = TONES.includes(tone) ? tone : 'neutral'
  return <span className={`set-badge is-${t} ${className}`}>{children}</span>
}

export function InfoBanner({ tone = 'info', title, children, icon, className = '' }) {
  return (
    <div className={`set-banner is-${tone} ${className}`} role={tone === 'danger' || tone === 'warn' ? 'alert' : 'note'}>
      <span className="set-banner-icon">{icon || <InfoCircleIcon size={18} />}</span>
      <div className="set-banner-body">
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  )
}

export function StatCard({ label, value, hint, tone = 'neutral', icon }) {
  return (
    <div className={`set-stat is-${tone}`}>
      <div className="set-stat-top">
        <span className="set-stat-label">{label}</span>
        {icon && <span className="set-stat-icon">{icon}</span>}
      </div>
      <div className="set-stat-value">{value}</div>
      {hint && <div className="set-stat-hint">{hint}</div>}
    </div>
  )
}

export function StatGrid({ cols = 4, children }) {
  return <div className={`set-stat-grid set-stat-cols-${cols}`}>{children}</div>
}

export function Progress({ value, tone = 'cyan' }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className={`set-progress is-${tone}`} role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100">
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function EmptyState({ icon, title, text, action, className = '' }) {
  return (
    <div className={`set-empty ${className}`}>
      {icon && <span className="set-empty-icon">{icon}</span>}
      <h4>{title}</h4>
      {text && <p>{text}</p>}
      {action && <div className="set-empty-action">{action}</div>}
    </div>
  )
}

export function IconButton({ label, onClick, children, tone = 'neutral', disabled, className = '', type = 'button' }) {
  return (
    <button
      type={type}
      className={`set-iconbtn is-${tone} ${className}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  )
}

export function StarButton({ active, onClick, label = 'Set as default', disabled }) {
  return (
    <button
      type="button"
      className={`set-iconbtn is-star ${active ? 'is-on' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      <StarIcon size={16} />
    </button>
  )
}

export function CopyButton({ text, label = 'Copy' }) {
  const { toast } = useSettingsCtx()
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(String(text))
      } else {
        const area = document.createElement('textarea')
        area.value = String(text)
        document.body.appendChild(area)
        area.select()
        document.execCommand('copy')
        area.remove()
      }
      setCopied(true)
      toast?.('Copied to clipboard')
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast?.('Could not copy')
    }
  }
  return (
    <button
      type="button"
      className={`set-iconbtn is-copy ${copied ? 'is-on' : ''}`}
      onClick={handleCopy}
      aria-label={label}
      title={label}
    >
      {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
    </button>
  )
}

/* ============================================================
   Accordion
   ============================================================ */

export function Accordion({
  title,
  subtitle,
  count,
  right,
  children,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  className = '',
  headClassName = '',
}) {
  const [internal, setInternal] = useState(defaultOpen)
  const open = controlledOpen === undefined ? internal : controlledOpen
  const toggle = () => {
    const next = !open
    if (controlledOpen === undefined) setInternal(next)
    onToggle?.(next)
  }
  return (
    <div className={`set-acc ${open ? 'is-open' : ''} ${className}`}>
      <div className={`set-acc-head ${headClassName}`}>
        <button type="button" className="set-acc-trigger" onClick={toggle} aria-expanded={open}>
          <span className="set-acc-title">
            {title}
            {count !== undefined && <span className="set-acc-count">{count}</span>}
          </span>
          {subtitle && <span className="set-acc-sub">{subtitle}</span>}
        </button>
        <div className="set-acc-right">
          {right}
          <button type="button" className="set-acc-chevron" onClick={toggle} aria-label={open ? 'Collapse' : 'Expand'}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>
      {open && <div className="set-acc-body">{children}</div>}
    </div>
  )
}

/* ============================================================
   Modal
   ============================================================ */

export function Modal({ open, onClose, title, subtitle, size = 'md', footer, children, className = '' }) {
  const panelRef = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div
      className="set-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.()
      }}
    >
      <div className={`set-modal is-${size} ${className}`} role="dialog" aria-modal="true" aria-label={title} ref={panelRef}>
        <header className="set-modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="set-modal-close">
            <XIcon size={18} />
          </IconButton>
        </header>
        <div className="set-modal-body">{children}</div>
        {footer && <footer className="set-modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

export function TutorialLink() {
  return null
}

export function TutorialModal({ open, onClose, title = 'Tutorial', subtitle, steps = [], tip, children }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size="sm"
      footer={
        <button type="button" className="set-btn is-primary" onClick={onClose}>
          Got it
        </button>
      }
    >
      <div className="set-stack">
        {steps.length > 0 && (
          <ol className="set-tutorial-steps">
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        )}
        {tip && (
          <InfoBanner tone="tip">
            <p>{tip}</p>
          </InfoBanner>
        )}
        {children}
      </div>
    </Modal>
  )
}

/* ============================================================
   Rich text editor (lightweight)
   ============================================================ */

const RTE_ACTIONS = [
  { cmd: 'bold', label: 'Bold', title: 'Bold', className: 'is-b' },
  { cmd: 'italic', label: 'Italic', title: 'Italic', className: 'is-i' },
  { cmd: 'underline', label: 'Underline', title: 'Underline', className: 'is-u' },
  { cmd: 'insertUnorderedList', label: 'UL', title: 'Bulleted list' },
  { cmd: 'insertOrderedList', label: 'OL', title: 'Numbered list' },
  { cmd: 'removeFormat', label: 'Clear', title: 'Clear formatting' },
  { cmd: 'code', label: 'Code', title: 'Code', className: 'is-code' },
]

export function RichText({ value, onChange, placeholder, minHeight = 96 }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (el && el.innerHTML !== (value || '')) el.innerHTML = value || ''
  }, [value])
  const exec = (cmd) => {
    ref.current?.focus()
    try {
      if (cmd === 'code') {
        const selection = window.getSelection()
        const selected = selection && selection.rangeCount ? String(selection) : ''
        document.execCommand('insertHTML', false, `<code>${selected || 'code'}</code>`)
      } else {
        document.execCommand(cmd, false, null)
      }
    } catch {
      // execCommand is best-effort in some browsers.
    }
    if (ref.current) onChange(ref.current.innerHTML)
  }
  return (
    <div className="set-rte">
      <div className="set-rte-bar">
        {RTE_ACTIONS.map((action) => (
          <button
            key={action.cmd}
            type="button"
            className={`set-rte-btn ${action.className || ''}`}
            title={action.title}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => exec(action.cmd)}
          >
            {action.label}
          </button>
        ))}
      </div>
      <div
        ref={ref}
        className="set-rte-area"
        contentEditable
        suppressContentEditableWarning
        style={{ minHeight }}
        data-placeholder={placeholder || ''}
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
      />
    </div>
  )
}

/* ============================================================
   Table helpers
   ============================================================ */

export function TableWrap({ children, className = '' }) {
  return (
    <div className={`set-table-wrap ${className}`}>
      <table className="set-table">{children}</table>
    </div>
  )
}

export function Pagination({ from, to, total, page, pages, perPage, onPerPage, onPrev, onNext }) {
  return (
    <div className="set-pagination">
      <span>
        Showing {from}–{to} of {total}
      </span>
      <div className="set-pagination-right">
        <label className="set-inline-field">
          Per page
          <select
            className="set-input set-select is-sm"
            value={perPage}
            onChange={(event) => onPerPage(Number(event.target.value))}
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="set-btn is-ghost is-sm" onClick={onPrev} disabled={page <= 1}>
          Previous
        </button>
        <span className="set-page-indicator">
          Page {page} of {pages}
        </span>
        <button type="button" className="set-btn is-ghost is-sm" onClick={onNext} disabled={page >= pages}>
          Next
        </button>
      </div>
    </div>
  )
}
