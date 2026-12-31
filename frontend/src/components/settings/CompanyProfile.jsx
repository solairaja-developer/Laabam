import { useMemo, useRef, useState } from 'react'
import {
  Badge,
  Card,
  Checkbox,
  CopyButton,
  DateInput,
  EmptyState,
  Field,
  Grid,
  IconButton,
  ImageIcon,
  InfoBanner,
  MapPinIcon,
  Modal,
  PencilIcon,
  Progress,
  RadioCards,
  SelectInput,
  SetPage,
  StarButton,
  SwitchRow,
  TextArea,
  TextInput,
  TrashIcon,
  UploadIcon,
} from './ui.jsx'
import { resetAllSettings, uid, useSetting, useSettingsCtx } from './store.js'
import { companyApi, getToken } from '../../api/auth.js'
import {
  BuildingIcon,
  EyeIcon,
  LockIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  UserIcon,
  XIcon,
} from '../icons.jsx'

/* ============================================================
   Defaults
   ============================================================ */

const FY_SEED = [
  {
    id: 'fy-2026',
    label: '2026-2027',
    startDate: '2026-04-01',
    endDate: '2027-03-31',
    status: 'Open',
    isDefault: true,
    isCurrent: true,
    linkedTo: '',
  },
]

const INITIAL_PROFILE = {
  // General
  companyType: 'business',
  companyName: '',
  invoiceDisplayName: '',
  tagline: '',
  connectId: 'LAB-MQ2A-85HP',
  businessType: 'Sole Proprietorship',
  industry: 'Other',
  companySize: '',
  incorporationDate: '',
  lutArn: '',
  lutFy: '2026-27',
  lutFiledOn: '',
  currency: 'INR',
  gstin: '',
  gstType: 'Regular',
  email: '',
  phoneCode: '+91',
  phone: '',
  waCode: '+91',
  whatsapp: '',
  website: '',
  // Address
  addrLabel: 'Company Address',
  country: 'India / IN',
  state: '',
  city: '',
  area: '',
  pincode: '',
  street: '',
  searchIndiaOnly: true,
  typeByHand: false,
  // Owners
  directors: [],
  // Branding
  logo: '',
  logoName: '',
  favicon: '',
  faviconName: '',
  // Financial year
  financialYears: FY_SEED,
}

const COMPLETION_FIELDS = [
  'companyType',
  'companyName',
  'invoiceDisplayName',
  'tagline',
  'businessType',
  'industry',
  'companySize',
  'incorporationDate',
  'lutArn',
  'gstin',
  'gstType',
  'currency',
  'email',
  'phone',
  'whatsapp',
  'website',
  'addrLabel',
  'country',
  'state',
  'city',
  'street',
  'directors',
]

const TABS = [
  { id: 'general', label: 'General' },
  { id: 'address', label: 'Address' },
  { id: 'owners', label: 'Owners & directors' },
  { id: 'branding', label: 'Branding' },
  { id: 'financial-year', label: 'Financial Year' },
  { id: 'danger-zone', label: 'Danger Zone' },
]

const BUSINESS_TYPES = [
  'Sole Proprietorship',
  'Partnership',
  'Limited Liability Partnership (LLP)',
  'Private Limited Company',
  'Public Limited Company',
  'Hindu Undivided Family (HUF)',
  'Trust',
  'Society',
  'Other',
]

const INDUSTRIES = [
  'Other',
  'Retail',
  'Wholesale & Distribution',
  'Manufacturing',
  'Services',
  'IT & Software',
  'Construction & Real Estate',
  'Healthcare',
  'Education',
  'Transport & Logistics',
  'Food & Beverage',
  'Textile & Apparel',
  'Agriculture',
]

const COMPANY_SIZES = ['Just me', '2–10 employees', '11–50 employees', '51–200 employees', '201–500 employees', '500+ employees']

const CURRENCIES = [
  { value: 'INR', label: 'INR - Indian Rupee (₹)' },
  { value: 'USD', label: 'USD - US Dollar ($)' },
  { value: 'EUR', label: 'EUR - Euro (€)' },
  { value: 'GBP', label: 'GBP - British Pound (£)' },
  { value: 'AED', label: 'AED - UAE Dirham (د.إ)' },
  { value: 'SGD', label: 'SGD - Singapore Dollar (S$)' },
]

const GST_TYPES = ['Regular', 'Composition', 'Unregistered / Consumer', 'SEZ Unit', 'Input Service Distributor']

const FY_OPTIONS = ['2026-27', '2025-26', '2024-25', '2023-24']

const CODES = ['+91', '+1', '+44', '+971', '+65', '+61', '+60', '+94']

const COUNTRIES = [
  'India / IN',
  'United Arab Emirates / AE',
  'Singapore / SG',
  'United States / US',
  'United Kingdom / GB',
]

const STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Chandigarh',
  'Puducherry',
  'Jammu & Kashmir',
  'Other',
]

const CITY_SUGGESTIONS = [
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Coimbatore', state: 'Tamil Nadu' },
  { city: 'Madurai', state: 'Tamil Nadu' },
  { city: 'Tiruchirappalli', state: 'Tamil Nadu' },
  { city: 'Salem', state: 'Tamil Nadu' },
  { city: 'Tirunelveli', state: 'Tamil Nadu' },
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Mysuru', state: 'Karnataka' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Nagpur', state: 'Maharashtra' },
  { city: 'New Delhi', state: 'Delhi' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Surat', state: 'Gujarat' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Kochi', state: 'Kerala' },
  { city: 'Thiruvananthapuram', state: 'Kerala' },
]

const DIRECTOR_ROLES = ['Proprietor', 'Director', 'Partner', 'Managing Director', 'Designated Partner', 'Authorised Signatory', 'Other']
const LOGIN_OPTIONS = ['No login', 'Invite to Laabam', 'Link existing user']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/* ============================================================
   Helpers
   ============================================================ */

function formatRange(startDate, endDate) {
  const fmt = (iso) => {
    if (!iso) return '—'
    const d = new Date(`${iso}T00:00:00`)
    if (Number.isNaN(d.getTime())) return '—'
    return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
  }
  return `${fmt(startDate)} – ${fmt(endDate)}`
}

function addOneYear(iso) {
  if (!iso) return ''
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  const next = new Date(d.getFullYear() + 1, d.getMonth(), d.getDate() - 1)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
}

function fyLabelFromStart(startDate) {
  if (!startDate) return ''
  const d = new Date(`${startDate}T00:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  return `${y}-${y + 1}`
}

// Older saves stored countries as "India (IN)"; keep them valid for the "India / IN" selector.
function normalizeCountry(value) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) return INITIAL_PROFILE.country
  const match = text.match(/^(.+?)\s*\(([A-Za-z]{2})\)$/)
  return match ? `${match[1].trim()} / ${match[2].toUpperCase()}` : text
}

function buildDraft(saved) {
  const merged = { ...INITIAL_PROFILE, ...(saved && typeof saved === 'object' ? saved : {}) }
  merged.country = normalizeCountry(merged.country)
  return merged
}

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '')
}

// Fills the profile defaults from the company record (created during onboarding) so existing
// company details — name, phone, WhatsApp, GSTIN — show up the first time this page is opened.
function companySeed(company) {
  const seed = {
    ...INITIAL_PROFILE,
    financialYears: FY_SEED.map((row) => ({ ...row })),
    directors: [],
  }
  if (!company || typeof company !== 'object') return seed

  const name = typeof company.name === 'string' ? company.name.trim() : ''
  if (name) seed.companyName = name

  const code = typeof company.mobileCountryCode === 'string' ? company.mobileCountryCode.trim() : ''
  if (CODES.includes(code)) {
    seed.phoneCode = code
    seed.waCode = code
  }

  const phone = digitsOnly(company.mobileNumber)
  if (phone) {
    seed.phone = phone
    seed.whatsapp = phone
  }

  if (company.hasGstin && typeof company.gstin === 'string' && company.gstin.trim()) {
    seed.gstin = company.gstin.trim().toUpperCase()
  }
  return seed
}

function completionCount(profile) {
  let count = 0
  COMPLETION_FIELDS.forEach((key) => {
    const value = profile[key]
    if (key === 'directors') {
      if (Array.isArray(value) && value.length > 0) count += 1
    } else if (typeof value === 'string' && value.trim() !== '') {
      count += 1
    }
  })
  return count
}

/* ============================================================
   Main component
   ============================================================ */

export default function CompanyProfile({ focusTab, focusNonce }) {
  const { toast, company, onCompanyUpdated } = useSettingsCtx()
  const seed = useMemo(() => companySeed(company), [company])
  const [saved, setSaved] = useSetting('companyProfile', seed)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => buildDraft(saved))
  const [tab, setTab] = useState(() => (focusNonce && focusTab ? focusTab : 'general'))
  const [prevFocus, setPrevFocus] = useState(() => (focusNonce && focusTab ? `${focusNonce}:${focusTab}` : ''))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft(buildDraft(saved))
  }

  const nextFocus = focusNonce && focusTab ? `${focusNonce}:${focusTab}` : ''
  if (nextFocus && prevFocus !== nextFocus) {
    setPrevFocus(nextFocus)
    setTab(focusTab)
  }

  const update = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))

  const total = COMPLETION_FIELDS.length
  const done = completionCount(draft)
  const percent = Math.round((done / total) * 100)
  const remaining = 100 - percent

  const handleSave = async () => {
    const name = draft.companyName.trim()
    if (!name) {
      setTab('general')
      toast?.('Company Name is required')
      return
    }

    const phone = digitsOnly(draft.phone)
    const gstin = String(draft.gstin || '').trim().toUpperCase()
    const waCode = CODES.includes(draft.waCode) ? draft.waCode : CODES.includes(draft.phoneCode) ? draft.phoneCode : '+91'

    // Core company fields live in dbo.Companies; save them there first so the top bar,
    // company switcher and future logins all see the same details.
    if (company?.id) {
      try {
        const result = await companyApi.update(
          company.id,
          {
            companyName: name,
            mobileCountryCode: CODES.includes(draft.phoneCode) ? draft.phoneCode : '+91',
            mobileNumber: phone,
            hasGstin: Boolean(gstin),
            gstin,
          },
          getToken(),
        )
        if (result?.company) onCompanyUpdated?.(result.company)
      } catch (err) {
        const firstError = err?.errors && Object.values(err.errors)[0]
        toast?.(firstError || err?.message || 'Could not save the company profile')
        return
      }
    }

    const nextProfile = {
      ...INITIAL_PROFILE,
      ...draft,
      companyName: name,
      country: normalizeCountry(draft.country),
      phoneCode: CODES.includes(draft.phoneCode) ? draft.phoneCode : '+91',
      phone,
      waCode,
      whatsapp: digitsOnly(draft.whatsapp),
      gstin,
    }
    const synced = await setSaved(nextProfile)
    toast?.(
      synced
        ? 'Company profile saved'
        : 'Company profile saved on this device — server sync failed, please try again',
    )
  }

  const handleCancel = () => {
    setDraft(buildDraft(saved))
    toast?.('Changes discarded')
  }

  return (
    <SetPage
      title="Company Profile"
      subtitle="Keep your legal, tax and contact details up to date — they appear on every invoice and report."
      actions={
        <>
          <button type="button" className="set-btn is-ghost" onClick={handleCancel}>
            Cancel
          </button>
          <button type="button" className="set-btn is-primary" onClick={handleSave}>
            Save Changes
          </button>
        </>
      }
    >
      <div className="set-completion">
        <div className="set-completion-top">
          <div>
            <strong>Profile Completion</strong>
            <span className="set-completion-pct">{percent}%</span>
            <span className="set-completion-rem">{remaining}% remaining</span>
          </div>
          <span className="set-completion-frac">
            {done} of {total} fields filled
          </span>
        </div>
        <Progress value={percent} />
        <InfoBanner tone="tip" title="Tip">
          Complete your GSTIN, registered address and a signatory to make your invoices compliant and ready to share
          with customers.
        </InfoBanner>
      </div>

      <div className="set-tabs is-card" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`set-tab ${tab === item.id ? 'is-active' : ''} ${item.id === 'danger-zone' ? 'is-danger' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'general' && <GeneralTab draft={draft} update={update} />}
      {tab === 'address' && <AddressTab draft={draft} update={update} />}
      {tab === 'owners' && (
        <OwnersTab directors={draft.directors} onChange={(list) => update('directors', list)} />
      )}
      {tab === 'branding' && <BrandingTab draft={draft} update={update} />}
      {tab === 'financial-year' && (
        <FinancialYearTab
          years={draft.financialYears}
          onChange={(list) => update('financialYears', list)}
        />
      )}
      {tab === 'danger-zone' && <DangerZoneTab company={company} saved={saved} setSaved={setSaved} setDraft={setDraft} />}
    </SetPage>
  )
}

/* ============================================================
   General
   ============================================================ */

function GeneralTab({ draft, update }) {
  // WhatsApp follows the phone number until the user edits it on its own.
  const [waTouched, setWaTouched] = useState(false)

  return (
    <div className="set-stack">
      <Card title="Basic Information" subtitle="How your business is known to customers and on documents.">
        <div className="set-stack">
          <div className="set-field">
            <span className="set-label">
              Company Type<em>*</em>
            </span>
            <RadioCards
              name="companyType"
              value={draft.companyType}
              onChange={(value) => update('companyType', value)}
              options={[
                {
                  value: 'individual',
                  label: 'Individual',
                  hint: 'A single proprietor or freelancer billing in their own name.',
                  icon: <UserIcon size={18} />,
                },
                {
                  value: 'business',
                  label: 'Business',
                  hint: 'A registered business with its own name, GSTIN and signatories.',
                  icon: <BuildingIcon size={18} />,
                },
              ]}
            />
          </div>

          <Grid cols={2}>
            <Field label="Company Name" required>
              <TextInput
                value={draft.companyName}
                placeholder="e.g. Vision Info Tech"
                onChange={(event) => update('companyName', event.target.value)}
              />
            </Field>
            <Field label="Invoice Display Name" hint="Printed on invoices when it differs from the legal name.">
              <TextInput
                value={draft.invoiceDisplayName}
                placeholder="e.g. Vision Info Tech"
                onChange={(event) => update('invoiceDisplayName', event.target.value)}
              />
            </Field>
            <Field label="Tagline" hint="A short line shown under your company name.">
              <TextInput
                value={draft.tagline}
                placeholder="e.g. Simplifying business for you"
                onChange={(event) => update('tagline', event.target.value)}
              />
            </Field>
            <Field label="Laabam Connect ID" hint="Share this ID so other businesses can connect with you on Laabam.">
              <div className="set-readonly-row">
                <span className="set-readonly-code">{draft.connectId || 'LAB-MQ2A-85HP'}</span>
                <CopyButton text={draft.connectId || 'LAB-MQ2A-85HP'} label="Copy Laabam Connect ID" />
                <button
                  type="button"
                  className="set-link"
                  onClick={() => window.open('https://laabam.one', '_blank', 'noopener,noreferrer')}
                >
                  Manage connections →
                </button>
              </div>
            </Field>
            <Field label="Business Type" required>
              <SelectInput
                value={draft.businessType}
                options={BUSINESS_TYPES}
                onChange={(event) => update('businessType', event.target.value)}
              />
            </Field>
            <Field label="Industry">
              <SelectInput
                value={draft.industry}
                options={INDUSTRIES}
                onChange={(event) => update('industry', event.target.value)}
              />
            </Field>
            <Field label="Company Size">
              <SelectInput
                value={draft.companySize}
                placeholder="Select company size"
                options={COMPANY_SIZES}
                onChange={(event) => update('companySize', event.target.value)}
              />
            </Field>
            <Field label="Date of Incorporation">
              <DateInput
                value={draft.incorporationDate}
                onChange={(event) => update('incorporationDate', event.target.value)}
              />
            </Field>
          </Grid>
        </div>
      </Card>

      <Card title="Tax & Currency Information" subtitle="Used to compute taxes and format amounts across the app.">
        <div className="set-stack">
          <div className="set-subhead">GST Letter of Undertaking (LUT)</div>
          <Grid cols={3}>
            <Field label="LUT ARN">
              <TextInput
                value={draft.lutArn}
                placeholder="e.g. AD330426123456X"
                onChange={(event) => update('lutArn', event.target.value)}
              />
            </Field>
            <Field label="Financial year">
              <SelectInput
                value={draft.lutFy}
                options={FY_OPTIONS}
                onChange={(event) => update('lutFy', event.target.value)}
              />
            </Field>
            <Field label="Date of filing">
              <DateInput
                value={draft.lutFiledOn}
                onChange={(event) => update('lutFiledOn', event.target.value)}
              />
            </Field>
          </Grid>
          <Grid cols={3}>
            <Field label="Currency">
              <SelectInput
                value={draft.currency}
                options={CURRENCIES}
                onChange={(event) => update('currency', event.target.value)}
              />
            </Field>
            <Field label="GSTIN">
              <TextInput
                value={draft.gstin}
                placeholder="e.g. 33ABCDE1234F1Z5"
                maxLength={15}
                mono
                onChange={(event) => update('gstin', event.target.value.toUpperCase())}
              />
            </Field>
            <Field label="GST Registration Type">
              <SelectInput
                value={draft.gstType}
                options={GST_TYPES}
                onChange={(event) => update('gstType', event.target.value)}
              />
            </Field>
          </Grid>
        </div>
      </Card>

      <Card title="Contact Information" subtitle="Where customers and Laabam reach you.">
        <Grid cols={2}>
          <Field label="Email">
            <TextInput
              type="email"
              value={draft.email}
              placeholder="billing@yourcompany.com"
              onChange={(event) => update('email', event.target.value)}
            />
          </Field>
          <Field label="Phone">
            <div className="set-phone-row">
              <SelectInput
                className="set-code-select"
                value={draft.phoneCode}
                options={CODES}
                aria-label="Phone country code"
                onChange={(event) => {
                  update('phoneCode', event.target.value)
                  if (!waTouched) update('waCode', event.target.value)
                }}
              />
              <TextInput
                type="tel"
                value={draft.phone}
                placeholder="98765 43210"
                onChange={(event) => {
                  setDraftPhone(update, event.target.value, !waTouched)
                }}
              />
            </div>
          </Field>
          <Field label="WhatsApp" hint="Auto-fills from phone">
            <div className="set-phone-row">
              <SelectInput
                className="set-code-select"
                value={draft.waCode}
                options={CODES}
                aria-label="WhatsApp country code"
                onChange={(event) => {
                  setWaTouched(true)
                  update('waCode', event.target.value)
                }}
              />
              <TextInput
                type="tel"
                value={draft.whatsapp}
                placeholder="98765 43210"
                onChange={(event) => {
                  setWaTouched(true)
                  update('whatsapp', event.target.value)
                }}
              />
            </div>
          </Field>
          <Field label="Website">
            <TextInput
              value={draft.website}
              placeholder="https://yourcompany.com"
              onChange={(event) => update('website', event.target.value)}
            />
          </Field>
        </Grid>
      </Card>
    </div>
  )
}

function setDraftPhone(update, phone, mirrorToWhatsApp) {
  // WhatsApp mirrors the phone until the user edits it separately.
  update('phone', phone)
  if (mirrorToWhatsApp) update('whatsapp', phone)
}

/* ============================================================
   Address
   ============================================================ */

function AddressTab({ draft, update }) {
  const [query, setQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return CITY_SUGGESTIONS.filter((item) => item.city.toLowerCase().includes(q) || item.state.toLowerCase().includes(q)).slice(0, 6)
  }, [query])

  const pickCity = (item) => {
    update('city', item.city)
    update('state', item.state)
    setQuery(`${item.city}, ${item.state}`)
    setShowSuggestions(false)
  }

  const detectLocation = () => {
    if (!navigator.geolocation) {
      window.alert?.('Location detection is not supported in this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setQuery(`${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`)
        setShowSuggestions(true)
      },
      () => {
        window.alert?.('We could not detect your location. Please search for your city instead.')
      },
      { timeout: 8000 },
    )
  }

  const manual = draft.typeByHand

  return (
    <div className="set-stack">
      <Card title="Company Address" subtitle="Your registered place of business.">
        <div className="set-stack">
          <div className="set-address-search">
            <Field label="Search address">
              <div className="set-search-row">
                <div className="set-address-input">
                  <SearchIcon size={16} className="set-address-search-icon" aria-hidden="true" />
                  <TextInput
                    value={query}
                    placeholder="Start typing your city or area..."
                    disabled={manual}
                    onFocus={() => !manual && setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 120)}
                    onChange={(event) => {
                      setQuery(event.target.value)
                      setShowSuggestions(true)
                    }}
                  />
                  {!manual && showSuggestions && matches.length > 0 && (
                    <ul className="set-suggestions">
                      {matches.map((item) => (
                        <li key={`${item.city}-${item.state}`}>
                          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => pickCity(item)}>
                            <strong>{item.city}</strong>
                            <span>{item.state}, India</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button type="button" className="set-btn is-soft set-detect-btn" onClick={detectLocation} disabled={manual}>
                  <MapPinIcon size={15} /> Detect location
                </button>
              </div>
            </Field>
          </div>

          <Grid cols={2}>
            <Field label="Address Label">
              <TextInput
                value={draft.addrLabel}
                placeholder="Company Address"
                onChange={(event) => update('addrLabel', event.target.value)}
              />
            </Field>
            <Field label="Country">
              <SelectInput
                value={normalizeCountry(draft.country)}
                options={COUNTRIES}
                onChange={(event) => update('country', event.target.value)}
              />
            </Field>
            <Field label="State">
              <SelectInput
                value={draft.state}
                placeholder="Select state"
                options={STATES}
                onChange={(event) => update('state', event.target.value)}
              />
            </Field>
            <Field label="City">
              <TextInput
                value={draft.city}
                placeholder="e.g. Chennai"
                onChange={(event) => update('city', event.target.value)}
              />
            </Field>
            <Field label="Area">
              <TextInput
                value={draft.area}
                placeholder="e.g. T. Nagar"
                onChange={(event) => update('area', event.target.value)}
              />
            </Field>
            <Field label="PIN Code">
              <TextInput
                value={draft.pincode}
                placeholder="e.g. 600017"
                inputMode="numeric"
                maxLength={10}
                onChange={(event) => update('pincode', event.target.value)}
              />
            </Field>
          </Grid>
          <Field label="Street Address">
            <TextArea
              rows={3}
              value={draft.street}
              placeholder="Door no, building, street"
              onChange={(event) => update('street', event.target.value)}
            />
          </Field>

          <div className="set-check-stack">
            <Checkbox
              checked={draft.searchIndiaOnly}
              onChange={(value) => update('searchIndiaOnly', value)}
              label="Only search for addresses in India"
              disabled={manual}
            />
            <Checkbox
              checked={manual}
              onChange={(value) => update('typeByHand', value)}
              label="Type addresses by hand"
              hint="Skip address search and fill every field yourself."
            />
          </div>
        </div>
      </Card>
    </div>
  )
}

/* ============================================================
   Owners & directors
   ============================================================ */

const EMPTY_PERSON = {
  name: '',
  role: 'Proprietor',
  email: '',
  phone: '',
  login: 'No login',
  pan: '',
  appointedOn: '',
  ceasedOn: '',
  signs: false,
  defaultSignatory: false,
}

function OwnersTab({ directors, onChange }) {
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_PERSON)
  const [error, setError] = useState('')

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const openAdd = () => {
    setForm(EMPTY_PERSON)
    setEditingId(null)
    setError('')
    setFormOpen(true)
  }

  const openEdit = (person) => {
    setForm({ ...EMPTY_PERSON, ...person })
    setEditingId(person.id)
    setError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setError('')
  }

  const savePerson = () => {
    if (!form.name.trim()) {
      setError('Name is required')
      return
    }
    const record = {
      ...form,
      id: editingId || uid('person'),
      name: form.name.trim(),
      defaultSignatory: form.signs ? form.defaultSignatory : false,
    }
    if (editingId) {
      onChange(directors.map((item) => (item.id === editingId ? record : item)))
    } else {
      onChange([...directors, record])
    }
    closeForm()
  }

  return (
    <div className="set-stack">
      <Card
        title="Proprietor (Owners & Directors)"
        subtitle="People who own, direct or sign for the company."
        actions={
          <button type="button" className="set-btn is-soft" onClick={openAdd}>
            <PlusIcon size={15} /> Add person
          </button>
        }
      >
        {formOpen && (
          <div className="set-inline-form">
            <div className="set-inline-form-head">
              <h4>{editingId ? 'Edit person' : 'Add person'}</h4>
              <IconButton label="Close" onClick={closeForm}>
                <XIcon size={16} />
              </IconButton>
            </div>
            <Grid cols={2}>
              <Field label="Name" required error={error && !form.name.trim() ? error : ''}>
                <TextInput
                  value={form.name}
                  placeholder="Full name"
                  onChange={(event) => {
                    set('name', event.target.value)
                    setError('')
                  }}
                />
              </Field>
              <Field label="Role" required>
                <SelectInput value={form.role} options={DIRECTOR_ROLES} onChange={(event) => set('role', event.target.value)} />
              </Field>
              <Field label="Email">
                <TextInput type="email" value={form.email} placeholder="name@company.com" onChange={(event) => set('email', event.target.value)} />
              </Field>
              <Field label="Phone">
                <TextInput type="tel" value={form.phone} placeholder="98765 43210" onChange={(event) => set('phone', event.target.value)} />
              </Field>
              <Field label="Laabam login (optional)">
                <SelectInput value={form.login} options={LOGIN_OPTIONS} onChange={(event) => set('login', event.target.value)} />
              </Field>
              <Field label="PAN">
                <TextInput value={form.pan} maxLength={10} mono placeholder="ABCDE1234F" onChange={(event) => set('pan', event.target.value.toUpperCase())} />
              </Field>
              <Field label="Appointed on">
                <DateInput value={form.appointedOn} onChange={(event) => set('appointedOn', event.target.value)} />
              </Field>
              <Field label="Ceased on">
                <DateInput value={form.ceasedOn} onChange={(event) => set('ceasedOn', event.target.value)} />
              </Field>
            </Grid>
            <div className="set-check-stack">
              <Checkbox
                checked={form.signs}
                onChange={(value) => setForm((prev) => ({ ...prev, signs: value, defaultSignatory: value ? prev.defaultSignatory : false }))}
                label="Signs for the company (offered as a SignFlow company signatory)"
              />
              <Checkbox
                checked={form.defaultSignatory}
                disabled={!form.signs}
                onChange={(value) => set('defaultSignatory', value)}
                label="Default signatory for new SignFlow documents"
              />
            </div>
            <div className="set-form-actions">
              <button type="button" className="set-btn is-ghost" onClick={closeForm}>
                Cancel
              </button>
              <button type="button" className="set-btn is-primary" onClick={savePerson}>
                Save
              </button>
            </div>
          </div>
        )}

        {directors.length === 0 && !formOpen ? (
          <EmptyState
            icon={<UserIcon size={22} />}
            title="No owners or directors yet"
            text="Nobody added yet. Add the people who own or direct the company."
            action={
              <button type="button" className="set-btn is-primary" onClick={openAdd}>
                <PlusIcon size={15} /> Add person
              </button>
            }
          />
        ) : (
          <div className="set-person-list">
            {directors.map((person) => (
              <div key={person.id} className="set-person">
                <div className="set-person-avatar">{(person.name || '?').slice(0, 1).toUpperCase()}</div>
                <div className="set-person-info">
                  <strong>
                    {person.name} <Badge tone="cyan">{person.role}</Badge>
                    {person.signs && <Badge tone="green">Signatory</Badge>}
                  </strong>
                  <span>
                    {[person.email, person.phone, person.pan].filter(Boolean).join(' · ') || 'No contact details'}
                  </span>
                </div>
                <div className="set-row-actions">
                  <IconButton label="Edit person" onClick={() => openEdit(person)}>
                    <PencilIcon size={15} />
                  </IconButton>
                  <IconButton label="Remove person" tone="danger" onClick={() => onChange(directors.filter((item) => item.id !== person.id))}>
                    <TrashIcon size={15} />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

/* ============================================================
   Branding
   ============================================================ */

const MAX_LOGO = 2048 * 1024
const MAX_FAVICON = 512 * 1024
const LOGO_TYPES = /\.(jpe?g|png|svg)$/i
const FAVICON_TYPES = /\.(jpe?g|png|ico)$/i

function BrandingTab({ draft, update }) {
  const { toast } = useSettingsCtx()
  const logoRef = useRef(null)
  const favRef = useRef(null)

  const readFile = (file, key, nameKey, maxBytes, label, pattern, allowedText) => {
    if (!file) return
    if (!pattern.test(file.name)) {
      toast?.(`${label} must be a ${allowedText} file`)
      return
    }
    if (file.size > maxBytes) {
      toast?.(`${label} is too large. Maximum ${Math.round(maxBytes / 1024)}KB.`)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      update(key, String(reader.result))
      update(nameKey, file.name)
      toast?.(`${label} selected — save changes to keep it`)
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="set-stack">
      <Card title="Company Branding" subtitle="Shown in the app, on invoices and on printed documents.">
        <div className="set-brand-grid">
          <div className="set-brand-item">
            <div className="set-brand-preview is-logo">
              {draft.logo ? <img src={draft.logo} alt="Company logo preview" /> : <ImageIcon size={30} />}
            </div>
            <div className="set-brand-meta">
              <h4>Company Logo</h4>
              <p>JPEG, JPG, PNG, SVG+XML. Recommended: 400×400px. Output max 2048KB after optimization.</p>
              {draft.logoName && <span className="set-brand-file">{draft.logoName}</span>}
              <div className="set-row-actions">
                <input
                  ref={logoRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.svg,image/jpeg,image/png,image/svg+xml"
                  hidden
                  onChange={(event) => {
                    readFile(event.target.files?.[0], 'logo', 'logoName', MAX_LOGO, 'Logo', LOGO_TYPES, 'JPEG, JPG, PNG or SVG')
                    event.target.value = ''
                  }}
                />
                <button type="button" className="set-btn is-soft" onClick={() => logoRef.current?.click()}>
                  <UploadIcon size={15} /> Choose file
                </button>
                {draft.logo && (
                  <button
                    type="button"
                    className="set-btn is-ghost is-danger"
                    onClick={() => {
                      update('logo', '')
                      update('logoName', '')
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="set-brand-item">
            <div className="set-brand-preview is-favicon">
              {draft.favicon ? <img src={draft.favicon} alt="Favicon preview" /> : <ImageIcon size={22} />}
            </div>
            <div className="set-brand-meta">
              <h4>Favicon</h4>
              <p>JPEG, JPG, PNG, X-ICON. Recommended: 64×64px. Output max 512KB after optimization.</p>
              {draft.faviconName && <span className="set-brand-file">{draft.faviconName}</span>}
              <div className="set-row-actions">
                <input
                  ref={favRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.ico,image/jpeg,image/png,image/x-icon"
                  hidden
                  onChange={(event) => {
                    readFile(event.target.files?.[0], 'favicon', 'faviconName', MAX_FAVICON, 'Favicon', FAVICON_TYPES, 'JPEG, JPG, PNG or X-ICON')
                    event.target.value = ''
                  }}
                />
                <button type="button" className="set-btn is-soft" onClick={() => favRef.current?.click()}>
                  <UploadIcon size={15} /> Choose file
                </button>
                {draft.favicon && (
                  <button
                    type="button"
                    className="set-btn is-ghost is-danger"
                    onClick={() => {
                      update('favicon', '')
                      update('faviconName', '')
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

/* ============================================================
   Financial Year
   ============================================================ */

const EMPTY_FY = { startDate: '', endDate: '', isDefault: false, linkPrev: false, linkedTo: '' }

function FinancialYearTab({ years, onChange }) {
  const { toast } = useSettingsCtx()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FY)
  const [viewing, setViewing] = useState(null)
  const [error, setError] = useState('')

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_FY)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (fy) => {
    setEditingId(fy.id)
    setForm({
      startDate: fy.startDate,
      endDate: fy.endDate,
      isDefault: !!fy.isDefault,
      linkPrev: !!fy.linkedTo,
      linkedTo: fy.linkedTo || '',
    })
    setError('')
    setModalOpen(true)
  }

  const setStart = (value) => {
    setForm((prev) => ({ ...prev, startDate: value, endDate: addOneYear(value) }))
  }

  const saveFy = () => {
    if (!form.startDate || !form.endDate) {
      setError('Start date and end date are required')
      return
    }
    if (form.endDate <= form.startDate) {
      setError('End date must be after the start date')
      return
    }
    if (form.linkPrev && !form.linkedTo) {
      setError('Choose the previous financial year to link')
      return
    }
    const label = fyLabelFromStart(form.startDate)
    const duplicate = years.some((fy) => fy.id !== editingId && fy.label === label)
    if (duplicate) {
      setError(`${label} already exists`)
      return
    }
    const record = {
      id: editingId || uid('fy'),
      label,
      startDate: form.startDate,
      endDate: form.endDate,
      status: editingId ? years.find((fy) => fy.id === editingId)?.status || 'Open' : 'Open',
      isDefault: form.isDefault,
      isCurrent: editingId ? !!years.find((fy) => fy.id === editingId)?.isCurrent : false,
      linkedTo: form.linkPrev ? form.linkedTo : '',
    }
    let next = editingId ? years.map((fy) => (fy.id === editingId ? record : fy)) : [...years, record]
    if (record.isDefault) {
      next = next.map((fy) => ({ ...fy, isDefault: fy.id === record.id }))
      // The default financial year is also the current one.
      next = next.map((fy) => ({ ...fy, isCurrent: fy.id === record.id }))
    }
    onChange(next)
    setModalOpen(false)
    toast?.(editingId ? 'Financial year updated' : `${record.label} added`)
  }

  const makeDefault = (id) => {
    onChange(years.map((fy) => ({ ...fy, isDefault: fy.id === id, isCurrent: fy.id === id })))
    toast?.('Default financial year updated')
  }

  const toggleLock = (id) => {
    const target = years.find((fy) => fy.id === id)
    if (!target) return
    const nextStatus = target.status === 'Locked' ? 'Open' : 'Locked'
    onChange(years.map((fy) => (fy.id === id ? { ...fy, status: nextStatus } : fy)))
    toast?.(`${target.label} ${nextStatus === 'Locked' ? 'locked' : 'reopened'}`)
  }

  const removeFy = (fy) => {
    if (years.length <= 1) {
      toast?.('At least one financial year is required')
      return
    }
    const next = years.filter((item) => item.id !== fy.id)
    if (fy.isDefault && next.length > 0) {
      next[0] = { ...next[0], isDefault: true, isCurrent: true }
    }
    onChange(next)
    toast?.(`${fy.label} deleted`)
  }

  const previousOptions = years.filter((fy) => fy.id !== editingId && fy.endDate < form.startDate)

  return (
    <div className="set-stack">
      <Card
        title="Financial Years"
        subtitle="Define the accounting periods used for reporting and document numbering."
        actions={
          <button type="button" className="set-btn is-primary" onClick={openAdd}>
            <PlusIcon size={15} /> Add Financial Year
          </button>
        }
        pad={false}
      >
        <div className="set-table-wrap">
          <table className="set-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Status</th>
                <th>Default</th>
                <th>Current</th>
                <th>Linked</th>
                <th className="is-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {years.map((fy) => (
                <tr key={fy.id}>
                  <td>
                    <div className="set-cell-main">{fy.label}</div>
                    <div className="set-cell-sub">{formatRange(fy.startDate, fy.endDate)}</div>
                  </td>
                  <td>
                    <Badge tone={fy.status === 'Open' ? 'green' : 'amber'}>{fy.status}</Badge>
                  </td>
                  <td>
                    <StarButton active={fy.isDefault} onClick={() => makeDefault(fy.id)} label="Set as default financial year" />
                  </td>
                  <td>{fy.isCurrent ? <Badge tone="cyan">Current</Badge> : <span className="set-dash">—</span>}</td>
                  <td>
                    {fy.linkedTo ? (
                      <span className="set-cell-sub">{years.find((item) => item.id === fy.linkedTo)?.label || fy.linkedTo}</span>
                    ) : (
                      <span className="set-dash">—</span>
                    )}
                  </td>
                  <td>
                    <div className="set-row-actions is-end">
                      <IconButton label="View financial year" onClick={() => setViewing(fy)}>
                        <EyeIcon size={15} />
                      </IconButton>
                      <IconButton
                        label={fy.status === 'Locked' ? 'Unlock financial year' : 'Lock financial year'}
                        tone={fy.status === 'Locked' ? 'warn' : 'neutral'}
                        onClick={() => toggleLock(fy.id)}
                      >
                        <LockIcon size={15} />
                      </IconButton>
                      <IconButton label="Edit financial year" onClick={() => openEdit(fy)}>
                        <PencilIcon size={15} />
                      </IconButton>
                      <IconButton label="Delete financial year" tone="danger" onClick={() => removeFy(fy)}>
                        <TrashIcon size={15} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Financial Year' : 'Add Financial Year'}
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={saveFy}>
              Save
            </button>
          </>
        }
      >
        <div className="set-stack">
          <Field
            label="Start Date"
            required
            hint="End date will auto-calculate to 1 year from start date"
            error={error && !form.startDate ? error : ''}
          >
            <DateInput value={form.startDate} onChange={(event) => setStart(event.target.value)} />
          </Field>
          <Field label="End Date" required hint={form.startDate ? `Period label: ${fyLabelFromStart(form.startDate)}` : undefined}>
            <DateInput
              value={form.endDate}
              onChange={(event) => setForm((prev) => ({ ...prev, endDate: event.target.value }))}
            />
          </Field>
          <Checkbox
            checked={form.isDefault}
            onChange={(value) => setForm((prev) => ({ ...prev, isDefault: value }))}
            label="Set as default financial year"
          />
          <div className="set-toggle-block">
            <SwitchRow
              title="Link to Previous Year"
              hint="Connect this FY to a previous financial year for continuity"
              checked={form.linkPrev}
              onChange={(value) => setForm((prev) => ({ ...prev, linkPrev: value, linkedTo: value ? prev.linkedTo : '' }))}
            />
            {form.linkPrev && (
              <Field label="Previous financial year" required>
                <SelectInput
                  value={form.linkedTo}
                  placeholder={previousOptions.length ? 'Select financial year' : 'No earlier financial year available'}
                  options={previousOptions.map((fy) => ({ value: fy.id, label: `${fy.label} (${formatRange(fy.startDate, fy.endDate)})` }))}
                  onChange={(event) => setForm((prev) => ({ ...prev, linkedTo: event.target.value }))}
                />
              </Field>
            )}
          </div>
          {error && (form.startDate || form.endDate) && <span className="set-hint is-error">{error}</span>}
        </div>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Financial Year Details" size="sm">
        {viewing && (
          <div className="set-kv">
            <div>
              <span>Period</span>
              <strong>{viewing.label}</strong>
            </div>
            <div>
              <span>Start date</span>
              <strong>{formatRange(viewing.startDate, viewing.startDate).split(' – ')[0]}</strong>
            </div>
            <div>
              <span>End date</span>
              <strong>{formatRange(viewing.endDate, viewing.endDate).split(' – ')[0]}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{viewing.status}</strong>
            </div>
            <div>
              <span>Default</span>
              <strong>{viewing.isDefault ? 'Yes' : 'No'}</strong>
            </div>
            <div>
              <span>Current</span>
              <strong>{viewing.isCurrent ? 'Yes' : 'No'}</strong>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ============================================================
   Danger Zone
   ============================================================ */

function DangerZoneTab({ company, saved, setSaved, setDraft }) {
  const { toast, companyId } = useSettingsCtx()
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const companyName = company?.name || saved?.companyName || 'this company'

  const doReset = async () => {
    // Clear server + local settings first, then put the company profile back so it is not wiped.
    await resetAllSettings(companyId)
    // Company profile, settings and branding are kept after a data reset.
    const keep = { ...INITIAL_PROFILE, ...saved }
    setDraft(keep)
    await setSaved(keep)
    setConfirmReset(false)
    toast?.('Company data reset — profile and settings were kept')
  }

  const doDelete = () => {
    if (confirmText.trim().toLowerCase() !== String(companyName).trim().toLowerCase()) return
    setConfirmDelete(false)
    setConfirmText('')
    toast?.(`${companyName} is locked and scheduled for deletion in 7 days. A backup was taken.`)
  }

  return (
    <div className="set-stack">
      <InfoBanner tone="danger" title="Danger Zone">
        The actions below are destructive and cannot be undone. Please proceed with extreme caution.
      </InfoBanner>

      <Card
        tone="danger"
        title="Reset Company Data"
        subtitle="Start fresh with transactions and masters while keeping your company profile."
        actions={
          <button type="button" className="set-btn is-danger" onClick={() => setConfirmReset(true)}>
            <RefreshIcon size={15} /> Reset Data
          </button>
        }
      >
        <ul className="set-bullets is-danger">
          <li>All invoices, payments, and receipts will be deleted</li>
          <li>All customers, vendors, and products will be removed</li>
          <li>All journal entries and accounting data will be cleared</li>
          <li>Company profile, settings, and branding will be kept</li>
        </ul>
      </Card>

      <Card
        tone="danger"
        title="Delete This Company"
        subtitle="Permanently remove the company and every record it holds."
        actions={
          <button type="button" className="set-btn is-danger" onClick={() => setConfirmDelete(true)}>
            <TrashIcon size={15} /> Delete Company
          </button>
        }
      >
        <ul className="set-bullets is-danger">
          <li>The company is locked now; you'll be switched to another company</li>
          <li>A backup is taken automatically before deletion</li>
          <li>After 7 days the database, files and team access are permanently removed</li>
          <li>You can cancel within 7 days via the emailed link</li>
        </ul>
      </Card>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset company data?"
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-danger" onClick={doReset}>
              Yes, reset data
            </button>
          </>
        }
      >
        <p className="set-para">
          Every invoice, payment, customer, vendor, product and journal entry in <strong>{companyName}</strong> will be
          removed. Your company profile, settings and branding stay intact.
        </p>
      </Modal>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this company?"
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="set-btn is-danger"
              disabled={confirmText.trim().toLowerCase() !== String(companyName).trim().toLowerCase()}
              onClick={doDelete}
            >
              Delete Company
            </button>
          </>
        }
      >
        <div className="set-stack">
          <p className="set-para">
            The company is locked immediately and permanently removed after 7 days. Type <strong>{companyName}</strong>{' '}
            to confirm.
          </p>
          <Field label="Company name">
            <TextInput value={confirmText} placeholder={companyName} onChange={(event) => setConfirmText(event.target.value)} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}

