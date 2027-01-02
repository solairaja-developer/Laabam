import { useMemo, useState } from 'react'
import { Checkbox, SelectInput, TextArea, TextInput } from '../settings/ui.jsx'
import { PField, SearchSelect, SuggestInput } from '../purchase/purchaseUi.jsx'
import {
  COUNTRY_CODES,
  DEFAULT_DATE,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  EXPENSE_ACCOUNTS,
  GENDER_OPTIONS,
  PAYABLE_ACCOUNTS,
  PROMOTION_STATUSES,
  SALARY_MODES,
  SALARY_STRUCTURE_OPTIONS,
  calculateSalaryBreakdown,
  employeeName,
  findEmployee,
  formatMoney,
  isValidDdMmYyyy,
  nextCode,
  num,
  round2,
  validateRequired,
} from './payrollData.js'
import { FormActions, PayFormHeader, PaySection, PayModal } from './payrollUi.jsx'

const WORK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function ErrorSummary({ errors }) {
  const list = Object.values(errors || {}).filter(Boolean)
  if (!list.length) return null
  return (
    <div className="set-banner is-danger pay-error-summary" role="alert">
      <strong>Please fix the following:</strong> {list[0]}
      {list.length > 1 ? ` (+${list.length - 1} more)` : ''}
    </div>
  )
}

function useRecordDraft(defaults, record, mapIn) {
  const [draft, setDraft] = useState(() => {
    const base = typeof defaults === 'function' ? defaults() : defaults
    const r = typeof record === 'function' ? record() : record
    if (!r) return base
    return { ...base, ...r, ...(mapIn ? mapIn(r, base) : {}) }
  })
  const [errors, setErrors] = useState({})
  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  return { draft, setDraft, setField, errors, setErrors }
}

/* ------------------------------------------------------------------ */
/* Quick-add modals used by Employee form                             */
/* ------------------------------------------------------------------ */

export function QuickDepartmentModal({ open, onClose, onCreate }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!name.trim()) {
      setError('Department Name is required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onCreate({ name: name.trim(), description: description.trim() })
      setName('')
      setDescription('')
      onClose()
    } catch (err) {
      setError(err?.message || 'Could not create department.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <PayModal
      open={open}
      onClose={onClose}
      title="Add New Department"
      size="sm"
      onSave={save}
      saveLabel="Create Department"
      saving={saving}
    >
      <div className="pay-modal-form">
        <PField label="Department Name" required error={error && !name.trim() ? error : ''}>
          <TextInput
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            placeholder="e.g. Sales, Accounts"
            aria-label="Department Name"
          />
        </PField>
        <PField label="Description">
          <TextArea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional department description"
            aria-label="Description"
          />
        </PField>
        {error && name.trim() && <span className="set-hint is-error">{error}</span>}
      </div>
    </PayModal>
  )
}

export function QuickDesignationModal({ open, onClose, onCreate, department = '' }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!name.trim()) {
      setError('Designation Name is required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onCreate({ name: name.trim(), description: description.trim(), department: department || 'General' })
      setName('')
      setDescription('')
      onClose()
    } catch (err) {
      setError(err?.message || 'Could not create designation.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <PayModal
      open={open}
      onClose={onClose}
      title="Add New Designation"
      size="sm"
      onSave={save}
      saveLabel="Create Designation"
      saving={saving}
    >
      <div className="pay-modal-form">
        <PField label="Designation Name" required error={error && !name.trim() ? error : ''}>
          <TextInput
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            placeholder="e.g. Store Manager, Cashier"
            aria-label="Designation Name"
          />
        </PField>
        <PField label="Description">
          <TextArea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional role description"
            aria-label="Description"
          />
        </PField>
        {error && name.trim() && <span className="set-hint is-error">{error}</span>}
      </div>
    </PayModal>
  )
}

/* ------------------------------------------------------------------ */
/* Employee form                                                      */
/* ------------------------------------------------------------------ */

export function emptyEmployee(records = []) {
  return {
    firstName: '',
    middleName: '',
    lastName: '',
    employeeCode: nextCode(records, 'employeeCode', 'EMP', 4),
    email: '',
    phoneCountryCode: '+91',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    dateOfJoining: DEFAULT_DATE,
    department: '',
    designation: '',
    employmentType: 'Full-Time',
    status: 'Active',
    panNumber: '',
    uanNumber: '',
    esiNumber: '',
    epfApplicable: false,
    pfAccountNumber: '',
    esiApplicable: false,
    esiDispensary: '',
    salaryMode: 'Fixed/Custom',
    salaryStructure: SALARY_STRUCTURE_OPTIONS[0],
    ctcMode: 'Annual',
    ctc: '',
    effectiveFrom: DEFAULT_DATE,
    salaryExpenseAccount: EXPENSE_ACCOUNTS[0],
    salaryPayableAccount: PAYABLE_ACCOUNTS[0],
  }
}

export function EmployeeForm({
  record,
  employees = [],
  departments = [],
  designations = [],
  structures = [],
  onSave,
  onCancel,
  onQuickCreate,
  toast,
}) {
  const { draft, setField, errors, setErrors } = useRecordDraft(
    () => emptyEmployee(employees),
    record,
    (r, base) => ({
      employeeCode: r.employeeCode || base.employeeCode,
      phoneCountryCode: r.phoneCountryCode || '+91',
      dateOfJoining: r.dateOfJoining || DEFAULT_DATE,
      effectiveFrom: r.effectiveFrom || DEFAULT_DATE,
      status: r.status || 'Active',
      employmentType: r.employmentType || 'Full-Time',
      salaryMode: r.salaryMode || 'Fixed/Custom',
      ctcMode: r.ctcMode || 'Annual',
      salaryStructure: r.salaryStructure || base.salaryStructure,
      salaryExpenseAccount: r.salaryExpenseAccount || EXPENSE_ACCOUNTS[0],
      salaryPayableAccount: r.salaryPayableAccount || PAYABLE_ACCOUNTS[0],
    }),
  )
  const [saving, setSaving] = useState(false)
  const [deptModal, setDeptModal] = useState(false)
  const [desigModal, setDesigModal] = useState(false)

  const departmentOptions = useMemo(() => {
    const list = departments.map((d) => d.name).filter(Boolean)
    if (draft.department && !list.includes(draft.department)) list.push(draft.department)
    return list
  }, [departments, draft.department])
  const designationOptions = useMemo(() => {
    const list = designations.map((d) => d.name).filter(Boolean)
    if (draft.designation && !list.includes(draft.designation)) list.push(draft.designation)
    return list
  }, [designations, draft.designation])
  const structureOptions = useMemo(() => {
    const list = structures.map((s) => s.name).filter(Boolean)
    for (const s of SALARY_STRUCTURE_OPTIONS) if (!list.includes(s)) list.push(s)
    return list
  }, [structures])

  const breakdown = useMemo(
    () => calculateSalaryBreakdown(draft.ctc, draft.ctcMode),
    [draft.ctc, draft.ctcMode],
  )

  const validate = () => {
    const required = [
      'firstName',
      'lastName',
      'employeeCode',
      'dateOfJoining',
      'department',
      'designation',
      'employmentType',
      'status',
      'salaryMode',
      'ctc',
      'effectiveFrom',
      'salaryExpenseAccount',
      'salaryPayableAccount',
    ]
    const next = validateRequired(draft, required)
    if (draft.dateOfJoining && !isValidDdMmYyyy(draft.dateOfJoining)) next.dateOfJoining = 'Enter date as DD-MM-YYYY.'
    if (draft.effectiveFrom && !isValidDdMmYyyy(draft.effectiveFrom)) next.effectiveFrom = 'Enter date as DD-MM-YYYY.'
    if (draft.dateOfBirth && !isValidDdMmYyyy(draft.dateOfBirth)) next.dateOfBirth = 'Enter date as DD-MM-YYYY.'
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) next.email = 'Enter a valid email.'
    if (draft.phoneNumber && !/^\d{7,15}$/.test(draft.phoneNumber.replace(/\D/g, ''))) next.phoneNumber = 'Enter a valid mobile number.'
    if (draft.panNumber && !/^[A-Z]{5}\d{4}[A-Z]$/i.test(draft.panNumber.trim())) next.panNumber = 'PAN must be 10 characters (e.g. ABCDE1234F).'
    if (draft.uanNumber && !/^\d{12}$/.test(draft.uanNumber.trim())) next.uanNumber = 'UAN must be exactly 12 digits.'
    if (!next.ctc && !(num(draft.ctc) > 0)) next.ctc = 'CTC must be greater than 0.'
    return next
  }

  const save = async () => {
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required fields correctly')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...draft,
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        employeeCode: draft.employeeCode.trim(),
        email: draft.email.trim(),
        phone: draft.phoneNumber?.trim() || '',
        ctc: num(draft.ctc),
        ctcMode: draft.ctcMode,
      }
      await onSave(payload, record?.id)
      toast?.(record ? 'Employee updated' : 'Employee saved')
    } catch (err) {
      if (err?.errors && typeof err.errors === 'object') setErrors(err.errors)
      toast?.(err?.message || 'Could not save employee')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Employee' : 'Add Employee'}
        subtitle="Create and maintain employee master details, statutory information, salary setup and ledger mapping."
        number={draft.employeeCode ? `Employee # ${draft.employeeCode}` : undefined}
        backLabel="Back to Employees"
        onBack={onCancel}
      />
      <ErrorSummary errors={errors} />
      <div className="pay-form-stack">
        <PaySection title="1. Personal Information" subtitle="Basic identity and contact details of the employee.">
          <div className="pay-grid pay-grid-3">
            <PField label="First Name" required error={errors.firstName}>
              <TextInput value={draft.firstName} onChange={(e) => setField('firstName', e.target.value)} placeholder="e.g. Suresh" />
            </PField>
            <PField label="Middle Name">
              <TextInput value={draft.middleName} onChange={(e) => setField('middleName', e.target.value)} placeholder="Optional middle name" />
            </PField>
            <PField label="Last Name" required error={errors.lastName}>
              <TextInput value={draft.lastName} onChange={(e) => setField('lastName', e.target.value)} placeholder="e.g. Kumar" />
            </PField>
            <PField label="Employee Code" required error={errors.employeeCode} hint="Auto-generated or custom employee ID (e.g. EMP-0001).">
              <TextInput value={draft.employeeCode} onChange={(e) => setField('employeeCode', e.target.value)} placeholder="EMP-0001" />
            </PField>
            <PField label="Email" error={errors.email}>
              <TextInput type="email" value={draft.email} onChange={(e) => setField('email', e.target.value)} placeholder="name@company.com" />
            </PField>
            <PField label="Phone" error={errors.phoneNumber}>
              <div className="pay-field-row">
                <SelectInput
                  value={draft.phoneCountryCode}
                  onChange={(e) => setField('phoneCountryCode', e.target.value)}
                  options={COUNTRY_CODES}
                  aria-label="Country code"
                />
                <TextInput
                  value={draft.phoneNumber}
                  onChange={(e) => setField('phoneNumber', e.target.value)}
                  placeholder="9876543210"
                  aria-label="Phone number"
                />
              </div>
            </PField>
            <PField label="Date of Birth" error={errors.dateOfBirth} hint="DD-MM-YYYY">
              <TextInput value={draft.dateOfBirth} onChange={(e) => setField('dateOfBirth', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <PField label="Gender">
              <SelectInput
                value={draft.gender}
                onChange={(e) => setField('gender', e.target.value)}
                placeholder="Select gender"
                options={GENDER_OPTIONS}
              />
            </PField>
          </div>
        </PaySection>

        <PaySection title="2. Employment Details" subtitle="Joining, department, designation and employment status.">
          <div className="pay-grid pay-grid-3">
            <PField label="Date of Joining" required error={errors.dateOfJoining} hint="DD-MM-YYYY">
              <TextInput value={draft.dateOfJoining} onChange={(e) => setField('dateOfJoining', e.target.value)} placeholder="09-12-2026" />
            </PField>
            <PField label="Department" required error={errors.department}>
              <div className="pay-field-row">
                <SearchSelect
                  value={draft.department}
                  onChange={(v) => setField('department', v)}
                  options={departmentOptions}
                  placeholder="Select department"
                  ariaLabel="Department"
                />
                <button type="button" className="set-btn is-soft is-sm" onClick={() => setDeptModal(true)}>
                  + Add New Department
                </button>
              </div>
            </PField>
            <PField label="Designation" required error={errors.designation}>
              <div className="pay-field-row">
                <SearchSelect
                  value={draft.designation}
                  onChange={(v) => setField('designation', v)}
                  options={designationOptions}
                  placeholder="Select designation"
                  ariaLabel="Designation"
                />
                <button type="button" className="set-btn is-soft is-sm" onClick={() => setDesigModal(true)}>
                  + Add New Designation
                </button>
              </div>
            </PField>
            <PField label="Employment Type" required error={errors.employmentType}>
              <SelectInput
                value={draft.employmentType}
                onChange={(e) => setField('employmentType', e.target.value)}
                options={EMPLOYMENT_TYPES}
              />
            </PField>
            <PField label="Status" required error={errors.status}>
              <SelectInput
                value={draft.status}
                onChange={(e) => setField('status', e.target.value)}
                options={EMPLOYEE_STATUSES}
              />
            </PField>
          </div>
        </PaySection>

        <PaySection title="3. Statutory Information" subtitle="Tax and social security registration details.">
          <div className="pay-grid pay-grid-3">
            <PField label="PAN Number" error={errors.panNumber} hint="10-character PAN (e.g. ABCDE1234F)">
              <TextInput value={draft.panNumber} onChange={(e) => setField('panNumber', e.target.value.toUpperCase())} maxLength={10} placeholder="ABCDE1234F" />
            </PField>
            <PField label="UAN Number" error={errors.uanNumber} hint="12-digit EPF Universal Account Number">
              <TextInput value={draft.uanNumber} onChange={(e) => setField('uanNumber', e.target.value.replace(/\D/g, ''))} maxLength={12} placeholder="100000000000" />
            </PField>
            <PField label="ESI Number">
              <TextInput value={draft.esiNumber} onChange={(e) => setField('esiNumber', e.target.value)} placeholder="ESI registration number" />
            </PField>
            <div className="pay-span-3 pay-grid pay-grid-2">
              <div>
                <Checkbox
                  checked={!!draft.epfApplicable}
                  onChange={(v) => setField('epfApplicable', v)}
                  label="EPF Applicable"
                />
                {draft.epfApplicable && (
                  <PField label="PF Account Number" className="pay-modal-note">
                    <TextInput value={draft.pfAccountNumber} onChange={(e) => setField('pfAccountNumber', e.target.value)} placeholder="PF account number" />
                  </PField>
                )}
              </div>
              <div>
                <Checkbox
                  checked={!!draft.esiApplicable}
                  onChange={(v) => setField('esiApplicable', v)}
                  label="ESI Applicable"
                />
                {draft.esiApplicable && (
                  <PField label="ESI Dispensary / Local Office" className="pay-modal-note">
                    <TextInput value={draft.esiDispensary} onChange={(e) => setField('esiDispensary', e.target.value)} placeholder="Dispensary / local office details" />
                  </PField>
                )}
              </div>
            </div>
          </div>
        </PaySection>

        <PaySection title="4. Salary & Payroll Settings" subtitle="Choose the salary calculation mode and enter CTC details.">
          <div className="pay-grid pay-grid-3">
            <PField label="Salary Mode / Type" required error={errors.salaryMode}>
              <SelectInput
                value={draft.salaryMode}
                onChange={(e) => setField('salaryMode', e.target.value)}
                options={SALARY_MODES}
              />
            </PField>
            <PField label="Salary Structure" hint="Predefined salary template.">
              <SelectInput
                value={draft.salaryStructure}
                onChange={(e) => setField('salaryStructure', e.target.value)}
                options={structureOptions}
                disabled={draft.salaryMode !== 'Use Salary Structure'}
              />
            </PField>
            <PField label={draft.ctcMode === 'Monthly' ? 'Monthly CTC' : 'Annual CTC'} required error={errors.ctc}>
              <div className="pay-inline-row">
                <div className="pay-inline-grow">
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.ctc}
                    onChange={(e) => setField('ctc', e.target.value)}
                    placeholder={draft.ctcMode === 'Monthly' ? 'e.g. 50000' : 'e.g. 600000'}
                    aria-label={draft.ctcMode === 'Monthly' ? 'Monthly CTC' : 'Annual CTC'}
                  />
                </div>
                <div className="pay-radio-toggle" role="group" aria-label="CTC Input Mode">
                  {['Monthly', 'Annual'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={draft.ctcMode === mode ? 'is-active' : ''}
                      onClick={() => setField('ctcMode', mode)}
                    >
                      {mode} CTC
                    </button>
                  ))}
                </div>
              </div>
            </PField>
            <PField label="Effective From" required error={errors.effectiveFrom} hint="DD-MM-YYYY">
              <TextInput value={draft.effectiveFrom} onChange={(e) => setField('effectiveFrom', e.target.value)} placeholder="09-12-2026" />
            </PField>
            <div className="pay-span-3">
              <p className="set-label">Live Salary Breakdown Preview</p>
              <div className="pay-breakdown">
                <div className="pay-breakdown-row is-heading"><span>Earnings</span><span>Monthly</span></div>
                <div className="pay-breakdown-row"><span>Basic</span><span>{formatMoney(breakdown.basic)}</span></div>
                <div className="pay-breakdown-row"><span>HRA</span><span>{formatMoney(breakdown.hra)}</span></div>
                <div className="pay-breakdown-row"><span>Allowances</span><span>{formatMoney(breakdown.allowances)}</span></div>
                <div className="pay-breakdown-row is-heading"><span>Deductions</span><span>Monthly</span></div>
                <div className="pay-breakdown-row is-negative"><span>PF</span><span>{formatMoney(breakdown.pf)}</span></div>
                <div className="pay-breakdown-row is-negative"><span>PT</span><span>{formatMoney(breakdown.pt)}</span></div>
                <div className="pay-breakdown-row is-negative"><span>ESI</span><span>{formatMoney(breakdown.esi)}</span></div>
                <div className="pay-breakdown-row is-heading"><span>Employer Contributions</span><span>Monthly</span></div>
                <div className="pay-breakdown-row"><span>Employer PF + ESI</span><span>{formatMoney(breakdown.employerTotal)}</span></div>
                <div className="pay-breakdown-row is-total is-positive"><span>Monthly Net Pay</span><span>{formatMoney(breakdown.net)}</span></div>
                <div className="pay-breakdown-row is-total"><span>Annual CTC</span><span>{formatMoney(breakdown.annual)}</span></div>
              </div>
            </div>
          </div>
        </PaySection>

        <PaySection title="5. Ledger / Accounting Mapping" subtitle="Link salary expenses and payable liabilities to ledger accounts.">
          <div className="pay-grid pay-grid-2">
            <PField label="Salary Expense Account" required error={errors.salaryExpenseAccount}>
              <SelectInput
                value={draft.salaryExpenseAccount}
                onChange={(e) => setField('salaryExpenseAccount', e.target.value)}
                options={EXPENSE_ACCOUNTS}
                placeholder="Select expense account"
              />
            </PField>
            <PField label="Salary Payable Account" required error={errors.salaryPayableAccount}>
              <SelectInput
                value={draft.salaryPayableAccount}
                onChange={(e) => setField('salaryPayableAccount', e.target.value)}
                options={PAYABLE_ACCOUNTS}
                placeholder="Select payable account"
              />
            </PField>
          </div>
        </PaySection>

        <FormActions
          onCancel={onCancel}
          onSubmit={save}
          saving={saving}
          submitLabel="Save Employee"
          summary={`${employeeName(draft) || 'New Employee'}${draft.employeeCode ? ` · ${draft.employeeCode}` : ''} · Net ${formatMoney(breakdown.net)}/month`}
        />
      </div>

      <QuickDepartmentModal
        open={deptModal}
        onClose={() => setDeptModal(false)}
        onCreate={async (payload) => {
          const created = await onQuickCreate('department', payload)
          setField('department', payload.name)
          toast?.(`Department "${payload.name}" created`)
          return created
        }}
      />
      <QuickDesignationModal
        open={desigModal}
        onClose={() => setDesigModal(false)}
        department={draft.department}
        onCreate={async (payload) => {
          await onQuickCreate('designation', payload)
          setField('designation', payload.name)
          toast?.(`Designation "${payload.name}" created`)
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Department & Designation forms                                     */
/* ------------------------------------------------------------------ */

export function DepartmentForm({ record, departments = [], onSave, onCancel, toast }) {
  const { draft, setField, errors, setErrors } = useRecordDraft(
    { name: '', parentDepartment: '', isGroupDepartment: false, disabled: false, description: '' },
    record,
    (r) => ({ parentDepartment: r.parentDepartment || '', isGroupDepartment: !!r.isGroupDepartment, disabled: !!r.disabled }),
  )
  const [saving, setSaving] = useState(false)

  const parentOptions = useMemo(
    () => departments.filter((d) => !record || String(d.id) !== String(record.id)),
    [departments, record],
  )

  const save = async () => {
    const next = validateRequired(draft, ['name'])
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Department Name is required')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, name: draft.name.trim() }, record?.id)
      toast?.(record ? 'Department updated' : 'Department created')
    } catch (err) {
      toast?.(err?.message || 'Could not save department')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Department' : 'Add Department'}
        subtitle="Create a top-level or sub-department for your organisation structure."
        backLabel="Back to Departments"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-2">
            <PField label="Department Name" required error={errors.name}>
              <TextInput value={draft.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Sales, Accounts, HR" />
            </PField>
            <PField label="Parent Department" hint="Leave as None for a root department.">
              <SelectInput
                value={draft.parentDepartment}
                onChange={(e) => setField('parentDepartment', e.target.value)}
                placeholder="None (Root Department)"
                options={parentOptions
                  .filter((d) => !d.disabled)
                  .map((d) => ({ value: d.name, label: d.name }))}
              />
            </PField>
            <div>
              <Checkbox
                checked={!!draft.isGroupDepartment}
                onChange={(v) => setField('isGroupDepartment', v)}
                label="Is Group Department"
                hint="Acts as a parent container for sub-departments."
              />
            </div>
            <div>
              <Checkbox
                checked={!!draft.disabled}
                onChange={(v) => setField('disabled', v)}
                label="Disabled"
                hint="Mark the department as inactive/disabled."
              />
            </div>
            <div className="pay-span-2">
              <PField label="Description">
                <TextArea rows={3} value={draft.description || ''} onChange={(e) => setField('description', e.target.value)} placeholder="Optional description" />
              </PField>
            </div>
          </div>
          <FormActions
            onCancel={onCancel}
            onSubmit={save}
            saving={saving}
            submitLabel={record ? 'Update Department' : 'Create Department'}
            cancelLabel="Cancel"
          />
        </PaySection>
      </div>
    </div>
  )
}

export function DesignationForm({ record, departments = [], designations = [], onSave, onCancel, toast }) {
  const { draft, setField, errors, setErrors } = useRecordDraft(
    { name: '', department: '', parentDesignation: '', description: '', disabled: false },
    record,
    (r) => ({ department: r.department || '', parentDesignation: r.parentDesignation || '', disabled: !!r.disabled }),
  )
  const [saving, setSaving] = useState(false)
  const parentOptions = useMemo(
    () => designations.filter((d) => !record || String(d.id) !== String(record.id)),
    [designations, record],
  )
  const save = async () => {
    const next = validateRequired(draft, ['name', 'department'])
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Designation Name and Department are required')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, name: draft.name.trim() }, record?.id)
      toast?.(record ? 'Designation updated' : 'Designation created')
    } catch (err) {
      toast?.(err?.message || 'Could not save designation')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Designation' : 'Create Designation'}
        subtitle="Define a job title or role and map it to a department."
        backLabel="Back to Designations"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-2">
            <PField label="Designation Name" required error={errors.name}>
              <TextInput value={draft.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Software Engineer, Manager" />
            </PField>
            <PField label="Department" required error={errors.department}>
              <SelectInput
                value={draft.department}
                onChange={(e) => setField('department', e.target.value)}
                placeholder="Select a department"
                options={departments.filter((d) => !d.disabled).map((d) => d.name)}
              />
            </PField>
            <PField label="Parent Designation" hint="Reporting / senior role, or none for top level.">
              <SelectInput
                value={draft.parentDesignation}
                onChange={(e) => setField('parentDesignation', e.target.value)}
                placeholder="None (Top Level)"
                options={parentOptions.map((d) => d.name)}
              />
            </PField>
            <PField label="Description">
              <TextArea rows={3} value={draft.description || ''} onChange={(e) => setField('description', e.target.value)} placeholder="Brief description of responsibilities" />
            </PField>
            <div className="pay-span-2">
              <Checkbox
                checked={!!draft.disabled}
                onChange={(v) => setField('disabled', v)}
                label="Disabled (Mark as inactive)"
              />
            </div>
          </div>
          <FormActions
            onCancel={onCancel}
            onSubmit={save}
            saving={saving}
            submitLabel={record ? 'Update Designation' : 'Create Designation'}
          />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Work Shift                                                         */
/* ------------------------------------------------------------------ */

export function emptyShift() {
  return {
    name: '',
    code: '',
    startTime: '9:00 AM',
    endTime: '5:00 PM',
    nightShift: false,
    unpaidBreakMinutes: 0,
    lateInGrace: 0,
    earlyOutGrace: 0,
    fullDayHours: 8,
    halfDayHours: 4,
    lateInCharge: 0,
    lateInInterval: 1,
    earlyInPay: 0,
    earlyInInterval: 60,
    earlyOutCharge: 0,
    earlyOutInterval: 1,
    lateOutPay: 0,
    lateOutInterval: 60,
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    colour: '#3b82f6',
    active: true,
    notes: '',
  }
}

export function WorkShiftForm({ record, onSave, onCancel, toast }) {
  const { draft, setField, errors, setErrors } = useRecordDraft(
    emptyShift,
    record,
    (r) => ({
      workingDays: Array.isArray(r.workingDays) && r.workingDays.length ? r.workingDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      active: r.active !== false,
      colour: r.colour || '#3b82f6',
      startTime: r.startTime || '9:00 AM',
      endTime: r.endTime || '5:00 PM',
    }),
  )
  const [saving, setSaving] = useState(false)
  const toggleDay = (day) => {
    setField(
      'workingDays',
      draft.workingDays.includes(day)
        ? draft.workingDays.filter((d) => d !== day)
        : [...draft.workingDays, day],
    )
  }
  const validate = () => {
    const next = validateRequired(draft, ['name', 'startTime', 'endTime'])
    const timeRx = /^\d{1,2}:\d{2}\s?(AM|PM)$/i
    if (draft.startTime && !timeRx.test(draft.startTime.trim())) next.startTime = 'Use format like 9:00 AM.'
    if (draft.endTime && !timeRx.test(draft.endTime.trim())) next.endTime = 'Use format like 5:00 PM.'
    if (num(draft.fullDayHours) <= 0) next.fullDayHours = 'Full-day hours must be greater than 0.'
    if (num(draft.halfDayHours) < 0) next.halfDayHours = 'Half-day hours cannot be negative.'
    return next
  }
  const save = async () => {
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill required shift fields')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, name: draft.name.trim() }, record?.id)
      toast?.(record ? 'Shift updated' : 'Shift created')
    } catch (err) {
      toast?.(err?.message || 'Could not save shift')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Work Shift' : 'Create a New Work Shift'}
        subtitle="Define shift timings, grace periods, overtime rules and working days."
        backLabel="Back to Work Shifts"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection title="Shift Timings">
          <div className="pay-grid pay-grid-4">
            <PField label="Shift Name" required error={errors.name}>
              <TextInput value={draft.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Morning, General, Night" />
            </PField>
            <PField label="Code">
              <TextInput value={draft.code} onChange={(e) => setField('code', e.target.value)} placeholder="e.g. SH-A" />
            </PField>
            <PField label="Start Time" required error={errors.startTime} hint="e.g. 9:00 AM">
              <TextInput value={draft.startTime} onChange={(e) => setField('startTime', e.target.value)} placeholder="9:00 AM" />
            </PField>
            <PField label="End Time" required error={errors.endTime} hint="e.g. 5:00 PM">
              <TextInput value={draft.endTime} onChange={(e) => setField('endTime', e.target.value)} placeholder="5:00 PM" />
            </PField>
            <div className="pay-span-4">
              <Checkbox
                checked={!!draft.nightShift}
                onChange={(v) => setField('nightShift', v)}
                label="Night shift — end time is on the next day (crosses midnight)"
              />
            </div>
            <PField label="Unpaid Break (minutes)">
              <TextInput type="number" min="0" value={draft.unpaidBreakMinutes} onChange={(e) => setField('unpaidBreakMinutes', e.target.value)} />
            </PField>
            <PField label="Late-in Grace (minutes)">
              <TextInput type="number" min="0" value={draft.lateInGrace} onChange={(e) => setField('lateInGrace', e.target.value)} />
            </PField>
            <PField label="Early-out Grace (minutes)">
              <TextInput type="number" min="0" value={draft.earlyOutGrace} onChange={(e) => setField('earlyOutGrace', e.target.value)} />
            </PField>
            <PField label="Full-day Hours" error={errors.fullDayHours} hint="Baseline hours for a full day.">
              <TextInput type="number" min="0" step="0.5" value={draft.fullDayHours} onChange={(e) => setField('fullDayHours', e.target.value)} />
            </PField>
            <PField label="Half-day Hours" error={errors.halfDayHours} hint="Hours below which attendance counts as half day.">
              <TextInput type="number" min="0" step="0.5" value={draft.halfDayHours} onChange={(e) => setField('halfDayHours', e.target.value)} />
            </PField>
          </div>
        </PaySection>

        <PaySection title="Charges and Pay by the Minute" subtitle="Configure minute-based penalties and overtime pay rules.">
          <div className="pay-grid pay-grid-2">
            <PField label="Late-in charge" hint="Penalty amount deducted on payslip (0 for none).">
              <div className="pay-inline-row">
                <div className="pay-inline-grow"><TextInput type="number" min="0" step="0.01" value={draft.lateInCharge} onChange={(e) => setField('lateInCharge', e.target.value)} aria-label="Late-in charge amount" /></div>
                <span className="pay-muted pay-small">every</span>
                <div style={{ width: 92 }}><TextInput type="number" min="1" value={draft.lateInInterval} onChange={(e) => setField('lateInInterval', e.target.value)} aria-label="Late-in interval minutes" /></div>
                <span className="pay-muted pay-small">minutes</span>
              </div>
            </PField>
            <PField label="Early-in pay" hint="Attendance Report only (0 for none).">
              <div className="pay-inline-row">
                <div className="pay-inline-grow"><TextInput type="number" min="0" step="0.01" value={draft.earlyInPay} onChange={(e) => setField('earlyInPay', e.target.value)} aria-label="Early-in pay amount" /></div>
                <span className="pay-muted pay-small">every</span>
                <div style={{ width: 92 }}><TextInput type="number" min="1" value={draft.earlyInInterval} onChange={(e) => setField('earlyInInterval', e.target.value)} aria-label="Early-in interval minutes" /></div>
                <span className="pay-muted pay-small">minutes</span>
              </div>
            </PField>
            <PField label="Early-out charge" hint="Attendance Report only (0 for none).">
              <div className="pay-inline-row">
                <div className="pay-inline-grow"><TextInput type="number" min="0" step="0.01" value={draft.earlyOutCharge} onChange={(e) => setField('earlyOutCharge', e.target.value)} aria-label="Early-out charge amount" /></div>
                <span className="pay-muted pay-small">every</span>
                <div style={{ width: 92 }}><TextInput type="number" min="1" value={draft.earlyOutInterval} onChange={(e) => setField('earlyOutInterval', e.target.value)} aria-label="Early-out interval minutes" /></div>
                <span className="pay-muted pay-small">minutes</span>
              </div>
            </PField>
            <PField label="Late-out / overtime pay" hint="Attendance Report only (0 for none).">
              <div className="pay-inline-row">
                <div className="pay-inline-grow"><TextInput type="number" min="0" step="0.01" value={draft.lateOutPay} onChange={(e) => setField('lateOutPay', e.target.value)} aria-label="Late-out overtime pay amount" /></div>
                <span className="pay-muted pay-small">every</span>
                <div style={{ width: 92 }}><TextInput type="number" min="1" value={draft.lateOutInterval} onChange={(e) => setField('lateOutInterval', e.target.value)} aria-label="Late-out interval minutes" /></div>
                <span className="pay-muted pay-small">minutes</span>
              </div>
            </PField>
          </div>
        </PaySection>

        <PaySection title="Working Days & Appearance">
          <div className="pay-grid pay-grid-2">
            <div className="pay-span-2">
              <p className="set-label">Working Days</p>
              <div className="pay-chip-toggle-row">
                {WORK_DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    className={`pay-day-toggle${draft.workingDays.includes(day) ? ' is-on' : ''}`}
                    aria-pressed={draft.workingDays.includes(day)}
                    onClick={() => toggleDay(day)}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
            <PField label="Colour" hint="Roster colour-coding (hex code).">
              <div className="pay-colour-row">
                <input
                  type="color"
                  className="pay-colour-swatch"
                  value={/^#[0-9a-f]{6}$/i.test(draft.colour) ? draft.colour : '#3b82f6'}
                  onChange={(e) => setField('colour', e.target.value)}
                  aria-label="Shift colour picker"
                />
                <TextInput value={draft.colour} onChange={(e) => setField('colour', e.target.value)} placeholder="#3b82f6" />
              </div>
            </PField>
            <div style={{ alignSelf: 'end' }}>
              <Checkbox checked={!!draft.active} onChange={(v) => setField('active', v)} label="Active (available for assignment)" />
            </div>
            <div className="pay-span-2">
              <PField label="Notes">
                <TextArea rows={3} value={draft.notes || ''} onChange={(e) => setField('notes', e.target.value)} placeholder="Optional shift rules or remarks" />
              </PField>
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Create Shift" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Shift request                                                      */
/* ------------------------------------------------------------------ */

export function ShiftRequestForm({ record, employees = [], shifts = [], onSave, onCancel, toast }) {
  const { draft, setField, errors, setErrors } = useRecordDraft(
    { employee: '', requestedShift: '', effectiveDate: DEFAULT_DATE, endDate: '', status: 'Pending', reason: '' },
    record,
    (r) => ({ status: r.status || 'Pending', effectiveDate: r.effectiveDate || DEFAULT_DATE }),
  )
  const [saving, setSaving] = useState(false)
  const save = async () => {
    const next = validateRequired(draft, ['employee', 'requestedShift', 'effectiveDate'])
    if (draft.effectiveDate && !isValidDdMmYyyy(draft.effectiveDate)) next.effectiveDate = 'Enter date as DD-MM-YYYY.'
    if (draft.endDate && !isValidDdMmYyyy(draft.endDate)) next.endDate = 'Enter date as DD-MM-YYYY.'
    if (draft.effectiveDate && draft.endDate && isValidDdMmYyyy(draft.effectiveDate) && isValidDdMmYyyy(draft.endDate)) {
      const a = draft.effectiveDate.split('-').reverse().join('')
      const b = draft.endDate.split('-').reverse().join('')
      if (b < a) next.endDate = 'End Date cannot be before Effective Date.'
    }
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill required shift request fields')
      return
    }
    setSaving(true)
    try {
      await onSave(draft, record?.id)
      toast?.(record ? 'Shift request updated' : 'Shift request submitted')
    } catch (err) {
      toast?.(err?.message || 'Could not save shift request')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Shift Request' : 'New Shift Request'}
        subtitle="Request a temporary or permanent shift change for an employee."
        backLabel="Back to Shift Requests"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-2">
            <PField label="Employee" required error={errors.employee}>
              <SearchSelect
                value={draft.employee}
                onChange={(v) => setField('employee', v)}
                options={employees.map((e) => ({ value: String(e.id), label: `${e.employeeCode || e.docNumber} - ${employeeName(e)}` }))}
                placeholder="Select employee"
                ariaLabel="Employee"
              />
            </PField>
            <PField label="Requested Shift" required error={errors.requestedShift}>
              <SearchSelect
                value={draft.requestedShift}
                onChange={(v) => setField('requestedShift', v)}
                options={shifts.map((s) => ({ value: s.name, label: s.name, sublabel: `${s.startTime || ''} – ${s.endTime || ''}${s.code ? ` · ${s.code}` : ''}` }))}
                placeholder="Select shift"
                ariaLabel="Requested Shift"
              />
            </PField>
            <PField label="Effective Date" required error={errors.effectiveDate} hint="DD-MM-YYYY">
              <TextInput value={draft.effectiveDate} onChange={(e) => setField('effectiveDate', e.target.value)} placeholder="09-12-2026" />
            </PField>
            <PField label="End Date" error={errors.endDate} hint="DD-MM-YYYY · leave blank for a permanent change.">
              <TextInput value={draft.endDate} onChange={(e) => setField('endDate', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <PField label="Status" required>
              <SelectInput
                value={draft.status}
                onChange={(e) => setField('status', e.target.value)}
                options={['Pending', 'Approved', 'Rejected', 'Cancelled']}
              />
            </PField>
            <div className="pay-span-2">
              <PField label="Reason">
                <TextArea rows={3} value={draft.reason || ''} onChange={(e) => setField('reason', e.target.value)} placeholder="Explain why the shift change is needed" />
              </PField>
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Submit Request" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Promotion & Transfer                                               */
/* ------------------------------------------------------------------ */

export function PromotionForm({ record, employees = [], designations = [], onSave, onCancel, toast }) {
  const { draft, setDraft, setField, errors, setErrors } = useRecordDraft(
    { employee: '', promotionDate: '', fromDesignation: '', toDesignation: '', fromSalary: '', toSalary: '', status: 'Pending', reason: '' },
    record,
  )
  const [saving, setSaving] = useState(false)
  const employeeOptions = employees.map((e) => ({ value: String(e.id), label: `${e.employeeCode || e.docNumber} - ${employeeName(e)}` }))
  const designationNames = designations.map((d) => d.name)

  const pickEmployee = (id) => {
    const emp = findEmployee(employees, id)
    setDraft((prev) => ({
      ...prev,
      employee: id,
      fromDesignation: emp?.designation || prev.fromDesignation,
      fromSalary: emp?.ctc ? String(round2(num(emp.ctc) / (String(emp.ctcMode).toLowerCase().startsWith('month') ? 1 : 12) * 12)) : prev.fromSalary,
    }))
  }

  const save = async () => {
    const next = validateRequired(draft, ['promotionDate', 'status'])
    if (draft.promotionDate && !isValidDdMmYyyy(draft.promotionDate)) next.promotionDate = 'Enter date as DD-MM-YYYY.'
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Promotion Date and Status are required')
      return
    }
    setSaving(true)
    try {
      await onSave(draft, record?.id)
      toast?.(record ? 'Promotion updated' : 'Promotion saved')
    } catch (err) {
      toast?.(err?.message || 'Could not save promotion')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Promotion' : 'Add Promotion'}
        subtitle="Record an employee promotion with designation and salary changes."
        backLabel="Back to Promotions"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-2">
            <PField label="Employee">
              <SearchSelect value={draft.employee} onChange={pickEmployee} options={employeeOptions} placeholder="Select Employee" ariaLabel="Employee" />
            </PField>
            <PField label="Promotion Date" required error={errors.promotionDate} hint="DD-MM-YYYY">
              <TextInput value={draft.promotionDate} onChange={(e) => setField('promotionDate', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <PField label="From Designation">
              <SuggestInput value={draft.fromDesignation} onChange={(v) => setField('fromDesignation', v)} suggestions={designationNames} placeholder="Select or type designation" ariaLabel="From Designation" />
            </PField>
            <PField label="To Designation">
              <SuggestInput value={draft.toDesignation} onChange={(v) => setField('toDesignation', v)} suggestions={designationNames} placeholder="Select or type designation" ariaLabel="To Designation" />
            </PField>
            <PField label="From Salary">
              <TextInput type="number" min="0" value={draft.fromSalary} onChange={(e) => setField('fromSalary', e.target.value)} placeholder="Current salary" />
            </PField>
            <PField label="To Salary">
              <TextInput type="number" min="0" value={draft.toSalary} onChange={(e) => setField('toSalary', e.target.value)} placeholder="New salary" />
            </PField>
            <PField label="Status" required error={errors.status}>
              <SelectInput value={draft.status} onChange={(e) => setField('status', e.target.value)} options={PROMOTION_STATUSES} />
            </PField>
            <PField label="Reason" className="pay-span-2">
              <TextArea rows={3} value={draft.reason || ''} onChange={(e) => setField('reason', e.target.value)} placeholder="Reason for promotion" />
            </PField>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Save Promotion" />
        </PaySection>
      </div>
    </div>
  )
}

export function TransferForm({ record, employees = [], onSave, onCancel, toast }) {
  const { draft, setDraft, setField, errors, setErrors } = useRecordDraft(
    { employee: '', transferDate: '', fromBranch: '', toBranch: '', fromLocation: '', toLocation: '', reason: '' },
    record,
  )
  const [saving, setSaving] = useState(false)
  const employeeOptions = employees.map((e) => ({ value: String(e.id), label: `${employeeName(e)} [${e.employeeCode || e.docNumber}]` }))

  const pickEmployee = (id) => {
    const emp = findEmployee(employees, id)
    setDraft((prev) => ({
      ...prev,
      employee: id,
      fromBranch: emp?.branch || prev.fromBranch || 'Head Office',
      fromLocation: emp?.location || prev.fromLocation || 'Head Office',
    }))
  }

  const save = async () => {
    const next = validateRequired(draft, ['transferDate', 'fromBranch', 'toBranch'])
    if (draft.transferDate && !isValidDdMmYyyy(draft.transferDate)) next.transferDate = 'Enter date as DD-MM-YYYY.'
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required transfer fields')
      return
    }
    setSaving(true)
    try {
      await onSave(draft, record?.id)
      toast?.(record ? 'Transfer updated' : 'Transfer saved')
    } catch (err) {
      toast?.(err?.message || 'Could not save transfer')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Transfer' : 'Add Transfer'}
        subtitle="Transfer an employee between branches or work locations."
        backLabel="Back to Transfers"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-2">
            <PField label="Employee">
              <SearchSelect value={draft.employee} onChange={pickEmployee} options={employeeOptions} placeholder="Select employee" ariaLabel="Employee" />
            </PField>
            <PField label="Transfer Date" required error={errors.transferDate} hint="DD-MM-YYYY">
              <TextInput value={draft.transferDate} onChange={(e) => setField('transferDate', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <PField label="From Branch" required error={errors.fromBranch}>
              <TextInput value={draft.fromBranch} onChange={(e) => setField('fromBranch', e.target.value)} placeholder="Current branch" />
            </PField>
            <PField label="To Branch" required error={errors.toBranch}>
              <TextInput value={draft.toBranch} onChange={(e) => setField('toBranch', e.target.value)} placeholder="New branch" />
            </PField>
            <PField label="From Location">
              <TextInput value={draft.fromLocation} onChange={(e) => setField('fromLocation', e.target.value)} placeholder="Current location" />
            </PField>
            <PField label="To Location">
              <TextInput value={draft.toLocation} onChange={(e) => setField('toLocation', e.target.value)} placeholder="New location" />
            </PField>
            <PField label="Reason" className="pay-span-2">
              <TextArea rows={3} value={draft.reason || ''} onChange={(e) => setField('reason', e.target.value)} placeholder="Reason for transfer" />
            </PField>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Save Transfer" />
        </PaySection>
      </div>
    </div>
  )
}
