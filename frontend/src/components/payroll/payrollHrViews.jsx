import { useMemo, useRef, useState } from 'react'
import {
  Badge,
  Card,
  Checkbox,
  EmptyState,
  Modal,
  Segmented,
  SelectInput,
  StatCard,
  StatGrid,
  TextArea,
  TextInput,
  Toggle,
} from '../settings/ui.jsx'
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  EditIcon,
  FileTextIcon,
  GridIcon,
  LeftIcon,
  PlusIcon,
  PlugIcon,
  RefreshIcon,
  TrashIcon,
  UserIcon,
  UsersIcon,
} from '../icons.jsx'
import {
  DEFAULT_DATE,
  DEVICE_TYPES,
  INTERVIEW_STATUSES,
  INTERVIEW_STATUS_COLORS,
  REMINDER_TIMINGS,
  SYSTEM_STAGES,
  addDaysDd,
  ddFromUtcDate,
  employeeName,
  isValidDdMmYyyy,
  num,
  parseDate,
  todayDdMmYyyy,
  weekStart,
  weekdayShort,
} from './payrollData.js'
import { PayModal, WatchTutorial } from './payrollUi.jsx'
import { PField } from '../purchase/purchaseUi.jsx'
import { StageModal, applicantName } from './payrollFormsRecruit.jsx'

/* ------------------------------------------------------------------ */
/* Biometric Devices                                                   */
/* ------------------------------------------------------------------ */

function isIpv4(value) {
  const text = String(value || '').trim()
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return false
  return text.split('.').every((part) => Number(part) >= 0 && Number(part) <= 255)
}

function emptyDevice() {
  return {
    name: '',
    deviceType: DEVICE_TYPES[0],
    serialNumber: '',
    ipAddress: '',
    port: 4370,
    location: '',
    enabled: true,
    syncAttendance: true,
    autoSync: false,
    notes: '',
  }
}

export function BiometricDevicesView({
  records = [],
  employees = [],
  onSave,
  onDelete,
  toast,
}) {
  const [editor, setEditor] = useState(null)
  const [draft, setDraft] = useState(emptyDevice())
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [mapModal, setMapModal] = useState(null)
  const [mapDraft, setMapDraft] = useState({})
  const [bulkModal, setBulkModal] = useState(null)

  const openNew = () => {
    setDraft(emptyDevice())
    setErrors({})
    setEditor({ record: null })
  }

  const openEdit = (device) => {
    setDraft({
      name: device.name || '',
      deviceType: device.deviceType || DEVICE_TYPES[0],
      serialNumber: device.serialNumber || '',
      ipAddress: device.ipAddress || '',
      port: device.port ?? 4370,
      location: device.location || '',
      enabled: device.enabled !== false && String(device.status || '').toLowerCase() !== 'inactive',
      syncAttendance: device.syncAttendance !== false,
      autoSync: !!device.autoSync,
      notes: device.notes || '',
    })
    setErrors({})
    setEditor({ record: device })
  }

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const saveDevice = async () => {
    const next = {}
    if (!draft.name.trim()) next.name = 'Device name is required.'
    if (!draft.deviceType) next.deviceType = 'Device type is required.'
    if (!isIpv4(draft.ipAddress)) next.ipAddress = 'Enter a valid IPv4 address (e.g. 192.168.0.201).'
    const port = Number(draft.port)
    if (!Number.isInteger(port) || port < 1 || port > 65535) next.port = 'Port must be between 1 and 65535.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      const payload = {
        ...draft,
        name: draft.name.trim(),
        ipAddress: draft.ipAddress.trim(),
        port,
        status: draft.enabled ? 'Active' : 'Inactive',
      }
      await onSave(payload, editor?.record?.id)
      toast?.(editor?.record ? 'Biometric device updated' : 'Biometric device added')
      setEditor(null)
    } catch (err) {
      if (err?.errors && typeof err.errors === 'object') setErrors(err.errors)
      toast?.(err?.message || 'Could not save biometric device')
    } finally {
      setSaving(false)
    }
  }

  const testConnection = (device) => {
    const validIp = isIpv4(device.ipAddress)
    setFeedback({
      tone: validIp ? 'info' : 'danger',
      title: `Connection test – ${device.name}`,
      lines: validIp
        ? [
            `Device endpoint: ${device.ipAddress}:${device.port || 4370}`,
            `Device type: ${device.deviceType || '—'}`,
            'The browser cannot open a direct TCP connection to a LAN scanner. Ensure the device is powered on, reachable on the same network and port is open before syncing logs.',
          ]
        : ['The device IP address is not a valid IPv4 address.'],
    })
  }

  const syncLogs = async (device) => {
    const stamp = new Date().toLocaleString('en-GB', { hour12: false }).replace(',', '')
    try {
      await onSave(
        {
          ...device,
          lastSync: stamp,
          status: device.status || (device.enabled === false ? 'Inactive' : 'Active'),
        },
        device.id,
      )
      setFeedback({
        tone: 'success',
        title: `Sync requested – ${device.name}`,
        lines: [
          `Attendance log sync requested from ${device.ipAddress}:${device.port || 4370}.`,
          `Last sync updated to ${stamp}.`,
          'New punches pulled from the device can then be reviewed in Attendance Overview.',
        ],
      })
      toast?.(`Attendance logs synced for ${device.name}`)
    } catch (err) {
      toast?.(err?.message || 'Could not sync attendance logs')
    }
  }

  const openMapUsers = (device) => {
    setMapDraft(device?.userMappings && typeof device.userMappings === 'object' ? { ...device.userMappings } : {})
    setMapModal(device)
  }

  const saveMappings = async () => {
    if (!mapModal) return
    const cleaned = {}
    for (const [key, value] of Object.entries(mapDraft)) {
      if (String(value || '').trim()) cleaned[key] = String(value).trim()
    }
    try {
      await onSave(
        {
          ...mapModal,
          userMappings: cleaned,
          status: mapModal.status || 'Active',
        },
        mapModal.id,
      )
      toast?.('User mapping saved')
      setMapModal(null)
    } catch (err) {
      toast?.(err?.message || 'Could not save user mapping')
    }
  }

  const bulkSyncUsers = async (device) => {
    const current = device?.userMappings && typeof device.userMappings === 'object' ? { ...device.userMappings } : {}
    const next = { ...current }
    let added = 0
    for (const emp of employees) {
      if (!next[String(emp.id)]) {
        next[String(emp.id)] = emp.employeeCode || emp.docNumber || String(emp.id)
        added += 1
      }
    }
    try {
      const stamp = new Date().toLocaleString('en-GB', { hour12: false }).replace(',', '')
      await onSave(
        {
          ...device,
          userMappings: next,
          lastSync: stamp,
          status: device.status || 'Active',
        },
        device.id,
      )
      setBulkModal({
        device,
        added,
        mapped: Object.keys(next).length,
        total: employees.length,
      })
    } catch (err) {
      toast?.(err?.message || 'Could not sync users to the device')
    }
  }

  const removeDevice = async (device) => {
    if (!window.confirm(`Delete biometric device "${device.name}"?`)) return
    await onDelete?.(device)
  }

  const activeCount = records.filter((d) => String(d.status || 'Active').toLowerCase() !== 'inactive').length
  const inactiveCount = records.length - activeCount
  const lastSync = records
    .map((d) => d.lastSync)
    .filter(Boolean)
    .sort()
    .slice(-1)[0]

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>Biometric Devices</h2>
          </div>
          <p>Register attendance scanners, test connectivity, sync device logs and map employee device users.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <WatchTutorial topic="biometric" />
          <button type="button" className="set-btn is-primary" onClick={openNew}>
            <PlusIcon size={15} /> Add Device
          </button>
        </div>
      </header>

      <StatGrid cols={4}>
        <StatCard label="Total Devices" value={records.length} hint="Registered biometric scanners" tone="cyan" icon={<PlugIcon size={17} />} />
        <StatCard label="Active Devices" value={activeCount} hint="Enabled for attendance sync" tone="success" icon={<CheckCircleIcon size={17} />} />
        <StatCard label="Inactive Devices" value={inactiveCount} hint="Disabled or offline" tone="warning" icon={<AlertCircleIcon size={17} />} />
        <StatCard label="Last Sync" value={lastSync ? lastSync.slice(0, 11) : '—'} hint={lastSync ? lastSync.slice(11) : 'No sync recorded yet'} tone="neutral" icon={<RefreshIcon size={17} />} />
      </StatGrid>

      <Card
        title="Devices"
        subtitle="Use the action icons on each device to test the connection, sync logs, map users, run bulk user sync, edit or delete."
        pad={false}
      >
        {records.length === 0 ? (
          <div className="set-card-body">
            <EmptyState
              icon={<span className="pur-empty-icon"><PlugIcon size={24} /></span>}
              title="No biometric devices added"
              text="Add a fingerprint or face recognition scanner to sync attendance logs automatically."
              action={
                <button type="button" className="set-btn is-primary" onClick={openNew}>
                  <PlusIcon size={15} /> Add Device
                </button>
              }
            />
          </div>
        ) : (
          <div className="pur-table-wrap">
            <table className="pur-table pay-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>IP Address</th>
                  <th>Port</th>
                  <th>Serial Number</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Last Sync</th>
                  <th className="is-right pay-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((device) => {
                  const active = String(device.status || 'Active').toLowerCase() !== 'inactive'
                  const mappedCount = Object.keys(device.userMappings || {}).length
                  return (
                    <tr key={device.id}>
                      <td>
                        <div className="pay-person-cell">
                          <span className="pay-avatar"><PlugIcon size={15} /></span>
                          <div>
                            <strong>{device.name}</strong>
                            <small>{device.deviceType} · {mappedCount} mapped user{mappedCount === 1 ? '' : 's'}</small>
                          </div>
                        </div>
                      </td>
                      <td className="pay-mono">{device.ipAddress}</td>
                      <td className="pay-mono">{device.port}</td>
                      <td>{device.serialNumber || '—'}</td>
                      <td>{device.location || '—'}</td>
                      <td><Badge tone={active ? 'success' : 'warning'}>{active ? 'Active' : 'Inactive'}</Badge></td>
                      <td className="pay-small">{device.lastSync || 'Never'}</td>
                      <td className="is-right">
                        <div className="pur-list-actions pay-row-actions">
                          <button type="button" className="pay-icon-action is-orange" title="Test Connection" aria-label={`Test connection for ${device.name}`} onClick={() => testConnection(device)}>
                            <PlugIcon size={15} />
                          </button>
                          <button type="button" className="pay-icon-action is-blue" title="Sync Attendance Logs" aria-label={`Sync attendance logs for ${device.name}`} onClick={() => syncLogs(device)}>
                            <RefreshIcon size={15} />
                          </button>
                          <button type="button" className="pay-icon-action is-purple" title="Map Users" aria-label={`Map users for ${device.name}`} onClick={() => openMapUsers(device)}>
                            <UserIcon size={15} />
                          </button>
                          <button type="button" className="pay-icon-action is-user" title="Bulk User Sync" aria-label={`Bulk user sync for ${device.name}`} onClick={() => bulkSyncUsers(device)}>
                            <UsersIcon size={15} />
                          </button>
                          <button type="button" className="pay-icon-action is-green" title="Edit Device" aria-label={`Edit ${device.name}`} onClick={() => openEdit(device)}>
                            <EditIcon size={15} />
                          </button>
                          <button type="button" className="pay-icon-action is-red" title="Delete Device" aria-label={`Delete ${device.name}`} onClick={() => removeDevice(device)}>
                            <TrashIcon size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PayModal
        open={Boolean(editor)}
        onClose={() => setEditor(null)}
        title={editor?.record ? 'Edit Biometric Device' : 'Add Biometric Device'}
        subtitle="Configure the device network address and attendance sync options."
        size="md"
        onSave={saveDevice}
        saveLabel={editor?.record ? 'Save Device' : 'Add Device'}
        saving={saving}
      >
        <div className="pay-modal-form">
          <div className="pay-grid pay-grid-2">
            <PField label="Device Name" required error={errors.name}>
              <TextInput value={draft.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Main Gate Scanner" />
            </PField>
            <PField label="Device Type" required error={errors.deviceType}>
              <SelectInput value={draft.deviceType} onChange={(e) => setField('deviceType', e.target.value)} options={DEVICE_TYPES} />
            </PField>
            <PField label="IP Address" required error={errors.ipAddress}>
              <TextInput value={draft.ipAddress} onChange={(e) => setField('ipAddress', e.target.value)} placeholder="192.168.0.201" />
            </PField>
            <PField label="Port" required error={errors.port}>
              <TextInput type="number" min="1" max="65535" value={draft.port} onChange={(e) => setField('port', e.target.value)} placeholder="4370" />
            </PField>
            <PField label="Serial Number">
              <TextInput value={draft.serialNumber} onChange={(e) => setField('serialNumber', e.target.value)} placeholder="Device serial number" />
            </PField>
            <PField label="Location">
              <TextInput value={draft.location} onChange={(e) => setField('location', e.target.value)} placeholder="e.g. Reception, Factory Floor" />
            </PField>
            <div className="pay-span-2">
              <PField label="Notes">
                <TextArea rows={2} value={draft.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="Optional device notes" />
              </PField>
            </div>
          </div>
          <div className="pay-check-grid">
            <Checkbox checked={draft.enabled} onChange={(v) => setField('enabled', v)} label="Device Enabled" hint="Active devices participate in attendance sync." />
            <Checkbox checked={draft.syncAttendance} onChange={(v) => setField('syncAttendance', v)} label="Sync Attendance Logs" hint="Pull punch logs from this device." />
            <Checkbox checked={draft.autoSync} onChange={(v) => setField('autoSync', v)} label="Auto Sync" hint="Automatically sync logs on a schedule." />
          </div>
        </div>
      </PayModal>

      <Modal
        open={Boolean(feedback)}
        onClose={() => setFeedback(null)}
        title={feedback?.title || 'Device feedback'}
        size="sm"
        className="pay-modal"
        footer={
          <button type="button" className="set-btn is-primary" onClick={() => setFeedback(null)}>Close</button>
        }
      >
        <div className="pay-modal-form">
          {feedback?.lines?.map((line) => (
            <p key={line} className="pay-modal-note">{line}</p>
          ))}
        </div>
      </Modal>

      <Modal
        open={Boolean(mapModal)}
        onClose={() => setMapModal(null)}
        title={`Map Users – ${mapModal?.name || ''}`}
        subtitle="Assign each employee to a device user ID / biometric code."
        size="md"
        className="pay-modal"
        footer={
          <div className="pay-modal-footer">
            <div className="pay-modal-footer-left" />
            <div className="pay-modal-footer-right">
              <button type="button" className="set-btn is-ghost" onClick={() => setMapModal(null)}>Cancel</button>
              <button type="button" className="set-btn is-primary" onClick={saveMappings}>Save Mapping</button>
            </div>
          </div>
        }
      >
        {employees.length === 0 ? (
          <EmptyState title="No employees" text="Add employees before mapping device users." icon={<UsersIcon size={22} />} />
        ) : (
          <div className="pay-selected-list" style={{ maxHeight: 380 }}>
            {employees.map((emp) => (
              <div className="pay-selected-row" key={emp.id} style={{ gridTemplateColumns: 'minmax(0, 1fr) 170px' }}>
                <div>
                  <strong>{employeeName(emp)}</strong>
                  <small>{emp.employeeCode || emp.docNumber} · {emp.department || '—'}</small>
                </div>
                <TextInput
                  value={mapDraft[String(emp.id)] ?? ''}
                  onChange={(e) => setMapDraft((prev) => ({ ...prev, [String(emp.id)]: e.target.value }))}
                  placeholder="Device user ID"
                  aria-label={`Device user ID for ${employeeName(emp)}`}
                />
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(bulkModal)}
        onClose={() => setBulkModal(null)}
        title="Bulk User Sync Complete"
        size="sm"
        className="pay-modal"
        footer={
          <button type="button" className="set-btn is-primary" onClick={() => setBulkModal(null)}>Done</button>
        }
      >
        {bulkModal && (
          <div className="pay-modal-form">
            <div className="pay-success-hint">
              <CheckCircleIcon size={15} />
              <span>Users synced to {bulkModal.device?.name}.</span>
            </div>
            <p className="pay-modal-note">
              {bulkModal.added} new employee mapping{bulkModal.added === 1 ? '' : 's'} added. {bulkModal.mapped} of {bulkModal.total} employee{bulkModal.total === 1 ? '' : 's'} are now mapped to this device.
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Recruitment Kanban                                                  */
/* ------------------------------------------------------------------ */

function normalizeStage(stage) {
  const name = String(stage || '').trim()
  if (!name || /^default\s*\(new\)$/i.test(name)) return 'New'
  return name
}

function stageColorMap(stages = []) {
  const map = {
    New: '#3b82f6',
    Hired: '#10b981',
    Rejected: '#ef4444',
  }
  const sorted = [...stages].sort((a, b) => num(a.order) - num(b.order))
  const palette = ['#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#84cc16', '#f97316']
  sorted.forEach((stage, index) => {
    if (stage.name) map[stage.name] = stage.color || palette[index % palette.length]
  })
  return map
}

export function KanbanBoardView({
  applications = [],
  applicants = [],
  jobOpenings = [],
  stages = [],
  onUpdateApplication,
  onNewApplication,
  onEditApplication,
  onDeleteApplication,
  toast,
}) {
  const [jobFilter, setJobFilter] = useState('')
  const [view, setView] = useState('board')
  const [dragOver, setDragOver] = useState('')
  const dragId = useRef(null)

  const colors = useMemo(() => stageColorMap(stages), [stages])

  const columns = useMemo(() => {
    const custom = [...stages].sort((a, b) => num(a.order) - num(b.order))
    const base = [
      { id: 'system:New', name: 'New', color: colors.New, system: true },
      { id: 'system:Hired', name: 'Hired', color: colors.Hired, system: true },
      { id: 'system:Rejected', name: 'Rejected', color: colors.Rejected, system: true },
    ]
    return [
      ...base,
      ...custom
        .filter((stage) => stage.name && !SYSTEM_STAGES.includes(stage.name))
        .map((stage) => ({ id: stage.id, name: stage.name, color: stage.color || '#3b82f6', system: false })),
    ]
  }, [stages, colors])

  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      if (!jobFilter) return true
      if (jobFilter === '__general__') return !app.jobOpening || app.jobOpening === 'General Application'
      return String(app.jobOpening) === jobFilter
    })
  }, [applications, jobFilter])

  const findApplicant = (app) => applicants.find((a) => String(a.id) === String(app.applicant))
  const findJob = (app) => jobOpenings.find((j) => String(j.id) === String(app.jobOpening))

  const appsForStage = (stageName) =>
    filteredApps.filter((app) => normalizeStage(app.stage) === stageName)

  const editApp = (app) => {
    onEditApplication?.(app)
  }

  const onDrop = async (event, stageName) => {
    event.preventDefault()
    setDragOver('')
    const id = dragId.current || event.dataTransfer.getData('text/plain')
    dragId.current = null
    if (!id) return
    const app = applications.find((a) => String(a.id) === String(id))
    if (!app) return
    if (normalizeStage(app.stage) === stageName) return
    try {
      await onUpdateApplication?.(app, { stage: stageName })
      toast?.(`${applicantName(findApplicant(app))} moved to ${stageName}`)
    } catch (err) {
      toast?.(err?.message || 'Could not move application')
    }
  }

  const openListEdit = (app) => onEditApplication?.(app)

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>Kanban Board</h2>
          </div>
          <p>Drag candidate applications across recruitment stages and filter the pipeline by job opening.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <WatchTutorial topic="kanban" />
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'board', label: 'Board' },
              { value: 'list', label: 'List View' },
            ]}
          />
          <button type="button" className="set-btn is-primary" onClick={onNewApplication}>
            <PlusIcon size={15} /> New Application
          </button>
        </div>
      </header>

      <Card>
        <div className="pay-toolbar">
          <SelectInput
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            options={[
              { value: '', label: 'All Job Openings' },
              ...jobOpenings.map((job) => ({ value: String(job.id), label: `${job.jobCode || job.docNumber || ''} · ${job.title}` })),
              { value: '__general__', label: 'General Applications' },
            ]}
            aria-label="Filter by Job Opening"
          />
          <span className="pay-muted pay-small">
            {filteredApps.length} application{filteredApps.length === 1 ? '' : 's'} · {columns.length} stage{columns.length === 1 ? '' : 's'}
          </span>
        </div>
      </Card>

      {view === 'list' ? (
        <Card title="Applications" pad={false}>
          {filteredApps.length === 0 ? (
            <div className="set-card-body">
              <EmptyState
                icon={<span className="pur-empty-icon"><FileTextIcon size={24} /></span>}
                title="No applications found"
                text="Create an application or change the job opening filter."
                action={<button type="button" className="set-btn is-primary" onClick={onNewApplication}><PlusIcon size={15} /> New Application</button>}
              />
            </div>
          ) : (
            <div className="pur-table-wrap">
              <table className="pur-table pay-table">
                <thead>
                  <tr>
                    <th>Application #</th>
                    <th>Applicant</th>
                    <th>Job Title</th>
                    <th>Stage</th>
                    <th>Source</th>
                    <th className="is-right pay-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApps.map((app) => {
                    const applicant = findApplicant(app)
                    const job = findJob(app)
                    const stage = normalizeStage(app.stage)
                    return (
                      <tr key={app.id}>
                        <td className="pay-mono">{app.applicationNumber || app.docNumber}</td>
                        <td>
                          <div className="pay-person-cell">
                            <span className="pay-avatar">{applicantName(applicant).slice(0, 1).toUpperCase()}</span>
                            <div>
                              <strong>{applicantName(applicant)}</strong>
                              <small>{applicant?.email || '—'}</small>
                            </div>
                          </div>
                        </td>
                        <td>{job ? `${job.title}` : 'General Application'}</td>
                        <td>
                          <span className="pay-stage-chip"><i className="pay-kanban-dot" style={{ background: colors[stage] || '#3b82f6' }} /> {stage}</span>
                        </td>
                        <td>{app.source || applicant?.source || '—'}</td>
                        <td className="is-right">
                          <div className="pur-list-actions pay-row-actions">
                            <button type="button" className="set-btn is-ghost is-sm pur-row-btn" onClick={() => openListEdit(app)}>
                              <EditIcon size={14} /> <span className="pur-row-btn-label">Edit</span>
                            </button>
                            <button
                              type="button"
                              className="set-btn is-ghost is-danger is-sm pur-row-btn"
                              onClick={async () => {
                                if (!window.confirm(`Delete application ${app.applicationNumber || app.docNumber}?`)) return
                                await onDeleteApplication?.(app)
                              }}
                            >
                              <TrashIcon size={14} /> <span className="pur-row-btn-label">Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <div className="pay-kanban">
          {columns.map((stage) => {
            const stageApps = appsForStage(stage.name)
            return (
              <div
                key={stage.id}
                className={`pay-kanban-col${dragOver === stage.name ? ' is-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  if (dragOver !== stage.name) setDragOver(stage.name)
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setDragOver('')
                }}
                onDrop={(e) => onDrop(e, stage.name)}
              >
                <div className="pay-kanban-head">
                  <strong>
                    <span className="pay-kanban-dot" style={{ background: stage.color }} />
                    {stage.name}
                  </strong>
                  <span className="pay-kanban-count">{stageApps.length}</span>
                </div>
                <div className="pay-kanban-cards">
                  {stageApps.length === 0 ? (
                    <p className="pay-muted pay-small" style={{ margin: 0, padding: '6px 2px' }}>Drop applications here</p>
                  ) : (
                    stageApps.map((app) => {
                      const applicant = findApplicant(app)
                      const job = findJob(app)
                      return (
                        <div
                          key={app.id}
                          className="pay-kanban-card"
                          draggable
                          onDragStart={(e) => {
                            dragId.current = app.id
                            e.dataTransfer.setData('text/plain', app.id)
                            e.dataTransfer.effectAllowed = 'move'
                          }}
                          onDragEnd={() => {
                            dragId.current = null
                            setDragOver('')
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'flex-start' }}>
                            <strong>{applicantName(applicant)}</strong>
                            <button
                              type="button"
                              className="set-btn is-ghost is-sm"
                              style={{ padding: 2 }}
                              onClick={() => editApp(app)}
                              aria-label={`Edit application ${app.applicationNumber || ''}`}
                              title="Edit application"
                            >
                              <EditIcon size={13} />
                            </button>
                          </div>
                          <small className="pay-mono">{app.applicationNumber || app.docNumber}</small>
                          <span className="pay-kanban-job">{job ? job.title : 'General Application'}</span>
                          <small>Source: {app.source || applicant?.source || '—'}</small>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Recruitment Stages                                                  */
/* ------------------------------------------------------------------ */

export function RecruitmentStagesView({
  stages = [],
  applications = [],
  onSave,
  onDelete,
  toast,
}) {
  const [modal, setModal] = useState(null)

  const customStages = useMemo(
    () =>
      [...stages]
        .filter((s) => s.name && !SYSTEM_STAGES.includes(s.name))
        .sort((a, b) => {
          const diff = num(a.order) - num(b.order)
          if (diff !== 0) return diff
          return String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
        }),
    [stages],
  )

  const allStages = useMemo(
    () => [
      ...SYSTEM_STAGES.map((name) => ({ id: `system:${name}`, name, system: true })),
      ...customStages,
    ],
    [customStages],
  )

  const appCount = (name) =>
    applications.filter((app) => normalizeStage(app.stage) === name).length

  const nextOrder = () => {
    const max = customStages.reduce((m, s) => Math.max(m, num(s.order)), 0)
    return max + 1
  }

  const reorder = async (stage, direction) => {
    const index = customStages.findIndex((s) => String(s.id) === String(stage.id))
    const swapIndex = index + direction
    if (index < 0 || swapIndex < 0 || swapIndex >= customStages.length) return
    const current = customStages[index]
    const other = customStages[swapIndex]
    const currentOrder = num(current.order, index + 1)
    const otherOrder = num(other.order, swapIndex + 1)
    try {
      await onSave({ ...current, order: otherOrder, color: current.color || '#3B82F6' }, current.id)
      await onSave({ ...other, order: currentOrder, color: other.color || '#3B82F6' }, other.id)
      toast?.('Stage order updated')
    } catch (err) {
      toast?.(err?.message || 'Could not reorder stages')
    }
  }

  const removeStage = async (stage) => {
    const count = appCount(stage.name)
    const message = count
      ? `Delete stage "${stage.name}"? ${count} application${count === 1 ? '' : 's'} currently in this stage will remain unchanged.`
      : `Delete stage "${stage.name}"?`
    if (!window.confirm(message)) return
    await onDelete?.(stage)
  }

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>Recruitment Stages</h2>
          </div>
          <p>Manage the hiring pipeline stages used on the Kanban board. System stages are locked for consistency.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <WatchTutorial topic="stages" />
          <button type="button" className="set-btn is-primary" onClick={() => setModal({ record: null })}>
            <PlusIcon size={15} /> Add Stage
          </button>
        </div>
      </header>

      <StatGrid cols={3}>
        <StatCard label="Total Stages" value={allStages.length} hint={`${SYSTEM_STAGES.length} system · ${customStages.length} custom`} tone="cyan" icon={<GridIcon size={17} />} />
        <StatCard label="Custom Stages" value={customStages.length} hint="Editable and reorderable" tone="info" icon={<PlusIcon size={17} />} />
        <StatCard label="Applications" value={applications.length} hint="Across all stages" tone="success" icon={<UsersIcon size={17} />} />
      </StatGrid>

      <Card title="Pipeline Stages" subtitle="Stages are displayed on the Kanban board in this order.">
        <div className="pay-stage-list">
          {allStages.map((stage, index) => {
            const count = appCount(stage.name)
            const customIndex = customStages.findIndex((s) => String(s.id) === String(stage.id))
            return (
              <div className="pay-stage-row" key={stage.id}>
                <span className="pay-stage-order">{index + 1}</span>
                <span className="pay-kanban-dot" style={{ background: stage.system ? stageColorMap()[stage.name] : stage.color || '#3b82f6' }} />
                <span className="pay-stage-name">
                  {stage.name}
                  {stage.system && <Badge tone="neutral">System · Locked</Badge>}
                  <span className="pay-muted pay-small">· {count} application{count === 1 ? '' : 's'}</span>
                </span>
                <span className="pay-stage-actions">
                  {stage.system ? (
                    <span className="pay-muted pay-small" title="System stage is locked">Locked</span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="pay-icon-action"
                        title="Move Up"
                        aria-label={`Move ${stage.name} up`}
                        disabled={customIndex <= 0}
                        style={{ opacity: customIndex <= 0 ? 0.4 : 1, cursor: customIndex <= 0 ? 'not-allowed' : 'pointer' }}
                        onClick={() => reorder(stage, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="pay-icon-action"
                        title="Move Down"
                        aria-label={`Move ${stage.name} down`}
                        disabled={customIndex < 0 || customIndex >= customStages.length - 1}
                        style={{ opacity: customIndex < 0 || customIndex >= customStages.length - 1 ? 0.4 : 1, cursor: customIndex >= customStages.length - 1 ? 'not-allowed' : 'pointer' }}
                        onClick={() => reorder(stage, 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="pay-icon-action is-green"
                        title="Edit Stage"
                        aria-label={`Edit ${stage.name}`}
                        onClick={() => setModal({ record: stage })}
                      >
                        <EditIcon size={14} />
                      </button>
                      <button
                        type="button"
                        className="pay-icon-action is-red"
                        title="Delete Stage"
                        aria-label={`Delete ${stage.name}`}
                        onClick={() => removeStage(stage)}
                      >
                        <TrashIcon size={14} />
                      </button>
                    </>
                  )}
                </span>
              </div>
            )
          })}
        </div>
      </Card>

      {modal && (
        <StageModal
          open
          onClose={() => setModal(null)}
          record={modal.record}
          toast={toast}
          onSave={async (payload, id) => {
            await onSave(
              {
                ...payload,
                order: modal.record ? modal.record.order ?? nextOrder() : nextOrder(),
              },
              id,
            )
          }}
        />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Interview Calendar                                                  */
/* ------------------------------------------------------------------ */

function normalizeDatePart(value) {
  const match = String(value || '').trim().match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/)
  if (!match) return ''
  return `${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}-${match[3]}`
}

function parseScheduledAt(value) {
  const text = String(value || '').trim()
  const match = text.match(/^(\d{1,2}-\d{1,2}-\d{4})(?:\s+(.+))?$/)
  if (!match) return null
  const date = normalizeDatePart(match[1])
  if (!isValidDdMmYyyy(date)) return null
  const timeText = (match[2] || '').trim()
  const tm = timeText.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
  let hours = 9
  let minutes = 0
  let pretty = timeText || '—'
  if (tm) {
    hours = Number(tm[1])
    minutes = Number(tm[2])
    const suffix = tm[3] ? tm[3].toUpperCase() : ''
    if (suffix === 'PM' && hours < 12) hours += 12
    if (suffix === 'AM' && hours === 12) hours = 0
    if (!suffix) {
      // 24-hour input
      pretty = `${String(Number(tm[1])).padStart(2, '0')}:${tm[2]}`
    } else {
      pretty = `${String(Number(tm[1])).padStart(2, '0')}:${tm[2]} ${suffix}`
    }
  }
  return {
    date,
    timeText: pretty,
    minutesOfDay: hours * 60 + minutes,
  }
}

function buildInterviewMeta(interview, applications, applicants, jobOpenings) {
  const app = applications.find((a) => String(a.id) === String(interview.application))
  const applicant = applicants.find((a) => String(a.id) === String(app?.applicant))
  const job = jobOpenings.find((j) => String(j.id) === String(app?.jobOpening))
  const parsed = parseScheduledAt(interview.scheduledAt)
  return {
    applicant,
    application: app,
    job,
    candidateName: applicantName(applicant),
    jobTitle: job?.title || 'General Application',
    parsed,
  }
}

export function InterviewCalendarView({
  interviews = [],
  applications = [],
  applicants = [],
  jobOpenings = [],
  onUpdateInterview,
  onDeleteInterview,
  onEditInterview,
  onNewInterview,
  toast,
}) {
  const [viewMode, setViewMode] = useState('month')
  const [anchorDate, setAnchorDate] = useState(DEFAULT_DATE)
  const [detail, setDetail] = useState(null)
  const [statusDraft, setStatusDraft] = useState('Scheduled')
  const [savingStatus, setSavingStatus] = useState(false)

  const enriched = useMemo(
    () =>
      interviews
        .map((interview) => ({
          interview,
          ...buildInterviewMeta(interview, applications, applicants, jobOpenings),
        }))
        .filter((item) => item.parsed),
    [interviews, applications, applicants, jobOpenings],
  )

  const eventsByDate = useMemo(() => {
    const map = new Map()
    for (const item of enriched) {
      const list = map.get(item.parsed.date) || []
      list.push(item)
      map.set(item.parsed.date, list)
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.parsed.minutesOfDay - b.parsed.minutesOfDay)
    }
    return map
  }, [enriched])

  const gridDays = useMemo(() => {
    const anchor = parseDate(anchorDate) || parseDate(DEFAULT_DATE)
    if (viewMode === 'day') return [anchorDate]
    if (viewMode === 'week') {
      const start = weekStart(anchorDate) || weekStart(DEFAULT_DATE)
      const out = []
      for (let i = 0; i < 7; i += 1) {
        const d = new Date(start.getTime())
        d.setUTCDate(d.getUTCDate() + i)
        out.push(ddFromUtcDate(d))
      }
      return out
    }
    const first = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1))
    const day = first.getUTCDay()
    const diff = day === 0 ? -6 : 1 - day
    const start = new Date(first.getTime())
    start.setUTCDate(start.getUTCDate() + diff)
    const out = []
    for (let i = 0; i < 42; i += 1) {
      const d = new Date(start.getTime())
      d.setUTCDate(d.getUTCDate() + i)
      out.push(ddFromUtcDate(d))
    }
    return out
  }, [viewMode, anchorDate])

  const anchorMonth = useMemo(() => {
    const d = parseDate(anchorDate) || parseDate(DEFAULT_DATE)
    return d ? d.getUTCMonth() : 11
  }, [anchorDate])

  const navLabel = useMemo(() => {
    const d = parseDate(anchorDate) || parseDate(DEFAULT_DATE)
    if (viewMode === 'month') {
      return d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    }
    if (viewMode === 'week') {
      const start = weekStart(anchorDate)
      const end = new Date(start.getTime())
      end.setUTCDate(end.getUTCDate() + 6)
      const fmt = (x) =>
        `${String(x.getUTCDate()).padStart(2, '0')}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${x.getUTCFullYear()}`
      return `${fmt(start)} – ${fmt(end)}`
    }
    if (viewMode === 'day') {
      return `${weekdayShort(d)} · ${ddFromUtcDate(d)}`
    }
    return 'All Interviews'
  }, [viewMode, anchorDate])

  const navigate = (dir) => {
    if (viewMode === 'week') {
      setAnchorDate((prev) => addDaysDd(prev, dir * 7))
      return
    }
    if (viewMode === 'day') {
      setAnchorDate((prev) => addDaysDd(prev, dir))
      return
    }
    const d = parseDate(anchorDate) || parseDate(DEFAULT_DATE)
    const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + dir, 1))
    setAnchorDate(ddFromUtcDate(target))
  }

  const openDetail = (interview) => {
    setDetail(interview)
    setStatusDraft(interview.status || 'Scheduled')
  }

  const saveStatus = async () => {
    if (!detail) return
    setSavingStatus(true)
    try {
      await onUpdateInterview?.(detail, { status: statusDraft })
      setDetail((prev) => (prev ? { ...prev, status: statusDraft } : prev))
      toast?.('Interview status updated')
    } catch (err) {
      toast?.(err?.message || 'Could not update interview status')
    } finally {
      setSavingStatus(false)
    }
  }

  const removeInterview = async () => {
    if (!detail) return
    if (!window.confirm('Delete this interview?')) return
    try {
      await onDeleteInterview?.(detail)
      setDetail(null)
    } catch (err) {
      toast?.(err?.message || 'Could not delete interview')
    }
  }

  const detailMeta = detail
    ? buildInterviewMeta(detail, applications, applicants, jobOpenings)
    : null

  const renderEvent = (item, wide = false) => {
    const interview = item.interview
    const color = INTERVIEW_STATUS_COLORS[interview.status] || '#3b82f6'
    return (
      <button
        key={interview.id}
        type="button"
        className="pay-cal-event"
        style={{
          borderLeftColor: color,
          background: `color-mix(in srgb, ${color} 16%, transparent)`,
        }}
        onClick={() => openDetail(interview)}
        title={`${item.candidateName} · ${interview.roundName || ''} · ${interview.status || ''}`}
      >
        <span>{item.parsed.timeText} · {item.candidateName}</span>
        <small>{interview.roundName || 'Interview'}{wide ? ` · ${interview.interviewType || ''}` : ''}</small>
      </button>
    )
  }

  const sortedList = useMemo(() => {
    return [...enriched].sort((a, b) => {
      const dateCmp = String(a.parsed.date).split('-').reverse().join('').localeCompare(String(b.parsed.date).split('-').reverse().join(''))
      if (dateCmp !== 0) return dateCmp
      return a.parsed.minutesOfDay - b.parsed.minutesOfDay
    })
  }, [enriched])

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>Interview Calendar</h2>
          </div>
          <p>Schedule interviews and track them across month, week, day and list views with colour-coded statuses.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <WatchTutorial topic="calendar" />
          <button type="button" className="set-btn is-primary" onClick={onNewInterview}>
            <PlusIcon size={15} /> Schedule Interview
          </button>
        </div>
      </header>

      <Card>
        <div className="pay-toolbar">
          <Segmented
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'month', label: 'Month' },
              { value: 'week', label: 'Week' },
              { value: 'day', label: 'Day' },
              { value: 'list', label: 'List' },
            ]}
          />
          <div className="pay-toolbar-spacer" />
          {viewMode !== 'list' && (
            <>
              <button type="button" className="set-btn is-soft is-sm" onClick={() => navigate(-1)} aria-label="Previous">
                <LeftIcon size={15} /> Prev
              </button>
              <strong className="pay-small" style={{ minWidth: 190, textAlign: 'center' }}>{navLabel}</strong>
              <button type="button" className="set-btn is-soft is-sm" onClick={() => navigate(1)} aria-label="Next">
                Next
              </button>
              <button type="button" className="set-btn is-ghost is-sm" onClick={() => setAnchorDate(todayDdMmYyyy())}>
                Today
              </button>
            </>
          )}
        </div>
        <div className="pay-cal-legend" style={{ marginTop: 12 }}>
          {INTERVIEW_STATUSES.map((status) => (
            <span key={status}>
              <i className="pay-legend-dot" style={{ background: INTERVIEW_STATUS_COLORS[status] }} /> {status}
            </span>
          ))}
        </div>
      </Card>

      {interviews.length === 0 && (
        <Card>
          <EmptyState
            icon={<span className="pur-empty-icon"><CalendarIcon size={24} /></span>}
            title="No interviews scheduled"
            text="Schedule an interview for an application to see it appear on the calendar."
            action={
              <button type="button" className="set-btn is-primary" onClick={onNewInterview}>
                <PlusIcon size={15} /> Schedule Interview
              </button>
            }
          />
        </Card>
      )}

      {viewMode === 'list' && interviews.length > 0 && (
        <Card title={`All Interviews (${sortedList.length})`} pad={false}>
          {sortedList.length === 0 ? (
            <div className="set-card-body">
              <EmptyState title="No interviews with valid schedule" text="Ensure interviews use the date and time format dd-mm-yyyy HH:MM AM/PM." />
            </div>
          ) : (
            <div className="pur-table-wrap">
              <table className="pur-table pay-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Candidate</th>
                    <th>Job</th>
                    <th>Round</th>
                    <th>Type</th>
                    <th>Interviewer</th>
                    <th>Status</th>
                    <th className="is-right pay-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedList.map((item) => (
                    <tr key={item.interview.id}>
                      <td>{item.parsed.date} · {item.parsed.timeText}</td>
                      <td><strong>{item.candidateName}</strong></td>
                      <td>{item.jobTitle}</td>
                      <td>{item.interview.roundName}</td>
                      <td>{item.interview.interviewType}</td>
                      <td>{item.interview.interviewerName || '—'}</td>
                      <td>
                        <Badge tone="neutral">
                          {item.interview.status || 'Scheduled'}
                        </Badge>
                      </td>
                      <td className="is-right">
                        <div className="pur-list-actions pay-row-actions">
                          <button type="button" className="set-btn is-ghost is-sm pur-row-btn" onClick={() => openDetail(item.interview)}>
                            <FileTextIcon size={14} /> <span className="pur-row-btn-label">Details</span>
                          </button>
                          <button type="button" className="set-btn is-ghost is-sm pur-row-btn" onClick={() => onEditInterview?.(item.interview)}>
                            <EditIcon size={14} /> <span className="pur-row-btn-label">Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {viewMode === 'month' && interviews.length > 0 && (
        <Card pad={false}>
          <div className="pay-cal-grid">
            {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => (
              <div className="pay-cal-col-head" key={d}>{d}</div>
            ))}
            {gridDays.map((date) => {
              const d = parseDate(date)
              const outside = d ? d.getUTCMonth() !== anchorMonth : false
              const today = date === todayDdMmYyyy()
              const events = eventsByDate.get(date) || []
              return (
                <div className={`pay-cal-cell${outside ? ' is-outside' : ''}${today ? ' is-today' : ''}`} key={date}>
                  <div className="pay-cal-date">
                    <span>{d ? d.getUTCDate() : ''}</span>
                    {events.length > 0 && <span className="pay-muted">{events.length}</span>}
                  </div>
                  {events.slice(0, 3).map((item) => renderEvent(item))}
                  {events.length > 3 && (
                    <span className="pay-muted pay-small">+{events.length - 3} more</span>
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {viewMode === 'week' && interviews.length > 0 && (
        <Card pad={false}>
          <div className="pay-cal-grid">
            {gridDays.map((date) => {
              const d = parseDate(date)
              return (
                <div className="pay-cal-col-head" key={date} style={{ textAlign: 'left', padding: '10px' }}>
                  <div>{d ? weekdayShort(d) : ''}</div>
                  <div style={{ fontSize: 13, color: 'var(--text)' }}>{date}</div>
                </div>
              )
            })}
            {gridDays.map((date) => {
              const events = eventsByDate.get(date) || []
              return (
                <div className="pay-cal-cell" key={date} style={{ minHeight: 280 }}>
                  {events.length === 0 ? (
                    <span className="pay-muted pay-small">No interviews</span>
                  ) : (
                    events.map((item) => renderEvent(item, true))
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {viewMode === 'day' && interviews.length > 0 && (
        <Card title={navLabel} subtitle="Interviews scheduled on the selected day.">
          {(eventsByDate.get(anchorDate) || []).length === 0 ? (
            <EmptyState
              icon={<span className="pur-empty-icon"><CalendarIcon size={24} /></span>}
              title="No interviews on this day"
              text="Use the navigation arrows to browse other dates or schedule a new interview."
            />
          ) : (
            <div className="pay-selected-list">
              {(eventsByDate.get(anchorDate) || []).map((item) => {
                const color = INTERVIEW_STATUS_COLORS[item.interview.status] || '#3b82f6'
                return (
                  <div className="pay-stage-row" key={item.interview.id} style={{ borderLeft: `4px solid ${color}` }}>
                    <span className="pay-stage-order">{item.parsed.timeText}</span>
                    <div className="pay-stage-name" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                      <span>{item.candidateName}</span>
                      <span className="pay-muted pay-small">
                        {item.interview.roundName} · {item.interview.interviewType} · {item.jobTitle} · {item.interview.status || 'Scheduled'}
                      </span>
                    </div>
                    <span className="pay-stage-actions">
                      <button type="button" className="set-btn is-soft is-sm" onClick={() => openDetail(item.interview)}>Details</button>
                      <button type="button" className="set-btn is-ghost is-sm" onClick={() => onEditInterview?.(item.interview)}>Edit</button>
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={`Interview – ${detailMeta?.candidateName || 'Candidate'}`}
        subtitle={detail ? `${detail.roundName || ''} · ${detailMeta?.jobTitle || ''}` : ''}
        size="md"
        className="pay-modal"
        footer={
          detail ? (
            <div className="pay-modal-footer">
              <div className="pay-modal-footer-left">
                <button type="button" className="set-btn is-ghost is-danger is-sm" onClick={removeInterview}>
                  <TrashIcon size={14} /> Delete
                </button>
              </div>
              <div className="pay-modal-footer-right">
                <button
                  type="button"
                  className="set-btn is-soft is-sm"
                  onClick={() => {
                    const current = detail
                    setDetail(null)
                    onEditInterview?.(current)
                  }}
                >
                  <EditIcon size={14} /> Edit Interview
                </button>
                <button type="button" className="set-btn is-primary" onClick={saveStatus} disabled={savingStatus}>
                  {savingStatus ? 'Saving...' : 'Save Status'}
                </button>
              </div>
            </div>
          ) : null
        }
      >
        {detail && (
          <div className="pay-modal-form">
            <div className="pay-slip-detail-grid">
              <div className="pay-slip-detail"><span>Date & Time</span><strong>{detailMeta?.parsed ? `${detailMeta.parsed.date} · ${detailMeta.parsed.timeText}` : detail.scheduledAt || '—'}</strong></div>
              <div className="pay-slip-detail"><span>Type</span><strong>{detail.interviewType || '—'}</strong></div>
              <div className="pay-slip-detail"><span>Duration</span><strong>{detail.duration || 0} min</strong></div>
              <div className="pay-slip-detail"><span>Interviewer</span><strong>{detail.interviewerName || '—'}</strong></div>
              <div className="pay-slip-detail"><span>Location</span><strong>{detail.location || '—'}</strong></div>
              <div className="pay-slip-detail"><span>Meeting Provider</span><strong>{detail.meetingProvider || 'None'}</strong></div>
            </div>
            {detail.meetingLink && (
              <p className="pay-modal-note">
                Meeting link: <a href={detail.meetingLink} target="_blank" rel="noreferrer">{detail.meetingLink}</a>
              </p>
            )}
            {detail.notes && <p className="pay-modal-note">{detail.notes}</p>}
            <PField label="Interview Status">
              <SelectInput
                value={statusDraft}
                onChange={(e) => setStatusDraft(e.target.value)}
                options={INTERVIEW_STATUSES}
              />
            </PField>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Notification Preferences                                            */
/* ------------------------------------------------------------------ */

const NOTIFICATION_EVENTS = [
  { id: 'newApplication', title: 'New Application Received', hint: 'Notify the hiring team when a candidate applies.' },
  { id: 'stageChanged', title: 'Application Stage Changed', hint: 'Notify when an application moves to a new stage.' },
  { id: 'interviewScheduled', title: 'Interview Scheduled', hint: 'Notify the interviewer and candidate when an interview is scheduled.' },
  { id: 'interviewReminder', title: 'Interview Reminder', hint: 'Send a reminder before the scheduled interview time.' },
  { id: 'interviewCancelled', title: 'Interview Cancelled or Rescheduled', hint: 'Notify participants when an interview is changed.' },
  { id: 'offerReleased', title: 'Offer Released', hint: 'Notify when an offer is released to a candidate.' },
]

function defaultNotificationPrefs() {
  const channels = {}
  for (const event of NOTIFICATION_EVENTS) {
    channels[event.id] = { email: true, whatsapp: false }
  }
  return {
    channels,
    reminderTiming: '1 hour before',
    autoSend: true,
  }
}

export function NotificationPreferencesView({ record, onSave, toast }) {
  const [draft, setDraft] = useState(() => {
    const base = defaultNotificationPrefs()
    if (!record) return base
    const channels = { ...base.channels }
    for (const event of NOTIFICATION_EVENTS) {
      const saved = record.channels?.[event.id]
      if (saved) channels[event.id] = { email: saved.email !== false, whatsapp: !!saved.whatsapp }
    }
    return {
      channels,
      reminderTiming: record.reminderTiming || base.reminderTiming,
      autoSend: record.autoSend !== undefined ? !!record.autoSend : base.autoSend,
    }
  })
  const [saving, setSaving] = useState(false)

  const toggleChannel = (eventId, channel, value) => {
    setDraft((prev) => ({
      ...prev,
      channels: {
        ...prev.channels,
        [eventId]: { ...prev.channels[eventId], [channel]: value },
      },
    }))
  }

  const save = async () => {
    setSaving(true)
    try {
      await onSave(({ ...draft, status: 'Active' }), record?.id)
      toast?.('Notification preferences saved')
    } catch (err) {
      toast?.(err?.message || 'Could not save notification preferences')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="set-page pur-view pay-view">
      <header className="set-page-head pur-page-head">
        <div className="set-page-title">
          <div className="pur-title-line">
            <h2>Notification Preferences</h2>
          </div>
          <p>Choose which recruitment events notify the team by Email or WhatsApp, and configure reminder timing.</p>
        </div>
        <div className="set-page-actions pur-header-actions">
          <button type="button" className="set-btn is-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </header>

      <div className="pay-form-stack">
        <Card title="Notification Channels" subtitle="Select the delivery channel for each recruitment event. Email is enabled by default; WhatsApp is opt-in.">
          <div className="pay-pref-section">
            <div className="pay-pref-row" style={{ background: 'transparent', borderStyle: 'dashed' }}>
              <span className="pay-pref-title">Event</span>
              <div style={{ display: 'flex', gap: 26, minWidth: 170, justifyContent: 'center' }}>
                <strong className="pay-small">Email</strong>
                <strong className="pay-small">WhatsApp</strong>
              </div>
            </div>
            {NOTIFICATION_EVENTS.map((event) => (
              <div className="pay-pref-row" key={event.id}>
                <span>
                  <span className="pay-pref-title">{event.title}</span>
                  <span className="pay-muted pay-small" style={{ display: 'block', marginTop: 2 }}>{event.hint}</span>
                </span>
                <div style={{ display: 'flex', gap: 34, alignItems: 'center', minWidth: 170, justifyContent: 'center' }}>
                  <input
                    type="checkbox"
                    checked={draft.channels[event.id]?.email !== false}
                    onChange={(e) => toggleChannel(event.id, 'email', e.target.checked)}
                    aria-label={`${event.title} Email`}
                  />
                  <input
                    type="checkbox"
                    checked={!!draft.channels[event.id]?.whatsapp}
                    onChange={(e) => toggleChannel(event.id, 'whatsapp', e.target.checked)}
                    aria-label={`${event.title} WhatsApp`}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Reminder & Sending Settings">
          <div className="pay-grid pay-grid-2">
            <PField label="Interview Reminder Timing" hint="When the interview reminder is sent before the scheduled time.">
              <SelectInput
                value={draft.reminderTiming}
                onChange={(e) => setDraft((prev) => ({ ...prev, reminderTiming: e.target.value }))}
                options={REMINDER_TIMINGS}
              />
            </PField>
            <div className="pay-pref-row" style={{ alignSelf: 'end' }}>
              <span>
                <span className="pay-pref-title">Auto-Send Notifications</span>
                <span className="pay-muted pay-small" style={{ display: 'block', marginTop: 2 }}>Automatically send selected channel notifications when events occur.</span>
              </span>
              <Toggle
                checked={!!draft.autoSend}
                onChange={(value) => setDraft((prev) => ({ ...prev, autoSend: value }))}
                label="Auto-Send Notifications"
              />
            </div>
          </div>
          <div className="pay-form-footer" style={{ marginTop: 16 }}>
            <div className="pay-form-footer-summary">
              {NOTIFICATION_EVENTS.filter((event) => draft.channels[event.id]?.email !== false).length} email ·{' '}
              {NOTIFICATION_EVENTS.filter((event) => draft.channels[event.id]?.whatsapp).length} WhatsApp channels enabled · Reminder {draft.reminderTiming}
            </div>
            <div className="pay-form-footer-actions">
              <button type="button" className="set-btn is-primary" onClick={save} disabled={saving}>
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
