import { useMemo, useState } from 'react'
import Logo from './Logo.jsx'
import {
  ArrowRightIcon,
  BuildingIcon,
  CheckIcon,
  ChevronDownIcon,
  GridIcon,
  ListIcon,
  LogOutIcon,
  PhoneIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from './icons.jsx'

const CURRENT_YEAR = new Date().getFullYear()

const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Sort by Name' },
  { value: 'name-desc', label: 'Name (Z to A)' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
]

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'mine', label: 'My companies' },
  { id: 'customer', label: 'Customer' },
]

function CompanyCard({ company, active, onAccess }) {
  return (
    <article className={`company-card${active ? ' is-current' : ''}`}>
      <div className="company-card-top">
        <span className="company-card-icon" aria-hidden="true">
          <BuildingIcon size={23} />
        </span>
        <div className="company-card-title">
          <h3 title={company.name}>{company.name}</h3>
          <p>@{company.slug || 'company'}</p>
        </div>
        {active && (
          <span className="company-current" title="Currently active">
            <CheckIcon size={13} />
            <span className="sr-only">Currently active</span>
          </span>
        )}
      </div>

      <div className="company-badges">
        <span className="badge badge-owner">Owner</span>
      </div>

      <button type="button" className="company-access" onClick={() => onAccess(company)}>
        Access
        <ArrowRightIcon size={16} />
      </button>
    </article>
  )
}

function CreateCompanyCard({ onCreate }) {
  return (
    <button type="button" className="company-card create-company-card" onClick={onCreate}>
      <span className="company-card-top">
        <span className="company-card-icon create-plus" aria-hidden="true">
          <PlusIcon size={23} />
        </span>
        <span className="company-card-title">
          <span className="create-title">Create New Company</span>
          <span className="create-sub">Set up a new business entity</span>
        </span>
      </span>
      <span className="create-cta">
        Create Company
        <ArrowRightIcon size={16} />
      </span>
    </button>
  )
}

export default function CompanySwitcher({
  companies,
  activeCompanyId,
  onAccess,
  onCreate,
  onSignOut,
  onBack,
  onToast,
}) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('name-asc')
  const [view, setView] = useState('grid')
  const [filter, setFilter] = useState('all')
  const [inviteOpen, setInviteOpen] = useState(false)

  // Every saved company belongs to the signed-in user (role: Owner). Companies where the
  // user is a customer will be added later, so the Customer filter is empty for now.
  const counts = { all: companies.length, mine: companies.length, customer: 0 }

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = companies.filter((company) => {
      if (filter === 'customer') return false
      if (!query) return true
      return (
        company.name.toLowerCase().includes(query) ||
        (company.slug || '').toLowerCase().includes(query)
      )
    })

    const sorted = [...filtered]
    if (sort === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name))
    else if (sort === 'name-desc') sorted.sort((a, b) => b.name.localeCompare(a.name))
    else if (sort === 'newest') {
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } else if (sort === 'oldest') {
      sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    }
    return sorted
  }, [companies, search, sort, filter])

  const trimmedSearch = search.trim()

  return (
    <div className="switcher-page">
      <div className="switcher-shell">
        <header className="switcher-head">
          <button
            type="button"
            className="switcher-logo"
            onClick={onBack}
            aria-label="Back to dashboard"
            title="Back to dashboard"
          >
            <Logo size={62} />
          </button>
          <button type="button" className="switcher-back" onClick={onBack} aria-label="Back to dashboard" title="Back to dashboard">
            <XIcon size={18} />
          </button>
          <h1>Select Company</h1>
          <p>Choose which company you&apos;d like to access or create a new one</p>
        </header>

        <section className="switcher-panel" aria-label="Company filters">
          <div className="switcher-search">
            <SearchIcon size={19} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search companies by name or slug..."
              aria-label="Search companies by name or slug"
              spellCheck="false"
              autoComplete="off"
            />
          </div>

          <div className="switcher-select">
            <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort companies">
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon size={18} />
          </div>

          <div className="view-toggle" role="group" aria-label="Layout">
            <button
              type="button"
              className={view === 'grid' ? 'is-active' : ''}
              onClick={() => setView('grid')}
              aria-pressed={view === 'grid'}
              aria-label="Grid view"
              title="Grid view"
            >
              <GridIcon size={18} />
            </button>
            <button
              type="button"
              className={view === 'list' ? 'is-active' : ''}
              onClick={() => setView('list')}
              aria-pressed={view === 'list'}
              aria-label="List view"
              title="List view"
            >
              <ListIcon size={19} />
            </button>
          </div>

          <div className="switcher-divider" />

          <div className="switcher-stats" aria-live="polite">
            <span>
              <strong>{counts.all}</strong> {counts.all === 1 ? 'company' : 'companies'}
            </span>
            <span>
              Showing {visible.length} of {counts.all}
            </span>
          </div>

          <div className="filter-chips" role="group" aria-label="Filter companies">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`filter-chip${filter === item.id ? ' is-active' : ''}`}
                onClick={() => setFilter(item.id)}
                aria-pressed={filter === item.id}
              >
                {item.label}
                <span>{counts[item.id]}</span>
              </button>
            ))}
          </div>
        </section>

        <button
          type="button"
          className="invite-link"
          onClick={() => setInviteOpen((open) => !open)}
          aria-expanded={inviteOpen}
        >
          <PhoneIcon size={15} />
          Invited by your mobile number?
        </button>

        {inviteOpen && (
          <p className="invite-hint">
            Ask a company owner to add the mobile number saved on your company profile. Companies
            you are invited to as a customer will then appear under the Customer tab.
          </p>
        )}

        <h2 className="switcher-section">
          <BuildingIcon size={18} />
          My Companies
        </h2>

        {visible.length === 0 && (
          <div className="company-empty">
            <span className="empty-icon">
              <BuildingIcon size={28} />
            </span>
            {filter === 'customer' ? (
              <>
                <h3>No customer companies yet</h3>
                <p>
                  Companies you are invited to as a customer will appear here. Switch back to
                  &ldquo;All&rdquo; to see the companies you own.
                </p>
                <button type="button" className="btn-secondary btn-small" onClick={() => setFilter('all')}>
                  Show my companies
                </button>
              </>
            ) : (
              <>
                <h3>No companies match your search</h3>
                <p>
                  Nothing found for &ldquo;{trimmedSearch}&rdquo;. Try a different name or slug.
                </p>
                <button type="button" className="btn-secondary btn-small" onClick={() => setSearch('')}>
                  Clear search
                </button>
              </>
            )}
          </div>
        )}

        <div className={`company-cards${view === 'list' ? ' is-list' : ''}`}>
          {visible.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
              active={String(company.id) === String(activeCompanyId)}
              onAccess={onAccess}
            />
          ))}
          <CreateCompanyCard onCreate={onCreate} />
        </div>

        <button type="button" className="switcher-signout" onClick={onSignOut}>
          <LogOutIcon size={17} />
          Sign out
        </button>

        <footer className="switcher-foot">
          <div className="switcher-foot-rule" />
          <p>© {CURRENT_YEAR} LB. All rights reserved.</p>
          <div className="switcher-foot-links">
            <button type="button" onClick={() => onToast('Privacy policy is coming soon')}>
              Privacy
            </button>
            <button type="button" onClick={() => onToast('Terms of service are coming soon')}>
              Terms
            </button>
            <button type="button" onClick={() => onToast('Support is coming soon')}>
              Support
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
