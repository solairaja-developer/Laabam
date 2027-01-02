import { useMemo, useState } from 'react'
import {
  Card,
  DateInput,
  SelectInput,
  TextArea,
  TextInput,
} from '../settings/ui.jsx'
import {
  RECURRING_FREQUENCY_OPTIONS,
  RECURRING_STATUS_OPTIONS,
  STATUS_TONES,
  formatDateDisplay,
  formatMoney,
  newRecurringBill,
  num,
  recurringEffectiveStatus,
  recurringMonthlyEquivalent,
  round2,
} from './purchaseData.js'
import { PField, PurchaseHeader, SearchSelect } from './purchaseUi.jsx'
import { PurchaseListPage } from './purchaseList.jsx'
import { CalendarIcon, ClockIcon, FileTextIcon, IndianRupeeIcon } from '../icons.jsx'

const TUTORIAL_STEPS = [
  'Click New Recurring Bill to set up a bill that repeats on a schedule.',
  'Choose the vendor, frequency, next due date and amount, then save it.',
  'Edit or pause the schedule anytime from the list; overdue and due-soon bills are highlighted.',
]

export default function RecurringBillsView({
  records = [],
  vendors = [],
  onSave,
  onDelete,
  toast,
}) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => newRecurringBill())
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const listRows = useMemo(
    () =>
      records.map((record) => ({
        ...record,
        __label: record.vendor || record.docNumber || record.id,
        __status: recurringEffectiveStatus(record),
        __monthly: recurringMonthlyEquivalent(record),
      })),
    [records],
  )

  const vendorOptions = useMemo(() => {
    const set = new Set(vendors || [])
    for (const record of records) if (record.vendor) set.add(record.vendor)
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [vendors, records])

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const openNew = () => {
    setCurrentId(null)
    setDraft(newRecurringBill())
    setErrors({})
    setMode('form')
  }

  const openEdit = (record) => {
    setCurrentId(record.id)
    setDraft({ ...newRecurringBill(), ...record })
    setErrors({})
    setMode('form')
  }

  const removeRecord = async (id) => {
    const deleted = await onDelete(id)
    if (!deleted) return
    if (currentId === id) {
      setCurrentId(null)
      setDraft(newRecurringBill())
    }
  }

  const deleteFromList = async (record) => {
    await onDelete(record.id)
  }

  const save = async () => {
    const nextErrors = {}
    if (!String(draft.vendor || '').trim()) nextErrors.vendor = 'Vendor is required.'
    if (!draft.frequency) nextErrors.frequency = 'Frequency is required.'
    if (!draft.nextDate) nextErrors.nextDate = 'Next Date is required.'
    if (!(num(draft.amount) > 0)) nextErrors.amount = 'Enter an amount greater than 0.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      toast?.('Please fix the highlighted fields')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...draft,
        amount: String(round2(num(draft.amount))),
        status: draft.status || 'Active',
      }
      const saved = await onSave(payload, currentId)
      setCurrentId(saved.id)
      setDraft({ ...newRecurringBill(), ...saved })
      setErrors({})
      toast?.(`${saved.docNumber} saved`)
    } catch (err) {
      toast?.(err?.message || 'Could not save recurring bill')
    } finally {
      setSaving(false)
    }
  }

  if (mode === 'list') {
    const activeCount = listRows.filter((row) => row.status === 'Active').length
    const overdueCount = listRows.filter((row) => row.__status === 'Overdue').length
    const dueSoonCount = listRows.filter((row) => row.__status === 'Due Soon').length
    const monthlyTotal = round2(listRows.reduce((sum, row) => sum + row.__monthly, 0))
    return (
      <PurchaseListPage
        title="Recurring Bills"
        subtitle="Manage repeating supplier bills with due dates and amounts."
        tutorialSteps={TUTORIAL_STEPS}
        records={listRows}
        newLabel="New Recurring Bill"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this recurring bill?"
        searchPlaceholder="Search by vendor, frequency or status..."
        searchKeys={['vendor', 'frequency', 'status', 'notes']}
        filters={[
          {
            id: 'status',
            label: 'Status',
            options: ['Active', 'Due Soon', 'Overdue', 'Paused'],
            getValue: (row) => row.__status,
          },
          { id: 'frequency', label: 'Frequency', options: RECURRING_FREQUENCY_OPTIONS, key: 'frequency' },
        ]}
        sorts={[
          {
            value: 'nextDate',
            label: 'Sort: Next date',
            compare: (a, b) =>
              String(a.nextDate || '9999').localeCompare(String(b.nextDate || '9999')),
          },
          {
            value: 'newest',
            label: 'Sort: Newest first',
            compare: (a, b) =>
              String(b.createdAt || b.updatedAt || '').localeCompare(
                String(a.createdAt || a.updatedAt || ''),
              ),
          },
          {
            value: 'amount',
            label: 'Sort: Highest amount',
            compare: (a, b) => num(b.amount) - num(a.amount),
          },
        ]}
        stats={[
          {
            label: 'Total Recurring Bills',
            value: String(records.length),
            hint: `${activeCount} active`,
            tone: 'cyan',
            icon: <FileTextIcon size={17} />,
          },
          {
            label: 'Monthly Equivalent',
            value: formatMoney(monthlyTotal, 'INR'),
            hint: 'Normalised per month',
            tone: 'green',
            icon: <IndianRupeeIcon size={17} />,
          },
          {
            label: 'Due Soon',
            value: String(dueSoonCount),
            hint: 'Next 7 days',
            tone: 'amber',
            icon: <CalendarIcon size={17} />,
          },
          {
            label: 'Overdue',
            value: String(overdueCount),
            hint: 'Past the scheduled date',
            tone: overdueCount ? 'red' : 'neutral',
            icon: <ClockIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: 'vendor',
            label: 'Vendor',
            render: (row) => (
              <div className="pur-cell-stack">
                <span>{row.vendor || '—'}</span>
                <small>{row.notes || row.docNumber || 'Recurring bill'}</small>
              </div>
            ),
          },
          {
            key: 'frequency',
            label: 'Frequency',
            render: (row) => row.frequency || '—',
          },
          {
            key: 'nextDate',
            label: 'Next Date',
            render: (row) => formatDateDisplay(row.nextDate),
          },
          {
            key: 'amount',
            label: 'Amount',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(row.amount, 'INR')}</span>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (row) => (
              <span className={`set-badge is-${STATUS_TONES[row.__status] || 'neutral'}`}>
                {row.__status}
              </span>
            ),
          },
        ]}
        tableTitle="Recurring Bills"
        emptyTitle="No recurring bills yet"
        emptyText="Set up repeating supplier bills like rent, subscriptions or retainer fees."
      />
    )
  }

  return (
    <div className="set-page pur-view">
      <PurchaseHeader
        title="Recurring Bill"
        subtitle="Set up a bill that repeats on a fixed schedule."
        docNumber={draft.docNumber}
        status={draft.status || 'Active'}
        records={records}
        currentId={currentId}
        onOpen={(id) => {
          if (!id) openNew()
          else openEdit(records.find((record) => record.id === id) || { id })
        }}
        onDelete={removeRecord}
        recordLabel="Recurring Bill"
        onBack={() => setMode('list')}
        tutorialSteps={TUTORIAL_STEPS}
        actions={
          <button type="button" className="set-btn is-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving...' : 'Save Recurring Bill'}
          </button>
        }
      />

      <Card title="Recurring Bill Details" subtitle="Vendor, schedule, amount and status.">
        <div className="set-grid set-grid-3">
          <PField label="Vendor" required error={errors.vendor}>
            <SearchSelect
              value={draft.vendor}
              onChange={(value) => setField('vendor', value)}
              options={vendorOptions}
              placeholder="Search vendor..."
              ariaLabel="Recurring Bill Vendor"
            />
          </PField>
          <PField label="Frequency" required error={errors.frequency}>
            <SelectInput
              value={draft.frequency}
              onChange={(event) => setField('frequency', event.target.value)}
              options={RECURRING_FREQUENCY_OPTIONS}
              aria-label="Frequency"
            />
          </PField>
          <PField label="Next Date" required error={errors.nextDate}>
            <DateInput
              value={draft.nextDate}
              onChange={(event) => setField('nextDate', event.target.value)}
              aria-label="Next Date"
            />
          </PField>
          <PField label="Amount" required error={errors.amount}>
            <TextInput
              type="number"
              min="0"
              step="any"
              value={draft.amount}
              onChange={(event) => setField('amount', event.target.value)}
              placeholder="0.00"
              aria-label="Amount"
            />
          </PField>
          <PField label="Status">
            <SelectInput
              value={draft.status || 'Active'}
              onChange={(event) => setField('status', event.target.value)}
              options={RECURRING_STATUS_OPTIONS}
              aria-label="Recurring Status"
            />
          </PField>
        </div>
        <PField label="Notes">
          <TextArea
            rows={3}
            value={draft.notes || ''}
            onChange={(event) => setField('notes', event.target.value)}
            placeholder="Optional notes about this recurring bill..."
            aria-label="Recurring Notes"
          />
        </PField>
      </Card>
    </div>
  )
}
