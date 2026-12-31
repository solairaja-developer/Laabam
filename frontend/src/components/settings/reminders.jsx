import { useState } from 'react'
import {
  Accordion,
  Badge,
  Card,
  Checkbox,
  EmptyState,
  Field,
  Grid,
  IconButton,
  NumberInput,
  SelectInput,
  SetPage,
  StatCard,
  StatGrid,
  SwitchRow,
  TextArea,
  TextInput,
  Toggle,
  TrashIcon,
} from './ui.jsx'
import { uid, useSetting, useSettingsCtx } from './store.js'
import { BellIcon, PlusIcon, SlidersIcon } from '../icons.jsx'

/* ============================================================
   G. Payment Reminders
   ============================================================ */

const PAYMENT_REMINDER_SEED = { auto: false, totalSent: 0, thisMonth: 0, failed: 0 }

export function PaymentReminders() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('paymentReminders', PAYMENT_REMINDER_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => ({ ...PAYMENT_REMINDER_SEED, ...saved }))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft({ ...PAYMENT_REMINDER_SEED, ...saved })
  }

  const save = () => {
    setSaved(draft)
    toast?.('Payment reminder settings saved')
  }

  return (
    <SetPage
      title="Payment Reminders"
      subtitle="Nudge customers about unpaid invoices automatically, and see how reminders are performing."
      actions={
        <button type="button" className="set-btn is-primary" onClick={save}>
          Save Settings
        </button>
      }
    >
      <Card>
        <SwitchRow
          title="Automatic Payment Reminders"
          hint="When switched on, Laabam emails customers about overdue invoices on the schedule set below. Nothing is sent while this is off."
          checked={draft.auto}
          onChange={(value) => setDraft((prev) => ({ ...prev, auto: value }))}
        />
      </Card>

      <div className="set-section-label">Reminder Metrics Summary</div>
      <StatGrid cols={3}>
        <StatCard label="Total Reminders Sent" value={draft.totalSent || 0} icon={<BellIcon size={17} />} tone="cyan" />
        <StatCard label="This Month" value={draft.thisMonth || 0} icon={<BellIcon size={17} />} tone="green" />
        <StatCard label="Failed" value={draft.failed || 0} icon={<BellIcon size={17} />} tone="red" />
      </StatGrid>
    </SetPage>
  )
}

/* ============================================================
   H. Reminders (Statement of account)
   ============================================================ */

const STATEMENT_SEED = {
  enabled: false,
  channels: ['Email'],
  frequency: 'monthly',
  day: 1,
  time: '09:00',
  months: 1,
  attachPdf: true,
  onlyWithBalance: true,
  minDue: 0,
  note: '',
  replyTo: '',
}

const CHANNELS = ['Email', 'WhatsApp']

export function StatementReminders() {
  const { toast } = useSettingsCtx()
  const [saved, setSaved] = useSetting('statementReminders', STATEMENT_SEED)
  const [prevSaved, setPrevSaved] = useState(saved)
  const [draft, setDraft] = useState(() => ({ ...STATEMENT_SEED, ...saved }))

  if (prevSaved !== saved) {
    setPrevSaved(saved)
    setDraft({ ...STATEMENT_SEED, ...saved })
  }

  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }))

  const toggleChannel = (channel) => {
    setDraft((prev) => {
      const active = prev.channels.includes(channel)
      const channels = active ? prev.channels.filter((item) => item !== channel) : [...prev.channels, channel]
      return { ...prev, channels }
    })
  }

  const cancel = () => {
    setDraft({ ...STATEMENT_SEED, ...saved })
    toast?.('Statement reminder changes discarded')
  }

  const save = () => {
    if (draft.channels.length === 0) {
      toast?.('Pick at least one channel to send statements over')
      return
    }
    setSaved({ ...STATEMENT_SEED, ...draft })
    toast?.('Statement of account reminder saved')
  }

  return (
    <SetPage
      title="Reminders"
      subtitle="Send customers a periodic statement of account so they always know what is outstanding."
    >
      <Accordion
        defaultOpen
        title="Statement of account"
        subtitle={saved.enabled ? `On · ${saved.channels.join(' & ')} · ${saved.frequency}` : 'Off · not sending statements yet'}
        right={
          <span className="set-acc-toggle" onClick={(event) => event.stopPropagation()}>
            <span className="set-hint">{draft.enabled ? 'Enabled' : 'Disabled'}</span>
            <Toggle
              checked={draft.enabled}
              onChange={(value) => set('enabled', value)}
              label="Enable statement of account reminders"
            />
          </span>
        }
      >
        <div className="set-stack">
          <div className="set-field">
            <span className="set-label">Send over</span>
            <div className="set-channel-row">
              {CHANNELS.map((channel) => {
                const active = draft.channels.includes(channel)
                return (
                  <button
                    key={channel}
                    type="button"
                    className={`set-channel-btn ${active ? 'is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => toggleChannel(channel)}
                  >
                    {channel}
                  </button>
                )
              })}
            </div>
          </div>

          <Grid cols={3}>
            <Field label="How often">
              <SelectInput
                value={draft.frequency}
                onChange={(event) => set('frequency', event.target.value)}
                options={[
                  { value: 'weekly', label: 'Every week' },
                  { value: 'monthly', label: 'Every month' },
                  { value: 'quarterly', label: 'Every quarter' },
                ]}
              />
            </Field>
            <Field label="Day of the month" hint="1 to 28">
              <NumberInput min="1" max="28" value={draft.day} onChange={(event) => set('day', Number(event.target.value))} />
            </Field>
            <Field label="At">
              <TextInput type="time" value={draft.time} onChange={(event) => set('time', event.target.value)} />
            </Field>
          </Grid>

          <Grid cols={3}>
            <Field label="Statement covers the last (months)" hint="How far back transactions are listed.">
              <NumberInput min="1" value={draft.months} onChange={(event) => set('months', Number(event.target.value))} />
            </Field>
            <div className="set-field set-span-2">
              <span className="set-label">Statement options</span>
              <div className="set-toggle-panel">
                <SwitchRow
                  title="Attach the statement as a PDF"
                  checked={draft.attachPdf}
                  onChange={(value) => set('attachPdf', value)}
                />
                <SwitchRow
                  title="Only customers with a balance"
                  hint="Skip customers who owe nothing."
                  checked={draft.onlyWithBalance}
                  onChange={(value) => set('onlyWithBalance', value)}
                />
              </div>
            </div>
          </Grid>

          <Field label="A note to include (optional)" hint="Shown at the top of every statement.">
            <TextArea
              rows={3}
              value={draft.note}
              placeholder="e.g. Please clear outstanding invoices within 7 days. Thank you for your business."
              onChange={(event) => set('note', event.target.value)}
            />
          </Field>

          <Grid cols={2}>
            <Field
              label="Only if they owe at least (₹)"
              hint={draft.onlyWithBalance ? 'Customers below this amount are skipped.' : 'Turn on “Only customers with a balance” to use this.'}
            >
              <NumberInput
                min="0"
                value={draft.minDue}
                disabled={!draft.onlyWithBalance}
                onChange={(event) => set('minDue', Number(event.target.value))}
              />
            </Field>
            <Field label="Reply goes to" hint="Replies to the statement email land in this inbox.">
              <TextInput
                type="email"
                value={draft.replyTo}
                placeholder="accounts@yourcompany.com"
                onChange={(event) => set('replyTo', event.target.value)}
              />
            </Field>
          </Grid>

          <div className="set-form-actions">
            <button type="button" className="set-btn is-ghost" onClick={cancel}>
              Cancel
            </button>
            <button type="button" className="set-btn is-primary" onClick={save}>
              Save
            </button>
          </div>
        </div>
      </Accordion>
    </SetPage>
  )
}

/* ============================================================
   I. Tracking Category
   ============================================================ */

const TRACKING_TYPES = ['Cost Centre', 'Profit Centre', 'Project', 'Department', 'Segment', 'Location', 'Class']

const EMPTY_CATEGORY = { name: '', type: 'Cost Centre', description: '', options: [{ id: 'opt-1', name: '', active: true }] }

export function TrackingCategory() {
  const { toast } = useSettingsCtx()
  const [categories, setCategories] = useSetting('trackingCategories', [])
  const [view, setView] = useState('list')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_CATEGORY)
  const [error, setError] = useState('')

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...EMPTY_CATEGORY, options: [{ id: uid('opt'), name: '', active: true }] })
    setError('')
    setView('form')
  }

  const openEdit = (category) => {
    setEditingId(category.id)
    setForm({
      name: category.name,
      type: category.type,
      description: category.description || '',
      options: category.options?.length ? category.options.map((opt) => ({ ...opt })) : [{ id: uid('opt'), name: '', active: true }],
    })
    setError('')
    setView('form')
  }

  const setOption = (id, patch) => {
    setForm((prev) => ({ ...prev, options: prev.options.map((opt) => (opt.id === id ? { ...opt, ...patch } : opt)) }))
  }

  const addOption = () => {
    setForm((prev) => ({ ...prev, options: [...prev.options, { id: uid('opt'), name: '', active: true }] }))
  }

  const removeOption = (id) => {
    setForm((prev) => ({ ...prev, options: prev.options.filter((opt) => opt.id !== id) }))
  }

  const save = () => {
    if (!form.name.trim()) {
      setError('Name is required')
      return
    }
    const options = form.options.filter((opt) => opt.name.trim()).map((opt) => ({ ...opt, name: opt.name.trim() }))
    const record = {
      id: editingId || uid('tc'),
      name: form.name.trim(),
      type: form.type,
      description: form.description.trim(),
      options,
      active: true,
    }
    if (editingId) {
      setCategories(categories.map((item) => (item.id === editingId ? record : item)))
    } else {
      setCategories([...categories, record])
    }
    setView('list')
    toast?.(editingId ? `${record.name} updated` : `${record.name} created`)
  }

  const cancel = () => {
    setView('list')
    setEditingId(null)
    setError('')
  }

  const remove = (id) => {
    setCategories(categories.filter((item) => item.id !== id))
    toast?.('Tracking category deleted')
  }

  if (view === 'form') {
    return (
      <SetPage
        title={editingId ? 'Edit Tracking Category' : 'New Tracking Category'}
        subtitle="Group your income and expenses by cost centre, project, department or any other dimension."
        actions={
          <button type="button" className="set-btn is-ghost" onClick={cancel}>
            ← Back
          </button>
        }
      >
        <Card title="Category Details">
          <Grid cols={2}>
            <Field label="Name" required error={error && !form.name.trim() ? error : ''}>
              <TextInput
                value={form.name}
                placeholder="e.g. Chennai Branch"
                onChange={(event) => {
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                  setError('')
                }}
              />
            </Field>
            <Field label="Type" required>
              <SelectInput value={form.type} options={TRACKING_TYPES} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))} />
            </Field>
            <Field label="Description" className="set-span-2">
              <TextArea
                rows={2}
                value={form.description}
                placeholder="What would you like to track with this category?"
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              />
            </Field>
          </Grid>
        </Card>

        <Card
          title="Options"
          subtitle="The values you can pick when tagging a transaction."
          actions={
            <button type="button" className="set-btn is-soft is-sm" onClick={addOption}>
              <PlusIcon size={14} /> Add Option
            </button>
          }
        >
          <div className="set-option-list">
            {form.options.map((opt, index) => (
              <div key={opt.id} className="set-option-row">
                <span className="set-option-num">{index + 1}.</span>
                <TextInput
                  value={opt.name}
                  placeholder="Option name"
                  aria-label={`Option ${index + 1} name`}
                  onChange={(event) => setOption(opt.id, { name: event.target.value })}
                />
                <Checkbox
                  checked={opt.active}
                  onChange={(value) => setOption(opt.id, { active: value })}
                  label="Active"
                />
                <IconButton label="Remove option" tone="danger" onClick={() => removeOption(opt.id)} disabled={form.options.length === 1}>
                  <TrashIcon size={15} />
                </IconButton>
              </div>
            ))}
          </div>
        </Card>

        <div className="set-form-actions">
          <button type="button" className="set-btn is-ghost" onClick={cancel}>
            Cancel
          </button>
          <button type="button" className="set-btn is-primary" onClick={save}>
            {editingId ? 'Save Changes' : 'Create Category'}
          </button>
        </div>
      </SetPage>
    )
  }

  return (
    <SetPage
      title="Tracking Category"
      subtitle="Extra dimensions for reporting — tag transactions by branch, project, department and more."
      actions={
        <button type="button" className="set-btn is-primary" onClick={openCreate}>
          <PlusIcon size={15} /> New Category
        </button>
      }
    >
      <Card pad={false}>
        {categories.length === 0 ? (
          <EmptyState
            icon={<SlidersIcon size={22} />}
            title="No tracking categories yet"
            text="Create a category such as a branch or project to start analysing income and expenses by it."
            action={
              <button type="button" className="set-btn is-primary" onClick={openCreate}>
                <PlusIcon size={15} /> Create Category
              </button>
            }
          />
        ) : (
          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Options</th>
                  <th>Status</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <div className="set-cell-main">{category.name}</div>
                    </td>
                    <td>
                      <Badge tone="purple">{category.type}</Badge>
                    </td>
                    <td>{category.description || <span className="set-dash">—</span>}</td>
                    <td>
                      {category.options.length === 0 ? (
                        <span className="set-dash">—</span>
                      ) : (
                        <div className="set-chip-row">
                          {category.options.map((opt) => (
                            <span key={opt.id} className={`set-chip ${opt.active ? '' : 'is-off'}`}>
                              {opt.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <Badge tone="green">Active</Badge>
                    </td>
                    <td>
                      <div className="set-row-actions is-end">
                        <button type="button" className="set-link" onClick={() => openEdit(category)}>
                          Edit
                        </button>
                        <button type="button" className="set-link is-danger" onClick={() => remove(category.id)}>
                          Delete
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
    </SetPage>
  )
}
