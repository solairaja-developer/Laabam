import { useEffect, useState } from 'react'
import { BackspaceIcon, CalculatorIcon, XIcon } from './icons.jsx'

const INITIAL = {
  entry: '0',
  tokens: [],
  overwrite: true,
  justEvaluated: false,
  evalText: '',
  error: false,
}

const DISPLAY_OPS = ['+', '−', '×', '÷']
const KEY_TO_OP = { '+': '+', '-': '−', '*': '×', '/': '÷', x: '×', X: '×' }
const PRECEDENCE = { '+': 1, '−': 1, '×': 2, '÷': 2 }

function formatNumber(value) {
  if (!Number.isFinite(value)) return 'Error'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e15 || abs < 1e-9) {
    return value
      .toExponential(8)
      .replace(/\.?0+e/, 'e')
      .replace('e+', 'e')
  }
  return String(Number(value.toPrecision(12)))
}

function parseEntry(entry) {
  const value = Number(entry)
  return Number.isFinite(value) ? value : 0
}

function formatTokens(tokens) {
  return tokens.map((token) => (typeof token === 'number' ? formatNumber(token) : token)).join(' ')
}

/** Evaluates a token list such as [12, '+', 5, '×', 4] with × and ÷ applied before + and −. */
function evaluate(tokens) {
  const values = []
  const ops = []

  const apply = () => {
    const b = values.pop()
    const a = values.pop()
    const op = ops.pop()
    if (op === '+') values.push(a + b)
    else if (op === '−') values.push(a - b)
    else if (op === '×') values.push(a * b)
    else values.push(a / b)
  }

  for (const token of tokens) {
    if (typeof token === 'number') {
      values.push(token)
    } else {
      while (ops.length > 0 && PRECEDENCE[ops[ops.length - 1]] >= PRECEDENCE[token]) apply()
      ops.push(token)
    }
  }
  while (ops.length > 0) apply()

  return values[0]
}

function press(state, key) {
  /* ---------- digits ---------- */
  if (/^[0-9]$/.test(key)) {
    if (state.error || state.justEvaluated) return { ...INITIAL, entry: key, overwrite: false }
    if (state.overwrite) return { ...state, entry: key, overwrite: false }
    const next = state.entry === '0' ? key : state.entry + key
    if (next.replace(/[-.]/g, '').length > 14) return state
    return { ...state, entry: next }
  }

  /* ---------- operators ---------- */
  const op = KEY_TO_OP[key] || (DISPLAY_OPS.includes(key) ? key : null)
  if (op) {
    if (state.error) return state
    let tokens
    if (state.justEvaluated) {
      tokens = [parseEntry(state.entry), op]
    } else {
      tokens = state.tokens.slice()
      const last = tokens[tokens.length - 1]
      if (state.overwrite && typeof last === 'string') {
        tokens[tokens.length - 1] = op
      } else {
        tokens.push(parseEntry(state.entry))
        tokens.push(op)
      }
    }
    return { ...state, tokens, overwrite: true, justEvaluated: false, evalText: '' }
  }

  switch (key) {
    case 'AC':
      return INITIAL

    case 'DEL': {
      if (state.error) return INITIAL
      if (state.justEvaluated || state.overwrite) return state
      const next = state.entry.slice(0, -1)
      return { ...state, entry: next === '' || next === '-' ? '0' : next }
    }

    case '±': {
      if (state.error || state.entry === '0') return state
      const entry = state.entry.startsWith('-') ? state.entry.slice(1) : `-${state.entry}`
      if (state.justEvaluated) {
        return { ...state, entry, tokens: [], evalText: '', justEvaluated: false }
      }
      return { ...state, entry }
    }

    case '%': {
      if (state.error) return state
      const value = formatNumber(parseEntry(state.entry) / 100)
      if (state.justEvaluated) return { ...INITIAL, entry: value }
      const pendingOp =
        state.tokens.length > 0 && typeof state.tokens[state.tokens.length - 1] === 'string'
      return { ...state, entry: value, overwrite: !pendingOp }
    }

    case '.': {
      if (state.error || state.justEvaluated) return { ...INITIAL, entry: '0.', overwrite: false }
      if (state.overwrite) return { ...state, entry: '0.', overwrite: false }
      if (state.entry.includes('.')) return state
      return { ...state, entry: `${state.entry}.` }
    }

    case '=': {
      if (state.error || state.tokens.length === 0) return state
      const tokens = state.tokens.slice()
      if (state.overwrite) {
        // "=" pressed right after an operator: drop the dangling operator.
        if (typeof tokens[tokens.length - 1] === 'string') tokens.pop()
      } else {
        // The number being typed has not been committed to the token list yet.
        tokens.push(parseEntry(state.entry))
      }
      if (tokens.length === 0) return state

      const text = `${formatTokens(tokens)} =`
      const result = evaluate(tokens)

      if (!Number.isFinite(result)) {
        return { ...INITIAL, entry: 'Error', justEvaluated: true, evalText: text, error: true }
      }
      return {
        ...INITIAL,
        entry: formatNumber(result),
        justEvaluated: true,
        evalText: text,
      }
    }

    default:
      return state
  }
}

function expressionText(state) {
  if (state.tokens.length > 0) {
    const base = formatTokens(state.tokens)
    return state.overwrite ? base : `${base} ${state.entry}`
  }
  return state.justEvaluated ? state.evalText : ''
}

const KEYS = [
  { key: 'AC', label: 'AC', type: 'fn', aria: 'All clear' },
  { key: 'DEL', icon: BackspaceIcon, type: 'fn', aria: 'Backspace' },
  { key: '%', label: '%', type: 'fn', aria: 'Percent' },
  { key: '/', label: '÷', type: 'op', aria: 'Divide' },
  { key: '7', label: '7', type: 'num' },
  { key: '8', label: '8', type: 'num' },
  { key: '9', label: '9', type: 'num' },
  { key: '*', label: '×', type: 'op', aria: 'Multiply' },
  { key: '4', label: '4', type: 'num' },
  { key: '5', label: '5', type: 'num' },
  { key: '6', label: '6', type: 'num' },
  { key: '-', label: '−', type: 'op', aria: 'Subtract' },
  { key: '1', label: '1', type: 'num' },
  { key: '2', label: '2', type: 'num' },
  { key: '3', label: '3', type: 'num' },
  { key: '+', label: '+', type: 'op', aria: 'Add' },
  { key: '±', label: '±', type: 'num', aria: 'Toggle sign' },
  { key: '0', label: '0', type: 'num' },
  { key: '.', label: '.', type: 'num', aria: 'Decimal point' },
  { key: '=', label: '=', type: 'eq', aria: 'Equals' },
]

export default function Calculator({ open, onClose }) {
  const [state, setState] = useState(INITIAL)

  useEffect(() => {
    if (!open) return undefined

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const active = document.activeElement
      const tag = active?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active?.isContentEditable) {
        return
      }

      const k = event.key
      let key = null
      if (/^[0-9]$/.test(k)) key = k
      else if (k === '.' || k === ',') key = '.'
      else if (k === '+' || k === '-' || k === '%') key = k
      else if (k === '*' || k === 'x' || k === 'X') key = '*'
      else if (k === '/') key = '/'
      else if (k === 'Enter' || k === '=') key = '='
      else if (k === 'Backspace') key = 'DEL'
      else if (k === 'Delete' || k === 'c' || k === 'C') key = 'AC'
      if (!key) return

      event.preventDefault()
      setState((prev) => press(prev, key))
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  if (!open) return null

  const expr = expressionText(state)
  const activeOp =
    state.overwrite && state.tokens.length > 0 && typeof state.tokens[state.tokens.length - 1] === 'string'
      ? state.tokens[state.tokens.length - 1]
      : null
  const length = state.entry.length
  const valueClass = state.error ? ' is-error' : length > 13 ? ' is-sm' : length > 9 ? ' is-md' : ''

  return (
    <div className="calc-panel" role="dialog" aria-label="Calculator">
      <div className="calc-head">
        <span className="calc-title">
          <CalculatorIcon size={16} />
          Calculator
        </span>
        <button type="button" className="calc-close" onClick={onClose} aria-label="Close calculator">
          <XIcon size={16} />
        </button>
      </div>

      <div className="calc-display" aria-live="polite">
        <div className="calc-expr">{expr || '\u00A0'}</div>
        <div className={`calc-value${valueClass}`}>{state.entry}</div>
      </div>

      <div className="calc-keys">
        {KEYS.map((item) => {
          const KeyIcon = item.icon
          const isActiveOp = item.type === 'op' && activeOp === (KEY_TO_OP[item.key] || item.key)
          return (
            <button
              key={item.key}
              type="button"
              className={`calc-key calc-key-${item.type}${isActiveOp ? ' is-active' : ''}`}
              onClick={() => setState((prev) => press(prev, item.key))}
              aria-label={item.aria || item.label}
            >
              {KeyIcon ? <KeyIcon size={20} /> : item.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
