import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Badge,
  Card,
  EmptyState,
  Modal,
  Segmented,
  SelectInput,
  StatCard,
  StatGrid,
  TextInput,
} from '../settings/ui.jsx'
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadIcon,
  EditIcon,
  FileTextIcon,
  IndianRupeeIcon,
  LeftIcon,
  PlusIcon,
  PrinterIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
  UsersIcon,
  WalletIcon,
} from '../icons.jsx'
import {
  ATTENDANCE_STATUSES,
  DEFAULT_DATE,
  addDaysDd,
  calculateSalaryBreakdown,
  ddFromUtcDate,
  employeeName,
  findEmployee,
  formatMoney,
  isValidDdMmYyyy,
  monthLabelFromDate,
  num,
  parseCsvText,
  parseDate,
  round2,
  weekStart,
  weekdayShort,
} from './payrollData.js'
import {
  PayFormHeader,
  PayModal,
  PaySection,
  WatchTutorial,
} from './payrollUi.jsx'
import { PField } from '../purchase/purchaseUi.jsx'
import {
  buildExportRows,
  exportCsv,
  exportPdfLandscape,
  exportXlsx,
} from '../purchase/reportExport.js'

/* ------------------------------------------------------------------ */
/* Shared small helpers                                                */
/* ------------------------------------------------------------------ */

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const YEAR_OPTIONS = ['2025', '2026', '2027', '2028', '2029', '2030']

function toneForStatus(status) {
  const value = String(status || '').toLowerCase()
  if (value === 'paid' || value === 'active' || value === 'approved' || value === 'present') return 'success'
  if (value.includes('draft') || value === 'pending') return 'warning'
  if (value === 'rejected' || value === 'cancelled' || value === 'absent') return 'danger'
  return 'neutral'
}

function StatusBadge({ children }) {
  return <Badge tone={toneForStatus(children)}>{children || '—'}</Badge>
}

/* ------------------------------------------------------------------ */
/* Salary Payments & Salary Slips                                      */
/* ------------------------------------------------------------------ */

export function SalaryPaymentsView({
  slips = [],
  payments = [],
  employees = [],
  onRunPayroll,
  onNewPayment,
  onEditPayment,
  onDeletePayment,
  onUpdateSlip,
  onDeleteSlip,
  toast,
}) {
  const [slipDetail, setSlipDetail] = useState(null)

  const paidRows = payments.filter((p) => String(p.status || '').toLowerCase() === 'paid')
  const draftRows = payments.filter((p) => String(p.status || '').toLowerCase() !== 'paid')
  const totalNetPaid = paidRows.reduce((sum, p) => sum + num(p.netSalary), 0)
  const totalNetPending = draftRows.reduce((sum, p) => sum + num(p.netSalary), 0)
  const draftSlips = slips.filter((s) => String(s.status || '').toLowerCase() !== 'paid')

  const printSlip = (slip) => {
    exportPdfLandscape({
      title: 'Salary Slip',
      subtitle: `${slip.slipNumber || slip.docNumber || ''} · ${monthLabelFromDate(slip.periodStart)}`,
      meta: [
        ['Employee', `${employeeName(findEmployee(employees, slip.employee)) || slip.employeeName || '—'} (${slip.employeeCode || '—'})`],
        ['Department', slip.department || '—'],
        ['Designation', slip.designation || '—'],
        ['Period', `${slip.periodStart} to ${slip.periodEnd}`],
        ['Pay Date', slip.payDate],
        ['Status', slip.status || 'Draft'],
      ],
      sections: [
        {
          heading: 'Earnings',
          columns: ['Component', 'Amount'],
          rows: [
            ['Basic', num(slip.earnings?.basic)],
            ['HRA', num(slip.earnings?.hra)],
            ['Allowances', num(slip.earnings?.allowances)],
            ['Gross Salary', num(slip.gross)],
          ],
        },
        {
          heading: 'Deductions',
          columns: ['Component', 'Amount'],
          rows: [
            ['Provident Fund (Employee)', num(slip.deductions?.pf)],
            ['ESI (Employee)', num(slip.deductions?.esi)],
            ['Professional Tax', num(slip.deductions?.pt)],
            ['Total Deductions', num(slip.totalDeductions)],
          ],
        },
        {
          heading: 'Summary',
          columns: ['Item', 'Amount'],
          rows: [
            ['Net Salary Payable', num(slip.net)],
            ['Employer PF', num(slip.employer?.pf)],
            ['Employer ESI', num(slip.employer?.esi)],
          ],
        },
      ],
      toast,
    })
  }

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>Salary Payments</h2>
          </div>
          <p>Run payroll, review generated salary slips and record salary payments for employees.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <button type="button" className="set-btn is-soft is-sm" onClick={onRunPayroll}>
            Run Payroll
          </button>
          <button type="button" className="set-btn is-primary" onClick={onNewPayment}>
            <PlusIcon size={15} /> Record Salary Payment
          </button>
        </div>
      </header>

      <StatGrid cols={4}>
        <StatCard label="Salary Slips" value={slips.length} hint={`${draftSlips.length} draft · ${slips.length - draftSlips.length} paid`} tone="cyan" icon={<FileTextIcon size={17} />} />
        <StatCard label="Paid Salary Payments" value={paidRows.length} hint={formatMoney(totalNetPaid)} tone="success" icon={<CheckCircleIcon size={17} />} />
        <StatCard label="Draft Payments" value={draftRows.length} hint={formatMoney(totalNetPending)} tone="warning" icon={<ClockIcon size={17} />} />
        <StatCard label="Employees" value={employees.length} hint="Available for payroll" tone="neutral" icon={<UsersIcon size={17} />} />
      </StatGrid>

      <Card
        title="Salary Slips"
        subtitle="Slips generated from Run Payroll. Mark a slip as paid once the salary is disbursed."
        pad={false}
      >
        {slips.length === 0 ? (
          <div className="set-card-body">
            <EmptyState
              icon={<span className="pur-empty-icon"><FileTextIcon size={24} /></span>}
              title="No salary slips generated yet"
              text="Use Run Payroll to generate salary slips for the selected payroll period and employees."
              action={
                <button type="button" className="set-btn is-primary" onClick={onRunPayroll}>
                  Run Payroll
                </button>
              }
            />
          </div>
        ) : (
          <div className="pur-table-wrap">
            <table className="pur-table pay-table">
              <thead>
                <tr>
                  <th>Slip #</th>
                  <th>Employee</th>
                  <th>Period</th>
                  <th>Pay Date</th>
                  <th className="is-right">Gross</th>
                  <th className="is-right">Deductions</th>
                  <th className="is-right">Net Payable</th>
                  <th>Status</th>
                  <th className="is-right pay-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {slips.map((slip) => {
                  const emp = findEmployee(employees, slip.employee)
                  const paid = String(slip.status || '').toLowerCase() === 'paid'
                  return (
                    <tr key={slip.id}>
                      <td className="pay-mono">{slip.slipNumber || slip.docNumber}</td>
                      <td>
                        <div className="pay-person-cell">
                          <span className="pay-avatar">
                            {(employeeName(emp) || slip.employeeName || 'E').slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <strong>{employeeName(emp) || slip.employeeName || 'Employee'}</strong>
                            <small>{slip.employeeCode || emp?.employeeCode || ''} · {slip.department || '—'}</small>
                          </div>
                        </div>
                      </td>
                      <td>{monthLabelFromDate(slip.periodStart) || `${slip.periodStart} - ${slip.periodEnd}`}</td>
                      <td>{slip.payDate}</td>
                      <td className="is-right">{formatMoney(slip.gross)}</td>
                      <td className="is-right">{formatMoney(slip.totalDeductions)}</td>
                      <td className="is-right"><strong>{formatMoney(slip.net)}</strong></td>
                      <td><StatusBadge>{slip.status || 'Draft'}</StatusBadge></td>
                      <td className="is-right">
                        <div className="pur-list-actions pay-row-actions">
                          <button type="button" className="set-btn is-ghost is-sm pur-row-btn" onClick={() => setSlipDetail(slip)} title="View slip">
                            <FileTextIcon size={14} /> <span className="pur-row-btn-label">View</span>
                          </button>
                          {!paid && (
                            <button
                              type="button"
                              className="set-btn is-ghost is-sm pur-row-btn"
                              onClick={async () => {
                                await onUpdateSlip?.(slip, { status: 'Paid' })
                                toast?.('Salary slip marked as paid')
                              }}
                              title="Mark as paid"
                            >
                              <CheckCircleIcon size={14} /> <span className="pur-row-btn-label">Mark Paid</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="set-btn is-ghost is-danger is-sm pur-row-btn"
                            onClick={async () => {
                              if (!window.confirm(`Delete salary slip ${slip.slipNumber || slip.docNumber}?`)) return
                              await onDeleteSlip?.(slip)
                            }}
                            title="Delete slip"
                          >
                            <TrashIcon size={14} /> <span className="pur-row-btn-label">Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Salary Payments" subtitle="Manual salary payment records with earnings, deductions and net payable." pad={false}>
        {payments.length === 0 ? (
          <div className="set-card-body">
            <EmptyState
              icon={<span className="pur-empty-icon"><WalletIcon size={24} /></span>}
              title="No salary payments recorded"
              text="Record a salary payment to track earnings, deductions and payment status."
              action={
                <button type="button" className="set-btn is-primary" onClick={onNewPayment}>
                  <PlusIcon size={15} /> Record Salary Payment
                </button>
              }
            />
          </div>
        ) : (
          <div className="pur-table-wrap">
            <table className="pur-table pay-table">
              <thead>
                <tr>
                  <th>Payment #</th>
                  <th>Employee</th>
                  <th>Pay Month</th>
                  <th>Payment Date</th>
                  <th>Type</th>
                  <th className="is-right">Gross</th>
                  <th className="is-right">Net Payable</th>
                  <th>Status</th>
                  <th className="is-right pay-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  const emp = findEmployee(employees, payment.employee)
                  return (
                    <tr key={payment.id}>
                      <td className="pay-mono">{payment.paymentNumber || payment.docNumber}</td>
                      <td>
                        <div className="pay-person-cell">
                          <span className="pay-avatar">
                            {(employeeName(emp) || 'E').slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <strong>{employeeName(emp) || 'Employee'}</strong>
                            <small>{emp?.employeeCode || ''} · {emp?.department || '—'}</small>
                          </div>
                        </div>
                      </td>
                      <td>{payment.payMonth}</td>
                      <td>{payment.paymentDate}</td>
                      <td>{payment.paymentType || 'Regular Salary'}</td>
                      <td className="is-right">{formatMoney(payment.grossSalary)}</td>
                      <td className="is-right"><strong>{formatMoney(payment.netSalary)}</strong></td>
                      <td><StatusBadge>{payment.status}</StatusBadge></td>
                      <td className="is-right">
                        <div className="pur-list-actions pay-row-actions">
                          <button type="button" className="set-btn is-ghost is-sm pur-row-btn" onClick={() => onEditPayment?.(payment)}>
                            <EditIcon size={14} /> <span className="pur-row-btn-label">Edit</span>
                          </button>
                          <button
                            type="button"
                            className="set-btn is-ghost is-danger is-sm pur-row-btn"
                            onClick={async () => {
                              if (!window.confirm(`Delete payment ${payment.paymentNumber || payment.docNumber}?`)) return
                              await onDeletePayment?.(payment)
                            }}
                          >
                            <TrashIcon size={14} /> <span className="pur-row-btn-label">Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(slipDetail)}
        onClose={() => setSlipDetail(null)}
        title={`Salary Slip ${slipDetail?.slipNumber || slipDetail?.docNumber || ''}`}
        subtitle={slipDetail ? `${employeeName(findEmployee(employees, slipDetail.employee)) || slipDetail.employeeName || 'Employee'} · ${monthLabelFromDate(slipDetail.periodStart)}` : ''}
        size="md"
        className="pay-modal"
        footer={
          slipDetail ? (
            <div className="pay-modal-footer">
              <div className="pay-modal-footer-left">
                <button type="button" className="set-btn is-soft is-sm" onClick={() => printSlip(slipDetail)}>
                  <PrinterIcon size={14} /> Print / PDF
                </button>
              </div>
              <div className="pay-modal-footer-right">
                <button type="button" className="set-btn is-ghost" onClick={() => setSlipDetail(null)}>Close</button>
                {String(slipDetail.status || '').toLowerCase() !== 'paid' && (
                  <button
                    type="button"
                    className="set-btn is-primary"
                    onClick={async () => {
                      await onUpdateSlip?.(slipDetail, { status: 'Paid' })
                      setSlipDetail((prev) => (prev ? { ...prev, status: 'Paid' } : prev))
                      toast?.('Salary slip marked as paid')
                    }}
                  >
                    Mark as Paid
                  </button>
                )}
              </div>
            </div>
          ) : null
        }
      >
        {slipDetail && (
          <div className="pay-form-stack">
            <div className="pay-slip-detail-grid">
              <div className="pay-slip-detail"><span>Period</span><strong>{slipDetail.periodStart} – {slipDetail.periodEnd}</strong></div>
              <div className="pay-slip-detail"><span>Pay Date</span><strong>{slipDetail.payDate}</strong></div>
              <div className="pay-slip-detail"><span>Status</span><strong>{slipDetail.status || 'Draft'}</strong></div>
            </div>
            <div className="pay-breakdown">
              <div className="pay-breakdown-row is-heading"><span>Earnings</span><span>Amount</span></div>
              <div className="pay-breakdown-row"><span>Basic</span><span>{formatMoney(slipDetail.earnings?.basic)}</span></div>
              <div className="pay-breakdown-row"><span>HRA</span><span>{formatMoney(slipDetail.earnings?.hra)}</span></div>
              <div className="pay-breakdown-row"><span>Allowances</span><span>{formatMoney(slipDetail.earnings?.allowances)}</span></div>
              <div className="pay-breakdown-row is-total"><span>Gross Salary</span><span>{formatMoney(slipDetail.gross)}</span></div>
              <div className="pay-breakdown-row is-heading"><span>Deductions</span><span>Amount</span></div>
              <div className="pay-breakdown-row is-negative"><span>PF (Employee)</span><span>{formatMoney(slipDetail.deductions?.pf)}</span></div>
              <div className="pay-breakdown-row is-negative"><span>ESI (Employee)</span><span>{formatMoney(slipDetail.deductions?.esi)}</span></div>
              <div className="pay-breakdown-row is-negative"><span>Professional Tax</span><span>{formatMoney(slipDetail.deductions?.pt)}</span></div>
              <div className="pay-breakdown-row is-total"><span>Total Deductions</span><span>{formatMoney(slipDetail.totalDeductions)}</span></div>
              <div className="pay-breakdown-row is-total is-positive"><span>Net Salary Payable</span><span>{formatMoney(slipDetail.net)}</span></div>
            </div>
            <p className="pay-muted pay-small">
              Employer contributions: PF {formatMoney(slipDetail.employer?.pf)} · ESI {formatMoney(slipDetail.employer?.esi)}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Statutory Payments                                                  */
/* ------------------------------------------------------------------ */

const STATUTORY_TYPES = ['ESI', 'PF', 'TDS', 'PT']

function buildStatutoryDues(employees, slips, payments) {
  const months = new Map()
  const ensure = (month) => {
    if (!months.has(month)) {
      months.set(month, {
        month,
        employeeCount: new Set(),
        pfEmp: 0,
        pfEr: 0,
        esiEmp: 0,
        esiEr: 0,
        pt: 0,
        tds: 0,
      })
    }
    return months.get(month)
  }

  if (slips && slips.length) {
    for (const slip of slips) {
      const month = slip.payMonth || monthLabelFromDate(slip.periodStart)
      if (!month) continue
      const bucket = ensure(month)
      bucket.employeeCount.add(String(slip.employee))
      bucket.pfEmp += num(slip.deductions?.pf)
      bucket.pfEr += num(slip.employer?.pf)
      bucket.esiEmp += num(slip.deductions?.esi)
      bucket.esiEr += num(slip.employer?.esi)
      bucket.pt += num(slip.deductions?.pt)
      bucket.tds += num(slip.deductions?.tds)
    }
  } else if (payments && payments.length) {
    for (const payment of payments) {
      if (!payment.payMonth) continue
      const emp = findEmployee(employees, payment.employee)
      const breakdown = emp?.ctc
        ? calculateSalaryBreakdown(emp.ctc, emp.ctcMode || 'Annual')
        : calculateSalaryBreakdown(num(payment.grossSalary) * 12 || num(payment.basicSalary) * 12, 'Annual')
      const bucket = ensure(payment.payMonth)
      bucket.employeeCount.add(String(payment.employee))
      bucket.pfEmp += breakdown.pf
      bucket.pfEr += breakdown.employerPf
      bucket.esiEmp += breakdown.esi
      bucket.esiEr += breakdown.employerEsi
      bucket.pt += breakdown.pt
      const tdsRow = (payment.deductions || []).find((row) => /tds|tax/i.test(String(row.description || '')))
      bucket.tds += num(tdsRow?.amount)
    }
  }

  const rows = []
  for (const bucket of months.values()) {
    const base = {
      month: bucket.month,
      employeeCount: bucket.employeeCount.size,
    }
    if (bucket.pfEmp + bucket.pfEr > 0) {
      rows.push({
        key: `${bucket.month}|PF`,
        type: 'PF',
        amount: round2(bucket.pfEmp + bucket.pfEr),
        employeeAmount: round2(bucket.pfEmp),
        employerAmount: round2(bucket.pfEr),
        ...base,
      })
    }
    if (bucket.esiEmp + bucket.esiEr > 0) {
      rows.push({
        key: `${bucket.month}|ESI`,
        type: 'ESI',
        amount: round2(bucket.esiEmp + bucket.esiEr),
        employeeAmount: round2(bucket.esiEmp),
        employerAmount: round2(bucket.esiEr),
        ...base,
      })
    }
    if (bucket.tds > 0) {
      rows.push({
        key: `${bucket.month}|TDS`,
        type: 'TDS',
        amount: round2(bucket.tds),
        employeeAmount: round2(bucket.tds),
        employerAmount: 0,
        ...base,
      })
    }
    if (bucket.pt > 0) {
      rows.push({
        key: `${bucket.month}|PT`,
        type: 'PT',
        amount: round2(bucket.pt),
        employeeAmount: round2(bucket.pt),
        employerAmount: 0,
        ...base,
      })
    }
  }
  return rows
}

function dueDateForMonth(monthLabel) {
  const match = String(monthLabel || '').match(/^([A-Za-z]+)\s+(\d{4})$/)
  if (!match) return '—'
  const idx = MONTH_NAMES.findIndex((m) => m.toLowerCase() === match[1].toLowerCase())
  if (idx < 0) return '—'
  const year = Number(match[2])
  const month = idx + 1
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  return `15-${String(nextMonth).padStart(2, '0')}-${nextYear}`
}

export function StatutoryPaymentsView({
  records = [],
  employees = [],
  slips = [],
  payments = [],
  onSavePayment,
  onDeletePayment,
  toast,
}) {
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState({ type: '', month: '', status: '' })
  const [payModal, setPayModal] = useState(null)
  const [saving, setSaving] = useState(false)

  const dues = useMemo(
    () => buildStatutoryDues(employees, slips, payments),
    [employees, slips, payments],
  )

  const paidRecords = useMemo(
    () => records.filter((r) => String(r.status || '').toLowerCase() === 'paid'),
    [records],
  )

  const paidLookup = useMemo(() => {
    const map = new Map()
    for (const rec of records) {
      if (String(rec.status || '').toLowerCase() !== 'paid') continue
      const key = `${String(rec.month || '').toLowerCase()}|${String(rec.type || '').toUpperCase()}`
      map.set(key, rec)
    }
    return map
  }, [records])

  const pendingRows = useMemo(
    () =>
      dues
        .filter((due) => !paidLookup.has(`${String(due.month).toLowerCase()}|${due.type}`))
        .map((due) => ({ ...due, status: 'Pending' })),
    [dues, paidLookup],
  )

  const paidDues = useMemo(
    () =>
      dues
        .filter((due) => paidLookup.has(`${String(due.month).toLowerCase()}|${due.type}`))
        .map((due) => ({ ...due, status: 'Paid' })),
    [dues, paidLookup],
  )

  const pendingByType = (type) =>
    round2(pendingRows.filter((r) => r.type === type).reduce((sum, r) => sum + num(r.amount), 0))

  const esiPending = pendingByType('ESI')
  const pfPending = pendingByType('PF')
  const tdsPtPending = round2(pendingByType('TDS') + pendingByType('PT'))
  const totalPaid = round2(paidRecords.reduce((sum, r) => sum + num(r.amount), 0))

  const allPendingWithStatus = useMemo(
    () => [...pendingRows, ...paidDues],
    [pendingRows, paidDues],
  )

  const filteredPending = useMemo(() => {
    return allPendingWithStatus.filter((row) => {
      if (filters.type && row.type !== filters.type) return false
      if (filters.month && row.month !== filters.month) return false
      if (filters.status && row.status !== filters.status) return false
      return true
    })
  }, [allPendingWithStatus, filters])

  const filteredHistory = useMemo(() => {
    return records.filter((rec) => {
      const type = String(rec.type || '').toUpperCase()
      if (filters.type && type !== filters.type) return false
      if (filters.month && rec.month !== filters.month) return false
      if (filters.status && String(rec.status || '') !== filters.status) return false
      return true
    })
  }, [records, filters])

  const monthOptions = useMemo(() => {
    const set = new Set()
    for (const due of allPendingWithStatus) set.add(due.month)
    for (const rec of records) if (rec.month) set.add(rec.month)
    return Array.from(set)
  }, [allPendingWithStatus, records])

  const [form, setForm] = useState({
    type: 'ESI',
    month: '',
    paymentDate: DEFAULT_DATE,
    challanNumber: '',
    amount: '',
    status: 'Paid',
    notes: '',
  })
  const [errors, setErrors] = useState({})

  const openPayModal = (due) => {
    setErrors({})
    if (due) {
      const existing = paidLookup.get(`${String(due.month).toLowerCase()}|${due.type}`)
      setForm({
        type: due.type,
        month: due.month,
        paymentDate: existing?.paymentDate || DEFAULT_DATE,
        challanNumber: existing?.challanNumber || '',
        amount: existing?.amount ?? due.amount,
        status: existing?.status || 'Paid',
        notes: existing?.notes || '',
        existingId: existing?.id || undefined,
      })
    } else {
      setForm({
        type: 'ESI',
        month: monthOptions[0] || monthLabelFromDate(DEFAULT_DATE),
        paymentDate: DEFAULT_DATE,
        challanNumber: '',
        amount: '',
        status: 'Paid',
        notes: '',
        existingId: undefined,
      })
    }
    setPayModal(true)
  }

  const savePayment = async () => {
    const next = {}
    if (!form.type) next.type = 'Type is required.'
    if (!form.month) next.month = 'Month is required.'
    if (!form.paymentDate || !isValidDdMmYyyy(form.paymentDate)) next.paymentDate = 'Enter a valid DD-MM-YYYY date.'
    if (!String(form.challanNumber || '').trim()) next.challanNumber = 'Challan number is required.'
    if (!(num(form.amount) > 0)) next.amount = 'Amount must be greater than 0.'
    if (!form.status) next.status = 'Status is required.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await onSavePayment(
        {
          type: form.type,
          month: form.month,
          paymentDate: form.paymentDate,
          challanNumber: String(form.challanNumber).trim(),
          amount: num(form.amount),
          status: form.status,
          notes: form.notes || '',
        },
        form.existingId || undefined,
      )
      toast?.(form.existingId ? 'Statutory payment updated' : 'Statutory payment recorded')
      setPayModal(false)
    } catch (err) {
      if (err?.errors) setErrors(err.errors)
      toast?.(err?.message || 'Could not save statutory payment')
    } finally {
      setSaving(false)
    }
  }

  const editPayment = (rec) => {
    setErrors({})
    setForm({
      type: rec.type || 'ESI',
      month: rec.month || '',
      paymentDate: rec.paymentDate || DEFAULT_DATE,
      challanNumber: rec.challanNumber || '',
      amount: rec.amount ?? '',
      status: rec.status || 'Paid',
      notes: rec.notes || '',
      existingId: rec.id,
    })
    setPayModal(true)
  }

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>Statutory Payments</h2>
          </div>
          <p>Track ESI, PF, TDS and PT liabilities for each payroll month and record government payments.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <WatchTutorial topic="statutory" />
          <button type="button" className="set-btn is-soft is-sm" onClick={() => setShowFilters((p) => !p)} aria-expanded={showFilters}>
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
          <button type="button" className="set-btn is-primary" onClick={() => openPayModal(null)}>
            <PlusIcon size={15} /> Record Payment
          </button>
        </div>
      </header>

      {showFilters && (
        <Card className="pay-section">
          <div className="pay-filter-grid">
            <PField label="Type">
              <SelectInput
                value={filters.type}
                onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}
                options={[{ value: '', label: 'All Types' }, ...STATUTORY_TYPES.map((t) => ({ value: t, label: t }))]}
              />
            </PField>
            <PField label="Month">
              <SelectInput
                value={filters.month}
                onChange={(e) => setFilters((p) => ({ ...p, month: e.target.value }))}
                options={[{ value: '', label: 'All Months' }, ...monthOptions.map((m) => ({ value: m, label: m }))]}
              />
            </PField>
            <PField label="Status">
              <SelectInput
                value={filters.status}
                onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Paid', label: 'Paid' },
                ]}
              />
            </PField>
            <div style={{ alignSelf: 'end' }}>
              <button type="button" className="set-btn is-ghost is-sm" onClick={() => setFilters({ type: '', month: '', status: '' })}>
                Clear Filters
              </button>
            </div>
          </div>
        </Card>
      )}

      <div className="pay-summary-cards">
        <div className="pay-summary-card is-red">
          <span className="label">ESI Pending</span>
          <span className="value">{formatMoney(esiPending)}</span>
          <span className="hint">{pendingRows.filter((r) => r.type === 'ESI').length} pending month(s)</span>
        </div>
        <div className="pay-summary-card is-amber">
          <span className="label">PF Pending</span>
          <span className="value">{formatMoney(pfPending)}</span>
          <span className="hint">{pendingRows.filter((r) => r.type === 'PF').length} pending month(s)</span>
        </div>
        <div className="pay-summary-card is-blue">
          <span className="label">TDS & PT Pending</span>
          <span className="value">{formatMoney(tdsPtPending)}</span>
          <span className="hint">{pendingRows.filter((r) => r.type === 'TDS' || r.type === 'PT').length} pending item(s)</span>
        </div>
        <div className="pay-summary-card is-green">
          <span className="label">Total Paid</span>
          <span className="value">{formatMoney(totalPaid)}</span>
          <span className="hint">{paidRecords.length} recorded payment(s)</span>
        </div>
      </div>

      <Card title="Pending Dues" subtitle="Unpaid statutory liabilities derived from generated salary slips and salary payments." pad={false}>
        {filteredPending.length === 0 ? (
          <div className="set-card-body">
            <EmptyState
              icon={<span className="pur-empty-icon"><IndianRupeeIcon size={24} /></span>}
              title={allPendingWithStatus.length === 0 ? 'No statutory dues yet' : 'No dues match the current filters'}
              text={
                allPendingWithStatus.length === 0
                  ? 'Generate salary slips using Run Payroll or record salary payments to calculate monthly PF, ESI, TDS and PT liabilities.'
                  : 'Adjust or clear the filters to see pending statutory dues.'
              }
            />
          </div>
        ) : (
          <div className="pur-table-wrap">
            <table className="pur-table pay-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Month</th>
                  <th>Due Date</th>
                  <th className="is-right">Employees</th>
                  <th className="is-right">Employee Share</th>
                  <th className="is-right">Employer Share</th>
                  <th className="is-right">Total Amount</th>
                  <th>Status</th>
                  <th className="is-right pay-actions-col">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPending.map((row) => {
                  const existingPaid = paidLookup.get(`${String(row.month).toLowerCase()}|${row.type}`)
                  return (
                    <tr key={row.key}>
                      <td><strong>{row.type}</strong></td>
                      <td>{row.month}</td>
                      <td>{dueDateForMonth(row.month)}</td>
                      <td className="is-right">{row.employeeCount}</td>
                      <td className="is-right">{formatMoney(row.employeeAmount)}</td>
                      <td className="is-right">{formatMoney(row.employerAmount)}</td>
                      <td className="is-right"><strong>{formatMoney(row.amount)}</strong></td>
                      <td><StatusBadge>{row.status}</StatusBadge></td>
                      <td className="is-right">
                        {existingPaid ? (
                          <button type="button" className="set-btn is-ghost is-sm" onClick={() => editPayment(existingPaid)}>
                            <EditIcon size={14} /> Edit
                          </button>
                        ) : (
                          <button type="button" className="set-btn is-primary is-sm" onClick={() => openPayModal(row)}>
                            Pay
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Payment History" subtitle="Challan payments recorded for statutory liabilities." pad={false}>
        {filteredHistory.length === 0 ? (
          <div className="set-card-body">
            <EmptyState
              icon={<span className="pur-empty-icon"><FileTextIcon size={24} /></span>}
              title="No payment history"
              text="Recorded ESI, PF, TDS and PT payments will appear here with challan details."
            />
          </div>
        ) : (
          <div className="pur-table-wrap">
            <table className="pur-table pay-table">
              <thead>
                <tr>
                  <th>Payment #</th>
                  <th>Type</th>
                  <th>Month</th>
                  <th>Payment Date</th>
                  <th>Challan Number</th>
                  <th className="is-right">Amount</th>
                  <th>Status</th>
                  <th className="is-right pay-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((rec) => (
                  <tr key={rec.id}>
                    <td className="pay-mono">{rec.paymentNumber || rec.docNumber}</td>
                    <td><strong>{rec.type}</strong></td>
                    <td>{rec.month}</td>
                    <td>{rec.paymentDate}</td>
                    <td>{rec.challanNumber}</td>
                    <td className="is-right">{formatMoney(rec.amount)}</td>
                    <td><StatusBadge>{rec.status}</StatusBadge></td>
                    <td className="is-right">
                      <div className="pur-list-actions pay-row-actions">
                        <button type="button" className="set-btn is-ghost is-sm pur-row-btn" onClick={() => editPayment(rec)}>
                          <EditIcon size={14} /> <span className="pur-row-btn-label">Edit</span>
                        </button>
                        <button
                          type="button"
                          className="set-btn is-ghost is-danger is-sm pur-row-btn"
                          onClick={async () => {
                            if (!window.confirm(`Delete payment ${rec.challanNumber || rec.docNumber}?`)) return
                            await onDeletePayment?.(rec)
                          }}
                        >
                          <TrashIcon size={14} /> <span className="pur-row-btn-label">Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PayModal
        open={payModal}
        onClose={() => setPayModal(false)}
        title={form.existingId ? 'Edit Statutory Payment' : 'Record Statutory Payment'}
        subtitle="Enter government challan payment details for a statutory liability."
        size="md"
        onSave={savePayment}
        saveLabel={form.existingId ? 'Save Payment' : 'Record Payment'}
        saving={saving}
      >
        <div className="pay-modal-form">
          <div className="pay-grid pay-grid-2">
            <PField label="Type" required error={errors.type}>
              <SelectInput value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} options={STATUTORY_TYPES} />
            </PField>
            <PField label="Month" required error={errors.month}>
              <SelectInput
                value={form.month}
                onChange={(e) => setForm((p) => ({ ...p, month: e.target.value }))}
                placeholder="Select month"
                options={monthOptions.length ? monthOptions : [monthLabelFromDate(DEFAULT_DATE)]}
              />
            </PField>
            <PField label="Payment Date" required error={errors.paymentDate} hint="DD-MM-YYYY">
              <TextInput value={form.paymentDate} onChange={(e) => setForm((p) => ({ ...p, paymentDate: e.target.value }))} placeholder="09-12-2026" />
            </PField>
            <PField label="Challan Number" required error={errors.challanNumber}>
              <TextInput value={form.challanNumber} onChange={(e) => setForm((p) => ({ ...p, challanNumber: e.target.value }))} placeholder="e.g. ESI2026120001" />
            </PField>
            <PField label="Amount" required error={errors.amount}>
              <TextInput type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} placeholder="0.00" />
            </PField>
            <PField label="Status" required error={errors.status}>
              <SelectInput value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} options={['Paid', 'Pending']} />
            </PField>
            <div className="pay-span-2">
              <PField label="Notes">
                <TextInput value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Optional remarks or reference" />
              </PField>
            </div>
          </div>
        </div>
      </PayModal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* PF & ESIC Returns                                                   */
/* ------------------------------------------------------------------ */

function buildPfEsicRows(employees, slips, payments, monthName, year) {
  const periodLabel = `${monthName} ${year}`
  const rows = []
  if (slips && slips.length) {
    for (const slip of slips) {
      const month = slip.payMonth || monthLabelFromDate(slip.periodStart)
      if (String(month).toLowerCase() !== periodLabel.toLowerCase()) continue
      const emp = findEmployee(employees, slip.employee)
      const basic = num(slip.earnings?.basic)
      const gross = num(slip.gross)
      const pfWages = basic
      const epsWages = Math.min(pfWages, 15000)
      const employeePf = num(slip.deductions?.pf)
      const employerPf = num(slip.employer?.pf)
      const pension = round2(Math.min(1250, epsWages * 0.0833))
      const employerEpf = Math.max(0, round2(employerPf - pension))
      rows.push({
        id: slip.id,
        employeeId: String(slip.employee),
        name: employeeName(emp) || slip.employeeName || 'Employee',
        uan: emp?.uanNumber || '',
        esiNumber: emp?.esiNumber || '',
        gross: round2(gross),
        pfWages: round2(pfWages),
        epsWages: round2(epsWages),
        employeePf: round2(employeePf),
        employerEpf,
        pension,
        employerPf: round2(employerPf),
        esiEmployee: round2(num(slip.deductions?.esi)),
        esiEmployer: round2(num(slip.employer?.esi)),
      })
    }
  }
  if (!rows.length && payments && payments.length) {
    for (const payment of payments) {
      if (String(payment.payMonth || '').toLowerCase() !== periodLabel.toLowerCase()) continue
      const emp = findEmployee(employees, payment.employee)
      const breakdown = emp?.ctc
        ? calculateSalaryBreakdown(emp.ctc, emp.ctcMode || 'Annual')
        : calculateSalaryBreakdown(num(payment.basicSalary) * 12 || num(payment.grossSalary) * 12, 'Annual')
      const basic = num(payment.basicSalary) || breakdown.basic
      const gross = num(payment.grossSalary) || breakdown.gross
      const pfWages = basic
      const epsWages = Math.min(pfWages, 15000)
      const employeePf = breakdown.pf
      const employerPf = breakdown.employerPf
      const pension = round2(Math.min(1250, epsWages * 0.0833))
      const employerEpf = Math.max(0, round2(employerPf - pension))
      rows.push({
        id: payment.id,
        employeeId: String(payment.employee),
        name: employeeName(emp) || 'Employee',
        uan: emp?.uanNumber || '',
        esiNumber: emp?.esiNumber || '',
        gross: round2(gross),
        pfWages: round2(pfWages),
        epsWages: round2(epsWages),
        employeePf: round2(employeePf),
        employerEpf,
        pension,
        employerPf: round2(employerPf),
        esiEmployee: round2(breakdown.esi),
        esiEmployer: round2(breakdown.employerEsi),
      })
    }
  }
  return rows
}

export function PfEsicReturnsView({ employees = [], slips = [], payments = [], toast }) {
  const [month, setMonth] = useState('December')
  const [year, setYear] = useState('2026')

  const rows = useMemo(
    () => buildPfEsicRows(employees, slips, payments, month, year),
    [employees, slips, payments, month, year],
  )

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, row) => ({
        gross: acc.gross + row.gross,
        pfWages: acc.pfWages + row.pfWages,
        employeePf: acc.employeePf + row.employeePf,
        employerEpf: acc.employerEpf + row.employerEpf,
        pension: acc.pension + row.pension,
        employerPf: acc.employerPf + row.employerPf,
        esiEmployee: acc.esiEmployee + row.esiEmployee,
        esiEmployer: acc.esiEmployer + row.esiEmployer,
      }),
      {
        gross: 0,
        pfWages: 0,
        employeePf: 0,
        employerEpf: 0,
        pension: 0,
        employerPf: 0,
        esiEmployee: 0,
        esiEmployer: 0,
      },
    )
  }, [rows])

  const periodLabel = `${month} ${year}`
  const esicTotal = round2(totals.esiEmployee + totals.esiEmployer)
  const pfTotal = round2(totals.employeePf + totals.employerPf)

  const filenames = `PF_ESIC_${month}_${year}`

  const downloadEcr = () => {
    const lines = [
      '#~#UAN~#~MEMBER NAME~#~GROSS WAGES~#~EPF WAGES~#~EPS WAGES~#~EDLI WAGES~#~EPF CONTRIBUTION~#~EPS CONTRIBUTION~#~EPF/EPS DIFF~#~NCP DAYS~#~REFUND~#~',
    ]
    for (const row of rows) {
      lines.push(
        [
          row.uan || '',
          String(row.name || '').toUpperCase(),
          row.gross,
          row.pfWages,
          row.epsWages,
          row.epsWages,
          row.employeePf,
          row.pension,
          row.employerEpf,
          0,
          0,
        ].join('~#~'),
      )
    }
    lines.push('#~#END~#~')
    const filename = `ECR_${month}_${year}.txt`
    import('./payrollData.js').then(({ downloadText }) => {
      downloadText(filename, lines.join('\r\n'))
      toast?.(`ECR file downloaded (${rows.length} member${rows.length === 1 ? '' : 's'})`)
    })
  }

  const exportExcel = () => {
    const exportRows = buildExportRows({
      meta: [
        ['Payroll Month', periodLabel],
        ['Employees', rows.length],
        ['PF Total (Employee + Employer)', pfTotal],
        ['ESIC Total (Employee + Employer)', esicTotal],
      ],
      sections: [
        {
          heading: 'Provident Fund (EPFO)',
          columns: ['UAN', 'Employee', 'Gross Wages', 'EPF Wages', 'EPS Wages', 'A/C 01 Employee', 'A/C 01 Employer', 'A/C 10 Pension'],
          rows: rows.map((r) => [r.uan, r.name, r.gross, r.pfWages, r.epsWages, r.employeePf, r.employerEpf, r.pension]),
        },
        {
          heading: 'Employees State Insurance (ESIC)',
          columns: ['IP Number', 'Employee', 'Gross Wages', 'Employee Contribution (0.75%)', 'Employer Contribution (3.25%)', 'Total'],
          rows: rows.map((r) => [r.esiNumber, r.name, r.gross, r.esiEmployee, r.esiEmployer, round2(r.esiEmployee + r.esiEmployer)]),
        },
        {
          heading: 'Contribution Summary',
          columns: ['Contribution', 'Employee', 'Employer', 'Total'],
          rows: [
            ['Provident Fund (EPF)', totals.employeePf, totals.employerPf, pfTotal],
            ['Pension (EPS A/C 10)', 0, totals.pension, round2(totals.pension)],
            ['ESI', totals.esiEmployee, totals.esiEmployer, esicTotal],
          ],
        },
      ],
    })
    exportXlsx(filenames, exportRows, 'PF ESIC')
    toast?.('PF & ESIC workbook exported')
  }

  const exportCsvFile = () => {
    const rowsOut = [
      ['PF & ESIC Returns', periodLabel],
      [],
      ['PF Section'],
      ['UAN', 'Employee', 'Gross Wages', 'EPF Wages', 'EPS Wages', 'A/C 01 Employee', 'A/C 01 Employer', 'A/C 10 Pension'],
      ...rows.map((r) => [r.uan, r.name, r.gross, r.pfWages, r.epsWages, r.employeePf, r.employerEpf, r.pension]),
      [],
      ['ESIC Section'],
      ['IP Number', 'Employee', 'Gross Wages', 'Employee ESI', 'Employer ESI', 'Total'],
      ...rows.map((r) => [r.esiNumber, r.name, r.gross, r.esiEmployee, r.esiEmployer, round2(r.esiEmployee + r.esiEmployer)]),
    ]
    exportCsv(filenames, rowsOut)
    toast?.('PF & ESIC CSV exported')
  }

  const printReturn = () => {
    exportPdfLandscape({
      title: 'PF & ESIC Returns',
      subtitle: `Payroll month: ${periodLabel}`,
      meta: [
        ['Employees', rows.length],
        ['PF Wages', totals.pfWages],
        ['PF Total (Employee + Employer)', pfTotal],
        ['ESIC Total', esicTotal],
      ],
      sections: [
        {
          heading: 'Provident Fund (EPFO)',
          columns: ['UAN', 'Employee', 'Gross Wages', 'EPF Wages', 'EPS Wages', 'A/C 01 Employee', 'A/C 01 Employer', 'A/C 10 Pension'],
          rows: rows.map((r) => [r.uan, r.name, r.gross, r.pfWages, r.epsWages, r.employeePf, r.employerEpf, r.pension]),
        },
        {
          heading: 'Employees State Insurance (ESIC)',
          columns: ['IP Number', 'Employee', 'Gross Wages', 'Employee ESI', 'Employer ESI', 'Total'],
          rows: rows.map((r) => [r.esiNumber, r.name, r.gross, r.esiEmployee, r.esiEmployer, round2(r.esiEmployee + r.esiEmployer)]),
        },
        {
          heading: 'Contribution Summary',
          columns: ['Contribution', 'Employee', 'Employer', 'Total'],
          rows: [
            ['Provident Fund (EPF)', totals.employeePf, totals.employerPf, pfTotal],
            ['Pension (EPS)', 0, totals.pension, totals.pension],
            ['ESI', totals.esiEmployee, totals.esiEmployer, esicTotal],
          ],
        },
      ],
      toast,
    })
  }

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>PF & ESIC Returns</h2>
          </div>
          <p>Review monthly EPF and ESIC contribution totals, download the ECR return file and export the combined workbook.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <WatchTutorial topic="pfreturns" />
          <button type="button" className="set-btn is-soft is-sm" onClick={downloadEcr} disabled={rows.length === 0}>
            <DownloadIcon size={15} /> Download ECR (.txt)
          </button>
          <button type="button" className="set-btn is-soft is-sm" onClick={exportExcel}>
            <DownloadIcon size={15} /> Export Excel (.xlsx)
          </button>
          <button type="button" className="set-btn is-soft is-sm" onClick={exportCsvFile}>
            <DownloadIcon size={15} /> Export CSV
          </button>
          <button type="button" className="set-btn is-soft is-sm" onClick={printReturn}>
            <PrinterIcon size={15} /> Print
          </button>
        </div>
      </header>

      <Card>
        <div className="pay-filter-grid" style={{ marginTop: 0 }}>
          <PField label="Payroll Month">
            <SelectInput value={month} onChange={(e) => setMonth(e.target.value)} options={MONTH_NAMES} />
          </PField>
          <PField label="Year">
            <SelectInput value={year} onChange={(e) => setYear(e.target.value)} options={YEAR_OPTIONS} />
          </PField>
        </div>
      </Card>

      <div className="pay-summary-cards">
        <div className="pay-summary-card is-blue">
          <span className="label">A/C 01 – Employee (PF)</span>
          <span className="value">{formatMoney(totals.employeePf)}</span>
          <span className="hint">{rows.length} employee(s) · {periodLabel}</span>
        </div>
        <div className="pay-summary-card is-green">
          <span className="label">A/C 01 – Employer (EPF)</span>
          <span className="value">{formatMoney(totals.employerEpf)}</span>
          <span className="hint">Employer EPF share</span>
        </div>
        <div className="pay-summary-card is-amber">
          <span className="label">A/C 10 – Pension (EPS)</span>
          <span className="value">{formatMoney(totals.pension)}</span>
          <span className="hint">8.33% of EPS wages (capped)</span>
        </div>
        <div className="pay-summary-card is-red">
          <span className="label">ESIC Total (Employee + Employer)</span>
          <span className="value">{formatMoney(esicTotal)}</span>
          <span className="hint">Employee {formatMoney(totals.esiEmployee)} · Employer {formatMoney(totals.esiEmployer)}</span>
        </div>
      </div>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<span className="pur-empty-icon"><FileTextIcon size={24} /></span>}
            title={`No payroll data for ${periodLabel}`}
            text="Generate salary slips for this month using Run Payroll (or record salary payments) to populate the PF and ESIC returns."
          />
        </Card>
      ) : (
        <>
          <Card title="Provident Fund (EPFO)" subtitle={`ECR member-wise contribution details for ${periodLabel}.`} pad={false}>
            <div className="pur-table-wrap">
              <table className="pur-table pay-table">
                <thead>
                  <tr>
                    <th>UAN</th>
                    <th>Employee</th>
                    <th className="is-right">Gross Wages</th>
                    <th className="is-right">EPF Wages</th>
                    <th className="is-right">EPS Wages</th>
                    <th className="is-right">A/C 01 Employee</th>
                    <th className="is-right">A/C 01 Employer</th>
                    <th className="is-right">A/C 10 Pension</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={`pf-${row.id}`}>
                      <td className="pay-mono">{row.uan || '—'}</td>
                      <td>{row.name}</td>
                      <td className="is-right">{formatMoney(row.gross)}</td>
                      <td className="is-right">{formatMoney(row.pfWages)}</td>
                      <td className="is-right">{formatMoney(row.epsWages)}</td>
                      <td className="is-right">{formatMoney(row.employeePf)}</td>
                      <td className="is-right">{formatMoney(row.employerEpf)}</td>
                      <td className="is-right">{formatMoney(row.pension)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={5}><strong>Total</strong></td>
                    <td className="is-right"><strong>{formatMoney(totals.employeePf)}</strong></td>
                    <td className="is-right"><strong>{formatMoney(totals.employerEpf)}</strong></td>
                    <td className="is-right"><strong>{formatMoney(totals.pension)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Employees State Insurance (ESIC)" subtitle={`Employee-wise ESI contribution details for ${periodLabel}.`} pad={false}>
            <div className="pur-table-wrap">
              <table className="pur-table pay-table">
                <thead>
                  <tr>
                    <th>IP Number</th>
                    <th>Employee</th>
                    <th className="is-right">Gross Wages</th>
                    <th className="is-right">Employee (0.75%)</th>
                    <th className="is-right">Employer (3.25%)</th>
                    <th className="is-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={`esi-${row.id}`}>
                      <td className="pay-mono">{row.esiNumber || '—'}</td>
                      <td>{row.name}</td>
                      <td className="is-right">{formatMoney(row.gross)}</td>
                      <td className="is-right">{formatMoney(row.esiEmployee)}</td>
                      <td className="is-right">{formatMoney(row.esiEmployer)}</td>
                      <td className="is-right">{formatMoney(round2(row.esiEmployee + row.esiEmployer))}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={3}><strong>Total</strong></td>
                    <td className="is-right"><strong>{formatMoney(totals.esiEmployee)}</strong></td>
                    <td className="is-right"><strong>{formatMoney(totals.esiEmployer)}</strong></td>
                    <td className="is-right"><strong>{formatMoney(esicTotal)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Contribution Summary" subtitle={`Combined PF and ESIC summary for ${periodLabel}.`} pad={false}>
            <div className="pur-table-wrap">
              <table className="pur-table pay-table">
                <thead>
                  <tr>
                    <th>Contribution</th>
                    <th className="is-right">Employee Share</th>
                    <th className="is-right">Employer Share</th>
                    <th className="is-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Provident Fund (EPF + EPS)</td>
                    <td className="is-right">{formatMoney(totals.employeePf)}</td>
                    <td className="is-right">{formatMoney(totals.employerPf)}</td>
                    <td className="is-right"><strong>{formatMoney(pfTotal)}</strong></td>
                  </tr>
                  <tr>
                    <td>Employees State Insurance (ESIC)</td>
                    <td className="is-right">{formatMoney(totals.esiEmployee)}</td>
                    <td className="is-right">{formatMoney(totals.esiEmployer)}</td>
                    <td className="is-right"><strong>{formatMoney(esicTotal)}</strong></td>
                  </tr>
                  <tr>
                    <td><strong>Grand Total</strong></td>
                    <td className="is-right"><strong>{formatMoney(round2(totals.employeePf + totals.esiEmployee))}</strong></td>
                    <td className="is-right"><strong>{formatMoney(round2(totals.employerPf + totals.esiEmployer))}</strong></td>
                    <td className="is-right"><strong>{formatMoney(round2(pfTotal + esicTotal))}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Attendance Overview                                                 */
/* ------------------------------------------------------------------ */

function attendanceTone(status) {
  const s = String(status || '').toLowerCase()
  if (s === 'present') return 'present'
  if (s === 'absent') return 'absent'
  if (s === 'half day') return 'half'
  if (s === 'on leave') return 'leave'
  if (s === 'holiday') return 'holiday'
  if (s === 'late in') return 'late'
  return ''
}

function attendanceShort(status) {
  const s = String(status || '')
  if (s === 'Present') return 'P'
  if (s === 'Absent') return 'A'
  if (s === 'Half Day') return 'HD'
  if (s === 'On Leave') return 'L'
  if (s === 'Holiday') return 'H'
  if (s === 'Late In') return 'LI'
  return ''
}

function daysOfMonth(value) {
  const date = parseDate(value)
  if (!date) return []
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const out = []
  for (let day = 1; day <= count; day += 1) {
    out.push(`${String(day).padStart(2, '0')}-${String(month + 1).padStart(2, '0')}-${year}`)
  }
  return out
}

export function AttendanceOverviewView({
  employees = [],
  records = [],
  holidays = [],
  onSaveRecord,
  onDeleteRecord,
  toast,
  onOpenBulk,
}) {
  const [mode, setMode] = useState('weekly')
  const [anchorDate, setAnchorDate] = useState(DEFAULT_DATE)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState({ department: '', shift: '', status: '', search: '' })
  const [cellModal, setCellModal] = useState(null)
  const [cellDraft, setCellDraft] = useState({ status: 'Present', checkIn: '', checkOut: '', notes: '' })
  const [cellSaving, setCellSaving] = useState(false)
  const fileInputRef = useRef(null)

  const dayList = useMemo(() => {
    if (mode === 'monthly') return daysOfMonth(anchorDate)
    const start = weekStart(anchorDate)
    if (!start) return []
    const list = []
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(start.getTime())
      d.setUTCDate(d.getUTCDate() + i)
      list.push(ddFromUtcDate(d))
    }
    return list
  }, [mode, anchorDate])

  const recordMap = useMemo(() => {
    const map = new Map()
    for (const rec of records) {
      map.set(`${String(rec.employee)}|${rec.date}`, rec)
    }
    return map
  }, [records])

  const holidayDates = useMemo(() => {
    const set = new Set()
    for (const h of holidays || []) if (h.date) set.add(h.date)
    return set
  }, [holidays])

  const departments = useMemo(
    () => Array.from(new Set(employees.map((e) => e.department).filter(Boolean))),
    [employees],
  )

  const totalEmployees = employees.length
  const unassignedShift = employees.some((e) => !e.shift)
  const shiftOptions = useMemo(
    () => Array.from(new Set(employees.map((e) => e.shift).filter(Boolean))),
    [employees],
  )

  const filteredEmployees = useMemo(() => {
    const q = filters.search.trim().toLowerCase()
    return employees.filter((emp) => {
      if (filters.department && emp.department !== filters.department) return false
      if (filters.shift && (emp.shift || '') !== filters.shift) return false
      if (q) {
        const hay = `${emp.employeeCode || ''} ${employeeName(emp)} ${emp.department || ''} ${emp.designation || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [employees, filters])

  const visibleDayList = useMemo(() => {
    if (!filters.status) return dayList
    return dayList.filter((date) =>
      filteredEmployees.some((emp) => {
        const rec = recordMap.get(`${String(emp.id)}|${date}`)
        const status = rec?.status || (holidayDates.has(date) ? 'Holiday' : '')
        return status === filters.status
      }),
    )
  }, [dayList, filters.status, filteredEmployees, recordMap, holidayDates])

  const anchorStats = useMemo(() => {
    const stats = { Present: 0, Absent: 0, 'On Leave': 0, 'Late In': 0, 'Half Day': 0, Unmarked: 0 }
    for (const emp of filteredEmployees) {
      const rec = recordMap.get(`${String(emp.id)}|${anchorDate}`)
      if (rec?.status && stats[rec.status] !== undefined) stats[rec.status] += 1
      else if (holidayDates.has(anchorDate)) stats.Holiday = (stats.Holiday || 0) + 1
      else stats.Unmarked += 1
    }
    return stats
  }, [filteredEmployees, recordMap, anchorDate, holidayDates])

  const navigate = (direction) => {
    if (mode === 'weekly') {
      setAnchorDate((prev) => addDaysDd(prev, direction * 7))
      return
    }
    const date = parseDate(anchorDate)
    if (!date) return
    const year = date.getUTCFullYear()
    const month = date.getUTCMonth() + direction
    const target = new Date(Date.UTC(year, month, 1))
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
    const day = Math.min(date.getUTCDate(), lastDay)
    target.setUTCDate(day)
    setAnchorDate(ddFromUtcDate(target))
  }

  const rangeLabel = useMemo(() => {
    if (!dayList.length) return ''
    if (mode === 'weekly') {
      const first = parseDate(dayList[0])
      const last = parseDate(dayList[dayList.length - 1])
      const fmt = (d) => `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()}`
      return `${fmt(first)} – ${fmt(last)}`
    }
    return monthLabelFromDate(anchorDate)
  }, [mode, dayList, anchorDate])

  const openCell = (emp, date) => {
    const rec = recordMap.get(`${String(emp.id)}|${date}`) || null
    setCellDraft({
      status: rec?.status || (holidayDates.has(date) ? 'Holiday' : 'Present'),
      checkIn: rec?.checkIn || '',
      checkOut: rec?.checkOut || '',
      notes: rec?.notes || '',
    })
    setCellModal({ employee: emp, date, record: rec })
  }

  const saveCell = async () => {
    if (!cellModal) return
    const { employee, date, record } = cellModal
    if (!cellDraft.status) {
      toast?.('Select an attendance status')
      return
    }
    setCellSaving(true)
    try {
      await onSaveRecord(
        {
          employee: String(employee.id),
          date,
          status: cellDraft.status,
          checkIn: cellDraft.checkIn,
          checkOut: cellDraft.checkOut,
          notes: cellDraft.notes,
        },
        record?.id,
      )
      toast?.(record ? 'Attendance updated' : 'Attendance marked')
      setCellModal(null)
    } catch (err) {
      toast?.(err?.message || 'Could not save attendance')
    } finally {
      setCellSaving(false)
    }
  }

  const deleteCell = async () => {
    if (!cellModal?.record) return
    if (!window.confirm('Clear this attendance entry?')) return
    setCellSaving(true)
    try {
      await onDeleteRecord?.(cellModal.record)
      toast?.('Attendance entry cleared')
      setCellModal(null)
    } catch (err) {
      toast?.(err?.message || 'Could not delete attendance')
    } finally {
      setCellSaving(false)
    }
  }

  const importCsv = async (file) => {
    if (!file) return
    try {
      const text = await file.text()
      const rows = parseCsvText(text)
      if (rows.length < 2) {
        toast?.('CSV file has no data rows')
        return
      }
      const headers = rows[0].map((h) => h.trim().toLowerCase())
      const idx = (name) => headers.indexOf(name)
      const iCode = idx('employee code') >= 0 ? idx('employee code') : idx('code')
      const iDate = idx('date')
      const iStatus = idx('status')
      const iIn = idx('check in') >= 0 ? idx('check in') : idx('checkin')
      const iOut = idx('check out') >= 0 ? idx('check out') : idx('checkout')
      const iNotes = idx('notes')
      if (iCode < 0 || iDate < 0 || iStatus < 0) {
        toast?.('CSV must contain Employee Code, Date and Status columns')
        return
      }
      let created = 0
      let skipped = 0
      for (let i = 1; i < rows.length; i += 1) {
        const row = rows[i]
        const code = String(row[iCode] || '').trim().toLowerCase()
        const emp = employees.find((e) => String(e.employeeCode || e.docNumber || '').toLowerCase() === code)
        const date = String(row[iDate] || '').trim()
        const status = String(row[iStatus] || '').trim()
        if (!emp || !isValidDdMmYyyy(date) || !ATTENDANCE_STATUSES.includes(status)) {
          skipped += 1
          continue
        }
        const existing = recordMap.get(`${String(emp.id)}|${date}`)
        await onSaveRecord(
          {
            employee: String(emp.id),
            date,
            status,
            checkIn: iIn >= 0 ? String(row[iIn] || '') : existing?.checkIn || '',
            checkOut: iOut >= 0 ? String(row[iOut] || '') : existing?.checkOut || '',
            notes: iNotes >= 0 ? String(row[iNotes] || '') : existing?.notes || '',
          },
          existing?.id,
        )
        created += 1
      }
      toast?.(`Attendance imported: ${created} row${created === 1 ? '' : 's'}${skipped ? `, ${skipped} skipped` : ''}`)
    } catch {
      toast?.('Could not read the CSV file')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const exportAttendanceCsv = () => {
    const header = ['Employee Code', 'Employee', 'Department', ...visibleDayList]
    const rowsOut = [header]
    for (const emp of filteredEmployees) {
      const row = [emp.employeeCode || '', employeeName(emp), emp.department || '']
      for (const date of visibleDayList) {
        const rec = recordMap.get(`${String(emp.id)}|${date}`)
        row.push(rec ? `${rec.status}${rec.checkIn ? ` (${rec.checkIn})` : ''}` : holidayDates.has(date) ? 'Holiday' : '')
      }
      rowsOut.push(row)
    }
    exportCsv(`Attendance_${rangeLabel.replace(/\s+/g, '_')}`, rowsOut)
    toast?.('Attendance exported')
  }

  const printAttendance = () => {
    exportPdfLandscape({
      title: 'Attendance Overview',
      subtitle: `${mode === 'weekly' ? 'Weekly' : 'Monthly'} view · ${rangeLabel}`,
      meta: [
        ['Department', filters.department || 'All Departments'],
        ['Status filter', filters.status || 'All Statuses'],
        ['Employees', filteredEmployees.length],
      ],
      sections: [
        {
          heading: 'Attendance Register',
          columns: ['Employee', ...visibleDayList.map((d) => d.slice(0, 5))],
          rows: filteredEmployees.map((emp) => [
            `${employeeName(emp)} (${emp.employeeCode || ''})`,
            ...visibleDayList.map((date) => {
              const rec = recordMap.get(`${String(emp.id)}|${date}`)
              if (rec) return `${attendanceShort(rec.status) || rec.status}${rec.checkIn ? ` ${rec.checkIn}` : ''}`
              return holidayDates.has(date) ? 'H' : '-'
            }),
          ]),
        },
      ],
      toast,
    })
  }

  const dayMeta = (date) => {
    const d = parseDate(date)
    return {
      weekday: d ? weekdayShort(d) : '',
      dayNum: d ? String(d.getUTCDate()).padStart(2, '0') : '',
      monthShort: d ? d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }) : '',
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>Attendance Overview</h2>
          </div>
          <p>Review employee attendance in weekly or monthly grids, click any day cell to update status and timings, import logs or print the register.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <WatchTutorial topic="attendance" />
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => importCsv(e.target.files?.[0])}
          />
          <button type="button" className="set-btn is-soft is-sm" onClick={() => fileInputRef.current?.click()}>
            <UploadIcon size={15} /> Import
          </button>
          <button type="button" className="set-btn is-soft is-sm" onClick={exportAttendanceCsv}>
            <DownloadIcon size={15} /> Export
          </button>
          <button type="button" className="set-btn is-soft is-sm" onClick={printAttendance}>
            <PrinterIcon size={15} /> Print
          </button>
          <button type="button" className="set-btn is-primary" onClick={onOpenBulk}>
            Bulk Mark Attendance
          </button>
        </div>
      </header>

      <StatGrid cols={4}>
        <StatCard label="Present" value={anchorStats.Present} hint={`On ${anchorDate}`} tone="success" icon={<CheckCircleIcon size={17} />} />
        <StatCard label="Absent" value={anchorStats.Absent} hint={`On ${anchorDate}`} tone="danger" icon={<AlertCircleIcon size={17} />} />
        <StatCard label="On Leave" value={anchorStats['On Leave']} hint={`On ${anchorDate}`} tone="info" icon={<CalendarIcon size={17} />} />
        <StatCard label="Late In" value={anchorStats['Late In']} hint={anchorStats.Unmarked ? `${anchorStats.Unmarked} unmarked` : `On ${anchorDate}`} tone="warning" icon={<ClockIcon size={17} />} />
      </StatGrid>

      <Card>
        <div className="pay-toolbar">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
          />
          <div className="pay-toolbar-spacer" />
          <button type="button" className="set-btn is-soft is-sm" onClick={() => navigate(-1)} aria-label="Previous period">
            <LeftIcon size={15} /> Prev
          </button>
          <strong className="pay-small" style={{ minWidth: 170, textAlign: 'center' }}>{rangeLabel}</strong>
          <button type="button" className="set-btn is-soft is-sm" onClick={() => navigate(1)} aria-label="Next period">
            Next
          </button>
          <button type="button" className="set-btn is-ghost is-sm" onClick={() => setAnchorDate(DEFAULT_DATE)}>
            Reset Date
          </button>
          <button
            type="button"
            className={`set-btn is-soft is-sm${showFilters ? ' is-active' : ''}`}
            onClick={() => setShowFilters((p) => !p)}
            aria-expanded={showFilters}
          >
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
        </div>
        {showFilters && (
          <div className="pay-filter-grid">
            <PField label="Department">
              <SelectInput
                value={filters.department}
                onChange={(e) => setFilters((p) => ({ ...p, department: e.target.value }))}
                options={[{ value: '', label: 'All Departments' }, ...departments.map((d) => ({ value: d, label: d }))]}
              />
            </PField>
            <PField label="Shift">
              <SelectInput
                value={filters.shift}
                onChange={(e) => setFilters((p) => ({ ...p, shift: e.target.value }))}
                options={[
                  { value: '', label: 'All Shifts' },
                  ...shiftOptions.map((s) => ({ value: s, label: s })),
                  ...(unassignedShift ? [{ value: '', label: 'Unassigned' }] : []),
                ]}
              />
            </PField>
            <PField label="Status">
              <SelectInput
                value={filters.status}
                onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
                options={[{ value: '', label: 'All Statuses' }, ...ATTENDANCE_STATUSES.map((s) => ({ value: s, label: s }))]}
              />
            </PField>
            <PField label="Search Employee">
              <TextInput
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                placeholder="Name or employee code"
                aria-label="Search Employee"
              />
            </PField>
          </div>
        )}
      </Card>

      {totalEmployees === 0 ? (
        <Card>
          <EmptyState
            icon={<span className="pur-empty-icon"><UsersIcon size={24} /></span>}
            title="No employees available"
            text="Add employees first to start marking and reviewing attendance."
          />
        </Card>
      ) : filteredEmployees.length === 0 ? (
        <Card>
          <EmptyState
            icon={<span className="pur-empty-icon"><SearchIcon size={24} /></span>}
            title="No employees match the current filters"
            text="Adjust the department, shift, status or search filters to view attendance."
          />
        </Card>
      ) : (
        <Card pad={false}>
          <div className="pur-table-wrap pay-att-grid-wrap">
            <table className="pay-att-grid">
              <thead>
                <tr>
                  <th className="emp-col">Employee</th>
                  {visibleDayList.map((date) => {
                    const meta = dayMeta(date)
                    return (
                      <th key={date}>
                        <div>{meta.weekday}</div>
                        <div>{meta.dayNum} {meta.monthShort}</div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id}>
                    <td className="emp-col">
                      <div className="pay-att-person">
                        <strong>{employeeName(emp)}</strong>
                        <small>{emp.employeeCode || emp.docNumber} · {emp.department || '—'}</small>
                      </div>
                    </td>
                    {visibleDayList.map((date) => {
                      const rec = recordMap.get(`${String(emp.id)}|${date}`)
                      const holiday = holidayDates.has(date)
                      const status = rec?.status || (holiday ? 'Holiday' : '')
                      const tone = attendanceTone(status)
                      return (
                        <td key={date}>
                          <button
                            type="button"
                            className={`pay-att-daycell${tone ? ` is-${tone}` : ''}`}
                            onClick={() => openCell(emp, date)}
                            aria-label={`${employeeName(emp)} ${date} ${status || 'Unmarked'}`}
                            title={`${employeeName(emp)} · ${date}${status ? ` · ${status}` : ''}`}
                          >
                            {status ? (
                              <>
                                <span>{attendanceShort(status) || status}</span>
                                {rec?.checkIn && <small>{rec.checkIn}</small>}
                              </>
                            ) : (
                              <span className="pay-muted">—</span>
                            )}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="set-card-body pay-att-legend-row">
            <div className="pay-cal-legend">
              <span><i className="pay-legend-dot is-present" /> Present</span>
              <span><i className="pay-legend-dot is-absent" /> Absent</span>
              <span><i className="pay-legend-dot is-half" /> Half Day</span>
              <span><i className="pay-legend-dot is-leave" /> On Leave</span>
              <span><i className="pay-legend-dot is-holiday" /> Holiday</span>
              <span><i className="pay-legend-dot is-late" /> Late In</span>
            </div>
            <span className="pay-muted pay-small">Click any day cell to edit status and check-in/out times.</span>
          </div>
        </Card>
      )}

      <PayModal
        open={Boolean(cellModal)}
        onClose={() => setCellModal(null)}
        title={cellModal ? `Attendance – ${cellModal.date}` : 'Attendance'}
        subtitle={cellModal ? `${employeeName(cellModal.employee)} · ${cellModal.employee.employeeCode || ''} · ${cellModal.employee.department || '—'}` : ''}
        size="sm"
        onSave={saveCell}
        saveLabel={cellModal?.record ? 'Update Attendance' : 'Save Attendance'}
        saving={cellSaving}
        footerLeft={
          cellModal?.record ? (
            <button type="button" className="set-btn is-ghost is-danger is-sm" onClick={deleteCell} disabled={cellSaving}>
              <TrashIcon size={14} /> Clear Entry
            </button>
          ) : null
        }
      >
        <div className="pay-modal-form">
          <PField label="Status" required>
            <SelectInput
              value={cellDraft.status}
              onChange={(e) => setCellDraft((p) => ({ ...p, status: e.target.value }))}
              options={ATTENDANCE_STATUSES}
            />
          </PField>
          <div className="pay-grid pay-grid-2">
            <PField label="Check In" hint="e.g. 9:00 AM">
              <TextInput value={cellDraft.checkIn} onChange={(e) => setCellDraft((p) => ({ ...p, checkIn: e.target.value }))} placeholder="9:00 AM" />
            </PField>
            <PField label="Check Out" hint="e.g. 6:00 PM">
              <TextInput value={cellDraft.checkOut} onChange={(e) => setCellDraft((p) => ({ ...p, checkOut: e.target.value }))} placeholder="6:00 PM" />
            </PField>
          </div>
          <PField label="Notes">
            <TextInput value={cellDraft.notes} onChange={(e) => setCellDraft((p) => ({ ...p, notes: e.target.value }))} placeholder="Optional remarks" />
          </PField>
        </div>
      </PayModal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Bulk Mark Attendance                                                */
/* ------------------------------------------------------------------ */

export function BulkAttendanceView({
  employees = [],
  records = [],
  onSaveRecord,
  toast,
  onBack,
}) {
  const [date, setDate] = useState(DEFAULT_DATE)
  const [department, setDepartment] = useState('')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState([])
  const [saving, setSaving] = useState(false)

  const departments = useMemo(
    () => Array.from(new Set(employees.map((e) => e.department).filter(Boolean))),
    [employees],
  )

  const existingMap = useMemo(() => {
    const map = new Map()
    for (const rec of records) {
      if (rec.date === date) map.set(String(rec.employee), rec)
    }
    return map
  }, [records, date])

  const buildRows = () => {
    const q = search.trim().toLowerCase()
    return employees
      .filter((emp) => {
        if (department && emp.department !== department) return false
        if (q) {
          const hay = `${emp.employeeCode || ''} ${employeeName(emp)} ${emp.department || ''}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .map((emp) => {
        const rec = existingMap.get(String(emp.id))
        return {
          employee: String(emp.id),
          employeeCode: emp.employeeCode || emp.docNumber || '',
          name: employeeName(emp),
          department: emp.department || '',
          designation: emp.designation || '',
          recordId: rec?.id,
          status: rec?.status || '',
          checkIn: rec?.checkIn || '',
          checkOut: rec?.checkOut || '',
          notes: rec?.notes || '',
        }
      })
  }

  useEffect(() => {
    setRows(buildRows())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, department, search, employees, records])

  const updateRow = (employee, patch) => {
    setRows((prev) => prev.map((row) => (row.employee === employee ? { ...row, ...patch } : row)))
  }

  const markAll = (status) => {
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        status,
        checkIn: status === 'Present' || status === 'Late In' ? row.checkIn || '9:00 AM' : '',
        checkOut: status === 'Present' || status === 'Late In' ? row.checkOut || '6:00 PM' : '',
      })),
    )
  }

  const resetRows = () => setRows(buildRows())

  const markedRows = rows.filter((r) => r.status)
  const counts = useMemo(() => {
    const map = { Present: 0, Absent: 0, 'Half Day': 0, 'On Leave': 0, Holiday: 0, 'Late In': 0 }
    for (const row of markedRows) if (map[row.status] !== undefined) map[row.status] += 1
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows])

  const save = async () => {
    if (!isValidDdMmYyyy(date)) {
      toast?.('Enter a valid date as DD-MM-YYYY')
      return
    }
    if (!markedRows.length) {
      toast?.('Mark at least one employee before saving')
      return
    }
    setSaving(true)
    let saved = 0
    try {
      for (const row of markedRows) {
        await onSaveRecord(
          {
            employee: row.employee,
            date,
            status: row.status,
            checkIn: row.checkIn,
            checkOut: row.checkOut,
            notes: row.notes,
          },
          row.recordId,
        )
        saved += 1
      }
      toast?.(`${saved} attendance record${saved === 1 ? '' : 's'} saved`)
      setRows((prev) => prev.map((row) => ({ ...row })))
    } catch (err) {
      toast?.(err?.message || `Saved ${saved} records, but an error occurred`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title="Bulk Mark Attendance"
        subtitle="Mark attendance for multiple employees for a single date with quick actions and timing fields."
        onBack={onBack}
        backLabel="Back to Attendance Overview"
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-3">
            <PField label="Attendance Date" required hint="DD-MM-YYYY">
              <TextInput value={date} onChange={(e) => setDate(e.target.value)} placeholder="09-12-2026" />
            </PField>
            <PField label="Department">
              <SelectInput
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                options={[{ value: '', label: 'All Departments' }, ...departments.map((d) => ({ value: d, label: d }))]}
              />
            </PField>
            <PField label="Search Employee">
              <TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or employee code" />
            </PField>
          </div>
          <div className="pay-quick-actions" style={{ marginTop: 14 }}>
            <button type="button" className="set-btn is-soft is-sm" onClick={() => markAll('Present')}>Mark All Present</button>
            <button type="button" className="set-btn is-soft is-sm" onClick={() => markAll('Absent')}>Mark All Absent</button>
            <button type="button" className="set-btn is-soft is-sm" onClick={() => markAll('On Leave')}>Mark All On Leave</button>
            <button type="button" className="set-btn is-ghost is-sm" onClick={resetRows}>Reset to Saved</button>
          </div>
          <div className="pay-quick-actions" style={{ marginTop: 10 }}>
            <span className="pay-muted pay-small">
              <strong>{markedRows.length}</strong> employee{markedRows.length === 1 ? '' : 's'} marked ·
              Present {counts.Present} · Absent {counts.Absent} · Half Day {counts['Half Day']} · On Leave {counts['On Leave']} · Late In {counts['Late In']} · Holiday {counts.Holiday}
            </span>
          </div>
        </PaySection>

        <Card title={`Employees (${rows.length})`} pad={false}>
          {rows.length === 0 ? (
            <div className="set-card-body">
              <EmptyState
                icon={<span className="pur-empty-icon"><UsersIcon size={24} /></span>}
                title="No employees found"
                text="Add employees or adjust the department and search filters."
              />
            </div>
          ) : (
            <div className="pur-table-wrap">
              <table className="pay-bulk-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th className="status-cell">Status</th>
                    <th className="time-cell">Check In</th>
                    <th className="time-cell">Check Out</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.employee}>
                      <td>
                        <strong>{row.name}</strong>
                        <div className="pay-muted pay-small">{row.employeeCode}</div>
                      </td>
                      <td>{row.department || '—'}</td>
                      <td className="status-cell">
                        <SelectInput
                          value={row.status}
                          onChange={(e) => updateRow(row.employee, { status: e.target.value })}
                          options={['', ...ATTENDANCE_STATUSES]}
                          aria-label={`Attendance status for ${row.name}`}
                        />
                      </td>
                      <td className="time-cell">
                        <TextInput
                          value={row.checkIn}
                          onChange={(e) => updateRow(row.employee, { checkIn: e.target.value })}
                          placeholder="9:00 AM"
                          aria-label={`Check in for ${row.name}`}
                        />
                      </td>
                      <td className="time-cell">
                        <TextInput
                          value={row.checkOut}
                          onChange={(e) => updateRow(row.employee, { checkOut: e.target.value })}
                          placeholder="6:00 PM"
                          aria-label={`Check out for ${row.name}`}
                        />
                      </td>
                      <td>
                        <TextInput
                          value={row.notes}
                          onChange={(e) => updateRow(row.employee, { notes: e.target.value })}
                          placeholder="Optional notes"
                          aria-label={`Notes for ${row.name}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="pay-form-footer">
          <div className="pay-form-footer-summary">
            {markedRows.length} of {rows.length} employees marked for {isValidDdMmYyyy(date) ? date : '—'}
          </div>
          <div className="pay-form-footer-actions">
            <button type="button" className="set-btn is-ghost" onClick={onBack} disabled={saving}>Cancel</button>
            <button type="button" className="set-btn is-primary" onClick={save} disabled={saving || markedRows.length === 0}>
              {saving ? 'Saving...' : `Save Attendance (${markedRows.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
