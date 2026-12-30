import { useEffect, useMemo, useState } from 'react'
import {
  Accordion,
  Badge,
  Card,
  Checkbox,
  CopyButton,
  EmptyState,
  Field,
  Grid,
  IconButton,
  InfoBanner,
  Modal,
  Pagination,
  Progress,
  SearchInput,
  SelectInput,
  SetPage,
  TextInput,
  Toggle,
  TrashIcon,
} from './ui.jsx'
import { formatIst, timeAgo, uid, useSetting, useSettingsCtx } from './store.js'
import { CheckIcon, ClockIcon, PlusIcon, ShieldIcon, UsersIcon } from '../icons.jsx'

/* ============================================================
   Permission catalog — 245 permissions across 18 modules
   ============================================================ */

const p = (label, action) => ({ label, action })

function docSet(docs, actions = ['View', 'Create', 'Edit', 'Delete']) {
  const out = []
  docs.forEach((doc) => {
    actions.forEach((action) => {
      out.push(p(`${action} ${doc}`, action))
    })
  })
  return out
}

const MODULE_DEFS = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    items: [p('View dashboard', 'View')],
  },
  {
    id: 'sales',
    name: 'Sales',
    items: [
      p('View sales dashboard', 'View'),
      p('View ALL sales documents (every type)', 'View'),
      p('Create ALL sales documents (every type)', 'Create'),
      p("Change an item's rate on invoices (when rates are locked)", 'change_rate'),
      ...docSet(['Quotations', 'Estimates', 'Sales Orders', 'Delivery Orders', 'Proforma Invoices', 'Sales Invoices', 'Credit Notes', 'Recurring Invoices']),
      p('Print sales documents', 'Print'),
      p('Export sales documents', 'Export'),
      p('Share sales documents', 'Share'),
      p('Approve sales documents', 'Approve'),
      p('Cancel sales documents', 'Cancel'),
      p('Convert documents to the next stage', 'Create'),
      p('Record customer receipt', 'Create'),
      p('Collect payment', 'Create'),
      p('Apply discount on invoices', 'Approve'),
      p('View sales reports', 'View'),
      p('Export sales reports', 'Export'),
      p('Manage sales settings', 'Manage'),
    ],
  },
  {
    id: 'contacts',
    name: 'Contacts',
    items: [
      ...docSet(['Customers'], ['View', 'Create', 'Edit', 'Delete']),
      ...docSet(['Vendors'], ['View', 'Create', 'Edit', 'Delete']),
      p('View customer groups', 'View'),
      p('Manage customer groups', 'Manage'),
      p('View vendor groups', 'View'),
      p('Manage vendor groups', 'Manage'),
      p('Import contacts', 'Create'),
      p('Export contacts', 'Export'),
      p('Merge duplicate contacts', 'Manage'),
      p('View contact statements', 'View'),
      p('Send statements to contacts', 'Share'),
      p('Manage contact credit limits', 'Edit'),
    ],
  },
  {
    id: 'field-sales',
    name: 'Field Sales',
    items: [
      p('View routes / beats', 'View'),
      p('Manage routes / beats', 'Manage'),
      p('View visits', 'View'),
      p('Create / edit visits', 'Create'),
      p('Delete visits', 'Delete'),
      p('View vans', 'View'),
      p('Manage vans', 'Manage'),
      p('View sales targets', 'View'),
      p('Set sales targets', 'Edit'),
      p('View live map', 'View'),
      p('View daily performance', 'View'),
      p('Export field sales data', 'Export'),
      p('Use Field Sales App', 'View'),
      p('Approve field sales expenses', 'Approve'),
    ],
  },
  {
    id: 'dispatch',
    name: 'Dispatch & Logistics',
    items: [
      p('View lorries', 'View'),
      p('Create / edit lorries', 'Edit'),
      p('Delete lorries', 'Delete'),
      p('View trips', 'View'),
      p('Create / edit trips', 'Create'),
      p('Delete trips', 'Delete'),
      p('Assign trips to lorries', 'Edit'),
      p('Update trip status', 'Edit'),
      p('View trip expenses', 'View'),
      p('Manage trip expenses', 'Manage'),
      p('Export dispatch data', 'Export'),
      p('Approve trip costs', 'Approve'),
    ],
  },
  {
    id: 'delivery-rounds',
    name: 'Delivery Rounds',
    items: [
      p('View rounds', 'View'),
      p('Create / edit rounds', 'Create'),
      p('Delete rounds', 'Delete'),
      p('View standing orders', 'View'),
      p('Create / edit standing orders', 'Create'),
      p('View daily delivery log', 'View'),
      p('Record milk received', 'Create'),
      p('View delivery summary', 'View'),
    ],
  },
  {
    id: 'accounting',
    name: 'Accounting',
    items: [
      p('View chart of accounts', 'View'),
      p('Create / edit accounts', 'Edit'),
      p('Delete accounts', 'Delete'),
      p('View journal entries', 'View'),
      p('Create / edit journal entries', 'Create'),
      p('Delete journal entries', 'Delete'),
      p('Post journal entries', 'Approve'),
      p('View ledgers', 'View'),
      p('View trial balance', 'View'),
      p('View profit & loss', 'View'),
      p('View balance sheet', 'View'),
      p('View cash flow', 'View'),
      p('View day book', 'View'),
      p('Reconcile bank accounts', 'Edit'),
      p('Manage bank accounts', 'Manage'),
      p('View opening balances', 'View'),
      p('Set opening balances', 'Edit'),
      p('Close financial year', 'Approve'),
      p('Reopen financial year', 'Approve'),
      p('Lock financial year', 'Manage'),
      p('View audit log', 'View'),
      p('Export accounting reports', 'Export'),
      p('Record contra entries', 'Create'),
      p('Record expense entries', 'Create'),
      p('Manage accounting settings', 'Manage'),
      p('Approve accounting adjustments', 'Approve'),
    ],
  },
  {
    id: 'payroll',
    name: 'Payroll & HR',
    items: [
      p('View employees', 'View'),
      p('Create / edit employees', 'Edit'),
      p('Delete employees', 'Delete'),
      p('View salary structures', 'View'),
      p('Manage salary structures', 'Manage'),
      p('Run payroll', 'Create'),
      p('Approve payroll', 'Approve'),
      p('Mark salary as paid', 'Edit'),
      p('View payslips', 'View'),
      p('Email payslips', 'Share'),
      p('View attendance', 'View'),
      p('Mark attendance', 'Edit'),
      p('View leave requests', 'View'),
      p('Approve leave requests', 'Approve'),
      p('Manage salary advances', 'Manage'),
      p('View PF & ESI settings', 'View'),
      p('Manage PF & ESI settings', 'Manage'),
      p('Export payroll reports', 'Export'),
      p('View employee documents', 'View'),
      p('Manage employee documents', 'Manage'),
    ],
  },
  {
    id: 'inventory',
    name: 'Inventory',
    items: [
      p('View products', 'View'),
      p('Create / edit products', 'Edit'),
      p('Delete products', 'Delete'),
      p('View stock overview', 'View'),
      p('Adjust stock', 'Edit'),
      p('Approve stock adjustments', 'Approve'),
      p('Transfer stock between warehouses', 'Create'),
      p('View warehouses', 'View'),
      p('Manage warehouses', 'Manage'),
      p('View batch & expiry details', 'View'),
      p('Manage batch & expiry details', 'Edit'),
      p('View stock valuation', 'View'),
      p('View stock movement history', 'View'),
      p('Set reorder levels', 'Edit'),
      p('Manage units of measure', 'Manage'),
      p('Manage product categories', 'Manage'),
      p('Manage product variants', 'Manage'),
      p('Export inventory reports', 'Export'),
    ],
  },
  {
    id: 'purchases',
    name: 'Purchases',
    items: [
      p('View purchase dashboard', 'View'),
      p('View ALL purchase documents (every type)', 'View'),
      p('Create ALL purchase documents (every type)', 'Create'),
      p("Change an item's rate on purchase bills (when rates are locked)", 'change_rate'),
      ...docSet(['Purchase Requisitions', 'Request for Quotations', 'Vendor Quotations', 'Purchase Orders', 'Goods Received Notes']),
    ],
  },
  {
    id: 'courier',
    name: 'Courier',
    items: [
      p('View courier dashboard', 'View'),
      p('Create / edit shipments', 'Edit'),
      p('Delete shipments', 'Delete'),
      p('Manage carrier rate cards', 'Manage'),
      p('Manage fuel & surcharges', 'Manage'),
      p('View AWB register', 'View'),
      p('Print shipping labels', 'Print'),
      p('Export courier reports', 'Export'),
    ],
  },
  {
    id: 'recruitment',
    name: 'Recruitment',
    items: [
      p('View job openings', 'View'),
      p('Create / edit job openings', 'Edit'),
      p('Delete job openings', 'Delete'),
      p('View applicants', 'View'),
      p('Create / edit applicants', 'Edit'),
      p('View applications', 'View'),
      p('Create / edit applications', 'Edit'),
      p('Move applications through stages', 'Approve'),
      p('Schedule interviews', 'Create'),
      p('Export recruitment reports', 'Export'),
    ],
  },
  {
    id: 'settings',
    name: 'Settings',
    items: [
      p('View company profile', 'View'),
      p('Edit company profile', 'Edit'),
      p('Manage users & roles', 'Manage'),
      p('Invite team members', 'Create'),
      p('Manage roles & permissions', 'Manage'),
      p('Manage modules', 'Manage'),
      p('Manage currency settings', 'Manage'),
      p('Manage tax settings', 'Manage'),
      p('Manage invoice settings', 'Manage'),
      p('Manage print templates', 'Print'),
      p('Manage workflow rules', 'Manage'),
      p('Manage integrations', 'Manage'),
      p('Manage API keys', 'Manage'),
      p('Manage payment gateways', 'Manage'),
      p('View change history', 'View'),
      p('Manage AI drafts', 'Manage'),
    ],
  },
  {
    id: 'records',
    name: 'Records',
    items: [
      p('View records', 'View'),
      p('Create / edit records', 'Edit'),
      p('Delete records', 'Delete'),
      p('Design registers & formulas', 'Manage'),
      p('Print records', 'Print'),
      p('Export records', 'Export'),
    ],
  },
  {
    id: 'mailbox',
    name: 'Mail Box',
    items: [
      p('View mail box', 'View'),
      p('Connect mailboxes', 'Manage'),
      p('Read bills & receipts', 'View'),
      p('Archive / delete mail', 'Delete'),
      p('Mark mail as reviewed', 'Edit'),
      p('Export mail attachments', 'Export'),
    ],
  },
  {
    id: 'backups',
    name: 'Backups',
    items: [
      p('View backups', 'View'),
      p('Create backup', 'Create'),
      p('Download backup', 'Export'),
      p('Restore backup', 'Manage'),
    ],
  },
  {
    id: 'print',
    name: 'Print',
    items: [
      p('View print configurations', 'View'),
      p('Manage print configurations', 'Manage'),
      p('View print templates', 'View'),
      p('Manage print templates', 'Manage'),
    ],
  },
  {
    id: 'help',
    name: 'Help & Support',
    items: [
      p('View help & support', 'View'),
      p('Contact support', 'Create'),
    ],
  },
]

const CATALOG = MODULE_DEFS.flatMap((mod) =>
  mod.items.map((item, index) => ({ ...item, module: mod.id, key: `${mod.id}-${index}` })),
)
const TOTAL_PERMISSIONS = CATALOG.length
const ALL_MODULE_IDS = MODULE_DEFS.map((mod) => mod.id)

const BUILT_IN_ROLES = [
  {
    id: 'owner',
    name: 'Owner',
    description: 'Full access to every module and setting.',
    tone: 'cyan',
    all: ALL_MODULE_IDS,
    view: [],
  },
  {
    id: 'admin',
    name: 'Admin',
    description: 'Runs day-to-day operations across all modules.',
    tone: 'blue',
    all: ALL_MODULE_IDS,
    view: [],
  },
  {
    id: 'accountant',
    name: 'Accountant',
    description: 'Handles finance, invoicing, payments and reports.',
    tone: 'green',
    all: ['dashboard', 'sales', 'contacts', 'accounting', 'payroll', 'purchases', 'print'],
    view: ['inventory', 'settings', 'backups', 'help'],
  },
  {
    id: 'sales',
    name: 'Sales',
    description: 'Quotes, orders, invoices and customer follow-ups.',
    tone: 'amber',
    all: ['dashboard', 'sales', 'contacts', 'field-sales', 'delivery-rounds'],
    view: ['inventory', 'print', 'help'],
  },
  {
    id: 'viewer',
    name: 'Viewer',
    description: 'Read-only access to records and reports.',
    tone: 'purple',
    all: [],
    view: ['dashboard', 'sales', 'contacts', 'accounting', 'inventory', 'purchases', 'print', 'help'],
  },
]

function roleHas(role, perm) {
  if (role.all) {
    if (role.all.includes(perm.module)) return true
    return role.view.includes(perm.module) && perm.action === 'View'
  }
  return role.keys.includes(perm.key)
}

function roleCount(role) {
  return CATALOG.reduce((total, perm) => total + (roleHas(role, perm) ? 1 : 0), 0)
}

const ROLE_PRESETS = [
  {
    id: 'billing',
    label: 'Billing User',
    description: 'Create invoices, receipts and manage customers.',
    keys: () =>
      CATALOG.filter(
        (perm) =>
          perm.module === 'dashboard' ||
          (perm.module === 'sales' && ['View', 'Create', 'Edit', 'Print', 'Share'].includes(perm.action)) ||
          (perm.module === 'contacts' && ['View', 'Create', 'Edit'].includes(perm.action)) ||
          (perm.module === 'inventory' && perm.action === 'View') ||
          (perm.module === 'print' && perm.action === 'View'),
      ).map((perm) => perm.key),
  },
  {
    id: 'purchase',
    label: 'Purchase User',
    description: 'Raise purchase orders, record bills and manage vendors.',
    keys: () =>
      CATALOG.filter(
        (perm) =>
          perm.module === 'dashboard' ||
          perm.module === 'purchases' ||
          (perm.module === 'contacts' && ['View', 'Create', 'Edit'].includes(perm.action)) ||
          (perm.module === 'inventory' && ['View', 'Edit'].includes(perm.action)) ||
          (perm.module === 'accounting' && ['View', 'Create'].includes(perm.action)) ||
          (perm.module === 'print' && perm.action === 'View'),
      ).map((perm) => perm.key),
  },
  {
    id: 'manager',
    label: 'Manager User',
    description: 'Oversees sales, purchases, stock and team performance.',
    keys: () =>
      CATALOG.filter(
        (perm) =>
          ['dashboard', 'sales', 'contacts', 'field-sales', 'delivery-rounds', 'inventory', 'purchases', 'payroll', 'print', 'help'].includes(perm.module) ||
          (perm.module === 'accounting' && perm.action === 'View'),
      ).map((perm) => perm.key),
  },
]

const KEY_TO_MODULE = Object.fromEntries(CATALOG.map((perm) => [perm.key, perm.module]))

/* ============================================================
   F. Users & Roles
   ============================================================ */

const INVITE_ROLES = [
  { value: 'Accountant', label: 'Accountant - Handles finance, invoicing, payments & reports' },
  { value: 'Sales', label: 'Sales - Quotations, orders, invoices and customer follow-ups' },
  { value: 'HR Manager', label: 'HR Manager - Employees, attendance, leave and payroll' },
  { value: 'Operations Manager', label: 'Operations Manager - Dispatch, inventory and field sales' },
  { value: 'Project Manager', label: 'Project Manager - Projects, tasks and team workload' },
  { value: 'Viewer', label: 'Viewer - Read-only access to records and reports' },
]

const USERS_LIMIT = 3
const AUDITORS_LIMIT = 1

const EMPTY_INVITE = { role: 'Accountant', name: '', email: '', setPassword: false }

function roleTone(role) {
  const map = { Owner: 'cyan', Admin: 'blue', Accountant: 'green', Sales: 'amber', Auditor: 'purple', Viewer: 'neutral' }
  return map[role] || 'neutral'
}

export function UsersRoles() {
  const { toast, user, company, companyId } = useSettingsCtx()
  const [members, setMembers] = useSetting('teamMembers', [])
  const [inviteOpen, setInviteOpen] = useState(false)
  const [auditorOpen, setAuditorOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_INVITE)
  const [error, setError] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)

  // The signed-in owner always occupies the first user seat.
  const owner = useMemo(
    () => ({
      id: 'owner',
      name: user?.fullName || user?.name || 'Owner',
      email: user?.email || '',
      role: 'Owner',
      status: 'Active',
      invitedBy: 'System',
      date: company?.createdAt || company?.created_at || new Date().toISOString(),
      lastActivity: new Date().toISOString(),
      seat: 'user',
    }),
    [user, company],
  )

  const all = useMemo(() => [owner, ...members], [owner, members])
  const userSeats = all.filter((member) => member.role !== 'Auditor')
  const auditorSeats = all.filter((member) => member.role === 'Auditor')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter((member) => {
      if (q && !`${member.name} ${member.email}`.toLowerCase().includes(q)) return false
      if (roleFilter && member.role !== roleFilter) return false
      if (statusFilter && member.status !== statusFilter) return false
      return true
    })
  }, [all, search, roleFilter, statusFilter])

  const pages = Math.max(1, Math.ceil(filtered.length / perPage))
  const safePage = Math.min(page, pages)
  const pageRows = filtered.slice((safePage - 1) * perPage, safePage * perPage)

  useEffect(() => {
    setPage(1)
  }, [search, roleFilter, statusFilter, perPage])

  const openInvite = () => {
    setForm(EMPTY_INVITE)
    setError('')
    setInviteOpen(true)
  }

  const openAuditor = () => {
    setForm({ ...EMPTY_INVITE, role: 'Auditor' })
    setError('')
    setAuditorOpen(true)
  }

  const sendInvite = (isAuditor) => {
    if (!form.name.trim()) {
      setError('Name is required')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a valid email address')
      return
    }
    const nextRole = isAuditor ? 'Auditor' : form.role
    const record = {
      id: uid('member'),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      role: nextRole,
      status: 'Invited',
      invitedBy: user?.fullName || 'Owner',
      date: new Date().toISOString(),
      lastActivity: '',
      seat: isAuditor ? 'auditor' : 'user',
      inviteLink: `https://app.laabam.one/invite?company=${companyId}&email=${encodeURIComponent(form.email.trim().toLowerCase())}`,
      history: [
        {
          when: new Date().toISOString(),
          text: form.setPassword
            ? `Invited as ${nextRole} — password set by ${user?.fullName || 'Owner'}, no email sent`
            : `Invited as ${nextRole} — invitation email sent to ${form.email.trim().toLowerCase()}`,
        },
      ],
    }
    setMembers([...members, record])
    setInviteOpen(false)
    setAuditorOpen(false)
    toast?.(`Invitation sent to ${record.email}`)
  }

  const updateMember = (id, patch) => setMembers(members.map((member) => (member.id === id ? { ...member, ...patch } : member)))
  const removeMember = (id) => {
    setMembers(members.filter((member) => member.id !== id))
    toast?.('Member removed')
  }

  const inviteModal = (isAuditor) => {
    const open = isAuditor ? auditorOpen : inviteOpen
    const close = () => (isAuditor ? setAuditorOpen(false) : setInviteOpen(false))
    const subject = isAuditor ? 'Auditor' : 'Team Member'
    return (
      <Modal
        open={open}
        onClose={close}
        title={isAuditor ? 'Invite Auditor' : 'Invite Member'}
        size="sm"
        footer={
          <>
            <button type="button" className="set-btn is-ghost" onClick={close}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={() => sendInvite(isAuditor)}>
              Send Invitation
            </button>
          </>
        }
      >
        <div className="set-stack">
          {!isAuditor && (
            <Field label="Role" required>
              <SelectInput
                value={form.role}
                options={INVITE_ROLES}
                onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
              />
            </Field>
          )}
          {isAuditor && (
            <Field label="Role">
              <TextInput value="Auditor - Read-only access to records and reports" readOnly />
            </Field>
          )}
          <Field label="Name" required error={error === 'Name is required' ? error : ''}>
            <TextInput
              value={form.name}
              placeholder="John Doe"
              onChange={(event) => {
                setForm((prev) => ({ ...prev, name: event.target.value }))
                setError('')
              }}
            />
          </Field>
          <Field label="Email Address" required error={error && error !== 'Name is required' ? error : ''}>
            <TextInput
              type="email"
              value={form.email}
              placeholder="john@example.com"
              onChange={(event) => {
                setForm((prev) => ({ ...prev, email: event.target.value }))
                setError('')
              }}
            />
          </Field>
          <Checkbox
            checked={form.setPassword}
            onChange={(value) => setForm((prev) => ({ ...prev, setPassword: value }))}
            label="Set their password now instead of emailing an invitation"
            hint="For someone who cannot find the invitation email. You tell them the password; they can change it later."
          />
          <InfoBanner tone="info">
            {subject} will receive an email invitation to join your company. Access is determined by the assigned role
            and its permissions.
          </InfoBanner>
        </div>
      </Modal>
    )
  }

  const history = members
    .flatMap((member) => (member.history || []).map((item) => ({ ...item, member: member.name })))
    .sort((a, b) => new Date(b.when) - new Date(a.when))

  return (
    <SetPage
      title="Users & Roles"
      subtitle="Invite your team, assign roles and control who can see or change what."
      actions={
        <>
          <button type="button" className="set-btn is-ghost" onClick={() => setHistoryOpen(true)}>
            <ClockIcon size={15} /> History
          </button>
          <button type="button" className="set-btn is-ghost" onClick={openAuditor}>
            <ShieldIcon size={15} /> Invite Auditor
          </button>
          <button type="button" className="set-btn is-primary" onClick={openInvite}>
            <PlusIcon size={15} /> Invite Member
          </button>
        </>
      }
    >
      <div className="set-seat-grid">
        <div className="set-seat-card">
          <div className="set-seat-head">
            <span className="set-seat-title">
              <UsersIcon size={17} /> Users
            </span>
            <strong>
              {userSeats.length} / {USERS_LIMIT}
            </strong>
          </div>
          <Progress value={(userSeats.length / USERS_LIMIT) * 100} />
          <span className="set-hint">{Math.max(0, USERS_LIMIT - userSeats.length)} slots remaining</span>
        </div>
        <div className="set-seat-card">
          <div className="set-seat-head">
            <span className="set-seat-title">
              <ShieldIcon size={17} /> Auditors
            </span>
            <strong>
              {auditorSeats.length} / {AUDITORS_LIMIT}
            </strong>
          </div>
          <Progress value={(auditorSeats.length / AUDITORS_LIMIT) * 100} tone="purple" />
          <span className="set-hint">{Math.max(0, AUDITORS_LIMIT - auditorSeats.length)} slots remaining</span>
        </div>
      </div>

      <Card pad={false}>
        <div className="set-toolbar">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email..." />
          <SelectInput
            className="set-filter-select"
            value={roleFilter}
            placeholder="All Roles"
            options={['Owner', 'Admin', 'Accountant', 'Sales', 'HR Manager', 'Operations Manager', 'Project Manager', 'Viewer', 'Auditor']}
            onChange={(event) => setRoleFilter(event.target.value)}
          />
          <SelectInput
            className="set-filter-select"
            value={statusFilter}
            placeholder="All Status"
            options={['Active', 'Invited', 'Inactive']}
            onChange={(event) => setStatusFilter(event.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={<UsersIcon size={22} />} title="No members found" text="Try a different search, role or status." />
        ) : (
          <>
            <div className="set-table-wrap">
              <table className="set-table">
                <thead>
                  <tr>
                    <th>User / Member</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Invited By</th>
                    <th>Date</th>
                    <th>Last Activity</th>
                    <th className="is-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="set-user-cell">
                          <span className="set-avatar">{(member.name || '?').slice(0, 1).toUpperCase()}</span>
                          <div>
                            <div className="set-cell-main">{member.name}</div>
                            <div className="set-cell-sub">{member.email || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge tone={roleTone(member.role)}>{member.role}</Badge>
                      </td>
                      <td>
                        <Badge tone={member.status === 'Active' ? 'green' : member.status === 'Invited' ? 'amber' : 'neutral'}>{member.status}</Badge>
                      </td>
                      <td>{member.invitedBy || '—'}</td>
                      <td>
                        <div className="set-cell-main">{formatIst(member.date)}</div>
                        <div className="set-cell-sub">{timeAgo(member.date)}</div>
                      </td>
                      <td>
                        {member.lastActivity ? (
                          <>
                            <div className="set-cell-main">{timeAgo(member.lastActivity)}</div>
                            <div className="set-cell-sub">{formatIst(member.lastActivity)}</div>
                          </>
                        ) : (
                          <span className="set-dash">—</span>
                        )}
                      </td>
                      <td>
                        <div className="set-row-actions is-end">
                          {member.id !== 'owner' && member.status === 'Invited' && (
                            <CopyButton
                              text={member.inviteLink || `https://app.laabam.one/invite?company=${companyId}&email=${encodeURIComponent(member.email)}`}
                              label="Copy invite link"
                            />
                          )}
                          {member.id !== 'owner' && member.status === 'Invited' && (
                            <IconButton label="Mark as active" tone="green" onClick={() => updateMember(member.id, { status: 'Active', lastActivity: new Date().toISOString() })}>
                              <CheckIcon size={15} />
                            </IconButton>
                          )}
                          {member.id !== 'owner' && (
                            <IconButton label="Remove member" tone="danger" onClick={() => removeMember(member.id)}>
                              <TrashIcon size={15} />
                            </IconButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              from={filtered.length === 0 ? 0 : (safePage - 1) * perPage + 1}
              to={Math.min(safePage * perPage, filtered.length)}
              total={filtered.length}
              page={safePage}
              pages={pages}
              perPage={perPage}
              onPerPage={setPerPage}
              onPrev={() => setPage(Math.max(1, safePage - 1))}
              onNext={() => setPage(Math.min(pages, safePage + 1))}
            />
          </>
        )}
      </Card>

      {inviteModal(false)}
      {inviteModal(true)}

      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Invitation History" size="md">
        {history.length === 0 ? (
          <EmptyState icon={<ClockIcon size={22} />} title="No invitations yet" text="Invitations you send to team members and auditors will be listed here." />
        ) : (
          <div className="set-timeline">
            {history.map((item, index) => (
              <div key={index} className="set-timeline-item">
                <span className="set-timeline-dot" />
                <div>
                  <strong>{item.member}</strong>
                  <p>{item.text}</p>
                  <span className="set-hint">
                    {formatIst(item.when)} · {timeAgo(item.when)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </SetPage>
  )
}

/* ============================================================
   G. Roles and Permissions
   ============================================================ */

const EMPTY_ROLE = { name: '', description: '' }

export function RolesPermissions() {
  const { toast } = useSettingsCtx()
  const [customRoles, setCustomRoles] = useSetting('customRoles', [])
  const [members] = useSetting('teamMembers', [])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_ROLE)
  const [selected, setSelected] = useState(() => new Set())
  const [openModules, setOpenModules] = useState(() => new Set(['dashboard', 'sales']))
  const [presetId, setPresetId] = useState('')

  const [search, setSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [expanded, setExpanded] = useState(() => new Set())

  const roles = useMemo(
    () => [
      ...BUILT_IN_ROLES.map((role) => ({ ...role, count: roleCount(role) })),
      ...customRoles.map((role) => ({ ...role, all: null, view: [], count: roleCount({ keys: role.keys || [] }) })),
    ],
    [customRoles],
  )
  const visibleRoles = roleFilter === 'all' ? roles : roles.filter((role) => role.id === roleFilter)

  const userCountFor = (role) => {
    if (role.id === 'owner') return 1
    return members.filter((member) => String(member.role).toLowerCase() === role.id).length
  }

  const openCreate = () => {
    setForm(EMPTY_ROLE)
    setSelected(new Set())
    setOpenModules(new Set(['dashboard', 'sales']))
    setPresetId('')
    setModalOpen(true)
  }

  const applyPreset = (preset) => {
    const keys = preset.keys()
    setSelected(new Set(keys))
    setPresetId(preset.id)
    setOpenModules(new Set(Array.from(new Set(keys.map((key) => KEY_TO_MODULE[key]).filter(Boolean)))))
    if (!form.name.trim()) setForm((prev) => ({ ...prev, name: preset.label.replace(' User', '') }))
  }

  const togglePerm = (key) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
    setPresetId('')
  }

  const toggleModulePerms = (mod) => {
    setSelected((prev) => {
      const next = new Set(prev)
      const keys = mod.items.map((_, index) => `${mod.id}-${index}`)
      const allOn = keys.every((key) => next.has(key))
      keys.forEach((key) => (allOn ? next.delete(key) : next.add(key)))
      return next
    })
    setPresetId('')
  }

  const createRole = () => {
    if (!form.name.trim()) return
    const record = {
      id: uid('role'),
      name: form.name.trim(),
      description: form.description.trim() || 'Custom role',
      keys: Array.from(selected),
    }
    setCustomRoles([...customRoles, record])
    setModalOpen(false)
    toast?.(`${record.name} role created with ${record.keys.length} permission${record.keys.length === 1 ? '' : 's'}`)
  }

  const removeRole = (id) => {
    setCustomRoles(customRoles.filter((role) => role.id !== id))
    if (roleFilter === id) setRoleFilter('all')
    toast?.('Custom role deleted')
  }

  const q = search.trim().toLowerCase()
  const moduleFiltered = MODULE_DEFS.map((mod) => ({
    ...mod,
    perms: mod.items
      .map((item, index) => ({ ...item, key: `${mod.id}-${index}` }))
      .filter((item) => !q || item.label.toLowerCase().includes(q) || item.action.toLowerCase().includes(q)),
  })).filter((mod) => (!moduleFilter || mod.id === moduleFilter) && mod.perms.length > 0)

  const allVisibleExpanded = moduleFiltered.length > 0 && moduleFiltered.every((mod) => expanded.has(mod.id))

  const toggleAll = (open) => {
    if (open) setExpanded(new Set(moduleFiltered.map((mod) => mod.id)))
    else setExpanded(new Set())
  }

  const renderModalModule = (mod) => {
    const perms = mod.items.map((item, index) => ({ ...item, key: `${mod.id}-${index}` }))
    const keys = perms.map((item) => item.key)
    const selectedInModule = keys.filter((key) => selected.has(key)).length
    const allOn = selectedInModule === keys.length
    const open = openModules.has(mod.id)
    return (
      <Accordion
        key={mod.id}
        title={mod.name}
        count={`${selectedInModule}/${keys.length}`}
        open={open}
        onToggle={(next) =>
          setOpenModules((prev) => {
            const set = new Set(prev)
            if (next) set.add(mod.id)
            else set.delete(mod.id)
            return set
          })
        }
        right={
          <span onClick={(event) => event.stopPropagation()}>
            <Checkbox checked={allOn} onChange={() => toggleModulePerms(mod)} label="" />
          </span>
        }
      >
        <div className="set-perm-list">
          {perms.map((perm) => (
            <div key={perm.key} className={`set-perm-row ${selected.has(perm.key) ? 'is-on' : ''}`}>
              <Checkbox checked={selected.has(perm.key)} onChange={() => togglePerm(perm.key)} label={perm.label} />
              <Badge tone="neutral">{perm.action}</Badge>
            </div>
          ))}
        </div>
      </Accordion>
    )
  }

  return (
    <SetPage
      title="Roles and Permissions"
      subtitle="Decide exactly what each role can view, create, edit, approve or delete."
      actions={
        <button type="button" className="set-btn is-primary" onClick={openCreate}>
          <PlusIcon size={15} /> Create Role
        </button>
      }
    >
      <div className="set-role-grid">
        {roles.map((role) => (
          <button
            key={role.id}
            type="button"
            className={`set-role-card ${roleFilter === role.id ? 'is-active' : ''}`}
            onClick={() => setRoleFilter(roleFilter === role.id ? 'all' : role.id)}
          >
            <div className="set-role-card-head">
              <span className={`set-role-dot is-${role.tone || 'cyan'}`} />
              <strong>{role.name}</strong>
              {!role.all && <Badge tone="purple">Custom</Badge>}
            </div>
            <p>{role.description}</p>
            <div className="set-role-meta">
              <span>
                <UsersIcon size={13} /> {userCountFor(role)} user{userCountFor(role) === 1 ? '' : 's'}
              </span>
              <span>
                <ShieldIcon size={13} /> {role.count} / {TOTAL_PERMISSIONS} permissions
              </span>
            </div>
            {!role.all && (
              <span
                className="set-link is-danger set-role-remove"
                role="button"
                tabIndex={0}
                onClick={(event) => {
                  event.stopPropagation()
                  removeRole(role.id)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.stopPropagation()
                    removeRole(role.id)
                  }
                }}
              >
                Remove role
              </span>
            )}
          </button>
        ))}
      </div>

      <Card pad={false}>
        <div className="set-toolbar">
          <SearchInput value={search} onChange={setSearch} placeholder="Search permissions..." />
          <SelectInput
            className="set-filter-select"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            options={[{ value: 'all', label: 'All Roles' }, ...roles.map((role) => ({ value: role.id, label: role.name }))]}
          />
          <SelectInput
            className="set-filter-select"
            value={moduleFilter}
            placeholder="All Modules"
            options={MODULE_DEFS.map((mod) => ({ value: mod.id, label: mod.name }))}
            onChange={(event) => setModuleFilter(event.target.value)}
          />
          <div className="set-toolbar-actions">
            <button type="button" className="set-btn is-ghost is-sm" onClick={() => toggleAll(true)} disabled={allVisibleExpanded}>
              Expand All
            </button>
            <button type="button" className="set-btn is-ghost is-sm" onClick={() => toggleAll(false)} disabled={expanded.size === 0}>
              Collapse All
            </button>
          </div>
        </div>

        <div className="set-matrix-head" style={{ gridTemplateColumns: `minmax(240px, 1fr) repeat(${visibleRoles.length}, 88px)` }}>
          <span>Permission ({TOTAL_PERMISSIONS} total)</span>
          {visibleRoles.map((role) => (
            <span key={role.id} className="is-center">
              {role.name}
            </span>
          ))}
        </div>

        {moduleFiltered.length === 0 ? (
          <EmptyState icon={<ShieldIcon size={22} />} title="No permissions found" text="Try another search word or module." />
        ) : (
          <div className="set-matrix-acc">
            {moduleFiltered.map((mod) => (
              <Accordion
                key={mod.id}
                title={mod.name}
                count={`${mod.perms.length}/${mod.items.length}`}
                open={expanded.has(mod.id)}
                onToggle={(next) =>
                  setExpanded((prev) => {
                    const set = new Set(prev)
                    if (next) set.add(mod.id)
                    else set.delete(mod.id)
                    return set
                  })
                }
              >
                <div className="set-matrix-body">
                  {mod.perms.map((perm) => (
                    <div
                      key={perm.key}
                      className="set-matrix-row"
                      style={{ gridTemplateColumns: `minmax(240px, 1fr) repeat(${visibleRoles.length}, 88px)` }}
                    >
                      <span className="set-matrix-label">
                        {perm.label}
                        <Badge tone="neutral">{perm.action}</Badge>
                      </span>
                      {visibleRoles.map((role) => {
                        const allowed = roleHas(role.all === null ? { keys: role.keys || [] } : role, perm)
                        return (
                          <span key={role.id} className={`set-matrix-cell ${allowed ? 'is-yes' : 'is-no'}`}>
                            {allowed ? <CheckIcon size={15} /> : '—'}
                          </span>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </Accordion>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Role"
        size="lg"
        footer={
          <>
            <span className="set-modal-counter">
              {selected.size} of {TOTAL_PERMISSIONS} permissions selected
            </span>
            <button type="button" className="set-btn is-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={createRole} disabled={!form.name.trim()}>
              Create Role
            </button>
          </>
        }
      >
        <div className="set-stack">
          <div className="set-field">
            <span className="set-label">Start from a preset</span>
            <div className="set-preset-pills">
              {ROLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`set-preset-pill ${presetId === preset.id ? 'is-active' : ''}`}
                  title={preset.description}
                  onClick={() => applyPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <Grid cols={2}>
            <Field label="Role Name" required>
              <TextInput
                value={form.name}
                placeholder="e.g. HR Manager"
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </Field>
            <Field label="Description">
              <TextInput
                value={form.description}
                placeholder="Brief description of this role"
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              />
            </Field>
          </Grid>
          <div className="set-counter-bar">
            <strong>
              {selected.size} of {TOTAL_PERMISSIONS} permissions selected
            </strong>
            <Progress value={(selected.size / TOTAL_PERMISSIONS) * 100} />
          </div>
          <div className="set-acc-stack">{MODULE_DEFS.map(renderModalModule)}</div>
        </div>
      </Modal>
    </SetPage>
  )
}

/* ============================================================
   H. Modules
   ============================================================ */

const CORE_MODULES = [
  { id: 'sales', name: 'Sales', description: 'Quotations, orders, invoices & receipts' },
  { id: 'purchases', name: 'Purchases', description: 'Purchase orders, goods receipts, bills & payments' },
  { id: 'payroll', name: 'Payroll', description: 'Employee salary & attendance' },
  { id: 'accounting', name: 'Accounting', description: 'Financial reports & accounts' },
  { id: 'inventory', name: 'Inventory', description: 'Stock & warehouse management' },
]

const SALES_MENU_GROUPS = [
  { id: 'documents', name: 'Documents', items: ['Quotations', 'Estimates', 'Sales Orders', 'From Customers', 'Customer Orders', 'Job Cards', 'Job Sheet Counter', 'Delivery Orders', 'Proforma Invoice', 'Sales Invoices', 'Recurring Invoices', 'Service Calendar'] },
  { id: 'payments', name: 'Payments', items: ['Receipt', 'Collect Payment', 'Customer Deposits', 'Gift Vouchers', 'Delayed Charges', 'Delayed Credits'] },
  { id: 'adjustments', name: 'Adjustments', items: ['Credit Notes', 'Refund Receipts', 'Progress Invoicing', 'Late Fee Settings'] },
  { id: 'reports', name: 'Reports', items: ['Sales & Purchase Summary', 'Sales Report', 'Sales by Product', 'Profit by Product', 'Sales by Customer', 'Bill-wise Profit', 'Sales by Branch', 'Sales by Beat', 'Customer Outstanding'] },
  { id: 'pos', name: 'Point of Sale', items: ['POS Dashboard', 'Counter-wise Sales', 'POS Terminals', 'Session History', 'Day Close', 'Restaurant Floor', 'Table Management', 'POS Settings'] },
  { id: 'field', name: 'Field Sales', items: ['Routes / Beats', 'Visits', 'Vans', 'Targets', 'Live Map', 'Daily Performance', 'Field Sales App'] },
  { id: 'dispatch', name: 'Dispatch & Logistics', items: ['Lorries', 'Trips'] },
  { id: 'rounds', name: 'Delivery Rounds', items: ['Rounds', 'Standing Orders', 'Daily Delivery Log', 'Milk Received', 'Period Billing', 'Delivery Summary'] },
  { id: 'cylinders', name: 'Cylinders', items: ['Cylinder Balances', 'Record Issue / Return', 'Van Rounds', 'Cylinder History', 'Cylinder Deposits', 'Cylinder Types'] },
  { id: 'peppol', name: 'PEPPOL E-Invoicing', items: ['PEPPOL Settings', 'Transmission History'] },
]

const OTHER_MENU_GROUPS = {
  purchases: [
    { id: 'documents', name: 'Documents', items: ['Purchase Requisitions', 'Request for Quotation', 'Vendor Quotations', 'Purchase Orders', 'Goods Received Notes', 'Purchase Bills', 'Purchase Returns', 'Debit Notes'] },
    { id: 'payments', name: 'Payments', items: ['Vendor Payments', 'Advance to Vendors', 'Payment Vouchers'] },
    { id: 'reports', name: 'Reports', items: ['Purchase Summary', 'Purchases by Vendor', 'Purchases by Product', 'Vendor Outstanding', 'Bill-wise Profit'] },
  ],
  payroll: [
    { id: 'employees', name: 'Employees', items: ['Employees', 'Departments', 'Designations', 'Employee Documents', 'Onboarding'] },
    { id: 'attendance', name: 'Attendance & Leave', items: ['Attendance', 'Shift Roster', 'Leave Requests', 'Holidays', 'Overtime'] },
    { id: 'salary', name: 'Salary', items: ['Salary Structures', 'Run Payroll', 'Salary Payments', 'Payslips', 'Advances', 'Loans'] },
    { id: 'compliance', name: 'Compliance', items: ['PF & ESI', 'Professional Tax', 'TDS on Salary', 'Form 16'] },
  ],
  accounting: [
    { id: 'transactions', name: 'Transactions', items: ['Chart of Accounts', 'Journal Entries', 'Contra Entries', 'Expense Entries', 'Receipts', 'Payments'] },
    { id: 'reports', name: 'Reports', items: ['Trial Balance', 'Profit & Loss', 'Balance Sheet', 'Cash Flow', 'Day Book', 'Ledger', 'Outstanding Receivables', 'Outstanding Payables'] },
    { id: 'setup', name: 'Setup', items: ['Opening Balances', 'Bank Accounts', 'Bank Reconciliation', 'Financial Years', 'Audit Log'] },
  ],
  inventory: [
    { id: 'products', name: 'Products', items: ['Products', 'Product Categories', 'Units of Measure', 'Bundles', 'Price Lists'] },
    { id: 'stock', name: 'Stock', items: ['Stock Overview', 'Stock Adjustments', 'Stock Transfers', 'Batch & Expiry', 'Stock Valuation', 'Stock Movement'] },
    { id: 'warehouses', name: 'Warehouses', items: ['Warehouses', 'Godowns', 'Reorder Levels'] },
  ],
}

const EXTRA_MODULES = [
  { id: 'crm', name: 'CRM', description: 'Customer relationship management' },
  { id: 'gst-filing', name: 'GST Filing', description: 'GST returns & compliance' },
  { id: 'assets', name: 'Assets', description: 'Asset tracking & management' },
  { id: 'projects', name: 'Projects', description: 'Project & task management' },
  { id: 'manufacturing', name: 'Manufacturing', description: 'Production & work orders' },
  { id: 'marketing', name: 'Marketing', description: 'Campaigns & promotions' },
  { id: 'website', name: 'Website', description: 'Website builder & content' },
  { id: 'signflow', name: 'SignFlow', description: 'Document signing & e-signatures' },
  { id: 'bookings', name: 'Bookings', description: 'Scheduling & appointments' },
  { id: 'academy', name: 'Academy', description: 'Learning materials, quizzes, feedback & student progress' },
  { id: 'courier', name: 'Courier', description: 'Shipment billing for couriers and freight forwarders: carrier rate cards by weight and zone, fuel & surcharges, AWB register.' },
  { id: 'records', name: 'Records', description: 'User-defined registers: daily entry sheets with tables, formulas, filters, print and monthly reports.' },
  { id: 'workshop', name: 'Workshop', description: 'Customer vehicles, number search, service job cards and warranty claims.' },
  { id: 'mail-box', name: 'Mail Box', description: 'Bills, receipts, enquiries and tax and income tax notices from your connected mailboxes.' },
  { id: 'fleet', name: 'Fleet', description: 'Vehicles, trips, running costs, monthly profit — and deliveries sold by the lorry load, by vehicle and driver.' },
  { id: 'clinic', name: 'Clinic', description: 'Prescriptions for your patients: write them in the visit, print them, and watch them leave FEF.' },
  { id: 'pharmacy', name: 'Pharmacy', description: 'Drug schedules on medicines, the doctor and patient details needed for Schedule H and H1, and the Schedule H1 register.' },
  { id: 'note-types', name: 'Note Types', description: "Notebook making: each note type's sheets per ream and per dozen, one-click Roll to Ream from the ream future." },
  { id: 'bundle-packing', name: 'Bundle Packing', description: "Hold stock in packed bundles as well as pieces: each product's bundle size, finished stock received bundle-wise from the factory, and bundles in go-down stock and Stock Overview." },
  { id: 'coop-society', name: 'Co-operative Society', description: "Members: each customer's page opens on a Member Master with the member type, ledger folio, nominee, status and dividend paid." },
  { id: 'customer-access', name: 'Customer access', description: 'Your customers sign in to Laabam, on the web or in the app, and see their invoices, what they owe and more. Free & lives on their ID record.' },
]

const SUPPORT_MENUS = [
  { id: 'workspace', name: 'My Workspace', description: "Every employee's own space — schedule, earnings, training, leave", items: ['Schedule', 'Earnings', 'Training', 'Leave', 'Documents', 'Profile'] },
  { id: 'help', name: 'Help & Support', description: 'Documentation, tickets and training centre', items: ['Documentation', 'Tickets', 'Training Centre', 'Contact Support'] },
]

function buildDefaultMenus(groups) {
  const out = {}
  groups.forEach((group) => {
    out[group.id] = {}
    group.items.forEach((item) => {
      out[group.id][item] = true
    })
  })
  return out
}

export function ModulesSettings() {
  const { toast } = useSettingsCtx()
  const [menus, setMenus] = useSetting('moduleMenus', { sales: buildDefaultMenus(SALES_MENU_GROUPS) })
  const [extra, setExtra] = useSetting('extraModules', {})
  const [supportMenus, setSupportMenus] = useSetting('supportMenus', {
    workspace: buildDefaultMenus([SUPPORT_MENUS[0]]),
    help: buildDefaultMenus([SUPPORT_MENUS[1]]),
  })
  const [configModule, setConfigModule] = useState(null)
  const [supportConfig, setSupportConfig] = useState(null)

  const enabledCount = CORE_MODULES.length + EXTRA_MODULES.filter((mod) => extra[mod.id]).length

  const salesGroups = SALES_MENU_GROUPS
  const salesMenus = menus.sales || buildDefaultMenus(SALES_MENU_GROUPS)
  const salesEnabled = salesGroups.reduce(
    (total, group) => total + group.items.filter((item) => salesMenus[group.id]?.[item] !== false).length,
    0,
  )
  const salesTotal = salesGroups.reduce((total, group) => total + group.items.length, 0)

  const toggleSalesMenu = (groupId, item, value) => {
    setMenus({
      ...menus,
      sales: {
        ...salesMenus,
        [groupId]: { ...(salesMenus[groupId] || {}), [item]: value },
      },
    })
  }

  const toggleGroup = (groupId, items, value) => {
    const nextGroup = {}
    items.forEach((item) => {
      nextGroup[item] = value
    })
    setMenus({ ...menus, sales: { ...salesMenus, [groupId]: nextGroup } })
  }

  const toggleSupportItem = (menuId, groupId, item, value) => {
    const current = supportMenus[menuId] || {}
    setSupportMenus({
      ...supportMenus,
      [menuId]: { ...current, [groupId]: { ...(current[groupId] || {}), [item]: value } },
    })
  }

  const toggleExtra = (id, value) => {
    setExtra({ ...extra, [id]: value })
    const mod = EXTRA_MODULES.find((item) => item.id === id)
    toast?.(`${mod?.name || 'Module'} ${value ? 'enabled' : 'disabled'}`)
  }

  const renderSalesConfig = () => (
    <Modal
      open={configModule === 'sales'}
      onClose={() => setConfigModule(null)}
      title="Configure Sales"
      subtitle="Switch off the menus your business doesn't use — applies to everyone in your company and removes those permissions from Roles."
      size="lg"
      footer={
        <button type="button" className="set-btn is-primary" onClick={() => setConfigModule(null)}>
          Done
        </button>
      }
    >
      <div className="set-menu-config">
        <div className="set-config-summary">
          {salesEnabled} of {salesTotal} Sales menus enabled
        </div>
        {salesGroups.map((group) => {
          const enabledInGroup = group.items.filter((item) => salesMenus[group.id]?.[item] !== false).length
          const allOn = enabledInGroup === group.items.length
          return (
            <div key={group.id} className="set-config-group">
              <div className="set-config-group-head">
                <h4>
                  {group.name} <span className="set-acc-count">{enabledInGroup}/{group.items.length}</span>
                </h4>
                <Toggle
                  checked={allOn}
                  onChange={(value) => toggleGroup(group.id, group.items, value)}
                  label={`Toggle all ${group.name}`}
                />
              </div>
              <div className="set-config-items">
                {group.items.map((item) => {
                  const on = salesMenus[group.id]?.[item] !== false
                  return (
                    <div key={item} className={`set-config-item ${on ? '' : 'is-off'}`}>
                      <span>{item}</span>
                      <Toggle checked={on} onChange={(value) => toggleSalesMenu(group.id, item, value)} label={item} />
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </Modal>
  )

  const renderOtherConfig = (mod) => {
    const groups = OTHER_MENU_GROUPS[mod.id] || []
    return (
      <Modal
        open={configModule === mod.id}
        onClose={() => setConfigModule(null)}
        title={`Configure ${mod.name}`}
        subtitle="Switch off the menus your business doesn't use — applies to everyone in your company and removes those permissions from Roles."
        size="md"
        footer={
          <button type="button" className="set-btn is-primary" onClick={() => setConfigModule(null)}>
            Done
          </button>
        }
      >
        <div className="set-menu-config">
          {groups.map((group) => (
            <div key={group.id} className="set-config-group">
              <div className="set-config-group-head">
                <h4>{group.name}</h4>
              </div>
              <div className="set-config-items">
                {group.items.map((item) => (
                  <div key={item} className="set-config-item">
                    <span>{item}</span>
                    <Badge tone="green">On</Badge>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Modal>
    )
  }

  const supportTarget = SUPPORT_MENUS.find((item) => item.id === supportConfig)
  const supportState = supportConfig ? supportMenus[supportConfig] || {} : {}

  return (
    <SetPage
      title="Modules"
      subtitle="Turn whole modules on or off for your company, and choose which menus appear inside each one."
    >
      <div className="set-module-summary">
        <Badge tone="cyan">{enabledCount} of {CORE_MODULES.length + EXTRA_MODULES.length} modules enabled</Badge>
        <span className="set-hint">Core modules stay on. Everything else can be switched on whenever you need it.</span>
      </div>

      <Card title="Core Modules" subtitle="Always available — you can hide the menus you don't use." pad={false}>
        <div className="set-module-list">
          {CORE_MODULES.map((mod) => (
            <div key={mod.id} className="set-module-row">
              <div className="set-module-info">
                <strong>
                  {mod.name} <Badge tone="cyan">Core</Badge>
                </strong>
                <span>{mod.description}</span>
              </div>
              <div className="set-module-actions">
                {mod.id === 'sales' && <span className="set-hint set-sales-count">{salesEnabled} of {salesTotal} menus on</span>}
                <button type="button" className="set-btn is-soft is-sm" onClick={() => setConfigModule(mod.id)}>
                  Configure
                </button>
                <Toggle checked onChange={() => {}} disabled label={`${mod.name} is a core module`} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Additional Modules" subtitle="Free modules you can add to your workspace." pad={false}>
        <div className="set-extra-grid">
          {EXTRA_MODULES.map((mod) => {
            const on = !!extra[mod.id]
            return (
              <div key={mod.id} className={`set-extra-card ${on ? 'is-on' : ''}`}>
                <div className="set-extra-head">
                  <strong>
                    {mod.name} <Badge tone="green">Free</Badge>
                  </strong>
                  <Toggle checked={on} onChange={(value) => toggleExtra(mod.id, value)} label={`Enable ${mod.name}`} />
                </div>
                <p>{mod.description}</p>
              </div>
            )
          })}
        </div>
      </Card>

      <Card title="Staff & Support Menus" subtitle="Menus every employee sees in their own workspace and help area." pad={false}>
        <div className="set-module-list">
          {SUPPORT_MENUS.map((menu) => (
            <div key={menu.id} className="set-module-row">
              <div className="set-module-info">
                <strong>{menu.name}</strong>
                <span>{menu.description}</span>
              </div>
              <div className="set-module-actions">
                <button type="button" className="set-btn is-soft is-sm" onClick={() => setSupportConfig(menu.id)}>
                  Configure
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <InfoBanner tone="info" title="About Module Management">
        <ul className="set-bullets">
          <li>Disabling a module hides it from the sidebar and module selector</li>
          <li>Your data is preserved — re-enable anytime to access it again</li>
          <li>Core modules (Sales, Purchases, Accounting, Payroll, Inventory) cannot be disabled</li>
          <li>Use Configure to choose which of a module's menus appear — for everyone in your company, not just you</li>
        </ul>
      </InfoBanner>

      {renderSalesConfig()}
      {CORE_MODULES.filter((mod) => mod.id !== 'sales').map((mod) => (
        <span key={mod.id}>{configModule === mod.id && renderOtherConfig(mod)}</span>
      ))}

      <Modal
        open={!!supportConfig}
        onClose={() => setSupportConfig(null)}
        title={supportTarget ? `Configure ${supportTarget.name}` : ''}
        size="sm"
        footer={
          <button type="button" className="set-btn is-primary" onClick={() => setSupportConfig(null)}>
            Done
          </button>
        }
      >
        {supportTarget && (
          <div className="set-config-items is-plain">
            {supportTarget.items.map((item) => {
              const on = supportState[supportTarget.id]?.[item] !== false
              return (
                <div key={item} className={`set-config-item ${on ? '' : 'is-off'}`}>
                  <span>{item}</span>
                  <Toggle
                    checked={on}
                    onChange={(value) => toggleSupportItem(supportTarget.id, supportTarget.id, item, value)}
                    label={item}
                  />
                </div>
              )
            })}
          </div>
        )}
      </Modal>
    </SetPage>
  )
}
