import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BarChartIcon,
  BookOpenIcon,
  CalendarIcon,
  CheckCircleFilledIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CircleIcon,
  ClockIcon,
  CoinsIcon,
  CreditCardIcon,
  FileTextIcon,
  IndianRupeeIcon,
  LandmarkIcon,
  LayoutIcon,
  LineChartIcon,
  PieChartIcon,
  PlusIcon,
  RefreshIcon,
  SlidersIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
} from './icons.jsx'

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const HIDDEN_KEY = 'lb_dash_hidden_sections'

function currentFyStart() {
  const now = new Date()
  return now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
}

const fyLabel = (start) => `${start}-${start + 1}`
const fyRange = (start) => `01 Apr ${start} – 31 Mar ${start + 1}`

const moneyFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const formatMoney = (value) => `₹${moneyFormatter.format(Number(value) || 0)}`

function fyMonths(startYear) {
  return Array.from({ length: 12 }, (_, i) => {
    const monthIndex = (3 + i) % 12
    const year = startYear + Math.floor((3 + i) / 12)
    return { short: MONTHS[monthIndex], label: `${MONTHS[monthIndex]} ${year}` }
  })
}

function lastTwelveMonths() {
  const now = new Date()
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)
    return { short: MONTHS[d.getMonth()], label: `${MONTHS[d.getMonth()]} ${d.getFullYear()}` }
  })
}

/*
 * The backend currently stores accounts and companies only, so every figure below is the real
 * zero / empty state. When invoices, bank accounts, payments and journals are added to the API,
 * replace this object with the fetched summary — the UI already renders values and lists.
 */
const OVERVIEW_DATA = {
  totalRevenue: 0,
  outstandingInvoices: 0,
  unpaidInvoiceCount: 0,
  totalBankBalance: 0,
  bankAccountCount: 0,
  netProfit: 0,
  overdueAmount: 0,
  outstandingSalary: 0,
  netCashFlow: 0,
  cashIn: 0,
  cashOut: 0,
  totalAssets: 0,
  liabilities: 0,
  invoiceStatus: {
    overdue: 0,
    notPaid: 0,
    partiallyPaid: 0,
    fullyPaid: 0,
    draft: 0,
    totalInvoiced: 0,
    due: 0,
  },
  incomeThisYear: 0,
  expenseThisYear: 0,
  incomeLastYear: 0,
  expenseLastYear: 0,
  monthlyRevenue: Array(12).fill(0),
  monthlyExpenses: Array(12).fill(0),
  cashInflow: Array(12).fill(0),
  cashOutflow: Array(12).fill(0),
  netCashFlowMonthly: Array(12).fill(0),
}

const INVOICE_STATUSES = [
  { id: 'overdue', label: 'Overdue', color: 'var(--status-overdue)' },
  { id: 'notPaid', label: 'Not paid', color: 'var(--status-unpaid)' },
  { id: 'partiallyPaid', label: 'Partially paid', color: 'var(--status-partial)' },
  { id: 'fullyPaid', label: 'Fully paid', color: 'var(--status-paid)' },
  { id: 'draft', label: 'Draft', color: 'var(--status-draft)' },
]

const SECTIONS = [
  {
    id: 'getting-started',
    label: 'Getting started',
    description: 'Setup checklist for your business',
    icon: CheckCircleIcon,
  },
  {
    id: 'kpis',
    label: 'Key metrics',
    description: 'Revenue, invoices, bank balance, net profit',
    icon: IndianRupeeIcon,
  },
  {
    id: 'invoice-overview',
    label: 'Invoice Overview',
    description: 'Invoice status and totals for the period',
    icon: FileTextIcon,
  },
  {
    id: 'income-expenses',
    label: 'Income vs Expenses',
    description: 'Donut comparison across financial years',
    icon: PieChartIcon,
  },
  {
    id: 'revenue-expenses',
    label: 'Revenue vs Expenses',
    description: 'Monthly revenue and expense chart',
    icon: BarChartIcon,
  },
  {
    id: 'cash-flow',
    label: 'Cash Flow Trend',
    description: 'Inflow, outflow and net cash flow (12 months)',
    icon: LineChartIcon,
  },
  {
    id: 'more-metrics',
    label: 'More metrics',
    description: 'Overdue, salary, net cash flow and total assets',
    icon: WalletIcon,
  },
  {
    id: 'bank-accounts',
    label: 'Bank Accounts',
    description: 'Connected bank accounts',
    icon: LandmarkIcon,
  },
  {
    id: 'journal-entries',
    label: 'Recent Journal Entries',
    description: 'Latest manual journal entries',
    icon: BookOpenIcon,
  },
  {
    id: 'recent-invoices',
    label: 'Recent Invoices',
    description: 'Latest invoices created',
    icon: FileTextIcon,
  },
  {
    id: 'recent-payments',
    label: 'Recent Payments',
    description: 'Latest customer payments',
    icon: CreditCardIcon,
  },
  {
    id: 'top-customers',
    label: 'Top Customers by Revenue',
    description: 'Customers ranked by revenue',
    icon: UsersIcon,
  },
]

function readHiddenSections() {
  try {
    const raw = JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((id) => SECTIONS.some((s) => s.id === id)) : []
  } catch {
    return []
  }
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function KpiCard({ label, value, sub, icon: Icon, tone }) {
  return (
    <article className="ov-kpi">
      <div className="ov-kpi-top">
        <span className="ov-kpi-label">{label}</span>
        <span className={`ov-kpi-icon is-${tone}`} aria-hidden="true">
          <Icon size={18} />
        </span>
      </div>
      <p className="ov-kpi-value">{formatMoney(value)}</p>
      {sub && <p className="ov-kpi-sub">{sub}</p>}
    </article>
  )
}

function LegendItem({ color, label, dot = false }) {
  return (
    <span className="ov-legend-item">
      <span className={dot ? 'ov-legend-dot' : 'ov-legend-swatch'} style={{ background: color }} />
      {label}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Charts                                                              */
/* ------------------------------------------------------------------ */

function RevenueExpenseChart({ startYear, revenue, expenses }) {
  const W = 760
  const H = 256
  const PAD = { l: 52, r: 14, t: 14, b: 62 }
  const plotW = W - PAD.l - PAD.r
  const plotH = H - PAD.t - PAD.b
  const baseY = PAD.t + plotH
  const peak = Math.max(5000, ...revenue, ...expenses)
  const yMax = Math.ceil(peak / 5) * 5
  const step = yMax / 5
  const months = fyMonths(startYear)
  const x = (i) => PAD.l + (plotW / 12) * (i + 0.5)
  const y = (v) => PAD.t + plotH - (v / yMax) * plotH
  const slots = plotW / 12
  const barW = Math.min(14, slots / 3.2)
  const ticks = Array.from({ length: 6 }, (_, i) => i * step)
  const tickLabel = (v) => {
    if (v === 0) return '₹0'
    if (v >= 10000000) return `₹${v / 10000000}Cr`
    if (v >= 100000) return `₹${v / 100000}L`
    return `₹${Math.round(v / 1000)}K`
  }

  return (
    <div className="ov-chart-wrap">
      <svg
        className="ov-chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Revenue vs expenses for financial year ${fyLabel(startYear)}`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="ov-chart-grid" />
            <text x={PAD.l - 9} y={y(t) + 3.5} textAnchor="end" className="ov-chart-text">
              {tickLabel(t)}
            </text>
          </g>
        ))}
        <line x1={PAD.l} x2={W - PAD.r} y1={baseY} y2={baseY} className="ov-chart-axis" />
        {months.map((m, i) => (
          <text
            key={m.label}
            x={x(i)}
            y={baseY + 15}
            textAnchor="end"
            transform={`rotate(-45 ${x(i)} ${baseY + 15})`}
            className="ov-chart-text"
          >
            {m.label}
          </text>
        ))}
        {months.map((m, i) => (
          <g key={m.label}>
            {revenue[i] > 0 && (
              <rect
                x={x(i) - barW - 1.5}
                y={y(revenue[i])}
                width={barW}
                height={Math.max(0, baseY - y(revenue[i]))}
                rx="3"
                fill="var(--chart-revenue)"
              />
            )}
            {expenses[i] > 0 && (
              <rect
                x={x(i) + 1.5}
                y={y(expenses[i])}
                width={barW}
                height={Math.max(0, baseY - y(expenses[i]))}
                rx="3"
                fill="var(--chart-outflow)"
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

function CashFlowChart({ inflow, outflow, net }) {
  const W = 760
  const H = 256
  const PAD = { l: 52, r: 14, t: 14, b: 62 }
  const plotW = W - PAD.l - PAD.r
  const plotH = H - PAD.t - PAD.b
  const baseY = PAD.t + plotH
  const peak = Math.max(5000, ...inflow, ...outflow, ...net)
  const yMax = Math.ceil(peak / 5) * 5
  const step = yMax / 5
  const months = lastTwelveMonths()
  const x = (i) => PAD.l + (plotW / 12) * (i + 0.5)
  const y = (v) => PAD.t + plotH - (v / yMax) * plotH
  const ticks = Array.from({ length: 6 }, (_, i) => i * step)
  const tickLabel = (v) => (v === 0 ? '₹0' : `₹${Math.round(v / 1000)}K`)
  const points = (series) => series.map((v, i) => `${x(i)},${y(v)}`).join(' ')

  return (
    <div className="ov-chart-wrap">
      <svg className="ov-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cash flow trend for the last 12 months">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="ov-chart-grid" />
            <text x={PAD.l - 9} y={y(t) + 3.5} textAnchor="end" className="ov-chart-text">
              {tickLabel(t)}
            </text>
          </g>
        ))}
        <line x1={PAD.l} x2={W - PAD.r} y1={baseY} y2={baseY} className="ov-chart-axis" />
        {months.map((m, i) => (
          <text
            key={m.label}
            x={x(i)}
            y={baseY + 15}
            textAnchor="end"
            transform={`rotate(-45 ${x(i)} ${baseY + 15})`}
            className="ov-chart-text"
          >
            {m.label}
          </text>
        ))}
        <polyline points={points(inflow)} className="ov-line ov-line-inflow" />
        <polyline points={points(outflow)} className="ov-line ov-line-outflow" />
        <polyline points={points(net)} className="ov-line ov-line-net" />
        {net.map((v, i) => (
          <circle key={months[i].label} cx={x(i)} cy={y(v)} r="3.2" className="ov-dot-node" />
        ))}
      </svg>
    </div>
  )
}

function MiniBars({ startYear, values }) {
  const W = 760
  const H = 92
  const PAD = { l: 6, r: 6, t: 10, b: 22 }
  const plotW = W - PAD.l - PAD.r
  const baseY = H - PAD.b
  const topY = PAD.t
  const peak = Math.max(1, ...values)
  const months = fyMonths(startYear)
  const x = (i) => PAD.l + (plotW / 12) * (i + 0.5)
  const slots = plotW / 12
  const barW = Math.min(22, slots * 0.52)

  return (
    <svg className="ov-chart ov-chart-mini" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Invoiced amount over the last 12 months">
      <line x1={PAD.l} x2={W - PAD.r} y1={baseY} y2={baseY} className="ov-chart-axis" />
      <line x1={PAD.l} x2={W - PAD.r} y1={topY} y2={topY} className="ov-chart-grid" />
      {values.map((v, i) =>
        v > 0 ? (
          <rect
            key={months[i].label}
            x={x(i) - barW / 2}
            y={baseY - (v / peak) * (baseY - topY)}
            width={barW}
            height={(v / peak) * (baseY - topY)}
            rx="3"
            fill="var(--chart-net)"
          />
        ) : null,
      )}
      {months.map((m, i) => (
        <text key={m.label} x={x(i)} y={H - 6} textAnchor="middle" className="ov-chart-text ov-chart-text-xs">
          {m.short}
        </text>
      ))}
    </svg>
  )
}

function Donut({ income, expense }) {
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const total = income + expense
  const segments = []
  if (total > 0) {
    const incomeLen = (income / total) * circumference
    const expenseLen = (expense / total) * circumference
    segments.push({ color: 'var(--chart-income)', len: incomeLen, offset: 0 })
    segments.push({ color: 'var(--chart-expense)', len: expenseLen, offset: incomeLen })
  }

  return (
    <svg
      className="ov-donut"
      viewBox="0 0 120 120"
      role="img"
      aria-label={total > 0 ? 'Income and expenses breakdown' : 'No income or expenses recorded'}
    >
      <circle cx="60" cy="60" r={radius} className="ov-donut-track" />
      {segments.map((segment) => (
        <circle
          key={segment.color}
          cx="60"
          cy="60"
          r={radius}
          className="ov-donut-seg"
          stroke={segment.color}
          strokeDasharray={`${segment.len} ${circumference - segment.len}`}
          strokeDashoffset={-segment.offset}
          transform="rotate(-90 60 60)"
        />
      ))}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

function GettingStarted({ company, user, onNavigate, onHide }) {
  const items = useMemo(
    () => [
      { id: 'business', label: 'Business created', done: true },
      {
        id: 'gstin',
        label: 'GSTIN, address and logo on the bill',
        done: Boolean(company.gstin),
        view: 'settings',
      },
      {
        id: 'email',
        label: 'Your email, for receipts and sign-in',
        done: Boolean(user?.email),
      },
      {
        id: 'opening',
        label: 'Opening balances: cash, bank, dues',
        done: false,
        tag: 'Not needed',
        view: 'opening-balances',
      },
      {
        id: 'invite',
        label: 'Invite your accountant or staff',
        done: false,
        tag: 'Not needed',
        view: 'team',
      },
      { id: 'first-invoice', label: 'Your first invoice', done: false, view: 'invoices' },
      { id: 'products', label: 'Your products and services', done: false, view: 'products' },
      {
        id: 'customers',
        label: 'Customers: add as you bill, or from Excel',
        done: false,
        view: 'customers',
      },
      {
        id: 'bank',
        label: 'Bank account or UPI, so customers can pay you',
        done: false,
        view: 'bank-accounts',
      },
    ],
    [company.gstin, user?.email],
  )
  const completed = items.filter((item) => item.done).length

  return (
    <section className="ov-card gs-card" aria-label="Getting started">
      <div className="gs-head">
        <h2 className="gs-title">Getting started</h2>
        <span className="gs-count">
          {completed} of {items.length} completed
        </span>
      </div>

      <ul className="gs-grid">
        {items.map((item) => (
          <li key={item.id} className="gs-item">
            {item.done ? (
              <span className="gs-row is-static">
                <span className="gs-check is-done" aria-hidden="true">
                  <CheckCircleFilledIcon size={17} />
                </span>
                <span className="gs-label">{item.label}</span>
                <span className="sr-only">Completed</span>
              </span>
            ) : (
              <button type="button" className="gs-row" onClick={() => onNavigate(item.view)}>
                <span className="gs-check" aria-hidden="true">
                  <CircleIcon size={17} />
                </span>
                <span className="gs-label">{item.label}</span>
                {item.tag ? (
                  <span className="gs-tag">{item.tag}</span>
                ) : (
                  <ChevronRightIcon size={15} className="gs-chevron" />
                )}
              </button>
            )}
          </li>
        ))}
      </ul>

      <button type="button" className="gs-hide" onClick={onHide}>
        Hide this
      </button>
    </section>
  )
}

function InvoiceOverview({ startYear }) {
  const status = OVERVIEW_DATA.invoiceStatus
  const total = Math.max(status.totalInvoiced, 1)
  const values = INVOICE_STATUSES.map((s) => status[s.id] || 0)
  const lastTwelve = Array(12).fill(0)

  return (
    <section className="ov-card" aria-label="Invoice Overview">
      <div className="ov-card-head">
        <div className="ov-card-title">
          <span className="ov-card-icon" aria-hidden="true">
            <FileTextIcon size={18} />
          </span>
          <div>
            <h2>Invoice Overview</h2>
            <p className="ov-card-sub">
              <CalendarIcon size={13} />
              {fyRange(startYear)}
            </p>
          </div>
        </div>
      </div>

      <ul className="ov-invoice-list">
        {INVOICE_STATUSES.map((s, i) => {
          const value = values[i]
          return (
            <li key={s.id} className="ov-invoice-row">
              <span className="ov-dot" style={{ background: s.color }} aria-hidden="true" />
              <span className="ov-invoice-name">{s.label}</span>
              <span className="ov-invoice-track" aria-hidden="true">
                <span
                  className="ov-invoice-fill"
                  style={{ width: `${Math.min(100, (value / total) * 100)}%`, background: s.color }}
                />
              </span>
              <span className="ov-invoice-amount">{formatMoney(value)}</span>
            </li>
          )
        })}
      </ul>

      <div className="ov-invoice-summary">
        <div className="ov-invoice-stat">
          <span>Total invoiced (inc. tax)</span>
          <strong>{formatMoney(status.totalInvoiced)}</strong>
        </div>
        <div className="ov-invoice-stat">
          <span>Due</span>
          <strong>{formatMoney(status.due)}</strong>
        </div>
      </div>

      <div className="ov-mini-head">
        <span>Last 12 months</span>
        <span>{formatMoney(lastTwelve.reduce((a, b) => a + b, 0))}</span>
      </div>
      <MiniBars startYear={startYear} values={lastTwelve} />
    </section>
  )
}

function IncomeVsExpenses({ startYear }) {
  const thisLabel = fyLabel(startYear)
  const lastYear = startYear - 1
  const lastLabel = fyLabel(lastYear)

  const rows = [
    {
      key: 'this',
      label: `This Year - ${thisLabel}`,
      income: OVERVIEW_DATA.incomeThisYear,
      expense: OVERVIEW_DATA.expenseThisYear,
    },
    {
      key: 'last',
      label: `Last Year - ${lastLabel}`,
      income: OVERVIEW_DATA.incomeLastYear,
      expense: OVERVIEW_DATA.expenseLastYear,
    },
  ]

  return (
    <section className="ov-card" aria-label="Income vs Expenses">
      <div className="ov-card-head">
        <div className="ov-card-title">
          <span className="ov-card-icon" aria-hidden="true">
            <PieChartIcon size={18} />
          </span>
          <div>
            <h2>Income vs Expenses</h2>
          </div>
        </div>
      </div>

      <div className="ov-compare-grid">
        {rows.map((row) => (
          <div key={row.key} className="ov-compare-item">
            <Donut income={row.income} expense={row.expense} />
            <div className="ov-compare-info">
              <p className="ov-compare-label">{row.label}</p>
              <ul className="ov-compare-list">
                <li>
                  <span className="ov-legend-dot" style={{ background: 'var(--chart-income)' }} />
                  Income
                  <strong>{formatMoney(row.income)}</strong>
                </li>
                <li>
                  <span className="ov-legend-dot" style={{ background: 'var(--chart-expense)' }} />
                  Expenses
                  <strong>{formatMoney(row.expense)}</strong>
                </li>
              </ul>
            </div>
          </div>
        ))}
      </div>

      <p className="ov-footnote">
        Last 2 Financial Years: {lastLabel} &amp; {thisLabel}
      </p>
    </section>
  )
}

function RevenueVsExpenses({ startYear }) {
  return (
    <section className="ov-card" aria-label="Revenue vs Expenses">
      <div className="ov-card-head">
        <div className="ov-card-title">
          <span className="ov-card-icon" aria-hidden="true">
            <BarChartIcon size={18} />
          </span>
          <div>
            <h2>Revenue vs Expenses (Financial Year: {fyLabel(startYear)})</h2>
          </div>
        </div>
      </div>

      <div className="ov-legend">
        <LegendItem color="var(--chart-revenue)" label="Revenue" />
        <LegendItem color="var(--chart-outflow)" label="Expenses" />
      </div>

      <RevenueExpenseChart
        startYear={startYear}
        revenue={OVERVIEW_DATA.monthlyRevenue}
        expenses={OVERVIEW_DATA.monthlyExpenses}
      />
    </section>
  )
}

function CashFlowTrend() {
  return (
    <section className="ov-card" aria-label="Cash Flow Trend">
      <div className="ov-card-head">
        <div className="ov-card-title">
          <span className="ov-card-icon" aria-hidden="true">
            <LineChartIcon size={18} />
          </span>
          <div>
            <h2>Cash Flow Trend (Last 12 Months)</h2>
          </div>
        </div>
      </div>

      <div className="ov-legend">
        <LegendItem color="var(--chart-inflow)" label="Cash Inflow" />
        <LegendItem color="var(--chart-outflow)" label="Cash Outflow" />
        <LegendItem color="var(--chart-net)" label="Net Cash Flow" />
      </div>

      <CashFlowChart
        inflow={OVERVIEW_DATA.cashInflow}
        outflow={OVERVIEW_DATA.cashOutflow}
        net={OVERVIEW_DATA.netCashFlowMonthly}
      />
    </section>
  )
}

function EmptyListCard({ title, icon: Icon, emptyTitle, emptyText, ctaLabel, onCta, onViewAll }) {
  return (
    <section className="ov-card ov-list-card" aria-label={title}>
      <div className="ov-card-head">
        <div className="ov-card-title">
          <div>
            <h2>{title}</h2>
          </div>
        </div>
        <button type="button" className="ov-link-btn" onClick={onViewAll}>
          View all
          <ChevronRightIcon size={14} />
        </button>
      </div>

      <div className="ov-empty">
        <span className="ov-empty-icon" aria-hidden="true">
          <Icon size={26} />
        </span>
        <h3>{emptyTitle}</h3>
        {emptyText && <p>{emptyText}</p>}
        {ctaLabel && (
          <button type="button" className="ov-empty-btn" onClick={onCta}>
            <PlusIcon size={16} />
            {ctaLabel}
          </button>
        )}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Main overview                                                       */
/* ------------------------------------------------------------------ */

export default function DashboardOverview({ company, user, onNavigate, onToast }) {
  const FY_START = useMemo(() => currentFyStart(), [])
  const [period, setPeriod] = useState(FY_START)
  const [periodOpen, setPeriodOpen] = useState(false)
  const [tab, setTab] = useState('overview')
  const [refreshing, setRefreshing] = useState(false)
  const [hidden, setHidden] = useState(readHiddenSections)
  const periodRef = useRef(null)
  const refreshTimer = useRef(null)

  const periodOptions = useMemo(
    () => [FY_START, FY_START - 1, FY_START - 2].map((start) => ({ start, label: fyLabel(start) })),
    [FY_START],
  )

  useEffect(() => () => clearTimeout(refreshTimer.current), [])

  useEffect(() => {
    if (!periodOpen) return undefined
    const handlePointerDown = (event) => {
      if (periodRef.current && !periodRef.current.contains(event.target)) setPeriodOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setPeriodOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [periodOpen])

  const persistHidden = (next) => {
    setHidden(next)
    try {
      localStorage.setItem(HIDDEN_KEY, JSON.stringify(next))
    } catch {
      // ignore storage errors
    }
  }
  const toggleSection = (id) => {
    persistHidden(hidden.includes(id) ? hidden.filter((item) => item !== id) : [...hidden, id])
  }
  const show = (id) => !hidden.includes(id)
  const resetSections = () => persistHidden([])

  const handleRefresh = () => {
    if (refreshing) return
    setRefreshing(true)
    refreshTimer.current = setTimeout(() => {
      setRefreshing(false)
      onToast('Dashboard is up to date')
    }, 600)
  }

  const anyVisible = SECTIONS.some((section) => show(section.id))

  return (
    <div className="view ov-view">
      <div className="view-head ov-head">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="ov-subtitle">Welcome! Here&apos;s your business overview.</p>
        </div>
      </div>

      <div className="ov-toolbar">
        <div className="ov-period-wrap" ref={periodRef}>
          <button
            type="button"
            className={`ov-period-btn${periodOpen ? ' is-open' : ''}`}
            onClick={() => setPeriodOpen((open) => !open)}
            aria-haspopup="listbox"
            aria-expanded={periodOpen}
            aria-label={`Period: ${fyLabel(period)}`}
          >
            <span className="ov-period-icon" aria-hidden="true">
              <CalendarIcon size={17} />
            </span>
            <span className="ov-period-text">
              <span className="ov-period-label">Period</span>
              <span className="ov-period-value">{fyLabel(period)}</span>
            </span>
            <ChevronDownIcon size={15} className="ov-period-chevron" />
          </button>

          {periodOpen && (
            <div className="ov-period-menu" role="listbox" aria-label="Financial year">
              {periodOptions.map((option) => {
                const active = option.start === period
                return (
                  <button
                    key={option.start}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`ov-period-option${active ? ' is-active' : ''}`}
                    onClick={() => {
                      setPeriod(option.start)
                      setPeriodOpen(false)
                    }}
                  >
                    <span>
                      <strong>FY {option.label}</strong>
                      <small>{fyRange(option.start)}</small>
                    </span>
                    {active && <CheckIcon size={15} />}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <button type="button" className="ov-tool-btn" onClick={handleRefresh}>
          <RefreshIcon size={17} className={refreshing ? 'is-spinning' : undefined} />
          Refresh
        </button>

        <button
          type="button"
          className={`ov-tool-btn${tab === 'overview' ? ' is-active' : ''}`}
          onClick={() => setTab('overview')}
          aria-pressed={tab === 'overview'}
        >
          <LayoutIcon size={17} />
          Business overview
        </button>

        <button
          type="button"
          className={`ov-tool-btn${tab === 'customise' ? ' is-active' : ''}`}
          onClick={() => setTab('customise')}
          aria-pressed={tab === 'customise'}
        >
          <SlidersIcon size={17} />
          Customise dashboard
        </button>
      </div>

      <button type="button" className="ov-new-invoice" onClick={() => onNavigate('invoices')}>
        <PlusIcon size={17} />
        New Invoice
      </button>

      {tab === 'customise' ? (
        <section className="ov-card ov-customise" aria-label="Customise dashboard">
          <div className="ov-card-head">
            <div className="ov-card-title">
              <span className="ov-card-icon" aria-hidden="true">
                <SlidersIcon size={18} />
              </span>
              <div>
                <h2>Customise dashboard</h2>
              </div>
            </div>
            <button type="button" className="ov-link-btn" onClick={resetSections}>
              <RefreshIcon size={14} />
              Reset to default
            </button>
          </div>
          <p className="ov-customise-intro">
            Choose which sections appear in your business overview. Your choices are saved in this
            browser.
          </p>
          <ul className="ov-toggle-grid">
            {SECTIONS.map((section) => {
              const Icon = section.icon
              return (
                <li key={section.id}>
                  <label className="ov-toggle">
                    <span className="ov-toggle-icon" aria-hidden="true">
                      <Icon size={17} />
                    </span>
                    <span className="ov-toggle-text">
                      <span className="ov-toggle-title">{section.label}</span>
                      <span className="ov-toggle-sub">{section.description}</span>
                    </span>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={show(section.id)}
                      onChange={() => toggleSection(section.id)}
                    />
                    <span className="ov-switch" aria-hidden="true" />
                  </label>
                </li>
              )
            })}
          </ul>
        </section>
      ) : (
        <div className="ov-stack">
          {show('getting-started') && (
            <GettingStarted
              company={company}
              user={user}
              onNavigate={onNavigate}
              onHide={() => toggleSection('getting-started')}
            />
          )}

          {show('kpis') && (
            <section className="ov-kpi-grid" aria-label="Key metrics">
              <KpiCard
                label="Total Revenue"
                value={OVERVIEW_DATA.totalRevenue}
                icon={IndianRupeeIcon}
                tone="green"
              />
              <KpiCard
                label="Outstanding Invoices"
                value={OVERVIEW_DATA.outstandingInvoices}
                sub={`${OVERVIEW_DATA.unpaidInvoiceCount} unpaid invoices, all time`}
                icon={FileTextIcon}
                tone="amber"
              />
              <KpiCard
                label="Total Bank Balance"
                value={OVERVIEW_DATA.totalBankBalance}
                sub={`${OVERVIEW_DATA.bankAccountCount} accounts`}
                icon={TrendingUpIcon}
                tone="blue"
              />
              <KpiCard
                label="Net Profit"
                value={OVERVIEW_DATA.netProfit}
                sub="Revenue - Expenses"
                icon={WalletIcon}
                tone="purple"
              />
            </section>
          )}

          {show('invoice-overview') && <InvoiceOverview startYear={period} />}

          {show('income-expenses') && <IncomeVsExpenses startYear={period} />}

          {show('revenue-expenses') && <RevenueVsExpenses startYear={period} />}

          {show('cash-flow') && <CashFlowTrend />}

          {show('more-metrics') && (
            <section className="ov-kpi-grid" aria-label="More metrics">
              <KpiCard
                label="Overdue Amount"
                value={OVERVIEW_DATA.overdueAmount}
                icon={ClockIcon}
                tone="red"
              />
              <KpiCard
                label="Outstanding Salary"
                value={OVERVIEW_DATA.outstandingSalary}
                sub="All salaries paid"
                icon={CheckCircleIcon}
                tone="green"
              />
              <KpiCard
                label="Net Cash Flow"
                value={OVERVIEW_DATA.netCashFlow}
                sub={`In ${formatMoney(OVERVIEW_DATA.cashIn)}  |  Out ${formatMoney(OVERVIEW_DATA.cashOut)}`}
                icon={TrendingUpIcon}
                tone="blue"
              />
              <KpiCard
                label="Total Assets"
                value={OVERVIEW_DATA.totalAssets}
                sub={`Liabilities: ${formatMoney(OVERVIEW_DATA.liabilities)}`}
                icon={CoinsIcon}
                tone="purple"
              />
            </section>
          )}

          {show('bank-accounts') && (
            <EmptyListCard
              title="Bank Accounts"
              icon={LandmarkIcon}
              emptyTitle="No bank accounts"
              emptyText="Add a bank account to track your finances"
              onViewAll={() => onNavigate('bank-accounts')}
            />
          )}

          {show('journal-entries') && (
            <EmptyListCard
              title="Recent Journal Entries"
              icon={BookOpenIcon}
              emptyTitle="No journal entries"
              emptyText="Journal entries you record will show up here"
              onViewAll={() => onNavigate('journal')}
            />
          )}

          {show('recent-invoices') && (
            <EmptyListCard
              title="Recent Invoices"
              icon={FileTextIcon}
              emptyTitle="No invoices yet"
              ctaLabel="Create your first invoice"
              onCta={() => onNavigate('invoices')}
              onViewAll={() => onNavigate('invoices')}
            />
          )}

          {show('recent-payments') && (
            <EmptyListCard
              title="Recent Payments"
              icon={CreditCardIcon}
              emptyTitle="No payments yet"
              emptyText="Payments received from customers will appear here"
              onViewAll={() => onNavigate('payments')}
            />
          )}

          {show('top-customers') && (
            <EmptyListCard
              title="Top Customers by Revenue"
              icon={UsersIcon}
              emptyTitle="No customers yet"
              emptyText="Customers you bill will appear here, ranked by revenue"
              onViewAll={() => onNavigate('customers')}
            />
          )}

          {!anyVisible && (
            <div className="ov-card ov-all-hidden">
              <span className="ov-empty-icon" aria-hidden="true">
                <SlidersIcon size={26} />
              </span>
              <h3>All sections are hidden</h3>
              <p>Turn sections back on to see your business overview.</p>
              <button type="button" className="ov-empty-btn" onClick={() => setTab('customise')}>
                Open Customise dashboard
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
