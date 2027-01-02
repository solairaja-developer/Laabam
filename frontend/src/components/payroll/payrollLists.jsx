import { useMemo, useRef, useState } from 'react'
import { Modal, TextArea } from '../settings/ui.jsx'
import {
  CheckCircleIcon,
  DownloadIcon,
  FileTextIcon,
  IndianRupeeIcon,
  UploadIcon,
  UsersIcon,
  XIcon,
} from '../icons.jsx'
import {
  DEFAULT_DATE,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  EXPENSE_ACCOUNTS,
  PAYABLE_ACCOUNTS,
  calculateSalaryBreakdown,
  calculateStructurePreview,
  employeeName,
  findEmployee,
  formatMoney,
  formatMoneyPlain,
  num,
  parseCsvText,
  parseDate,
  round2,
} from './payrollData.js'
import { PayListPage, StatusPill } from './payrollUi.jsx'
import { exportCsv } from '../purchase/reportExport.js'

/* ------------------------------------------------------------------ */
/* Shared helpers                                                     */
/* ------------------------------------------------------------------ */

export function statusTone(status) {
  const s = String(status || '').toLowerCase()
  if (
    ['active', 'approved', 'paid', 'present', 'hired', 'completed', 'open', 'confirmed', 'disbursed'].some((v) =>
      s.includes(v),
    )
  ) {
    return 'success'
  }
  if (
    ['pending', 'draft', 'on hold', 'scheduled', 'half day', 'late in', 'rescheduled', 'save only'].some((v) =>
      s.includes(v),
    )
  ) {
    return 'warning'
  }
  if (
    ['rejected', 'terminated', 'absent', 'cancelled', 'inactive', 'expired', 'no show'].some((v) => s.includes(v))
  ) {
    return 'danger'
  }
  if (['on leave', 'leave'].some((v) => s.includes(v))) return 'info'
  return 'neutral'
}

function StatusCell({ value, fallback = '—' }) {
  if (!value) return <span className="pay-muted">{fallback}</span>
  return <StatusPill tone={statusTone(value)}>{value}</StatusPill>
}

function empCode(emp) {
  return emp?.employeeCode || emp?.docNumber || ''
}

function empName(employees, id, fallback = '—') {
  const emp = findEmployee(employees, id)
  if (emp) return employeeName(emp) || empCode(emp)
  return fallback
}

function empCodeFor(employees, id) {
  return empCode(findEmployee(employees, id))
}

function Flag({ on, labelOn = 'Yes', labelOff = 'No' }) {
  return (
    <span className={`pay-flag${on ? ' is-on' : ''}`}>
      {on ? labelOn : labelOff}
    </span>
  )
}

function QuickBtn({ tone = '', onClick, children, title }) {
  return (
    <button
      type="button"
      className={`set-btn is-ghost is-sm pur-row-btn${tone ? ` is-${tone}` : ''}`}
      onClick={onClick}
      title={title}
    >
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Employees                                                          */
/* ------------------------------------------------------------------ */

const IMPORT_HEADERS = [
  'Employee Code',
  'First Name',
  'Middle Name',
  'Last Name',
  'Email',
  'Phone',
  'Date of Birth',
  'Gender',
  'Date of Joining',
  'Department',
  'Designation',
  'Employment Type',
  'Status',
  'PAN Number',
  'UAN Number',
  'EPF Applicable',
  'ESI Applicable',
  'Salary Mode',
  'Salary Structure',
  'CTC',
  'CTC Mode',
  'Effective From',
  'Salary Expense Account',
  'Salary Payable Account',
]

const truthy = (value) => /^(yes|true|1|y)$/i.test(String(value || '').trim())

function parseEmployeeCsv(text) {
  const rows = parseCsvText(text)
  if (rows.length < 2) {
    return { error: 'CSV must include a header row and at least one employee row.' }
  }
  const headers = rows[0].map((h) => String(h || '').trim().toLowerCase())
  const idx = {}
  headers.forEach((h, i) => {
    if (idx[h] === undefined) idx[h] = i
  })
  const at = (row, ...names) => {
    for (const name of names) {
      const i = idx[name.toLowerCase()]
      if (i !== undefined) return String(row[i] ?? '').trim()
    }
    return ''
  }
  if (!['first name', 'firstname'].some((h) => idx[h] !== undefined) || !['last name', 'lastname'].some((h) => idx[h] !== undefined)) {
    return { error: 'CSV must contain "First Name" and "Last Name" columns.' }
  }
  const records = []
  rows.slice(1).forEach((row) => {
    if (!row || row.every((cell) => !String(cell || '').trim())) return
    const firstName = at(row, 'First Name', 'FirstName')
    const lastName = at(row, 'Last Name', 'LastName')
    if (!firstName && !lastName) return
    const ctcMode = /month/i.test(at(row, 'CTC Mode')) ? 'Monthly' : 'Annual'
    const expense = at(row, 'Salary Expense Account')
    const payable = at(row, 'Salary Payable Account')
    records.push({
      employeeCode: at(row, 'Employee Code', 'Code', 'EmployeeCode'),
      firstName,
      middleName: at(row, 'Middle Name', 'MiddleName'),
      lastName,
      email: at(row, 'Email', 'Email Address'),
      phoneCountryCode: '+91',
      phoneNumber: at(row, 'Phone', 'Phone Number', 'Mobile'),
      phone: at(row, 'Phone', 'Phone Number', 'Mobile'),
      dateOfBirth: at(row, 'Date of Birth', 'DOB'),
      gender: at(row, 'Gender'),
      dateOfJoining: at(row, 'Date of Joining', 'DOJ') || DEFAULT_DATE,
      department: at(row, 'Department'),
      designation: at(row, 'Designation'),
      employmentType: at(row, 'Employment Type') || 'Full-Time',
      status: at(row, 'Status') || 'Active',
      panNumber: at(row, 'PAN Number', 'PAN').toUpperCase(),
      uanNumber: at(row, 'UAN Number', 'UAN'),
      epfApplicable: truthy(at(row, 'EPF Applicable', 'EPF')),
      esiApplicable: truthy(at(row, 'ESI Applicable', 'ESI')),
      salaryMode: at(row, 'Salary Mode') || 'Fixed/Custom',
      salaryStructure: at(row, 'Salary Structure'),
      ctc: num(at(row, 'CTC', 'Annual CTC', 'Monthly CTC')),
      ctcMode,
      effectiveFrom: at(row, 'Effective From') || at(row, 'Date of Joining', 'DOJ') || DEFAULT_DATE,
      salaryExpenseAccount: EXPENSE_ACCOUNTS.includes(expense) ? expense : EXPENSE_ACCOUNTS[0],
      salaryPayableAccount: PAYABLE_ACCOUNTS.includes(payable) ? payable : PAYABLE_ACCOUNTS[0],
    })
  })
  if (!records.length) return { error: 'No employee rows were found in the CSV.' }
  return { records }
}

function EmployeeImportModal({ open, onClose, onImport, toast }) {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)

  const close = () => {
    if (busy) return
    setText('')
    setFileName('')
    setResult(null)
    onClose()
  }

  const onFile = async (file) => {
    if (!file) return
    try {
      const content = await file.text()
      setText(content)
      setFileName(file.name)
      setResult(null)
    } catch {
      toast?.('Could not read the selected CSV file')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const downloadTemplate = () => {
    exportCsv('Employee_Import_Template', [
      IMPORT_HEADERS,
      [
        '',
        'Suresh',
        '',
        'Kumar',
        'suresh.kumar@example.com',
        '9876543210',
        '15-08-1992',
        'Male',
        DEFAULT_DATE,
        'Operations',
        'Executive',
        'Full-Time',
        'Active',
        'ABCDE1234F',
        '100000000001',
        'yes',
        'yes',
        'Fixed/Custom',
        '',
        '600000',
        'Annual',
        DEFAULT_DATE,
        EXPENSE_ACCOUNTS[0],
        PAYABLE_ACCOUNTS[0],
      ],
    ])
    toast?.('Employee CSV template downloaded')
  }

  const runImport = async () => {
    if (!text.trim()) {
      setResult({ error: 'Paste CSV content or choose a CSV file first.' })
      return
    }
    const parsed = parseEmployeeCsv(text)
    if (parsed.error) {
      setResult({ error: parsed.error })
      return
    }
    setBusy(true)
    try {
      const summary = await onImport(parsed.records)
      setResult(summary)
      if (summary.created > 0) {
        setText('')
        setFileName('')
      }
    } catch (err) {
      setResult({ error: err?.message || 'Could not import employees.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Import Employees from CSV"
      subtitle="Upload or paste a CSV file with employee details. Employee codes are auto-generated when blank."
      size="md"
      className="pay-modal"
      footer={
        <div className="pay-modal-footer">
          <div className="pay-modal-footer-left">
            <button type="button" className="set-btn is-soft is-sm" onClick={downloadTemplate}>
              <DownloadIcon size={14} /> Download Template
            </button>
          </div>
          <div className="pay-modal-footer-right">
            <button type="button" className="set-btn is-ghost" onClick={close} disabled={busy}>
              Close
            </button>
            <button type="button" className="set-btn is-primary" onClick={runImport} disabled={busy}>
              <UploadIcon size={14} /> {busy ? 'Importing...' : 'Import Employees'}
            </button>
          </div>
        </div>
      }
    >
      <div className="pay-modal-form">
        <div className="pay-import-box">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button type="button" className="set-btn is-soft" onClick={() => fileRef.current?.click()}>
            <UploadIcon size={15} /> Choose CSV File
          </button>
          <span className="pay-muted pay-small">
            {fileName ? `Selected: ${fileName}` : 'Supported columns: Employee Code, First Name, Last Name, Email, Phone, Date of Joining, Department, Designation, CTC and more.'}
          </span>
        </div>
        <label className="set-label" htmlFor="pay-import-csv">CSV Content</label>
        <TextArea
          id="pay-import-csv"
          rows={8}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setResult(null)
          }}
          placeholder={`Employee Code,First Name,Last Name,Email,Department,Designation,Date of Joining,CTC\n,Suresh,Kumar,suresh@example.com,Operations,Executive,${DEFAULT_DATE},600000`}
          mono
        />
        <p className="pay-muted pay-small">
          Required values per row: First Name, Last Name, Department, Designation, Date of Joining and CTC. Dates use DD-MM-YYYY.
        </p>
        {result && (
          <div className={`pay-import-result${result.error || result.failed ? ' is-warn' : ' is-ok'}`}>
            {result.error ? (
              <span>{result.error}</span>
            ) : (
              <>
                <strong>
                  {result.created} employee{result.created === 1 ? '' : 's'} imported
                  {result.failed ? ` · ${result.failed} failed` : ''}
                </strong>
                {result.messages?.length > 0 && (
                  <ul>
                    {result.messages.slice(0, 8).map((msg, i) => (
                      <li key={i}>{msg}</li>
                    ))}
                    {result.messages.length > 8 && <li>…and {result.messages.length - 8} more</li>}
                  </ul>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

function EmployeesList({ records, onNew, onEdit, onDelete, onImportEmployees, toast }) {
  const [importOpen, setImportOpen] = useState(false)

  const stats = useMemo(() => {
    const active = records.filter((e) => String(e.status || '') === 'Active')
    const depts = new Set(records.map((e) => e.department).filter(Boolean))
    const monthlyPayroll = round2(
      active.reduce((sum, e) => sum + calculateSalaryBreakdown(e.ctc, e.ctcMode || 'Annual').net, 0),
    )
    return { active: active.length, depts: depts.size, monthlyPayroll, total: records.length }
  }, [records])

  const exportAll = () => {
    const rows = [
      ['Employee Code', 'Name', 'Email', 'Phone', 'Department', 'Designation', 'Employment Type', 'Date of Joining', 'Salary Mode', 'CTC', 'CTC Mode', 'Status'],
      ...records.map((e) => [
        empCode(e),
        employeeName(e),
        e.email || '',
        e.phoneNumber || e.phone || '',
        e.department || '',
        e.designation || '',
        e.employmentType || '',
        e.dateOfJoining || '',
        e.salaryMode || '',
        e.ctc ?? '',
        e.ctcMode || '',
        e.status || '',
      ]),
    ]
    exportCsv('Employees', rows)
    toast?.('Employees exported')
  }

  return (
    <>
      <PayListPage
        title="Employees"
        subtitle="Maintain employee master records with personal, employment, statutory, salary and ledger details."
        newLabel="Add Employee"
        onNew={onNew}
        headerActions={
          <>
            <button type="button" className="set-btn is-soft is-sm" onClick={() => setImportOpen(true)}>
              <UploadIcon size={15} /> Import CSV
            </button>
            <button type="button" className="set-btn is-soft is-sm" onClick={exportAll}>
              <DownloadIcon size={15} /> Export CSV
            </button>
          </>
        }
        stats={[
          { label: 'Total Employees', value: stats.total, hint: 'All employee records', tone: 'cyan', icon: <UsersIcon size={17} /> },
          { label: 'Active Employees', value: stats.active, hint: 'Currently active', tone: 'success', icon: <CheckCircleIcon size={17} /> },
          { label: 'Departments', value: stats.depts, hint: 'With assigned employees', tone: 'info', icon: <FileTextIcon size={17} /> },
          { label: 'Monthly Net Payroll', value: formatMoney(stats.monthlyPayroll), hint: 'Active employees', tone: 'warning', icon: <IndianRupeeIcon size={17} /> },
        ]}
        records={records}
        searchKeys={['employeeCode', 'docNumber', 'firstName', 'middleName', 'lastName', 'email', 'phoneNumber', 'department', 'designation']}
        searchPlaceholder="Search employees by name, code, department or email..."
        filters={[
          { id: 'department', label: 'Department', key: 'department', options: Array.from(new Set(records.map((e) => e.department).filter(Boolean))).sort() },
          { id: 'status', label: 'Status', key: 'status', options: EMPLOYEE_STATUSES },
          { id: 'employmentType', label: 'Employment Type', key: 'employmentType', options: EMPLOYMENT_TYPES },
        ]}
        onEdit={onEdit}
        onDelete={onDelete}
        deleteConfirm="Delete this employee? Linked records will remain but the employee will no longer be selectable."
        emptyTitle="No employees yet"
        emptyText="Add your first employee or import a CSV file to get started."
        columns={[
          {
            key: 'employee',
            label: 'Employee',
            render: (row) => (
              <div className="pay-person-cell">
                <span className="pay-avatar">{(employeeName(row) || 'E').slice(0, 1).toUpperCase()}</span>
                <div>
                  <strong>{employeeName(row) || 'Unnamed Employee'}</strong>
                  <small>{empCode(row)} · {row.email || row.phoneNumber || '—'}</small>
                </div>
              </div>
            ),
          },
          { key: 'department', label: 'Department', render: (row) => row.department || '—' },
          { key: 'designation', label: 'Designation', render: (row) => row.designation || '—' },
          { key: 'employmentType', label: 'Type', render: (row) => row.employmentType || '—' },
          { key: 'dateOfJoining', label: 'Date of Joining' },
          { key: 'ctc', label: 'CTC', render: (row) => `${formatMoney(row.ctc)} ${row.ctcMode === 'Monthly' ? '/mo' : '/yr'}` },
          { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.status} /> },
        ]}
      />
      {importOpen && (
        <EmployeeImportModal
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onImport={onImportEmployees}
          toast={toast}
        />
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Organization                                                       */
/* ------------------------------------------------------------------ */

function DepartmentsList({ records, data, onNew, onEdit, onDelete }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Departments"
      subtitle="Create and organise departments and sub-departments for your organisation structure."
      newLabel="Add Department"
      onNew={onNew}
      stats={[
        { label: 'Total Departments', value: records.length, hint: 'All departments' },
        { label: 'Active Departments', value: records.filter((d) => !d.disabled).length, hint: 'Enabled for selection', tone: 'success' },
        { label: 'Group Departments', value: records.filter((d) => d.isGroupDepartment).length, hint: 'Parent containers', tone: 'info' },
      ]}
      records={records}
      searchKeys={['name', 'parentDepartment', 'description']}
      searchPlaceholder="Search departments..."
      filters={[
        { id: 'disabled', label: 'Status', getValue: (row) => (row.disabled ? 'Disabled' : 'Active'), options: ['Active', 'Disabled'] },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this department?"
      emptyTitle="No departments yet"
      emptyText="Create departments to assign employees and designations."
      columns={[
        {
          key: 'name',
          label: 'Department',
          render: (row) => (
            <div>
              <strong>{row.name}</strong>
              {row.description && <small className="pay-cell-sub">{row.description}</small>}
            </div>
          ),
        },
        { key: 'parentDepartment', label: 'Parent Department', render: (row) => row.parentDepartment || '—' },
        { key: 'isGroupDepartment', label: 'Group', render: (row) => <Flag on={!!row.isGroupDepartment} /> },
        { key: 'employees', label: 'Employees', align: 'right', render: (row) => employees.filter((e) => e.department === row.name).length },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.disabled ? 'Disabled' : 'Active'} /> },
      ]}
    />
  )
}

function DesignationsList({ records, data, onNew, onEdit, onDelete }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Designations"
      subtitle="Define job titles and roles mapped to departments."
      newLabel="Create Designation"
      onNew={onNew}
      stats={[
        { label: 'Total Designations', value: records.length, hint: 'All job titles' },
        { label: 'Active Designations', value: records.filter((d) => !d.disabled).length, hint: 'Available for employees', tone: 'success' },
        { label: 'Departments Covered', value: new Set(records.map((d) => d.department).filter(Boolean)).size, hint: 'Mapped departments', tone: 'info' },
      ]}
      records={records}
      searchKeys={['name', 'department', 'parentDesignation', 'description']}
      searchPlaceholder="Search designations..."
      filters={[
        { id: 'department', label: 'Department', key: 'department', options: Array.from(new Set(records.map((d) => d.department).filter(Boolean))).sort() },
        { id: 'disabled', label: 'Status', getValue: (row) => (row.disabled ? 'Disabled' : 'Active'), options: ['Active', 'Disabled'] },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this designation?"
      emptyTitle="No designations yet"
      emptyText="Create designations to assign roles to employees."
      columns={[
        { key: 'name', label: 'Designation', render: (row) => <strong>{row.name}</strong> },
        { key: 'department', label: 'Department', render: (row) => row.department || '—' },
        { key: 'parentDesignation', label: 'Parent Designation', render: (row) => row.parentDesignation || '—' },
        { key: 'employees', label: 'Employees', align: 'right', render: (row) => employees.filter((e) => e.designation === row.name).length },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.disabled ? 'Disabled' : 'Active'} /> },
      ]}
    />
  )
}

function WorkShiftsList({ records, data, onNew, onEdit, onDelete }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Work Shifts"
      subtitle="Define shift timings, grace periods, overtime rules and working days."
      newLabel="Create Shift"
      onNew={onNew}
      stats={[
        { label: 'Total Shifts', value: records.length, hint: 'Configured shifts' },
        { label: 'Active Shifts', value: records.filter((s) => s.active !== false).length, hint: 'Available for assignment', tone: 'success' },
        { label: 'Night Shifts', value: records.filter((s) => s.nightShift).length, hint: 'Crossing midnight', tone: 'info' },
      ]}
      records={records}
      searchKeys={['name', 'code', 'startTime', 'endTime']}
      searchPlaceholder="Search shifts..."
      filters={[
        { id: 'active', label: 'Status', getValue: (row) => (row.active !== false ? 'Active' : 'Inactive'), options: ['Active', 'Inactive'] },
        { id: 'nightShift', label: 'Night Shift', getValue: (row) => (row.nightShift ? 'Yes' : 'No'), options: ['Yes', 'No'] },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this work shift?"
      emptyTitle="No work shifts yet"
      emptyText="Create shifts such as General, Morning or Night to assign employees."
      columns={[
        {
          key: 'name',
          label: 'Shift',
          render: (row) => (
            <div className="pay-shift-cell">
              <span className="pay-shift-dot" style={{ background: row.colour || '#3b82f6' }} />
              <div>
                <strong>{row.name}</strong>
                <small className="pay-cell-sub">{row.code || '—'}</small>
              </div>
            </div>
          ),
        },
        { key: 'timings', label: 'Timings', render: (row) => `${row.startTime || '—'} – ${row.endTime || '—'}${row.nightShift ? ' (Next day)' : ''}` },
        { key: 'workingDays', label: 'Working Days', render: (row) => (Array.isArray(row.workingDays) && row.workingDays.length ? row.workingDays.join(', ') : '—') },
        { key: 'fullDayHours', label: 'Full Day Hrs', align: 'right', render: (row) => row.fullDayHours ?? '—' },
        { key: 'employees', label: 'Assigned', align: 'right', render: (row) => employees.filter((e) => e.shift === row.name).length },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.active === false ? 'Inactive' : 'Active'} /> },
      ]}
    />
  )
}

function ShiftRequestsList({ records, data, onNew, onEdit, onDelete, onQuickStatus }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Shift Requests"
      subtitle="Review and approve employee requests for temporary or permanent shift changes."
      newLabel="New Shift Request"
      onNew={onNew}
      stats={[
        { label: 'Total Requests', value: records.length, hint: 'All shift requests' },
        { label: 'Pending', value: records.filter((r) => r.status === 'Pending').length, hint: 'Awaiting review', tone: 'warning' },
        { label: 'Approved', value: records.filter((r) => r.status === 'Approved').length, hint: 'Accepted changes', tone: 'success' },
      ]}
      records={records}
      searchKeys={['requestNumber', 'docNumber', 'requestedShift', 'reason', 'status']}
      searchPlaceholder="Search shift requests..."
      filters={[{ id: 'status', label: 'Status', key: 'status', options: ['Pending', 'Approved', 'Rejected', 'Cancelled'] }]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this shift request?"
      emptyTitle="No shift requests yet"
      emptyText="Create a shift request to propose a shift change for an employee."
      columns={[
        { key: 'requestNumber', label: 'Request #', render: (row) => <span className="pay-mono">{row.requestNumber || row.docNumber}</span> },
        {
          key: 'employee',
          label: 'Employee',
          render: (row) => (
            <div>
              <strong>{empName(employees, row.employee)}</strong>
              <small className="pay-cell-sub">{empCodeFor(employees, row.employee) || '—'} · {findEmployee(employees, row.employee)?.department || '—'}</small>
            </div>
          ),
        },
        { key: 'requestedShift', label: 'Requested Shift', render: (row) => row.requestedShift || '—' },
        { key: 'effectiveDate', label: 'Effective From' },
        { key: 'endDate', label: 'End Date', render: (row) => row.endDate || 'Permanent' },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.status} /> },
      ]}
      extraActions={(row) =>
        row.status === 'Pending' ? (
          <>
            <QuickBtn title="Approve request" onClick={() => onQuickStatus('shift_request', row, { status: 'Approved' })}>
              <CheckCircleIcon size={14} /> <span className="pur-row-btn-label">Approve</span>
            </QuickBtn>
            <QuickBtn title="Reject request" onClick={() => onQuickStatus('shift_request', row, { status: 'Rejected' })}>
              <XIcon size={14} /> <span className="pur-row-btn-label">Reject</span>
            </QuickBtn>
          </>
        ) : null
      }
    />
  )
}

function PromotionsList({ records, data, onNew, onEdit, onDelete, onQuickStatus }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Promotions"
      subtitle="Record employee promotions with designation and salary changes."
      newLabel="Add Promotion"
      onNew={onNew}
      stats={[
        { label: 'Total Promotions', value: records.length, hint: 'All promotion records' },
        { label: 'Pending', value: records.filter((r) => r.status === 'Pending').length, hint: 'Awaiting approval', tone: 'warning' },
        { label: 'Approved', value: records.filter((r) => r.status === 'Approved').length, hint: 'Completed promotions', tone: 'success' },
      ]}
      records={records}
      searchKeys={['promotionNumber', 'docNumber', 'fromDesignation', 'toDesignation', 'status', 'reason']}
      searchPlaceholder="Search promotions..."
      filters={[{ id: 'status', label: 'Status', key: 'status', options: ['Pending', 'Approved', 'Rejected'] }]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this promotion record?"
      emptyTitle="No promotions yet"
      emptyText="Add a promotion to track designation and salary progression."
      columns={[
        { key: 'promotionNumber', label: 'Promotion #', render: (row) => <span className="pay-mono">{row.promotionNumber || row.docNumber}</span> },
        {
          key: 'employee',
          label: 'Employee',
          render: (row) => (
            <div>
              <strong>{empName(employees, row.employee)}</strong>
              <small className="pay-cell-sub">{empCodeFor(employees, row.employee) || '—'}</small>
            </div>
          ),
        },
        { key: 'promotionDate', label: 'Promotion Date' },
        { key: 'designationChange', label: 'Designation Change', render: (row) => `${row.fromDesignation || '—'} → ${row.toDesignation || '—'}` },
        { key: 'salaryChange', label: 'Salary Change', align: 'right', render: (row) => `${row.fromSalary ? formatMoneyPlain(row.fromSalary) : '—'} → ${row.toSalary ? formatMoneyPlain(row.toSalary) : '—'}` },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.status} /> },
      ]}
      extraActions={(row) =>
        row.status === 'Pending' ? (
          <>
            <QuickBtn title="Approve promotion" onClick={() => onQuickStatus('promotion', row, { status: 'Approved' })}>
              <CheckCircleIcon size={14} /> <span className="pur-row-btn-label">Approve</span>
            </QuickBtn>
            <QuickBtn title="Reject promotion" onClick={() => onQuickStatus('promotion', row, { status: 'Rejected' })}>
              <XIcon size={14} /> <span className="pur-row-btn-label">Reject</span>
            </QuickBtn>
          </>
        ) : null
      }
    />
  )
}

function TransfersList({ records, data, onNew, onEdit, onDelete }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Transfers"
      subtitle="Track employee transfers between branches and locations."
      newLabel="Add Transfer"
      onNew={onNew}
      stats={[
        { label: 'Total Transfers', value: records.length, hint: 'All transfer records' },
        { label: 'Employees Transferred', value: new Set(records.map((r) => r.employee).filter(Boolean)).size, hint: 'Distinct employees', tone: 'info' },
        { label: 'Branches Involved', value: new Set(records.flatMap((r) => [r.fromBranch, r.toBranch]).filter(Boolean)).size, hint: 'From and to branches', tone: 'success' },
      ]}
      records={records}
      searchKeys={['transferNumber', 'docNumber', 'fromBranch', 'toBranch', 'fromLocation', 'toLocation', 'reason']}
      searchPlaceholder="Search transfers..."
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this transfer record?"
      emptyTitle="No transfers yet"
      emptyText="Record an employee transfer with branch and location changes."
      columns={[
        { key: 'transferNumber', label: 'Transfer #', render: (row) => <span className="pay-mono">{row.transferNumber || row.docNumber}</span> },
        {
          key: 'employee',
          label: 'Employee',
          render: (row) => (
            <div>
              <strong>{empName(employees, row.employee)}</strong>
              <small className="pay-cell-sub">{empCodeFor(employees, row.employee) || '—'}</small>
            </div>
          ),
        },
        { key: 'transferDate', label: 'Transfer Date' },
        { key: 'branchChange', label: 'Branch', render: (row) => `${row.fromBranch || '—'} → ${row.toBranch || '—'}` },
        { key: 'locationChange', label: 'Location', render: (row) => `${row.fromLocation || '—'} → ${row.toLocation || '—'}` },
      ]}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Salary setup                                                       */
/* ------------------------------------------------------------------ */

function SalaryComponentsList({ records, onNew, onEdit, onDelete }) {
  const stats = useMemo(() => {
    const count = (type) => records.filter((r) => r.type === type).length
    return {
      earnings: count('Earning'),
      deductions: count('Deduction'),
      employer: count('Employer Contribution'),
      disabled: records.filter((r) => r.disableComponent).length,
    }
  }, [records])
  return (
    <PayListPage
      title="Salary Components"
      subtitle="Define earnings, deductions and employer contributions with formulas and conditions."
      newLabel="Add Component"
      onNew={onNew}
      stats={[
        { label: 'Total Components', value: records.length, hint: `${stats.disabled} disabled` },
        { label: 'Earnings', value: stats.earnings, hint: 'Add to gross salary', tone: 'success' },
        { label: 'Deductions', value: stats.deductions, hint: 'Reduce net pay', tone: 'danger' },
        { label: 'Employer Contributions', value: stats.employer, hint: 'Employer cost', tone: 'info' },
      ]}
      records={records}
      searchKeys={['name', 'type', 'country', 'formula', 'description']}
      searchPlaceholder="Search salary components..."
      filters={[
        { id: 'type', label: 'Type', key: 'type', options: ['Earning', 'Deduction', 'Employer Contribution'] },
        { id: 'country', label: 'Country', key: 'country', options: Array.from(new Set(records.map((r) => r.country).filter(Boolean))).sort() },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this salary component?"
      emptyTitle="No salary components yet"
      emptyText="Create salary components to build salary structures."
      columns={[
        {
          key: 'name',
          label: 'Component',
          render: (row) => (
            <div>
              <strong>{row.name}</strong>
              <small className="pay-cell-sub">{row.description || row.country || '—'}</small>
            </div>
          ),
        },
        { key: 'type', label: 'Type', render: (row) => <StatusPill tone={row.type === 'Earning' ? 'success' : row.type === 'Deduction' ? 'danger' : 'info'}>{row.type}</StatusPill> },
        { key: 'formula', label: 'Formula / Amount', render: (row) => <span className="pay-mono">{row.fixedAmount !== '' && row.fixedAmount !== undefined && row.fixedAmount !== null ? `Fixed ${formatMoneyPlain(row.fixedAmount)}` : row.formula || '—'}</span> },
        { key: 'displayOrder', label: 'Order', align: 'right', render: (row) => row.displayOrder ?? 0 },
        { key: 'flags', label: 'Flags', render: (row) => (row.statutoryComponent ? 'Statutory' : row.taxApplicable ? 'Taxable' : row.statisticalComponent ? 'Statistical' : '—') },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.disableComponent ? 'Inactive' : 'Active'} /> },
      ]}
    />
  )
}

function SalaryStructuresList({ records, onNew, onEdit, onDelete }) {
  return (
    <PayListPage
      title="Salary Structures"
      subtitle="Build reusable salary structures from components and preview CTC calculations."
      newLabel="New Salary Structure"
      onNew={onNew}
      stats={[
        { label: 'Total Structures', value: records.length, hint: 'All salary templates' },
        { label: 'Active Structures', value: records.filter((r) => r.active !== false).length, hint: 'Available for employees', tone: 'success' },
        { label: 'Currencies', value: new Set(records.map((r) => r.currency).filter(Boolean)).size, hint: 'Currencies used', tone: 'info' },
      ]}
      records={records}
      searchKeys={['name', 'country', 'currency', 'payrollFrequency', 'description']}
      searchPlaceholder="Search salary structures..."
      filters={[
        { id: 'currency', label: 'Currency', key: 'currency', options: Array.from(new Set(records.map((r) => r.currency).filter(Boolean))).sort() },
        { id: 'frequency', label: 'Frequency', key: 'payrollFrequency', options: Array.from(new Set(records.map((r) => r.payrollFrequency).filter(Boolean))) },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this salary structure?"
      emptyTitle="No salary structures yet"
      emptyText="Create a salary structure and add components to calculate CTC."
      columns={[
        {
          key: 'name',
          label: 'Structure',
          render: (row) => (
            <div>
              <strong>{row.name}</strong>
              <small className="pay-cell-sub">{row.description || '—'}</small>
            </div>
          ),
        },
        { key: 'country', label: 'Country', render: (row) => row.country || 'Global' },
        { key: 'currency', label: 'Currency', render: (row) => row.currency || 'INR' },
        { key: 'payrollFrequency', label: 'Frequency', render: (row) => row.payrollFrequency || 'Monthly' },
        { key: 'components', label: 'Components', align: 'right', render: (row) => (Array.isArray(row.components) ? row.components.length : 0) },
        {
          key: 'preview',
          label: 'Preview CTC (6,00,000)',
          align: 'right',
          render: (row) => formatMoney(calculateStructurePreview(row, 600000).annualCtc),
        },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.active === false ? 'Inactive' : 'Active'} /> },
      ]}
    />
  )
}

function SalaryAdvancesList({ records, data, onNew, onEdit, onDelete }) {
  const employees = data.employees || []
  const total = useMemo(() => round2(records.reduce((sum, r) => sum + num(r.amount), 0)), [records])
  return (
    <PayListPage
      title="Salary Advances"
      subtitle="Issue salary advances and manage recovery options and approval status."
      newLabel="New Salary Advance"
      onNew={onNew}
      stats={[
        { label: 'Total Advances', value: records.length, hint: 'All advance records' },
        { label: 'Total Amount', value: formatMoney(total), hint: 'Across all advances', tone: 'warning' },
        { label: 'Disbursed', value: records.filter((r) => String(r.status || '').startsWith('Disbursed')).length, hint: 'Disbursed advances', tone: 'success' },
        { label: 'Pending Approval', value: records.filter((r) => String(r.status || '').includes('Pending')).length, hint: 'Awaiting approval', tone: 'info' },
      ]}
      records={records}
      searchKeys={['advanceNumber', 'docNumber', 'type', 'paymentMode', 'referenceNumber', 'reason', 'status']}
      searchPlaceholder="Search salary advances..."
      filters={[
        { id: 'type', label: 'Type', key: 'type', options: Array.from(new Set(records.map((r) => r.type).filter(Boolean))) },
        { id: 'status', label: 'Status', key: 'status', options: Array.from(new Set(records.map((r) => r.status).filter(Boolean))) },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this salary advance?"
      emptyTitle="No salary advances yet"
      emptyText="Create a salary advance for an employee with payment details."
      columns={[
        { key: 'advanceNumber', label: 'Advance #', render: (row) => <span className="pay-mono">{row.advanceNumber || row.docNumber}</span> },
        {
          key: 'employee',
          label: 'Employee',
          render: (row) => (
            <div>
              <strong>{empName(employees, row.employee)}</strong>
              <small className="pay-cell-sub">{empCodeFor(employees, row.employee) || '—'}</small>
            </div>
          ),
        },
        { key: 'advanceDate', label: 'Advance Date' },
        { key: 'type', label: 'Type', render: (row) => row.type || '—' },
        { key: 'amount', label: 'Amount', align: 'right', render: (row) => <strong>{formatMoney(row.amount)}</strong> },
        { key: 'recoveryType', label: 'Recovery', render: (row) => row.recoveryType || '—' },
        { key: 'paymentMode', label: 'Mode', render: (row) => row.paymentMode || '—' },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.status} /> },
      ]}
    />
  )
}

function EarningsList({ records, data, onNew, onEdit, onDelete }) {
  const employees = data.employees || []
  const total = useMemo(() => round2(records.reduce((sum, r) => sum + num(r.calculatedEarnings ?? num(r.baseAmount) * num(r.earningsRate) / 100), 0)), [records])
  return (
    <PayListPage
      title="Earnings Details"
      subtitle="Calculate incentive or commission earnings on a revenue or sales base."
      newLabel="Add Earnings"
      onNew={onNew}
      stats={[
        { label: 'Total Entries', value: records.length, hint: 'All earnings records' },
        { label: 'Total Earnings', value: formatMoney(total), hint: 'Calculated earnings', tone: 'success' },
        { label: 'Percentage Based', value: records.filter((r) => r.earningsType === 'Percentage').length, hint: 'Rate based', tone: 'info' },
      ]}
      records={records}
      searchKeys={['earningNumber', 'docNumber', 'earningsType', 'description', 'notes']}
      searchPlaceholder="Search earnings..."
      filters={[{ id: 'earningsType', label: 'Earnings Type', key: 'earningsType', options: ['Percentage', 'Fixed Amount'] }]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this earnings record?"
      emptyTitle="No earnings records yet"
      emptyText="Add earnings details to compute incentives and commissions for employees."
      columns={[
        { key: 'earningNumber', label: 'Earning #', render: (row) => <span className="pay-mono">{row.earningNumber || row.docNumber}</span> },
        {
          key: 'employee',
          label: 'Employee',
          render: (row) => (
            <div>
              <strong>{empName(employees, row.employee)}</strong>
              <small className="pay-cell-sub">{empCodeFor(employees, row.employee) || '—'}</small>
            </div>
          ),
        },
        { key: 'earningsType', label: 'Type', render: (row) => row.earningsType || '—' },
        { key: 'earningsRate', label: 'Rate', align: 'right', render: (row) => (row.earningsType === 'Fixed Amount' ? formatMoneyPlain(row.earningsRate) : `${num(row.earningsRate)}%`) },
        { key: 'baseAmount', label: 'Base Amount', align: 'right', render: (row) => formatMoney(row.baseAmount) },
        {
          key: 'calculatedEarnings',
          label: 'Calculated',
          align: 'right',
          render: (row) => {
            const val = row.calculatedEarnings !== undefined ? row.calculatedEarnings : row.earningsType === 'Fixed Amount' ? num(row.earningsRate) : (num(row.baseAmount) * num(row.earningsRate)) / 100
            return <strong>{formatMoney(val)}</strong>
          },
        },
        { key: 'earningsDate', label: 'Date' },
      ]}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Leave & Holidays                                                   */
/* ------------------------------------------------------------------ */

function LeaveTypesList({ records, onNew, onEdit, onDelete }) {
  return (
    <PayListPage
      title="Leave Types"
      subtitle="Configure leave categories, accrual rules, carry-forward and paid leave options."
      newLabel="Add Leave Type"
      onNew={onNew}
      stats={[
        { label: 'Total Leave Types', value: records.length, hint: 'Configured categories' },
        { label: 'Paid Leave Types', value: records.filter((r) => r.paidLeave !== false).length, hint: 'Paid leaves', tone: 'success' },
        { label: 'Accrual Based', value: records.filter((r) => r.accrualFrequency && !/none/i.test(r.accrualFrequency)).length, hint: 'Earned over time', tone: 'info' },
      ]}
      records={records}
      searchKeys={['name', 'accrualFrequency']}
      searchPlaceholder="Search leave types..."
      filters={[
        { id: 'paidLeave', label: 'Paid Leave', getValue: (row) => (row.paidLeave !== false ? 'Yes' : 'No'), options: ['Yes', 'No'] },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this leave type?"
      emptyTitle="No leave types yet"
      emptyText="Create leave types such as Casual Leave, Sick Leave or Earned Leave."
      columns={[
        { key: 'name', label: 'Leave Type', render: (row) => <strong>{row.name}</strong> },
        { key: 'maxDaysAllowed', label: 'Max Days', align: 'right', render: (row) => row.maxDaysAllowed ?? 0 },
        { key: 'applicableAfter', label: 'Applicable After (days)', align: 'right', render: (row) => row.applicableAfter ?? 0 },
        { key: 'accrualFrequency', label: 'Accrual Frequency', render: (row) => row.accrualFrequency || '—' },
        { key: 'paidLeave', label: 'Paid', render: (row) => <Flag on={row.paidLeave !== false} /> },
        { key: 'carryForward', label: 'Carry Forward', render: (row) => <Flag on={!!row.carryForward} /> },
        { key: 'earnedLeave', label: 'Earned', render: (row) => <Flag on={!!row.earnedLeave} /> },
      ]}
    />
  )
}

function LeaveAllocationsList({ records, data, onNew, onEdit, onDelete }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Leave Allocations"
      subtitle="Allocate leave balances to employees for a leave year or period."
      newLabel="New Leave Allocation"
      onNew={onNew}
      stats={[
        { label: 'Total Allocations', value: records.length, hint: 'All allocations' },
        { label: 'Employees Covered', value: new Set(records.map((r) => r.employee).filter(Boolean)).size, hint: 'Distinct employees', tone: 'info' },
        { label: 'New Leaves', value: round2(records.reduce((sum, r) => sum + num(r.newLeaves), 0)), hint: 'Total days allocated', tone: 'success' },
      ]}
      records={records}
      searchKeys={['leaveType', 'fromDate', 'toDate']}
      searchPlaceholder="Search leave allocations..."
      filters={[
        { id: 'leaveType', label: 'Leave Type', key: 'leaveType', options: Array.from(new Set(records.map((r) => r.leaveType).filter(Boolean))).sort() },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this leave allocation?"
      emptyTitle="No leave allocations yet"
      emptyText="Allocate leave days to employees for the leave period."
      columns={[
        {
          key: 'employee',
          label: 'Employee',
          render: (row) => (
            <div>
              <strong>{empName(employees, row.employee)}</strong>
              <small className="pay-cell-sub">{empCodeFor(employees, row.employee) || '—'}</small>
            </div>
          ),
        },
        { key: 'leaveType', label: 'Leave Type', render: (row) => row.leaveType || '—' },
        { key: 'fromDate', label: 'From' },
        { key: 'toDate', label: 'To' },
        { key: 'newLeaves', label: 'New Leaves', align: 'right', render: (row) => num(row.newLeaves) },
        { key: 'carryForward', label: 'Carry Forward', align: 'right', render: (row) => num(row.carryForward) },
        { key: 'total', label: 'Total', align: 'right', render: (row) => <strong>{round2(num(row.newLeaves) + num(row.carryForward))}</strong> },
      ]}
    />
  )
}

function LeaveApplicationsList({ records, data, onNew, onEdit, onDelete, onQuickStatus }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Leave Applications"
      subtitle="Review, approve and track employee leave requests."
      newLabel="Apply for Leave"
      onNew={onNew}
      stats={[
        { label: 'Total Applications', value: records.length, hint: 'All leave requests' },
        { label: 'Pending', value: records.filter((r) => r.status === 'Pending').length, hint: 'Awaiting review', tone: 'warning' },
        { label: 'Approved', value: records.filter((r) => r.status === 'Approved').length, hint: 'Approved leaves', tone: 'success' },
        { label: 'Days Requested', value: round2(records.reduce((sum, r) => sum + num(r.totalDays), 0)), hint: 'Across all applications', tone: 'info' },
      ]}
      records={records}
      searchKeys={['applicationNumber', 'docNumber', 'leaveType', 'reason', 'status']}
      searchPlaceholder="Search leave applications..."
      filters={[
        { id: 'leaveType', label: 'Leave Type', key: 'leaveType', options: Array.from(new Set(records.map((r) => r.leaveType).filter(Boolean))).sort() },
        { id: 'status', label: 'Status', key: 'status', options: ['Pending', 'Approved', 'Rejected', 'Cancelled'] },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this leave application?"
      emptyTitle="No leave applications yet"
      emptyText="Submit a leave application for an employee."
      columns={[
        { key: 'applicationNumber', label: 'Application #', render: (row) => <span className="pay-mono">{row.applicationNumber || row.docNumber}</span> },
        {
          key: 'employee',
          label: 'Employee',
          render: (row) => (
            <div>
              <strong>{empName(employees, row.employee)}</strong>
              <small className="pay-cell-sub">{empCodeFor(employees, row.employee) || '—'}</small>
            </div>
          ),
        },
        { key: 'leaveType', label: 'Leave Type', render: (row) => row.leaveType || '—' },
        { key: 'fromDate', label: 'From' },
        { key: 'toDate', label: 'To' },
        { key: 'totalDays', label: 'Days', align: 'right', render: (row) => `${num(row.totalDays)}${row.halfDay ? ' (HD)' : ''}` },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.status} /> },
      ]}
      extraActions={(row) =>
        row.status === 'Pending' ? (
          <>
            <QuickBtn title="Approve leave" onClick={() => onQuickStatus('leave_application', row, { status: 'Approved' })}>
              <CheckCircleIcon size={14} /> <span className="pur-row-btn-label">Approve</span>
            </QuickBtn>
            <QuickBtn title="Reject leave" onClick={() => onQuickStatus('leave_application', row, { status: 'Rejected' })}>
              <XIcon size={14} /> <span className="pur-row-btn-label">Reject</span>
            </QuickBtn>
          </>
        ) : null
      }
    />
  )
}

function HolidaysList({ records, onNew, onEdit, onDelete }) {
  const sorted = useMemo(() => {
    return [...records].sort((a, b) => {
      const da = parseDate(a.date)
      const db = parseDate(b.date)
      if (!da && !db) return 0
      if (!da) return 1
      if (!db) return -1
      return da - db
    })
  }, [records])
  return (
    <PayListPage
      title="Holidays"
      subtitle="Maintain the holiday calendar used for attendance and leave calculations."
      newLabel="Add Holiday"
      onNew={onNew}
      stats={[
        { label: 'Total Holidays', value: records.length, hint: 'Holiday calendar entries' },
        { label: 'National Holidays', value: records.filter((r) => r.type === 'National Holiday').length, hint: 'Nationwide holidays', tone: 'info' },
        { label: 'Company Holidays', value: records.filter((r) => r.type === 'Company Holiday').length, hint: 'Company declared', tone: 'success' },
        { label: 'Restricted Holidays', value: records.filter((r) => r.type === 'Restricted Holiday').length, hint: 'Optional holidays', tone: 'warning' },
      ]}
      records={sorted}
      searchKeys={['name', 'date', 'type']}
      searchPlaceholder="Search holidays..."
      filters={[{ id: 'type', label: 'Holiday Type', key: 'type', options: ['National Holiday', 'Company Holiday', 'Restricted Holiday'] }]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this holiday?"
      emptyTitle="No holidays added yet"
      emptyText="Add holidays such as Christmas, Diwali or Independence Day."
      columns={[
        { key: 'name', label: 'Holiday', render: (row) => <strong>{row.name}</strong> },
        { key: 'date', label: 'Date' },
        {
          key: 'type',
          label: 'Type',
          render: (row) => (
            <StatusPill tone={row.type === 'National Holiday' ? 'info' : row.type === 'Company Holiday' ? 'success' : 'warning'}>
              {row.type}
            </StatusPill>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Compliance                                                         */
/* ------------------------------------------------------------------ */

function PrincipalEmployersList({ records, onNew, onEdit, onDelete }) {
  return (
    <PayListPage
      title="Principal Employers"
      subtitle="Register principal employers and establishment details used on compliance registers."
      newLabel="Add Principal Employer"
      onNew={onNew}
      stats={[
        { label: 'Total Employers', value: records.length, hint: 'Registered principal employers' },
        { label: 'Active', value: records.filter((r) => r.active !== false).length, hint: 'Currently active', tone: 'success' },
      ]}
      records={records}
      searchKeys={['name', 'entity', 'establishmentName', 'principalEmployerAddress', 'natureOfWork']}
      searchPlaceholder="Search principal employers..."
      filters={[{ id: 'active', label: 'Status', getValue: (row) => (row.active !== false ? 'Active' : 'Inactive'), options: ['Active', 'Inactive'] }]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this principal employer?"
      emptyTitle="No principal employers yet"
      emptyText="Register a principal employer to link work orders and compliance records."
      columns={[
        {
          key: 'name',
          label: 'Principal Employer',
          render: (row) => (
            <div>
              <strong>{row.name}</strong>
              <small className="pay-cell-sub">{row.entity || '—'}</small>
            </div>
          ),
        },
        { key: 'establishmentName', label: 'Establishment', render: (row) => row.establishmentName || '—' },
        { key: 'natureOfWork', label: 'Nature of Work', render: (row) => row.natureOfWork || '—' },
        { key: 'address', label: 'Address', render: (row) => row.principalEmployerAddress || row.establishmentAddress || '—' },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.active === false ? 'Inactive' : 'Active'} /> },
      ]}
    />
  )
}

function WorkOrdersList({ records, onNew, onEdit, onDelete }) {
  return (
    <PayListPage
      title="Work Orders"
      subtitle="Link contract work orders to principal employers and track their status."
      newLabel="Add Work Order"
      onNew={onNew}
      stats={[
        { label: 'Total Work Orders', value: records.length, hint: 'All work orders' },
        { label: 'Active', value: records.filter((r) => r.active !== false).length, hint: 'Active contracts', tone: 'success' },
        { label: 'Principal Employers', value: new Set(records.map((r) => r.principalEmployer).filter(Boolean)).size, hint: 'Linked employers', tone: 'info' },
      ]}
      records={records}
      searchKeys={['workOrderNumber', 'principalEmployer', 'category', 'description']}
      searchPlaceholder="Search work orders..."
      filters={[{ id: 'active', label: 'Status', getValue: (row) => (row.active !== false ? 'Active' : 'Inactive'), options: ['Active', 'Inactive'] }]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this work order?"
      emptyTitle="No work orders yet"
      emptyText="Add a work order linked to a principal employer."
      columns={[
        { key: 'workOrderNumber', label: 'Work Order #', render: (row) => <span className="pay-mono">{row.workOrderNumber}</span> },
        { key: 'principalEmployer', label: 'Principal Employer', render: (row) => row.principalEmployer || '—' },
        { key: 'category', label: 'Category', render: (row) => row.category || '—' },
        { key: 'description', label: 'Description', render: (row) => row.description || '—' },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.active === false ? 'Inactive' : 'Active'} /> },
      ]}
    />
  )
}

function WorkersCompPoliciesList({ records, onNew, onEdit, onDelete }) {
  return (
    <PayListPage
      title="Workers' Compensation Policies"
      subtitle="Maintain workers' compensation insurance policy details and classifications."
      newLabel="Add Policy"
      onNew={onNew}
      stats={[
        { label: 'Total Policies', value: records.length, hint: 'All insurance policies' },
        { label: 'Active Policies', value: records.filter((r) => String(r.status || 'Active') === 'Active').length, hint: 'Currently active', tone: 'success' },
        { label: 'Annual Premium', value: formatMoney(round2(records.reduce((sum, r) => sum + num(r.annualPremium), 0))), hint: 'Total premium value', tone: 'warning' },
      ]}
      records={records}
      searchKeys={['insuranceCarrier', 'policyNumber', 'classificationCode', 'classificationDescription', 'status']}
      searchPlaceholder="Search policies..."
      filters={[{ id: 'status', label: 'Status', key: 'status', options: ['Active', 'Inactive', 'Expired', 'Cancelled'] }]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this policy?"
      emptyTitle="No workers' compensation policies yet"
      emptyText="Add a policy to track insurance carrier, classification and premium details."
      columns={[
        {
          key: 'policy',
          label: 'Policy',
          render: (row) => (
            <div>
              <strong>{row.policyNumber}</strong>
              <small className="pay-cell-sub">{row.insuranceCarrier || '—'}</small>
            </div>
          ),
        },
        { key: 'classification', label: 'Classification', render: (row) => `${row.classificationCode || '—'} ${row.classificationDescription ? `· ${row.classificationDescription}` : ''}` },
        { key: 'ratePer100', label: 'Rate / $100', align: 'right', render: (row) => formatMoneyPlain(row.ratePer100) },
        { key: 'annualPremium', label: 'Annual Premium', align: 'right', render: (row) => formatMoney(row.annualPremium) },
        { key: 'period', label: 'Policy Period', render: (row) => `${row.startDate || '—'} to ${row.endDate || '—'}` },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.status || 'Active'} /> },
      ]}
    />
  )
}

function TaxFormsList({ records, data, onNew, onEdit, onDelete }) {
  const employees = data.employees || []
  return (
    <PayListPage
      title="Tax Forms"
      subtitle="Generate and manage employee tax forms for a fiscal year and reporting period."
      newLabel="Generate Tax Form"
      onNew={onNew}
      stats={[
        { label: 'Total Tax Forms', value: records.length, hint: 'Generated forms' },
        { label: 'Employees Covered', value: new Set(records.map((r) => r.employee).filter(Boolean)).size, hint: 'Employees or groups', tone: 'info' },
        { label: 'Form Types', value: new Set(records.map((r) => r.formType).filter(Boolean)).size, hint: 'Distinct form types', tone: 'success' },
      ]}
      records={records}
      searchKeys={['formNumber', 'country', 'formType', 'fiscalYear', 'employee', 'notes']}
      searchPlaceholder="Search tax forms..."
      filters={[
        { id: 'formType', label: 'Form Type', key: 'formType', options: Array.from(new Set(records.map((r) => r.formType).filter(Boolean))) },
        { id: 'fiscalYear', label: 'Fiscal Year', key: 'fiscalYear', options: Array.from(new Set(records.map((r) => r.fiscalYear).filter(Boolean))).sort() },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this tax form?"
      emptyTitle="No tax forms generated yet"
      emptyText="Generate employee tax forms such as Form 16 or W-2 for a fiscal year."
      columns={[
        { key: 'formNumber', label: 'Form #', render: (row) => <span className="pay-mono">{row.formNumber || row.docNumber}</span> },
        { key: 'formType', label: 'Form Type', render: (row) => <strong>{row.formType}</strong> },
        { key: 'country', label: 'Country', render: (row) => row.country || '—' },
        { key: 'fiscalYear', label: 'Fiscal Year', render: (row) => row.fiscalYear || '—' },
        {
          key: 'employee',
          label: 'Employee',
          render: (row) => {
            if (!row.employee || row.employee === 'All Employees') return 'All Employees'
            return empName(employees, row.employee, row.employee)
          },
        },
        { key: 'period', label: 'Period', render: (row) => `${row.periodStart || '—'} to ${row.periodEnd || '—'}` },
      ]}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Recruitment                                                        */
/* ------------------------------------------------------------------ */

function JobOpeningsList({ records, data, onNew, onEdit, onDelete }) {
  const applications = data.applications || []
  return (
    <PayListPage
      title="Job Openings"
      subtitle="Publish vacancies with role details, required skills and compensation."
      newLabel="Create Job Opening"
      onNew={onNew}
      stats={[
        { label: 'Total Job Openings', value: records.length, hint: 'All vacancies' },
        { label: 'Open', value: records.filter((r) => r.status === 'Open').length, hint: 'Accepting applications', tone: 'success' },
        { label: 'Draft', value: records.filter((r) => r.status === 'Draft').length, hint: 'Not published', tone: 'warning' },
        { label: 'Total Openings', value: records.reduce((sum, r) => sum + num(r.openings), 0), hint: 'Positions to fill', tone: 'info' },
      ]}
      records={records}
      searchKeys={['jobCode', 'docNumber', 'title', 'department', 'designation', 'location', 'status']}
      searchPlaceholder="Search job openings..."
      filters={[
        { id: 'status', label: 'Status', key: 'status', options: ['Draft', 'Open', 'On Hold', 'Closed'] },
        { id: 'department', label: 'Department', key: 'department', options: Array.from(new Set(records.map((r) => r.department).filter(Boolean))).sort() },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this job opening?"
      emptyTitle="No job openings yet"
      emptyText="Create a job opening to start receiving applications."
      columns={[
        {
          key: 'title',
          label: 'Job Opening',
          render: (row) => (
            <div>
              <strong>{row.title}</strong>
              <small className="pay-cell-sub">{row.jobCode || row.docNumber} · {row.department || '—'} · {row.workMode || '—'}</small>
            </div>
          ),
        },
        { key: 'employmentType', label: 'Type', render: (row) => row.employmentType || '—' },
        { key: 'location', label: 'Location', render: (row) => row.location || '—' },
        { key: 'openings', label: 'Openings', align: 'right', render: (row) => num(row.openings) },
        { key: 'applications', label: 'Applications', align: 'right', render: (row) => applications.filter((a) => String(a.jobOpening) === String(row.id)).length },
        { key: 'closesOn', label: 'Closes On', render: (row) => row.closesOn || '—' },
        { key: 'status', label: 'Status', render: (row) => <StatusCell value={row.status} /> },
      ]}
    />
  )
}

function ApplicantsList({ records, onNew, onEdit, onDelete }) {
  return (
    <PayListPage
      title="Applicants"
      subtitle="Maintain candidate profiles with contact, professional, skill and education details."
      newLabel="Add Applicant"
      onNew={onNew}
      stats={[
        { label: 'Total Applicants', value: records.length, hint: 'Candidate profiles' },
        { label: 'With LinkedIn', value: records.filter((r) => r.linkedinUrl).length, hint: 'Profiles with LinkedIn URL', tone: 'info' },
        { label: 'Referred', value: records.filter((r) => /referral/i.test(String(r.source || ''))).length, hint: 'Referral source', tone: 'success' },
      ]}
      records={records}
      searchKeys={['applicantNumber', 'docNumber', 'firstName', 'lastName', 'email', 'phone', 'currentCompany', 'currentDesignation', 'source']}
      searchPlaceholder="Search applicants by name, email, phone or company..."
      filters={[
        { id: 'source', label: 'Source', key: 'source', options: Array.from(new Set(records.map((r) => r.source).filter(Boolean))).sort() },
        { id: 'gender', label: 'Gender', key: 'gender', options: ['Male', 'Female', 'Other'] },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this applicant?"
      emptyTitle="No applicants yet"
      emptyText="Add applicant profiles to create job applications."
      columns={[
        {
          key: 'applicant',
          label: 'Applicant',
          render: (row) => (
            <div className="pay-person-cell">
              <span className="pay-avatar">{(row.firstName || 'A').slice(0, 1).toUpperCase()}</span>
              <div>
                <strong>{`${row.firstName || ''} ${row.lastName || ''}`.trim() || 'Unnamed Applicant'}</strong>
                <small>{row.applicantNumber || row.docNumber} · {row.email || '—'}</small>
              </div>
            </div>
          ),
        },
        { key: 'phone', label: 'Phone', render: (row) => row.phone || '—' },
        { key: 'current', label: 'Current Role', render: (row) => [row.currentDesignation, row.currentCompany].filter(Boolean).join(' · ') || '—' },
        { key: 'totalExperience', label: 'Experience', align: 'right', render: (row) => (row.totalExperience !== '' && row.totalExperience !== undefined && row.totalExperience !== null ? `${row.totalExperience} yrs` : '—') },
        { key: 'source', label: 'Source', render: (row) => row.source || '—' },
        { key: 'expectedSalary', label: 'Expected Salary', align: 'right', render: (row) => (row.expectedSalary !== '' && row.expectedSalary !== undefined && row.expectedSalary !== null ? formatMoney(row.expectedSalary) : '—') },
      ]}
    />
  )
}

function ApplicationsList({ records, data, onNew, onEdit, onDelete }) {
  const applicants = data.applicants || []
  const jobOpenings = data.jobOpenings || []
  const jobTitle = (id) => {
    if (!id || id === 'General Application') return 'General Application'
    const job = jobOpenings.find((j) => String(j.id) === String(id))
    return job ? `${job.jobCode || job.docNumber || ''} · ${job.title}` : id
  }
  const applicantLabel = (app) => {
    const a = applicants.find((x) => String(x.id) === String(app.applicant))
    return a ? `${a.firstName || ''} ${a.lastName || ''}`.trim() || 'Unnamed Applicant' : '—'
  }
  return (
    <PayListPage
      title="Applications"
      subtitle="Link applicants to job openings and manage their progress through hiring stages."
      newLabel="New Application"
      onNew={onNew}
      stats={[
        { label: 'Total Applications', value: records.length, hint: 'All candidate applications' },
        { label: 'New', value: records.filter((r) => String(r.stage || 'New') === 'New').length, hint: 'Fresh applications', tone: 'info' },
        { label: 'Hired', value: records.filter((r) => String(r.stage || '') === 'Hired').length, hint: 'Successful hires', tone: 'success' },
        { label: 'Rejected', value: records.filter((r) => String(r.stage || '') === 'Rejected').length, hint: 'Unsuccessful', tone: 'danger' },
      ]}
      records={records}
      searchKeys={['applicationNumber', 'docNumber', 'jobOpening', 'stage', 'source', 'coverLetter', 'internalNotes']}
      searchPlaceholder="Search applications..."
      filters={[
        { id: 'stage', label: 'Stage', key: 'stage', options: Array.from(new Set(records.map((r) => r.stage).filter(Boolean))) },
        { id: 'jobOpening', label: 'Job Opening', key: 'jobOpening', options: Array.from(new Set(records.map((r) => r.jobOpening).filter(Boolean))) },
      ]}
      onEdit={onEdit}
      onDelete={onDelete}
      deleteConfirm="Delete this application?"
      emptyTitle="No applications yet"
      emptyText="Create an application to add a candidate to the hiring pipeline."
      columns={[
        { key: 'applicationNumber', label: 'Application #', render: (row) => <span className="pay-mono">{row.applicationNumber || row.docNumber}</span> },
        {
          key: 'applicant',
          label: 'Applicant',
          render: (row) => {
            const a = applicants.find((x) => String(x.id) === String(row.applicant))
            return (
              <div>
                <strong>{applicantLabel(row)}</strong>
                <small className="pay-cell-sub">{a?.email || '—'}</small>
              </div>
            )
          },
        },
        { key: 'jobOpening', label: 'Job Opening', render: (row) => jobTitle(row.jobOpening) },
        { key: 'stage', label: 'Stage', render: (row) => <StatusCell value={row.stage || 'New'} /> },
        { key: 'source', label: 'Source', render: (row) => row.source || '—' },
      ]}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Switch                                                             */
/* ------------------------------------------------------------------ */

export function PayrollListView({
  viewId,
  data,
  onNew,
  onEdit,
  onDelete,
  onQuickStatus,
  onImportEmployees,
  toast,
}) {
  const props = { data, onNew, onEdit, onDelete, onQuickStatus, toast }
  switch (viewId) {
    case 'employees':
      return <EmployeesList records={data.employees || []} onNew={onNew} onEdit={onEdit} onDelete={onDelete} onImportEmployees={onImportEmployees} toast={toast} />
    case 'departments':
      return <DepartmentsList {...props} records={data.departments || []} />
    case 'designations':
      return <DesignationsList {...props} records={data.designations || []} />
    case 'work-shifts':
      return <WorkShiftsList {...props} records={data.shifts || []} />
    case 'shift-requests':
      return <ShiftRequestsList {...props} records={data.shiftRequests || []} />
    case 'promotions':
      return <PromotionsList {...props} records={data.promotions || []} />
    case 'transfers':
      return <TransfersList {...props} records={data.transfers || []} />
    case 'salary-components':
      return <SalaryComponentsList {...props} records={data.salaryComponents || []} />
    case 'salary-structures':
      return <SalaryStructuresList {...props} records={data.salaryStructures || []} />
    case 'salary-advances':
      return <SalaryAdvancesList {...props} records={data.salaryAdvances || []} />
    case 'earnings-details':
      return <EarningsList {...props} records={data.earningsDetails || []} />
    case 'leave-types':
      return <LeaveTypesList {...props} records={data.leaveTypes || []} />
    case 'leave-allocations':
      return <LeaveAllocationsList {...props} records={data.leaveAllocations || []} />
    case 'leave-applications':
      return <LeaveApplicationsList {...props} records={data.leaveApplications || []} />
    case 'holidays':
      return <HolidaysList {...props} records={data.holidays || []} />
    case 'principal-employers':
      return <PrincipalEmployersList {...props} records={data.principalEmployers || []} />
    case 'work-orders':
      return <WorkOrdersList {...props} records={data.workOrders || []} />
    case 'workers-comp-policies':
      return <WorkersCompPoliciesList {...props} records={data.workersCompPolicies || []} />
    case 'tax-forms':
      return <TaxFormsList {...props} records={data.taxForms || []} />
    case 'job-openings':
      return <JobOpeningsList {...props} records={data.jobOpenings || []} />
    case 'applicants':
      return <ApplicantsList {...props} records={data.applicants || []} />
    case 'applications':
      return <ApplicationsList {...props} records={data.applications || []} />
    default:
      return null
  }
}

export default PayrollListView
