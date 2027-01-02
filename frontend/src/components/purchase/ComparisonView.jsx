import { useMemo, useState } from 'react'
import { Card, EmptyState, SelectInput } from '../settings/ui.jsx'
import { CheckIcon } from '../icons.jsx'
import {
  STATUS_TONES,
  calcQuotationLine,
  formatDateDisplay,
  formatMoney,
  formatQty,
  num,
  round2,
} from './purchaseData.js'
import { PField, PurchaseHeader } from './purchaseUi.jsx'

function quoteTotal(quote) {
  return round2(
    (quote?.items || []).reduce((sum, row) => sum + calcQuotationLine(row).total, 0),
  )
}

function normalizeName(value) {
  return String(value || '').trim().toLowerCase()
}

function findRfqItem(rfq, quoteItem) {
  const items = rfq?.items || []
  if (quoteItem.itemId) {
    const byId = items.find((row) => String(row.itemId || '') === String(quoteItem.itemId))
    if (byId) return byId
  }
  const key = normalizeName(quoteItem.item)
  return items.find((row) => normalizeName(row.item) === key)
}

const TUTORIAL_STEPS = [
  'Select a request for quotation to compare the vendor quotes received for it.',
  'Review each quote card — the lowest quote is highlighted automatically.',
  'Pick a quote to compare item prices against RFQ target prices and see savings.',
]

export default function ComparisonView({ rfqs = [], quotations = [] }) {
  const [selectedRfqId, setSelectedRfqId] = useState(() => rfqs[0]?.id || '')
  const [selectedQuoteId, setSelectedQuoteId] = useState('')

  const selectedRfq = useMemo(
    () => rfqs.find((rfq) => rfq.id === selectedRfqId) || null,
    [rfqs, selectedRfqId],
  )

  const linkedQuotes = useMemo(() => {
    if (!selectedRfq) return []
    return quotations
      .filter((quote) => String(quote.linkedRfqId || '') === String(selectedRfq.id))
      .map((quote) => ({ quote, total: quoteTotal(quote) }))
      .sort((a, b) => a.total - b.total)
  }, [quotations, selectedRfq])

  const lowestTotal = linkedQuotes.length ? linkedQuotes[0].total : 0

  const activeEntry = useMemo(() => {
    if (!linkedQuotes.length) return null
    return linkedQuotes.find((entry) => entry.quote.id === selectedQuoteId) || linkedQuotes[0]
  }, [linkedQuotes, selectedQuoteId])

  const activeQuote = activeEntry?.quote || null
  const currency = activeQuote?.currency || selectedRfq?.currency || 'INR'

  const itemRows = useMemo(() => {
    if (!activeQuote) return []
    return (activeQuote.items || []).map((row) => {
      const line = calcQuotationLine(row)
      const rfqItem = findRfqItem(selectedRfq, row)
      const hasTarget =
        rfqItem && rfqItem.targetPrice !== '' && rfqItem.targetPrice !== null && rfqItem.targetPrice !== undefined
      const targetPrice = hasTarget ? num(rfqItem.targetPrice) : 0
      const savings = hasTarget ? round2((targetPrice - line.price) * line.qty) : null
      return {
        id: row.id,
        product: row.item || '—',
        unit: row.unit || rfqItem?.unit || '—',
        qty: line.qty,
        price: line.price,
        total: line.total,
        savings,
      }
    })
  }, [activeQuote, selectedRfq])

  const grandTotal = useMemo(
    () => round2(itemRows.reduce((sum, row) => sum + row.total, 0)),
    [itemRows],
  )
  const totalSavings = useMemo(
    () =>
      round2(
        itemRows.reduce((sum, row) => (row.savings === null ? sum : sum + row.savings), 0),
      ),
    [itemRows],
  )

  const selectRfq = (id) => {
    setSelectedRfqId(id)
    setSelectedQuoteId('')
  }

  return (
    <div className="set-page pur-view">
      <PurchaseHeader
        title="Quotation Comparison"
        subtitle="Compare vendor quotations side by side against the target prices of an RFQ."
        tutorialSteps={TUTORIAL_STEPS}
        tutorialTip="Quotes must be linked to an RFQ from Vendor Quotations to appear here."
      />

      <Card title="Select RFQ to Compare" subtitle="Choose a request for quotation to see its vendor quotes.">
        <div className="set-grid set-grid-3">
          <PField label="Select RFQ to Compare" className="set-span-2">
            <SelectInput
              value={selectedRfqId}
              onChange={(event) => selectRfq(event.target.value)}
              placeholder={rfqs.length ? 'Select RFQ to compare...' : 'No RFQs available'}
              options={rfqs.map((rfq) => ({
                value: rfq.id,
                label: `${rfq.docNumber}${rfq.title ? ` — ${rfq.title}` : ''}`,
              }))}
              disabled={rfqs.length === 0}
              aria-label="Select RFQ to Compare"
            />
          </PField>
          <PField label="Quotations">
            <div className="pur-readonly-stat">
              <strong>{linkedQuotes.length}</strong>
              <span>{linkedQuotes.length === 1 ? 'vendor quote' : 'vendor quotes'}</span>
            </div>
          </PField>
        </div>
      </Card>

      <Card
        title="Vendor Quotes"
        subtitle={
          selectedRfq
            ? `Vendor quotations received for ${selectedRfq.docNumber}. Click a card to compare its items.`
            : 'Select an RFQ above to view received vendor quotations.'
        }
      >
        {!selectedRfq ? (
          <EmptyState
            title="No RFQ selected"
            text="Choose a request for quotation from the dropdown to compare vendor quotations."
          />
        ) : linkedQuotes.length === 0 ? (
          <EmptyState
            title="No vendor quotations yet"
            text={`No vendor quotations are linked to ${selectedRfq.docNumber}. Add a quotation from Vendor Quotations and link this RFQ.`}
          />
        ) : (
          <div className="pur-vendor-grid" role="list" aria-label="Vendor quotations">
            {linkedQuotes.map((entry) => {
              const { quote, total } = entry
              const isLowest = total === lowestTotal
              const isActive = activeQuote?.id === quote.id
              const deltaPct =
                !isLowest && lowestTotal > 0
                  ? Math.round(((total - lowestTotal) / lowestTotal) * 100)
                  : 0
              const status = quote.status || 'Draft'
              return (
                <button
                  key={quote.id}
                  type="button"
                  role="listitem"
                  className={`pur-vendor-card${isActive ? ' is-active' : ''}${
                    isLowest ? ' is-lowest' : ''
                  }`}
                  onClick={() => setSelectedQuoteId(quote.id)}
                  aria-pressed={isActive}
                >
                  <div className="pur-vendor-card-top">
                    <div className="pur-vendor-card-name">
                      <h3>{quote.vendor || 'Unnamed Vendor'}</h3>
                      <span className="pur-quotation-no">{quote.docNumber}</span>
                    </div>
                    {isActive && (
                      <span className="pur-vendor-check" aria-label="Selected quotation">
                        <CheckIcon size={14} />
                      </span>
                    )}
                  </div>

                  <div className="pur-vendor-badges">
                    <span className={`set-badge is-${isLowest ? 'green' : 'amber'}`}>
                      {isLowest ? 'Lowest Price' : `${deltaPct}% Higher`}
                    </span>
                    <span className={`set-badge is-${STATUS_TONES[status] || 'neutral'}`}>
                      {status}
                    </span>
                  </div>

                  <div className="pur-vendor-total">
                    <span>Total Quote</span>
                    <strong>{formatMoney(total, quote.currency || 'INR')}</strong>
                  </div>

                  <dl className="pur-vendor-meta">
                    <div>
                      <dt>Payment</dt>
                      <dd>{quote.paymentTerms || '—'}</dd>
                    </div>
                    <div>
                      <dt>Valid Until</dt>
                      <dd>{formatDateDisplay(quote.validUntil)}</dd>
                    </div>
                  </dl>
                </button>
              )
            })}
          </div>
        )}
      </Card>

      <Card
        title="Item Comparison"
        subtitle={
          activeQuote
            ? `Comparing ${activeQuote.vendor || 'vendor'} (${activeQuote.docNumber}) against RFQ target prices.`
            : 'Select a vendor quote to compare item prices.'
        }
        pad={false}
      >
        <div className="set-table-wrap pur-table-wrap">
          <table className="set-table pur-table pur-table-comparison">
            <thead>
              <tr>
                <th>Product</th>
                <th>Unit</th>
                <th className="is-right">Quantity</th>
                <th className="is-right">Vendor Quote Price</th>
                <th className="is-right">Vendor Item Total</th>
                <th className="is-right">Savings</th>
              </tr>
            </thead>
            <tbody>
              {itemRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="pur-table-empty">
                    {activeQuote
                      ? 'This quotation has no items.'
                      : 'No vendor quotation selected for comparison.'}
                  </td>
                </tr>
              ) : (
                itemRows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <span className="pur-product-name">{row.product}</span>
                    </td>
                    <td>
                      <span className="pur-unit-label">{row.unit}</span>
                    </td>
                    <td className="is-right">{formatQty(row.qty)}</td>
                    <td className="is-right">{formatMoney(row.price, currency)}</td>
                    <td className="is-right">
                      <span className="pur-money">{formatMoney(row.total, currency)}</span>
                    </td>
                    <td className="is-right">
                      {row.savings === null ? (
                        <span className="pur-dash">—</span>
                      ) : (
                        <span
                          className={`pur-savings${
                            row.savings > 0 ? ' is-positive' : row.savings < 0 ? ' is-negative' : ''
                          }`}
                        >
                          {row.savings > 0 ? '+' : ''}
                          {formatMoney(row.savings, currency)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {itemRows.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={4}>Grand Total</td>
                  <td className="is-right">
                    <span className="pur-money is-strong">{formatMoney(grandTotal, currency)}</span>
                  </td>
                  <td className="is-right">
                    <span
                      className={`pur-savings is-strong${
                        totalSavings > 0
                          ? ' is-positive'
                          : totalSavings < 0
                            ? ' is-negative'
                            : ''
                      }`}
                    >
                      {totalSavings > 0 ? '+' : ''}
                      {formatMoney(totalSavings, currency)}
                    </span>
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>
    </div>
  )
}
