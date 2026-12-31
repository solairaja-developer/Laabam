import { useMemo, useState } from 'react'
import {
  Modal,
  SelectInput,
  TextInput as BaseTextInput,
  Toggle,
} from '../settings/ui.jsx'
import { ChevronDownIcon, ChevronRightIcon, PlusIcon, XIcon } from '../icons.jsx'

export function TextInput({ type, onWheel, ...props }) {
  return (
    <BaseTextInput
      type={type}
      onWheel={(e) => {
        if (type === 'number') e.currentTarget.blur()
        onWheel?.(e)
      }}
      {...props}
    />
  )
}

export function PageHeader({ title, subtitle, backLabel, onBack, actions }) {
  return (
    <div className="prd-header">
      <div className="prd-header-left">
        <h2 className="prd-title">{title}</h2>
        {subtitle && <p className="prd-subtitle">{subtitle}</p>}
      </div>
      <div className="prd-header-actions">
        {actions}
        {onBack && (
          <button type="button" className="set-btn set-btn-ghost" onClick={onBack}>
            {backLabel || '← BACK'}
          </button>
        )}
      </div>
    </div>
  )
}

export function TabBar({ tabs, active, onChange }) {
  return (
    <div className="prd-tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={`prd-tab ${active === tab.id ? 'is-active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export function StatusPill({ active, trueLabel = 'Active', falseLabel = 'Inactive', tone }) {
  const resolvedTone = tone || (active ? 'green' : 'neutral')
  return (
    <span className={`set-badge is-${resolvedTone}`}>
      {typeof active === 'boolean' ? (active ? trueLabel : falseLabel) : trueLabel}
    </span>
  )
}

export function FormField({ label, required, hint, children, className = '' }) {
  return (
    <div className={`prd-field ${className}`}>
      {label && (
        <label className="prd-label">
          <span>{label}</span>
          {required && <span className="prd-req">*</span>}
        </label>
      )}
      {children}
      {hint && <p className="prd-hint">{hint}</p>}
    </div>
  )
}

export function SearchableSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Type to search...',
  onAddNew,
  addNewLabel = '+ Add New',
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const selected = options.find((opt) => opt.value === value)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((opt) => opt.label.toLowerCase().includes(q))
  }, [options, query])

  return (
    <div className="prd-combo">
      <div className="prd-combo-row">
        <button
          type="button"
          disabled={disabled}
          className="set-input prd-combo-trigger"
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className={selected ? '' : 'prd-muted'}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDownIcon size={15} />
        </button>
        {onAddNew && (
          <button
            type="button"
            className="set-btn set-btn-ghost prd-add-inline"
            onClick={onAddNew}
            title={addNewLabel}
          >
            <PlusIcon size={14} />
            <span>{addNewLabel.replace(/^\+\s*/, '')}</span>
          </button>
        )}
      </div>

      {open && !disabled && (
        <div className="prd-combo-menu">
          <div className="prd-combo-search">
            <TextInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              autoFocus
            />
            {query && (
              <button
                type="button"
                className="prd-combo-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <XIcon size={13} />
              </button>
            )}
          </div>
          <ul className="prd-combo-list">
            {filtered.length === 0 ? (
              <li className="prd-combo-empty">No matches found</li>
            ) : (
              filtered.map((opt) => (
                <li key={opt.value}>
                  <button
                    type="button"
                    className={`prd-combo-option ${opt.value === value ? 'is-selected' : ''}`}
                    onClick={() => {
                      onChange(opt.value)
                      setOpen(false)
                      setQuery('')
                    }}
                  >
                    {opt.label}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  )
}

export function SwitchField({ label, hint, checked, onChange, disabled }) {
  return (
    <div className="prd-switch-field">
      <div>
        <div className="prd-switch-label">{label}</div>
        {hint && <div className="prd-hint">{hint}</div>}
      </div>
      <Toggle checked={checked} onChange={onChange} disabled={disabled} label={label} />
    </div>
  )
}

export function TutorialModal({ open, onClose, title, steps = [] }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title || 'Quick Tutorial'}
      footer={
        <button type="button" className="set-btn set-btn-primary" onClick={onClose}>
          Got it
        </button>
      }
    >
      <div className="prd-tutorial-list">
        {steps.map((step, idx) => (
          <div key={idx} className="prd-tutorial-step">
            <span className="prd-tutorial-num">{idx + 1}</span>
            <span>{step}</span>
          </div>
        ))}
      </div>
    </Modal>
  )
}

export function LinkPill({ label, onClick, icon: Icon }) {
  return (
    <button type="button" className="set-btn set-btn-ghost prd-link-pill" onClick={onClick}>
      {Icon && <Icon size={14} />}
      <span>{label}</span>
      <ChevronRightIcon size={13} />
    </button>
  )
}

export function useAsyncSubmit() {
  const [submitting, setSubmitting] = useState(false)
  const run = async (fn) => {
    if (submitting) return
    setSubmitting(true)
    try {
      await fn()
    } catch (err) {
      setSubmitting(false)
      window.alert(err?.message || 'Something went wrong. Please try again.')
      return false
    }
    setSubmitting(false)
    return true
  }
  return { submitting, run }
}

export { Modal, SelectInput }
