import { useState } from 'react'
import { authApi } from '../api/auth.js'
import InputField from './InputField.jsx'
import PasswordStrength from './PasswordStrength.jsx'
import {
  AlertCircleIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from './icons.jsx'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const NAME_PATTERN = /^[\p{L}\p{M}' .-]+$/u

function validateFullName(name) {
  if (!name) return 'Full name is required.'
  if (name.length < 2) return 'Full name must be at least 2 characters.'
  if (name.length > 80) return 'Full name must be 80 characters or fewer.'
  if (!NAME_PATTERN.test(name)) {
    return 'Full name can contain only letters, spaces, apostrophes, periods and hyphens.'
  }
  return null
}

function validatePassword(password) {
  if (!password) return 'Password is required.'
  if (password.length < 8) return 'Password must be at least 8 characters long.'
  if (password.length > 72) return 'Password must be 72 characters or fewer.'
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number.'
  }
  return null
}

export default function RegisterForm({ onRegistered }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const clearFieldError = (field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
    if (formError) setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const cleanName = fullName.trim().replace(/\s+/g, ' ')
    const trimmedEmail = email.trim()
    const nextErrors = {}

    const nameError = validateFullName(cleanName)
    if (nameError) nextErrors.fullName = nameError

    if (!trimmedEmail) nextErrors.email = 'Email is required.'
    else if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.'

    const passwordError = validatePassword(password)
    if (passwordError) nextErrors.password = passwordError

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setFormError('')
      return
    }

    setSubmitting(true)
    setErrors({})
    setFormError('')

    try {
      await authApi.register({ fullName: cleanName, email: trimmedEmail, password })
      onRegistered(trimmedEmail.toLowerCase())
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length > 0) setErrors(err.errors)
      setFormError(err.message || 'Unable to create your account right now. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="form-alert" role="alert">
          <AlertCircleIcon size={18} />
          <span>{formError}</span>
        </div>
      )}

      <InputField
        label="Full name"
        name="fullName"
        type="text"
        value={fullName}
        onChange={(event) => {
          setFullName(event.target.value)
          clearFieldError('fullName')
        }}
        placeholder="e.g. Solai Raja"
        autoComplete="name"
        maxLength={80}
        autoFocus
        icon={<UserIcon size={19} />}
        error={errors.fullName}
      />

      <InputField
        label="Email address"
        name="email"
        type="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value)
          clearFieldError('email')
        }}
        placeholder="you@example.com"
        autoComplete="email"
        inputMode="email"
        icon={<MailIcon size={19} />}
        error={errors.email}
      />

      <InputField
        label="Password"
        name="password"
        type={showPassword ? 'text' : 'password'}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value)
          clearFieldError('password')
        }}
        placeholder="Create a strong password"
        autoComplete="new-password"
        maxLength={72}
        icon={<LockIcon size={19} />}
        error={errors.password}
        hint={
          password ? (
            <PasswordStrength password={password} />
          ) : (
            'At least 8 characters, with a letter and a number.'
          )
        }
        trailing={
          <button
            type="button"
            className="field-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            title={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOffIcon size={19} /> : <EyeIcon size={19} />}
          </button>
        }
      />

      <button type="submit" className="btn-primary" disabled={submitting}>
        {submitting ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Creating account…
          </>
        ) : (
          <>
            Create account
            <ArrowRightIcon size={18} />
          </>
        )}
      </button>
    </form>
  )
}
