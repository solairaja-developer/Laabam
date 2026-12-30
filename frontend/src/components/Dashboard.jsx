import { useEffect, useRef, useState } from 'react'
import Calculator from './Calculator.jsx'
import CompanySwitcher from './CompanySwitcher.jsx'
import DashboardOverview from './DashboardOverview.jsx'
import Logo from './Logo.jsx'
import Onboarding from './Onboarding.jsx'
import {
  BanknoteIcon,
  BellIcon,
  BookOpenIcon,
  BoxIcon,
  BuildingIcon,
  CalculatorIcon,
  CalendarIcon,
  CartIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CreditCardIcon,
  DownloadIcon,
  EditIcon,
  ExpandIcon,
  FileTextIcon,
  HelpCircleIcon,
  HomeIcon,
  LandmarkIcon,
  LogOutIcon,
  MailIcon,
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  PhoneIcon,
  PowerIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  StarIcon,
  SunIcon,
  SwitchIcon,
  UserCircleIcon,
  UsersIcon,
  WalletIcon,
  XIcon,
} from './icons.jsx'
import { applyTheme, getStoredTheme, setStoredTheme, watchSystemTheme } from '../theme.js'

const NAV_MAIN = [
  { id: 'favorites', label: 'Favourites', icon: StarIcon },
  { id: 'dashboard', label: 'Dashboard', icon: HomeIcon },
  { id: 'invoices', label: 'Invoices', icon: FileTextIcon },
  { id: 'purchases', label: 'Purchases', icon: CartIcon },
  { id: 'customers', label: 'Customers', icon: UsersIcon },
  { id: 'expenses', label: 'Expenses', icon: BanknoteIcon },
  { id: 'calculator', label: 'Calculator', icon: CalculatorIcon },
  { id: 'products', label: 'Products', icon: BoxIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

const NAV_BOTTOM = [
  { id: 'profile', label: 'Profile', icon: UserCircleIcon },
  { id: 'help', label: 'Help', icon: HelpCircleIcon },
]

const THEME_OPTIONS = [
  {
    id: 'light',
    label: 'Light',
    description: 'Bright, clean workspace',
    icon: SunIcon,
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Slate navy, easy on the eyes',
    icon: MoonIcon,
  },
  {
    id: 'system',
    label: 'System',
    description: 'Match your device setting',
    icon: MonitorIcon,
  },
]

const VIEW_META = {
  favorites: {
    label: 'Favourites',
    icon: StarIcon,
    description: 'Pin your favourite tools and reports here for quick access.',
  },
  invoices: {
    label: 'Invoices',
    icon: FileTextIcon,
    description: 'Create, send and track professional invoices in seconds.',
  },
  purchases: {
    label: 'Purchases',
    icon: CartIcon,
    description: 'Record supplier bills and purchase orders in one place.',
  },
  customers: {
    label: 'Customers',
    icon: UsersIcon,
    description: 'Save your customers and see everything you have billed them.',
  },
  expenses: {
    label: 'Expenses',
    icon: BanknoteIcon,
    description: 'Snap a bill and record business expenses without the paperwork.',
  },
  calculator: {
    label: 'Calculator',
    icon: CalculatorIcon,
    description: 'Quick GST and tax calculations for your business.',
  },
  products: {
    label: 'Products',
    icon: BoxIcon,
    description: 'Add products and services with photos or a simple Excel upload.',
  },
  settings: {
    label: 'Settings',
    icon: SettingsIcon,
    description: 'Manage your company profile, GSTIN and workspace preferences.',
  },
  import: {
    label: 'Bring my data',
    icon: DownloadIcon,
    description: 'Import your masters and transactions from Tally or Excel.',
  },
  'bank-accounts': {
    label: 'Bank Accounts',
    icon: LandmarkIcon,
    description: 'Connect your bank accounts and UPI to track balances and payments.',
  },
  journal: {
    label: 'Journal Entries',
    icon: BookOpenIcon,
    description: 'Record manual journal entries and adjustments for your books.',
  },
  payments: {
    label: 'Payments',
    icon: CreditCardIcon,
    description: 'Payments received from customers and paid to suppliers in one place.',
  },
  'opening-balances': {
    label: 'Opening Balances',
    icon: LandmarkIcon,
    description: 'Set your opening cash, bank and party dues before you start billing.',
  },
  team: {
    label: 'Team',
    icon: UsersIcon,
    description: 'Invite your accountant or staff and manage their access.',
  },
  help: {
    label: 'Help',
    icon: HelpCircleIcon,
    description: 'Guides, tutorials and support for your LB workspace.',
  },
}

function currentFinancialYear() {
  const now = new Date()
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
  return `${start}-${start + 1}`
}

const FINANCIAL_YEAR = currentFinancialYear()
const FY_START = Number(FINANCIAL_YEAR.slice(0, 4))
const FY_RANGE = `01 Apr ${FY_START} – 31 Mar ${FY_START + 1}`

function getInitials(fullName, email) {
  const words = (fullName || '').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return (words[0][0] + words[words.length - 1][0]).toUpperCase()
  }
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (email || 'LB').slice(0, 2).toUpperCase()
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function formatMobile(company) {
  const digits = company.mobileNumber || ''
  if (company.mobileCountryCode === '+91' && digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
  }
  return `${company.mobileCountryCode} ${digits}`
}

/* ------------------------------------------------------------------ */

function PlaceholderView({ viewId, onBack }) {
  const meta = VIEW_META[viewId] || VIEW_META.help
  const Icon = meta.icon

  return (
    <div className="view">
      <div className="view-head">
        <h1 className="page-title">{meta.label}</h1>
      </div>

      <div className="empty-card">
        <span className="empty-icon">
          <Icon size={30} />
        </span>
        <h2>{meta.label} is on the way</h2>
        <p>{meta.description}</p>
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back to Dashboard
        </button>
      </div>
    </div>
  )
}

function ProfileView({ user, company, onLogout, onBack }) {
  return (
    <div className="view">
      <div className="view-head">
        <h1 className="page-title">Profile</h1>
        <button type="button" className="btn-secondary btn-small" onClick={onBack}>
          Back to Dashboard
        </button>
      </div>

      <div className="profile-grid">
        <section className="panel-card">
          <div className="profile-head">
            <span className="profile-avatar" aria-hidden="true">
              {getInitials(user.fullName, user.email)}
            </span>
            <div>
              <h2>{user.fullName || 'Your account'}</h2>
              <p>{user.email}</p>
            </div>
          </div>
          <ul className="info-list">
            <li>
              <span className="info-icon">
                <MailIcon size={18} />
              </span>
              <div>
                <span className="info-label">Email address</span>
                <span className="info-value">{user.email}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <CalendarIcon size={18} />
              </span>
              <div>
                <span className="info-label">Member since</span>
                <span className="info-value">{formatDate(user.createdAt)}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <CheckCircleIcon size={18} />
              </span>
              <div>
                <span className="info-label">Account status</span>
                <span className="info-value">
                  <span className="status-badge">
                    <span className="status-dot" aria-hidden="true" />
                    Active
                  </span>
                </span>
              </div>
            </li>
          </ul>
        </section>

        <section className="panel-card">
          <h2 className="panel-title">Company</h2>
          <ul className="info-list">
            <li>
              <span className="info-icon">
                <BuildingIcon size={18} />
              </span>
              <div>
                <span className="info-label">Company name</span>
                <span className="info-value">{company.name}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <PhoneIcon size={18} />
              </span>
              <div>
                <span className="info-label">Mobile number</span>
                <span className="info-value">{formatMobile(company)}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <ShieldIcon size={18} />
              </span>
              <div>
                <span className="info-label">GSTIN</span>
                <span className="info-value">{company.gstin || 'Not added'}</span>
              </div>
            </li>
            <li>
              <span className="info-icon">
                <CalendarIcon size={18} />
              </span>
              <div>
                <span className="info-label">Financial year</span>
                <span className="info-value">{FINANCIAL_YEAR}</span>
              </div>
            </li>
          </ul>
          <button type="button" className="btn-secondary btn-logout-wide" onClick={onLogout}>
            <LogOutIcon size={18} />
            Log out
          </button>
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function CompanyMenu({ onSwitch, onManage }) {
  return (
    <div className="company-menu" role="dialog" aria-label="Financial year and company">
      <p className="company-menu-title">Financial Year</p>

      <button
        type="button"
        className="fy-card"
        onClick={onManage}
        title="Manage financial years"
        aria-label={`Financial year ${FINANCIAL_YEAR}, ${FY_RANGE}, default`}
      >
        <span className="fy-icon" aria-hidden="true">
          <CalendarIcon size={20} />
        </span>
        <span className="fy-text">
          <span className="fy-title">{FINANCIAL_YEAR}</span>
          <span className="fy-range">{FY_RANGE}</span>
        </span>
        <span className="fy-badge">Default</span>
        <span className="fy-check" aria-hidden="true">
          <CheckIcon size={13} />
        </span>
      </button>

      <div className="company-menu-divider" />

      <button type="button" className="menu-item" onClick={onSwitch}>
        <span className="menu-item-icon" aria-hidden="true">
          <SwitchIcon size={20} />
        </span>
        <span className="menu-item-text">
          <span className="menu-item-title">Switch Company</span>
          <span className="menu-item-sub">Change to another company</span>
        </span>
      </button>

      <button type="button" className="menu-item" onClick={onManage}>
        <span className="menu-item-icon" aria-hidden="true">
          <SettingsIcon size={20} />
        </span>
        <span className="menu-item-text">
          <span className="menu-item-title">Manage Financial Years</span>
          <span className="menu-item-sub">Settings &amp; configuration</span>
        </span>
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */

export default function Dashboard({
  user,
  company,
  companies,
  onSelectCompany,
  onCompanyCreated,
  onLogout,
}) {
  const [activeView, setActiveView] = useState('dashboard')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [companyMenuOpen, setCompanyMenuOpen] = useState(false)
  const [calcOpen, setCalcOpen] = useState(false)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const [theme, setTheme] = useState(getStoredTheme)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [addingCompany, setAddingCompany] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)
  const companyRef = useRef(null)
  const calcRef = useRef(null)
  const themeRef = useRef(null)

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  // Apply the saved preference on mount and whenever it changes.
  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // When the user picks "System", follow OS light/dark changes live.
  useEffect(() => {
    if (theme !== 'system') return undefined
    return watchSystemTheme(() => applyTheme('system'))
  }, [theme])

  useEffect(() => {
    if (!themeMenuOpen) return undefined

    const handlePointerDown = (event) => {
      if (themeRef.current && !themeRef.current.contains(event.target)) {
        setThemeMenuOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setThemeMenuOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [themeMenuOpen])

  const chooseTheme = (preference) => {
    setStoredTheme(preference)
    setTheme(preference)
    applyTheme(preference)
    setThemeMenuOpen(false)
  }

  const ActiveThemeIcon =
    theme === 'light' ? SunIcon : theme === 'dark' ? MoonIcon : MonitorIcon

  useEffect(() => {
    if (!companyMenuOpen) return undefined

    const handlePointerDown = (event) => {
      if (companyRef.current && !companyRef.current.contains(event.target)) {
        setCompanyMenuOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setCompanyMenuOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [companyMenuOpen])

  useEffect(() => {
    if (!calcOpen) return undefined

    const handlePointerDown = (event) => {
      if (calcRef.current && !calcRef.current.contains(event.target)) {
        setCalcOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setCalcOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [calcOpen])

  const showToast = (message) => {
    clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = setTimeout(() => setToast(''), 2600)
  }

  const go = (view) => {
    setActiveView(view)
    setMobileNavOpen(false)
    setCompanyMenuOpen(false)
    setCalcOpen(false)
    setThemeMenuOpen(false)
  }

  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setMobileNavOpen((open) => !open)
    } else {
      setCollapsed((value) => !value)
    }
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      showToast('Fullscreen is not available in this browser')
    }
  }

  const openSwitcher = () => {
    setCompanyMenuOpen(false)
    setMobileNavOpen(false)
    setCalcOpen(false)
    setThemeMenuOpen(false)
    setAddingCompany(false)
    setSwitcherOpen(true)
  }

  const handleManageYears = () => {
    setCompanyMenuOpen(false)
    setActiveView('settings')
    showToast('Financial year settings are coming soon')
  }

  const handleAccessCompany = (nextCompany) => {
    const sameCompany = String(nextCompany.id) === String(company.id)
    onSelectCompany(nextCompany)
    setActiveView('dashboard')
    setSwitcherOpen(false)
    showToast(sameCompany ? `You are already in ${nextCompany.name}` : `Switched to ${nextCompany.name}`)
  }

  const handleCompanyCreated = (created) => {
    setAddingCompany(false)
    setSwitcherOpen(false)
    setActiveView('dashboard')
    onCompanyCreated(created)
    showToast(`${created.name} is ready`)
  }

  const toastNode = toast ? (
    <div className="toast" role="status">
      {toast}
    </div>
  ) : null

  if (switcherOpen) {
    return (
      <>
        {addingCompany ? (
          <Onboarding
            mode="add"
            user={user}
            onCancel={() => setAddingCompany(false)}
            onComplete={handleCompanyCreated}
            onLogout={onLogout}
          />
        ) : (
          <CompanySwitcher
            companies={companies}
            activeCompanyId={company.id}
            onAccess={handleAccessCompany}
            onCreate={() => setAddingCompany(true)}
            onSignOut={onLogout}
            onBack={() => setSwitcherOpen(false)}
            onToast={showToast}
          />
        )}
        {toastNode}
      </>
    )
  }

  const isDashboard = activeView === 'dashboard'
  const isProfile = activeView === 'profile'
  const pageLabel = isDashboard
    ? 'Dashboard'
    : isProfile
      ? 'Profile'
      : (VIEW_META[activeView]?.label ?? 'Dashboard')

  const renderNavButton = (item) => {
    const Icon = item.icon
    const active = activeView === item.id
    return (
      <button
        key={item.id}
        type="button"
        className={`side-btn${active ? ' is-active' : ''}`}
        onClick={() => go(item.id)}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        data-tip={item.label}
      >
        <Icon size={22} />
        <span className="side-label">{item.label}</span>
      </button>
    )
  }

  return (
    <div className="dash">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="brand-btn"
            onClick={() => go('dashboard')}
            aria-label="LB — go to dashboard"
          >
            <Logo size={34} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleSidebar}
            aria-label="Toggle navigation"
            title="Toggle navigation"
          >
            <MenuIcon size={22} />
          </button>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <span className="crumb-muted">Home</span>
            <ChevronRightIcon size={14} />
            <span className="crumb-current" aria-current="page">
              {pageLabel}
            </span>
          </nav>
        </div>

        <div className="topbar-right">
          <div className="theme-wrap" ref={themeRef}>
            <button
              type="button"
              className={`icon-btn theme-trigger${themeMenuOpen ? ' is-open' : ''}`}
              onClick={() => {
                setCompanyMenuOpen(false)
                setCalcOpen(false)
                setThemeMenuOpen((open) => !open)
              }}
              aria-label={`Theme: ${theme}`}
              aria-haspopup="menu"
              aria-expanded={themeMenuOpen}
              title="Appearance: Light / Dark / System"
            >
              <ActiveThemeIcon size={20} />
            </button>

            {themeMenuOpen && (
              <div className="theme-menu" role="menu" aria-label="Theme">
                <p className="theme-menu-title">Appearance</p>
                {THEME_OPTIONS.map((option, index) => {
                  const OptionIcon = option.icon
                  const active = theme === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      className={`theme-option${active ? ' is-active' : ''}`}
                      onClick={() => chooseTheme(option.id)}
                      tabIndex={index === 0 ? 0 : -1}
                    >
                      <span className="theme-option-icon" aria-hidden="true">
                        <OptionIcon size={18} />
                      </span>
                      <span className="theme-option-text">
                        <span className="theme-option-label">{option.label}</span>
                        <span className="theme-option-sub">{option.description}</span>
                      </span>
                      {active && (
                        <span className="theme-option-check" aria-hidden="true">
                          <CheckIcon size={15} />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="company-wrap" ref={companyRef}>
            <button
              type="button"
              className={`company-pill${companyMenuOpen ? ' is-open' : ''}`}
              onClick={() => {
                setCalcOpen(false)
                setThemeMenuOpen(false)
                setCompanyMenuOpen((open) => !open)
              }}
              aria-haspopup="true"
              aria-expanded={companyMenuOpen}
              aria-label={`Company: ${company.name}, financial year ${FINANCIAL_YEAR}`}
            >
              <span className="company-pill-icon">
                <BuildingIcon size={19} />
              </span>
              <span className="company-pill-text">
                <span className="company-pill-name">{company.name}</span>
                <span className="company-pill-fy">
                  <CalendarIcon size={12} />
                  FY {FINANCIAL_YEAR}
                </span>
              </span>
              <ChevronDownIcon size={16} className="company-pill-chevron" />
            </button>

            {companyMenuOpen && <CompanyMenu onSwitch={openSwitcher} onManage={handleManageYears} />}
          </div>

          <div className="calc-wrap" ref={calcRef}>
            <button
              type="button"
              className={`icon-btn calc-trigger${calcOpen ? ' is-active' : ''}`}
              onClick={() => {
                setCompanyMenuOpen(false)
                setThemeMenuOpen(false)
                setCalcOpen((open) => !open)
              }}
              aria-label="Calculator"
              aria-haspopup="dialog"
              aria-expanded={calcOpen}
              title="Calculator"
            >
              <CalculatorIcon size={20} />
            </button>
            {calcOpen && <Calculator open onClose={() => setCalcOpen(false)} />}
          </div>

          <button
            type="button"
            className="icon-btn tb-optional"
            onClick={() => showToast('Quick edit is coming soon')}
            aria-label="Quick edit"
            title="Quick edit"
          >
            <EditIcon size={20} />
          </button>
          <button
            type="button"
            className="icon-btn tb-optional"
            onClick={() => showToast('Search is coming soon')}
            aria-label="Search"
            title="Search"
          >
            <SearchIcon size={20} />
          </button>
          <button
            type="button"
            className="icon-btn tb-optional"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            title="Fullscreen"
          >
            <ExpandIcon size={20} />
          </button>
          <button
            type="button"
            className="wallet-btn"
            onClick={() => showToast('Wallet balance: ₹0.00')}
            title="Wallet balance"
          >
            <WalletIcon size={20} />
            <span>₹0.00</span>
          </button>
          <button
            type="button"
            className="icon-btn tb-bell"
            onClick={() => showToast('No new notifications')}
            aria-label="Notifications"
            title="Notifications"
          >
            <BellIcon size={20} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger tb-power"
            onClick={onLogout}
            aria-label="Log out"
            title="Log out"
          >
            <PowerIcon size={20} />
          </button>
        </div>
      </header>

      <div className={`dash-body${collapsed ? ' is-collapsed' : ''}`}>
        <aside
          className={`sidebar${mobileNavOpen ? ' is-open' : ''}`}
          id="dashboard-sidebar"
          aria-label="Main navigation"
        >
          <div className="sidebar-top">
            <span className="sidebar-top-title">Menu</span>
            <button
              type="button"
              className="sidebar-close"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
            >
              <XIcon size={20} />
            </button>
          </div>
          <div className="sidebar-group">{NAV_MAIN.map(renderNavButton)}</div>
          <div className="sidebar-group sidebar-bottom">{NAV_BOTTOM.map(renderNavButton)}</div>
        </aside>

        <button
          type="button"
          className={`sidebar-backdrop${mobileNavOpen ? ' is-visible' : ''}`}
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          tabIndex={mobileNavOpen ? 0 : -1}
        />

        <main className="dash-content">
          {isDashboard && (
            <DashboardOverview
              company={company}
              user={user}
              onNavigate={go}
              onToast={showToast}
            />
          )}
          {isProfile && (
            <ProfileView
              user={user}
              company={company}
              onLogout={onLogout}
              onBack={() => go('dashboard')}
            />
          )}
          {!isDashboard && !isProfile && (
            <PlaceholderView viewId={activeView} onBack={() => go('dashboard')} />
          )}
        </main>
      </div>

      {toastNode}
    </div>
  )
}
