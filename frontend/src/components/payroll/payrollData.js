/* Payroll / HR shared helpers, defaults and calculation utilities. */

export const DEFAULT_DATE = '09-12-2026'
export const PERIOD_START = '01-12-2026'
export const PERIOD_END = '31-12-2026'
export const PAY_DATE = '05-01-2027'

export const GENDER_OPTIONS = ['Male', 'Female', 'Other']
export const EMPLOYMENT_TYPES = ['Full-Time', 'Part-Time', 'Contract', 'Intern', 'Consultant']
export const EMPLOYEE_STATUSES = ['Active', 'Inactive', 'On Leave', 'Terminated']
export const SALARY_MODES = ['Use Salary Structure', 'Fixed/Custom']
export const SALARY_STRUCTURE_OPTIONS = ['Standard Staff CTC', 'Executive CTC', 'Factory Staff CTC']
export const EXPENSE_ACCOUNTS = ['5200 - Salaries & Wages', '5210 - Staff Welfare', '5220 - Contract Labour']
export const PAYABLE_ACCOUNTS = ['2120 - Salaries Payable', '2130 - Bonus Payable', '2140 - Advance Payable']
export const COUNTRY_CODES = ['+91', '+1', '+44', '+971', '+65', '+61', '+880', '+977']
export const COUNTRIES = [
  'India',
  'United States',
  'United Kingdom',
  'United Arab Emirates',
  'Singapore',
  'Australia',
  'Canada',
  'Global (All Countries)',
]
export const CURRENCIES = ['INR', 'USD', 'GBP', 'AED', 'SGD', 'AUD', 'CAD']
export const PAYROLL_FREQUENCIES = ['Monthly', 'Weekly', 'Bi-Weekly', 'Daily']
export const SALARY_COMPONENT_TYPES = ['Earning', 'Deduction', 'Employer Contribution']
export const SALARY_COMPONENT_COUNTRY_OPTIONS = ['Global (All Countries)', ...COUNTRIES.filter((c) => c !== 'Global (All Countries)')]

export const PAYMENT_MODES = ['Cash', 'Bank Transfer', 'UPI', 'Cheque', 'NEFT']
export const ADVANCE_TYPES = ['Salary advance', 'Festival advance', 'Medical advance', 'Other']
export const ADVANCE_STATUSES = ['Disbursed (Skip Approval & Disburse Now)', 'Pending Approval']
export const RECOVERY_TYPES = ['Full Recovery (Single Deduction)', 'Installments']
export const PROMOTION_STATUSES = ['Pending', 'Approved', 'Rejected']
export const EARNINGS_TYPES = ['Percentage', 'Fixed Amount']

export const LEAVE_ACCRUAL_OPTIONS = [
  'None (not earned)',
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Yearly',
]
export const HOLIDAY_TYPES = ['National Holiday', 'Company Holiday', 'Restricted Holiday']
export const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Half Day', 'On Leave', 'Holiday', 'Late In']
export const DEVICE_TYPES = ['ZKTeco / eSSL', 'Hikvision', 'Suprema', 'Matrix', 'Other']

export const COMPLIANCE_STATUSES = ['Active', 'Inactive', 'Expired', 'Cancelled']
export const TAX_FORM_COUNTRIES = ['India', 'United States', 'United Kingdom', 'United Arab Emirates', 'Global']
export const TAX_FORM_TYPES = ['Form 16', 'Form 16A', 'W-2', '1099-NEC', 'P60', 'Other']
export const WORK_MODES = ['On-site', 'Remote', 'Hybrid']
export const JOB_EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship']
export const JOB_STATUSES = ['Draft', 'Open', 'On Hold', 'Closed']
export const APPLICANT_SOURCES = ['LinkedIn', 'Referral', 'Website', 'Walk-in', 'Naukri', 'Indeed', 'Other']
export const INTERVIEW_TYPES = ['Video Call', 'Phone', 'In-Person']
export const MEETING_PROVIDERS = ['None', 'Google Meet', 'Zoom', 'Microsoft Teams']
export const INTERVIEW_STATUSES = ['Scheduled', 'Confirmed', 'Completed', 'Cancelled', 'No Show', 'Rescheduled']
export const INTERVIEW_STATUS_COLORS = {
  Scheduled: '#3b82f6',
  Confirmed: '#10b981',
  Completed: '#8b5cf6',
  Cancelled: '#ef4444',
  'No Show': '#f59e0b',
  Rescheduled: '#ec4899',
}
export const REMINDER_TIMINGS = [
  '15 minutes before',
  '30 minutes before',
  '1 hour before',
  '2 hours before',
  '1 day before',
]

export const SYSTEM_STAGES = ['New', 'Hired', 'Rejected']

export const PAYROLL_SALARY_COMPONENT_CATALOG = [
  { code: 'basic', name: 'Basic Salary', type: 'Earning', formula: 'base * 0.5' },
  { code: 'hra', name: 'House Rent Allowance (HRA)', type: 'Earning', formula: 'base * 0.2' },
  { code: 'ta', name: 'Travelling Allowance', type: 'Earning', formula: 'fixed:1600' },
  { code: 'ot', name: 'Overtime Allowance (OT)', type: 'Earning', formula: 'gross * 0.05' },
  { code: 'transport', name: 'Transport Allowance', type: 'Earning', formula: 'fixed:1600' },
  { code: 'medical', name: 'Medical Allowance', type: 'Earning', formula: 'fixed:1250' },
  { code: 'bonus', name: 'Bonus Allowance', type: 'Earning', formula: 'base * 0.0833' },
  { code: 'leave', name: 'Leave Encashment', type: 'Earning', formula: 'base * 0.05' },
  { code: 'health', name: 'Health Insurance (Reimbursement)', type: 'Earning', formula: 'fixed:500' },
  { code: 'pf_ee', name: 'Provident Fund (Employee)', type: 'Deduction', formula: 'base * 0.12' },
  { code: 'esi_ee', name: 'ESI (Employee)', type: 'Deduction', formula: 'gross * 0.0075' },
  { code: 'pt', name: 'Professional Tax', type: 'Deduction', formula: 'fixed:200' },
  { code: 'tds', name: 'TDS on Salary', type: 'Deduction', formula: 'gross * 0.05' },
  { code: 'pf_er', name: 'Provident Fund (Employer)', type: 'Employer Contribution', formula: 'base * 0.12' },
  { code: 'esi_er', name: 'ESI (Employer)', type: 'Employer Contribution', formula: 'gross * 0.0325' },
]

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function num(value, fallback = 0) {
  if (value === '' || value === null || value === undefined) return fallback
  const n = Number(String(value).replace(/,/g, ''))
  return Number.isFinite(n) ? n : fallback
}

export function round2(value) {
  return Math.round((num(value) + Number.EPSILON) * 100) / 100
}

export function formatMoney(value, currency = 'INR') {
  const n = num(value)
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : `${currency} `
  return `${symbol}${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)}`
}

export function formatMoneyPlain(value) {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num(value))
}

export function formatCompactMoney(value) {
  const n = num(value)
  if (Math.abs(n) >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`
  if (Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(2)} L`
  if (Math.abs(n) >= 1000) return `₹${(n / 1000).toFixed(1)} K`
  return formatMoney(n)
}

export function todayDdMmYyyy(date = new Date()) {
  const d = String(date.getDate()).padStart(2, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${d}-${m}-${date.getFullYear()}`
}

export function isoFromDdMmYyyy(value) {
  const match = String(value || '').trim().match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/)
  if (!match) {
    const iso = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
    return iso ? iso[0] : ''
  }
  return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
}

export function ddMmYyyyFromIso(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return String(value || '')
  return `${match[3]}-${match[2]}-${match[1]}`
}

export function parseDate(value) {
  const iso = isoFromDdMmYyyy(value)
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null
  return date
}

export function isValidDdMmYyyy(value) {
  return Boolean(parseDate(value))
}

export function formatDisplayDate(value) {
  if (!value) return '—'
  return String(value)
}

export function addDaysDd(value, days) {
  const date = parseDate(value)
  if (!date) return value
  date.setUTCDate(date.getUTCDate() + days)
  return `${String(date.getUTCDate()).padStart(2, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${date.getUTCFullYear()}`
}

export function dayDiffInclusive(from, to) {
  const a = parseDate(from)
  const b = parseDate(to)
  if (!a || !b) return 0
  const diff = Math.round((b - a) / 86400000)
  return diff < 0 ? 0 : diff + 1
}

export function monthLabelFromDate(value) {
  const date = parseDate(value)
  if (!date) return ''
  return date.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function monthShortFromLabel(label) {
  const m = String(label || '').match(/^([A-Za-z]+)\s+(\d{4})$/)
  if (!m) return String(label || '')
  return `${m[1].slice(0, 3).toUpperCase()} ${m[2]}`
}

export function employeeName(emp) {
  return [emp?.firstName, emp?.middleName, emp?.lastName].filter(Boolean).join(' ').trim()
}

export function employeeLabel(emp) {
  const code = emp?.employeeCode || emp?.docNumber || ''
  const name = employeeName(emp) || 'Unnamed Employee'
  return code ? `${code} - ${name}` : name
}

export function findEmployee(employees, id) {
  return (employees || []).find((emp) => String(emp.id) === String(id))
}

export function employeeOptionList(employees, { all = false, includeInactive = false } = {}) {
  return (employees || [])
    .filter((emp) => {
      if (all) return true
      if (includeInactive) return true
      const status = String(emp.status || 'Active')
      return status !== 'Terminated' && (status === 'Active' || status === 'On Leave')
    })
    .map((emp) => ({
      value: String(emp.id),
      label: employeeLabel(emp),
      sublabel: [emp.department, emp.designation, emp.status].filter(Boolean).join(' · '),
    }))
}

export function nextCode(records, field, prefix, digits = 4) {
  let max = 0
  const rx = new RegExp(`^${prefix}-(\\d+)$`, 'i')
  for (const row of records || []) {
    const match = String(row?.[field] || row?.docNumber || '').match(rx)
    if (match) max = Math.max(max, Number(match[1]) || 0)
  }
  return `${prefix}-${String(max + 1).padStart(digits, '0')}`
}

export function dateRangeDays(from, to) {
  const out = []
  const a = parseDate(from)
  const b = parseDate(to)
  if (!a || !b || b < a) return out
  const cursor = new Date(a.getTime())
  let guard = 0
  while (cursor <= b && guard < 400) {
    out.push(
      `${String(cursor.getUTCDate()).padStart(2, '0')}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}-${cursor.getUTCFullYear()}`,
    )
    cursor.setUTCDate(cursor.getUTCDate() + 1)
    guard += 1
  }
  return out
}

export function weekStart(value) {
  const date = parseDate(value)
  if (!date) return null
  const day = date.getUTCDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setUTCDate(date.getUTCDate() + diff)
  return date
}

export function ddFromUtcDate(date) {
  if (!date) return ''
  return `${String(date.getUTCDate()).padStart(2, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${date.getUTCFullYear()}`
}

export function weekdayShort(date) {
  return ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][date.getUTCDay()]
}

/* ------------------------- Salary calculations ------------------------- */

/**
 * Live salary breakdown preview for the employee form and CTC calculator.
 * Basic = 50% of monthly CTC, HRA = 20% of basic, allowances = balance of gross.
 * PF = 12% of basic (capped at ₹1,800), ESI = 0.75% when gross <= ₹21,000,
 * PT = ₹200 when gross > ₹15,000. Employer PF 12% + ESI 3.25%.
 */
export function calculateSalaryBreakdown(ctcValue, mode = 'Annual', opts = {}) {
  const raw = Math.max(0, num(ctcValue))
  const annual = String(mode).toLowerCase().startsWith('month') ? raw * 12 : raw
  const monthly = annual / 12
  const basic = round2(monthly * 0.5)
  const hra = round2(basic * 0.2)
  const allowances = round2(Math.max(0, monthly - basic - hra))
  const gross = round2(basic + hra + allowances)
  const pf = round2(Math.min(1800, basic * 0.12))
  const esi = gross > 0 && gross <= 21000 ? round2(gross * 0.0075) : 0
  const pt = gross > 15000 ? 200 : 0
  const totalDeductions = round2(pf + esi + pt)
  const employerPf = round2(Math.min(1800, basic * 0.12))
  const employerEsi = gross > 0 && gross <= 21000 ? round2(gross * 0.0325) : 0
  const employerTotal = round2(employerPf + employerEsi)
  const net = round2(gross - totalDeductions)
  const computedAnnual = round2(monthly * 12)
  if (opts.structure) {
    // Keep the same preview shape when using a structure; formula-derived
    // components are still represented by the standard split above.
  }
  return {
    monthly: round2(monthly),
    annual: round2(computedAnnual),
    basic,
    hra,
    allowances,
    gross,
    pf,
    esi,
    pt,
    totalDeductions,
    employerPf,
    employerEsi,
    employerTotal,
    net,
  }
}

export function evaluateFormula(formula, base, gross = 0) {
  const text = String(formula || '').trim()
  if (!text) return 0
  const fixedMatch = text.match(/^fixed\s*:\s*(-?\d+(?:\.\d+)?)$/i)
  if (fixedMatch) return round2(Number(fixedMatch[1]))
  if (/^-?\d+(\.\d+)?$/.test(text)) return round2(Number(text))
  const expr = text
    .replace(/\bbase\b/gi, `(${num(base)})`)
    .replace(/\bgross\b/gi, `(${num(gross)})`)
    .replace(/\bbasic\b/gi, `(${num(base)})`)
  if (!/^[\d\s+\-*/().]+$/.test(expr)) return 0
  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${expr})`)()
    return Number.isFinite(result) ? round2(result) : 0
  } catch {
    return 0
  }
}

export function calculateStructurePreview(structure, annualCtc) {
  const annual = Math.max(0, num(annualCtc))
  const base = annual / 12
  const selected = Array.isArray(structure?.components) ? structure.components : []
  const components = selected.map((item) => {
    const meta = PAYROLL_SALARY_COMPONENT_CATALOG.find((c) => c.code === item.code) || {}
    const type = item.type || meta.type || 'Earning'
    const value = item.fixedAmount !== undefined && item.fixedAmount !== ''
      ? num(item.fixedAmount)
      : evaluateFormula(item.formula || meta.formula || '0', base, base)
    return { ...item, type, value: round2(value) }
  })
  const earnings = components.filter((c) => c.type === 'Earning')
  const deductions = components.filter((c) => c.type === 'Deduction')
  const employer = components.filter((c) => c.type === 'Employer Contribution')
  const gross = round2(earnings.reduce((sum, c) => sum + c.value, 0))
  const totalDeductions = round2(deductions.reduce((sum, c) => sum + c.value, 0))
  const net = round2(gross - totalDeductions)
  const totalEmployer = round2(employer.reduce((sum, c) => sum + c.value, 0))
  const computedAnnual = round2((gross + totalEmployer) * 12)
  return {
    components,
    gross,
    totalDeductions,
    net,
    totalEmployer,
    monthlyEmployerCost: round2(gross + totalEmployer),
    annualCtc: computedAnnual || round2(annual),
  }
}

/* ----------------------------- CSV helper ----------------------------- */

export function parseCsvText(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  const source = String(text || '').replace(/^\uFEFF/, '')
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') {
        quoted = false
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ',') {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\n') {
      row.push(cell.trim())
      rows.push(row)
      row = []
      cell = ''
    } else if (ch !== '\r') {
      cell += ch
    }
  }
  if (cell !== '' || row.length) {
    row.push(cell.trim())
    rows.push(row)
  }
  return rows.filter((r) => r.some((part) => part !== ''))
}

export function downloadText(filename, text, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  window.setTimeout(() => {
    link.remove()
    URL.revokeObjectURL(url)
  }, 1500)
}

export const PAYROLL_TYPE_KEYS = [
  'employees',
  'departments',
  'designations',
  'shifts',
  'shiftRequests',
  'promotions',
  'transfers',
  'salaryComponents',
  'salaryStructures',
  'salarySlips',
  'salaryPayments',
  'salaryAdvances',
  'earningsDetails',
  'statutoryPayments',
  'leaveTypes',
  'leaveAllocations',
  'leaveApplications',
  'holidays',
  'attendance',
  'biometricDevices',
  'principalEmployers',
  'workOrders',
  'workersCompPolicies',
  'taxForms',
  'jobOpenings',
  'applicants',
  'applications',
  'recruitmentStages',
  'interviews',
  'notificationPreferences',
]

export const EMPTY_PAYROLL = Object.fromEntries(PAYROLL_TYPE_KEYS.map((key) => [key, []]))

export const PAYROLL_TYPE_TO_KEY = {
  employee: 'employees',
  department: 'departments',
  designation: 'designations',
  shift: 'shifts',
  shift_request: 'shiftRequests',
  promotion: 'promotions',
  transfer: 'transfers',
  salary_component: 'salaryComponents',
  salary_structure: 'salaryStructures',
  salary_slip: 'salarySlips',
  salary_payment: 'salaryPayments',
  salary_advance: 'salaryAdvances',
  earnings_detail: 'earningsDetails',
  statutory_payment: 'statutoryPayments',
  leave_type: 'leaveTypes',
  leave_allocation: 'leaveAllocations',
  leave_application: 'leaveApplications',
  holiday: 'holidays',
  attendance: 'attendance',
  biometric_device: 'biometricDevices',
  principal_employer: 'principalEmployers',
  work_order: 'workOrders',
  workers_comp_policy: 'workersCompPolicies',
  tax_form: 'taxForms',
  job_opening: 'jobOpenings',
  applicant: 'applicants',
  application: 'applications',
  recruitment_stage: 'recruitmentStages',
  interview: 'interviews',
  notification_preferences: 'notificationPreferences',
}

export function validateRequired(draft, fields) {
  const errors = {}
  for (const field of fields) {
    const value = draft?.[field]
    if (value === undefined || value === null || String(value).trim() === '') {
      errors[field] = 'This field is required.'
    }
  }
  return errors
}
