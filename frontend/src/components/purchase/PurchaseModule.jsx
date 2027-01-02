import { useCallback, useEffect, useMemo, useState } from 'react'
import './purchase.css'
import { productsApi } from '../../api/products.js'
import { purchasesApi } from '../../api/purchases.js'
import ComparisonView from './ComparisonView.jsx'
import BillForm from './BillForm.jsx'
import DebitNoteForm from './DebitNoteForm.jsx'
import GrnForm from './GrnForm.jsx'
import ImportDocumentView from './ImportDocumentView.jsx'
import PaymentForm from './PaymentForm.jsx'
import PurchaseOrderForm from './PurchaseOrderForm.jsx'
import QuotationForm from './QuotationForm.jsx'
import RecurringBillsView from './RecurringBillsView.jsx'
import ReportsView from './ReportsView.jsx'
import RequisitionForm from './RequisitionForm.jsx'
import ReturnForm from './ReturnForm.jsx'
import RfqForm from './RfqForm.jsx'
import { VENDORS, WAREHOUSES, catalogFromProducts, mergeOptions } from './purchaseData.js'

export const PURCHASE_VIEWS = [
  'purchase-requisitions',
  'request-for-quotations',
  'vendor-quotations',
  'quotation-comparison',
  'purchase-orders',
  'goods-received-notes',
  'purchase-returns',
  'bills',
  'debit-notes',
  'recurring-bills',
  'purchase-payments',
  'import-document',
  // Backward-compatible aliases for earlier navigation ids
  'purchase-invoices',
  'vendor-payments',
  // Reports
  'purchase-report',
  'purchase-by-product',
  'purchase-by-vendor',
  'purchase-by-branch',
  'expense-by-vendor',
  'expense-by-employee',
  'vendor-outstanding',
  'vendor-advances',
]

const REPORT_VIEW_IDS = [
  'purchase-report',
  'purchase-by-product',
  'purchase-by-vendor',
  'purchase-by-branch',
  'expense-by-vendor',
  'expense-by-employee',
  'vendor-outstanding',
  'vendor-advances',
]

const EMPTY_PURCHASES = {
  requisitions: [],
  rfqs: [],
  quotations: [],
  purchaseOrders: [],
  grns: [],
  returns: [],
  bills: [],
  debitNotes: [],
  payments: [],
  recurringBills: [],
}

const DOC_META = {
  requisition: { group: 'requisitions' },
  rfq: { group: 'rfqs' },
  quotation: { group: 'quotations' },
  purchase_order: { group: 'purchaseOrders' },
  grn: { group: 'grns' },
  return: { group: 'returns' },
  bill: { group: 'bills' },
  debit_note: { group: 'debitNotes' },
  payment: { group: 'payments' },
  recurring_bill: { group: 'recurringBills' },
}

function normalizeViewId(viewId) {
  if (viewId === 'purchase-invoices') return 'bills'
  if (viewId === 'vendor-payments') return 'purchase-payments'
  return viewId
}

function collectVendors(purchases) {
  const extras = []
  const push = (value) => {
    if (typeof value === 'string' && value.trim()) extras.push(value.trim())
  }
  for (const bill of purchases.bills || []) push(bill.vendor)
  for (const note of purchases.debitNotes || []) push(note.vendor)
  for (const payment of purchases.payments || []) push(payment.vendor)
  for (const recurring of purchases.recurringBills || []) push(recurring.vendor)
  for (const order of purchases.purchaseOrders || []) push(order.vendor)
  for (const quote of purchases.quotations || []) push(quote.vendor)
  for (const ret of purchases.returns || []) push(ret.vendor)
  for (const rfq of purchases.rfqs || []) {
    for (const vendor of rfq.vendors || []) push(vendor)
  }
  return mergeOptions(VENDORS, extras)
}

export default function PurchaseModule({ viewId, toast, onNavigate, user, newSignal }) {
  const [purchases, setPurchases] = useState(EMPTY_PURCHASES)
  const [productData, setProductData] = useState({
    products: [],
    units: [],
    categories: [],
    warehouses: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    const load = async () => {
      const [purchaseResult, productResult] = await Promise.allSettled([
        purchasesApi.bootstrap(),
        productsApi.bootstrap(),
      ])
      if (cancelled) return
      if (purchaseResult.status === 'rejected') {
        setError(purchaseResult.reason?.message || 'Could not load purchase documents.')
        setLoading(false)
        return
      }
      const data = purchaseResult.value || {}
      setPurchases({
        requisitions: Array.isArray(data.requisitions) ? data.requisitions : [],
        rfqs: Array.isArray(data.rfqs) ? data.rfqs : [],
        quotations: Array.isArray(data.quotations) ? data.quotations : [],
        purchaseOrders: Array.isArray(data.purchaseOrders) ? data.purchaseOrders : [],
        grns: Array.isArray(data.grns) ? data.grns : [],
        returns: Array.isArray(data.returns) ? data.returns : [],
        bills: Array.isArray(data.bills) ? data.bills : [],
        debitNotes: Array.isArray(data.debitNotes) ? data.debitNotes : [],
        payments: Array.isArray(data.payments) ? data.payments : [],
        recurringBills: Array.isArray(data.recurringBills) ? data.recurringBills : [],
      })
      if (productResult.status === 'fulfilled' && productResult.value) {
        const value = productResult.value
        setProductData({
          products: Array.isArray(value.products) ? value.products : [],
          units: Array.isArray(value.units) ? value.units : [],
          categories: Array.isArray(value.categories) ? value.categories : [],
          warehouses: Array.isArray(value.warehouses) ? value.warehouses : [],
        })
      }
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const catalog = useMemo(
    () => catalogFromProducts(productData.products, productData.units, productData.categories),
    [productData],
  )

  const warehouseOptions = useMemo(
    () =>
      mergeOptions(
        WAREHOUSES,
        productData.warehouses.map((warehouse) => warehouse?.name).filter(Boolean),
      ),
    [productData.warehouses],
  )

  const vendorOptions = useMemo(() => collectVendors(purchases), [purchases])

  const saveDocument = useCallback(async (type, payload, currentId) => {
    const meta = DOC_META[type]
    if (!meta) throw new Error('Unknown purchase document type.')
    const result = currentId
      ? await purchasesApi.update(type, currentId, payload)
      : await purchasesApi.create(type, payload)
    const doc = result.document
    setPurchases((prev) => {
      const list = prev[meta.group] || []
      const exists = list.some((item) => item.id === doc.id)
      const next = exists
        ? list.map((item) => (item.id === doc.id ? doc : item))
        : [doc, ...list]
      return { ...prev, [meta.group]: next }
    })
    return doc
  }, [])

  const deleteDocument = useCallback(
    async (type, id) => {
      const meta = DOC_META[type]
      if (!meta) return false
      try {
        const result = await purchasesApi.remove(type, id)
        setPurchases((prev) => {
          if (type === 'bill') {
            return {
              ...prev,
              bills: (prev.bills || []).filter((item) => item.id !== id),
              payments: (prev.payments || []).filter(
                (payment) => String(payment.recordedBillId || '') !== String(id),
              ),
            }
          }
          if (type === 'payment' && result?.updatedBill) {
            const updatedBill = result.updatedBill
            return {
              ...prev,
              payments: (prev.payments || []).filter((item) => item.id !== id),
              bills: (prev.bills || []).map((bill) =>
                bill.id === updatedBill.id ? updatedBill : bill,
              ),
            }
          }
          return {
            ...prev,
            [meta.group]: (prev[meta.group] || []).filter((item) => item.id !== id),
          }
        })
        toast?.('Deleted')
        return true
      } catch (err) {
        toast?.(err?.message || 'Could not delete the document')
        return false
      }
    },
    [toast],
  )

  if (loading) {
    return (
      <div className="set-page pur-view">
        <div className="set-card">
          <div className="set-card-body">
            <p className="pur-loading">Loading purchase module...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="set-page pur-view">
        <div className="set-card">
          <div className="set-card-body pur-error-box">
            <h3>Could not load purchase module</h3>
            <p>{error}</p>
            <button
              type="button"
              className="set-btn is-primary is-sm"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  const activeView = normalizeViewId(viewId)

  if (REPORT_VIEW_IDS.includes(activeView)) {
    return (
      <ReportsView
        viewId={activeView}
        purchases={purchases}
        catalog={catalog}
        payments={purchases.payments}
        toast={toast}
      />
    )
  }

  const formSignal = (targetView) =>
    newSignal && newSignal.view === targetView ? newSignal : null

  switch (activeView) {
    case 'purchase-requisitions':
      return (
        <RequisitionForm
          records={purchases.requisitions}
          catalog={catalog}
          user={user}
          newSignal={formSignal('purchase-requisitions')}
          onSave={(payload, id) => saveDocument('requisition', payload, id)}
          onDelete={(id) => deleteDocument('requisition', id)}
          toast={toast}
        />
      )
    case 'request-for-quotations':
      return (
        <RfqForm
          records={purchases.rfqs}
          prs={purchases.requisitions}
          catalog={catalog}
          newSignal={formSignal('request-for-quotations')}
          onSave={(payload, id) => saveDocument('rfq', payload, id)}
          onDelete={(id) => deleteDocument('rfq', id)}
          toast={toast}
        />
      )
    case 'vendor-quotations':
      return (
        <QuotationForm
          records={purchases.quotations}
          rfqs={purchases.rfqs}
          catalog={catalog}
          onSave={(payload, id) => saveDocument('quotation', payload, id)}
          onDelete={(id) => deleteDocument('quotation', id)}
          toast={toast}
        />
      )
    case 'quotation-comparison':
      return (
        <ComparisonView rfqs={purchases.rfqs} quotations={purchases.quotations} />
      )
    case 'purchase-orders':
      return (
        <PurchaseOrderForm
          records={purchases.purchaseOrders}
          vendors={vendorOptions}
          catalog={catalog}
          newSignal={formSignal('purchase-orders')}
          onSave={(payload, id) => saveDocument('purchase_order', payload, id)}
          onDelete={(id) => deleteDocument('purchase_order', id)}
          toast={toast}
        />
      )
    case 'goods-received-notes':
      return (
        <GrnForm
          records={purchases.grns}
          purchaseOrders={purchases.purchaseOrders}
          warehouses={warehouseOptions}
          newSignal={formSignal('goods-received-notes')}
          onSave={(payload, id) => saveDocument('grn', payload, id)}
          onDelete={(id) => deleteDocument('grn', id)}
          onNavigate={onNavigate}
          toast={toast}
        />
      )
    case 'purchase-returns':
      return (
        <ReturnForm
          records={purchases.returns}
          purchaseOrders={purchases.purchaseOrders}
          grns={purchases.grns}
          catalog={catalog}
          onSave={(payload, id) => saveDocument('return', payload, id)}
          onDelete={(id) => deleteDocument('return', id)}
          toast={toast}
        />
      )
    case 'bills':
      return (
        <BillForm
          records={purchases.bills}
          payments={purchases.payments}
          catalog={catalog}
          vendors={vendorOptions}
          newSignal={formSignal('bills')}
          onSave={(payload, id) => saveDocument('bill', payload, id)}
          onSavePayment={(payload, id) => saveDocument('payment', payload, id)}
          onDelete={(id) => deleteDocument('bill', id)}
          toast={toast}
        />
      )
    case 'debit-notes':
      return (
        <DebitNoteForm
          records={purchases.debitNotes}
          bills={purchases.bills}
          catalog={catalog}
          vendors={vendorOptions}
          onSave={(payload, id) => saveDocument('debit_note', payload, id)}
          onDelete={(id) => deleteDocument('debit_note', id)}
          toast={toast}
        />
      )
    case 'recurring-bills':
      return (
        <RecurringBillsView
          records={purchases.recurringBills}
          vendors={vendorOptions}
          onSave={(payload, id) => saveDocument('recurring_bill', payload, id)}
          onDelete={(id) => deleteDocument('recurring_bill', id)}
          toast={toast}
        />
      )
    case 'purchase-payments':
      return (
        <PaymentForm
          records={purchases.payments}
          bills={purchases.bills}
          vendors={vendorOptions}
          onSave={(payload, id) => saveDocument('payment', payload, id)}
          onDelete={(id) => deleteDocument('payment', id)}
          toast={toast}
        />
      )
    case 'import-document':
      return (
        <ImportDocumentView
          catalog={catalog}
          onSaveBill={(payload) => saveDocument('bill', payload, null)}
          onNavigate={onNavigate}
          toast={toast}
        />
      )
    default:
      return null
  }
}
