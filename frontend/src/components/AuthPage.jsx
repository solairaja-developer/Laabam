import { useState } from 'react'
import LoginForm from './LoginForm.jsx'
import RegisterForm from './RegisterForm.jsx'
import Logo from './Logo.jsx'
import { CheckCircleIcon, CheckIcon } from './icons.jsx'

const FEATURES = [
  'Passwords hashed with bcrypt — never stored as plain text',
  'Secure sessions powered by JSON Web Tokens',
  'Guided company setup right after you sign in',
]

const CURRENT_YEAR = new Date().getFullYear()

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [notice, setNotice] = useState('')
  const [prefillEmail, setPrefillEmail] = useState('')

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setNotice('')
  }

  const handleRegistered = (email) => {
    setPrefillEmail(email)
    setMode('login')
    setNotice('Your account has been created. Sign in with your new credentials to continue.')
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="brand-panel">
          <div className="brand-glow brand-glow-one" aria-hidden="true" />
          <div className="brand-glow brand-glow-two" aria-hidden="true" />

          <div className="brand-top">
            <div className="brand-logo">
              <Logo size={36} />
              <span className="brand-name">LB</span>
            </div>
          </div>

          <div className="brand-copy">
            <p className="brand-eyebrow">Smart business workspace</p>
            <h1>
              One account.
              <br />
              Your whole business.
            </h1>
            <p className="brand-lead">
              Sign in or create your LB account in seconds, set up your company and get straight
              to what matters — invoices, expenses and more.
            </p>
          </div>

          <ul className="brand-features">
            {FEATURES.map((feature) => (
              <li key={feature}>
                <span className="brand-check" aria-hidden="true">
                  <CheckIcon size={13} />
                </span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          <p className="brand-foot">© {CURRENT_YEAR} LB. All rights reserved.</p>
        </aside>

        <main className="form-panel">
          <div className="auth-card">
            <header className="auth-head">
              <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
              <p>
                {mode === 'login'
                  ? 'Sign in to continue to your dashboard.'
                  : 'Enter your name, email and a strong password to get started.'}
              </p>
            </header>

            <div className="auth-tabs" role="tablist" aria-label="Sign in or create an account">
              <button
                type="button"
                role="tab"
                id="tab-login"
                aria-selected={mode === 'login'}
                aria-controls="auth-panel"
                className={mode === 'login' ? 'is-active' : ''}
                onClick={() => switchMode('login')}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                id="tab-register"
                aria-selected={mode === 'register'}
                aria-controls="auth-panel"
                className={mode === 'register' ? 'is-active' : ''}
                onClick={() => switchMode('register')}
              >
                Create account
              </button>
            </div>

            <div
              id="auth-panel"
              role="tabpanel"
              aria-labelledby={mode === 'login' ? 'tab-login' : 'tab-register'}
            >
              {mode === 'login' && notice && (
                <div className="form-notice" role="status">
                  <CheckCircleIcon size={18} />
                  <span>{notice}</span>
                </div>
              )}

              {mode === 'login' ? (
                <LoginForm
                  key={`login-${prefillEmail}`}
                  initialEmail={prefillEmail}
                  onSuccess={onAuthenticated}
                />
              ) : (
                <RegisterForm onRegistered={handleRegistered} />
              )}
            </div>

            <p className="auth-foot">
              {mode === 'login' ? (
                <>
                  New to LB?{' '}
                  <button type="button" className="link-btn" onClick={() => switchMode('register')}>
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button type="button" className="link-btn" onClick={() => switchMode('login')}>
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
