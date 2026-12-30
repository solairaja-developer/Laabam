import { useEffect, useRef, useState } from 'react'
import { companyApi, getToken } from '../api/auth.js'
import Flag from './Flag.jsx'
import Logo from './Logo.jsx'
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  LogOutIcon,
  XIcon,
} from './icons.jsx'

// Must match COUNTRY_CODES in backend/src/routes/company.js
const COUNTRIES = [
  { iso: 'IN', code: '+91', name: 'India' },
  { iso: 'US', code: '+1', name: 'United States' },
  { iso: 'GB', code: '+44', name: 'United Kingdom' },
  { iso: 'AE', code: '+971', name: 'United Arab Emirates' },
  { iso: 'SG', code: '+65', name: 'Singapore' },
  { iso: 'AU', code: '+61', name: 'Australia' },
  { iso: 'LK', code: '+94', name: 'Sri Lanka' },
  { iso: 'MY', code: '+60', name: 'Malaysia' },
]

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

function getInitials(fullName, email) {
  const words = (fullName || '').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return (words[0][0] + words[words.length - 1][0]).toUpperCase()
  }
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (email || 'LB').slice(0, 2).toUpperCase()
}

function validate(values, countryCode) {
  const errors = {}

  const name = values.companyName.trim().replace(/\s+/g, ' ')
  if (!name) errors.companyName = 'Company name is required.'
  else if (name.length < 2) errors.companyName = 'Company name must be at least 2 characters.'
  else if (name.length > 150) errors.companyName = 'Company name must be 150 characters or fewer.'

  const digits = values.mobileNumber.replace(/\D/g, '')
  if (!digits) errors.mobileNumber = 'Mobile number is required.'
  else if (countryCode === '+91' && !/^[6-9]\d{9}$/.test(digits)) {
    errors.mobileNumber = 'Enter a valid 10-digit Indian mobile number.'
  } else if (countryCode !== '+91' && (digits.length < 6 || digits.length > 15)) {
    errors.mobileNumber = 'Enter a valid mobile number (6–15 digits).'
  }

  const gstin = values.gstin.trim().toUpperCase()
  if (values.hasGstin && gstin && !GSTIN_PATTERN.test(gstin)) {
    errors.gstin = 'Enter a valid 15-character GSTIN, e.g. 22AAAAA0000A1Z5.'
  }

  return errors
}

export default function Onboarding({ user, mode = 'initial', onComplete, onCancel, onLogout }) {
  const [companyName, setCompanyName] = useState('')
  const [country, setCountry] = useState(COUNTRIES[0])
  const [countryOpen, setCountryOpen] = useState(false)
  const [mobileNumber, setMobileNumber] = useState('')
  const [hasGstin, setHasGstin] = useState(true)
  const [gstin, setGstin] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const countryRef = useRef(null)

  useEffect(() => {
    if (!countryOpen) return undefined

    const handlePointerDown = (event) => {
      if (countryRef.current && !countryRef.current.contains(event.target)) {
        setCountryOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setCountryOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [countryOpen])

  const clearError = (field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
    if (formError) setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const nextErrors = validate({ companyName, mobileNumber, hasGstin, gstin }, country.code)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setFormError('')
      return
    }

    setSubmitting(true)
    setErrors({})
    setFormError('')

    try {
      const data = await companyApi.create(
        {
          companyName: companyName.trim().replace(/\s+/g, ' '),
          mobileCountryCode: country.code,
          mobileNumber: mobileNumber.replace(/\D/g, ''),
          hasGstin,
          gstin: hasGstin ? gstin.trim().toUpperCase() : '',
        },
        getToken(),
      )
      onComplete(data.company)
    } catch (err) {
      if (err.status === 401) {
        onLogout()
        return
      }
      if (err.errors && Object.keys(err.errors).length > 0) setErrors(err.errors)
      setFormError(err.message || 'Unable to save your company details. Please try again.')
      setSubmitting(false)
    }
  }

  const mobileMax = country.code === '+91' ? 10 : 15

  return (
    <div className="onboard-page">
      <header className="onboard-topbar">
        <div className="onboard-topbar-inner">
          <div className="brand-inline">
            <Logo size={32} />
            <span className="brand-inline-name">LB</span>
          </div>
          {mode === 'add' ? (
            <button type="button" className="topbar-ghost-btn" onClick={onCancel}>
              <XIcon size={17} />
              <span>Cancel</span>
            </button>
          ) : (
            <button type="button" className="topbar-ghost-btn" onClick={onLogout}>
              <LogOutIcon size={17} />
              <span>Log out</span>
            </button>
          )}
        </div>
      </header>

      <main className="onboard-main">
        <section className="onboard-user" aria-label="Signed in user">
          <span className="onboard-avatar" aria-hidden="true">
            {getInitials(user.fullName, user.email)}
          </span>
          <div className="onboard-user-text">
            <p className="onboard-name">{user.fullName || user.email}</p>
            <p className="onboard-email">{user.email}</p>
          </div>
        </section>

        <div className="onboard-rule" />

        <ol className="stepper" aria-label="Company setup progress">
          <li className="step is-active" aria-current="step">
            <span className="step-dot">1</span>
            <span className="step-label">Company</span>
          </li>
          <li className="step-connector" aria-hidden="true" />
          <li className="step">
            <span className="step-dot">2</span>
            <span className="step-label">Setup</span>
          </li>
        </ol>

        <div className="onboard-rule" />

        <section className="onboard-card">
          <h1>
            {mode === 'add' ? 'Add a new company' : "What's your business called?"}
          </h1>

          <form className="onboard-form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="form-alert" role="alert">
                <AlertCircleIcon size={18} />
                <span>{formError}</span>
              </div>
            )}

            <div className={`field${errors.companyName ? ' has-error' : ''}`}>
              <label htmlFor="company-name">
                Company Name <span className="req">*</span>
              </label>
              <div className="field-control">
                <input
                  id="company-name"
                  name="companyName"
                  type="text"
                  value={companyName}
                  onChange={(event) => {
                    setCompanyName(event.target.value)
                    clearError('companyName')
                  }}
                  placeholder="Acme Corporation"
                  autoComplete="organization"
                  maxLength={150}
                  autoFocus
                  aria-invalid={errors.companyName ? 'true' : undefined}
                  aria-describedby={errors.companyName ? 'company-name-error' : undefined}
                />
              </div>
              {errors.companyName && (
                <p className="field-error" id="company-name-error" role="alert">
                  {errors.companyName}
                </p>
              )}
            </div>

            <div
              className={`field${errors.mobileNumber || errors.mobileCountryCode ? ' has-error' : ''}`}
            >
              <label htmlFor="mobile-number">
                Mobile Number <span className="req">*</span>
              </label>
              <div className="mobile-row">
                <div
                  className={`country-select${countryOpen ? ' is-open' : ''}`}
                  ref={countryRef}
                >
                  <button
                    type="button"
                    className="country-btn"
                    onClick={() => setCountryOpen((open) => !open)}
                    aria-haspopup="listbox"
                    aria-expanded={countryOpen}
                    aria-label={`Country code: ${country.name} ${country.code}`}
                  >
                    <Flag iso={country.iso} width={24} />
                    <span className="country-code">{country.code}</span>
                    <ChevronDownIcon size={16} />
                  </button>

                  {countryOpen && (
                    <ul className="country-menu" role="listbox" aria-label="Country codes">
                      {COUNTRIES.map((item) => (
                        <li key={item.iso} role="presentation">
                          <button
                            type="button"
                            role="option"
                            aria-selected={item.iso === country.iso}
                            className={`country-option${item.iso === country.iso ? ' is-selected' : ''}`}
                            onClick={() => {
                              setCountry(item)
                              setCountryOpen(false)
                              clearError('mobileCountryCode')
                              clearError('mobileNumber')
                            }}
                          >
                            <Flag iso={item.iso} width={24} />
                            <span className="country-option-name">{item.name}</span>
                            <span className="country-option-code">{item.code}</span>
                            {item.iso === country.iso && <CheckIcon size={15} />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="field-control mobile-control">
                  <input
                    id="mobile-number"
                    name="mobileNumber"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={mobileNumber}
                    onChange={(event) => {
                      setMobileNumber(
                        event.target.value.replace(/\D/g, '').slice(0, mobileMax),
                      )
                      clearError('mobileNumber')
                    }}
                    placeholder="Enter phone number"
                    aria-invalid={errors.mobileNumber ? 'true' : undefined}
                    aria-describedby={errors.mobileNumber ? 'mobile-number-error' : undefined}
                  />
                </div>
              </div>
              {errors.mobileNumber && (
                <p className="field-error" id="mobile-number-error" role="alert">
                  {errors.mobileNumber}
                </p>
              )}
            </div>

            <div className="field">
              <span className="field-label" id="gstin-label">
                Do you have a GSTIN? <span className="req">*</span>
              </span>
              <div className="gstin-toggle" role="radiogroup" aria-labelledby="gstin-label">
                <button
                  type="button"
                  role="radio"
                  aria-checked={hasGstin}
                  className={`gstin-option${hasGstin ? ' is-selected' : ''}`}
                  onClick={() => {
                    setHasGstin(true)
                    clearError('gstin')
                  }}
                >
                  <span className="radio-dot" aria-hidden="true" />
                  Yes
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!hasGstin}
                  className={`gstin-option${!hasGstin ? ' is-selected' : ''}`}
                  onClick={() => {
                    setHasGstin(false)
                    setGstin('')
                    clearError('gstin')
                  }}
                >
                  <span className="radio-dot" aria-hidden="true" />
                  No
                </button>
              </div>
            </div>

            {hasGstin && (
              <div className={`field${errors.gstin ? ' has-error' : ''}`}>
                <label htmlFor="gstin">
                  GSTIN <span className="optional">(optional)</span>
                </label>
                <div className="field-control">
                  <input
                    id="gstin"
                    name="gstin"
                    type="text"
                    className="gstin-input"
                    value={gstin}
                    onChange={(event) => {
                      setGstin(
                        event.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 15),
                      )
                      clearError('gstin')
                    }}
                    placeholder="22AAAAA0000A1Z5"
                    maxLength={15}
                    autoComplete="off"
                    spellCheck="false"
                    aria-invalid={errors.gstin ? 'true' : undefined}
                    aria-describedby={errors.gstin ? 'gstin-error' : 'gstin-hint'}
                  />
                </div>
                {errors.gstin ? (
                  <p className="field-error" id="gstin-error" role="alert">
                    {errors.gstin}
                  </p>
                ) : (
                  <p className="field-hint" id="gstin-hint">
                    Not at hand? Leave it empty and add it later in Settings.
                  </p>
                )}
              </div>
            )}

            <button type="submit" className="btn-primary onboard-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                <>
                  {mode === 'add' ? 'Create Company' : 'Continue'}
                  <ArrowRightIcon size={18} />
                </>
              )}
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}
