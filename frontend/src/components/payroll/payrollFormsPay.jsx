import { useMemo, useState } from 'react'
import { Checkbox, SelectInput, TextArea, TextInput, Toggle } from '../settings/ui.jsx'
import { PField, SearchSelect } from '../purchase/purchaseUi.jsx'
import {
  ADVANCE_STATUSES,
  ADVANCE_TYPES,
  CURRENCIES,
  DEFAULT_DATE,
  EARNINGS_TYPES,
  PAYMENT_MODES,
  PAYROLL_FREQUENCIES,
  PAYROLL_SALARY_COMPONENT_CATALOG,
  PAY_DATE,
  PERIOD_END,
  PERIOD_START,
  RECOVERY_TYPES,
  SALARY_COMPONENT_COUNTRY_OPTIONS,
  SALARY_COMPONENT_TYPES,
  calculateSalaryBreakdown,
  calculateStructurePreview,
  employeeLabel,
  employeeName,
  employeeOptionList,
  findEmployee,
  formatMoney,
  isValidDdMmYyyy,
  monthLabelFromDate,
  num,
  round2,
  validateRequired,
} from './payrollData.js'
import { FormActions, PayFormHeader, PaySection, WatchTutorial } from './payrollUi.jsx'

/* ------------------------------------------------------------------ */
/* Salary Component                                                   */
/* ------------------------------------------------------------------ */

export function SalaryComponentForm({ record, onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    name: record?.name || '',
    type: record?.type || '',
    country: record?.country || 'Global (All Countries)',
    displayOrder: record?.displayOrder ?? 0,
    description: record?.description || '',
    formula: record?.formula || '',
    conditionFormula: record?.conditionFormula || '',
    fixedAmount: record?.fixedAmount ?? '',
    statutoryComponent: !!record?.statutoryComponent,
    taxApplicable: !!record?.taxApplicable,
    showOnlyOnPaymentDays: !!record?.showOnlyOnPaymentDays,
    flexibleBenefit: !!record?.flexibleBenefit,
    statisticalComponent: !!record?.statisticalComponent,
    disableComponent: !!record?.disableComponent,
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['name', 'type', 'displayOrder'])
    if (draft.displayOrder !== '' && (num(draft.displayOrder) < 0 || !Number.isFinite(num(draft.displayOrder)))) {
      next.displayOrder = 'Display order must be 0 or greater.'
    }
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required component fields')
      return
    }
    setSaving(true)
    try {
      await onSave(
        {
          ...draft,
          name: draft.name.trim(),
          displayOrder: num(draft.displayOrder),
          fixedAmount: draft.fixedAmount === '' ? '' : num(draft.fixedAmount),
        },
        record?.id,
      )
      toast?.(record ? 'Salary component updated' : 'Salary component created')
    } catch (err) {
      toast?.(err?.message || 'Could not save salary component')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Salary Component' : 'Create Salary Component'}
        subtitle="Define a reusable earning, deduction or employer contribution rule."
        backLabel="Back to List"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection title="Basic Information">
          <div className="pay-grid pay-grid-3">
            <PField label="Component Name" required error={errors.name}>
              <TextInput value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. House Rent Allowance, Basic Salary" />
            </PField>
            <PField label="Type" required error={errors.type}>
              <SelectInput value={draft.type} onChange={(e) => set('type', e.target.value)} placeholder="Select Type" options={SALARY_COMPONENT_TYPES} />
            </PField>
            <PField label="Country">
              <SelectInput value={draft.country} onChange={(e) => set('country', e.target.value)} options={SALARY_COMPONENT_COUNTRY_OPTIONS} />
            </PField>
            <PField label="Display Order" required error={errors.displayOrder} hint="Lower numbers appear first on payslips.">
              <TextInput type="number" min="0" value={draft.displayOrder} onChange={(e) => set('displayOrder', e.target.value)} />
            </PField>
            <div className="pay-span-2">
              <PField label="Description">
                <TextArea rows={2} value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="Detailed description of the salary component" />
              </PField>
            </div>
          </div>
        </PaySection>

        <PaySection title="Calculation Settings" subtitle="Use formula variables like base or gross, or enter a flat fixed amount.">
          <div className="pay-grid pay-grid-3">
            <PField label="Formula" hint="e.g. base * 0.4 or gross * 0.12">
              <TextInput value={draft.formula} onChange={(e) => set('formula', e.target.value)} placeholder="base * 0.4" />
            </PField>
            <PField label="Condition Formula (Optional)" hint="e.g. base <= 15000">
              <TextInput value={draft.conditionFormula} onChange={(e) => set('conditionFormula', e.target.value)} placeholder="base <= 15000" />
            </PField>
            <PField label="Fixed Amount (Optional)" hint="Static flat currency amount (0.00)">
              <TextInput type="number" min="0" step="0.01" value={draft.fixedAmount} onChange={(e) => set('fixedAmount', e.target.value)} placeholder="0.00" />
            </PField>
          </div>
          <div className="pay-check-grid" style={{ marginTop: 14 }}>
            <Checkbox checked={draft.statutoryComponent} onChange={(v) => set('statutoryComponent', v)} label="Statutory Component" />
            <Checkbox checked={draft.taxApplicable} onChange={(v) => set('taxApplicable', v)} label="Tax Applicable" />
            <Checkbox checked={draft.showOnlyOnPaymentDays} onChange={(v) => set('showOnlyOnPaymentDays', v)} label="Show Only on Payment Days" />
            <Checkbox checked={draft.flexibleBenefit} onChange={(v) => set('flexibleBenefit', v)} label="Flexible Benefit" />
            <Checkbox checked={draft.statisticalComponent} onChange={(v) => set('statisticalComponent', v)} label="Statistical Component" />
            <Checkbox checked={draft.disableComponent} onChange={(v) => set('disableComponent', v)} label="Disable Component" />
          </div>
        </PaySection>

        <FormActions
          onCancel={onCancel}
          onSubmit={save}
          saving={saving}
          submitLabel="Create Component"
          summary={draft.name ? `${draft.name} · ${draft.type || 'No type'}` : 'New salary component'}
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Salary Structure                                                   */
/* ------------------------------------------------------------------ */

export function SalaryStructureForm({ record, components = [], onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    name: record?.name || '',
    country: record?.country || 'Global (All Countries)',
    currency: record?.currency || 'INR',
    payrollFrequency: record?.payrollFrequency || 'Monthly',
    description: record?.description || '',
    active: record?.active !== false,
    components: Array.isArray(record?.components) ? record.components : [],
    testAnnualCtc: record?.testAnnualCtc ?? 600000,
  }))
  const [search, setSearch] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const catalog = useMemo(() => {
    const map = new Map()
    for (const c of PAYROLL_SALARY_COMPONENT_CATALOG) map.set(c.code, c)
    for (const c of components || []) {
      if (!c.name || c.disableComponent) continue
      const code = String(c.name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || `comp_${c.id}`
      if (!map.has(code)) {
        map.set(code, {
          code,
          name: c.name,
          type: c.type || 'Earning',
          formula: c.fixedAmount ? `fixed:${c.fixedAmount}` : c.formula || '0',
        })
      }
    }
    return Array.from(map.values())
  }, [components])

  const selectedCodes = new Set(draft.components.map((c) => c.code))
  const filtered = catalog.filter((c) => {
    if (selectedCodes.has(c.code)) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return `${c.name} ${c.type}`.toLowerCase().includes(q)
  })

  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const addComponent = (item) => {
    setDraft((prev) => ({
      ...prev,
      components: [
        ...prev.components,
        {
          code: item.code,
          name: item.name,
          type: item.type,
          formula: item.formula,
          fixedAmount: '',
        },
      ],
    }))
  }

  const updateComponent = (code, patch) => {
    setDraft((prev) => ({
      ...prev,
      components: prev.components.map((c) => (c.code === code ? { ...c, ...patch } : c)),
    }))
  }

  const removeComponent = (code) => {
    setDraft((prev) => ({
      ...prev,
      components: prev.components.filter((c) => c.code !== code),
    }))
  }

  const preview = useMemo(
    () => calculateStructurePreview(draft, draft.testAnnualCtc),
    [draft],
  )

  const save = async () => {
    const next = validateRequired(draft, ['name', 'currency', 'payrollFrequency'])
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Structure Name, Currency and Payroll Frequency are required')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, name: draft.name.trim() }, record?.id)
      toast?.(record ? 'Salary structure updated' : 'Salary structure created')
    } catch (err) {
      toast?.(err?.message || 'Could not save salary structure')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Salary Structure' : 'Create Salary Structure'}
        subtitle="Build a reusable salary template from earnings, deductions and employer contributions."
        backLabel="Back to List"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection title="Basic Information">
          <div className="pay-grid pay-grid-3">
            <PField label="Structure Name" required error={errors.name}>
              <TextInput value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Standard Staff CTC" />
            </PField>
            <PField label="Country">
              <SelectInput value={draft.country} onChange={(e) => set('country', e.target.value)} options={SALARY_COMPONENT_COUNTRY_OPTIONS} />
            </PField>
            <PField label="Currency" required error={errors.currency}>
              <SelectInput
                value={draft.currency}
                onChange={(e) => set('currency', e.target.value)}
                options={CURRENCIES.map((c) => ({ value: c, label: c === 'INR' ? 'Indian Rupee (INR)' : c }))}
              />
            </PField>
            <PField label="Payroll Frequency" required error={errors.payrollFrequency}>
              <SelectInput value={draft.payrollFrequency} onChange={(e) => set('payrollFrequency', e.target.value)} options={PAYROLL_FREQUENCIES} />
            </PField>
            <div className="pay-span-2">
              <PField label="Description">
                <TextArea rows={2} value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="Brief summary of this salary structure" />
              </PField>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <Checkbox checked={draft.active} onChange={(v) => set('active', v)} label="Active" hint="Make the structure available for assignment to employees." />
          </div>
        </PaySection>

        <PaySection title="Component Builder" subtitle="Add components from the left and customise their formula or fixed amount.">
          <div className="pay-builder-grid">
            <div className="pay-builder-panel">
              <h4>Available Components</h4>
              <TextInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search components..."
                aria-label="Search components"
              />
              <div className="pay-component-cards">
                {filtered.length === 0 ? (
                  <p className="pay-muted pay-small">No available components match your search.</p>
                ) : (
                  filtered.map((item) => (
                    <div className="pay-component-card" key={item.code}>
                      <div>
                        <strong>{item.name}</strong>
                        <small>{item.type}</small>
                      </div>
                      <button
                        type="button"
                        className="set-btn is-soft is-sm"
                        onClick={() => addComponent(item)}
                        aria-label={`Add ${item.name}`}
                      >
                        + Add
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="pay-builder-panel">
              <h4>Selected Components ({draft.components.length})</h4>
              <div className="pay-selected-list">
                {draft.components.length === 0 ? (
                  <p className="pay-muted pay-small">No components selected yet. Add components from the available list.</p>
                ) : (
                  draft.components.map((item) => (
                    <div className="pay-selected-row" key={item.code}>
                      <div>
                        <strong>{item.name}</strong>
                        <small>{item.type}</small>
                      </div>
                      <TextInput
                        value={item.fixedAmount !== '' && item.fixedAmount !== undefined ? item.fixedAmount : item.formula}
                        onChange={(e) => {
                          const val = e.target.value
                          if (val !== '' && /^-?\d+(\.\d+)?$/.test(val)) {
                            updateComponent(item.code, { fixedAmount: val, formula: '' })
                          } else {
                            updateComponent(item.code, { formula: val, fixedAmount: '' })
                          }
                        }}
                        placeholder="base * 0.4"
                        aria-label={`${item.name} formula or fixed amount`}
                      />
                      <button
                        type="button"
                        className="set-iconbtn is-danger"
                        onClick={() => removeComponent(item.code)}
                        aria-label={`Remove ${item.name}`}
                        title="Remove component"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </PaySection>

        <PaySection title="CTC Calculator Preview" subtitle="Enter a test annual CTC to preview earnings, deductions and employer cost.">
          <div style={{ maxWidth: 320 }}>
            <PField label="Test Annual CTC" hint="Sample annual CTC amount">
              <TextInput
                type="number"
                min="0"
                value={draft.testAnnualCtc}
                onChange={(e) => set('testAnnualCtc', e.target.value)}
                placeholder="600000"
              />
            </PField>
          </div>
          <div className="pay-ctc-preview">
            <div className="pay-ctc-card">
              <span>Earnings (Gross Salary)</span>
              <strong>{formatMoney(preview.gross, draft.currency)}</strong>
              <small className="pay-muted pay-small">Monthly gross</small>
            </div>
            <div className="pay-ctc-card">
              <span>Deductions</span>
              <strong>{formatMoney(preview.totalDeductions, draft.currency)}</strong>
              <small className="pay-muted pay-small">Net Salary: {formatMoney(preview.net, draft.currency)}</small>
            </div>
            <div className="pay-ctc-card">
              <span>Employer Contributions</span>
              <strong>{formatMoney(preview.totalEmployer, draft.currency)}</strong>
              <small className="pay-muted pay-small">{formatMoney(preview.monthlyEmployerCost, draft.currency)} monthly cost</small>
            </div>
            <div className="pay-ctc-card">
              <span>Annual CTC</span>
              <strong>{formatMoney(preview.annualCtc, draft.currency)}</strong>
              <small className="pay-muted pay-small">Total employer cost / year</small>
            </div>
          </div>
        </PaySection>

        <FormActions
          onCancel={onCancel}
          onSubmit={save}
          saving={saving}
          submitLabel="Create Structure"
          summary={`${draft.components.length} component${draft.components.length === 1 ? '' : 's'} · ${draft.currency} · ${draft.payrollFrequency}`}
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Run Payroll                                                        */
/* ------------------------------------------------------------------ */

export function RunPayrollForm({
  employees = [],
  departments = [],
  slips = [],
  payments = [],
  onGenerate,
  onBack,
  toast,
}) {
  const [periodStart, setPeriodStart] = useState(PERIOD_START)
  const [periodEnd, setPeriodEnd] = useState(PERIOD_END)
  const [payDate, setPayDate] = useState(PAY_DATE)
  const [department, setDepartment] = useState('')
  const [selected, setSelected] = useState([])
  const [regenerate, setRegenerate] = useState(false)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const eligible = useMemo(() => {
    return employees.filter((emp) => {
      if (!department) return true
      return String(emp.department || '') === department
    })
  }, [employees, department])

  const paidEmployeeIds = useMemo(() => {
    const set = new Set()
    for (const slip of slips || []) {
      if (
        String(slip.periodStart) === String(periodStart) &&
        String(slip.periodEnd) === String(periodEnd) &&
        String(slip.status).toLowerCase() === 'paid'
      ) {
        set.add(String(slip.employee))
      }
    }
    for (const p of payments || []) {
      if (
        String(p.status).toLowerCase() === 'paid' &&
        String(p.payMonth || '').toLowerCase() === monthLabelFromDate(periodStart).toLowerCase()
      ) {
        set.add(String(p.employee))
      }
    }
    return set
  }, [slips, payments, periodStart, periodEnd])

  const draftEmployeeIds = useMemo(() => {
    const set = new Set()
    for (const slip of slips || []) {
      if (
        String(slip.periodStart) === String(periodStart) &&
        String(slip.periodEnd) === String(periodEnd) &&
        String(slip.status).toLowerCase() !== 'paid'
      ) {
        set.add(String(slip.employee))
      }
    }
    return set
  }, [slips, periodStart, periodEnd])

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    setErrors((prev) => ({ ...prev, employees: '' }))
  }

  const allSelected = eligible.length > 0 && eligible.every((e) => selected.includes(String(e.id)))
  const toggleAll = () => {
    if (allSelected) setSelected([])
    else setSelected(eligible.map((e) => String(e.id)))
    setErrors((prev) => ({ ...prev, employees: '' }))
  }

  const save = async () => {
    const next = {}
    if (!periodStart || !isValidDdMmYyyy(periodStart)) next.periodStart = 'Enter a valid DD-MM-YYYY date.'
    if (!periodEnd || !isValidDdMmYyyy(periodEnd)) next.periodEnd = 'Enter a valid DD-MM-YYYY date.'
    if (!payDate || !isValidDdMmYyyy(payDate)) next.payDate = 'Enter a valid DD-MM-YYYY date.'
    if (periodStart && periodEnd && isValidDdMmYyyy(periodStart) && isValidDdMmYyyy(periodEnd)) {
      if (periodEnd.split('-').reverse().join('') < periodStart.split('-').reverse().join('')) {
        next.periodEnd = 'Period End cannot be before Period Start.'
      }
    }
    if (!selected.length) next.employees = 'Select at least one employee.'
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fix the highlighted payroll run fields')
      return
    }
    setSaving(true)
    try {
      const count = await onGenerate({
        periodStart,
        periodEnd,
        payDate,
        department: department || 'All Departments',
        employeeIds: selected,
        regenerateExisting: regenerate,
      })
      toast?.(`${count} salary slip${count === 1 ? '' : 's'} generated`)
    } catch (err) {
      toast?.(err?.message || 'Could not generate salary slips')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title="Run Payroll"
        subtitle="Generate salary slips for the selected payroll period and employees."
        backLabel="Back to Salary Payments"
        onBack={onBack}
        actions={<WatchTutorial topic="runpayroll" />}
      />
      <div className="pay-form-stack">
        <PaySection title="Payroll Period">
          <div className="pay-grid pay-grid-4">
            <PField label="Period Start" required error={errors.periodStart} hint="DD-MM-YYYY">
              <TextInput value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} placeholder="01-12-2026" />
            </PField>
            <PField label="Period End" required error={errors.periodEnd} hint="DD-MM-YYYY">
              <TextInput value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} placeholder="31-12-2026" />
            </PField>
            <PField label="Pay Date" required error={errors.payDate} hint="DD-MM-YYYY">
              <TextInput value={payDate} onChange={(e) => setPayDate(e.target.value)} placeholder="05-01-2027" />
            </PField>
            <PField label="Filter by Department">
              <SelectInput
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value)
                  setSelected([])
                }}
                placeholder="All Departments"
                options={departments.map((d) => d.name)}
              />
            </PField>
          </div>
        </PaySection>

        <PaySection
          title="Select Employees"
          subtitle={errors.employees || 'Choose the employees to include in this payroll run.'}
          actions={
            <button type="button" className="set-btn is-soft is-sm" onClick={toggleAll} disabled={eligible.length === 0}>
              {allSelected ? 'Clear All' : 'Select All'}
            </button>
          }
        >
          {errors.employees && <p className="set-hint is-error" style={{ marginBottom: 8 }}>{errors.employees}</p>}
          {eligible.length === 0 ? (
            <p className="pay-muted">No employees found{department ? ` in ${department}` : ''}. Add employees first.</p>
          ) : (
            <div className="pay-check-grid">
              {eligible.map((emp) => {
                const id = String(emp.id)
                const paid = paidEmployeeIds.has(id)
                const hasDraft = draftEmployeeIds.has(id)
                return (
                  <label className="pay-pref-row" key={id} style={{ cursor: paid ? 'not-allowed' : 'pointer' }}>
                    <span>
                      <span className="pay-pref-title">{employeeLabel(emp)}</span>{' '}
                      <span className="pay-muted pay-small">
                        · {emp.department || '—'} · {emp.designation || '—'}
                        {paid ? ' · Paid slip exists' : hasDraft ? ' · Draft slip exists' : ''}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={selected.includes(id)}
                      disabled={paid}
                      onChange={() => toggle(id)}
                      aria-label={`Select ${employeeLabel(emp)}`}
                    />
                  </label>
                )
              })}
            </div>
          )}
          <div style={{ marginTop: 14 }}>
            <Checkbox
              checked={regenerate}
              onChange={setRegenerate}
              label="Regenerate existing salary slips"
              hint="Delete and regenerate existing draft salary slips for the selected period (paid slips are not affected)."
            />
          </div>
        </PaySection>

        <FormActions
          onCancel={onBack}
          onSubmit={save}
          saving={saving}
          submitLabel="Generate Salary Slips"
          summary={`${selected.length} employee${selected.length === 1 ? '' : 's'} selected · ${periodStart} to ${periodEnd} · Pay ${payDate}`}
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Record Salary Payment                                              */
/* ------------------------------------------------------------------ */

const MONTHS = [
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
const YEARS = ['2025', '2026', '2027', '2028', '2029', '2030']

export function emptySalaryPayment() {
  return {
    employee: '',
    payMonthName: 'December',
    payYear: '2026',
    payMonth: 'December 2026',
    paymentDate: DEFAULT_DATE,
    paymentType: 'Regular Salary',
    status: 'Draft (Save Only)',
    perDaySalary: false,
    perDayRate: '',
    daysPaid: '',
    workingDays: '',
    basicSalary: '',
    overtimeDays: 0,
    overtimeAmount: 0,
    earnings: [],
    deductions: [],
  }
}

export function SalaryPaymentForm({ record, employees = [], onSave, onCancel, toast }) {
  const init = record
    ? { ...emptySalaryPayment(), ...record, earnings: Array.isArray(record.earnings) ? record.earnings : [], deductions: Array.isArray(record.deductions) ? record.deductions : [] }
    : emptySalaryPayment()
  const [draft, setDraft] = useState(init)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const pickEmployee = (id) => {
    const emp = findEmployee(employees, id)
    let basic = ''
    if (emp?.ctc) {
      const b = calculateSalaryBreakdown(emp.ctc, emp.ctcMode || 'Annual')
      basic = String(b.basic)
    }
    setDraft((prev) => ({
      ...prev,
      employee: id,
      basicSalary: prev.basicSalary || basic,
    }))
  }

  const perDayAuto = useMemo(() => {
    const wd = num(draft.workingDays)
    const basic = num(draft.basicSalary)
    if (wd > 0 && basic > 0) return round2(basic / wd)
    return num(draft.perDayRate)
  }, [draft.workingDays, draft.basicSalary, draft.perDayRate])

  const updateRow = (section, id, patch) => {
    setDraft((prev) => ({
      ...prev,
      [section]: prev[section].map((row) => (row.id === id ? { ...row, ...patch } : row)),
    }))
  }
  const addRow = (section) => {
    setDraft((prev) => ({
      ...prev,
      [section]: [...prev[section], { id: `row_${Date.now()}_${Math.random()}`, description: '', amount: 0 }],
    }))
  }
  const removeRow = (section, id) => {
    setDraft((prev) => ({ ...prev, [section]: prev[section].filter((row) => row.id !== id) }))
  }

  const totals = useMemo(() => {
    const basePay = draft.perDaySalary
      ? round2(num(draft.perDayRate || perDayAuto) * num(draft.daysPaid))
      : num(draft.basicSalary)
    const overtime = num(draft.overtimeAmount)
    const customEarnings = (draft.earnings || []).reduce((sum, row) => sum + num(row.amount), 0)
    const gross = round2(basePay + overtime + customEarnings)
    const totalDeductions = round2(
      (draft.deductions || []).reduce((sum, row) => sum + num(row.amount), 0),
    )
    const net = round2(gross - totalDeductions)
    return { basePay, gross, totalDeductions, net }
  }, [draft, perDayAuto])

  const save = async () => {
    const next = validateRequired(draft, ['employee', 'paymentDate', 'status'])
    if (draft.paymentDate && !isValidDdMmYyyy(draft.paymentDate)) next.paymentDate = 'Enter date as DD-MM-YYYY.'
    if (num(draft.basicSalary) < 0) next.basicSalary = 'Cannot be negative.'
    if (num(draft.daysPaid) < 0) next.daysPaid = 'Cannot be negative.'
    if (num(draft.workingDays) < 0) next.workingDays = 'Cannot be negative.'
    if (num(draft.overtimeDays) < 0) next.overtimeDays = 'Cannot be negative.'
    if (num(draft.overtimeAmount) < 0) next.overtimeAmount = 'Cannot be negative.'
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required payment fields')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...draft,
        payMonth: `${draft.payMonthName} ${draft.payYear}`,
        perDayRate: draft.perDaySalary ? num(draft.perDayRate || perDayAuto) : num(draft.perDayRate),
        daysPaid: num(draft.daysPaid),
        workingDays: num(draft.workingDays),
        basicSalary: num(draft.basicSalary),
        overtimeDays: num(draft.overtimeDays),
        overtimeAmount: num(draft.overtimeAmount),
        grossSalary: totals.gross,
        totalDeductions: totals.totalDeductions,
        netSalary: totals.net,
        earnings: (draft.earnings || []).filter((r) => String(r.description || '').trim() || num(r.amount)),
        deductions: (draft.deductions || []).filter((r) => String(r.description || '').trim() || num(r.amount)),
      }
      await onSave(payload, record?.id)
      toast?.(record ? 'Salary payment updated' : 'Salary payment recorded')
    } catch (err) {
      toast?.(err?.message || 'Could not save salary payment')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Salary Payment' : 'Record Salary Payment'}
        subtitle="Record monthly salary earnings, deductions and net payable for an employee."
        backLabel="Back to List"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection title="Payment Details">
          <div className="pay-grid pay-grid-3">
            <PField label="Employee" required error={errors.employee}>
              <SearchSelect
                value={draft.employee}
                onChange={pickEmployee}
                options={employeeOptionList(employees, { includeInactive: true })}
                placeholder="Search and select employee"
                ariaLabel="Employee"
              />
            </PField>
            <PField label="Pay Period (Month)">
              <div className="pay-field-row">
                <SelectInput
                  value={draft.payMonthName}
                  onChange={(e) => set('payMonthName', e.target.value)}
                  options={MONTHS}
                  aria-label="Pay Period Month"
                />
                <SelectInput
                  value={draft.payYear}
                  onChange={(e) => set('payYear', e.target.value)}
                  options={YEARS}
                  aria-label="Pay Period Year"
                />
              </div>
            </PField>
            <PField label="Payment Date" required error={errors.paymentDate} hint="DD-MM-YYYY">
              <TextInput value={draft.paymentDate} onChange={(e) => set('paymentDate', e.target.value)} placeholder="09-12-2026" />
            </PField>
            <PField label="Payment Type">
              <SelectInput
                value={draft.paymentType}
                onChange={(e) => set('paymentType', e.target.value)}
                options={['Regular Salary', 'Bonus', 'Arrears', 'Final Settlement', 'Advance Recovery']}
              />
            </PField>
            <PField label="Status" required error={errors.status}>
              <SelectInput
                value={draft.status}
                onChange={(e) => set('status', e.target.value)}
                options={['Draft (Save Only)', 'Paid']}
              />
            </PField>
          </div>
        </PaySection>

        <PaySection title="Earnings">
          <div style={{ marginBottom: 12 }}>
            <Checkbox
              checked={!!draft.perDaySalary}
              onChange={(v) => set('perDaySalary', v)}
              label="Per Day Salary"
              hint="Calculate pay on a daily rate basis for days worked instead of a flat monthly salary."
            />
          </div>
          <div className="pay-grid pay-grid-3">
            {draft.perDaySalary && (
              <>
                <PField label="Per Day Salary (₹)">
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.perDayRate !== '' ? draft.perDayRate : perDayAuto}
                    onChange={(e) => set('perDayRate', e.target.value)}
                    placeholder="e.g. 22222.22"
                  />
                </PField>
                <PField label="Days Paid">
                  <TextInput type="number" min="0" value={draft.daysPaid} onChange={(e) => set('daysPaid', e.target.value)} placeholder="e.g. 27" />
                </PField>
                <PField label="Working Days">
                  <TextInput type="number" min="0" value={draft.workingDays} onChange={(e) => set('workingDays', e.target.value)} placeholder="e.g. 27" />
                </PField>
              </>
            )}
            <PField label="Basic Salary (₹)" error={errors.basicSalary}>
              <TextInput type="number" min="0" step="0.01" value={draft.basicSalary} onChange={(e) => set('basicSalary', e.target.value)} placeholder="e.g. 600000" />
            </PField>
            <PField label="Overtime (Days)">
              <TextInput type="number" min="0" step="0.5" value={draft.overtimeDays} onChange={(e) => set('overtimeDays', e.target.value)} placeholder="0" />
            </PField>
            <PField label="Overtime Amount (₹)">
              <TextInput type="number" min="0" step="0.01" value={draft.overtimeAmount} onChange={(e) => set('overtimeAmount', e.target.value)} placeholder="0" />
            </PField>
          </div>
          {(draft.earnings || []).length > 0 && (
            <div className="pay-selected-list" style={{ marginTop: 12 }}>
              {draft.earnings.map((row) => (
                <div className="pay-selected-row" key={row.id} style={{ gridTemplateColumns: 'minmax(0,1fr) 150px 32px' }}>
                  <TextInput
                    value={row.description}
                    onChange={(e) => updateRow('earnings', row.id, { description: e.target.value })}
                    placeholder="Earning description"
                    aria-label="Earning description"
                  />
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={row.amount}
                    onChange={(e) => updateRow('earnings', row.id, { amount: e.target.value })}
                    placeholder="0"
                    aria-label="Earning amount"
                  />
                  <button type="button" className="set-iconbtn is-danger" onClick={() => removeRow('earnings', row.id)} aria-label="Remove earning">×</button>
                </div>
              ))}
            </div>
          )}
          <div style={{ marginTop: 12 }}>
            <button type="button" className="set-btn is-soft is-sm" onClick={() => addRow('earnings')}>+ Add earning</button>
          </div>
        </PaySection>

        <PaySection title="Deductions">
          {(draft.deductions || []).length > 0 && (
            <div className="pay-selected-list">
              {draft.deductions.map((row) => (
                <div className="pay-selected-row" key={row.id} style={{ gridTemplateColumns: 'minmax(0,1fr) 150px 32px' }}>
                  <TextInput
                    value={row.description}
                    onChange={(e) => updateRow('deductions', row.id, { description: e.target.value })}
                    placeholder="What is it for, e.g. Travel / advance recovery"
                    aria-label="Deduction description"
                  />
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={row.amount}
                    onChange={(e) => updateRow('deductions', row.id, { amount: e.target.value })}
                    placeholder="0"
                    aria-label="Deduction amount"
                  />
                  <button type="button" className="set-iconbtn is-danger" onClick={() => removeRow('deductions', row.id)} aria-label="Remove deduction">×</button>
                </div>
              ))}
            </div>
          )}
          <div style={{ marginTop: 12 }}>
            <button type="button" className="set-btn is-soft is-sm" onClick={() => addRow('deductions')}>+ Add deduction</button>
          </div>
        </PaySection>

        <FormActions
          onCancel={onCancel}
          onSubmit={save}
          saving={saving}
          submitLabel="Record Payment"
          summary={
            <span>
              Gross: <strong>{formatMoney(totals.gross)}</strong> · Deductions:{' '}
              <strong>{formatMoney(totals.totalDeductions)}</strong> · Net Salary Payable:{' '}
              <strong>{formatMoney(totals.net)}</strong>
            </span>
          }
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Salary Advance                                                     */
/* ------------------------------------------------------------------ */

export function SalaryAdvanceForm({ record, employees = [], onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    employee: record?.employee || '',
    advanceDate: record?.advanceDate || DEFAULT_DATE,
    amount: record?.amount ?? '',
    status: record?.status || 'Disbursed (Skip Approval & Disburse Now)',
    type: record?.type || 'Salary advance',
    recoveryType: record?.recoveryType || 'Full Recovery (Single Deduction)',
    reason: record?.reason || '',
    paymentMode: record?.paymentMode || 'Cash',
    referenceNumber: record?.referenceNumber || '',
    showAllEmployees: !!record?.showAllEmployees,
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const options = employeeOptionList(employees, { includeInactive: draft.showAllEmployees })
  const save = async () => {
    const next = validateRequired(draft, ['employee', 'advanceDate', 'amount', 'status', 'paymentMode'])
    if (draft.advanceDate && !isValidDdMmYyyy(draft.advanceDate)) next.advanceDate = 'Enter date as DD-MM-YYYY.'
    if (!next.amount && !(num(draft.amount) > 0)) next.amount = 'Amount must be greater than 0.'
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required advance fields')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, amount: num(draft.amount) }, record?.id)
      toast?.(record ? 'Salary advance updated' : draft.status.startsWith('Disbursed') ? 'Salary advance disbursed' : 'Salary advance request created')
    } catch (err) {
      toast?.(err?.message || 'Could not save salary advance')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Salary Advance' : 'New Salary Advance'}
        subtitle="Issue a salary advance and choose the recovery method."
        number={record?.advanceNumber || (draft.advanceNumber ? `Advance # ${draft.advanceNumber}` : undefined)}
        backLabel="Back to List"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-pref-row" style={{ marginBottom: 14 }}>
            <span>
              <span className="pay-pref-title">Show All Employees</span>
              <span className="pay-muted pay-small"> · Include inactive employees in the employee dropdown</span>
            </span>
            <Toggle checked={!!draft.showAllEmployees} onChange={(v) => set('showAllEmployees', v)} label="Show All Employees" />
          </div>
          <div className="pay-grid pay-grid-3">
            <PField label="Employee" required error={errors.employee}>
              <SearchSelect
                value={draft.employee}
                onChange={(v) => set('employee', v)}
                options={options}
                placeholder="Select employee"
                ariaLabel="Employee"
              />
            </PField>
            <PField label="Advance Date" required error={errors.advanceDate} hint="DD-MM-YYYY">
              <TextInput value={draft.advanceDate} onChange={(e) => set('advanceDate', e.target.value)} placeholder="09-12-2026" />
            </PField>
            <PField label="Amount" required error={errors.amount} hint="Advance amount in rupees">
              <TextInput type="number" min="0" step="0.01" value={draft.amount} onChange={(e) => set('amount', e.target.value)} placeholder="e.g. 10000" />
            </PField>
            <PField label="Status" required error={errors.status}>
              <SelectInput value={draft.status} onChange={(e) => set('status', e.target.value)} options={ADVANCE_STATUSES} />
            </PField>
            <PField label="Type">
              <SelectInput value={draft.type} onChange={(e) => set('type', e.target.value)} options={ADVANCE_TYPES} />
            </PField>
            <PField label="Recovery Type">
              <SelectInput value={draft.recoveryType} onChange={(e) => set('recoveryType', e.target.value)} options={RECOVERY_TYPES} />
            </PField>
            <div className="pay-span-3">
              <PField label="Reason">
                <TextArea rows={2} value={draft.reason} onChange={(e) => set('reason', e.target.value)} placeholder="Brief explanation for the salary advance" />
              </PField>
            </div>
          </div>
        </PaySection>

        <PaySection title="Payment Details" subtitle={errors.paymentMode || 'Select the payment mode used to disburse the advance.'}>
          <p className="set-label">Select Payment Mode <em>*</em></p>
          <div className="pay-mode-cards">
            {PAYMENT_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                className={`pay-mode-card${draft.paymentMode === mode ? ' is-selected' : ''}`}
                onClick={() => set('paymentMode', mode)}
                aria-pressed={draft.paymentMode === mode}
              >
                <span className="pay-mode-dot" />
                {mode}
              </button>
            ))}
          </div>
          {errors.paymentMode && <span className="set-hint is-error">{errors.paymentMode}</span>}
          <div style={{ marginTop: 14 }}>
            <PField label="Reference / Transaction Number" hint="UTR, Cheque No. or Transaction ID (optional)">
              <TextInput value={draft.referenceNumber} onChange={(e) => set('referenceNumber', e.target.value)} placeholder="Reference or transaction number" />
            </PField>
          </div>
        </PaySection>

        <FormActions
          onCancel={onCancel}
          onSubmit={save}
          saving={saving}
          submitLabel={draft.status.startsWith('Disbursed') ? 'Create & Disburse Now' : 'Create Request'}
          summary={`${formatMoney(draft.amount)} · ${draft.paymentMode} · ${draft.status}`}
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Earnings Details                                                   */
/* ------------------------------------------------------------------ */

export function EarningsForm({ record, employees = [], onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    employee: record?.employee || '',
    earningsType: record?.earningsType || 'Percentage',
    earningsRate: record?.earningsRate ?? '',
    baseAmount: record?.baseAmount ?? '',
    earningsDate: record?.earningsDate || DEFAULT_DATE,
    description: record?.description || '',
    notes: record?.notes || '',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const calculated = useMemo(() => {
    if (draft.earningsType === 'Fixed Amount') return round2(num(draft.earningsRate))
    return round2((num(draft.baseAmount) * num(draft.earningsRate)) / 100)
  }, [draft.baseAmount, draft.earningsRate, draft.earningsType])

  const save = async () => {
    const next = validateRequired(draft, ['employee', 'earningsType', 'earningsRate', 'baseAmount', 'earningsDate'])
    if (draft.earningsDate && !isValidDdMmYyyy(draft.earningsDate)) next.earningsDate = 'Enter date as DD-MM-YYYY.'
    if (!next.earningsRate && num(draft.earningsRate) < 0) next.earningsRate = 'Rate cannot be negative.'
    if (!next.baseAmount && num(draft.baseAmount) < 0) next.baseAmount = 'Base amount cannot be negative.'
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required earnings fields')
      return
    }
    setSaving(true)
    try {
      await onSave(
        {
          ...draft,
          earningsRate: num(draft.earningsRate),
          baseAmount: num(draft.baseAmount),
          calculatedEarnings: calculated,
        },
        record?.id,
      )
      toast?.(record ? 'Earnings updated' : 'Earnings saved')
    } catch (err) {
      toast?.(err?.message || 'Could not save earnings')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Earnings Details' : 'Earnings Details'}
        subtitle="Calculate incentive or commission earnings on a revenue/sales base."
        backLabel="Back to Earnings"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-3">
            <PField label="Employee" required error={errors.employee}>
              <SearchSelect
                value={draft.employee}
                onChange={(v) => set('employee', v)}
                options={employeeOptionList(employees, { includeInactive: true })}
                placeholder="Search and select employee"
                ariaLabel="Employee"
              />
            </PField>
            <PField label="Earnings Type" required error={errors.earningsType}>
              <SelectInput value={draft.earningsType} onChange={(e) => set('earningsType', e.target.value)} options={EARNINGS_TYPES} />
            </PField>
            <PField label="Earnings Rate (%)" required error={errors.earningsRate}>
              <TextInput type="number" min="0" step="0.01" value={draft.earningsRate} onChange={(e) => set('earningsRate', e.target.value)} placeholder="e.g. 10" />
            </PField>
            <PField label="Base Amount (Revenue/Sales)" required error={errors.baseAmount}>
              <TextInput type="number" min="0" step="0.01" value={draft.baseAmount} onChange={(e) => set('baseAmount', e.target.value)} placeholder="e.g. 20000" />
            </PField>
            <PField label="Calculated Earnings">
              <TextInput value={formatMoney(calculated)} readOnly aria-label="Calculated Earnings" />
            </PField>
            <PField label="Earnings Date" required error={errors.earningsDate} hint="DD-MM-YYYY">
              <TextInput value={draft.earningsDate} onChange={(e) => set('earningsDate', e.target.value)} placeholder="09-12-2026" />
            </PField>
            <div className="pay-span-3">
              <PField label="Description">
                <TextInput value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="e.g. Earnings for Invoice #INV-001" />
              </PField>
            </div>
            <div className="pay-span-3">
              <PField label="Notes">
                <TextArea rows={3} value={draft.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Additional notes..." />
              </PField>
            </div>
          </div>
          <FormActions
            onCancel={onCancel}
            onSubmit={save}
            saving={saving}
            submitLabel="Save Earnings"
            summary={`Calculated Earnings: ${formatMoney(calculated)}`}
          />
        </PaySection>
      </div>
    </div>
  )
}

export function salaryPaymentEmployeeLabel(employees, id) {
  const emp = findEmployee(employees, id)
  return emp ? employeeName(emp) : id
}
