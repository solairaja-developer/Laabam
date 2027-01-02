import { useState } from 'react'
import { Checkbox, SelectInput, TextArea, TextInput } from '../settings/ui.jsx'
import { PField, SearchSelect } from '../purchase/purchaseUi.jsx'
import {
  COMPLIANCE_STATUSES,
  TAX_FORM_COUNTRIES,
  TAX_FORM_TYPES,
  employeeLabel,
  isValidDdMmYyyy,
  num,
  validateRequired,
} from './payrollData.js'
import { AddressSearch, FormActions, PayFormHeader, PaySection } from './payrollUi.jsx'

function fillAddress(result) {
  const a = result?.address || {}
  const line = [a.house_number, a.road, a.neighbourhood, a.suburb].filter(Boolean).join(', ')
  const city = a.city || a.town || a.village || a.county || ''
  const state = a.state || ''
  const postcode = a.postcode || ''
  const country = a.country || ''
  const full = [line, city, state, postcode, country].filter(Boolean).join(', ')
  return { line: line || result?.display_name || '', city, state, postcode, country, full }
}

/* ------------------------------------------------------------------ */
/* Add Principal Employer                                             */
/* ------------------------------------------------------------------ */

export function PrincipalEmployerForm({ record, onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    name: record?.name || '',
    entity: record?.entity || '',
    principalEmployerAddress: record?.principalEmployerAddress || '',
    establishmentName: record?.establishmentName || '',
    establishmentAddress: record?.establishmentAddress || '',
    natureOfWork: record?.natureOfWork || '',
    active: record?.active !== false,
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [searchText, setSearchText] = useState('')
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const handleAddress = (result) => {
    const a = fillAddress(result)
    setSearchText(result.display_name || a.full)
    setDraft((prev) => ({
      ...prev,
      principalEmployerAddress: prev.principalEmployerAddress || a.full,
      establishmentAddress: prev.establishmentAddress || a.full,
    }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['name'])
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Principal Employer Name is required')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, name: draft.name.trim() }, record?.id)
      toast?.(record ? 'Principal employer updated' : 'Principal employer created')
    } catch (err) {
      toast?.(err?.message || 'Could not save principal employer')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Principal Employer' : 'Add Principal Employer'}
        subtitle="Register the principal employer and establishment details used on compliance registers."
        backLabel="Back"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-2">
            <PField label="Principal Employer Name" required error={errors.name}>
              <TextInput value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. JSW Steel Limited - Vijayanagar Works -1" />
            </PField>
            <PField label="Entity (short name)" hint="Abbreviated name shown in table columns.">
              <TextInput value={draft.entity} onChange={(e) => set('entity', e.target.value)} placeholder="e.g. JSW Steel" />
            </PField>
            <div className="pay-span-2">
              <PField label="Search address" hint="Type an address to auto-fill address fields, or enter manually below.">
                <AddressSearch
                  label="Search address"
                  value={searchText}
                  onChange={setSearchText}
                  onSelect={handleAddress}
                  placeholder="Type an address to auto-fill..."
                />
              </PField>
            </div>
            <div className="pay-span-2">
              <PField label="Principal Employer Address">
                <TextArea rows={2} value={draft.principalEmployerAddress} onChange={(e) => set('principalEmployerAddress', e.target.value)} placeholder="Full registered address printed on compliance register headers" />
              </PField>
            </div>
            <PField label="Establishment Name">
              <TextInput value={draft.establishmentName} onChange={(e) => set('establishmentName', e.target.value)} placeholder="Name of the establishment" />
            </PField>
            <PField label="Establishment Address">
              <TextInput value={draft.establishmentAddress} onChange={(e) => set('establishmentAddress', e.target.value)} placeholder="Physical address of the establishment" />
            </PField>
            <div className="pay-span-2">
              <PField label="Nature & Location of Work">
                <TextArea rows={2} value={draft.natureOfWork} onChange={(e) => set('natureOfWork', e.target.value)} placeholder="Description of work and site location printed on register headers" />
              </PField>
            </div>
            <div className="pay-span-2">
              <Checkbox checked={draft.active} onChange={(v) => set('active', v)} label="Active" />
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Create" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Add Work Order                                                     */
/* ------------------------------------------------------------------ */

export function WorkOrderForm({ record, principalEmployers = [], onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    principalEmployer: record?.principalEmployer || '',
    workOrderNumber: record?.workOrderNumber || '',
    category: record?.category || '',
    description: record?.description || '',
    active: record?.active !== false,
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['workOrderNumber'])
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Work Order Number is required')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, workOrderNumber: draft.workOrderNumber.trim() }, record?.id)
      toast?.(record ? 'Work order updated' : 'Work order created')
    } catch (err) {
      toast?.(err?.message || 'Could not save work order')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Work Order' : 'Add Work Order'}
        subtitle="Link a contract or work order to a principal employer."
        backLabel="Back"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-2">
            <PField label="Principal Employer">
              <SelectInput
                value={draft.principalEmployer}
                onChange={(e) => set('principalEmployer', e.target.value)}
                placeholder="-- Select principal employer --"
                options={principalEmployers.map((pe) => ({ value: pe.name, label: pe.name }))}
              />
            </PField>
            <PField label="Work Order Number" required error={errors.workOrderNumber}>
              <TextInput value={draft.workOrderNumber} onChange={(e) => set('workOrderNumber', e.target.value)} placeholder="e.g. 4500167214" />
            </PField>
            <PField label="Category">
              <TextInput value={draft.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. JBN / PRJ" />
            </PField>
            <div className="pay-span-2">
              <PField label="Description">
                <TextArea rows={3} value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="Optional details describing the scope of the work order" />
              </PField>
            </div>
            <div className="pay-span-2">
              <Checkbox checked={draft.active} onChange={(v) => set('active', v)} label="Active" />
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Create" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Workers' Compensation Policy                                       */
/* ------------------------------------------------------------------ */

export function WorkersCompPolicyForm({ record, onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    insuranceCarrier: record?.insuranceCarrier || '',
    policyNumber: record?.policyNumber || '',
    classificationCode: record?.classificationCode || '',
    ratePer100: record?.ratePer100 ?? 0,
    classificationDescription: record?.classificationDescription || '',
    annualPremium: record?.annualPremium ?? 0,
    startDate: record?.startDate || '',
    endDate: record?.endDate || '',
    status: record?.status || 'Active',
    notes: record?.notes || '',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['insuranceCarrier', 'policyNumber', 'ratePer100', 'startDate', 'endDate'])
    if (draft.startDate && !isValidDdMmYyyy(draft.startDate)) next.startDate = 'Enter date as DD-MM-YYYY.'
    if (draft.endDate && !isValidDdMmYyyy(draft.endDate)) next.endDate = 'Enter date as DD-MM-YYYY.'
    if (num(draft.ratePer100) < 0) next.ratePer100 = 'Rate cannot be negative.'
    if (draft.startDate && draft.endDate && isValidDdMmYyyy(draft.startDate) && isValidDdMmYyyy(draft.endDate)) {
      if (draft.endDate.split('-').reverse().join('') < draft.startDate.split('-').reverse().join('')) {
        next.endDate = 'End Date cannot be before Start Date.'
      }
    }
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required policy fields')
      return
    }
    setSaving(true)
    try {
      await onSave(
        {
          ...draft,
          insuranceCarrier: draft.insuranceCarrier.trim(),
          policyNumber: draft.policyNumber.trim(),
          ratePer100: num(draft.ratePer100),
          annualPremium: num(draft.annualPremium),
        },
        record?.id,
      )
      toast?.(record ? 'Policy updated' : 'Policy created')
    } catch (err) {
      toast?.(err?.message || 'Could not save policy')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? "Edit Policy – Workers' Compensation" : "New Policy – Workers' Compensation"}
        subtitle="Maintain workers' compensation insurance policy details."
        number={record?.policyNumber ? `Policy # ${record.policyNumber}` : undefined}
        backLabel="Back to Policies"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-3">
            <PField label="Insurance Carrier" required error={errors.insuranceCarrier}>
              <TextInput value={draft.insuranceCarrier} onChange={(e) => set('insuranceCarrier', e.target.value)} placeholder="Name of the insurance provider" />
            </PField>
            <PField label="Policy Number" required error={errors.policyNumber}>
              <TextInput value={draft.policyNumber} onChange={(e) => set('policyNumber', e.target.value)} placeholder="Policy number" />
            </PField>
            <PField label="Classification Code">
              <TextInput value={draft.classificationCode} onChange={(e) => set('classificationCode', e.target.value)} placeholder="e.g. 8810" />
            </PField>
            <PField label="Rate per $100 Payroll" required error={errors.ratePer100}>
              <TextInput type="number" min="0" step="0.01" value={draft.ratePer100} onChange={(e) => set('ratePer100', e.target.value)} />
            </PField>
            <PField label="Classification Description">
              <TextInput value={draft.classificationDescription} onChange={(e) => set('classificationDescription', e.target.value)} placeholder="e.g. Clerical Office Employees" />
            </PField>
            <PField label="Annual Premium">
              <TextInput type="number" min="0" step="0.01" value={draft.annualPremium} onChange={(e) => set('annualPremium', e.target.value)} />
            </PField>
            <PField label="Start Date" required error={errors.startDate} hint="DD-MM-YYYY">
              <TextInput value={draft.startDate} onChange={(e) => set('startDate', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <PField label="End Date" required error={errors.endDate} hint="DD-MM-YYYY">
              <TextInput value={draft.endDate} onChange={(e) => set('endDate', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <PField label="Status">
              <SelectInput value={draft.status} onChange={(e) => set('status', e.target.value)} options={COMPLIANCE_STATUSES} />
            </PField>
            <div className="pay-span-3">
              <PField label="Notes">
                <TextArea rows={3} value={draft.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Optional policy notes or coverage terms" />
              </PField>
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Create" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Generate Tax Form                                                  */
/* ------------------------------------------------------------------ */

export function TaxFormForm({ record, employees = [], onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    country: record?.country || '',
    formType: record?.formType || '',
    fiscalYear: record?.fiscalYear || '',
    employee: record?.employee || '',
    periodStart: record?.periodStart || '',
    periodEnd: record?.periodEnd || '',
    notes: record?.notes || '',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['country', 'formType', 'fiscalYear', 'periodStart', 'periodEnd'])
    if (draft.periodStart && !isValidDdMmYyyy(draft.periodStart)) next.periodStart = 'Enter date as DD-MM-YYYY.'
    if (draft.periodEnd && !isValidDdMmYyyy(draft.periodEnd)) next.periodEnd = 'Enter date as DD-MM-YYYY.'
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required tax form fields')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, employee: draft.employee || 'All Employees' }, record?.id)
      toast?.(record ? 'Tax form updated' : 'Tax form generated')
    } catch (err) {
      toast?.(err?.message || 'Could not generate tax form')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Tax Form' : 'Generate Tax Form'}
        subtitle="Generate employee tax forms for a fiscal year and reporting period."
        backLabel="Back to Tax Forms"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection>
          <div className="pay-grid pay-grid-3">
            <PField label="Country" required error={errors.country}>
              <SelectInput value={draft.country} onChange={(e) => set('country', e.target.value)} placeholder="Select..." options={TAX_FORM_COUNTRIES} />
            </PField>
            <PField label="Form Type" required error={errors.formType}>
              <SelectInput value={draft.formType} onChange={(e) => set('formType', e.target.value)} placeholder="Select form..." options={TAX_FORM_TYPES} />
            </PField>
            <PField label="Fiscal Year" required error={errors.fiscalYear}>
              <TextInput value={draft.fiscalYear} onChange={(e) => set('fiscalYear', e.target.value)} placeholder="e.g. 2025-26" />
            </PField>
            <PField label="Employee (optional)" hint="Leave blank to generate for All Employees.">
              <SearchSelect
                value={draft.employee === 'All Employees' ? '' : draft.employee}
                onChange={(v) => set('employee', v)}
                options={[{ value: '', label: 'All Employees' }, ...employees.map((e) => ({ value: String(e.id), label: employeeLabel(e) }))]}
                placeholder="All Employees"
                ariaLabel="Employee (optional)"
              />
            </PField>
            <PField label="Period Start" required error={errors.periodStart} hint="DD-MM-YYYY">
              <TextInput value={draft.periodStart} onChange={(e) => set('periodStart', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <PField label="Period End" required error={errors.periodEnd} hint="DD-MM-YYYY">
              <TextInput value={draft.periodEnd} onChange={(e) => set('periodEnd', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <div className="pay-span-3">
              <PField label="Notes">
                <TextArea rows={3} value={draft.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Optional notes or remarks for the generated tax forms" />
              </PField>
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Generate" />
        </PaySection>
      </div>
    </div>
  )
}
