import { useState } from 'react'
import {
  Badge,
  Card,
  Checkbox,
  DateInput,
  Field,
  Grid,
  InfoBanner,
  NumberInput,
  SelectInput,
  SetPage,
  TextArea,
  TextInput,
  TrashIcon,
  IconButton,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import { PlusIcon } from '../icons.jsx'

/* ============================================================
   II.C Employee Settings
   ============================================================ */

const FIELD_GROUPS = [
  {
    id: 'personal',
    name: 'Personal details',
    fields: [
      { label: 'First name', req: true },
      { label: 'Last name', req: true },
      { label: 'Date of birth' },
      { label: 'Emergency contact' },
      { label: 'Preferred communication language' },
      { label: 'Profile photo' },
    ],
  },
  {
    id: 'contact',
    name: 'Contact details',
    fields: [
      { label: 'Mobile number', req: true },
      { label: 'Email address', req: true },
      { label: 'Work email' },
      { label: 'Alternate phone' },
    ],
  },
  {
    id: 'address',
    name: 'Residential address',
    fields: [{ label: 'Street address' }, { label: 'City / town' }, { label: 'State' }, { label: 'Postal code' }],
  },
  {
    id: 'emergency',
    name: 'Emergency contact',
    fields: [{ label: 'Contact name' }, { label: 'Relationship' }, { label: 'Contact phone' }],
  },
  {
    id: 'identity',
    name: 'Identity',
    fields: [{ label: 'PAN number' }, { label: 'Aadhaar number' }, { label: 'Passport number' }],
  },
  {
    id: 'licences',
    name: 'Licences, checks and certificates',
    fields: [
      { label: "Driver's licence" },
      { label: 'Driving Instructor Authority (DIA)' },
      { label: 'Working With Children Check (WWCC)' },
      { label: 'Police check' },
      { label: 'First aid certificate (HLTAID011)' },
      { label: 'Public liability (PL) insurance' },
    ],
  },
  {
    id: 'vehicle',
    name: 'Vehicle',
    fields: [{ label: 'Vehicle registration' }, { label: 'Vehicle insurance' }],
  },
  {
    id: 'bank',
    name: 'Bank account (EFT)',
    fields: [{ label: 'Bank name' }, { label: 'Account number' }, { label: 'IFSC code' }],
  },
]

const TOTAL_FIELDS = FIELD_GROUPS.reduce((total, group) => total + group.fields.length, 0)

function buildRequirements(source) {
  const out = {}
  FIELD_GROUPS.forEach((group) => {
    group.fields.forEach((field, index) => {
      const key = `${group.id}.${index}`
      const existing = source?.[key]
      out[key] = existing ? { ask: !!existing.ask, required: !!existing.required } : { ask: true, required: !!field.req }
    })
  })
  return out
}

const EMPTY_POLICY = { insurer: '', policyNumber: '', coverage: '', validFrom: '', expiry: '' }

const EMPLOYEE_SEED = {
  askComplete: true,
  approvalDays: 3,
  remindSubmitted: true,
  remindEvery: 2,
  maxReminders: 5,
  secondReminderReject: true,
  remindExpiry: true,
  daysBeforeExpiry: 30,
  inviteEmail: true,
  inviteSms: false,
  smsEndpoint: '',
  smsHeader: '',
  smsPayload: '{\n  "to": "{{phone}}",\n  "message": "{{message}}"\n}',
  holdChanges: false,
  askOnInvitation: true,
  salaryCurrency: 'INR',
  policies: { pi: { ...EMPTY_POLICY }, pl: { ...EMPTY_POLICY } },
  customPolicies: [],
  requirements: {},
}

const SALARY_CURRENCIES = [
  { value: 'INR', label: 'INR - Indian Rupee (₹)' },
  { value: 'USD', label: 'USD - US Dollar ($)' },
  { value: 'AED', label: 'AED - UAE Dirham (د.إ)' },
  { value: 'GBP', label: 'GBP - British Pound (£)' },
  { value: 'SGD', label: 'SGD - Singapore Dollar (S$)' },
  { value: 'AUD', label: 'AUD - Australian Dollar (A$)' },
]

function PolicyFields({ title, badge, value, onChange }) {
  const set = (key, next) => onChange({ ...value, [key]: next })
  return (
    <div className="set-policy-card">
      <div className="set-policy-head">
        <strong>{title}</strong>
        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
      </div>
      <Grid cols={2}>
        <Field label="Insurer">
          <TextInput value={value.insurer} placeholder="e.g. ICICI Lombard" onChange={(event) => set('insurer', event.target.value)} />
        </Field>
        <Field label="Policy number">
          <TextInput value={value.policyNumber} placeholder="e.g. PL-2026-00123" onChange={(event) => set('policyNumber', event.target.value)} />
        </Field>
        <Field label="Coverage amount">
          <NumberInput min="0" value={value.coverage} placeholder="0" onChange={(event) => set('coverage', event.target.value)} />
        </Field>
        <div className="set-policy-dates">
          <Field label="Valid from" hint="dd/mm/yyyy">
            <DateInput value={value.validFrom} onChange={(event) => set('validFrom', event.target.value)} />
          </Field>
          <Field label="Expiry" hint="dd/mm/yyyy">
            <DateInput value={value.expiry} onChange={(event) => set('expiry', event.target.value)} />
          </Field>
        </div>
      </Grid>
    </div>
  )
}

export default function EmployeeSettings() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('employeeSettings', EMPLOYEE_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => ({
    ...EMPLOYEE_SEED,
    ...saved,
    policies: { pi: { ...EMPTY_POLICY, ...saved.policies?.pi }, pl: { ...EMPTY_POLICY, ...saved.policies?.pl } },
    customPolicies: saved.customPolicies || [],
    requirements: buildRequirements(saved.requirements),
  }))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft({
      ...EMPLOYEE_SEED,
      ...saved,
      policies: { pi: { ...EMPTY_POLICY, ...saved.policies?.pi }, pl: { ...EMPTY_POLICY, ...saved.policies?.pl } },
      customPolicies: saved.customPolicies || [],
      requirements: buildRequirements(saved.requirements),
    })
  }

  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))

  const setReq = (key, field, value) => {
    setDraft((prev) => ({
      ...prev,
      requirements: {
        ...prev.requirements,
        [key]: { ...(prev.requirements[key] || { ask: true, required: false }), [field]: value },
      },
    }))
  }

  const setCustomPolicy = (id, next) => {
    setDraft((prev) => ({ ...prev, customPolicies: prev.customPolicies.map((item) => (item.id === id ? next : item)) }))
  }

  const addPolicy = () => {
    setDraft((prev) => ({ ...prev, customPolicies: [...prev.customPolicies, { ...EMPTY_POLICY, id: uid('policy'), name: '' }] }))
  }

  const removePolicy = (id) => {
    setDraft((prev) => ({ ...prev, customPolicies: prev.customPolicies.filter((item) => item.id !== id) }))
  }

  const save = async () => {
    const synced = await setSaved(draft)
    toast?.(
      synced
        ? 'Employee settings saved'
        : 'Employee settings could not sync to the server — saved on this device only',
    )
  }

  const requiredCount = Object.values(draft.requirements).filter((item) => item.required).length

  return (
    <SetPage
      title="Employee Settings"
      subtitle="Onboarding, documents and profile rules for your team."
    >
      <Card title="Employee onboarding" subtitle="What new team members are asked for, and how they are reminded.">
        <div className="set-stack">
          <Checkbox
            checked={draft.askComplete}
            onChange={(value) => set('askComplete', value)}
            label="Ask employees to complete their profile"
          />
          <Grid cols={2}>
            <Field label="Approval wait time (days)" hint="How long a submitted profile waits for approval before it is auto-approved.">
              <NumberInput min="0" value={draft.approvalDays} onChange={(event) => set('approvalDays', Number(event.target.value))} />
            </Field>
          </Grid>
          <div className="set-toggle-panel">
            <Checkbox
              checked={draft.remindSubmitted}
              onChange={(value) => set('remindSubmitted', value)}
              label="Remind employees until their profile is submitted"
            />
            {draft.remindSubmitted && (
              <Grid cols={3} className="set-indent">
                <Field label="Remind every (days)">
                  <NumberInput min="1" value={draft.remindEvery} onChange={(event) => set('remindEvery', Number(event.target.value))} />
                </Field>
                <Field label="Maximum reminders">
                  <NumberInput min="1" value={draft.maxReminders} onChange={(event) => set('maxReminders', Number(event.target.value))} />
                </Field>
              </Grid>
            )}
            <Checkbox
              checked={draft.secondReminderReject}
              onChange={(value) => set('secondReminderReject', value)}
              label="Send a second reminder if a document is rejected"
            />
          </div>
          <div className="set-toggle-panel">
            <Checkbox
              checked={draft.remindExpiry}
              onChange={(value) => set('remindExpiry', value)}
              label="Remind employees before their documents expire"
            />
            {draft.remindExpiry && (
              <Grid cols={3} className="set-indent">
                <Field label="Days before expiry">
                  <NumberInput min="1" value={draft.daysBeforeExpiry} onChange={(event) => set('daysBeforeExpiry', Number(event.target.value))} />
                </Field>
              </Grid>
            )}
          </div>

          <div className="set-field">
            <span className="set-label">We send invitations by:</span>
            <div className="set-check-stack">
              <Checkbox checked={draft.inviteEmail} onChange={(value) => set('inviteEmail', value)} label="Email" />
              <Checkbox
                checked={draft.inviteSms}
                onChange={(value) => set('inviteSms', value)}
                label="SMS, through our own SMS gateway"
              />
            </div>
            {draft.inviteSms && (
              <div className="set-subpanel">
                <Grid cols={2}>
                  <Field label="Gateway endpoint URL" className="set-span-2">
                    <TextInput
                      value={draft.smsEndpoint}
                      placeholder="https://sms.yourgateway.com/send"
                      onChange={(event) => set('smsEndpoint', event.target.value)}
                    />
                  </Field>
                  <Field label="Authorization header" className="set-span-2">
                    <TextInput
                      value={draft.smsHeader}
                      placeholder="Bearer your-api-key"
                      onChange={(event) => set('smsHeader', event.target.value)}
                    />
                  </Field>
                  <Field label="Payload template" className="set-span-2" hint="Use {{phone}} and {{message}} as placeholders.">
                    <TextArea rows={4} mono value={draft.smsPayload} onChange={(event) => set('smsPayload', event.target.value)} />
                  </Field>
                </Grid>
              </div>
            )}
          </div>

          <Checkbox
            checked={draft.holdChanges}
            onChange={(value) => set('holdChanges', value)}
            label="Hold profile changes for approval"
          />
          <Checkbox
            checked={draft.askOnInvitation}
            onChange={(value) => set('askOnInvitation', value)}
            label="Ask employees to complete their profile (on invitation)"
          />
        </div>
      </Card>

      <Card title="Currency used for staff salaries">
        <Grid cols={2}>
          <Field label="Salary currency">
            <SelectInput value={draft.salaryCurrency} options={SALARY_CURRENCIES} onChange={(event) => set('salaryCurrency', event.target.value)} />
          </Field>
        </Grid>
      </Card>

      <Card title="Staff documents (Insurance Policies)" subtitle="Policies kept on file for staff who need cover on the job.">
        <div className="set-stack">
          <PolicyFields
            title="Professional Indemnity (PI)"
            badge={{ label: 'PI', tone: 'cyan' }}
            value={draft.policies.pi}
            onChange={(next) => set('policies', { ...draft.policies, pi: next })}
          />
          <PolicyFields
            title="Public Liability (PL)"
            badge={{ label: 'PL', tone: 'purple' }}
            value={draft.policies.pl}
            onChange={(next) => set('policies', { ...draft.policies, pl: next })}
          />
          {draft.customPolicies.map((policy, index) => (
            <div key={policy.id} className="set-policy-custom">
              <div className="set-policy-custom-head">
                <Field label={`Policy ${index + 3} name`}>
                  <TextInput
                    value={policy.name}
                    placeholder="e.g. WorkCover"
                    onChange={(event) => setCustomPolicy(policy.id, { ...policy, name: event.target.value })}
                  />
                </Field>
                <IconButton label="Remove policy" tone="danger" onClick={() => removePolicy(policy.id)}>
                  <TrashIcon size={15} />
                </IconButton>
              </div>
              <PolicyFields title={policy.name || `Additional policy ${index + 3}`} value={policy} onChange={(next) => setCustomPolicy(policy.id, { ...next, id: policy.id, name: next.name ?? policy.name })} />
            </div>
          ))}
          <div>
            <button type="button" className="set-link" onClick={addPolicy}>
              <PlusIcon size={14} /> Add another policy
            </button>
          </div>
        </div>
      </Card>

      <Card
        title="Profile Field Requirements"
        subtitle="Choose which fields employees are asked for during onboarding, and which are mandatory."
        actions={<Badge tone="cyan">{requiredCount} required · {TOTAL_FIELDS} fields</Badge>}
        pad={false}
      >
        <div className="set-table-wrap">
          <table className="set-table set-req-table">
            <thead>
              <tr>
                <th>Field</th>
                <th className="is-center">Ask on onboarding</th>
                <th className="is-center">Required</th>
              </tr>
            </thead>
            {FIELD_GROUPS.map((group) => (
              <tbody key={group.id}>
                <tr className="set-group-row">
                  <td colSpan={3}>{group.name}</td>
                </tr>
                {group.fields.map((field, index) => {
                  const key = `${group.id}.${index}`
                  const state = draft.requirements[key] || { ask: true, required: false }
                  return (
                    <tr key={key}>
                      <td>{field.label}</td>
                      <td className="is-center">
                        <Checkbox checked={state.ask} onChange={(value) => setReq(key, 'ask', value)} label="" />
                      </td>
                      <td className="is-center">
                        <Checkbox
                          checked={state.required}
                          disabled={!state.ask}
                          onChange={(value) => setReq(key, 'required', value)}
                          label=""
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            ))}
          </table>
        </div>
      </Card>

      <InfoBanner tone="tip">
        Required fields must be filled before an employee can submit their profile. Fields not asked on onboarding stay
        hidden until someone from HR fills them in.
      </InfoBanner>

      <div className="set-form-actions">
        <button type="button" className="set-btn is-primary" onClick={save}>
          Save
        </button>
      </div>
    </SetPage>
  )
}
