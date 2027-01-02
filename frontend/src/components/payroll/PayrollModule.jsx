import { useEffect, useRef, useState } from 'react'
import '../purchase/purchase.css'
import './payroll.css'
import { payrollApi } from '../../api/payroll.js'
import {
  EMPTY_PAYROLL,
  PAYROLL_TYPE_KEYS,
  PAYROLL_TYPE_TO_KEY,
  calculateSalaryBreakdown,
  employeeName,
  monthLabelFromDate,
} from './payrollData.js'
import { PayrollListView } from './payrollLists.jsx'
import { PayrollReportsView, PAYROLL_REPORT_VIEWS } from './payrollReports.jsx'
import {
  DepartmentForm,
  DesignationForm,
  EmployeeForm,
  PromotionForm,
  ShiftRequestForm,
  TransferForm,
  WorkShiftForm,
} from './payrollFormsCore.jsx'
import {
  EarningsForm,
  RunPayrollForm,
  SalaryAdvanceForm,
  SalaryComponentForm,
  SalaryPaymentForm,
  SalaryStructureForm,
} from './payrollFormsPay.jsx'
import {
  PrincipalEmployerForm,
  TaxFormForm,
  WorkOrderForm,
  WorkersCompPolicyForm,
} from './payrollFormsCompliance.jsx'
import {
  ApplicantForm,
  ApplicationForm,
  InterviewForm,
  JobOpeningForm,
} from './payrollFormsRecruit.jsx'
import {
  ApplyLeaveModal,
  HolidayModal,
  LeaveAllocationModal,
  LeaveTypeModal,
} from './payrollLeaveModals.jsx'
import {
  AttendanceOverviewView,
  BulkAttendanceView,
  PfEsicReturnsView,
  SalaryPaymentsView,
  StatutoryPaymentsView,
} from './payrollPayrollViews.jsx'
import {
  BiometricDevicesView,
  InterviewCalendarView,
  KanbanBoardView,
  NotificationPreferencesView,
  RecruitmentStagesView,
} from './payrollHrViews.jsx'

export const PAYROLL_VIEWS = [
  // People & organisation
  'employees',
  'departments',
  'designations',
  'work-shifts',
  'shift-requests',
  'promotions',
  'transfers',
  // Payroll
  'salary-components',
  'salary-structures',
  'run-payroll',
  'salary-payments',
  'salary-advances',
  'earnings-details',
  'statutory-payments',
  'pf-esic-returns',
  // Attendance
  'attendance-overview',
  'bulk-attendance',
  'biometric-devices',
  // Leave & holidays
  'leave-types',
  'leave-allocations',
  'leave-applications',
  'holidays',
  // Compliance
  'principal-employers',
  'work-orders',
  'workers-comp-policies',
  'tax-forms',
  // Recruitment
  'job-openings',
  'applicants',
  'applications',
  'kanban-board',
  'recruitment-stages',
  'schedule-interview',
  'interview-calendar',
  'notification-preferences',
  // Reports
  ...PAYROLL_REPORT_VIEWS,
]

const VIEW_TO_TYPE = {
  employees: 'employee',
  departments: 'department',
  designations: 'designation',
  'work-shifts': 'shift',
  'shift-requests': 'shift_request',
  promotions: 'promotion',
  transfers: 'transfer',
  'salary-components': 'salary_component',
  'salary-structures': 'salary_structure',
  'salary-advances': 'salary_advance',
  'earnings-details': 'earnings_detail',
  'leave-types': 'leave_type',
  'leave-allocations': 'leave_allocation',
  'leave-applications': 'leave_application',
  holidays: 'holiday',
  'principal-employers': 'principal_employer',
  'work-orders': 'work_order',
  'workers-comp-policies': 'workers_comp_policy',
  'tax-forms': 'tax_form',
  'job-openings': 'job_opening',
  applicants: 'applicant',
  applications: 'application',
  'schedule-interview': 'interview',
  'salary-payments': 'salary_payment',
  'kanban-board': 'application',
  'interview-calendar': 'interview',
}

const MODAL_VIEW_TYPES = new Set([
  'leave_type',
  'leave_allocation',
  'leave_application',
  'holiday',
])

const TYPE_LABELS = {
  employee: 'Employee',
  department: 'Department',
  designation: 'Designation',
  shift: 'Work shift',
  shift_request: 'Shift request',
  promotion: 'Promotion',
  transfer: 'Transfer',
  salary_component: 'Salary component',
  salary_structure: 'Salary structure',
  salary_slip: 'Salary slip',
  salary_payment: 'Salary payment',
  salary_advance: 'Salary advance',
  earnings_detail: 'Earnings detail',
  statutory_payment: 'Statutory payment',
  leave_type: 'Leave type',
  leave_allocation: 'Leave allocation',
  leave_application: 'Leave application',
  holiday: 'Holiday',
  attendance: 'Attendance record',
  biometric_device: 'Biometric device',
  principal_employer: 'Principal employer',
  work_order: 'Work order',
  workers_comp_policy: 'Workers compensation policy',
  tax_form: 'Tax form',
  job_opening: 'Job opening',
  applicant: 'Applicant',
  application: 'Application',
  recruitment_stage: 'Recruitment stage',
  interview: 'Interview',
  notification_preferences: 'Notification preferences',
}

function emptyData() {
  return Object.fromEntries(PAYROLL_TYPE_KEYS.map((key) => [key, []]))
}

function sameId(a, b) {
  return String(a ?? '') === String(b ?? '')
}

function normalizeLoaded(payload) {
  const next = emptyData()
  if (!payload || typeof payload !== 'object') return next
  for (const key of PAYROLL_TYPE_KEYS) {
    if (Array.isArray(payload[key])) next[key] = payload[key]
  }
  return next
}

export default function PayrollModule({ viewId, toast, onNavigate, newSignal }) {
  const [data, setData] = useState(EMPTY_PAYROLL)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editor, setEditor] = useState(null)
  const [modal, setModal] = useState(null)
  const dataRef = useRef(data)
  const lastSignalRef = useRef(null)

  useEffect(() => {
    dataRef.current = data
  }, [data])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    payrollApi
      .bootstrap()
      .then((result) => {
        if (cancelled) return
        setData(normalizeLoaded(result))
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err?.message || 'Could not load payroll records.')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  // Reset any open editor / modal when the user navigates to another page.
  useEffect(() => {
    setEditor(null)
    setModal(null)
  }, [viewId])

  const updateRecordInState = (doc) => {
    const key = PAYROLL_TYPE_TO_KEY[doc?.docType] || null
    const guessedKey =
      key ||
      Object.keys(PAYROLL_TYPE_TO_KEY)
        .map((type) => ({ type, key: PAYROLL_TYPE_TO_KEY[type] }))
        .find((entry) => entry.type === doc?.docType)?.key
    const targetKey = guessedKey || null
    if (!targetKey) {
      setData((prev) => {
        const next = { ...prev }
        for (const k of Object.keys(next)) {
          if ((next[k] || []).some((row) => sameId(row.id, doc.id))) {
            next[k] = next[k].map((row) => (sameId(row.id, doc.id) ? doc : row))
          }
        }
        return next
      })
      return
    }
    setData((prev) => {
      const list = prev[targetKey] || []
      const exists = list.some((row) => sameId(row.id, doc.id))
      const nextList = exists
        ? list.map((row) => (sameId(row.id, doc.id) ? doc : row))
        : [doc, ...list]
      return { ...prev, [targetKey]: nextList }
    })
  }

  const saveDocument = async (type, payload, currentId) => {
    const result = currentId
      ? await payrollApi.update(type, currentId, payload)
      : await payrollApi.create(type, payload)
    const doc = result.document
    updateRecordInState(doc)
    return doc
  }

  const removeDocument = async (type, id) => {
    await payrollApi.remove(type, id)
    const key = PAYROLL_TYPE_TO_KEY[type]
    if (key) {
      setData((prev) => ({
        ...prev,
        [key]: (prev[key] || []).filter((row) => !sameId(row.id, id)),
      }))
    }
  }

  const removeRecord = async (type, record) => {
    const id = typeof record === 'object' && record ? record.id : record
    if (!id) return false
    try {
      await removeDocument(type, id)
      toast?.(`${TYPE_LABELS[type] || 'Record'} deleted`)
      return true
    } catch (err) {
      toast?.(err?.message || `Could not delete ${(TYPE_LABELS[type] || 'record').toLowerCase()}`)
      return false
    }
  }

  const findDraftSlipForPayment = (payment) => {
    const slips = dataRef.current.salarySlips || []
    const month = String(payment?.payMonth || '').toLowerCase()
    if (!month) return null
    return (
      slips.find((slip) => {
        if (!sameId(slip.employee, payment.employee)) return false
        if (String(slip.status || '').toLowerCase() === 'paid') return false
        const slipMonth = String(slip.payMonth || monthLabelFromDate(slip.periodStart) || '').toLowerCase()
        return slipMonth === month
      }) || null
    )
  }

  const syncPaymentWithSlip = async (payment) => {
    if (String(payment?.status || '').toLowerCase() !== 'paid') return
    const slip = findDraftSlipForPayment(payment)
    if (!slip) return
    try {
      await saveDocument('salary_slip', { ...slip, status: 'Paid', paidPaymentId: payment.id }, slip.id)
    } catch {
      // Payment is already saved; the slip link is best-effort.
    }
  }

  const saveSalaryPayment = async (payload, currentId) => {
    const paid = String(payload?.status || '').toLowerCase() === 'paid'
    const pendingSlip = paid ? findDraftSlipForPayment(payload) : null
    const doc = await saveDocument(
      'salary_payment',
      pendingSlip ? { ...payload, salarySlipId: pendingSlip.id } : payload,
      currentId,
    )
    if (paid && pendingSlip) await syncPaymentWithSlip(doc)
    return doc
  }

  const saveAndClose = async (type, payload, currentId) => {
    let doc
    if (type === 'salary_payment') {
      doc = await saveSalaryPayment(payload, currentId)
    } else {
      doc = await saveDocument(type, payload, currentId)
    }
    setEditor(null)
    return doc
  }

  const quickCreate = async (type, payload) => {
    return saveDocument(type, payload, null)
  }

  const importEmployees = async (records) => {
    let created = 0
    let failed = 0
    const messages = []
    for (const record of records) {
      try {
        await saveDocument('employee', record, null)
        created += 1
      } catch (err) {
        failed += 1
        const name = `${record.firstName || ''} ${record.lastName || ''}`.trim() || record.employeeCode || 'Row'
        const extra = err?.errors
          ? ` (${Object.values(err.errors).filter(Boolean)[0] || ''})`
          : ''
        messages.push(`${name}: ${err?.message || 'Failed to import'}${extra}`)
      }
    }
    toast?.(
      `${created} employee${created === 1 ? '' : 's'} imported${failed ? `, ${failed} failed` : ''}`,
    )
    return { created, failed, messages }
  }

  const quickStatus = async (type, row, patch) => {
    try {
      await saveDocument(type, { ...row, ...patch }, row.id)
      const status = String(patch?.status || '').toLowerCase()
      toast?.(`${TYPE_LABELS[type] || 'Record'} ${status || 'updated'}`)
    } catch (err) {
      toast?.(err?.message || 'Could not update status')
    }
  }

  const saveAttendance = async (payload, existingId) => {
    let targetId = existingId
    if (!targetId) {
      const existing = (dataRef.current.attendance || []).find(
        (row) => sameId(row.employee, payload.employee) && String(row.date || '') === String(payload.date || ''),
      )
      if (existing) targetId = existing.id
    }
    return saveDocument('attendance', payload, targetId)
  }

  const generatePayroll = async ({
    periodStart,
    periodEnd,
    payDate,
    department,
    employeeIds,
    regenerateExisting,
  }) => {
    const employees = dataRef.current.employees || []
    const slips = dataRef.current.salarySlips || []
    const payments = dataRef.current.salaryPayments || []
    const monthLabel = monthLabelFromDate(periodStart)
    const paidEmployeeIds = new Set()

    for (const slip of slips) {
      if (
        String(slip.periodStart) === String(periodStart) &&
        String(slip.periodEnd) === String(periodEnd) &&
        String(slip.status || '').toLowerCase() === 'paid'
      ) {
        paidEmployeeIds.add(String(slip.employee))
      }
    }
    for (const payment of payments) {
      if (
        String(payment.status || '').toLowerCase() === 'paid' &&
        String(payment.payMonth || '').toLowerCase() === String(monthLabel).toLowerCase()
      ) {
        paidEmployeeIds.add(String(payment.employee))
      }
    }

    const wanted = new Set((employeeIds || []).map(String))
    const selected = employees.filter((emp) => {
      if (!wanted.has(String(emp.id))) return false
      if (department && department !== 'All Departments' && String(emp.department || '') !== department) {
        return false
      }
      if (paidEmployeeIds.has(String(emp.id))) return false
      if (String(emp.status || '').toLowerCase() === 'terminated') return false
      return true
    })

    let count = 0
    for (const emp of selected) {
      const existingDraft = slips.find(
        (slip) =>
          sameId(slip.employee, emp.id) &&
          String(slip.periodStart) === String(periodStart) &&
          String(slip.periodEnd) === String(periodEnd) &&
          String(slip.status || '').toLowerCase() !== 'paid',
      )
      if (existingDraft && !regenerateExisting) continue

      const breakdown = calculateSalaryBreakdown(emp.ctc, emp.ctcMode || 'Annual')
      const payload = {
        employee: String(emp.id),
        employeeName: employeeName(emp),
        employeeCode: emp.employeeCode || emp.docNumber || '',
        department: emp.department || '',
        designation: emp.designation || '',
        periodStart,
        periodEnd,
        payDate,
        payMonth: monthLabel,
        status: 'Draft',
        basic: breakdown.basic,
        hra: breakdown.hra,
        allowances: breakdown.allowances,
        gross: breakdown.gross,
        pf: breakdown.pf,
        esi: breakdown.esi,
        pt: breakdown.pt,
        totalDeductions: breakdown.totalDeductions,
        net: breakdown.net,
        employerPf: breakdown.employerPf,
        employerEsi: breakdown.employerEsi,
        employerTotal: breakdown.employerTotal,
        earnings: {
          basic: breakdown.basic,
          hra: breakdown.hra,
          allowances: breakdown.allowances,
        },
        deductions: {
          pf: breakdown.pf,
          esi: breakdown.esi,
          pt: breakdown.pt,
        },
        employer: {
          pf: breakdown.employerPf,
          esi: breakdown.employerEsi,
        },
        generatedAt: new Date().toISOString(),
      }
      if (existingDraft) {
        await saveDocument('salary_slip', payload, existingDraft.id)
      } else {
        await saveDocument('salary_slip', payload, null)
      }
      count += 1
    }

    if (count > 0) onNavigate?.('salary-payments')
    return count
  }

  const openEditor = (view, type, record = null) => {
    setEditor({ view, type, record, nonce: Date.now() + Math.random() })
  }

  const openModal = (view, record = null) => {
    const type = VIEW_TO_TYPE[view]
    if (!MODAL_VIEW_TYPES.has(type)) return
    setModal({ view, kind: type, record, nonce: Date.now() + Math.random() })
  }

  // Quick actions from the sidebar set a newSignal to open a fresh form.
  useEffect(() => {
    if (!newSignal || !newSignal.nonce) return
    if (lastSignalRef.current === newSignal.nonce) return
    if (newSignal.view !== viewId) return
    lastSignalRef.current = newSignal.nonce
    const type = VIEW_TO_TYPE[viewId]
    if (!type) return
    if (MODAL_VIEW_TYPES.has(type)) {
      setModal({ view: viewId, kind: type, record: null, nonce: Date.now() + Math.random() })
    } else if (!['run-payroll', 'schedule-interview'].includes(viewId)) {
      setEditor({ view: viewId, type, record: null, nonce: Date.now() + Math.random() })
    }
  }, [newSignal, viewId])

  if (loading) {
    return (
      <div className="set-page pur-view pay-view">
        <div className="set-card">
          <div className="set-card-body">
            <p className="pur-loading">Loading payroll module...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="set-page pur-view pay-view">
        <div className="set-card">
          <div className="set-card-body pur-error-box">
            <h3>Could not load payroll module</h3>
            <p>{error}</p>
            <button
              type="button"
              className="set-btn is-primary is-sm"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (PAYROLL_REPORT_VIEWS.includes(viewId)) {
    return <PayrollReportsView viewId={viewId} data={data} toast={toast} />
  }

  const editorNode = () => {
    if (!editor) return null
    const record = editor.record || null
    const key = `${editor.type}-${record?.id || 'new'}-${editor.nonce}`
    const cancel = () => setEditor(null)
    const save = (type, payload, id) => saveAndClose(type, payload, id)

    switch (editor.type) {
      case 'employee':
        return (
          <EmployeeForm
            key={key}
            record={record}
            employees={data.employees}
            departments={data.departments}
            designations={data.designations}
            structures={data.salaryStructures}
            onSave={(p, id) => save('employee', p, id)}
            onCancel={cancel}
            onQuickCreate={quickCreate}
            toast={toast}
          />
        )
      case 'department':
        return (
          <DepartmentForm
            key={key}
            record={record}
            departments={data.departments}
            onSave={(p, id) => save('department', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'designation':
        return (
          <DesignationForm
            key={key}
            record={record}
            departments={data.departments}
            designations={data.designations}
            onSave={(p, id) => save('designation', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'shift':
        return (
          <WorkShiftForm
            key={key}
            record={record}
            onSave={(p, id) => save('shift', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'shift_request':
        return (
          <ShiftRequestForm
            key={key}
            record={record}
            employees={data.employees}
            shifts={data.shifts}
            onSave={(p, id) => save('shift_request', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'promotion':
        return (
          <PromotionForm
            key={key}
            record={record}
            employees={data.employees}
            designations={data.designations}
            onSave={(p, id) => save('promotion', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'transfer':
        return (
          <TransferForm
            key={key}
            record={record}
            employees={data.employees}
            onSave={(p, id) => save('transfer', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'salary_component':
        return (
          <SalaryComponentForm
            key={key}
            record={record}
            onSave={(p, id) => save('salary_component', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'salary_structure':
        return (
          <SalaryStructureForm
            key={key}
            record={record}
            components={data.salaryComponents}
            onSave={(p, id) => save('salary_structure', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'salary_payment':
        return (
          <SalaryPaymentForm
            key={key}
            record={record}
            employees={data.employees}
            onSave={(p, id) => save('salary_payment', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'salary_advance':
        return (
          <SalaryAdvanceForm
            key={key}
            record={record}
            employees={data.employees}
            onSave={(p, id) => save('salary_advance', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'earnings_detail':
        return (
          <EarningsForm
            key={key}
            record={record}
            employees={data.employees}
            onSave={(p, id) => save('earnings_detail', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'principal_employer':
        return (
          <PrincipalEmployerForm
            key={key}
            record={record}
            onSave={(p, id) => save('principal_employer', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'work_order':
        return (
          <WorkOrderForm
            key={key}
            record={record}
            principalEmployers={data.principalEmployers}
            onSave={(p, id) => save('work_order', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'workers_comp_policy':
        return (
          <WorkersCompPolicyForm
            key={key}
            record={record}
            onSave={(p, id) => save('workers_comp_policy', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'tax_form':
        return (
          <TaxFormForm
            key={key}
            record={record}
            employees={data.employees}
            onSave={(p, id) => save('tax_form', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'job_opening':
        return (
          <JobOpeningForm
            key={key}
            record={record}
            jobOpenings={data.jobOpenings}
            employees={data.employees}
            departments={data.departments}
            designations={data.designations}
            onSave={(p, id) => save('job_opening', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'applicant':
        return (
          <ApplicantForm
            key={key}
            record={record}
            applicants={data.applicants}
            onSave={(p, id) => save('applicant', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'application':
        return (
          <ApplicationForm
            key={key}
            record={record}
            applicants={data.applicants}
            applications={data.applications}
            jobOpenings={data.jobOpenings}
            stages={data.recruitmentStages}
            onSave={(p, id) => save('application', p, id)}
            onCancel={cancel}
            toast={toast}
          />
        )
      case 'interview':
        return (
          <InterviewForm
            key={key}
            record={record}
            applications={data.applications}
            applicants={data.applicants}
            jobOpenings={data.jobOpenings}
            fromCalendar={editor.view === 'interview-calendar'}
            onSave={(p, id) => save('interview', p, id)}
            onCancel={() => {
              if (editor.view === 'schedule-interview') onNavigate?.('interview-calendar')
              else setEditor(null)
            }}
            toast={toast}
          />
        )
      default:
        return null
    }
  }

  if (editor && editor.view === viewId) {
    return editorNode()
  }

  const modalNode = () => {
    if (!modal) return null
    const close = () => setModal(null)
    const saveModal = async (payload, id) => {
      const doc = await saveDocument(modal.kind, payload, id || modal.record?.id)
      return doc
    }
    switch (modal.kind) {
      case 'leave_type':
        return (
          <LeaveTypeModal
            key={`leave_type-${modal.record?.id || 'new'}-${modal.nonce}`}
            open
            onClose={close}
            record={modal.record}
            onSave={saveModal}
            toast={toast}
          />
        )
      case 'leave_allocation':
        return (
          <LeaveAllocationModal
            key={`leave_allocation-${modal.record?.id || 'new'}-${modal.nonce}`}
            open
            onClose={close}
            record={modal.record}
            employees={data.employees}
            leaveTypes={data.leaveTypes}
            onSave={saveModal}
            toast={toast}
          />
        )
      case 'leave_application':
        return (
          <ApplyLeaveModal
            key={`leave_application-${modal.record?.id || 'new'}-${modal.nonce}`}
            open
            onClose={close}
            record={modal.record}
            employees={data.employees}
            leaveTypes={data.leaveTypes}
            onSave={saveModal}
            toast={toast}
          />
        )
      case 'holiday':
        return (
          <HolidayModal
            key={`holiday-${modal.record?.id || 'new'}-${modal.nonce}`}
            open
            onClose={close}
            record={modal.record}
            onSave={saveModal}
            toast={toast}
          />
        )
      default:
        return null
    }
  }

  if (MODAL_VIEW_TYPES.has(VIEW_TO_TYPE[viewId])) {
    const type = VIEW_TO_TYPE[viewId]
    return (
      <>
        <PayrollListView
          viewId={viewId}
          data={data}
          onNew={() => openModal(viewId, null)}
          onEdit={(row) => openModal(viewId, row)}
          onDelete={(row) => removeRecord(type, row)}
          onQuickStatus={quickStatus}
          onImportEmployees={importEmployees}
          toast={toast}
        />
        {modalNode()}
      </>
    )
  }

  switch (viewId) {
    case 'run-payroll':
      return (
        <RunPayrollForm
          employees={data.employees}
          departments={data.departments}
          slips={data.salarySlips}
          payments={data.salaryPayments}
          onGenerate={generatePayroll}
          onBack={() => onNavigate?.('salary-payments')}
          toast={toast}
        />
      )
    case 'schedule-interview':
      return (
        <InterviewForm
          key="schedule-interview"
          record={null}
          applications={data.applications}
          applicants={data.applicants}
          jobOpenings={data.jobOpenings}
          onSave={async (p) => {
            const doc = await saveDocument('interview', p, null)
            onNavigate?.('interview-calendar')
            return doc
          }}
          onCancel={() => onNavigate?.('interview-calendar')}
          toast={toast}
        />
      )
    case 'salary-payments':
      return (
        <SalaryPaymentsView
          slips={data.salarySlips}
          payments={data.salaryPayments}
          employees={data.employees}
          onRunPayroll={() => onNavigate?.('run-payroll')}
          onNewPayment={() => openEditor('salary-payments', 'salary_payment', null)}
          onEditPayment={(row) => openEditor('salary-payments', 'salary_payment', row)}
          onDeletePayment={async (payment) => {
            const id = payment?.id
            const linkedSlips = (dataRef.current.salarySlips || []).filter(
              (slip) =>
                sameId(slip.paidPaymentId, id) ||
                (payment?.salarySlipId && sameId(slip.id, payment.salarySlipId)),
            )
            try {
              await removeDocument('salary_payment', id)
              for (const slip of linkedSlips) {
                // Send null (not undefined) so the backend PUT merge clears the old link.
                await saveDocument(
                  'salary_slip',
                  { ...slip, status: 'Draft', paidPaymentId: null },
                  slip.id,
                )
              }
              toast?.('Salary payment deleted')
            } catch (err) {
              toast?.(err?.message || 'Could not delete salary payment')
            }
          }}
          onUpdateSlip={async (slip, patch) => {
            try {
              return await saveDocument('salary_slip', { ...slip, ...patch }, slip.id)
            } catch (err) {
              toast?.(err?.message || 'Could not update salary slip')
              return null
            }
          }}
          onDeleteSlip={(slip) => removeRecord('salary_slip', slip)}
          toast={toast}
        />
      )
    case 'statutory-payments':
      return (
        <StatutoryPaymentsView
          records={data.statutoryPayments}
          employees={data.employees}
          slips={data.salarySlips}
          payments={data.salaryPayments}
          onSavePayment={(payload, id) => saveDocument('statutory_payment', payload, id)}
          onDeletePayment={(record) => removeRecord('statutory_payment', record)}
          toast={toast}
        />
      )
    case 'pf-esic-returns':
      return (
        <PfEsicReturnsView
          employees={data.employees}
          slips={data.salarySlips}
          payments={data.salaryPayments}
          toast={toast}
        />
      )
    case 'attendance-overview':
      return (
        <AttendanceOverviewView
          employees={data.employees}
          records={data.attendance}
          holidays={data.holidays}
          onSaveRecord={saveAttendance}
          onDeleteRecord={(record) => removeRecord('attendance', record)}
          toast={toast}
          onOpenBulk={() => onNavigate?.('bulk-attendance')}
        />
      )
    case 'bulk-attendance':
      return (
        <BulkAttendanceView
          employees={data.employees}
          records={data.attendance}
          onSaveRecord={saveAttendance}
          toast={toast}
          onBack={() => onNavigate?.('attendance-overview')}
        />
      )
    case 'biometric-devices':
      return (
        <BiometricDevicesView
          records={data.biometricDevices}
          employees={data.employees}
          onSave={(payload, id) => saveDocument('biometric_device', payload, id)}
          onDelete={(device) => removeRecord('biometric_device', device)}
          toast={toast}
        />
      )
    case 'kanban-board':
      return (
        <KanbanBoardView
          applications={data.applications}
          applicants={data.applicants}
          jobOpenings={data.jobOpenings}
          stages={data.recruitmentStages}
          onUpdateApplication={(app, patch) =>
            saveDocument('application', { ...app, ...patch }, app.id)
          }
          onNewApplication={() => openEditor('kanban-board', 'application', null)}
          onEditApplication={(app) => openEditor('kanban-board', 'application', app)}
          onDeleteApplication={(app) => removeRecord('application', app)}
          toast={toast}
        />
      )
    case 'recruitment-stages':
      return (
        <RecruitmentStagesView
          stages={data.recruitmentStages}
          applications={data.applications}
          onSave={(payload, id) => saveDocument('recruitment_stage', payload, id)}
          onDelete={(stage) => removeRecord('recruitment_stage', stage)}
          toast={toast}
        />
      )
    case 'interview-calendar':
      return (
        <InterviewCalendarView
          interviews={data.interviews}
          applications={data.applications}
          applicants={data.applicants}
          jobOpenings={data.jobOpenings}
          onUpdateInterview={(interview, patch) =>
            saveDocument('interview', { ...interview, ...patch }, interview.id)
          }
          onDeleteInterview={(interview) => removeRecord('interview', interview)}
          onEditInterview={(interview) => openEditor('interview-calendar', 'interview', interview)}
          onNewInterview={() => openEditor('interview-calendar', 'interview', null)}
          toast={toast}
        />
      )
    case 'notification-preferences': {
      const record = (data.notificationPreferences || [])[0] || null
      return (
        <NotificationPreferencesView
          record={record}
          onSave={(payload, id) =>
            saveDocument('notification_preferences', payload, id || record?.id)
          }
          toast={toast}
        />
      )
    }
    default: {
      const type = VIEW_TO_TYPE[viewId]
      if (!type) return null
      return (
        <PayrollListView
          viewId={viewId}
          data={data}
          onNew={() => openEditor(viewId, type, null)}
          onEdit={(row) => openEditor(viewId, type, row)}
          onDelete={(row) => removeRecord(type, row)}
          onQuickStatus={quickStatus}
          onImportEmployees={importEmployees}
          toast={toast}
        />
      )
    }
  }
}
