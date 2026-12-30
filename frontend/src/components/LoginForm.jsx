import { useState } from 'react'
import { authApi, setToken } from '../api/auth.js'
import InputField from './InputField.jsx'
import {
  AlertCircleIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
} from './icons.jsx'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function LoginForm({ initialEmail = '', onSuccess }) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleEmailChange = (event) => {
    setEmail(event.target.value)
    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
    if (formError) setFormError('')
  }

  const handlePasswordChange = (event) => {
    setPassword(event.target.value)
    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
    if (formError) setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const trimmedEmail = email.trim()
    const nextErrors = {}

    if (!trimmedEmail) nextErrors.email = 'Email is required.'
    else if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Password is required.'

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setFormError('')
      return
    }

    setSubmitting(true)
    setErrors({})
    setFormError('')

    try {
      const data = await authApi.login({ email: trimmedEmail, password })
      setToken(data.token)
      onSuccess(data)
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length > 0) setErrors(err.errors)
      setFormError(err.message || 'Unable to sign in right now. Please try again.')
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
        label="Email address"
        name="email"
        type="email"
        value={email}
        onChange={handleEmailChange}
        placeholder="you@example.com"
        autoComplete="email"
        inputMode="email"
        autoFocus
        icon={<MailIcon size={19} />}
        error={errors.email}
      />

      <InputField
        label="Password"
        name="password"
        type={showPassword ? 'text' : 'password'}
        value={password}
        onChange={handlePasswordChange}
        placeholder="Enter your password"
        autoComplete="current-password"
        icon={<LockIcon size={19} />}
        error={errors.password}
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
            Signing in…
          </>
        ) : (
          <>
            Sign in
            <ArrowRightIcon size={18} />
          </>
        )}
      </button>
    </form>
  )
}
