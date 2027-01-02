import { useMemo, useState } from 'react'
import { Checkbox, SelectInput, TextArea, TextInput } from '../settings/ui.jsx'
import { PField, SearchSelect } from '../purchase/purchaseUi.jsx'
import {
  DEFAULT_DATE,
  HOLIDAY_TYPES,
  LEAVE_ACCRUAL_OPTIONS,
  PERIOD_END,
  dayDiffInclusive,
  employeeName,
  isValidDdMmYyyy,
  num,
  validateRequired,
} from './payrollData.js'
import { PayModal } from './payrollUi.jsx'

export function LeaveTypeModal({ open, onClose, record, onSave, toast }) {
  const [draft, setDraft] = useState(() => ({
    name: record?.name || '',
    permission: !!record?.permission,
    maxDaysAllowed: record?.maxDaysAllowed ?? 0,
    applicableAfter: record?.applicableAfter ?? 0,
    accrualFrequency: record?.accrualFrequency || 'None (not earned)',
    rounding: record?.rounding ?? 0.5,
    paidLeave: record?.paidLeave !== undefined ? !!record.paidLeave : true,
    carryForward: !!record?.carryForward,
    earnedLeave: !!record?.earnedLeave,
    leaveWithoutPay: !!record?.leaveWithoutPay,
    allowNegative: !!record?.allowNegative,
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['name'])
    if (num(draft.maxDaysAllowed) < 0) next.maxDaysAllowed = 'Cannot be negative.'
    if (num(draft.applicableAfter) < 0) next.applicableAfter = 'Cannot be negative.'
    if (num(draft.rounding) <= 0) next.rounding = 'Rounding must be greater than 0.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await onSave({ ...draft, name: draft.name.trim() }, record?.id)
      toast?.(record ? 'Leave type updated' : 'Leave type created')
      onClose()
    } catch (err) {
      toast?.(err?.message || 'Could not save leave type')
    } finally {
      setSaving(false)
    }
  }
  return (
    <PayModal
      open={open}
      onClose={onClose}
      title={record ? 'Edit Leave Type' : 'Add Leave Type'}
      size="lg"
      onSave={save}
      saveLabel={record ? 'Save' : 'Create'}
      saving={saving}
      cancelLabel="Cancel"
    >
      <div className="pay-modal-form">
        <div className="pay-grid pay-grid-2">
          <div className="pay-span-2">
            <PField label="Name" required error={errors.name}>
              <TextInput value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Casual Leave, Sick Leave, diwali" />
            </PField>
          </div>
          <div className="pay-span-2">
            <Checkbox
              checked={draft.permission}
              onChange={(v) => set('permission', v)}
              label="Permission (taken in hours)"
              hint="Track this leave as hourly permission rather than full days."
            />
          </div>
          <PField label="Max Days Allowed" error={errors.maxDaysAllowed}>
            <TextInput type="number" min="0" step="0.5" value={draft.maxDaysAllowed} onChange={(e) => set('maxDaysAllowed', e.target.value)} />
          </PField>
          <PField label="Applicable After (days)" error={errors.applicableAfter}>
            <TextInput type="number" min="0" value={draft.applicableAfter} onChange={(e) => set('applicableAfter', e.target.value)} />
          </PField>
          <PField label="Accrual Frequency">
            <SelectInput value={draft.accrualFrequency} onChange={(e) => set('accrualFrequency', e.target.value)} options={LEAVE_ACCRUAL_OPTIONS} />
          </PField>
          <PField label="Rounding" error={errors.rounding}>
            <TextInput type="number" min="0" step="0.5" value={draft.rounding} onChange={(e) => set('rounding', e.target.value)} />
          </PField>
        </div>
        <div className="pay-check-grid">
          <Checkbox checked={draft.paidLeave} onChange={(v) => set('paidLeave', v)} label="Paid Leave" />
          <Checkbox checked={draft.carryForward} onChange={(v) => set('carryForward', v)} label="Carry Forward" />
          <Checkbox checked={draft.earnedLeave} onChange={(v) => set('earnedLeave', v)} label="Earned Leave (Accrual)" />
          <Checkbox checked={draft.leaveWithoutPay} onChange={(v) => set('leaveWithoutPay', v)} label="Leave Without Pay" />
          <Checkbox checked={draft.allowNegative} onChange={(v) => set('allowNegative', v)} label="Allow Negative" />
        </div>
      </div>
    </PayModal>
  )
}

export function LeaveAllocationModal({ open, onClose, record, employees = [], leaveTypes = [], onSave, toast }) {
  const [draft, setDraft] = useState(() => ({
    employee: record?.employee || '',
    leaveType: record?.leaveType || '',
    fromDate: record?.fromDate || DEFAULT_DATE,
    toDate: record?.toDate || PERIOD_END,
    newLeaves: record?.newLeaves ?? 0,
    carryForward: record?.carryForward ?? 0,
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['employee', 'leaveType', 'fromDate', 'toDate'])
    if (draft.fromDate && !isValidDdMmYyyy(draft.fromDate)) next.fromDate = 'Enter date as DD-MM-YYYY.'
    if (draft.toDate && !isValidDdMmYyyy(draft.toDate)) next.toDate = 'Enter date as DD-MM-YYYY.'
    if (num(draft.newLeaves) < 0) next.newLeaves = 'Cannot be negative.'
    if (num(draft.carryForward) < 0) next.carryForward = 'Cannot be negative.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await onSave(draft, record?.id)
      toast?.(record ? 'Leave allocation updated' : 'Leave allocation created')
      onClose()
    } catch (err) {
      toast?.(err?.message || 'Could not save leave allocation')
    } finally {
      setSaving(false)
    }
  }
  return (
    <PayModal
      open={open}
      onClose={onClose}
      title={record ? 'Edit Leave Allocation' : 'New Leave Allocation'}
      size="md"
      onSave={save}
      saveLabel={record ? 'Save' : 'Create'}
      saving={saving}
      cancelLabel="Cancel"
    >
      <div className="pay-modal-form">
        <PField label="Employee" required error={errors.employee}>
          <SearchSelect
            value={draft.employee}
            onChange={(v) => set('employee', v)}
            options={employees.map((e) => ({ value: String(e.id), label: `${e.employeeCode || e.docNumber} - ${employeeName(e)}` }))}
            placeholder="Select employee"
            ariaLabel="Employee"
          />
        </PField>
        <PField label="Leave Type" required error={errors.leaveType}>
          <SelectInput value={draft.leaveType} onChange={(e) => set('leaveType', e.target.value)} placeholder="Select Type" options={leaveTypes.map((t) => t.name)} />
        </PField>
        <div className="pay-grid pay-grid-2">
          <PField label="From Date" required error={errors.fromDate} hint="DD-MM-YYYY">
            <TextInput value={draft.fromDate} onChange={(e) => set('fromDate', e.target.value)} placeholder="DD-MM-YYYY" />
          </PField>
          <PField label="To Date" required error={errors.toDate} hint="DD-MM-YYYY">
            <TextInput value={draft.toDate} onChange={(e) => set('toDate', e.target.value)} placeholder="DD-MM-YYYY" />
          </PField>
          <PField label="New Leaves" error={errors.newLeaves}>
            <TextInput type="number" min="0" step="0.5" value={draft.newLeaves} onChange={(e) => set('newLeaves', e.target.value)} />
          </PField>
          <PField label="Carry Forward" error={errors.carryForward}>
            <TextInput type="number" min="0" step="0.5" value={draft.carryForward} onChange={(e) => set('carryForward', e.target.value)} />
          </PField>
        </div>
      </div>
    </PayModal>
  )
}

export function ApplyLeaveModal({ open, onClose, record, employees = [], leaveTypes = [], onSave, toast }) {
  const [draft, setDraft] = useState(() => ({
    employee: record?.employee || '',
    leaveType: record?.leaveType || '',
    fromDate: record?.fromDate || DEFAULT_DATE,
    toDate: record?.toDate || '10-12-2026',
    halfDay: !!record?.halfDay,
    status: record?.status || 'Pending',
    reason: record?.reason || '',
    totalDays: record?.totalDays ?? 2,
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const totalDays = useMemo(() => {
    const days = dayDiffInclusive(draft.fromDate, draft.toDate)
    if (!days) return 0
    return draft.halfDay ? Math.max(0.5, days - 0.5) : days
  }, [draft.fromDate, draft.toDate, draft.halfDay])
  const save = async () => {
    const next = validateRequired(draft, ['employee', 'leaveType', 'fromDate', 'toDate'])
    if (draft.fromDate && !isValidDdMmYyyy(draft.fromDate)) next.fromDate = 'Enter date as DD-MM-YYYY.'
    if (draft.toDate && !isValidDdMmYyyy(draft.toDate)) next.toDate = 'Enter date as DD-MM-YYYY.'
    if (!next.fromDate && !next.toDate && !dayDiffInclusive(draft.fromDate, draft.toDate)) {
      next.toDate = 'To date cannot be before From date.'
    }
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await onSave({ ...draft, totalDays }, record?.id)
      toast?.(record ? 'Leave application updated' : 'Leave application submitted')
      onClose()
    } catch (err) {
      toast?.(err?.message || 'Could not submit leave application')
    } finally {
      setSaving(false)
    }
  }
  return (
    <PayModal
      open={open}
      onClose={onClose}
      title={record ? 'Edit Leave Application' : 'Apply for Leave'}
      size="md"
      onSave={save}
      saveLabel={record ? 'Save' : 'Submit'}
      saving={saving}
      cancelLabel="Cancel"
    >
      <div className="pay-modal-form">
        <PField label="Employee" required error={errors.employee}>
          <SearchSelect
            value={draft.employee}
            onChange={(v) => set('employee', v)}
            options={employees.map((e) => ({ value: String(e.id), label: `${e.employeeCode || e.docNumber} - ${employeeName(e)}` }))}
            placeholder="Select employee"
            ariaLabel="Employee"
          />
        </PField>
        <PField label="Leave Type" required error={errors.leaveType}>
          <SelectInput value={draft.leaveType} onChange={(e) => set('leaveType', e.target.value)} placeholder="Select leave type" options={leaveTypes.map((t) => t.name)} />
        </PField>
        <div className="pay-grid pay-grid-2">
          <PField label="From" required error={errors.fromDate} hint="DD-MM-YYYY">
            <TextInput value={draft.fromDate} onChange={(e) => set('fromDate', e.target.value)} placeholder="09-12-2026" />
          </PField>
          <PField label="To" required error={errors.toDate} hint="DD-MM-YYYY">
            <TextInput value={draft.toDate} onChange={(e) => set('toDate', e.target.value)} placeholder="10-12-2026" />
          </PField>
          <div className="pay-span-2">
            <Checkbox checked={draft.halfDay} onChange={(v) => set('halfDay', v)} label="Half Day" />
          </div>
          <PField label="Total Days">
            <TextInput value={totalDays} readOnly aria-label="Total Days" />
          </PField>
          <PField label="Status">
            <SelectInput
              value={draft.status}
              onChange={(e) => set('status', e.target.value)}
              options={['Pending', 'Approved', 'Rejected', 'Cancelled']}
            />
          </PField>
          <div className="pay-span-2">
            <PField label="Reason">
              <TextArea rows={3} value={draft.reason} onChange={(e) => set('reason', e.target.value)} placeholder="Reason or remarks for the leave application" />
            </PField>
          </div>
        </div>
      </div>
    </PayModal>
  )
}

export function HolidayModal({ open, onClose, record, onSave, toast }) {
  const [draft, setDraft] = useState(() => ({
    name: record?.name || '',
    date: record?.date || '25-12-2026',
    type: record?.type || 'Company Holiday',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['name', 'date', 'type'])
    if (draft.date && !isValidDdMmYyyy(draft.date)) next.date = 'Enter date as DD-MM-YYYY.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await onSave({ ...draft, name: draft.name.trim() }, record?.id)
      toast?.(record ? 'Holiday updated' : 'Holiday added')
      onClose()
    } catch (err) {
      toast?.(err?.message || 'Could not save holiday')
    } finally {
      setSaving(false)
    }
  }
  return (
    <PayModal
      open={open}
      onClose={onClose}
      title={record ? 'Edit Holiday' : 'Add Holiday'}
      size="sm"
      onSave={save}
      saveLabel={record ? 'Save' : 'Add Holiday'}
      saving={saving}
      cancelLabel="Cancel"
    >
      <div className="pay-modal-form">
        <PField label="Holiday Name" required error={errors.name}>
          <TextInput value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. christmas" />
        </PField>
        <PField label="Date" required error={errors.date} hint="DD-MM-YYYY">
          <TextInput value={draft.date} onChange={(e) => set('date', e.target.value)} placeholder="25-12-2026" />
        </PField>
        <PField label="Type" required error={errors.type}>
          <SelectInput value={draft.type} onChange={(e) => set('type', e.target.value)} options={HOLIDAY_TYPES} />
        </PField>
      </div>
    </PayModal>
  )
}
