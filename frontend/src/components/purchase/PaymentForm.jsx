import { useMemo, useState } from 'react'
import {
  Card,
  DateInput,
  InfoBanner,
  RadioCards,
  Segmented,
  TextInput,
} from '../settings/ui.jsx'
import {
  PAYMENT_FOR_OPTIONS,
  PAYMENT_MODES,
  STATUS_TONES,
  billDisplayNumber,
  billSummary,
  formatDateDisplay,
  formatMoney,
  newPayment,
  nextDocNumber,
  num,
  paymentAdvanceAmount,
  paymentSettled,
  round2,
} from './purchaseData.js'
import {
  PField,
  PurchaseHeader,
  SearchSelect,
} from './purchaseUi.jsx'
import { FileDropzone, PurchaseListPage } from './purchaseList.jsx'
import {
  BanknoteIcon,
  CreditCardIcon,
  FileTextIcon,
  LandmarkIcon,
  SmartphoneIcon,
  WalletIcon,
} from '../icons.jsx'

const TUTORIAL_STEPS = [
  'Click New Payment to record money paid to a supplier.',
  'Choose what you are paying for — Bills, Open Balance or Advance — and enter the amount paid.',
  'Allocate the payment to open bills, attach supporting documents and save the payment.',
]

const MODE_ICONS = {
  Cash: <BanknoteIcon size={18} />,
  'Bank Transfer': <LandmarkIcon size={18} />,
  UPI: <SmartphoneIcon size={18} />,
  Card: <CreditCardIcon size={18} />,
  Cheque: <FileTextIcon size={18} />,
  Other: <WalletIcon size={18} />,
}

function openBillsForVendor(vendor, bills, payments) {
  if (!vendor) return []
  const rows = []
  for (const bill of bills || []) {
    if (String(bill.vendor || '') !== String(vendor)) continue
    if ((bill.status || 'Draft') === 'Draft') continue
    const summary = billSummary(bill, payments)
    if (summary.due <= 0.004) continue
    rows.push({ bill, summary })
  }
  rows.sort((a, b) =>
    String(a.bill.dueDate || '9999').localeCompare(String(b.bill.dueDate || '9999')),
  )
  return rows
}

function buildAutoAllocations(amountValue, rows) {
  let remaining = round2(num(amountValue))
  const list = []
  if (remaining <= 0) return list
  for (const { bill, summary } of rows) {
    if (remaining <= 0) break
    const due = round2(Math.max(0, num(summary.due)))
    if (due <= 0) continue
    const take = round2(Math.min(due, remaining))
    if (take > 0) {
      list.push({
        billId: bill.id,
        billNumber: billDisplayNumber(bill),
        amount: take,
      })
      remaining = round2(remaining - take)
    }
  }
  return list
}

export default function PaymentForm({
  records,
  bills = [],
  vendors = [],
  onSave,
  onDelete,
  toast,
}) {
  const [mode, setMode] = useState('list')
  const [currentId, setCurrentId] = useState(null)
  const [draft, setDraft] = useState(() => ({
    ...newPayment(),
    docNumber: nextDocNumber('PAY', records),
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const listRows = useMemo(
    () =>
      records.map((record) => {
        const paid = round2(Math.max(0, num(record.amountPaid)))
        const settled = paymentSettled(record)
        const advance = paymentAdvanceAmount(record)
        return {
          ...record,
          __label: record.docNumber || record.id,
          __paid: paid,
          __settled: settled,
          __advance: advance,
          __status: record.status || 'Completed',
        }
      }),
    [records],
  )

  const vendorOptions = useMemo(() => {
    const set = new Set(vendors || [])
    for (const record of records) if (record.vendor) set.add(record.vendor)
    for (const bill of bills) if (bill.vendor) set.add(bill.vendor)
    return [...set].sort((a, b) => a.localeCompare(b))
  }, [vendors, records, bills])

  const normalizeDraft = (record) => {
    const base = newPayment()
    return {
      ...base,
      ...record,
      paymentFor: record.paymentFor || 'Bills',
      paymentDate: record.paymentDate || base.paymentDate,
      amountPaid: record.amountPaid ?? '',
      attachments: Array.isArray(record.attachments) ? record.attachments : [],
      allocations: (record.allocations || []).map((alloc) => ({
        ...alloc,
        amount: String(alloc.amount ?? ''),
      })),
      recordedBillId: record.recordedBillId || '',
    }
  }

  const setField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const openRecord = (id) => {
    if (!id) {
      setCurrentId(null)
      setDraft({ ...newPayment(), docNumber: nextDocNumber('PAY', records) })
      setErrors({})
      return
    }
    const record = records.find((item) => item.id === id)
    if (!record) return
    setCurrentId(record.id)
    setDraft(normalizeDraft(record))
    setErrors({})
  }

  const openNew = () => {
    openRecord(null)
    setMode('form')
  }

  const openEdit = (record) => {
    openRecord(record.id)
    setMode('form')
  }

  const deleteFromList = async (record) => {
    await onDelete(record.id)
  }

  const removeRecord = async (id) => {
    if (!window.confirm('Delete this payment?')) return
    const deleted = await onDelete(id)
    if (!deleted) return
    const remaining = records.filter((r) => r.id !== id)
    setCurrentId(null)
    setDraft({ ...newPayment(), docNumber: nextDocNumber('PAY', remaining) })
    setErrors({})
  }

  const otherPayments = useMemo(
    () => records.filter((payment) => String(payment.id) !== String(currentId || '__new__')),
    [records, currentId],
  )

  const vendorOpenBills = useMemo(
    () => openBillsForVendor(draft.vendor, bills, otherPayments),
    [draft.vendor, bills, otherPayments],
  )

  const displayBills = useMemo(() => {
    const rows = [...vendorOpenBills]
    if (draft.paymentFor !== 'Advance') {
      for (const alloc of draft.allocations || []) {
        if (rows.some((row) => String(row.bill.id) === String(alloc.billId))) continue
        const bill = bills.find((item) => String(item.id) === String(alloc.billId))
        if (!bill) continue
        const summary = billSummary(bill, otherPayments)
        const fallbackDue = round2(Math.max(num(alloc.amount), summary.due))
        rows.push({ bill, summary: { ...summary, due: fallbackDue } })
      }
    }
    return rows
  }, [vendorOpenBills, draft.allocations, draft.paymentFor, bills, otherPayments])

  const allocationMap = useMemo(() => {
    const map = {}
    for (const alloc of draft.allocations || []) {
      map[String(alloc.billId)] = num(alloc.amount)
    }
    return map
  }, [draft.allocations])

  const settledTotal = useMemo(
    () => round2((draft.allocations || []).reduce((sum, alloc) => sum + num(alloc.amount), 0)),
    [draft.allocations],
  )
  const amountPaidNum = round2(Math.max(0, num(draft.amountPaid)))
  const advanceOrUnallocated =
    draft.paymentFor === 'Advance'
      ? amountPaidNum
      : round2(Math.max(0, amountPaidNum - settledTotal))

  const choosePaymentFor = (value) => {
    setDraft((prev) => {
      if (value === 'Advance') return { ...prev, paymentFor: value, allocations: [] }
      const rows = openBillsForVendor(prev.vendor, bills, otherPayments)
      return {
        ...prev,
        paymentFor: value,
        allocations: buildAutoAllocations(prev.amountPaid, rows),
      }
    })
    setErrors((prev) => ({ ...prev, allocations: '' }))
  }

  const chooseVendor = (value) => {
    setDraft((prev) => {
      const next = { ...prev, vendor: value, allocations: [] }
      if (!value || prev.paymentFor === 'Advance') return next
      const rows = openBillsForVendor(value, bills, otherPayments)
      return { ...next, allocations: buildAutoAllocations(prev.amountPaid, rows) }
    })
    setErrors((prev) => ({ ...prev, vendor: '' }))
  }

  const setAmountPaid = (value) => {
    setDraft((prev) => {
      const next = { ...prev, amountPaid: value }
      if (prev.paymentFor === 'Advance') return { ...next, allocations: [] }
      const rows = openBillsForVendor(prev.vendor, bills, otherPayments)
      return { ...next, allocations: buildAutoAllocations(value, rows) }
    })
    setErrors((prev) => ({ ...prev, amountPaid: '', allocations: '' }))
  }

  const updateSettle = (bill, due, value) => {
    const maxDue = round2(Math.max(0, num(due)))
    const requested = round2(Math.max(0, num(value)))
    setDraft((prev) => {
      const existing = (prev.allocations || []).filter(
        (alloc) => String(alloc.billId) !== String(bill.id),
      )
      const others = round2(existing.reduce((sum, alloc) => sum + num(alloc.amount), 0))
      const capByPaid =
        prev.amountPaid === ''
          ? Number.POSITIVE_INFINITY
          : Math.max(0, round2(num(prev.amountPaid) - others))
      const finalAmount = round2(Math.min(requested, maxDue, capByPaid))
      const nextAlloc =
        finalAmount > 0
          ? [
              ...existing,
              { billId: bill.id, billNumber: billDisplayNumber(bill), amount: finalAmount },
            ]
          : existing
      return { ...prev, allocations: nextAlloc }
    })
    setErrors((prev) => ({ ...prev, allocations: '' }))
  }

  const save = async () => {
    const nextErrors = {}
    if (!draft.paymentDate) nextErrors.paymentDate = 'Payment Date is required.'
    if (!draft.vendor) nextErrors.vendor = 'Vendor is required.'
    if (!draft.paymentMode) nextErrors.paymentMode = 'Payment Mode is required.'
    if (!(amountPaidNum > 0)) nextErrors.amountPaid = 'Enter an amount greater than 0.'
    if (draft.paymentFor !== 'Advance' && settledTotal > amountPaidNum + 0.005) {
      nextErrors.allocations = 'Settled amount cannot exceed Amount Paid.'
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      toast?.('Please fix the highlighted fields')
      return
    }

    setSaving(true)
    try {
      const cleanAllocations =
        draft.paymentFor === 'Advance'
          ? []
          : (draft.allocations || [])
              .filter((alloc) => num(alloc.amount) > 0)
              .map((alloc) => ({
                billId: alloc.billId,
                billNumber: alloc.billNumber,
                amount: round2(num(alloc.amount)),
              }))
      const settled = round2(cleanAllocations.reduce((sum, alloc) => sum + num(alloc.amount), 0))
      const payload = {
        ...draft,
        status: 'Completed',
        amountPaid: String(amountPaidNum),
        allocations: cleanAllocations,
        advanceAmount:
          draft.paymentFor === 'Advance'
            ? amountPaidNum
            : round2(Math.max(0, amountPaidNum - settled)),
        attachments: Array.isArray(draft.attachments) ? draft.attachments : [],
      }
      const saved = await onSave(payload, currentId)
      setCurrentId(saved.id)
      setDraft((prev) => ({
        ...prev,
        ...saved,
        amountPaid: saved.amountPaid ?? prev.amountPaid,
        allocations: (saved.allocations || []).map((alloc) => ({
          ...alloc,
          amount: String(alloc.amount ?? ''),
        })),
        attachments: Array.isArray(saved.attachments) ? saved.attachments : prev.attachments,
      }))
      setErrors({})
      toast?.(`${saved.docNumber} saved`)
    } catch (err) {
      toast?.(err?.message || 'Could not save payment')
    } finally {
      setSaving(false)
    }
  }

  if (mode === 'list') {
    const totalPaid = round2(listRows.reduce((sum, row) => sum + row.__paid, 0))
    const totalSettled = round2(listRows.reduce((sum, row) => sum + row.__settled, 0))
    const totalAdvance = round2(listRows.reduce((sum, row) => sum + row.__advance, 0))
    const settledBills = new Set()
    for (const record of records) {
      for (const alloc of record.allocations || []) {
        if (alloc.billId) settledBills.add(String(alloc.billId))
      }
    }
    return (
      <PurchaseListPage
        title="Purchase Payments"
        subtitle="Record supplier payments, allocate them to bills and track advances."
        tutorialSteps={TUTORIAL_STEPS}
        records={listRows}
        newLabel="New Payment"
        onNew={openNew}
        onEdit={openEdit}
        onDelete={deleteFromList}
        deleteConfirm="Delete this payment?"
        searchPlaceholder="Search by payment #, vendor, mode or reference..."
        searchKeys={['docNumber', 'vendor', 'paymentMode', 'reference', 'notes']}
        filters={[
          { id: 'mode', label: 'Payment Mode', options: PAYMENT_MODES.map((m) => m.value) },
          {
            id: 'paymentFor',
            label: 'Paying For',
            options: PAYMENT_FOR_OPTIONS,
          },
        ]}
        sorts={[
          {
            value: 'newest',
            label: 'Sort: Newest first',
            compare: (a, b) =>
              String(b.createdAt || b.updatedAt || '').localeCompare(
                String(a.createdAt || a.updatedAt || ''),
              ),
          },
          {
            value: 'number',
            label: 'Sort: Payment #',
            compare: (a, b) => String(a.docNumber || '').localeCompare(String(b.docNumber || '')),
          },
          {
            value: 'date',
            label: 'Sort: Payment date',
            compare: (a, b) =>
              String(b.paymentDate || '').localeCompare(String(a.paymentDate || '')),
          },
          {
            value: 'amount',
            label: 'Sort: Highest amount',
            compare: (a, b) => b.__paid - a.__paid,
          },
        ]}
        stats={[
          {
            label: 'Total Payments',
            value: String(records.length),
            hint: `${formatMoney(totalPaid, 'INR')} paid`,
            tone: 'cyan',
            icon: <FileTextIcon size={17} />,
          },
          {
            label: 'Settled Against Bills',
            value: formatMoney(totalSettled, 'INR'),
            hint: `${settledBills.size} ${settledBills.size === 1 ? 'bill' : 'bills'} settled`,
            tone: 'green',
            icon: <BanknoteIcon size={17} />,
          },
          {
            label: 'Advances & Credits',
            value: formatMoney(totalAdvance, 'INR'),
            hint: 'Available to adjust',
            tone: 'amber',
            icon: <WalletIcon size={17} />,
          },
          {
            label: 'Average Payment',
            value: formatMoney(records.length ? totalPaid / records.length : 0, 'INR'),
            hint: 'Per payment record',
            tone: 'blue',
            icon: <CreditCardIcon size={17} />,
          },
        ]}
        columns={[
          {
            key: 'docNumber',
            label: 'Payment #',
            render: (row) => (
              <div className="pur-cell-stack">
                <span className="pur-doc-no">{row.docNumber}</span>
                <small>
                  {row.paymentFor || 'Bills'} · {row.reference || 'No reference'}
                </small>
              </div>
            ),
          },
          {
            key: 'paymentDate',
            label: 'Payment Date',
            render: (row) => formatDateDisplay(row.paymentDate),
          },
          {
            key: 'vendor',
            label: 'Vendor',
            render: (row) => <span className="pur-cell-clip">{row.vendor || '—'}</span>,
          },
          {
            key: 'paymentMode',
            label: 'Payment Mode',
            render: (row) => row.paymentMode || '—',
          },
          {
            key: 'paid',
            label: 'Amount Paid',
            align: 'right',
            render: (row) => (
              <span className="pur-money">{formatMoney(row.__paid, 'INR')}</span>
            ),
          },
          {
            key: 'settled',
            label: 'Settled',
            align: 'right',
            render: (row) => formatMoney(row.__settled, 'INR'),
          },
          {
            key: 'advance',
            label: 'Advance / Credit',
            align: 'right',
            render: (row) => formatMoney(row.__advance, 'INR'),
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
        tableTitle="All Purchase Payments"
        emptyTitle="No purchase payments yet"
        emptyText="Record your first supplier payment and allocate it against open bills or advances."
      />
    )
  }

  return (
    <div className="set-page pur-view">
      <PurchaseHeader
        title="Purchase Payment"
        subtitle="Record money paid to a supplier and allocate it to bills, open balance or advance."
        docNumber={draft.docNumber}
        status={draft.status || 'Completed'}
        records={records}
        currentId={currentId}
        onOpen={openRecord}
        onDelete={removeRecord}
        recordLabel="Payment"
        onBack={() => setMode('list')}
        tutorialSteps={TUTORIAL_STEPS}
        actions={
          <button
            type="button"
            className="set-btn is-primary"
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Payment'}
          </button>
        }
      />

      <Card
        title="Payment Information"
        subtitle="Payment details, vendor, mode and supporting documents."
      >
        <div className="pur-payment-for-row">
          <PField label="Paying for">
            <Segmented
              value={draft.paymentFor}
              onChange={choosePaymentFor}
              options={PAYMENT_FOR_OPTIONS}
              className="pur-payment-for"
            />
          </PField>
        </div>

        <div className="set-grid set-grid-3">
          <PField label="Payment Number">
            <TextInput
              value={draft.docNumber}
              readOnly
              aria-label="Payment Number"
              className="pur-readonly-input"
            />
          </PField>
          <PField label="Payment Date" required error={errors.paymentDate}>
            <DateInput
              value={draft.paymentDate}
              onChange={(event) => setField('paymentDate', event.target.value)}
              aria-label="Payment Date"
            />
          </PField>
          <PField label="Vendor" required error={errors.vendor}>
            <SearchSelect
              value={draft.vendor}
              onChange={chooseVendor}
              options={vendorOptions}
              placeholder="Search vendor..."
              ariaLabel="Vendor"
            />
          </PField>
          <PField label="Reference">
            <TextInput
              value={draft.reference}
              onChange={(event) => setField('reference', event.target.value)}
              placeholder="e.g. UTR / cheque / bill ref"
              aria-label="Reference"
            />
          </PField>
          <PField label="Notes">
            <TextInput
              value={draft.notes}
              onChange={(event) => setField('notes', event.target.value)}
              placeholder="Add payment notes"
              aria-label="Notes"
            />
          </PField>
          <PField label="Supporting documents">
            <FileDropzone
              files={draft.attachments}
              onChange={(files) => setField('attachments', files)}
              multiple
              variant="button"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt"
              ariaLabel="Supporting documents"
            />
          </PField>
        </div>

        <div className="pur-payment-mode-field">
          <PField label="Payment Mode" required error={errors.paymentMode}>
            <RadioCards
              name="payment-mode"
              value={draft.paymentMode}
              onChange={(value) => setField('paymentMode', value)}
              cols={3}
              className="pur-mode-cards"
              options={PAYMENT_MODES.map((option) => ({
                value: option.value,
                label: option.label,
                hint: option.hint,
                icon: MODE_ICONS[option.value] || <WalletIcon size={18} />,
              }))}
            />
          </PField>
        </div>
      </Card>

      <Card
        title="Allocation & Open Bills"
        subtitle={
          draft.paymentFor === 'Advance'
            ? 'Advance payments are not allocated to bills yet.'
            : 'Enter the amount paid and allocate it to the vendor open bills.'
        }
        pad={false}
      >
        <div className="pur-alloc-top">
          <PField label="Amount Paid" required error={errors.amountPaid} className="pur-alloc-amount">
            <TextInput
              type="number"
              min="0"
              step="any"
              value={draft.amountPaid}
              onChange={(event) => setAmountPaid(event.target.value)}
              placeholder="0.00"
              aria-label="Amount Paid"
            />
          </PField>
          <div className="pur-alloc-metric">
            <span>Settled</span>
            <strong>{formatMoney(settledTotal, 'INR')}</strong>
            <small>
              {draft.paymentFor === 'Advance'
                ? 'Advance payment'
                : settledTotal > 0
                  ? 'Allocated to bills'
                  : 'Not allocated yet'}
            </small>
          </div>
          <div className="pur-alloc-metric">
            <span>{draft.paymentFor === 'Advance' ? 'Advance' : 'Unallocated / Advance'}</span>
            <strong>{formatMoney(advanceOrUnallocated, 'INR')}</strong>
            <small>{draft.paymentFor === 'Advance' ? 'Saved as vendor advance' : 'Available credit'}</small>
          </div>
        </div>

        {errors.allocations && (
          <p className="set-hint is-error pur-alloc-error">{errors.allocations}</p>
        )}

        {draft.paymentFor === 'Advance' ? (
          <div className="pur-alloc-note">
            <InfoBanner tone="info" title="Advance payment">
              <p>
                This amount will be recorded as an advance to the vendor. It can be adjusted
                against future bills from the Vendor Advances report.
              </p>
            </InfoBanner>
          </div>
        ) : !draft.vendor ? (
          <div className="pur-alloc-note">
            <InfoBanner tone="info" title="Select a vendor">
              <p>Choose a vendor to see their open bills and allocate this payment.</p>
            </InfoBanner>
          </div>
        ) : displayBills.length === 0 ? (
          <div className="pur-alloc-note">
            <InfoBanner tone="info" title="No open bills">
              <p>
                This vendor has no open bills. The payment amount will be saved as an advance.
              </p>
            </InfoBanner>
          </div>
        ) : (
          <div className="set-table-wrap pur-table-wrap">
            <table className="set-table pur-table pur-table-allocation">
              <thead>
                <tr>
                  <th>Bill</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th className="is-right">Total</th>
                  <th className="is-right">Due</th>
                  <th className="is-right">Settle</th>
                </tr>
              </thead>
              <tbody>
                {displayBills.map(({ bill, summary }) => {
                  const billCurrency = bill.currency || 'INR'
                  const number = billDisplayNumber(bill)
                  return (
                    <tr key={bill.id}>
                      <td>
                        <div className="pur-cell-stack">
                          <span className="pur-doc-no">{number}</span>
                          <small>{bill.reference || bill.vendor || 'Supplier bill'}</small>
                        </div>
                      </td>
                      <td>{formatDateDisplay(bill.dueDate)}</td>
                      <td>
                        <span
                          className={`set-badge is-${STATUS_TONES[summary.status] || 'neutral'}`}
                        >
                          {summary.status}
                        </span>
                      </td>
                      <td className="is-right">
                        <span className="pur-money">{formatMoney(summary.total, billCurrency)}</span>
                      </td>
                      <td className="is-right">
                        <span className="pur-money">{formatMoney(summary.due, billCurrency)}</span>
                      </td>
                      <td className="pur-settle-cell">
                        <TextInput
                          type="number"
                          min="0"
                          max={summary.due}
                          step="any"
                          value={
                            allocationMap[String(bill.id)] === undefined
                              ? ''
                              : allocationMap[String(bill.id)]
                          }
                          onChange={(event) =>
                            updateSettle(bill, summary.due, event.target.value)
                          }
                          readOnly={draft.paymentFor !== 'Bills'}
                          disabled={draft.paymentFor !== 'Bills'}
                          placeholder="0.00"
                          aria-label={`Settle ${number}`}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
