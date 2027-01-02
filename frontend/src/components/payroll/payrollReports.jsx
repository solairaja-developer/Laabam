import { useMemo, useState } from 'react'
import { Card, EmptyState, SelectInput, StatCard, StatGrid, TextInput } from '../settings/ui.jsx'
import {
  BarChartIcon,
  BuildingIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadIcon,
  FileTextIcon,
  IndianRupeeIcon,
  PrinterIcon,
  ShieldIcon,
  UsersIcon,
  WalletIcon,
} from '../icons.jsx'
import {
  employeeName,
  findEmployee,
  formatMoney,
  monthLabelFromDate,
  num,
  parseDate,
  round2,
} from './payrollData.js'
import { PayFormHeader, StatusPill } from './payrollUi.jsx'
import {
  buildExportRows,
  exportCsv,
  exportPdfLandscape,
  exportXlsx,
  printReport,
} from '../purchase/reportExport.js'

export const PAYROLL_REPORT_VIEWS = [
  'payroll-summary',
  'salary-register',
  'attendance-report',
  'leave-report',
  'statutory-report',
  'recruitment-report',
  'compliance-report',
]

const REPORT_META = {
  'payroll-summary': {
    title: 'Payroll Summary',
    subtitle: 'Analyse payroll cost, salary payments and statutory liabilities across periods.',
    file: 'payroll-summary',
  },
  'salary-register': {
    title: 'Salary Register',
    subtitle: 'Employee-wise earnings, deductions and net salary for the selected period.',
    file: 'salary-register',
  },
  'attendance-report': {
    title: 'Attendance Report',
    subtitle: 'Review attendance status counts and attendance percentage by employee.',
    file: 'attendance-report',
  },
  'leave-report': {
    title: 'Leave Report',
    subtitle: 'Track leave applications, approvals and employee leave balances.',
    file: 'leave-report',
  },
  'statutory-report': {
    title: 'Statutory Report',
    subtitle: 'Review PF, ESI and professional tax dues alongside recorded challan payments.',
    file: 'statutory-report',
  },
  'recruitment-report': {
    title: 'Recruitment Report',
    subtitle: 'Measure hiring pipeline health, stage distribution and scheduled interviews.',
    file: 'recruitment-report',
  },
  'compliance-report': {
    title: 'Compliance Report',
    subtitle: 'Summarise principal employers, work orders, workers\' compensation policies and tax forms.',
    file: 'compliance-report',
  },
}

function todayStamp() {
  const d = new Date()
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`
}

function safeNum(v) {
  return num(v)
}

function slipPeriodLabel(slip) {
  if (slip?.periodStart && slip?.periodEnd) return `${slip.periodStart} to ${slip.periodEnd}`
  return monthLabelFromDate(slip?.payDate) || 'Unspecified period'
}

function paymentPeriodLabel(payment) {
  if (payment?.payMonth) return payment.payMonth
  return monthLabelFromDate(payment?.paymentDate) || 'Unspecified period'
}

function empLabel(employees, id, fallback = '') {
  const emp = findEmployee(employees, id)
  if (emp) return employeeName(emp) || fallback || 'Unnamed Employee'
  return fallback || (id && id !== 'All Employees' ? String(id) : '')
}

function empCodeLabel(employees, id) {
  const emp = findEmployee(employees, id)
  return emp?.employeeCode || emp?.docNumber || ''
}

function empDepartment(employees, id) {
  const emp = findEmployee(employees, id)
  return emp?.department || ''
}

function empDesignation(employees, id) {
  const emp = findEmployee(employees, id)
  return emp?.designation || ''
}

function uniqueOptions(values) {
  return Array.from(new Set(values.map((v) => String(v || '').trim()).filter(Boolean))).sort()
}

function downloadReport(kind, { base, title, subtitle, data, sheetName, toast }) {
  if (kind === 'xlsx') {
    exportXlsx(base, buildExportRows(data), sheetName || title)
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

function ExportActions({ onExport }) {
  return (
    <>
      <button type="button" className="set-btn is-ghost is-sm" onClick={() => onExport('print')}>
        <PrinterIcon size={15} /> Print
      </button>
      <button type="button" className="set-btn is-soft is-sm" onClick={() => onExport('csv')}>
        <DownloadIcon size={15} /> Export CSV
      </button>
      <button type="button" className="set-btn is-soft is-sm" onClick={() => onExport('xlsx')}>
        <DownloadIcon size={15} /> Export Excel
      </button>
      <button type="button" className="set-btn is-primary is-sm" onClick={() => onExport('pdf')}>
        <FileTextIcon size={15} /> Export PDF
      </button>
    </>
  )
}

function ReportFilter({ label, children }) {
  return (
    <label className="pay-report-filter">
      <span>{label}</span>
      {children}
    </label>
  )
}

function ReportTable({ title, subtitle, columns, rows, emptyTitle, emptyText, footer, tableKey }) {
  return (
    <Card title={title} subtitle={subtitle} pad={false}>
      {rows.length === 0 ? (
        <div className="set-card-body">
          <EmptyState
            icon={<span className="pur-empty-icon"><BarChartIcon size={22} /></span>}
            title={emptyTitle || 'No data available'}
            text={emptyText || 'Records will appear here once data is saved.'}
          />
        </div>
      ) : (
        <div className="pur-table-wrap pay-report-table-wrap">
          <table className="pay-report-table">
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
              {rows.map((row, idx) => (
                <tr key={row.id || row.key || row.__key || `${tableKey || 'row'}-${idx}`}>
                  {columns.map((col) => (
                    <td key={col.key} className={col.align === 'right' ? 'is-right' : ''}>
                      {col.render ? col.render(row, idx) : (row[col.key] ?? '-') || '-'}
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

function StatusBadge({ status }) {
  const s = String(status || '').toLowerCase()
  const tone =
    s.includes('paid') || s.includes('approv') || s.includes('active') || s.includes('hired') || s.includes('present') || s.includes('completed')
      ? 'success'
      : s.includes('pending') || s.includes('draft') || s.includes('schedul') || s.includes('open')
        ? 'warning'
        : s.includes('reject') || s.includes('cancel') || s.includes('absent') || s.includes('expired')
          ? 'danger'
          : 'neutral'
  return <StatusPill tone={tone}>{status || '-'}</StatusPill>
}

/* ------------------------------------------------------------------ */
/* 1. Payroll Summary                                                  */
/* ------------------------------------------------------------------ */

function PayrollSummaryReport({ data, toast }) {
  const employees = data.employees || []
  const slips = data.salarySlips || []
  const payments = data.salaryPayments || []
  const [period, setPeriod] = useState('')
  const [department, setDepartment] = useState('')

  const periods = useMemo(() => {
    const set = new Set()
    for (const s of slips) set.add(slipPeriodLabel(s))
    for (const p of payments) set.add(paymentPeriodLabel(p))
    return Array.from(set).sort()
  }, [slips, payments])

  const departments = useMemo(
    () => uniqueOptions(employees.map((e) => e.department).filter(Boolean)),
    [employees],
  )

  const filteredSlips = useMemo(
    () =>
      slips.filter((s) => {
        if (period && slipPeriodLabel(s) !== period) return false
        if (department && empDepartment(employees, s.employee) !== department) return false
        return true
      }),
    [slips, period, department, employees],
  )

  const filteredPayments = useMemo(
    () =>
      payments.filter((p) => {
        if (period && paymentPeriodLabel(p) !== period) return false
        if (department && empDepartment(employees, p.employee) !== department) return false
        return true
      }),
    [payments, period, department, employees],
  )

  const summary = useMemo(() => {
    const gross = round2(filteredSlips.reduce((sum, s) => sum + safeNum(s.gross ?? s.grossSalary), 0))
    const net = round2(filteredSlips.reduce((sum, s) => sum + safeNum(s.net ?? s.netSalary), 0))
    const deductions = round2(filteredSlips.reduce((sum, s) => sum + safeNum(s.totalDeductions), 0))
    const employer = round2(
      filteredSlips.reduce((sum, s) => {
        const pf = safeNum(s.employerPf)
        const esi = safeNum(s.employerEsi)
        // employerTotal is the sum of employerPf + employerEsi; use it only as a fallback.
        return sum + (pf || esi ? pf + esi : safeNum(s.employerTotal))
      }, 0),
    )
    const paid = round2(
      filteredPayments
        .filter((p) => String(p.status || '').toLowerCase() === 'paid')
        .reduce((sum, p) => sum + safeNum(p.netSalary), 0),
    )
    const pending = round2(
      filteredPayments
        .filter((p) => String(p.status || '').toLowerCase() !== 'paid')
        .reduce((sum, p) => sum + safeNum(p.netSalary), 0),
    )
    const statutory = round2(
      filteredSlips.reduce((sum, s) => sum + safeNum(s.pf) + safeNum(s.esi) + safeNum(s.pt), 0),
    )
    return { gross, net, deductions, employer, paid, pending, statutory }
  }, [filteredSlips, filteredPayments])

  const byDepartment = useMemo(() => {
    const map = new Map()
    for (const slip of filteredSlips) {
      const dept = empDepartment(employees, slip.employee) || 'Unassigned'
      const prev = map.get(dept) || { id: dept, department: dept, employees: new Set(), slips: 0, gross: 0, deductions: 0, net: 0, statutory: 0 }
      prev.employees.add(String(slip.employee))
      prev.slips += 1
      prev.gross += safeNum(slip.gross ?? slip.grossSalary)
      prev.deductions += safeNum(slip.totalDeductions)
      prev.net += safeNum(slip.net ?? slip.netSalary)
      prev.statutory += safeNum(slip.pf) + safeNum(slip.esi) + safeNum(slip.pt)
      map.set(dept, prev)
    }
    return Array.from(map.values()).map((row) => ({
      ...row,
      employeeCount: row.employees.size,
      gross: round2(row.gross),
      deductions: round2(row.deductions),
      net: round2(row.net),
      statutory: round2(row.statutory),
    }))
  }, [filteredSlips, employees])

  const slipRows = useMemo(
    () =>
      filteredSlips.map((s) => ({
        ...s,
        key: s.id,
        employeeName: empLabel(employees, s.employee, s.employeeName),
        employeeCode: empCodeLabel(employees, s.employee),
        department: empDepartment(employees, s.employee) || 'Unassigned',
        period: slipPeriodLabel(s),
      })),
    [filteredSlips, employees],
  )

  const paymentRows = useMemo(
    () =>
      filteredPayments.map((p) => ({
        ...p,
        key: p.id,
        employeeName: empLabel(employees, p.employee),
        employeeCode: empCodeLabel(employees, p.employee),
        period: paymentPeriodLabel(p),
      })),
    [filteredPayments, employees],
  )

  const exportData = {
    meta: [
      ['Report', 'Payroll Summary'],
      ['Period', period || 'All Periods'],
      ['Department', department || 'All Departments'],
      ['Generated', todayStamp()],
    ],
    sections: [
      {
        heading: 'Summary',
        columns: ['Metric', 'Value'],
        rows: [
          ['Total Gross Payroll', summary.gross],
          ['Total Deductions', summary.deductions],
          ['Total Net Payroll', summary.net],
          ['Employer Contributions', summary.employer],
          ['Statutory (Employee PF + ESI + PT)', summary.statutory],
          ['Salary Paid', summary.paid],
          ['Salary Pending Payment', summary.pending],
        ],
      },
      {
        heading: 'Department Breakdown',
        columns: ['Department', 'Employees', 'Slips', 'Gross', 'Deductions', 'Net', 'Statutory'],
        rows: byDepartment.map((r) => [r.department, r.employeeCount, r.slips, r.gross, r.deductions, r.net, r.statutory]),
      },
      {
        heading: 'Salary Slips',
        columns: ['Slip #', 'Employee', 'Department', 'Period', 'Gross', 'Deductions', 'Net', 'Status'],
        rows: slipRows.map((r) => [
          r.slipNumber || r.docNumber || '',
          r.employeeName,
          r.department,
          r.period,
          safeNum(r.gross ?? r.grossSalary),
          safeNum(r.totalDeductions),
          safeNum(r.net ?? r.netSalary),
          r.status || '',
        ]),
      },
      {
        heading: 'Salary Payments',
        columns: ['Payment #', 'Employee', 'Pay Month', 'Payment Date', 'Gross', 'Deductions', 'Net', 'Status'],
        rows: paymentRows.map((r) => [
          r.paymentNumber || r.docNumber || '',
          r.employeeName,
          r.period,
          r.paymentDate || '',
          safeNum(r.grossSalary),
          safeNum(r.totalDeductions),
          safeNum(r.netSalary),
          r.status || '',
        ]),
      },
    ],
  }

  const onExport = (kind) => {
    if (kind === 'print') {
      printReport()
      return
    }
    downloadReport(kind, {
      base: `${REPORT_META['payroll-summary'].file}-${todayStamp()}`,
      title: REPORT_META['payroll-summary'].title,
      subtitle: REPORT_META['payroll-summary'].subtitle,
      data: exportData,
      sheetName: 'Payroll Summary',
      toast,
    })
  }

  return (
    <>
      <PayFormHeader
        title={REPORT_META['payroll-summary'].title}
        subtitle={REPORT_META['payroll-summary'].subtitle}
        actions={<ExportActions onExport={onExport} />}
      />
      <div className="set-card pay-report-toolbar-card">
        <div className="set-card-body">
          <div className="pay-report-filters">
            <ReportFilter label="Pay Period">
              <SelectInput
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="All Periods"
                options={periods}
              />
            </ReportFilter>
            <ReportFilter label="Department">
              <SelectInput
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="All Departments"
                options={departments}
              />
            </ReportFilter>
          </div>
        </div>
      </div>
      <StatGrid cols={4}>
        <StatCard label="Total Gross Payroll" value={formatMoney(summary.gross)} hint={`${filteredSlips.length} salary slips`} tone="info" icon={<IndianRupeeIcon size={18} />} />
        <StatCard label="Total Net Payroll" value={formatMoney(summary.net)} hint={`Deductions ${formatMoney(summary.deductions)}`} tone="success" icon={<WalletIcon size={18} />} />
        <StatCard label="Salary Paid" value={formatMoney(summary.paid)} hint={`${filteredPayments.filter((p) => String(p.status || '').toLowerCase() === 'paid').length} paid payments`} tone="success" icon={<CheckCircleIcon size={18} />} />
        <StatCard label="Pending Payments" value={formatMoney(summary.pending)} hint={`${filteredPayments.filter((p) => String(p.status || '').toLowerCase() !== 'paid').length} draft payments`} tone="warning" icon={<CalendarIcon size={18} />} />
      </StatGrid>
      <div className="pay-report-sections">
        <ReportTable
          title="Department-wise Payroll"
          subtitle="Salary slips grouped by department"
          columns={[
            { key: 'department', label: 'Department', render: (r) => <strong>{r.department}</strong> },
            { key: 'employeeCount', label: 'Employees', align: 'right' },
            { key: 'slips', label: 'Slips', align: 'right' },
            { key: 'gross', label: 'Gross', align: 'right', render: (r) => formatMoney(r.gross) },
            { key: 'deductions', label: 'Deductions', align: 'right', render: (r) => formatMoney(r.deductions) },
            { key: 'statutory', label: 'Statutory', align: 'right', render: (r) => formatMoney(r.statutory) },
            { key: 'net', label: 'Net Pay', align: 'right', render: (r) => <strong>{formatMoney(r.net)}</strong> },
          ]}
          rows={byDepartment}
          emptyTitle="No salary slips for this selection"
          emptyText="Run Payroll to generate salary slips for employees."
          tableKey="summary-dept"
        />
        <ReportTable
          title="Salary Slips"
          subtitle="Generated salary slips in the selected period"
          columns={[
            { key: 'slip', label: 'Slip #', render: (r) => <span className="pay-mono">{r.slipNumber || r.docNumber}</span> },
            { key: 'employee', label: 'Employee', render: (r) => (<div><strong>{r.employeeName}</strong><small className="pay-cell-sub">{r.employeeCode}</small></div>) },
            { key: 'department', label: 'Department' },
            { key: 'period', label: 'Period' },
            { key: 'gross', label: 'Gross', align: 'right', render: (r) => formatMoney(r.gross ?? r.grossSalary) },
            { key: 'net', label: 'Net', align: 'right', render: (r) => <strong>{formatMoney(r.net ?? r.netSalary)}</strong> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status || 'Draft'} /> },
          ]}
          rows={slipRows}
          emptyTitle="No salary slips yet"
          emptyText="Run Payroll to generate salary slips for the selected period."
          tableKey="summary-slips"
        />
        <ReportTable
          title="Salary Payments"
          subtitle="Recorded salary payments"
          columns={[
            { key: 'payment', label: 'Payment #', render: (r) => <span className="pay-mono">{r.paymentNumber || r.docNumber}</span> },
            { key: 'employee', label: 'Employee', render: (r) => (<div><strong>{r.employeeName}</strong><small className="pay-cell-sub">{r.employeeCode}</small></div>) },
            { key: 'period', label: 'Pay Month' },
            { key: 'paymentDate', label: 'Payment Date' },
            { key: 'netSalary', label: 'Net Salary', align: 'right', render: (r) => <strong>{formatMoney(r.netSalary)}</strong> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status || 'Draft'} /> },
          ]}
          rows={paymentRows}
          emptyTitle="No salary payments recorded"
          emptyText="Record salary payments from the Salary Payments section."
          tableKey="summary-payments"
        />
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* 2. Salary Register                                                  */
/* ------------------------------------------------------------------ */

function SalaryRegisterReport({ data, toast }) {
  const employees = data.employees || []
  const slips = data.salarySlips || []
  const payments = data.salaryPayments || []
  const [period, setPeriod] = useState('')
  const [department, setDepartment] = useState('')
  const [search, setSearch] = useState('')

  const periods = useMemo(() => {
    const set = new Set()
    for (const s of slips) set.add(slipPeriodLabel(s))
    for (const p of payments) set.add(paymentPeriodLabel(p))
    return Array.from(set).sort()
  }, [slips, payments])

  const departments = useMemo(
    () => uniqueOptions(employees.map((e) => e.department).filter(Boolean)),
    [employees],
  )

  const rows = useMemo(() => {
    const fromSlips = slips.map((s) => ({
      id: s.id,
      source: 'Salary Slip',
      slipNumber: s.slipNumber || s.docNumber || '',
      employee: s.employee,
      employeeName: empLabel(employees, s.employee, s.employeeName),
      employeeCode: empCodeLabel(employees, s.employee),
      department: empDepartment(employees, s.employee) || s.department || '',
      designation: empDesignation(employees, s.employee) || s.designation || '',
      period: slipPeriodLabel(s),
      basic: safeNum(s.basic ?? s.basicSalary),
      hra: safeNum(s.hra),
      allowances: safeNum(s.allowances),
      gross: safeNum(s.gross ?? s.grossSalary),
      pf: safeNum(s.pf),
      esi: safeNum(s.esi),
      pt: safeNum(s.pt),
      otherDeductions: round2(Math.max(0, safeNum(s.totalDeductions) - safeNum(s.pf) - safeNum(s.esi) - safeNum(s.pt))),
      totalDeductions: safeNum(s.totalDeductions),
      net: safeNum(s.net ?? s.netSalary),
      status: s.status || 'Draft',
    }))
    const linkedPaymentIds = new Set()
    const slipIds = new Set(slips.map((s) => String(s.id)))
    for (const s of slips) {
      if (s.paidPaymentId !== undefined && s.paidPaymentId !== null) {
        linkedPaymentIds.add(String(s.paidPaymentId))
      }
    }
    for (const p of payments) {
      if (p.salarySlipId !== undefined && p.salarySlipId !== null && p.salarySlipId !== '' && slipIds.has(String(p.salarySlipId))) {
        linkedPaymentIds.add(String(p.id))
      }
    }
    const manualRows = payments
      .filter((p) => !linkedPaymentIds.has(String(p.id)))
      .map((p) => ({
        id: p.id,
        source: 'Salary Payment',
        slipNumber: p.paymentNumber || p.docNumber || '',
        employee: p.employee,
        employeeName: empLabel(employees, p.employee),
        employeeCode: empCodeLabel(employees, p.employee),
        department: empDepartment(employees, p.employee) || '',
        designation: empDesignation(employees, p.employee) || '',
        period: paymentPeriodLabel(p),
        basic: safeNum(p.basicSalary),
        hra: 0,
        allowances: round2(Math.max(0, safeNum(p.grossSalary) - safeNum(p.basicSalary))),
        gross: safeNum(p.grossSalary),
        pf: 0,
        esi: 0,
        pt: 0,
        otherDeductions: safeNum(p.totalDeductions),
        totalDeductions: safeNum(p.totalDeductions),
        net: safeNum(p.netSalary),
        status: p.status || 'Draft',
      }))
    return [...fromSlips, ...manualRows]
  }, [slips, payments, employees])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (period && row.period !== period) return false
      if (department && row.department !== department) return false
      if (q && !`${row.employeeName} ${row.employeeCode} ${row.department} ${row.designation} ${row.slipNumber}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [rows, period, department, search])

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, r) => ({
          basic: acc.basic + r.basic,
          hra: acc.hra + r.hra,
          allowances: acc.allowances + r.allowances,
          gross: acc.gross + r.gross,
          pf: acc.pf + r.pf,
          esi: acc.esi + r.esi,
          pt: acc.pt + r.pt,
          otherDeductions: acc.otherDeductions + r.otherDeductions,
          totalDeductions: acc.totalDeductions + r.totalDeductions,
          net: acc.net + r.net,
        }),
        { basic: 0, hra: 0, allowances: 0, gross: 0, pf: 0, esi: 0, pt: 0, otherDeductions: 0, totalDeductions: 0, net: 0 },
      ),
    [filtered],
  )

  const exportData = {
    meta: [
      ['Report', 'Salary Register'],
      ['Period', period || 'All Periods'],
      ['Department', department || 'All Departments'],
      ['Generated', todayStamp()],
    ],
    sections: [
      {
        heading: 'Salary Register',
        columns: ['Slip #', 'Employee', 'Code', 'Department', 'Designation', 'Period', 'Basic', 'HRA', 'Allowances', 'Gross', 'PF', 'ESI', 'PT', 'Other Deductions', 'Total Deductions', 'Net', 'Status'],
        rows: filtered.map((r) => [
          r.slipNumber, r.employeeName, r.employeeCode, r.department, r.designation, r.period,
          r.basic, r.hra, r.allowances, r.gross, r.pf, r.esi, r.pt, r.otherDeductions, r.totalDeductions, r.net, r.status,
        ]),
      },
      {
        heading: 'Totals',
        columns: ['Basic', 'HRA', 'Allowances', 'Gross', 'PF', 'ESI', 'PT', 'Other Deductions', 'Total Deductions', 'Net'],
        rows: [[
          totals.basic, totals.hra, totals.allowances, totals.gross, totals.pf, totals.esi, totals.pt,
          totals.otherDeductions, totals.totalDeductions, totals.net,
        ]],
      },
    ],
  }

  const onExport = (kind) => {
    if (kind === 'print') {
      printReport()
      return
    }
    downloadReport(kind, {
      base: `${REPORT_META['salary-register'].file}-${todayStamp()}`,
      title: REPORT_META['salary-register'].title,
      subtitle: REPORT_META['salary-register'].subtitle,
      data: exportData,
      sheetName: 'Salary Register',
      toast,
    })
  }

  return (
    <>
      <PayFormHeader
        title={REPORT_META['salary-register'].title}
        subtitle={REPORT_META['salary-register'].subtitle}
        actions={<ExportActions onExport={onExport} />}
      />
      <div className="set-card pay-report-toolbar-card">
        <div className="set-card-body">
          <div className="pay-report-filters">
            <ReportFilter label="Pay Period">
              <SelectInput value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="All Periods" options={periods} />
            </ReportFilter>
            <ReportFilter label="Department">
              <SelectInput value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="All Departments" options={departments} />
            </ReportFilter>
            <ReportFilter label="Search Employee">
              <TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, code or slip #" />
            </ReportFilter>
          </div>
        </div>
      </div>
      <StatGrid cols={4}>
        <StatCard label="Employees in Register" value={new Set(filtered.map((r) => r.employee)).size} hint={`${filtered.length} salary rows`} tone="info" icon={<UsersIcon size={18} />} />
        <StatCard label="Gross Earnings" value={formatMoney(totals.gross)} hint={`Basic ${formatMoney(totals.basic)}`} tone="success" icon={<IndianRupeeIcon size={18} />} />
        <StatCard label="Total Deductions" value={formatMoney(totals.totalDeductions)} hint={`PF ${formatMoney(totals.pf)} · ESI ${formatMoney(totals.esi)}`} tone="warning" icon={<WalletIcon size={18} />} />
        <StatCard label="Net Salary" value={formatMoney(totals.net)} hint="Take-home payroll" tone="success" icon={<CheckCircleIcon size={18} />} />
      </StatGrid>
      <ReportTable
        title="Salary Register"
        subtitle="Employee-wise salary breakdown for the selected filters"
        columns={[
          { key: 'slipNumber', label: 'Slip #', render: (r) => <span className="pay-mono">{r.slipNumber}</span> },
          { key: 'employeeName', label: 'Employee', render: (r) => (<div><strong>{r.employeeName}</strong><small className="pay-cell-sub">{r.employeeCode}</small></div>) },
          { key: 'department', label: 'Department', render: (r) => r.department || '-' },
          { key: 'period', label: 'Period' },
          { key: 'basic', label: 'Basic', align: 'right', render: (r) => formatMoney(r.basic) },
          { key: 'hra', label: 'HRA', align: 'right', render: (r) => formatMoney(r.hra) },
          { key: 'allowances', label: 'Allowances', align: 'right', render: (r) => formatMoney(r.allowances) },
          { key: 'gross', label: 'Gross', align: 'right', render: (r) => <strong>{formatMoney(r.gross)}</strong> },
          { key: 'pf', label: 'PF', align: 'right', render: (r) => formatMoney(r.pf) },
          { key: 'esi', label: 'ESI', align: 'right', render: (r) => formatMoney(r.esi) },
          { key: 'pt', label: 'PT', align: 'right', render: (r) => formatMoney(r.pt) },
          { key: 'totalDeductions', label: 'Deductions', align: 'right', render: (r) => formatMoney(r.totalDeductions) },
          { key: 'net', label: 'Net', align: 'right', render: (r) => <strong>{formatMoney(r.net)}</strong> },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
        rows={filtered}
        emptyTitle="No salary rows found"
        emptyText="Run Payroll or record a Salary Payment to populate the salary register."
        footer={
          filtered.length > 0 ? (
            <tr className="pay-report-total-row">
              <td colSpan={4}><strong>Total</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.basic)}</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.hra)}</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.allowances)}</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.gross)}</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.pf)}</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.esi)}</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.pt)}</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.totalDeductions)}</strong></td>
              <td className="is-right"><strong>{formatMoney(totals.net)}</strong></td>
              <td />
            </tr>
          ) : null
        }
        tableKey="salary-register"
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* 3. Attendance Report                                                */
/* ------------------------------------------------------------------ */

function AttendanceReport({ data, toast }) {
  const employees = data.employees || []
  const records = data.attendance || []
  const [monthKey, setMonthKey] = useState('')
  const [department, setDepartment] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const months = useMemo(() => {
    const set = new Set()
    for (const rec of records) {
      const d = parseDate(rec.date)
      if (d) set.add(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`)
    }
    return Array.from(set).sort().reverse()
  }, [records])

  const departments = useMemo(
    () => uniqueOptions(employees.map((e) => e.department).filter(Boolean)),
    [employees],
  )

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const d = parseDate(rec.date)
      if (monthKey) {
        if (!d) return false
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
        if (key !== monthKey) return false
      }
      if (department && empDepartment(employees, rec.employee) !== department) return false
      if (statusFilter && String(rec.status) !== statusFilter) return false
      return true
    })
  }, [records, monthKey, department, statusFilter, employees])

  const rows = useMemo(() => {
    const map = new Map()
    for (const rec of filteredRecords) {
      const id = String(rec.employee)
      if (!map.has(id)) {
        map.set(id, {
          id,
          key: id,
          employeeName: empLabel(employees, id),
          employeeCode: empCodeLabel(employees, id),
          department: empDepartment(employees, id),
          present: 0,
          absent: 0,
          halfDay: 0,
          onLeave: 0,
          holiday: 0,
          lateIn: 0,
          total: 0,
        })
      }
      const row = map.get(id)
      row.total += 1
      switch (String(rec.status || '')) {
        case 'Present':
          row.present += 1
          break
        case 'Absent':
          row.absent += 1
          break
        case 'Half Day':
          row.halfDay += 1
          break
        case 'On Leave':
          row.onLeave += 1
          break
        case 'Holiday':
          row.holiday += 1
          break
        case 'Late In':
          row.lateIn += 1
          break
        default:
          break
      }
    }
    return Array.from(map.values())
      .map((row) => ({
        ...row,
        attendanceRate: row.total > 0 ? round2(((row.present + row.lateIn + row.halfDay * 0.5) / row.total) * 100) : 0,
      }))
      .sort((a, b) => a.employeeName.localeCompare(b.employeeName))
  }, [employees, filteredRecords])

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          present: acc.present + r.present,
          absent: acc.absent + r.absent,
          halfDay: acc.halfDay + r.halfDay,
          onLeave: acc.onLeave + r.onLeave,
          holiday: acc.holiday + r.holiday,
          lateIn: acc.lateIn + r.lateIn,
          total: acc.total + r.total,
        }),
        { present: 0, absent: 0, halfDay: 0, onLeave: 0, holiday: 0, lateIn: 0, total: 0 },
      ),
    [rows],
  )

  const avgRate = totals.total > 0
    ? round2(rows.reduce((sum, r) => sum + (r.total > 0 ? r.attendanceRate * r.total : 0), 0) / totals.total)
    : 0

  const exportData = {
    meta: [
      ['Report', 'Attendance Report'],
      ['Month', monthKey || 'All Months'],
      ['Department', department || 'All Departments'],
      ['Status', statusFilter || 'All Statuses'],
      ['Generated', todayStamp()],
    ],
    sections: [
      {
        heading: 'Summary',
        columns: ['Metric', 'Value'],
        rows: [
          ['Employees', rows.length],
          ['Marked Records', totals.total],
          ['Present', totals.present],
          ['Absent', totals.absent],
          ['Half Day', totals.halfDay],
          ['On Leave', totals.onLeave],
          ['Holiday', totals.holiday],
          ['Late In', totals.lateIn],
          ['Average Attendance %', avgRate],
        ],
      },
      {
        heading: 'Employee Attendance',
        columns: ['Employee', 'Code', 'Department', 'Present', 'Absent', 'Half Day', 'On Leave', 'Holiday', 'Late In', 'Total Marked', 'Attendance %'],
        rows: rows.map((r) => [r.employeeName, r.employeeCode, r.department, r.present, r.absent, r.halfDay, r.onLeave, r.holiday, r.lateIn, r.total, r.attendanceRate]),
      },
    ],
  }

  const onExport = (kind) => {
    if (kind === 'print') {
      printReport()
      return
    }
    downloadReport(kind, {
      base: `${REPORT_META['attendance-report'].file}-${todayStamp()}`,
      title: REPORT_META['attendance-report'].title,
      subtitle: REPORT_META['attendance-report'].subtitle,
      data: exportData,
      sheetName: 'Attendance Report',
      toast,
    })
  }

  return (
    <>
      <PayFormHeader
        title={REPORT_META['attendance-report'].title}
        subtitle={REPORT_META['attendance-report'].subtitle}
        actions={<ExportActions onExport={onExport} />}
      />
      <div className="set-card pay-report-toolbar-card">
        <div className="set-card-body">
          <div className="pay-report-filters">
            <ReportFilter label="Month">
              <SelectInput value={monthKey} onChange={(e) => setMonthKey(e.target.value)} placeholder="All Months" options={months} />
            </ReportFilter>
            <ReportFilter label="Department">
              <SelectInput value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="All Departments" options={departments} />
            </ReportFilter>
            <ReportFilter label="Status">
              <SelectInput
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                placeholder="All Statuses"
                options={['Present', 'Absent', 'Half Day', 'On Leave', 'Holiday', 'Late In']}
              />
            </ReportFilter>
          </div>
        </div>
      </div>
      <StatGrid cols={4}>
        <StatCard label="Marked Records" value={totals.total} hint={`${rows.length} employees`} tone="info" icon={<CalendarIcon size={18} />} />
        <StatCard label="Present" value={totals.present + totals.lateIn} hint={`${totals.lateIn} late-in`} tone="success" icon={<CheckCircleIcon size={18} />} />
        <StatCard label="Absent" value={totals.absent} hint={`${totals.halfDay} half days · ${totals.onLeave} on leave`} tone="danger" icon={<UsersIcon size={18} />} />
        <StatCard label="Average Attendance" value={`${avgRate}%`} hint={`${totals.holiday} holidays marked`} tone="success" icon={<BarChartIcon size={18} />} />
      </StatGrid>
      <ReportTable
        title="Employee Attendance Summary"
        subtitle="Attendance counts based on marked attendance records"
        columns={[
          { key: 'employeeName', label: 'Employee', render: (r) => (<div><strong>{r.employeeName}</strong><small className="pay-cell-sub">{r.employeeCode}</small></div>) },
          { key: 'department', label: 'Department', render: (r) => r.department || '-' },
          { key: 'present', label: 'Present', align: 'right' },
          { key: 'absent', label: 'Absent', align: 'right' },
          { key: 'halfDay', label: 'Half Day', align: 'right' },
          { key: 'onLeave', label: 'On Leave', align: 'right' },
          { key: 'holiday', label: 'Holiday', align: 'right' },
          { key: 'lateIn', label: 'Late In', align: 'right' },
          { key: 'total', label: 'Total', align: 'right', render: (r) => <strong>{r.total}</strong> },
          { key: 'attendanceRate', label: 'Attendance %', align: 'right', render: (r) => <strong>{r.attendanceRate}%</strong> },
        ]}
        rows={rows}
        emptyTitle="No attendance records found"
        emptyText="Mark attendance in Attendance Overview to populate this report."
        tableKey="attendance"
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* 4. Leave Report                                                     */
/* ------------------------------------------------------------------ */

function LeaveReport({ data, toast }) {
  const employees = data.employees || []
  const applications = data.leaveApplications || []
  const allocations = data.leaveAllocations || []
  const leaveTypes = data.leaveTypes || []
  const [status, setStatus] = useState('')
  const [leaveType, setLeaveType] = useState('')
  const [department, setDepartment] = useState('')

  const departments = useMemo(() => uniqueOptions(employees.map((e) => e.department).filter(Boolean)), [employees])
  const typeOptions = useMemo(
    () => uniqueOptions([...leaveTypes.map((t) => t.name), ...applications.map((a) => a.leaveType), ...allocations.map((a) => a.leaveType)]),
    [leaveTypes, applications, allocations],
  )

  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      if (status && String(app.status || '') !== status) return false
      if (leaveType && String(app.leaveType || '') !== leaveType) return false
      if (department && empDepartment(employees, app.employee) !== department) return false
      return true
    })
  }, [applications, status, leaveType, department, employees])

  const summary = useMemo(() => {
    const approved = filteredApps.filter((a) => String(a.status || '').toLowerCase() === 'approved')
    const pending = filteredApps.filter((a) => String(a.status || '').toLowerCase() === 'pending')
    const days = round2(filteredApps.reduce((sum, a) => sum + safeNum(a.totalDays), 0))
    return {
      total: filteredApps.length,
      approved: approved.length,
      pending: pending.length,
      days,
      allocated: round2(allocations.reduce((sum, a) => sum + safeNum(a.newLeaves) + safeNum(a.carryForward), 0)),
    }
  }, [filteredApps, allocations])

  const balanceRows = useMemo(() => {
    const map = new Map()
    const ensure = (empId, type) => {
      const key = `${empId}|${type}`
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          key,
          employee: empId,
          employeeName: empLabel(employees, empId),
          employeeCode: empCodeLabel(employees, empId),
          leaveType: type || 'Unspecified',
          allocated: 0,
          used: 0,
          pending: 0,
        })
      }
      return map.get(key)
    }
    for (const alloc of allocations) {
      if (department && empDepartment(employees, alloc.employee) !== department) continue
      if (leaveType && alloc.leaveType !== leaveType) continue
      const row = ensure(alloc.employee, alloc.leaveType)
      row.allocated += safeNum(alloc.newLeaves) + safeNum(alloc.carryForward)
    }
    for (const app of filteredApps) {
      const row = ensure(app.employee, app.leaveType)
      if (String(app.status || '').toLowerCase() === 'approved') row.used += safeNum(app.totalDays)
      else if (String(app.status || '').toLowerCase() === 'pending') row.pending += safeNum(app.totalDays)
    }
    return Array.from(map.values()).map((r) => ({
      ...r,
      allocated: round2(r.allocated),
      used: round2(r.used),
      pending: round2(r.pending),
      balance: round2(r.allocated - r.used),
    }))
  }, [allocations, filteredApps, department, leaveType, employees])

  const exportData = {
    meta: [
      ['Report', 'Leave Report'],
      ['Status', status || 'All Statuses'],
      ['Leave Type', leaveType || 'All Leave Types'],
      ['Department', department || 'All Departments'],
      ['Generated', todayStamp()],
    ],
    sections: [
      {
        heading: 'Summary',
        columns: ['Metric', 'Value'],
        rows: [
          ['Applications', summary.total],
          ['Approved', summary.approved],
          ['Pending', summary.pending],
          ['Total Days Requested', summary.days],
          ['Total Allocated Days', summary.allocated],
        ],
      },
      {
        heading: 'Leave Applications',
        columns: ['Application #', 'Employee', 'Code', 'Department', 'Leave Type', 'From', 'To', 'Days', 'Status'],
        rows: filteredApps.map((a) => [
          a.applicationNumber || a.docNumber || '',
          empLabel(employees, a.employee),
          empCodeLabel(employees, a.employee),
          empDepartment(employees, a.employee),
          a.leaveType || '',
          a.fromDate || '',
          a.toDate || '',
          safeNum(a.totalDays),
          a.status || '',
        ]),
      },
      {
        heading: 'Leave Balances',
        columns: ['Employee', 'Code', 'Leave Type', 'Allocated', 'Used', 'Pending', 'Balance'],
        rows: balanceRows.map((r) => [r.employeeName, r.employeeCode, r.leaveType, r.allocated, r.used, r.pending, r.balance]),
      },
    ],
  }

  const onExport = (kind) => {
    if (kind === 'print') {
      printReport()
      return
    }
    downloadReport(kind, {
      base: `${REPORT_META['leave-report'].file}-${todayStamp()}`,
      title: REPORT_META['leave-report'].title,
      subtitle: REPORT_META['leave-report'].subtitle,
      data: exportData,
      sheetName: 'Leave Report',
      toast,
    })
  }

  return (
    <>
      <PayFormHeader
        title={REPORT_META['leave-report'].title}
        subtitle={REPORT_META['leave-report'].subtitle}
        actions={<ExportActions onExport={onExport} />}
      />
      <div className="set-card pay-report-toolbar-card">
        <div className="set-card-body">
          <div className="pay-report-filters">
            <ReportFilter label="Status">
              <SelectInput value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All Statuses" options={['Pending', 'Approved', 'Rejected', 'Cancelled']} />
            </ReportFilter>
            <ReportFilter label="Leave Type">
              <SelectInput value={leaveType} onChange={(e) => setLeaveType(e.target.value)} placeholder="All Leave Types" options={typeOptions} />
            </ReportFilter>
            <ReportFilter label="Department">
              <SelectInput value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="All Departments" options={departments} />
            </ReportFilter>
          </div>
        </div>
      </div>
      <StatGrid cols={4}>
        <StatCard label="Total Applications" value={summary.total} hint={`${summary.approved} approved`} tone="info" icon={<FileTextIcon size={18} />} />
        <StatCard label="Pending Requests" value={summary.pending} hint="Awaiting review" tone="warning" icon={<ClockIcon size={18} />} />
        <StatCard label="Days Requested" value={summary.days} hint="Total leave days" tone="success" icon={<CalendarIcon size={18} />} />
        <StatCard label="Allocated Days" value={summary.allocated} hint={`${allocations.length} allocations`} tone="info" icon={<UsersIcon size={18} />} />
      </StatGrid>
      <div className="pay-report-sections">
        <ReportTable
          title="Leave Applications"
          subtitle="Leave requests matching the selected filters"
          columns={[
            { key: 'applicationNumber', label: 'Application #', render: (r) => <span className="pay-mono">{r.applicationNumber || r.docNumber}</span> },
            { key: 'employee', label: 'Employee', render: (r) => (<div><strong>{empLabel(employees, r.employee)}</strong><small className="pay-cell-sub">{empCodeLabel(employees, r.employee)}</small></div>) },
            { key: 'leaveType', label: 'Leave Type', render: (r) => r.leaveType || '-' },
            { key: 'fromDate', label: 'From' },
            { key: 'toDate', label: 'To' },
            { key: 'totalDays', label: 'Days', align: 'right', render: (r) => safeNum(r.totalDays) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status || 'Pending'} /> },
          ]}
          rows={filteredApps}
          emptyTitle="No leave applications found"
          emptyText="Submit leave applications from the Leave Applications section."
          tableKey="leave-apps"
        />
        <ReportTable
          title="Leave Balances"
          subtitle="Allocated, used and pending leave days by employee and leave type"
          columns={[
            { key: 'employeeName', label: 'Employee', render: (r) => (<div><strong>{r.employeeName}</strong><small className="pay-cell-sub">{r.employeeCode}</small></div>) },
            { key: 'leaveType', label: 'Leave Type' },
            { key: 'allocated', label: 'Allocated', align: 'right', render: (r) => `${r.allocated} d` },
            { key: 'used', label: 'Used', align: 'right', render: (r) => `${r.used} d` },
            { key: 'pending', label: 'Pending', align: 'right', render: (r) => `${r.pending} d` },
            { key: 'balance', label: 'Balance', align: 'right', render: (r) => <strong>{r.balance} d</strong> },
          ]}
          rows={balanceRows}
          emptyTitle="No leave balances yet"
          emptyText="Allocate leave days or submit leave applications to see balances."
          tableKey="leave-balances"
        />
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* 5. Statutory Report                                                 */
/* ------------------------------------------------------------------ */

function StatutoryReport({ data, toast }) {
  const employees = data.employees || []
  const slips = data.salarySlips || []
  const records = data.statutoryPayments || []
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const filteredRecords = useMemo(
    () =>
      records.filter((r) => {
        if (typeFilter && String(r.type || '').toUpperCase() !== typeFilter) return false
        if (statusFilter && String(r.status || '') !== statusFilter) return false
        return true
      }),
    [records, typeFilter, statusFilter],
  )

  const slipTotals = useMemo(() => {
    return slips.reduce(
      (acc, s) => ({
        pfEmployee: acc.pfEmployee + safeNum(s.pf),
        pfEmployer: acc.pfEmployer + safeNum(s.employerPf),
        esiEmployee: acc.esiEmployee + safeNum(s.esi),
        esiEmployer: acc.esiEmployer + safeNum(s.employerEsi),
        pt: acc.pt + safeNum(s.pt),
      }),
      { pfEmployee: 0, pfEmployer: 0, esiEmployee: 0, esiEmployer: 0, pt: 0 },
    )
  }, [slips])

  const paidByType = useMemo(() => {
    const types = { PF: 0, ESI: 0, PT: 0, TDS: 0 }
    for (const rec of filteredRecords) {
      if (String(rec.status || '').toLowerCase() !== 'paid') continue
      const key = String(rec.type || '').toUpperCase()
      if (types[key] !== undefined) types[key] += safeNum(rec.amount)
      else types[key] = safeNum(rec.amount)
    }
    return types
  }, [filteredRecords])

  const totalPaid = round2(filteredRecords.filter((r) => String(r.status || '').toLowerCase() === 'paid').reduce((sum, r) => sum + safeNum(r.amount), 0))
  const totalPending = round2(filteredRecords.filter((r) => String(r.status || '').toLowerCase() !== 'paid').reduce((sum, r) => sum + safeNum(r.amount), 0))
  const totalEmployeeStatutory = round2(slipTotals.pfEmployee + slipTotals.esiEmployee + slipTotals.pt)
  const totalEmployerStatutory = round2(slipTotals.pfEmployer + slipTotals.esiEmployer)

  const duesRows = useMemo(
    () =>
      slips.map((s, index) => {
        const pf = safeNum(s.pf)
        const employerPf = safeNum(s.employerPf)
        const esi = safeNum(s.esi)
        const employerEsi = safeNum(s.employerEsi)
        const pt = safeNum(s.pt)
        return {
          key: s.id || `dues-${index}`,
          code: empCodeLabel(employees, s.employee),
          employee: empLabel(employees, s.employee, s.employeeName),
          period: slipPeriodLabel(s),
          gross: safeNum(s.grossSalary ?? s.gross),
          pf,
          employerPf,
          esi,
          employerEsi,
          pt,
          totalEmployee: round2(pf + esi + pt),
          totalEmployer: round2(employerPf + employerEsi),
        }
      }),
    [slips, employees],
  )

  const exportData = {
    meta: [
      ['Report', 'Statutory Report'],
      ['Type', typeFilter || 'All Types'],
      ['Status', statusFilter || 'All Statuses'],
      ['Generated', todayStamp()],
    ],
    sections: [
      {
        heading: 'Summary',
        columns: ['Metric', 'Value'],
        rows: [
          ['Employee PF', slipTotals.pfEmployee],
          ['Employer PF', slipTotals.pfEmployer],
          ['Employee ESI', slipTotals.esiEmployee],
          ['Employer ESI', slipTotals.esiEmployer],
          ['Professional Tax', slipTotals.pt],
          ['Total Employee Statutory', totalEmployeeStatutory],
          ['Total Employer Statutory', totalEmployerStatutory],
          ['Statutory Paid', totalPaid],
          ['Statutory Pending', totalPending],
        ],
      },
      {
        heading: 'Employee Statutory Dues',
        columns: [
          'Employee Code',
          'Employee',
          'Period',
          'Gross Salary',
          'Employee PF',
          'Employer PF',
          'Employee ESI',
          'Employer ESI',
          'Professional Tax',
          'Total Employee',
          'Total Employer',
        ],
        rows: duesRows.map((r) => [
          r.code,
          r.employee,
          r.period,
          r.gross,
          r.pf,
          r.employerPf,
          r.esi,
          r.employerEsi,
          r.pt,
          r.totalEmployee,
          r.totalEmployer,
        ]),
      },
      {
        heading: 'Statutory Payments',
        columns: ['Payment #', 'Type', 'Month', 'Payment Date', 'Challan Number', 'Amount', 'Status'],
        rows: filteredRecords.map((r) => [
          r.paymentNumber || r.docNumber || '',
          r.type || '',
          r.month || '',
          r.paymentDate || '',
          r.challanNumber || '',
          safeNum(r.amount),
          r.status || '',
        ]),
      },
    ],
  }

  const onExport = (kind) => {
    if (kind === 'print') {
      printReport()
      return
    }
    downloadReport(kind, {
      base: `${REPORT_META['statutory-report'].file}-${todayStamp()}`,
      title: REPORT_META['statutory-report'].title,
      subtitle: REPORT_META['statutory-report'].subtitle,
      data: exportData,
      sheetName: 'Statutory Report',
      toast,
    })
  }

  return (
    <>
      <PayFormHeader
        title={REPORT_META['statutory-report'].title}
        subtitle={REPORT_META['statutory-report'].subtitle}
        actions={<ExportActions onExport={onExport} />}
      />
      <div className="set-card pay-report-toolbar-card">
        <div className="set-card-body">
          <div className="pay-report-filters">
            <ReportFilter label="Statutory Type">
              <SelectInput value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} placeholder="All Types" options={['PF', 'ESI', 'PT', 'TDS']} />
            </ReportFilter>
            <ReportFilter label="Status">
              <SelectInput value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} placeholder="All Statuses" options={['Paid', 'Pending', 'Draft']} />
            </ReportFilter>
          </div>
        </div>
      </div>
      <StatGrid cols={4}>
        <StatCard label="Employee Statutory" value={formatMoney(totalEmployeeStatutory)} hint={`PF ${formatMoney(slipTotals.pfEmployee)} · ESI ${formatMoney(slipTotals.esiEmployee)} · PT ${formatMoney(slipTotals.pt)}`} tone="info" icon={<ShieldIcon />} />
        <StatCard label="Employer Statutory" value={formatMoney(totalEmployerStatutory)} hint={`PF ${formatMoney(slipTotals.pfEmployer)} · ESI ${formatMoney(slipTotals.esiEmployer)}`} tone="warning" icon={<BuildingIcon />} />
        <StatCard label="Paid Challans" value={formatMoney(totalPaid)} hint={`${filteredRecords.filter((r) => String(r.status || '').toLowerCase() === 'paid').length} paid records`} tone="success" icon={<CheckCircleIcon />} />
        <StatCard label="Pending Challans" value={formatMoney(totalPending)} hint={`${filteredRecords.filter((r) => String(r.status || '').toLowerCase() !== 'paid').length} pending/draft`} tone="warning" icon={<WalletIcon />} />
      </StatGrid>
      <Card title="Type-wise Paid Summary" subtitle="Paid statutory amounts from recorded challans" pad={false}>
        <div className="pur-table-wrap">
          <table className="pay-report-table">
            <thead>
              <tr>
                <th>Type</th>
                <th className="is-right">Amount Paid</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(paidByType).length === 0 ? (
                <tr><td colSpan={2}>No statutory payments recorded yet.</td></tr>
              ) : (
                Object.entries(paidByType).map(([type, amount]) => (
                  <tr key={type}>
                    <td><strong>{type}</strong></td>
                    <td className="is-right">{formatMoney(amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
      <ReportTable
        title="Employee Statutory Dues"
        subtitle="PF, ESI and professional tax contributions from generated salary slips"
        columns={[
          { key: 'code', label: 'Employee Code', render: (r) => <span className="pay-mono">{r.code || '-'}</span> },
          { key: 'employee', label: 'Employee', render: (r) => <strong>{r.employee || '-'}</strong> },
          { key: 'period', label: 'Period' },
          { key: 'gross', label: 'Gross Salary', align: 'right', render: (r) => formatMoney(r.gross) },
          { key: 'pf', label: 'Employee PF', align: 'right', render: (r) => formatMoney(r.pf) },
          { key: 'employerPf', label: 'Employer PF', align: 'right', render: (r) => formatMoney(r.employerPf) },
          { key: 'esi', label: 'Employee ESI', align: 'right', render: (r) => formatMoney(r.esi) },
          { key: 'employerEsi', label: 'Employer ESI', align: 'right', render: (r) => formatMoney(r.employerEsi) },
          { key: 'pt', label: 'Professional Tax', align: 'right', render: (r) => formatMoney(r.pt) },
          { key: 'totalEmployee', label: 'Total Employee', align: 'right', render: (r) => <strong>{formatMoney(r.totalEmployee)}</strong> },
          { key: 'totalEmployer', label: 'Total Employer', align: 'right', render: (r) => <strong>{formatMoney(r.totalEmployer)}</strong> },
        ]}
        rows={duesRows}
        emptyTitle="No salary slips generated"
        emptyText="Generate salary slips from Run Payroll to see employee-wise statutory dues."
        tableKey="statutory-dues"
      />
      <ReportTable
        title="Statutory Payments"
        subtitle="Recorded PF, ESI, PT and TDS challan payments"
        columns={[
          { key: 'paymentNumber', label: 'Payment #', render: (r) => <span className="pay-mono">{r.paymentNumber || r.docNumber}</span> },
          { key: 'type', label: 'Type', render: (r) => <strong>{r.type || '-'}</strong> },
          { key: 'month', label: 'Month' },
          { key: 'paymentDate', label: 'Payment Date' },
          { key: 'challanNumber', label: 'Challan #', render: (r) => r.challanNumber || '-' },
          { key: 'amount', label: 'Amount', align: 'right', render: (r) => <strong>{formatMoney(r.amount)}</strong> },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status || 'Pending'} /> },
        ]}
        rows={filteredRecords}
        emptyTitle="No statutory payments recorded"
        emptyText="Record PF, ESI, PT or TDS challan payments from Statutory Payments."
        tableKey="statutory"
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* 6. Recruitment Report                                               */
/* ------------------------------------------------------------------ */

function RecruitmentReport({ data, toast }) {
  const jobOpenings = data.jobOpenings || []
  const applicants = data.applicants || []
  const applications = data.applications || []
  const stages = data.recruitmentStages || []
  const interviews = data.interviews || []
  const [statusFilter, setStatusFilter] = useState('')

  const filteredJobs = useMemo(
    () => jobOpenings.filter((j) => (statusFilter ? String(j.status || '') === statusFilter : true)),
    [jobOpenings, statusFilter],
  )

  const summary = useMemo(() => {
    const hired = applications.filter((a) => String(a.stage || '') === 'Hired').length
    const rejected = applications.filter((a) => String(a.stage || '') === 'Rejected').length
    const openJobs = jobOpenings.filter((j) => String(j.status || '') === 'Open')
    const totalOpenings = filteredJobs.reduce((sum, j) => sum + safeNum(j.openings), 0)
    const scheduled = interviews.filter((i) => !['Cancelled', 'Completed', 'No Show'].includes(String(i.status || ''))).length
    const completed = interviews.filter((i) => String(i.status || '') === 'Completed').length
    return {
      openings: jobOpenings.length,
      openJobs: openJobs.length,
      totalOpenings,
      applicants: applicants.length,
      applications: applications.length,
      hired,
      rejected,
      scheduled,
      completed,
      hireRate: applications.length > 0 ? round2((hired / applications.length) * 100) : 0,
    }
  }, [jobOpenings, applicants, applications, interviews, filteredJobs])

  const stageRows = useMemo(() => {
    const map = new Map()
    for (const stage of stages) {
      if (stage.name) map.set(stage.name, { id: stage.id || stage.name, stage: stage.name, count: 0, color: stage.color || '#3b82f6' })
    }
    for (const name of ['New', 'Hired', 'Rejected']) {
      if (!map.has(name)) map.set(name, { id: `system:${name}`, stage: name, count: 0, color: '' })
    }
    for (const app of applications) {
      const name = String(app.stage || 'New')
      if (!map.has(name)) map.set(name, { id: name, stage: name, count: 0, color: '' })
      map.get(name).count += 1
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count)
  }, [stages, applications])

  const jobRows = useMemo(
    () =>
      filteredJobs.map((job) => {
        const jobApps = applications.filter((a) => String(a.jobOpening) === String(job.id))
        return {
          ...job,
          key: job.id,
          applicationsCount: jobApps.length,
          hiredCount: jobApps.filter((a) => String(a.stage || '') === 'Hired').length,
          rejectedCount: jobApps.filter((a) => String(a.stage || '') === 'Rejected').length,
        }
      }),
    [filteredJobs, applications],
  )

  const exportData = {
    meta: [
      ['Report', 'Recruitment Report'],
      ['Job Status', statusFilter || 'All Statuses'],
      ['Generated', todayStamp()],
    ],
    sections: [
      {
        heading: 'Summary',
        columns: ['Metric', 'Value'],
        rows: [
          ['Job Openings', summary.openings],
          ['Open Jobs', summary.openJobs],
          ['Total Positions', summary.totalOpenings],
          ['Applicants', summary.applicants],
          ['Applications', summary.applications],
          ['Hired', summary.hired],
          ['Rejected', summary.rejected],
          ['Interviews Scheduled', summary.scheduled],
          ['Interviews Completed', summary.completed],
          ['Hire Rate %', summary.hireRate],
        ],
      },
      {
        heading: 'Pipeline by Stage',
        columns: ['Stage', 'Applications'],
        rows: stageRows.map((r) => [r.stage, r.count]),
      },
      {
        heading: 'Job Openings',
        columns: ['Job Code', 'Title', 'Department', 'Status', 'Openings', 'Applications', 'Hired', 'Rejected', 'Closes On'],
        rows: jobRows.map((j) => [
          j.jobCode || j.docNumber || '',
          j.title || '',
          j.department || '',
          j.status || '',
          safeNum(j.openings),
          j.applicationsCount,
          j.hiredCount,
          j.rejectedCount,
          j.closesOn || '',
        ]),
      },
    ],
  }

  const onExport = (kind) => {
    if (kind === 'print') {
      printReport()
      return
    }
    downloadReport(kind, {
      base: `${REPORT_META['recruitment-report'].file}-${todayStamp()}`,
      title: REPORT_META['recruitment-report'].title,
      subtitle: REPORT_META['recruitment-report'].subtitle,
      data: exportData,
      sheetName: 'Recruitment Report',
      toast,
    })
  }

  return (
    <>
      <PayFormHeader
        title={REPORT_META['recruitment-report'].title}
        subtitle={REPORT_META['recruitment-report'].subtitle}
        actions={<ExportActions onExport={onExport} />}
      />
      <div className="set-card pay-report-toolbar-card">
        <div className="set-card-body">
          <div className="pay-report-filters">
            <ReportFilter label="Job Status">
              <SelectInput value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} placeholder="All Statuses" options={['Draft', 'Open', 'On Hold', 'Closed']} />
            </ReportFilter>
          </div>
        </div>
      </div>
      <StatGrid cols={4}>
        <StatCard label="Open Positions" value={summary.totalOpenings} hint={`${summary.openJobs} open job${summary.openJobs === 1 ? '' : 's'}`} tone="info" icon={<FileTextIcon size={18} />} />
        <StatCard label="Applications" value={summary.applications} hint={`${summary.applicants} applicants`} tone="info" icon={<UsersIcon size={18} />} />
        <StatCard label="Hired" value={summary.hired} hint={`Hire rate ${summary.hireRate}%`} tone="success" icon={<CheckCircleIcon size={18} />} />
        <StatCard label="Interviews Scheduled" value={summary.scheduled} hint={`${summary.completed} completed`} tone="warning" icon={<CalendarIcon size={18} />} />
      </StatGrid>
      <div className="pay-report-sections">
        <Card title="Pipeline by Stage" subtitle="Applications currently in each hiring stage" pad={false}>
          <div className="pur-table-wrap">
            <table className="pay-report-table">
              <thead><tr><th>Stage</th><th className="is-right">Applications</th></tr></thead>
              <tbody>
                {stageRows.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.stage}</strong></td>
                    <td className="is-right">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <ReportTable
          title="Job Openings Pipeline"
          subtitle="Openings, applications and hiring outcome by job"
          columns={[
            { key: 'jobCode', label: 'Job Code', render: (r) => <span className="pay-mono">{r.jobCode || r.docNumber}</span> },
            { key: 'title', label: 'Job Title', render: (r) => <strong>{r.title}</strong> },
            { key: 'department', label: 'Department', render: (r) => r.department || '-' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status || 'Draft'} /> },
            { key: 'openings', label: 'Openings', align: 'right', render: (r) => safeNum(r.openings) },
            { key: 'applicationsCount', label: 'Applications', align: 'right' },
            { key: 'hiredCount', label: 'Hired', align: 'right' },
            { key: 'rejectedCount', label: 'Rejected', align: 'right' },
            { key: 'closesOn', label: 'Closes On', render: (r) => r.closesOn || '-' },
          ]}
          rows={jobRows}
          emptyTitle="No job openings found"
          emptyText="Create job openings to track recruitment pipeline data."
          tableKey="recruitment-jobs"
        />
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* 7. Compliance Report                                                */
/* ------------------------------------------------------------------ */

function ComplianceReport({ data, toast }) {
  const principalEmployers = data.principalEmployers || []
  const workOrders = data.workOrders || []
  const policies = data.workersCompPolicies || []
  const taxForms = data.taxForms || []
  const [statusFilter, setStatusFilter] = useState('')

  const filteredEmployers = useMemo(
    () => principalEmployers.filter((r) => (statusFilter ? (r.active === false ? 'Inactive' : 'Active') === statusFilter : true)),
    [principalEmployers, statusFilter],
  )
  const filteredOrders = useMemo(
    () => workOrders.filter((r) => (statusFilter ? (r.active === false ? 'Inactive' : 'Active') === statusFilter : true)),
    [workOrders, statusFilter],
  )
  const filteredPolicies = useMemo(
    () => policies.filter((r) => (statusFilter ? String(r.status || 'Active') === statusFilter : true)),
    [policies, statusFilter],
  )

  const summary = useMemo(() => {
    const activePolicies = policies.filter((p) => String(p.status || 'Active') === 'Active')
    const premium = round2(policies.reduce((sum, p) => sum + safeNum(p.annualPremium), 0))
    return {
      employers: principalEmployers.length,
      activeEmployers: principalEmployers.filter((r) => r.active !== false).length,
      workOrders: workOrders.length,
      activeWorkOrders: workOrders.filter((r) => r.active !== false).length,
      policies: policies.length,
      activePolicies: activePolicies.length,
      premium,
      taxForms: taxForms.length,
    }
  }, [principalEmployers, workOrders, policies, taxForms])

  const exportData = {
    meta: [
      ['Report', 'Compliance Report'],
      ['Status', statusFilter || 'All Statuses'],
      ['Generated', todayStamp()],
    ],
    sections: [
      {
        heading: 'Summary',
        columns: ['Metric', 'Value'],
        rows: [
          ['Principal Employers', summary.employers],
          ['Active Principal Employers', summary.activeEmployers],
          ['Work Orders', summary.workOrders],
          ['Active Work Orders', summary.activeWorkOrders],
          ['Workers Compensation Policies', summary.policies],
          ['Active Policies', summary.activePolicies],
          ['Annual Premium', summary.premium],
          ['Tax Forms', summary.taxForms],
        ],
      },
      {
        heading: 'Principal Employers',
        columns: ['Name', 'Entity', 'Establishment', 'Nature of Work', 'Status'],
        rows: filteredEmployers.map((r) => [r.name || '', r.entity || '', r.establishmentName || '', r.natureOfWork || '', r.active === false ? 'Inactive' : 'Active']),
      },
      {
        heading: 'Work Orders',
        columns: ['Work Order #', 'Principal Employer', 'Category', 'Description', 'Status'],
        rows: filteredOrders.map((r) => [r.workOrderNumber || '', r.principalEmployer || '', r.category || '', r.description || '', r.active === false ? 'Inactive' : 'Active']),
      },
      {
        heading: 'Workers Compensation Policies',
        columns: ['Carrier', 'Policy #', 'Classification', 'Rate per $100', 'Annual Premium', 'Start', 'End', 'Status'],
        rows: filteredPolicies.map((r) => [
          r.insuranceCarrier || '', r.policyNumber || '', r.classificationDescription || '', safeNum(r.ratePer100),
          safeNum(r.annualPremium), r.startDate || '', r.endDate || '', r.status || 'Active',
        ]),
      },
      {
        heading: 'Tax Forms',
        columns: ['Form #', 'Country', 'Form Type', 'Fiscal Year', 'Employee', 'Period Start', 'Period End'],
        rows: taxForms.map((r) => [
          r.formNumber || r.docNumber || '', r.country || '', r.formType || '', r.fiscalYear || '',
          r.employee === 'All Employees' ? 'All Employees' : empLabel(data.employees || [], r.employee, r.employee || ''),
          r.periodStart || '', r.periodEnd || '',
        ]),
      },
    ],
  }

  const onExport = (kind) => {
    if (kind === 'print') {
      printReport()
      return
    }
    downloadReport(kind, {
      base: `${REPORT_META['compliance-report'].file}-${todayStamp()}`,
      title: REPORT_META['compliance-report'].title,
      subtitle: REPORT_META['compliance-report'].subtitle,
      data: exportData,
      sheetName: 'Compliance Report',
      toast,
    })
  }

  return (
    <>
      <PayFormHeader
        title={REPORT_META['compliance-report'].title}
        subtitle={REPORT_META['compliance-report'].subtitle}
        actions={<ExportActions onExport={onExport} />}
      />
      <div className="set-card pay-report-toolbar-card">
        <div className="set-card-body">
          <div className="pay-report-filters">
            <ReportFilter label="Status">
              <SelectInput value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} placeholder="All Statuses" options={['Active', 'Inactive', 'Expired', 'Cancelled']} />
            </ReportFilter>
          </div>
        </div>
      </div>
      <StatGrid cols={4}>
        <StatCard label="Principal Employers" value={summary.employers} hint={`${summary.activeEmployers} active`} tone="info" icon={<BuildingIcon size={18} />} />
        <StatCard label="Work Orders" value={summary.workOrders} hint={`${summary.activeWorkOrders} active`} tone="info" icon={<FileTextIcon size={18} />} />
        <StatCard label="WC Policies" value={summary.policies} hint={`${summary.activePolicies} active · ${formatMoney(summary.premium)} premium`} tone="success" icon={<ShieldIcon size={18} />} />
        <StatCard label="Tax Forms" value={summary.taxForms} hint="Generated tax forms" tone="info" icon={<FileTextIcon size={18} />} />
      </StatGrid>
      <div className="pay-report-sections">
        <ReportTable
          title="Principal Employers"
          subtitle="Registered principal employers and establishments"
          columns={[
            { key: 'name', label: 'Principal Employer', render: (r) => (<div><strong>{r.name}</strong><small className="pay-cell-sub">{r.entity || '-'}</small></div>) },
            { key: 'establishmentName', label: 'Establishment', render: (r) => r.establishmentName || '-' },
            { key: 'natureOfWork', label: 'Nature of Work', render: (r) => r.natureOfWork || '-' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.active === false ? 'Inactive' : 'Active'} /> },
          ]}
          rows={filteredEmployers}
          emptyTitle="No principal employers"
          emptyText="Add principal employers from the Compliance section."
          tableKey="compliance-pe"
        />
        <ReportTable
          title="Work Orders"
          subtitle="Work orders linked to principal employers"
          columns={[
            { key: 'workOrderNumber', label: 'Work Order #', render: (r) => <span className="pay-mono">{r.workOrderNumber}</span> },
            { key: 'principalEmployer', label: 'Principal Employer', render: (r) => r.principalEmployer || '-' },
            { key: 'category', label: 'Category', render: (r) => r.category || '-' },
            { key: 'description', label: 'Description', render: (r) => r.description || '-' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.active === false ? 'Inactive' : 'Active'} /> },
          ]}
          rows={filteredOrders}
          emptyTitle="No work orders"
          emptyText="Add work orders from the Compliance section."
          tableKey="compliance-wo"
        />
        <ReportTable
          title="Workers' Compensation Policies"
          subtitle="Insurance policies and premium details"
          columns={[
            { key: 'policyNumber', label: 'Policy #', render: (r) => (<div><strong>{r.policyNumber}</strong><small className="pay-cell-sub">{r.insuranceCarrier || '-'}</small></div>) },
            { key: 'classificationDescription', label: 'Classification', render: (r) => r.classificationDescription || r.classificationCode || '-' },
            { key: 'ratePer100', label: 'Rate / $100', align: 'right', render: (r) => safeNum(r.ratePer100) },
            { key: 'annualPremium', label: 'Annual Premium', align: 'right', render: (r) => formatMoney(r.annualPremium) },
            { key: 'period', label: 'Policy Period', render: (r) => `${r.startDate || '-'} to ${r.endDate || '-'}` },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status || 'Active'} /> },
          ]}
          rows={filteredPolicies}
          emptyTitle="No workers' compensation policies"
          emptyText="Add a policy from the Compliance section."
          tableKey="compliance-wc"
        />
        <ReportTable
          title="Tax Forms"
          subtitle="Generated employee tax forms"
          columns={[
            { key: 'formNumber', label: 'Form #', render: (r) => <span className="pay-mono">{r.formNumber || r.docNumber}</span> },
            { key: 'country', label: 'Country', render: (r) => r.country || '-' },
            { key: 'formType', label: 'Form Type', render: (r) => <strong>{r.formType}</strong> },
            { key: 'fiscalYear', label: 'Fiscal Year' },
            { key: 'employee', label: 'Employee', render: (r) => (r.employee === 'All Employees' ? 'All Employees' : empLabel(data.employees || [], r.employee, r.employee || '-')) },
            { key: 'period', label: 'Period', render: (r) => `${r.periodStart || '-'} to ${r.periodEnd || '-'}` },
          ]}
          rows={taxForms}
          emptyTitle="No tax forms generated"
          emptyText="Generate tax forms from the Tax Forms section."
          tableKey="compliance-tax"
        />
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Switch                                                              */
/* ------------------------------------------------------------------ */

export function PayrollReportsView({ viewId, data, toast }) {
  switch (viewId) {
    case 'payroll-summary':
      return <PayrollSummaryReport data={data} toast={toast} />
    case 'salary-register':
      return <SalaryRegisterReport data={data} toast={toast} />
    case 'attendance-report':
      return <AttendanceReport data={data} toast={toast} />
    case 'leave-report':
      return <LeaveReport data={data} toast={toast} />
    case 'statutory-report':
      return <StatutoryReport data={data} toast={toast} />
    case 'recruitment-report':
      return <RecruitmentReport data={data} toast={toast} />
    case 'compliance-report':
      return <ComplianceReport data={data} toast={toast} />
    default:
      return null
  }
}

export default PayrollReportsView
