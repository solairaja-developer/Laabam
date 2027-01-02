import { useMemo, useState } from 'react'
import { Checkbox, SelectInput, TextArea, TextInput } from '../settings/ui.jsx'
import { PField, SearchSelect } from '../purchase/purchaseUi.jsx'
import {
  APPLICANT_SOURCES,
  CURRENCIES,
  GENDER_OPTIONS,
  INTERVIEW_STATUSES,
  INTERVIEW_TYPES,
  JOB_EMPLOYMENT_TYPES,
  JOB_STATUSES,
  MEETING_PROVIDERS,
  WORK_MODES,
  employeeLabel,
  isValidDdMmYyyy,
  nextCode,
  num,
  validateRequired,
} from './payrollData.js'
import {
  AddressSearch,
  FormActions,
  PayFormHeader,
  PayModal,
  PaySection,
  RichTextEditor,
  TagInput,
} from './payrollUi.jsx'

function htmlToText(html) {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

/* ------------------------------------------------------------------ */
/* Create Job Opening                                                 */
/* ------------------------------------------------------------------ */

export function JobOpeningForm({ record, jobOpenings = [], employees = [], departments = [], designations = [], onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    jobCode: record?.jobCode || nextCode(jobOpenings, 'jobCode', 'JOB', 4),
    title: record?.title || '',
    department: record?.department || '',
    designation: record?.designation || '',
    employmentType: record?.employmentType || 'Full-time',
    workMode: record?.workMode || 'On-site',
    location: record?.location || '',
    hiringManager: record?.hiringManager || '',
    description: record?.description || '',
    responsibilities: record?.responsibilities || '',
    qualifications: record?.qualifications || '',
    benefits: record?.benefits || '',
    skills: Array.isArray(record?.skills) ? record.skills : [],
    minExperience: record?.minExperience ?? '',
    maxExperience: record?.maxExperience ?? '',
    salaryCurrency: record?.salaryCurrency || 'INR',
    showSalaryOnPublicPage: !!record?.showSalaryOnPublicPage,
    minSalary: record?.minSalary ?? '',
    maxSalary: record?.maxSalary ?? '',
    openings: record?.openings ?? 1,
    status: record?.status || 'Draft',
    closesOn: record?.closesOn || '',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['title', 'employmentType', 'workMode', 'openings', 'status'])
    if (!htmlToText(draft.description)) next.description = 'Description is required.'
    if (next.openings === undefined && (!Number.isInteger(num(draft.openings)) || num(draft.openings) < 1)) next.openings = 'Openings must be at least 1.'
    if (draft.openings !== '' && (!Number.isInteger(num(draft.openings)) || num(draft.openings) < 1)) next.openings = 'Openings must be at least 1.'
    if (draft.closesOn && !isValidDdMmYyyy(draft.closesOn)) next.closesOn = 'Enter date as DD-MM-YYYY.'
    if (draft.minExperience !== '' && num(draft.minExperience) < 0) next.minExperience = 'Cannot be negative.'
    if (draft.maxExperience !== '' && num(draft.maxExperience) < 0) next.maxExperience = 'Cannot be negative.'
    if (draft.minExperience !== '' && draft.maxExperience !== '' && num(draft.maxExperience) < num(draft.minExperience)) {
      next.maxExperience = 'Max experience cannot be less than min experience.'
    }
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required job opening fields')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, title: draft.title.trim(), openings: num(draft.openings) }, record?.id)
      toast?.(record ? 'Job opening updated' : 'Job opening created')
    } catch (err) {
      toast?.(err?.message || 'Could not save job opening')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Job Opening' : 'Create Job Opening'}
        subtitle="Publish a vacancy with role details, required skills and compensation."
        number={draft.jobCode ? `Job Code ${draft.jobCode}` : undefined}
        backLabel="Back to Job Openings"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection title="Basic Information">
          <div className="pay-grid pay-grid-3">
            <PField label="Job Code" hint="Auto-generated sequence number.">
              <TextInput value={draft.jobCode} readOnly aria-label="Job Code" />
            </PField>
            <PField label="Job Title" required error={errors.title}>
              <TextInput value={draft.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Software Engineer" />
            </PField>
            <PField label="Department">
              <SelectInput value={draft.department} onChange={(e) => set('department', e.target.value)} placeholder="Select department" options={departments.map((d) => d.name)} />
            </PField>
            <PField label="Designation">
              <SelectInput value={draft.designation} onChange={(e) => set('designation', e.target.value)} placeholder="Select designation" options={designations.map((d) => d.name)} />
            </PField>
            <PField label="Employment Type" required error={errors.employmentType}>
              <SelectInput value={draft.employmentType} onChange={(e) => set('employmentType', e.target.value)} options={JOB_EMPLOYMENT_TYPES} />
            </PField>
            <PField label="Work Mode" required error={errors.workMode}>
              <SelectInput value={draft.workMode} onChange={(e) => set('workMode', e.target.value)} options={WORK_MODES} />
            </PField>
            <PField label="Location">
              <TextInput value={draft.location} onChange={(e) => set('location', e.target.value)} placeholder="Office or city location" />
            </PField>
            <PField label="Hiring Manager">
              <SearchSelect
                value={draft.hiringManager}
                onChange={(v) => set('hiringManager', v)}
                options={employees.map((e) => ({ value: String(e.id), label: employeeLabel(e) }))}
                placeholder="Select hiring manager"
                ariaLabel="Hiring Manager"
              />
            </PField>
          </div>
        </PaySection>

        <PaySection title="Job Details">
          <div className="pay-grid pay-grid-2">
            <div className="pay-span-2">
              <PField label="Description" required error={errors.description}>
                <RichTextEditor value={draft.description} onChange={(v) => set('description', v)} placeholder="Role overview..." ariaLabel="Description" />
              </PField>
            </div>
            <PField label="Responsibilities">
              <RichTextEditor value={draft.responsibilities} onChange={(v) => set('responsibilities', v)} placeholder="Key day-to-day job duties..." ariaLabel="Responsibilities" />
            </PField>
            <PField label="Qualifications">
              <RichTextEditor value={draft.qualifications} onChange={(v) => set('qualifications', v)} placeholder="Required education or technical qualifications..." ariaLabel="Qualifications" />
            </PField>
            <div className="pay-span-2">
              <PField label="Benefits">
                <RichTextEditor value={draft.benefits} onChange={(v) => set('benefits', v)} placeholder="Perks and employee benefits offered..." ariaLabel="Benefits" />
              </PField>
            </div>
          </div>
        </PaySection>

        <PaySection title="Skills Required">
          <TagInput value={draft.skills} onChange={(v) => set('skills', v)} placeholder="Type a required skill and press Enter or click Add" />
        </PaySection>

        <PaySection title="Experience & Compensation">
          <div className="pay-grid pay-grid-4">
            <PField label="Min Experience (Years)" error={errors.minExperience}>
              <TextInput type="number" min="0" step="0.5" value={draft.minExperience} onChange={(e) => set('minExperience', e.target.value)} placeholder="0" />
            </PField>
            <PField label="Max Experience (Years)" error={errors.maxExperience}>
              <TextInput type="number" min="0" step="0.5" value={draft.maxExperience} onChange={(e) => set('maxExperience', e.target.value)} placeholder="5" />
            </PField>
            <PField label="Salary Currency">
              <SelectInput value={draft.salaryCurrency} onChange={(e) => set('salaryCurrency', e.target.value)} options={CURRENCIES} />
            </PField>
            <div style={{ alignSelf: 'end', paddingBottom: 6 }}>
              <Checkbox checked={draft.showSalaryOnPublicPage} onChange={(v) => set('showSalaryOnPublicPage', v)} label="Show Salary on Public Page" />
            </div>
            <PField label="Min Salary">
              <TextInput type="number" min="0" step="0.01" value={draft.minSalary} onChange={(e) => set('minSalary', e.target.value)} placeholder="Minimum offered salary" />
            </PField>
            <PField label="Max Salary">
              <TextInput type="number" min="0" step="0.01" value={draft.maxSalary} onChange={(e) => set('maxSalary', e.target.value)} placeholder="Maximum offered salary" />
            </PField>
          </div>
        </PaySection>

        <PaySection title="Settings">
          <div className="pay-grid pay-grid-3">
            <PField label="Openings" required error={errors.openings}>
              <TextInput type="number" min="1" step="1" value={draft.openings} onChange={(e) => set('openings', e.target.value)} />
            </PField>
            <PField label="Status" required error={errors.status}>
              <SelectInput value={draft.status} onChange={(e) => set('status', e.target.value)} options={JOB_STATUSES} />
            </PField>
            <PField label="Closes On" error={errors.closesOn} hint="DD-MM-YYYY">
              <TextInput value={draft.closesOn} onChange={(e) => set('closesOn', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Create Job Opening" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Add Applicant                                                      */
/* ------------------------------------------------------------------ */

function emptyEducation() {
  return { id: `edu_${Date.now()}_${Math.random()}`, degree: '', institution: '', graduationYear: '' }
}

function parseGeoAddress(result) {
  const a = result?.address || {}
  const line = [a.house_number, a.road, a.neighbourhood, a.suburb].filter(Boolean).join(', ')
  const city = a.city || a.town || a.village || a.county || ''
  const state = a.state || ''
  const country = a.country || ''
  return { address: line || result?.display_name || '', city, state, country }
}

export function ApplicantForm({ record, applicants = [], onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    applicantNumber: record?.applicantNumber || nextCode(applicants, 'applicantNumber', 'APP', 5),
    firstName: record?.firstName || '',
    lastName: record?.lastName || '',
    email: record?.email || '',
    phone: record?.phone || '',
    dateOfBirth: record?.dateOfBirth || '',
    gender: record?.gender || '',
    source: record?.source || '',
    currentCompany: record?.currentCompany || '',
    currentDesignation: record?.currentDesignation || '',
    totalExperience: record?.totalExperience ?? '',
    currency: record?.currency || 'INR',
    currentSalary: record?.currentSalary ?? '',
    expectedSalary: record?.expectedSalary ?? '',
    linkedinUrl: record?.linkedinUrl || '',
    skills: Array.isArray(record?.skills) ? record.skills : [],
    education: Array.isArray(record?.education) && record.education.length ? record.education : [emptyEducation()],
    address: record?.address || '',
    city: record?.city || '',
    state: record?.state || '',
    country: record?.country || '',
    notes: record?.notes || '',
  }))
  const [searchText, setSearchText] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const updateEducation = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    }))
  }
  const addEducation = () => setDraft((prev) => ({ ...prev, education: [...prev.education, emptyEducation()] }))
  const removeEducation = (id) => setDraft((prev) => ({ ...prev, education: prev.education.filter((r) => r.id !== id) }))
  const handleAddress = (result) => {
    const geo = parseGeoAddress(result)
    setSearchText(result.display_name || '')
    setDraft((prev) => ({
      ...prev,
      address: prev.address || geo.address,
      city: prev.city || geo.city,
      state: prev.state || geo.state,
      country: prev.country || geo.country,
    }))
  }
  const save = async () => {
    const next = validateRequired(draft, ['firstName', 'lastName', 'email', 'phone'])
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) next.email = 'Enter a valid email.'
    if (draft.phone && !/^[\d+\-\s()]{7,20}$/.test(draft.phone.trim())) next.phone = 'Enter a valid phone number.'
    if (draft.dateOfBirth && !isValidDdMmYyyy(draft.dateOfBirth)) next.dateOfBirth = 'Enter date as DD-MM-YYYY.'
    if (draft.linkedinUrl && !/^https?:\/\//i.test(draft.linkedinUrl.trim())) next.linkedinUrl = 'Enter a valid URL (https://...).'
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required applicant fields')
      return
    }
    setSaving(true)
    try {
      await onSave(
        {
          ...draft,
          firstName: draft.firstName.trim(),
          lastName: draft.lastName.trim(),
          email: draft.email.trim(),
          phone: draft.phone.trim(),
          education: draft.education.filter((r) => r.degree || r.institution || r.graduationYear),
        },
        record?.id,
      )
      toast?.(record ? 'Applicant updated' : 'Applicant saved')
    } catch (err) {
      toast?.(err?.message || 'Could not save applicant')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Applicant' : 'Add Applicant'}
        subtitle="Build a candidate profile with personal, professional, skill and education details."
        number={draft.applicantNumber ? `Applicant # ${draft.applicantNumber}` : undefined}
        backLabel="Back to Applicants"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection title="Personal Information">
          <div className="pay-grid pay-grid-3">
            <PField label="Applicant #" hint="Auto-generated sequence number.">
              <TextInput value={draft.applicantNumber} readOnly aria-label="Applicant #" />
            </PField>
            <PField label="First Name" required error={errors.firstName}>
              <TextInput value={draft.firstName} onChange={(e) => set('firstName', e.target.value)} placeholder="Candidate first name" />
            </PField>
            <PField label="Last Name" required error={errors.lastName}>
              <TextInput value={draft.lastName} onChange={(e) => set('lastName', e.target.value)} placeholder="Candidate last name" />
            </PField>
            <PField label="Email" required error={errors.email}>
              <TextInput type="email" value={draft.email} onChange={(e) => set('email', e.target.value)} placeholder="candidate@email.com" />
            </PField>
            <PField label="Phone" required error={errors.phone}>
              <TextInput value={draft.phone} onChange={(e) => set('phone', e.target.value)} placeholder="Mobile or contact number" />
            </PField>
            <PField label="Date of Birth" error={errors.dateOfBirth} hint="DD-MM-YYYY">
              <TextInput value={draft.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} placeholder="DD-MM-YYYY" />
            </PField>
            <PField label="Gender">
              <SelectInput value={draft.gender} onChange={(e) => set('gender', e.target.value)} placeholder="Select" options={GENDER_OPTIONS} />
            </PField>
            <PField label="Source">
              <SelectInput value={draft.source} onChange={(e) => set('source', e.target.value)} placeholder="Select Source" options={APPLICANT_SOURCES} />
            </PField>
          </div>
        </PaySection>

        <PaySection title="Professional Information">
          <div className="pay-grid pay-grid-3">
            <PField label="Current Company">
              <TextInput value={draft.currentCompany} onChange={(e) => set('currentCompany', e.target.value)} placeholder="Current or most recent employer" />
            </PField>
            <PField label="Current Designation">
              <TextInput value={draft.currentDesignation} onChange={(e) => set('currentDesignation', e.target.value)} placeholder="Current job title" />
            </PField>
            <PField label="Total Experience (Years)">
              <TextInput type="number" min="0" step="0.5" value={draft.totalExperience} onChange={(e) => set('totalExperience', e.target.value)} placeholder="0" />
            </PField>
            <PField label="Currency">
              <SelectInput value={draft.currency} onChange={(e) => set('currency', e.target.value)} options={CURRENCIES} />
            </PField>
            <PField label="Current Salary">
              <TextInput type="number" min="0" step="0.01" value={draft.currentSalary} onChange={(e) => set('currentSalary', e.target.value)} placeholder="Current annual/monthly CTC" />
            </PField>
            <PField label="Expected Salary">
              <TextInput type="number" min="0" step="0.01" value={draft.expectedSalary} onChange={(e) => set('expectedSalary', e.target.value)} placeholder="Expected compensation" />
            </PField>
            <div className="pay-span-3">
              <PField label="LinkedIn URL" error={errors.linkedinUrl}>
                <TextInput value={draft.linkedinUrl} onChange={(e) => set('linkedinUrl', e.target.value)} placeholder="https://linkedin.com/in/username" />
              </PField>
            </div>
          </div>
        </PaySection>

        <PaySection title="Skills">
          <TagInput value={draft.skills} onChange={(v) => set('skills', v)} placeholder="Type a skill and press Enter or click Add" />
        </PaySection>

        <PaySection
          title="Education"
          actions={
            <button type="button" className="set-btn is-soft is-sm" onClick={addEducation}>+ Add</button>
          }
        >
          <div className="pay-selected-list">
            {draft.education.map((row) => (
              <div className="pay-selected-row" key={row.id} style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.2fr) 120px 32px' }}>
                <TextInput value={row.degree} onChange={(e) => updateEducation(row.id, { degree: e.target.value })} placeholder="Degree" aria-label="Degree" />
                <TextInput value={row.institution} onChange={(e) => updateEducation(row.id, { institution: e.target.value })} placeholder="Institution" aria-label="Institution" />
                <TextInput value={row.graduationYear} onChange={(e) => updateEducation(row.id, { graduationYear: e.target.value })} placeholder="Graduation Year" aria-label="Graduation Year" />
                <button type="button" className="set-iconbtn is-danger" onClick={() => removeEducation(row.id)} aria-label="Remove education">×</button>
              </div>
            ))}
          </div>
        </PaySection>

        <PaySection title="Address & Notes">
          <div className="pay-grid pay-grid-2">
            <div className="pay-span-2">
              <PField label="Search Address" hint="Type an address to auto-fill location fields, or fill manually below.">
                <AddressSearch label="Search Address" value={searchText} onChange={setSearchText} onSelect={handleAddress} />
              </PField>
            </div>
            <div className="pay-span-2">
              <PField label="Address">
                <TextInput value={draft.address} onChange={(e) => set('address', e.target.value)} placeholder="Street address details" />
              </PField>
            </div>
            <PField label="City">
              <TextInput value={draft.city} onChange={(e) => set('city', e.target.value)} placeholder="City" />
            </PField>
            <PField label="State">
              <TextInput value={draft.state} onChange={(e) => set('state', e.target.value)} placeholder="State / province" />
            </PField>
            <PField label="Country">
              <TextInput value={draft.country} onChange={(e) => set('country', e.target.value)} placeholder="Country" />
            </PField>
            <div className="pay-span-2">
              <PField label="Notes">
                <TextArea rows={3} value={draft.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Optional recruiter notes or screening remarks" />
              </PField>
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Save Applicant" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* New Application                                                    */
/* ------------------------------------------------------------------ */

export function applicantName(applicant) {
  return `${applicant?.firstName || ''} ${applicant?.lastName || ''}`.trim() || 'Unnamed Applicant'
}

export function ApplicationForm({ record, applicants = [], applications = [], jobOpenings = [], stages = [], onSave, onCancel, toast }) {
  const [draft, setDraft] = useState(() => ({
    applicationNumber: record?.applicationNumber || nextCode(applications, 'applicationNumber', 'JAPP', 6),
    applicant: record?.applicant || '',
    jobOpening: record?.jobOpening || '',
    initialStage: record?.initialStage || 'Default (New)',
    source: record?.source || '',
    coverLetter: record?.coverLetter || '',
    internalNotes: record?.internalNotes || '',
    stage: record?.stage || 'New',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const stageOptions = useMemo(() => {
    const names = stages.map((s) => s.name).filter(Boolean)
    const base = ['Default (New)', ...names.filter((n) => n !== 'Default (New)')]
    return base
  }, [stages])
  const save = async () => {
    const next = validateRequired(draft, ['applicant'])
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Applicant is required')
      return
    }
    setSaving(true)
    try {
      const stageName = String(draft.initialStage || '').replace(/^Default \(New\)$/i, 'New')
      await onSave(
        {
          ...draft,
          jobOpening: draft.jobOpening || 'General Application',
          stage: stageName || 'New',
        },
        record?.id,
      )
      toast?.(record ? 'Application updated' : 'Application created')
    } catch (err) {
      toast?.(err?.message || 'Could not save application')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Application' : 'New Application'}
        subtitle="Link an applicant to a job opening and start them in the hiring pipeline."
        number={draft.applicationNumber ? `Application # ${draft.applicationNumber}` : undefined}
        backLabel="Back to Applications"
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection title="Application Details">
          <div className="pay-grid pay-grid-2">
            <PField label="Application #" hint="Auto-generated sequence number.">
              <TextInput value={draft.applicationNumber} readOnly aria-label="Application #" />
            </PField>
            <PField label="Applicant" required error={errors.applicant}>
              <SearchSelect
                value={draft.applicant}
                onChange={(v) => set('applicant', v)}
                options={applicants.map((a) => ({ value: String(a.id), label: `${applicantName(a)}${a.email ? ` · ${a.email}` : ''}`, sublabel: a.applicantNumber || '' }))}
                placeholder="Select Applicant"
                ariaLabel="Applicant"
              />
            </PField>
            <PField label="Job Opening" hint="Leave blank for a General Application.">
              <SearchSelect
                value={draft.jobOpening === 'General Application' ? '' : draft.jobOpening}
                onChange={(v) => set('jobOpening', v)}
                options={[{ value: '', label: 'General Application (No specific job)' }, ...jobOpenings.map((j) => ({ value: String(j.id), label: `${j.jobCode || j.docNumber} · ${j.title}` }))]}
                placeholder="General Application (No specific job)"
                ariaLabel="Job Opening"
              />
            </PField>
            <PField label="Initial Stage">
              <SelectInput value={draft.initialStage} onChange={(e) => set('initialStage', e.target.value)} options={stageOptions} />
            </PField>
            <PField label="Source">
              <SelectInput value={draft.source} onChange={(e) => set('source', e.target.value)} placeholder="Select Source" options={APPLICANT_SOURCES} />
            </PField>
          </div>
        </PaySection>
        <PaySection title="Additional Information">
          <div className="pay-grid pay-grid-2">
            <div className="pay-span-2">
              <PField label="Cover Letter">
                <TextArea rows={4} value={draft.coverLetter} onChange={(e) => set('coverLetter', e.target.value)} placeholder="Candidate's cover letter or application statement" />
              </PField>
            </div>
            <div className="pay-span-2">
              <PField label="Internal Notes">
                <TextArea rows={3} value={draft.internalNotes} onChange={(e) => set('internalNotes', e.target.value)} placeholder="Private HR or recruiter remarks" />
              </PField>
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Create Application" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Schedule Interview                                                 */
/* ------------------------------------------------------------------ */

export function InterviewForm({ record, applications = [], applicants = [], jobOpenings = [], onSave, onCancel, toast, fromCalendar = false }) {
  const [draft, setDraft] = useState(() => ({
    application: record?.application || '',
    roundName: record?.roundName || '',
    interviewType: record?.interviewType || 'Video Call',
    scheduledAt: record?.scheduledAt || '',
    duration: record?.duration ?? 60,
    location: record?.location || '',
    meetingLink: record?.meetingLink || '',
    meetingProvider: record?.meetingProvider || 'None',
    interviewerName: record?.interviewerName || '',
    interviewerEmail: record?.interviewerEmail || '',
    notes: record?.notes || '',
    status: record?.status || 'Scheduled',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }
  const applicationLabel = (app) => {
    const applicant = applicants.find((a) => String(a.id) === String(app.applicant))
    const job = jobOpenings.find((j) => String(j.id) === String(app.jobOpening))
    return `${app.applicationNumber || app.docNumber || 'Application'} · ${applicantName(applicant)}${job ? ` · ${job.title}` : ''}`
  }
  const save = async () => {
    const next = validateRequired(draft, ['application', 'roundName', 'interviewType', 'scheduledAt'])
    if (draft.scheduledAt) {
      const [datePart, timePart] = draft.scheduledAt.trim().split(/\s+/)
      if (!isValidDdMmYyyy(datePart) || !/^\d{1,2}:\d{2}\s?(AM|PM)?$/i.test(timePart || '')) {
        next.scheduledAt = 'Enter date and time as DD-MM-YYYY HH:MM.'
      }
    }
    if (draft.duration !== '' && num(draft.duration) <= 0) next.duration = 'Duration must be greater than 0.'
    if (draft.interviewerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.interviewerEmail.trim())) {
      next.interviewerEmail = 'Enter a valid email address.'
    }
    if (draft.meetingLink && !/^https?:\/\//i.test(draft.meetingLink.trim())) {
      next.meetingLink = 'Enter a valid meeting URL (https://...).'
    }
    setErrors(next)
    if (Object.keys(next).length) {
      toast?.('Please fill all required interview fields')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...draft, roundName: draft.roundName.trim(), duration: num(draft.duration) }, record?.id)
      toast?.(record ? 'Interview updated' : 'Interview scheduled')
    } catch (err) {
      toast?.(err?.message || 'Could not schedule interview')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="set-page pur-view pay-view">
      <PayFormHeader
        title={record ? 'Edit Interview' : 'Schedule Interview'}
        subtitle="Plan a candidate interview round, interviewers and meeting details."
        number={record?.interviewNumber ? `Interview # ${record.interviewNumber}` : undefined}
        backLabel={fromCalendar ? 'Back to Calendar' : 'Back to Interviews'}
        onBack={onCancel}
      />
      <div className="pay-form-stack">
        <PaySection title="Interview Details">
          <div className="pay-grid pay-grid-3">
            <div className="pay-span-2">
              <PField label="Application" required error={errors.application}>
                <SearchSelect
                  value={draft.application}
                  onChange={(v) => set('application', v)}
                  options={applications.map((a) => ({ value: String(a.id), label: applicationLabel(a) }))}
                  placeholder="Select Application"
                  ariaLabel="Application"
                />
              </PField>
            </div>
            <PField label="Round Name" required error={errors.roundName}>
              <TextInput value={draft.roundName} onChange={(e) => set('roundName', e.target.value)} placeholder="e.g. Technical Round" />
            </PField>
            <PField label="Interview Type" required error={errors.interviewType}>
              <SelectInput value={draft.interviewType} onChange={(e) => set('interviewType', e.target.value)} options={INTERVIEW_TYPES} />
            </PField>
            <PField label="Scheduled At" required error={errors.scheduledAt} hint="dd-mm-yyyy --:--">
              <TextInput value={draft.scheduledAt} onChange={(e) => set('scheduledAt', e.target.value)} placeholder="DD-MM-YYYY 10:30 AM" />
            </PField>
            <PField label="Duration (minutes)" error={errors.duration}>
              <TextInput type="number" min="1" step="5" value={draft.duration} onChange={(e) => set('duration', e.target.value)} />
            </PField>
            {record && (
              <PField label="Status">
                <SelectInput value={draft.status} onChange={(e) => set('status', e.target.value)} options={INTERVIEW_STATUSES} />
              </PField>
            )}
          </div>
        </PaySection>
        <PaySection title="Location & Meeting">
          <div className="pay-grid pay-grid-3">
            <PField label="Location">
              <TextInput value={draft.location} onChange={(e) => set('location', e.target.value)} placeholder="Office address or room" />
            </PField>
            <PField label="Meeting Link" error={errors.meetingLink}>
              <TextInput value={draft.meetingLink} onChange={(e) => set('meetingLink', e.target.value)} placeholder="https://..." />
            </PField>
            <PField label="Meeting Provider">
              <SelectInput value={draft.meetingProvider} onChange={(e) => set('meetingProvider', e.target.value)} options={MEETING_PROVIDERS} />
            </PField>
          </div>
        </PaySection>
        <PaySection title="Interviewer & Notes">
          <div className="pay-grid pay-grid-2">
            <PField label="Interviewer Name">
              <TextInput value={draft.interviewerName} onChange={(e) => set('interviewerName', e.target.value)} placeholder="Assigned interviewer" />
            </PField>
            <PField label="Interviewer Email" error={errors.interviewerEmail}>
              <TextInput type="email" value={draft.interviewerEmail} onChange={(e) => set('interviewerEmail', e.target.value)} placeholder="interviewer@company.com" />
            </PField>
            <div className="pay-span-2">
              <PField label="Notes">
                <TextArea rows={3} value={draft.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Optional instructions, evaluation focus areas or preparation notes" />
              </PField>
            </div>
          </div>
          <FormActions onCancel={onCancel} onSubmit={save} saving={saving} submitLabel="Schedule Interview" />
        </PaySection>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Add Recruitment Stage modal                                        */
/* ------------------------------------------------------------------ */

export function StageModal({ open, onClose, record, onSave, toast }) {
  const [name, setName] = useState(record?.name || '')
  const [color, setColor] = useState(record?.color || '#3B82F6')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!name.trim()) {
      setError('Name is required.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave({ name: name.trim(), color: color || '#3B82F6' }, record?.id)
      toast?.(record ? 'Stage updated' : 'Stage created')
      onClose()
    } catch (err) {
      setError(err?.message || 'Could not save stage.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <PayModal
      open={open}
      onClose={onClose}
      title={record ? 'Edit Stage' : 'Add Stage'}
      size="sm"
      onSave={save}
      saveLabel={record ? 'Save' : 'Create'}
      saving={saving}
      cancelLabel="Cancel"
    >
      <div className="pay-modal-form">
        <PField label="Name" required error={error}>
          <TextInput value={name} onChange={(e) => { setName(e.target.value); setError('') }} placeholder="e.g. Portfolio Review, Final Panel" />
        </PField>
        <PField label="Color">
          <div className="pay-colour-row">
            <input type="color" className="pay-colour-swatch" value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#3B82F6'} onChange={(e) => setColor(e.target.value)} aria-label="Stage colour picker" />
            <TextInput value={color} onChange={(e) => setColor(e.target.value)} placeholder="#3B82F6" />
          </div>
        </PField>
      </div>
    </PayModal>
  )
}
