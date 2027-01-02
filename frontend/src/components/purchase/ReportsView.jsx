import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Card,
  DateInput,
  EmptyState,
  SearchInput,
  Segmented,
  SelectInput,
  StatCard,
  StatGrid,
  TextInput,
} from '../settings/ui.jsx'
import {
  BarChartIcon,
  BuildingIcon,
  CalendarIcon,
  ChevronDownIcon,
  ClockIcon,
  CreditCardIcon,
  DownloadIcon,
  FileTextIcon,
  HandCoinsIcon,
  IndianRupeeIcon,
  LineChartIcon,
  PackageIcon,
  PieChartIcon,
  SlidersIcon,
  TagsIcon,
  UsersIcon,
  WalletIcon,
} from '../icons.jsx'
import {
  formatDateDisplay,
  formatMoney,
  formatQty,
  num,
  todayIso,
} from './purchaseData.js'
import {
  PURCHASE_PERIOD_OPTIONS,
  buildBranchReport,
  buildExpenseByEmployeeReport,
  buildExpenseByVendorReport,
  buildProductReport,
  buildPurchaseReport,
  buildVendorAdvancesReport,
  buildVendorOutstandingReport,
  buildVendorReport,
  formatShare,
} from './purchaseReports.js'
import {
  buildExportRows,
  exportCsv,
  exportPdfLandscape,
  exportXlsx,
  printReport,
  saveReportPreset,
} from './reportExport.js'
import { PurchaseHeader } from './purchaseUi.jsx'

/* ------------------------------------------------------------------ */
/* Shared report building blocks                                       */
/* ------------------------------------------------------------------ */

function ReportEmpty({ tone = 'cyan', title, text, icon }) {
  return (
    <div className="pur-report-empty">
      <EmptyState
        icon={<span className={`pur-empty-icon is-${tone}`}>{icon || <BarChartIcon size={22} />}</span>}
        title={title}
        text={text}
      />
    </div>
  )
}

function KpiBox({ kicker, value, sub }) {
  return (
    <div className="pur-report-kpi-box">
      <span className="kicker">{kicker}</span>
      <span className="value">{value}</span>
      {sub && <span className="sub">{sub}</span>}
    </div>
  )
}

function TrendChart({
  data = [],
  valueKey = 'total',
  subKey,
  formatValue = (value) => formatMoney(value),
  label,
  emptyTitle = 'No purchases in the last 6 months',
  emptyText = 'Confirmed bills recorded in the last six months will show up here.',
}) {
  const max = Math.max(1, ...data.map((row) => num(row[valueKey])))
  const hasData = data.some((row) => num(row[valueKey]) > 0)
  if (!hasData) {
    return <ReportEmpty title={emptyTitle} text={emptyText} icon={<LineChartIcon size={22} />} />
  }
  return (
    <div className="pur-trend" role="img" aria-label={label || 'Monthly trend chart'}>
      <div className="pur-trend-bars">
        {data.map((row) => {
          const value = num(row[valueKey])
          const height = value > 0 ? Math.max(6, Math.round((value / max) * 100)) : 2
          return (
            <div className="pur-trend-col" key={row.key}>
              <span className="pur-trend-value">{value > 0 ? formatValue(value) : ''}</span>
              <div className="pur-trend-track">
                <span
                  className={`pur-trend-fill${value > 0 ? '' : ' is-empty'}`}
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className="pur-trend-label">{row.label}</span>
              {subKey && <span className="pur-trend-sub">{row[subKey] ?? 0}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function BarBreakdown({
  rows = [],
  labelKey = 'label',
  valueKey = 'value',
  meta,
  formatValue = (value) => formatMoney(value),
  tone = 'cyan',
  maxRows,
}) {
  const total = rows.reduce((sum, row) => sum + num(row[valueKey]), 0) || 1
  const list = maxRows ? rows.slice(0, maxRows) : rows
  return (
    <div className="pur-bars">
      {list.map((row, index) => {
        const value = num(row[valueKey])
        const width = Math.max(2, Math.round((value / total) * 100))
        return (
          <div className="pur-bar-row" key={row.key ?? row[labelKey] ?? index}>
            <div className="pur-bar-head">
              <span className="pur-bar-name">{row[labelKey]}</span>
              <span className="pur-bar-value">
                {formatValue(value)}
                <small>{formatShare(value, total)}</small>
              </span>
            </div>
            <div className="pur-bar-track">
              <span className={`pur-bar-fill is-${tone}`} style={{ width: `${width}%` }} />
            </div>
            {meta && <span className="pur-bar-meta">{meta(row)}</span>}
          </div>
        )
      })}
    </div>
  )
}

function ReportTable({
  title,
  subtitle,
  columns = [],
  rows = [],
  emptyTitle = 'No records yet',
  emptyText = 'Data will appear here once records are available.',
  emptyIcon,
  footer,
}) {
  return (
    <Card title={title} subtitle={subtitle} pad={false}>
      {rows.length === 0 ? (
        <div className="set-card-body">
          <ReportEmpty title={emptyTitle} text={emptyText} icon={emptyIcon} />
        </div>
      ) : (
        <div className="set-table-wrap pur-table-wrap">
          <table className="set-table pur-table pur-report-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className={col.align === 'right' ? 'is-right' : ''}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id || row.key || row.__key || index}>
                  {columns.map((col) => (
                    <td key={col.key} className={col.align === 'right' ? 'is-right' : ''}>
                      {col.render ? col.render(row, index) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {footer && <tfoot>{footer}</tfoot>}
          </table>
        </div>
      )}
    </Card>
  )
}

function ExportMenu({ onExport, label = 'Export' }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const choose = (kind) => {
    setOpen(false)
    onExport(kind)
  }

  return (
    <div className="pur-export-wrap" ref={wrapRef}>
      <button
        type="button"
        className="set-btn is-soft"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <DownloadIcon size={15} /> {label} <ChevronDownIcon size={14} />
      </button>
      {open && (
        <div className="pur-export-menu" role="menu">
          <button
            type="button"
            role="menuitem"
            className="pur-export-item"
            onClick={() => choose('xlsx')}
          >
            Excel (.xlsx)
          </button>
          <button
            type="button"
            role="menuitem"
            className="pur-export-item"
            onClick={() => choose('csv')}
          >
            CSV
          </button>
          <button
            type="button"
            role="menuitem"
            className="pur-export-item"
            onClick={() => choose('pdf')}
          >
            PDF (landscape)
          </button>
        </div>
      )}
    </div>
  )
}

function runExport({ kind, data, base, title, subtitle, sheetName, toast }) {
  if (kind === 'xlsx') {
    exportXlsx(base, buildExportRows(data), sheetName)
    toast?.(`${title} exported as Excel`)
    return
  }
  if (kind === 'csv') {
    exportCsv(base, buildExportRows(data))
    toast?.(`${title} exported as CSV`)
    return
  }
  exportPdfLandscape({
    title,
    subtitle,
    meta: data.meta,
    sections: data.sections,
    filename: base,
    toast,
  })
}

/* ------------------------------------------------------------------ */
/* Report export payloads                                              */
/* ------------------------------------------------------------------ */

function buildPurchaseExportData(report, registerRows, period, filters, today) {
  const { kpis } = report
  const sections = [
    {
      heading: 'Summary',
      columns: ['Metric', 'Value'],
      rows: [
        ['Total Bills', kpis.billsCount],
        ['Total Purchases (Tax)', kpis.totalPurchases],
        ['Total Paid', kpis.totalPaid],
        ['Total Due', kpis.totalDue],
        ['Paid Bills', kpis.paidBills],
        ['Partially Paid Bills', kpis.partiallyPaidBills],
        ['Unpaid Bills', kpis.unpaidBills],
      ],
    },
    {
      heading: 'Monthly Trend (Last 6 Months)',
      columns: ['Month', 'Bills', 'Total'],
      rows: report.monthlyTrend.map((row) => [row.label, row.count, row.total]),
    },
    {
      heading: 'Purchases by Payment Status',
      columns: ['Status', 'Bills', 'Amount', 'Due'],
      rows: report.paymentStatus.map((row) => [row.status, row.count, row.total, row.due]),
    },
    {
      heading: 'Top 10 Vendors',
      columns: ['Vendor', 'Bills', 'Total', 'Due'],
      rows: report.topVendors.map((row) => [row.vendor, row.count, row.total, row.due]),
    },
    {
      heading: 'Purchases by Product (Top 20)',
      columns: ['#', 'Product', 'Qty', 'Bills'],
      rows: report.topProducts.map((row, index) => [index + 1, row.item, row.qty, row.billsCount]),
    },
    {
      heading: 'Purchases by Tax Rate',
      columns: ['Tax Rate', 'Bills', 'Taxable', 'Tax'],
      rows: report.taxRates.map((row) => [`${num(row.rate)}%`, row.billsCount, row.taxable, row.tax]),
    },
    {
      heading: 'Payments by Mode',
      columns: ['Payment Mode', 'Payments', 'Total'],
      rows: report.paymentByMode.map((row) => [row.mode, row.count, row.total]),
    },
  ]
  if (registerRows.length > 0) {
    sections.push({
      heading: 'Purchase Register',
      columns: [
        'Bill #',
        'Vendor',
        'Invoice Date',
        'Due Date',
        'Status',
        'Subtotal',
        'Tax',
        'Total',
        'Paid',
        'Due',
      ],
      rows: registerRows.map((row) => [
        row.number,
        row.vendor,
        row.invoiceDate,
        row.dueDate,
        row.status,
        row.subtotal,
        row.tax,
        row.total,
        row.paid,
        row.due,
      ]),
    })
  }
  return {
    meta: [
      ['Report', 'Purchase Report'],
      ['Period', period],
      ['Status filter', filters.status || 'All'],
      ['Vendor filter', filters.vendor || 'All'],
      ['Generated', today],
    ],
    sections,
  }
}

function buildExpenseVendorExportData(report, filters, today) {
  const { kpis } = report
  return {
    meta: [
      ['Report', 'Expense by Vendor'],
      ['Start Date', filters.startDate || 'Any'],
      ['End Date', filters.endDate || 'Any'],
      ['Category', filters.category || 'All'],
      ['Generated', today],
    ],
    sections: [
      {
        heading: 'Summary',
        columns: ['Metric', 'Value'],
        rows: [
          ['Total Vendors', kpis.vendorsCount],
          ['Total Expenses', kpis.totalExpenses],
          ['Total Amount', kpis.totalAmount],
          ['Total Tax', kpis.totalTax],
          ['Total (Incl. Tax)', kpis.totalInclTax],
        ],
      },
      {
        heading: 'Expense by Category',
        columns: ['Category', 'Expenses', 'Amount', 'Tax', 'Total'],
        rows: report.byCategory.map((row) => [
          row.category,
          row.count,
          row.amount,
          row.tax,
          row.total,
        ]),
      },
      {
        heading: 'Monthly Expense Trend (6 Months)',
        columns: ['Month', 'Expenses', 'Total'],
        rows: report.monthlyTrend.map((row) => [row.label, row.count, row.total]),
      },
      {
        heading: 'Expense by Vendor Detail',
        columns: [
          '#',
          'Vendor',
          'Expenses',
          'Amount',
          'Tax',
          'Total (Incl. Tax)',
          'First Expense',
          'Last Expense',
        ],
        rows: [
          ...report.vendorDetails.map((row, index) => [
            index + 1,
            row.vendor,
            row.expenses,
            row.amount,
            row.tax,
            row.total,
            row.firstDate,
            row.lastDate,
          ]),
          ...(report.vendorDetails.length > 0
            ? [
                [
                  '',
                  'Grand Total',
                  kpis.totalExpenses,
                  kpis.totalAmount,
                  kpis.totalTax,
                  kpis.totalInclTax,
                  '',
                  '',
                ],
              ]
            : []),
        ],
      },
    ],
  }
}

function buildExpenseEmployeeExportData(report, filters, today) {
  const { kpis } = report
  return {
    meta: [
      ['Report', 'Expenses by Employee'],
      ['From', filters.from || 'Any'],
      ['To', filters.to || 'Any'],
      ['Category', filters.category || 'All'],
      [
        'Employee',
        filters.employee === '__unlinked__'
          ? 'Not linked to employee'
          : filters.employee || 'All',
      ],
      ['Description has', filters.description || 'Any'],
      ['Generated', today],
    ],
    sections: [
      {
        heading: 'Summary',
        columns: ['Metric', 'Value'],
        rows: [
          ['Total spent', kpis.totalSpent],
          ['Expenses', kpis.expensesCount],
          ['Employees', kpis.employeesCount],
          ['Not linked to employee', kpis.notLinkedAmount],
          ['Not linked count', kpis.notLinkedCount],
        ],
      },
      {
        heading: 'Expense by Category',
        columns: ['Category', 'Expenses', 'Amount', 'Tax', 'Total'],
        rows: report.byCategory.map((row) => [
          row.category,
          row.count,
          row.amount,
          row.tax,
          row.total,
        ]),
      },
      {
        heading: 'Employee Expense Details',
        columns: [
          'Employee',
          'Expenses',
          'Amount',
          'Tax',
          'Total (Incl. Tax)',
          'First Expense',
          'Last Expense',
        ],
        rows: [
          ...report.employeeDetails.map((row) => [
            row.employee,
            row.expenses,
            row.amount,
            row.tax,
            row.total,
            row.firstDate,
            row.lastDate,
          ]),
          ...(report.employeeDetails.length > 0
            ? [
                [
                  'Grand Total',
                  kpis.expensesCount,
                  kpis.totalAmount,
                  kpis.totalTax,
                  kpis.totalSpent,
                  '',
                  '',
                ],
              ]
            : []),
        ],
      },
    ],
  }
}

/* ------------------------------------------------------------------ */
/* Report views                                                        */
/* ------------------------------------------------------------------ */

const PURCHASE_STATUS_FILTERS = ['Paid', 'Partially paid', 'Unpaid']

function PurchaseReportView({ purchases, catalog, toast }) {
  const today = useMemo(() => todayIso(), [])
  const [period, setPeriod] = useState('This Month')
  const [tab, setTab] = useState('Summary')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filters, setFilters] = useState({ status: '', vendor: '' })
  const [registerSearch, setRegisterSearch] = useState('')
  const [registerStatus, setRegisterStatus] = useState('')

  const report = useMemo(
    () =>
      buildPurchaseReport({
        bills: purchases.bills,
        payments: purchases.payments,
        catalog,
        today,
        period,
        filters,
      }),
    [purchases.bills, purchases.payments, catalog, today, period, filters],
  )
  const { kpis } = report

  const registerRows = useMemo(() => {
    const query = registerSearch.trim().toLowerCase()
    return report.registerRows.filter((row) => {
      if (registerStatus && row.bucket !== registerStatus) return false
      if (
        query &&
        !`${row.number} ${row.docNumber || ''} ${row.vendor} ${row.reference || ''}`
          .toLowerCase()
          .includes(query)
      ) {
        return false
      }
      return true
    })
  }, [report.registerRows, registerSearch, registerStatus])

  const statusRow = (name) => report.paymentStatus.find((row) => row.status === name)

  const saveReport = () => {
    const ok = saveReportPreset('purchase-report', { period, filters, tab })
    toast?.(ok ? 'Purchase Report saved' : 'Could not save report')
  }

  const exportReport = (kind) => {
    runExport({
      kind,
      data: buildPurchaseExportData(report, registerRows, period, filters, today),
      base: `purchase-report-${today}`,
      title: 'Purchase Report',
      subtitle: 'View and analyze your purchase spending',
      sheetName: 'Purchase Report',
      toast,
    })
  }

  const registerTotals = useMemo(
    () =>
      registerRows.reduce(
        (acc, row) => ({
          subtotal: acc.subtotal + num(row.subtotal),
          tax: acc.tax + num(row.tax),
          total: acc.total + num(row.total),
          paid: acc.paid + num(row.paid),
          due: acc.due + num(row.due),
        }),
        { subtotal: 0, tax: 0, total: 0, paid: 0, due: 0 },
      ),
    [registerRows],
  )

  return (
    <>
      <PurchaseHeader
        title="Purchase Report"
        subtitle="View and analyze your purchase spending"
      />

      <div className="pur-report-toolbar">
        <div className="pur-report-toolbar-left">
          <label className="pur-report-toolbar-field">
            <span>Period</span>
            <SelectInput
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              options={PURCHASE_PERIOD_OPTIONS}
              aria-label="Period"
            />
          </label>
          <button
            type="button"
            className={`set-btn is-soft${filtersOpen ? ' is-active' : ''}`}
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
          >
            <SlidersIcon size={15} /> Filters
          </button>
          <div className="pur-report-tabs" role="tablist" aria-label="Purchase report tabs">
            {['Summary', 'Purchase Register'].map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                className={`pur-report-tab${tab === name ? ' is-active' : ''}`}
                onClick={() => setTab(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="pur-report-toolbar-right">
          <button type="button" className="set-btn is-ghost" onClick={saveReport}>
            Save report
          </button>
          <button type="button" className="set-btn is-ghost" onClick={() => printReport()}>
            Print
          </button>
          <ExportMenu onExport={exportReport} />
        </div>
      </div>

      {filtersOpen && (
        <div className="pur-report-filter-panel">
          <label className="pur-report-toolbar-field">
            <span>Status</span>
            <SelectInput
              value={filters.status}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, status: event.target.value }))
              }
              placeholder="All statuses"
              options={PURCHASE_STATUS_FILTERS}
              aria-label="Payment status filter"
            />
          </label>
          <label className="pur-report-toolbar-field">
            <span>Vendor</span>
            <SelectInput
              value={filters.vendor}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, vendor: event.target.value }))
              }
              placeholder="All vendors"
              options={report.filterOptions.vendors}
              aria-label="Vendor filter"
            />
          </label>
          <button
            type="button"
            className="set-btn is-ghost"
            onClick={() => setFilters({ status: '', vendor: '' })}
          >
            Clear filters
          </button>
        </div>
      )}

      {tab === 'Summary' ? (
        <>
          <div className="pur-report-kpi-row">
            <KpiBox
              kicker="Total Bills"
              value={String(kpis.billsCount)}
              sub={`${kpis.draftCount} draft excluded`}
            />
            <KpiBox
              kicker="Total Purchases (Tax)"
              value={formatMoney(kpis.totalPurchases, 'INR')}
              sub={`Tax ${formatMoney(kpis.totalTax, 'INR')}`}
            />
            <KpiBox
              kicker="Total Paid"
              value={formatMoney(kpis.totalPaid, 'INR')}
              sub={`${formatShare(kpis.totalPaid, kpis.totalPurchases)} of purchases`}
            />
            <KpiBox
              kicker="Total Due"
              value={formatMoney(kpis.totalDue, 'INR')}
              sub={`${kpis.vendorsCount} ${kpis.vendorsCount === 1 ? 'vendor' : 'vendors'}`}
            />
          </div>
          <div className="pur-report-kpi-row is-three">
            <KpiBox
              kicker="Paid Bills"
              value={String(kpis.paidBills)}
              sub={formatMoney(statusRow('Paid')?.total || 0, 'INR')}
            />
            <KpiBox
              kicker="Partially Paid Bills"
              value={String(kpis.partiallyPaidBills)}
              sub={formatMoney(statusRow('Partially paid')?.total || 0, 'INR')}
            />
            <KpiBox
              kicker="Unpaid Bills"
              value={String(kpis.unpaidBills)}
              sub={formatMoney(statusRow('Unpaid')?.total || 0, 'INR')}
            />
          </div>

          <div className="pur-report-grid pur-report-grid-2">
            <Card
              title="Monthly Trend (Last 6 Months)"
              subtitle="Purchase value per month across the last six months."
            >
              <TrendChart data={report.monthlyTrend} label="Monthly purchase trend" />
            </Card>
            <Card
              title="Purchases by Payment Status"
              subtitle="Bill value grouped by payment status."
            >
              {report.paymentStatus.reduce((sum, row) => sum + row.count, 0) === 0 ? (
                <ReportEmpty
                  title="No bills to summarise"
                  text="Record supplier bills for this period to see the payment status split."
                  icon={<PieChartIcon size={22} />}
                />
              ) : (
                <div className="pur-report-status-list">
                  {report.paymentStatus.map((row) => (
                    <div className="pur-report-status-row" key={row.status}>
                      <span className="name">
                        <span
                          className={`dot ${
                            row.status === 'Paid'
                              ? 'is-paid'
                              : row.status === 'Partially paid'
                                ? 'is-partial'
                                : 'is-unpaid'
                          }`}
                        />
                        {row.status}
                      </span>
                      <span className="amount">
                        {formatMoney(row.total, 'INR')}
                        <small>
                          {row.count} {row.count === 1 ? 'bill' : 'bills'}
                        </small>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="pur-report-grid pur-report-grid-2">
            <Card title="Top 10 Vendors" subtitle="Highest purchase value suppliers.">
              {report.topVendors.length === 0 ? (
                <ReportEmpty
                  title="No vendor purchases yet"
                  text="Confirmed supplier bills in this period will rank vendors here."
                  icon={<UsersIcon size={22} />}
                />
              ) : (
                <BarBreakdown
                  rows={report.topVendors.map((row) => ({
                    ...row,
                    key: row.vendor,
                    label: row.vendor,
                  }))}
                  labelKey="label"
                  valueKey="total"
                  formatValue={(value) => formatMoney(value, 'INR')}
                  meta={(row) =>
                    `${row.count} ${row.count === 1 ? 'bill' : 'bills'} · ${formatMoney(
                      row.due,
                      'INR',
                    )} due`
                  }
                  tone="cyan"
                />
              )}
            </Card>
            <Card title="Payments by Mode" subtitle="Recorded purchase payments grouped by mode.">
              {report.paymentByMode.length === 0 ? (
                <ReportEmpty
                  title="No payments recorded"
                  text="Payments made to suppliers in this period will be grouped by payment mode."
                  icon={<CreditCardIcon size={22} />}
                />
              ) : (
                <BarBreakdown
                  rows={report.paymentByMode.map((row) => ({
                    ...row,
                    key: row.mode,
                    label: row.mode,
                  }))}
                  labelKey="label"
                  valueKey="total"
                  formatValue={(value) => formatMoney(value, 'INR')}
                  meta={(row) => `${row.count} ${row.count === 1 ? 'payment' : 'payments'}`}
                  tone="green"
                />
              )}
            </Card>
          </div>

          <ReportTable
            title="Purchases by Product (Top 20)"
            subtitle="Products ranked by confirmed purchase value in this period."
            rows={report.topProducts}
            emptyTitle="No product purchases yet"
            emptyText="Add items to confirmed bills in this period to see the top purchased products."
            emptyIcon={<PackageIcon size={22} />}
            columns={[
              { key: 'rank', label: '#', render: (_row, index) => index + 1 },
              {
                key: 'item',
                label: 'Product',
                render: (row) => (
                  <div className="pur-cell-stack">
                    <span>{row.item}</span>
                    <small>{row.category}</small>
                  </div>
                ),
              },
              {
                key: 'qty',
                label: 'Qty',
                align: 'right',
                render: (row) => formatQty(row.qty),
              },
              { key: 'billsCount', label: 'Bills', align: 'right' },
            ]}
          />

          <ReportTable
            title="Purchases by Tax Rate"
            subtitle="Taxable value and tax grouped by GST rate."
            rows={report.taxRates}
            emptyTitle="No tax data yet"
            emptyText="Tax rates from confirmed bill items will be summarised here."
            emptyIcon={<TagsIcon size={22} />}
            columns={[
              {
                key: 'rate',
                label: 'Tax Rate',
                render: (row) => <span className="pur-doc-no">{num(row.rate)}%</span>,
              },
              { key: 'billsCount', label: 'Bills', align: 'right' },
              {
                key: 'taxable',
                label: 'Taxable',
                align: 'right',
                render: (row) => formatMoney(row.taxable, 'INR'),
              },
              {
                key: 'tax',
                label: 'Tax',
                align: 'right',
                render: (row) => formatMoney(row.tax, 'INR'),
              },
            ]}
          />
        </>
      ) : (
        <Card title="Purchase Register" subtitle="Confirmed bills for the selected period and filters." pad={false}>
          <div className="pur-report-register-toolbar">
            <SearchInput
              value={registerSearch}
              onChange={setRegisterSearch}
              placeholder="Search bill #, vendor or reference..."
            />
            <label className="pur-report-toolbar-field">
              <span>Status</span>
              <SelectInput
                value={registerStatus}
                onChange={(event) => setRegisterStatus(event.target.value)}
                placeholder="All statuses"
                options={PURCHASE_STATUS_FILTERS}
                aria-label="Register status"
              />
            </label>
            {(registerSearch || registerStatus) && (
              <button
                type="button"
                className="set-btn is-ghost is-sm"
                onClick={() => {
                  setRegisterSearch('')
                  setRegisterStatus('')
                }}
              >
                Clear
              </button>
            )}
          </div>
          {registerRows.length === 0 ? (
            <div className="set-card-body">
              <ReportEmpty
                title="No bills in the purchase register"
                text="Try a different period, clear the filters or record a supplier bill."
                icon={<FileTextIcon size={22} />}
              />
            </div>
          ) : (
            <div className="set-table-wrap pur-table-wrap">
              <table className="set-table pur-table pur-report-table">
                <thead>
                  <tr>
                    <th>Bill #</th>
                    <th>Vendor</th>
                    <th>Invoice Date</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Reference</th>
                    <th className="is-right">Total</th>
                    <th className="is-right">Paid</th>
                    <th className="is-right">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {registerRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <span className="pur-doc-no">{row.number}</span>
                      </td>
                      <td>
                        <span className="pur-cell-clip">{row.vendor}</span>
                      </td>
                      <td>{formatDateDisplay(row.invoiceDate)}</td>
                      <td>{formatDateDisplay(row.dueDate)}</td>
                      <td>
                        <span
                          className={`set-badge is-${
                            row.status === 'Paid'
                              ? 'green'
                              : row.status === 'Partial'
                                ? 'amber'
                                : row.status === 'Overdue'
                                  ? 'red'
                                  : 'blue'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td>{row.reference || '—'}</td>
                      <td className="is-right">
                        <span className="pur-money">{formatMoney(row.total, row.currency)}</span>
                      </td>
                      <td className="is-right">{formatMoney(row.paid, row.currency)}</td>
                      <td className="is-right">
                        <span className={row.due > 0 ? 'pur-due-strong' : ''}>
                          {formatMoney(row.due, row.currency)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="pur-report-grand-total">
                    <td colSpan={6}>Total ({registerRows.length} bills)</td>
                    <td className="is-right">{formatMoney(registerTotals.total, 'INR')}</td>
                    <td className="is-right">{formatMoney(registerTotals.paid, 'INR')}</td>
                    <td className="is-right">{formatMoney(registerTotals.due, 'INR')}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      )}
    </>
  )
}

function ProductReportView({ purchases, catalog }) {
  const report = useMemo(
    () =>
      buildProductReport({
        bills: purchases.bills,
        payments: purchases.payments,
        catalog,
      }),
    [purchases.bills, purchases.payments, catalog],
  )
  const { kpis } = report

  return (
    <>
      <PurchaseHeader
        title="Purchase by Product"
        subtitle="Top products, monthly product purchases, category split and product-wise details."
      />
      <StatGrid cols={4}>
        <StatCard
          label="Products Purchased"
          value={String(kpis.productsCount)}
          hint="Distinct products across bills"
          tone="cyan"
          icon={<PackageIcon size={17} />}
        />
        <StatCard
          label="Total Quantity"
          value={formatQty(kpis.totalQty)}
          hint="Across all purchased items"
          tone="blue"
          icon={<PackageIcon size={17} />}
        />
        <StatCard
          label="Purchase Value"
          value={formatMoney(kpis.totalValue, 'INR')}
          hint="Including tax"
          tone="green"
          icon={<IndianRupeeIcon size={17} />}
        />
        <StatCard
          label="Top Category"
          value={kpis.topCategory}
          hint="Highest purchase category"
          tone="amber"
          icon={<PieChartIcon size={17} />}
        />
      </StatGrid>

      <div className="pur-report-grid pur-report-grid-2">
        <Card title="Top 5 Product" subtitle="Products with the highest purchase value.">
          {report.topProducts.length === 0 ? (
            <ReportEmpty
              title="No products purchased yet"
              text="Confirmed bill items will rank the top 5 products here."
              icon={<PackageIcon size={22} />}
            />
          ) : (
            <BarBreakdown
              rows={report.topProducts.map((row) => ({
                ...row,
                key: row.key,
                label: row.item,
              }))}
              labelKey="label"
              valueKey="total"
              formatValue={(value) => formatMoney(value, 'INR')}
              meta={(row) => `${formatQty(row.qty)} · ${row.category}`}
              tone="cyan"
            />
          )}
        </Card>
        <Card
          title="Monthly Product Purchases (6 Month)"
          subtitle="Purchase value and products bought each month."
        >
          <TrendChart
            data={report.monthlyProduct}
            subKey="products"
            label="Monthly product purchase trend"
          />
        </Card>
      </div>

      <div className="pur-report-grid pur-report-grid-2">
        <Card title="Purchase by Category" subtitle="Product categories ranked by purchase value.">
          {report.byCategory.length === 0 ? (
            <ReportEmpty
              title="No category data yet"
              text="Purchase categories from confirmed bill items will appear here."
              icon={<PieChartIcon size={22} />}
            />
          ) : (
            <BarBreakdown
              rows={report.byCategory.map((row) => ({
                ...row,
                key: row.category,
                label: row.category,
              }))}
              labelKey="label"
              valueKey="total"
              formatValue={(value) => formatMoney(value, 'INR')}
              meta={(row) =>
                `${row.products} ${row.products === 1 ? 'product' : 'products'} · ${formatQty(row.qty)}`
              }
              tone="blue"
            />
          )}
        </Card>
        <Card title="Category Summary" subtitle="Quantity and value by product category.">
          {report.byCategory.length === 0 ? (
            <ReportEmpty
              title="No category summary"
              text="Add products to confirmed bills to see category totals."
              icon={<PieChartIcon size={22} />}
            />
          ) : (
            <div className="pur-report-mini-table">
              <table className="set-table pur-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th className="is-right">Products</th>
                    <th className="is-right">Qty</th>
                    <th className="is-right">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byCategory.map((row) => (
                    <tr key={row.category}>
                      <td>{row.category}</td>
                      <td className="is-right">{row.products}</td>
                      <td className="is-right">{formatQty(row.qty)}</td>
                      <td className="is-right">
                        <span className="pur-money">{formatMoney(row.total, 'INR')}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <ReportTable
        title="Product Purchase Details"
        subtitle="Product-wise quantity, average price and purchase value."
        rows={report.productDetails}
        emptyTitle="No product purchase details yet"
        emptyText="Products from confirmed bills will be listed with quantity and value."
        emptyIcon={<PackageIcon size={22} />}
        columns={[
          {
            key: 'item',
            label: 'Product',
            render: (row) => (
              <div className="pur-cell-stack">
                <span>{row.item}</span>
                <small>{row.category}</small>
              </div>
            ),
          },
          { key: 'category', label: 'Category' },
          {
            key: 'qty',
            label: 'Qty',
            align: 'right',
            render: (row) => formatQty(row.qty),
          },
          {
            key: 'avgPrice',
            label: 'Avg Price',
            align: 'right',
            render: (row) => formatMoney(row.avgPrice, 'INR'),
          },
          {
            key: 'total',
            label: 'Purchase Value',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(row.total, 'INR')}</span>
            ),
          },
          {
            key: 'billsCount',
            label: 'Bills',
            align: 'right',
          },
          {
            key: 'lastDate',
            label: 'Last Purchase',
            render: (row) => formatDateDisplay(row.lastDate),
          },
        ]}
      />
    </>
  )
}

function VendorReportView({ purchases }) {
  const report = useMemo(
    () => buildVendorReport({ bills: purchases.bills, payments: purchases.payments }),
    [purchases.bills, purchases.payments],
  )
  const { kpis } = report
  return (
    <>
      <PurchaseHeader
        title="Purchase by Vendor"
        subtitle="Vendor-wise purchase totals, paid amounts and outstanding balances."
      />
      <StatGrid cols={4}>
        <StatCard
          label="Vendors"
          value={String(kpis.vendorsCount)}
          hint="With confirmed bills"
          tone="cyan"
          icon={<UsersIcon size={17} />}
        />
        <StatCard
          label="Total Purchases"
          value={formatMoney(kpis.total, 'INR')}
          hint="Across all vendors"
          tone="blue"
          icon={<IndianRupeeIcon size={17} />}
        />
        <StatCard
          label="Paid"
          value={formatMoney(kpis.paid, 'INR')}
          hint="Settled amount"
          tone="green"
          icon={<WalletIcon size={17} />}
        />
        <StatCard
          label="Outstanding"
          value={formatMoney(kpis.due, 'INR')}
          hint="Still payable"
          tone="amber"
          icon={<ClockIcon size={17} />}
        />
      </StatGrid>

      <ReportTable
        title="Vendor Purchase Details"
        subtitle="Vendor-wise bills, purchase value, payments and balance."
        rows={report.vendorDetails}
        emptyTitle="No vendor purchases yet"
        emptyText="Record supplier bills to see vendor-wise purchase details."
        emptyIcon={<UsersIcon size={22} />}
        columns={[
          {
            key: 'vendor',
            label: 'Vendor',
            render: (row) => <span className="pur-cell-clip">{row.vendor}</span>,
          },
          { key: 'bills', label: 'Bills', align: 'right' },
          { key: 'items', label: 'Items', align: 'right' },
          {
            key: 'total',
            label: 'Purchase Value',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(row.total, 'INR')}</span>
            ),
          },
          {
            key: 'paid',
            label: 'Paid',
            align: 'right',
            render: (row) => formatMoney(row.paid, 'INR'),
          },
          {
            key: 'due',
            label: 'Outstanding',
            align: 'right',
            render: (row) => (
              <span className={row.due > 0 ? 'pur-due-strong' : ''}>
                {formatMoney(row.due, 'INR')}
              </span>
            ),
          },
          {
            key: 'avgBill',
            label: 'Avg Bill',
            align: 'right',
            render: (row) => formatMoney(row.avgBill, 'INR'),
          },
          {
            key: 'lastDate',
            label: 'Last Purchase',
            render: (row) => formatDateDisplay(row.lastDate),
          },
        ]}
      />
    </>
  )
}

function BranchReportView({ purchases }) {
  const report = useMemo(
    () =>
      buildBranchReport({
        grns: purchases.grns,
        purchaseOrders: purchases.purchaseOrders,
      }),
    [purchases.grns, purchases.purchaseOrders],
  )
  const { kpis } = report
  return (
    <>
      <PurchaseHeader
        title="Purchase By Branch"
        subtitle="Branch-wise purchases valued from goods received notes and linked purchase orders."
      />
      <StatGrid cols={4}>
        <StatCard
          label="Branches"
          value={String(kpis.branchesCount)}
          hint="With received goods"
          tone="cyan"
          icon={<BuildingIcon size={17} />}
        />
        <StatCard
          label="Goods Received Notes"
          value={String(kpis.grnCount)}
          hint="Accepted and partial receipts"
          tone="blue"
          icon={<FileTextIcon size={17} />}
        />
        <StatCard
          label="Units Received"
          value={formatQty(kpis.qty)}
          hint="Across all branches"
          tone="green"
          icon={<PackageIcon size={17} />}
        />
        <StatCard
          label="Purchase Value"
          value={formatMoney(kpis.value, 'INR')}
          hint="Valued at linked PO prices"
          tone="amber"
          icon={<IndianRupeeIcon size={17} />}
        />
      </StatGrid>

      <ReportTable
        title="Branch Purchase Details"
        subtitle="Branch purchases calculated from goods received notes at purchase order prices."
        rows={report.branchDetails}
        emptyTitle="No branch purchases yet"
        emptyText="Record goods received notes against purchase orders to see branch-wise purchases."
        emptyIcon={<BuildingIcon size={22} />}
        columns={[
          {
            key: 'branch',
            label: 'Branch / Warehouse',
            render: (row) => <span className="pur-doc-no">{row.branch}</span>,
          },
          { key: 'grns', label: 'GRNs', align: 'right' },
          { key: 'items', label: 'Line Items', align: 'right' },
          {
            key: 'qty',
            label: 'Units Received',
            align: 'right',
            render: (row) => formatQty(row.qty),
          },
          {
            key: 'value',
            label: 'Purchase Value',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(row.value, 'INR')}</span>
            ),
          },
          {
            key: 'share',
            label: 'Share',
            align: 'right',
            render: (row) => formatShare(row.value, kpis.value),
          },
        ]}
      />
    </>
  )
}

function ExpenseByVendorView({ purchases, catalog, toast }) {
  const today = useMemo(() => todayIso(), [])
  const emptyFilters = { startDate: '', endDate: '', category: '' }
  const [draftFilters, setDraftFilters] = useState(emptyFilters)
  const [filters, setFilters] = useState(emptyFilters)

  const report = useMemo(
    () =>
      buildExpenseByVendorReport({
        bills: purchases.bills,
        payments: purchases.payments,
        catalog,
        today,
        filters,
      }),
    [purchases.bills, purchases.payments, catalog, today, filters],
  )
  const { kpis } = report

  const applyFilters = () => setFilters({ ...draftFilters })
  const clearFilters = () => {
    setDraftFilters(emptyFilters)
    setFilters(emptyFilters)
  }

  const saveReport = () => {
    const ok = saveReportPreset('expense-by-vendor', { filters })
    toast?.(ok ? 'Expense by Vendor report saved' : 'Could not save report')
  }

  const exportReport = (kind) => {
    runExport({
      kind,
      data: buildExpenseVendorExportData(report, filters, today),
      base: `expense-by-vendor-${today}`,
      title: 'Expense by Vendor',
      subtitle: 'Analyze expenses grouped by vendor',
      sheetName: 'Expense by Vendor',
      toast,
    })
  }

  return (
    <>
      <PurchaseHeader
        title="Expense by Vendor"
        subtitle="Analyze expenses grouped by vendor"
        actions={
          <>
            <button type="button" className="set-btn is-ghost" onClick={saveReport}>
              Save report
            </button>
            <button type="button" className="set-btn is-ghost" onClick={() => printReport()}>
              Print
            </button>
            <ExportMenu onExport={exportReport} />
          </>
        }
      />

      <div className="pur-report-filter-panel">
        <label className="pur-report-toolbar-field">
          <span>Start Date</span>
          <DateInput
            value={draftFilters.startDate}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, startDate: event.target.value }))
            }
            aria-label="Start Date"
          />
        </label>
        <label className="pur-report-toolbar-field">
          <span>End Date</span>
          <DateInput
            value={draftFilters.endDate}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, endDate: event.target.value }))
            }
            aria-label="End Date"
          />
        </label>
        <label className="pur-report-toolbar-field">
          <span>Category</span>
          <SelectInput
            value={draftFilters.category}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, category: event.target.value }))
            }
            placeholder="All categories"
            options={report.filterOptions.categories}
            aria-label="Category"
          />
        </label>
        <button type="button" className="set-btn is-primary" onClick={applyFilters}>
          Apply
        </button>
        {(filters.startDate || filters.endDate || filters.category) && (
          <button type="button" className="set-btn is-ghost" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      <div className="pur-report-kpi-row">
        <KpiBox
          kicker="Total Vendors"
          value={String(kpis.vendorsCount)}
          sub={`${kpis.categoriesCount} ${kpis.categoriesCount === 1 ? 'category' : 'categories'}`}
        />
        <KpiBox
          kicker="Total Expenses"
          value={String(kpis.totalExpenses)}
          sub="Expense line items"
        />
        <KpiBox
          kicker="Total Amount"
          value={formatMoney(kpis.totalAmount, 'INR')}
          sub="Excluding tax"
        />
        <KpiBox
          kicker="Total Tax"
          value={formatMoney(kpis.totalTax, 'INR')}
          sub={`Incl. tax ${formatMoney(kpis.totalInclTax, 'INR')}`}
        />
      </div>

      <div className="pur-report-grid pur-report-grid-2">
        <Card
          title="Expense by Category"
          subtitle="Purchase expenses split by product category."
        >
          {report.byCategory.length === 0 ? (
            <ReportEmpty
              title="No expense data"
              text="Try adjusting the date range or category filter."
              icon={<PieChartIcon size={22} />}
            />
          ) : (
            <BarBreakdown
              rows={report.byCategory.map((row) => ({
                ...row,
                key: row.category,
                label: row.category,
              }))}
              labelKey="label"
              valueKey="total"
              formatValue={(value) => formatMoney(value, 'INR')}
              meta={(row) => `${row.count} ${row.count === 1 ? 'expense' : 'expenses'}`}
              tone="blue"
            />
          )}
        </Card>
        <Card title="Monthly Expense Trend (6 Months)" subtitle="Expense value per month.">
          <TrendChart
            data={report.monthlyTrend}
            label="Monthly expense trend"
            emptyTitle="No expense data"
            emptyText="Try adjusting the date range or category filter."
          />
        </Card>
      </div>

      <ReportTable
        title="Expense by Vendor Detail"
        subtitle="Vendor-wise expense totals, tax and first/last expense dates."
        rows={report.vendorDetails}
        emptyTitle="No expense data"
        emptyText="Try adjusting the date range or category filter."
        emptyIcon={<UsersIcon size={22} />}
        footer={
          report.vendorDetails.length > 0 ? (
            <tr className="pur-report-grand-total">
              <td colSpan={2}>Grand Total</td>
              <td className="is-right">{kpis.totalExpenses}</td>
              <td className="is-right">{formatMoney(kpis.totalAmount, 'INR')}</td>
              <td className="is-right">{formatMoney(kpis.totalTax, 'INR')}</td>
              <td className="is-right">{formatMoney(kpis.totalInclTax, 'INR')}</td>
              <td colSpan={2} />
            </tr>
          ) : null
        }
        columns={[
          { key: 'rank', label: '#', render: (_row, index) => index + 1 },
          {
            key: 'vendor',
            label: 'Vendor',
            render: (row) => <span className="pur-cell-clip">{row.vendor}</span>,
          },
          { key: 'expenses', label: 'Expenses', align: 'right' },
          {
            key: 'amount',
            label: 'Amount',
            align: 'right',
            render: (row) => formatMoney(row.amount, 'INR'),
          },
          {
            key: 'tax',
            label: 'Tax',
            align: 'right',
            render: (row) => formatMoney(row.tax, 'INR'),
          },
          {
            key: 'total',
            label: 'Total (Incl. Tax)',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(row.total, 'INR')}</span>
            ),
          },
          {
            key: 'firstDate',
            label: 'First Expense',
            render: (row) => formatDateDisplay(row.firstDate),
          },
          {
            key: 'lastDate',
            label: 'Last Expense',
            render: (row) => formatDateDisplay(row.lastDate),
          },
        ]}
      />
    </>
  )
}

function ExpensesByEmployeeView({ purchases, catalog, toast }) {
  const today = useMemo(() => todayIso(), [])
  const emptyFilters = { from: '', to: '', category: '', employee: '', description: '' }
  const [draftFilters, setDraftFilters] = useState(emptyFilters)
  const [filters, setFilters] = useState(emptyFilters)

  const report = useMemo(
    () =>
      buildExpenseByEmployeeReport({
        bills: purchases.bills,
        payments: purchases.payments,
        purchaseOrders: purchases.purchaseOrders,
        catalog,
        today,
        filters,
      }),
    [purchases.bills, purchases.payments, purchases.purchaseOrders, catalog, today, filters],
  )
  const { kpis } = report

  const employeeOptions = useMemo(
    () => [
      ...report.filterOptions.employees.map((name) => ({ value: name, label: name })),
      { value: '__unlinked__', label: 'Not linked to employee' },
    ],
    [report.filterOptions.employees],
  )

  const applyFilters = () => setFilters({ ...draftFilters })
  const resetFilters = () => {
    setDraftFilters(emptyFilters)
    setFilters(emptyFilters)
  }

  const saveReport = () => {
    const ok = saveReportPreset('expense-by-employee', { filters })
    toast?.(ok ? 'Expenses by Employee report saved' : 'Could not save report')
  }

  const exportReport = (kind) => {
    runExport({
      kind,
      data: buildExpenseEmployeeExportData(report, filters, today),
      base: `expenses-by-employee-${today}`,
      title: 'Expenses by Employee',
      subtitle: "What was spent by or for each employee — a technician's petrol, for example",
      sheetName: 'Expenses by Employee',
      toast,
    })
  }

  return (
    <>
      <PurchaseHeader
        title="Expenses by Employee"
        subtitle="What was spent by or for each employee — a technician's petrol, for example"
        actions={
          <>
            <button type="button" className="set-btn is-ghost" onClick={saveReport}>
              Save report
            </button>
            <button type="button" className="set-btn is-ghost" onClick={() => printReport()}>
              Print
            </button>
            <ExportMenu onExport={exportReport} />
          </>
        }
      />

      <div className="pur-report-filter-panel">
        <label className="pur-report-toolbar-field">
          <span>From</span>
          <DateInput
            value={draftFilters.from}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, from: event.target.value }))
            }
            aria-label="From"
          />
        </label>
        <label className="pur-report-toolbar-field">
          <span>To</span>
          <DateInput
            value={draftFilters.to}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, to: event.target.value }))
            }
            aria-label="To"
          />
        </label>
        <label className="pur-report-toolbar-field">
          <span>Category</span>
          <SelectInput
            value={draftFilters.category}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, category: event.target.value }))
            }
            placeholder="All categories"
            options={report.filterOptions.categories}
            aria-label="Category"
          />
        </label>
        <label className="pur-report-toolbar-field">
          <span>Employee</span>
          <SelectInput
            value={draftFilters.employee}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, employee: event.target.value }))
            }
            placeholder="All employees"
            options={employeeOptions}
            aria-label="Employee"
          />
        </label>
        <label className="pur-report-toolbar-field">
          <span>Description has</span>
          <TextInput
            value={draftFilters.description}
            onChange={(event) =>
              setDraftFilters((prev) => ({ ...prev, description: event.target.value }))
            }
            placeholder="e.g. petrol"
            aria-label="Description has"
          />
        </label>
        <button type="button" className="set-btn is-primary" onClick={applyFilters}>
          Apply
        </button>
        <button type="button" className="set-btn is-ghost" onClick={resetFilters}>
          Reset
        </button>
      </div>

      <div className="pur-report-kpi-row">
        <KpiBox
          kicker="Total spent"
          value={formatMoney(kpis.totalSpent, 'INR')}
          sub={`Incl. tax ${formatMoney(kpis.totalTax, 'INR')}`}
        />
        <KpiBox
          kicker="Expenses"
          value={String(kpis.expensesCount)}
          sub="Expense line items"
        />
        <KpiBox
          kicker="Employees"
          value={String(kpis.employeesCount)}
          sub="Linked to an employee"
        />
        <KpiBox
          kicker="Not linked to employee"
          value={formatMoney(kpis.notLinkedAmount, 'INR')}
          sub={`${kpis.notLinkedCount} ${kpis.notLinkedCount === 1 ? 'expense' : 'expenses'}`}
        />
      </div>

      {report.isEmpty ? (
        <Card>
          <ReportEmpty
            title="No expenses in this period"
            text="Try other dates, or clear the category and description filters."
            icon={<LineChartIcon size={22} />}
          />
        </Card>
      ) : (
        <>
          <Card
            title="Expense by Category"
            subtitle="Employee-attributed expenses grouped by product category."
          >
            <BarBreakdown
              rows={report.byCategory.map((row) => ({
                ...row,
                key: row.category,
                label: row.category,
              }))}
              labelKey="label"
              valueKey="total"
              formatValue={(value) => formatMoney(value, 'INR')}
              meta={(row) => `${row.count} ${row.count === 1 ? 'expense' : 'expenses'}`}
              tone="blue"
            />
          </Card>

          <ReportTable
            title="Employee Expense Details"
            subtitle="Expenses grouped by employee, including unlinked items."
            rows={report.employeeDetails}
            emptyTitle="No expenses in this period"
            emptyText="Try other dates, or clear the category and description filters."
            emptyIcon={<UsersIcon size={22} />}
            footer={
              report.employeeDetails.length > 0 ? (
                <tr className="pur-report-grand-total">
                  <td>Grand Total</td>
                  <td className="is-right">{kpis.expensesCount}</td>
                  <td className="is-right">{formatMoney(kpis.totalAmount, 'INR')}</td>
                  <td className="is-right">{formatMoney(kpis.totalTax, 'INR')}</td>
                  <td className="is-right">{formatMoney(kpis.totalSpent, 'INR')}</td>
                  <td colSpan={2} />
                </tr>
              ) : null
            }
            columns={[
              {
                key: 'employee',
                label: 'Employee',
                render: (row) =>
                  row.linked ? (
                    <span className="pur-doc-no">{row.employee}</span>
                  ) : (
                    <span className="set-badge is-amber">Not linked to employee</span>
                  ),
              },
              { key: 'expenses', label: 'Expenses', align: 'right' },
              {
                key: 'amount',
                label: 'Amount',
                align: 'right',
                render: (row) => formatMoney(row.amount, 'INR'),
              },
              {
                key: 'tax',
                label: 'Tax',
                align: 'right',
                render: (row) => formatMoney(row.tax, 'INR'),
              },
              {
                key: 'total',
                label: 'Total (Incl. Tax)',
                align: 'right',
                render: (row) => (
                  <span className="pur-money">{formatMoney(row.total, 'INR')}</span>
                ),
              },
              {
                key: 'firstDate',
                label: 'First Expense',
                render: (row) => formatDateDisplay(row.firstDate),
              },
              {
                key: 'lastDate',
                label: 'Last Expense',
                render: (row) => formatDateDisplay(row.lastDate),
              },
            ]}
          />
        </>
      )}
    </>
  )
}

function VendorOutstandingView({ purchases }) {
  const report = useMemo(
    () =>
      buildVendorOutstandingReport({
        bills: purchases.bills,
        payments: purchases.payments,
      }),
    [purchases.bills, purchases.payments],
  )
  const { kpis } = report
  return (
    <>
      <PurchaseHeader
        title="Vendor Outstanding"
        subtitle="Vendor-wise payable balances and open bills that are due or overdue."
      />
      <StatGrid cols={4}>
        <StatCard
          label="Total Outstanding"
          value={formatMoney(kpis.totalOutstanding, 'INR')}
          hint="Payable to vendors"
          tone="cyan"
          icon={<IndianRupeeIcon size={17} />}
        />
        <StatCard
          label="Overdue"
          value={formatMoney(kpis.overdueAmount, 'INR')}
          hint="Past the due date"
          tone={kpis.overdueAmount > 0 ? 'red' : 'neutral'}
          icon={<ClockIcon size={17} />}
        />
        <StatCard
          label="Vendors with Dues"
          value={String(kpis.vendorsCount)}
          hint="Outstanding vendors"
          tone="amber"
          icon={<UsersIcon size={17} />}
        />
        <StatCard
          label="Open Bills"
          value={String(kpis.billsCount)}
          hint="Unpaid or partially paid"
          tone="blue"
          icon={<FileTextIcon size={17} />}
        />
      </StatGrid>

      <ReportTable
        title="Vendor Outstanding"
        subtitle="Vendor-wise payable balance, overdue amount and oldest due date."
        rows={report.vendorDetails}
        emptyTitle="No outstanding balances"
        emptyText="All vendor bills are settled. New unpaid bills will appear here."
        emptyIcon={<HandCoinsIcon size={22} />}
        columns={[
          {
            key: 'vendor',
            label: 'Vendor',
            render: (row) => <span className="pur-cell-clip">{row.vendor}</span>,
          },
          { key: 'bills', label: 'Open Bills', align: 'right' },
          {
            key: 'total',
            label: 'Billed',
            align: 'right',
            render: (row) => formatMoney(row.total, 'INR'),
          },
          {
            key: 'paid',
            label: 'Paid',
            align: 'right',
            render: (row) => formatMoney(row.paid, 'INR'),
          },
          {
            key: 'due',
            label: 'Outstanding',
            align: 'right',
            render: (row) => (
              <span className="pur-money pur-due-strong">{formatMoney(row.due, 'INR')}</span>
            ),
          },
          {
            key: 'overdue',
            label: 'Overdue',
            align: 'right',
            render: (row) =>
              row.overdue > 0 ? (
                <span className="set-badge is-red">{formatMoney(row.overdue, 'INR')}</span>
              ) : (
                formatMoney(0, 'INR')
              ),
          },
          {
            key: 'oldestDue',
            label: 'Oldest Due',
            render: (row) => formatDateDisplay(row.oldestDue),
          },
        ]}
      />

      <ReportTable
        title="Outstanding Bills"
        subtitle="Open bills ordered by overdue status and due date."
        rows={report.billDetails}
        emptyTitle="No open bills"
        emptyText="Bills with a remaining due amount will be listed here."
        emptyIcon={<FileTextIcon size={22} />}
        columns={[
          {
            key: 'number',
            label: 'Bill #',
            render: (row) => <span className="pur-doc-no">{row.number}</span>,
          },
          {
            key: 'vendor',
            label: 'Vendor',
            render: (row) => <span className="pur-cell-clip">{row.vendor}</span>,
          },
          {
            key: 'dueDate',
            label: 'Due Date',
            render: (row) => formatDateDisplay(row.dueDate),
          },
          {
            key: 'status',
            label: 'Status',
            render: (row) => (
              <span
                className={`set-badge is-${
                  row.status === 'Overdue'
                    ? 'red'
                    : row.status === 'Partial'
                      ? 'amber'
                      : 'blue'
                }`}
              >
                {row.status}
              </span>
            ),
          },
          {
            key: 'total',
            label: 'Total',
            align: 'right',
            render: (row) => formatMoney(row.total, row.currency || 'INR'),
          },
          {
            key: 'paid',
            label: 'Paid',
            align: 'right',
            render: (row) => formatMoney(row.paid, row.currency || 'INR'),
          },
          {
            key: 'due',
            label: 'Due',
            align: 'right',
            render: (row) => (
              <span className="pur-money pur-due-strong">
                {formatMoney(row.due, row.currency || 'INR')}
              </span>
            ),
          },
        ]}
      />
    </>
  )
}

function VendorAdvancesView({ purchases }) {
  const [tab, setTab] = useState('By Vendor')
  const report = useMemo(
    () => buildVendorAdvancesReport({ payments: purchases.payments }),
    [purchases.payments],
  )
  const { kpis } = report
  return (
    <>
      <PurchaseHeader
        title="Vendor Advances"
        subtitle="Advances and unallocated payment amounts by vendor and movement."
      />
      <StatGrid cols={4}>
        <StatCard
          label="Total Advances"
          value={formatMoney(kpis.totalAdvance, 'INR')}
          hint="Unadjusted vendor credit"
          tone="cyan"
          icon={<HandCoinsIcon size={17} />}
        />
        <StatCard
          label="Vendors"
          value={String(kpis.vendorsCount)}
          hint="With advance balance"
          tone="blue"
          icon={<UsersIcon size={17} />}
        />
        <StatCard
          label="Movements"
          value={String(kpis.movementsCount)}
          hint="Advance payment records"
          tone="green"
          icon={<FileTextIcon size={17} />}
        />
        <StatCard
          label="Latest Advance"
          value={kpis.latestDate ? formatDateDisplay(kpis.latestDate) : '—'}
          hint="Most recent advance date"
          tone="amber"
          icon={<CalendarIcon size={17} />}
        />
      </StatGrid>

      <div className="pur-report-tabs">
        <Segmented
          value={tab}
          onChange={setTab}
          options={['By Vendor', 'Movements']}
          className="pur-advance-tabs"
        />
      </div>

      {tab === 'By Vendor' ? (
        <ReportTable
          title="Advances By Vendor"
          subtitle="Advance and unallocated payment balances grouped by vendor."
          rows={report.byVendor}
          emptyTitle="No vendor advances"
          emptyText="Advance payments and unallocated payment amounts will appear here by vendor."
          emptyIcon={<WalletIcon size={22} />}
          columns={[
            {
              key: 'vendor',
              label: 'Vendor',
              render: (row) => <span className="pur-cell-clip">{row.vendor}</span>,
            },
            { key: 'count', label: 'Payments', align: 'right' },
            {
              key: 'advance',
              label: 'Advance',
              align: 'right',
              render: (row) => formatMoney(row.advance, 'INR'),
            },
            {
              key: 'unallocated',
              label: 'Unallocated',
              align: 'right',
              render: (row) => formatMoney(row.unallocated, 'INR'),
            },
            {
              key: 'total',
              label: 'Total Advance',
              align: 'right',
              render: (row) => (
                <span className="pur-money">{formatMoney(row.total, 'INR')}</span>
              ),
            },
            {
              key: 'lastDate',
              label: 'Last Advance',
              render: (row) => formatDateDisplay(row.lastDate),
            },
          ]}
        />
      ) : (
        <ReportTable
          title="Advance Movements"
          subtitle="Payment-wise advance and unallocated amounts."
          rows={report.movements}
          emptyTitle="No advance movements"
          emptyText="Payments marked as Advance or with an unallocated amount will be listed here."
          emptyIcon={<WalletIcon size={22} />}
          columns={[
            {
              key: 'number',
              label: 'Payment #',
              render: (row) => <span className="pur-doc-no">{row.number}</span>,
            },
            {
              key: 'date',
              label: 'Date',
              render: (row) => formatDateDisplay(row.date),
            },
            {
              key: 'vendor',
              label: 'Vendor',
              render: (row) => <span className="pur-cell-clip">{row.vendor}</span>,
            },
            {
              key: 'type',
              label: 'Type',
              render: (row) => (
                <span
                  className={`set-badge is-${row.type === 'Advance' ? 'cyan' : 'amber'}`}
                >
                  {row.type}
                </span>
              ),
            },
            { key: 'mode', label: 'Mode' },
            {
              key: 'amountPaid',
              label: 'Amount Paid',
              align: 'right',
              render: (row) => formatMoney(row.amountPaid, 'INR'),
            },
            {
              key: 'settled',
              label: 'Settled',
              align: 'right',
              render: (row) => formatMoney(row.settled, 'INR'),
            },
            {
              key: 'advance',
              label: 'Advance / Credit',
              align: 'right',
              render: (row) => (
                <span className="pur-money">{formatMoney(row.advance, 'INR')}</span>
              ),
            },
            {
              key: 'reference',
              label: 'Reference',
              render: (row) => row.reference || '—',
            },
          ]}
        />
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Root report view                                                    */
/* ------------------------------------------------------------------ */

export default function ReportsView({ viewId, purchases, catalog = [], toast }) {
  const today = todayIso()
  const hasAny =
    (purchases.bills || []).length > 0 ||
    (purchases.payments || []).length > 0 ||
    (purchases.grns || []).length > 0 ||
    (purchases.purchaseOrders || []).length > 0

  let body = null
  switch (viewId) {
    case 'purchase-report':
      body = <PurchaseReportView purchases={purchases} catalog={catalog} toast={toast} />
      break
    case 'purchase-by-product':
      body = <ProductReportView purchases={purchases} catalog={catalog} />
      break
    case 'purchase-by-vendor':
      body = <VendorReportView purchases={purchases} />
      break
    case 'purchase-by-branch':
      body = <BranchReportView purchases={purchases} />
      break
    case 'expense-by-vendor':
      body = <ExpenseByVendorView purchases={purchases} catalog={catalog} toast={toast} />
      break
    case 'expense-by-employee':
      body = <ExpensesByEmployeeView purchases={purchases} catalog={catalog} toast={toast} />
      break
    case 'vendor-outstanding':
      body = <VendorOutstandingView purchases={purchases} />
      break
    case 'vendor-advances':
      body = <VendorAdvancesView purchases={purchases} />
      break
    default:
      body = null
  }

  return (
    <div className="set-page pur-view pur-report-view" data-report={viewId}>
      {!hasAny && (
        <div className="pur-report-empty-note">
          <span>
            No purchase activity recorded yet for this company. Save bills or purchase orders to
            populate these reports.
          </span>
        </div>
      )}
      {body}
      <p className="pur-report-asof">Report generated as of {formatDateDisplay(today)}.</p>
    </div>
  )
}
