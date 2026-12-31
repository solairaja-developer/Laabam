import { useEffect, useState } from 'react'
import AuthPage from './components/AuthPage.jsx'
import Dashboard from './components/Dashboard.jsx'
import Onboarding from './components/Onboarding.jsx'
import Logo from './components/Logo.jsx'
import {
  authApi,
  clearToken,
  getStoredCompanyId,
  getToken,
  setStoredCompanyId,
} from './api/auth.js'
import './App.css'

/** Picks the company to show after login/refresh: the last one used, otherwise the first one. */
function resolveCompanyId(companies, preferredId) {
  const match = companies.find((company) => String(company.id) === String(preferredId))
  return (match || companies[0])?.id ?? null
}

function App() {
  const [session, setSession] = useState(null) // { user, companies }
  const [activeCompanyId, setActiveCompanyId] = useState(null)
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getToken()))

  useEffect(() => {
    const token = getToken()
    if (!token) return undefined

    let cancelled = false
    authApi
      .me(token)
      .then((data) => {
        if (cancelled) return
        const companies = data.companies || []
        const companyId = resolveCompanyId(companies, getStoredCompanyId())
        setStoredCompanyId(companyId)
        setActiveCompanyId(companyId)
        setSession({ user: data.user, companies })
      })
      .catch(() => {
        clearToken()
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleAuthenticated = (data) => {
    const companies = data.companies || []
    const companyId = resolveCompanyId(companies, getStoredCompanyId())
    setStoredCompanyId(companyId)
    setActiveCompanyId(companyId)
    setSession({ user: data.user, companies })
  }

  // Called after the first company is created (onboarding) or a new one from "Create New Company".
  const handleCompanyCreated = (company) => {
    setSession((prev) => (prev ? { ...prev, companies: [...prev.companies, company] } : prev))
    setStoredCompanyId(company.id)
    setActiveCompanyId(company.id)
  }

  // Keeps the company pill, switcher and Profile settings in sync after Company Profile saves.
  const handleCompanyUpdated = (updated) => {
    if (!updated?.id) return
    setSession((prev) =>
      prev
        ? {
            ...prev,
            companies: prev.companies.map((company) =>
              String(company.id) === String(updated.id) ? { ...company, ...updated } : company,
            ),
          }
        : prev,
    )
  }

  const handleSelectCompany = (company) => {
    setStoredCompanyId(company.id)
    setActiveCompanyId(company.id)
  }

  const handleLogout = () => {
    clearToken()
    setStoredCompanyId(null)
    setActiveCompanyId(null)
    setSession(null)
  }

  if (checkingSession) {
    return (
      <div className="splash" role="status" aria-live="polite">
        <Logo size={56} />
        <span className="spinner spinner-dark" aria-hidden="true" />
        <span className="sr-only">Checking your session…</span>
      </div>
    )
  }

  if (!session) {
    return <AuthPage onAuthenticated={handleAuthenticated} />
  }

  // Accounts without any company complete the company onboarding first.
  if (session.companies.length === 0) {
    return (
      <Onboarding
        user={session.user}
        onComplete={handleCompanyCreated}
        onLogout={handleLogout}
      />
    )
  }

  const activeCompany =
    session.companies.find((company) => String(company.id) === String(activeCompanyId)) ||
    session.companies[0]

  return (
    <Dashboard
      user={session.user}
      company={activeCompany}
      companies={session.companies}
      onSelectCompany={handleSelectCompany}
      onCompanyCreated={handleCompanyCreated}
      onCompanyUpdated={handleCompanyUpdated}
      onLogout={handleLogout}
    />
  )
}

export default App
