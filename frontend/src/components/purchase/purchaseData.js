import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_UNITS,
  VENDORS as SEED_VENDORS,
} from '../products/data.js'

export const CURRENCIES = [
  { value: 'INR', symbol: '₹', label: '₹ INR - Indian Rupee' },
  { value: 'USD', symbol: '$', label: '$ USD - US Dollar' },
  { value: 'EUR', symbol: '€', label: '€ EUR - Euro' },
  { value: 'GBP', symbol: '£', label: '£ GBP - British Pound' },
  { value: 'AED', symbol: 'د.إ', label: 'د.إ AED - UAE Dirham' },
  { value: 'SGD', symbol: 'S$', label: 'S$ SGD - Singapore Dollar' },
  { value: 'AUD', symbol: 'A$', label: 'A$ AUD - Australian Dollar' },
  { value: 'CAD', symbol: 'C$', label: 'C$ CAD - Canadian Dollar' },
  { value: 'MYR', symbol: 'RM', label: 'RM MYR - Malaysian Ringgit' },
  { value: 'JPY', symbol: '¥', label: '¥ JPY - Japanese Yen' },
  { value: 'CNY', symbol: '¥', label: '¥ CNY - Chinese Yuan' },
  { value: 'SAR', symbol: 'SAR', label: 'SAR SAR - Saudi Riyal' },
]

export const PRIORITY_OPTIONS = ['Low', 'Normal', 'High', 'Urgent']

export const CATEGORY_OPTIONS = [
  'Raw Materials',
  'Packaging Materials',
  'Office Supplies',
  'Equipment',
  'IT & Services',
  'Maintenance',
  'Logistics',
  'Other',
]

export const INCOTERM_OPTIONS = [
  { value: 'EXW', label: 'EXW — Ex Works' },
  { value: 'FCA', label: 'FCA — Free Carrier' },
  { value: 'FOB', label: 'FOB — Free On Board' },
  { value: 'CFR', label: 'CFR — Cost & Freight' },
  { value: 'CIF', label: 'CIF — Cost, Insurance & Freight' },
  { value: 'CPT', label: 'CPT — Carriage Paid To' },
  { value: 'CIP', label: 'CIP — Carriage & Insurance Paid' },
  { value: 'DAP', label: 'DAP — Delivered At Place' },
  { value: 'DPU', label: 'DPU — Delivered At Place Unloaded' },
  { value: 'DDP', label: 'DDP — Delivered Duty Paid' },
]

export const PAYMENT_TERM_OPTIONS = [
  'Advance Payment',
  'Immediately Due',
  'COD',
  'NET 7',
  'NET 14',
  'NET 30',
  'NET 45',
  'NET 60',
  'End of Month',
]

export const DELIVERY_TERM_OPTIONS = [
  'Ex Works (EXW)',
  'Free On Board (FOB)',
  'Cost & Freight (CFR)',
  'Cost, Insurance & Freight (CIF)',
  'Delivered At Place (DAP)',
  'Delivered Duty Paid (DDP)',
]

export const DELIVERY_DAYS_OPTIONS = [
  'Ready stock',
  '3-4 working days',
  '1 week',
  '2 weeks',
  '3 weeks',
  '1 month',
]

export const VENDORS = [
  ...SEED_VENDORS.map((vendor) => vendor.name),
  'Bharat Industrial Supplies',
  'Global Maritime Traders',
  'Chennai Packaging Co',
]

export const CUSTOMERS = [
  'Walk-in Customer',
  'Sri Lakshmi Enterprises',
  'Green Valley Foods',
  'Metro Retail Pvt Ltd',
  'Chennai Traders',
  'Coimbatore Distributors',
]

export const SALESPERSONS = [
  'Admin',
  'Priya Nair',
  'Aravind Raj',
  'Senthil Kumar',
  'Karthik Vel',
]

export const WAREHOUSES = [
  'Main Warehouse',
  'Chennai Branch Store',
  'Coimbatore Godown',
  'Transit Warehouse',
]

export const PORT_OPTIONS = [
  'Chennai Port',
  'Tuticorin Port',
  'Mundra Port',
  'Nhava Sheva (JNPT)',
  'Kochi Port',
  'Kandla Port',
  'Singapore Port',
  'Dubai (Jebel Ali)',
  'Shanghai Port',
  'Rotterdam Port',
]

export const RETURN_REASON_OPTIONS = [
  'Damaged Goods',
  'Wrong Item',
  'Quality Issue',
  'Excess Quantity',
  'Expired Goods',
  'Short Supply',
  'Other',
]

export const GRN_REASON_OPTIONS = [
  'Good Condition',
  'Short Supply',
  'Damaged',
  'Expired',
  'Quality Issue',
  'Wrong Item',
  'Other',
]

export const UNIT_OPTIONS = [
  'pcs',
  'kg',
  'g',
  'ltr',
  'ml',
  'box',
  'pack',
  'doz',
  'mtr',
  'set',
  'hr',
  'sess',
]

export const PO_SAVE_OPTIONS = [
  { status: 'Draft', label: 'Save as Draft', hint: 'Save without finalizing' },
  { status: 'Pending Approval', label: 'Save as Pending Approval', hint: 'Pending approval' },
  { status: 'Ready', label: 'Save as Ready', hint: 'Finalised — can be received or billed' },
]

export const GRN_SAVE_OPTIONS = [
  { status: 'Draft', label: 'Draft', hint: 'Save without finalizing' },
  { status: 'Inspected', label: 'Inspected', hint: 'Items have been inspected' },
  { status: 'Accepted', label: 'Accepted', hint: 'All items accepted' },
  { status: 'Partial', label: 'Partial', hint: 'Partially received' },
  { status: 'Rejected', label: 'Rejected', hint: 'All items rejected' },
]

export const STATUS_TONES = {
  Draft: 'neutral',
  'Pending Approval': 'amber',
  Ready: 'green',
  Inspected: 'blue',
  Accepted: 'green',
  Partial: 'amber',
  Rejected: 'red',
  Saved: 'cyan',
  Paid: 'green',
  Unpaid: 'amber',
  Overdue: 'red',
  Completed: 'green',
  Active: 'green',
  Paused: 'neutral',
  'Due Soon': 'amber',
}

export function uid(prefix = 'ln') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function num(value) {
  if (value === '' || value === null || value === undefined) return 0
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

export function todayIso() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysIso(iso, days) {
  if (!iso) return ''
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''
  date.setDate(date.getDate() + (Number(days) || 0))
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseDeliveryDays(value) {
  const text = String(value || '').toLowerCase()
  if (!text) return null
  if (text.includes('ready')) return 0
  if (text.includes('3-4')) return 4
  if (text.includes('week')) {
    const match = text.match(/(\d+)\s*week/)
    return (match ? Number(match[1]) : 1) * 7
  }
  if (text.includes('month')) {
    const match = text.match(/(\d+)\s*month/)
    return (match ? Number(match[1]) : 1) * 30
  }
  const days = text.match(/(\d+)\s*(day|days)/)
  if (days) return Number(days[1])
  return null
}

export function formatDateDisplay(iso) {
  if (!iso) return '—'
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return String(iso)
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function currencySymbol(code) {
  return CURRENCIES.find((item) => item.value === code)?.symbol || '₹'
}

export function formatMoney(value, currency = 'INR') {
  const amount = round2(value)
  const symbol = currencySymbol(currency)
  const formatted = Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${amount < 0 ? '-' : ''}${symbol}${formatted}`
}

export function formatQty(value) {
  const n = numberOrZero(value)
  return Number.isInteger(n) ? String(n) : String(round2(n))
}

function numberOrZero(value) {
  return num(value)
}

export function nextDocNumber(prefix, records = []) {
  let max = 0
  const regex = new RegExp(`^${prefix}-(\\d+)$`, 'i')
  for (const record of records) {
    const match = String(record?.docNumber || '').match(regex)
    if (match) max = Math.max(max, Number(match[1]) || 0)
  }
  return `${prefix}-${String(max + 1).padStart(4, '0')}`
}

export function catalogFromProducts(products = [], units = [], categories = []) {
  const unitById = Object.fromEntries(units.map((u) => [u.id, u]))
  const catById = Object.fromEntries(categories.map((c) => [c.id, c]))
  const source = products.length
    ? products
    : INITIAL_PRODUCTS.map((product) => {
        const unit = INITIAL_UNITS.find((u) => u.id === product.unitId)
        const category = INITIAL_CATEGORIES.find((c) => c.id === product.categoryId)
        return {
          ...product,
          unitLabel: unit?.shortName || 'pcs',
          categoryLabel: category?.name || 'Other',
        }
      })

  return source.map((product) => {
    const unit = unitById[product.unitId]
    const category = catById[product.categoryId]
    return {
      id: String(product.id),
      name: product.name,
      unit: product.unitLabel || unit?.shortName || unit?.name || 'pcs',
      price: num(product.purchasePrice),
      taxRate: num(product.gstRate ?? 18),
      category: product.categoryLabel || category?.name || 'Other',
    }
  })
}

export function mergeOptions(base, extras = []) {
  const out = []
  const seen = new Set()
  for (const value of [...base, ...extras]) {
    const text = String(value || '').trim()
    if (!text || seen.has(text.toLowerCase())) continue
    seen.add(text.toLowerCase())
    out.push(text)
  }
  return out
}

/* ---------------- Line calculations ---------------- */

export function calcSimpleLine(line, priceKey = 'unitPrice') {
  const qty = num(line.qty)
  const price = num(line[priceKey])
  const taxPct = num(line.tax)
  const base = round2(qty * price)
  const tax = round2((base * taxPct) / 100)
  return { qty, price, taxPct, base, tax, total: round2(base + tax) }
}

export function calcQuotationLine(line) {
  const qty = num(line.qty)
  const price = num(line.unitPrice)
  const gross = round2(qty * price)
  const discPct = num(line.discPct)
  const discount = round2((gross * discPct) / 100)
  const taxable = round2(gross - discount)
  const taxPct = num(line.taxPct)
  const tax = round2((taxable * taxPct) / 100)
  return {
    qty,
    price,
    gross,
    discount,
    taxable,
    taxPct,
    tax,
    total: round2(taxable + tax),
  }
}

export function calcPoLine(line) {
  const qty = num(line.qty)
  const price = num(line.price)
  const gross = round2(qty * price)
  const discValue = num(line.discount)
  let discount = line.discountType === 'Flat' ? discValue : (gross * discValue) / 100
  discount = round2(Math.max(0, Math.min(gross, discount)))
  const net = round2(gross - discount)
  const taxRate = num(line.taxRate)
  const tax = round2((net * taxRate) / 100)
  return {
    qty,
    price,
    gross,
    discount,
    net,
    taxRate,
    tax,
    total: round2(net + tax),
  }
}

export function countItems(items = [], nameKey = 'item') {
  return items.filter((row) => {
    const name = String(row?.[nameKey] || '').trim()
    const qty = num(row?.qty ?? row?.returnQty)
    const price = num(row?.unitPrice ?? row?.price ?? row?.targetPrice)
    return Boolean(name) || (qty > 0 && price > 0)
  }).length
}

export function sumItemQty(items = [], nameKey = 'item', qtyKey = 'qty') {
  return round2(
    items.reduce((sum, row) => {
      const name = String(row?.[nameKey] || '').trim()
      const qty = num(row?.[qtyKey] ?? row?.qty ?? row?.returnQty)
      const price = num(row?.unitPrice ?? row?.price ?? row?.targetPrice)
      return Boolean(name) || (qty > 0 && price > 0) ? sum + qty : sum
    }, 0),
  )
}

/* ---------------- Draft factories ---------------- */

export function emptyMaritime() {
  return {
    vessel: '',
    voyageNo: '',
    portOfLoading: '',
    portOfDischarge: '',
    portOfDelivery: '',
    countryOfOrigin: '',
    containerNo: '',
    blNo: '',
  }
}

export function newRequisition(requestedBy = '') {
  return {
    docNumber: '',
    status: 'Draft',
    requestedBy,
    department: '',
    priority: 'Normal',
    requiredDate: '',
    purpose: '',
    showMaritime: true,
    maritime: emptyMaritime(),
    currency: 'INR',
    items: [
      {
        id: uid('prl'),
        itemId: '',
        item: '',
        preferredVendor: '',
        category: 'Raw Materials',
        qty: '1',
        unit: 'pcs',
        unitPrice: '',
        tax: '0',
      },
    ],
    notes: '',
  }
}

export function newRfq() {
  return {
    docNumber: '',
    status: 'Draft',
    title: '',
    linkedPrId: '',
    issueDate: todayIso(),
    responseDeadline: '',
    incoterm: '',
    paymentTerm: 'NET 30',
    deliveryTerm: '',
    currency: 'INR',
    showMaritime: true,
    maritime: emptyMaritime(),
    vendors: [],
    items: [
      {
        id: uid('rfql'),
        itemId: '',
        item: '',
        qty: '1',
        unit: 'pcs',
        targetPrice: '',
        tax: '0',
      },
    ],
    notes: '',
    terms: '',
  }
}

export function newQuotation() {
  return {
    docNumber: '',
    status: 'Draft',
    vendor: '',
    linkedRfqId: '',
    quotationDate: todayIso(),
    validUntil: '',
    leadTime: '',
    incoterm: 'FOB',
    paymentTerms: 'NET 30',
    currency: 'INR',
    maritime: {
      vessel: '',
      voyageNo: '',
      portOfDelivery: '',
    },
    items: [
      {
        id: uid('vql'),
        itemId: '',
        item: '',
        qty: '1',
        unit: 'pcs',
        unitPrice: '',
        taxPct: '18',
        discPct: '0',
      },
    ],
    notes: '',
  }
}

export function newPurchaseOrder() {
  return {
    docNumber: '',
    status: 'Draft',
    vendor: '',
    orderDate: todayIso(),
    deliveryDays: '',
    expectedDelivery: '',
    reference: '',
    customer: '',
    salesperson: '',
    paymentTerm: 'NET 30',
    currency: 'INR',
    deliveryTerm: '',
    hideDiscount: false,
    items: [
      {
        id: uid('pol'),
        itemId: '',
        item: '',
        qty: '1',
        unit: 'pcs',
        price: '',
        taxRate: 0,
        discount: '0',
        discountType: '%',
      },
    ],
    notes: '',
    terms: '',
    orderDiscount: '0',
    orderDiscountType: '%',
    charges: [],
  }
}

export function newGrn() {
  return {
    docNumber: '',
    status: 'Draft',
    purchaseOrderId: '',
    purchaseOrderNumber: '',
    supplier: '',
    receivedDate: todayIso(),
    deliveryNoteNo: '',
    warehouse: '',
    showShipping: true,
    shipping: {
      vessel: '',
      voyageNo: '',
      portOfReceipt: '',
      portOfDischarge: '',
      containerNo: '',
      blNo: '',
    },
    items: [],
    notes: '',
  }
}

export function newReturn() {
  return {
    docNumber: '',
    status: 'Draft',
    purchaseOrderId: '',
    vendor: '',
    grnId: '',
    returnDate: todayIso(),
    returnReason: '',
    creditNoteNo: '',
    items: [
      {
        id: uid('rtl'),
        itemId: '',
        item: '',
        returnQty: '1',
        unitPrice: '',
        reason: '',
      },
    ],
    notes: '',
  }
}

/* ---------------- Bills, Debit Notes, Payments & Recurring Bills ---------------- */

export const REVERSE_CHARGE_OPTIONS = ['No', 'Yes']

export const DEBIT_NOTE_REASONS = [
  'Damaged Goods',
  'Wrong Item',
  'Quality Issue',
  'Price Adjustment',
  'Short Supply',
  'Excess Billing',
  'Discount / Rebate',
  'Other',
]

export const BILL_SAVE_OPTIONS = [
  { value: 'record', label: 'Save & Record Payment', hint: 'Save and mark as paid' },
  { value: 'draft', label: 'Save as Draft', hint: 'Save without finalizing' },
]

export const DEBIT_NOTE_SAVE_OPTIONS = [
  { status: 'Draft', label: 'Save as Draft' },
  { status: 'Saved', label: 'Save Debit Note' },
  { status: 'Paid', label: 'Save & Record Payment' },
]

export const PAYMENT_FOR_OPTIONS = ['Bills', 'Open Balance', 'Advance']

export const PAYMENT_MODES = [
  { value: 'Cash', label: 'Cash', hint: 'Cash in hand' },
  { value: 'Bank Transfer', label: 'Bank Transfer', hint: 'NEFT / RTGS / IMPS' },
  { value: 'UPI', label: 'UPI', hint: 'UPI / QR payment' },
  { value: 'Card', label: 'Card', hint: 'Credit / debit card' },
  { value: 'Cheque', label: 'Cheque', hint: 'Cheque payment' },
  { value: 'Other', label: 'Other', hint: 'Wallet / other mode' },
]

export const RECURRING_FREQUENCY_OPTIONS = [
  'Weekly',
  'Monthly',
  'Quarterly',
  'Half Yearly',
  'Yearly',
]

export const RECURRING_STATUS_OPTIONS = ['Active', 'Paused']

export function newBill() {
  return {
    docNumber: '',
    billNumber: '',
    status: 'Draft',
    vendor: '',
    invoiceDate: todayIso(),
    dueDate: addDaysIso(todayIso(), 30),
    paymentTerm: 'NET 30',
    reference: '',
    currency: 'INR',
    reverseCharge: 'No',
    ecommerceGstin: '',
    showDiscount: false,
    setSellingPrice: false,
    items: [
      {
        id: uid('billl'),
        itemId: '',
        item: '',
        qty: '1',
        unit: 'pcs',
        price: '',
        taxRate: 0,
      },
    ],
    notes: '',
    discount: '0',
    discountType: '%',
    charges: [],
    roundOff: false,
    attachments: [],
    fullyPaid: false,
    paymentNotes: '',
    paymentAmount: '',
    paymentMode: 'Cash',
    recordedPaymentId: '',
  }
}

export function newDebitNote() {
  return {
    docNumber: '',
    debitNoteNumber: '',
    status: 'Draft',
    vendor: '',
    debitNoteDate: todayIso(),
    reference: '',
    againstInvoice: '',
    againstBillId: '',
    currency: 'INR',
    reason: '',
    reasonDescription: '',
    items: [
      {
        id: uid('dnl'),
        itemId: '',
        item: '',
        qty: '1',
        unit: 'pcs',
        price: '',
        taxRate: 18,
      },
    ],
    reverseCharge: 'No',
    ecommerceGstin: '',
    vendorNotes: '',
    attachments: [],
    fullyPaid: false,
  }
}

export function newPayment() {
  return {
    docNumber: '',
    paymentFor: 'Bills',
    paymentDate: todayIso(),
    vendor: '',
    paymentMode: '',
    reference: '',
    notes: '',
    attachments: [],
    amountPaid: '',
    allocations: [],
    advanceAmount: 0,
    recordedBillId: '',
    status: 'Completed',
  }
}

export function newRecurringBill() {
  return {
    docNumber: '',
    vendor: '',
    frequency: 'Monthly',
    nextDate: todayIso(),
    amount: '',
    status: 'Active',
    notes: '',
  }
}

export function dueDateFromTerm(iso, term) {
  if (!iso) return ''
  switch (term) {
    case 'Advance Payment':
    case 'Immediately Due':
    case 'COD':
      return iso
    case 'NET 7':
      return addDaysIso(iso, 7)
    case 'NET 14':
      return addDaysIso(iso, 14)
    case 'NET 30':
      return addDaysIso(iso, 30)
    case 'NET 45':
      return addDaysIso(iso, 45)
    case 'NET 60':
      return addDaysIso(iso, 60)
    case 'End of Month': {
      const date = new Date(`${iso}T00:00:00`)
      if (Number.isNaN(date.getTime())) return ''
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0)
      const y = end.getFullYear()
      const m = String(end.getMonth() + 1).padStart(2, '0')
      const d = String(end.getDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    }
    default:
      return ''
  }
}

export function calcBillLine(line) {
  const qty = num(line?.qty)
  const price = num(line?.price)
  const taxRate = num(line?.taxRate ?? line?.tax ?? 0)
  const base = round2(qty * price)
  const tax = round2((base * taxRate) / 100)
  return { qty, price, taxRate, base, tax, total: round2(base + tax) }
}

export function calcDebitLine(line) {
  return calcBillLine(line)
}

export function billTotals(bill) {
  const lines = (bill?.items || []).map((line) => calcBillLine(line))
  const subtotal = round2(lines.reduce((sum, line) => sum + line.base, 0))
  const rawTax = round2(lines.reduce((sum, line) => sum + line.tax, 0))
  const rawDiscount = Math.max(0, num(bill?.discount))
  let discount = bill?.discountType === 'Flat' ? rawDiscount : (subtotal * rawDiscount) / 100
  discount = round2(Math.max(0, Math.min(subtotal, discount)))
  const taxAdj = subtotal > 0 ? (rawTax * discount) / subtotal : 0
  const taxTotal = round2(Math.max(0, rawTax - taxAdj))
  const sgst = round2(taxTotal / 2)
  const cgst = round2(taxTotal - sgst)
  const charges = round2((bill?.charges || []).reduce((sum, charge) => sum + num(charge.amount), 0))
  const preRound = round2(Math.max(0, subtotal - discount) + taxTotal + charges)
  const roundOff = bill?.roundOff ? round2(Math.round(preRound) - preRound) : 0
  const total = round2(preRound + roundOff)
  return {
    lines,
    subtotal,
    discount,
    taxTotal,
    sgst,
    cgst,
    charges,
    preRound,
    roundOff,
    total,
  }
}

export function billTotalAmount(bill) {
  return billTotals(bill).total
}

export function debitNoteTotals(note) {
  const lines = (note?.items || []).map((line) => calcDebitLine(line))
  const subtotal = round2(lines.reduce((sum, line) => sum + line.base, 0))
  const taxTotal = round2(lines.reduce((sum, line) => sum + line.tax, 0))
  return { lines, subtotal, taxTotal, total: round2(subtotal + taxTotal) }
}

export function billDisplayNumber(bill) {
  const text = String(bill?.billNumber || bill?.docNumber || '').trim()
  return text || '—'
}

export function debitNoteDisplayNumber(note) {
  const text = String(note?.debitNoteNumber || note?.docNumber || '').trim()
  return text || '—'
}

export function paymentAllocatedToBill(payments = [], billId) {
  let total = 0
  for (const payment of payments || []) {
    for (const alloc of payment?.allocations || []) {
      if (String(alloc.billId) === String(billId)) total += num(alloc.amount)
    }
  }
  return round2(total)
}

export function billSummary(bill, payments = [], today = todayIso()) {
  const total = billTotalAmount(bill)
  const paidFromPayments = paymentAllocatedToBill(payments, bill?.id)
  const paid = round2(
    Math.min(total, Math.max(paidFromPayments, bill?.fullyPaid ? total : 0)),
  )
  const due = round2(Math.max(0, total - paid))
  let status
  if (total > 0 && due <= 0.004) status = 'Paid'
  else if (bill?.status === 'Draft' && paid <= 0) status = 'Draft'
  else if (paid > 0) status = 'Partial'
  else if (bill?.dueDate && bill.dueDate < today) status = 'Overdue'
  else status = 'Unpaid'
  return { total, paid, due, status, paidFromPayments }
}

export function paymentSettled(payment) {
  return round2((payment?.allocations || []).reduce((sum, alloc) => sum + num(alloc.amount), 0))
}

export function paymentAdvanceAmount(payment) {
  const paid = Math.max(0, num(payment?.amountPaid))
  if (payment?.paymentFor === 'Advance') return round2(paid)
  return round2(Math.max(0, paid - paymentSettled(payment)))
}

export function poOrderDiscount(subtotal, value, type) {
  const raw = Math.max(0, num(value))
  if (type === 'Flat') return round2(Math.min(subtotal, raw))
  return round2((subtotal * Math.min(100, raw)) / 100)
}

export function poTotals(po) {
  const lines = (po?.items || []).map((line) => calcPoLine(line))
  const subtotal = round2(lines.reduce((sum, line) => sum + line.net, 0))
  const taxTotal = round2(lines.reduce((sum, line) => sum + line.tax, 0))
  const orderDiscount = poOrderDiscount(subtotal, po?.orderDiscount, po?.orderDiscountType || '%')
  const chargesTotal = round2(
    (po?.charges || []).reduce((sum, charge) => sum + num(charge.amount), 0),
  )
  const total = round2(Math.max(0, subtotal - orderDiscount) + taxTotal + chargesTotal)
  return { lines, subtotal, taxTotal, orderDiscount, chargesTotal, total }
}

export function daysUntil(iso, today = todayIso()) {
  if (!iso) return null
  const from = new Date(`${today}T00:00:00`)
  const to = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null
  return Math.round((to.getTime() - from.getTime()) / 86400000)
}

export function recurringEffectiveStatus(record, today = todayIso()) {
  const stored = String(record?.status || 'Active')
  if (stored !== 'Active') return stored
  const days = daysUntil(record?.nextDate, today)
  if (days === null) return stored
  if (days < 0) return 'Overdue'
  if (days <= 7) return 'Due Soon'
  return 'Active'
}

export function recurringMonthlyEquivalent(record) {
  const amount = num(record?.amount)
  switch (record?.frequency) {
    case 'Weekly':
      return round2((amount * 52) / 12)
    case 'Quarterly':
      return round2(amount / 3)
    case 'Half Yearly':
      return round2(amount / 6)
    case 'Yearly':
      return round2(amount / 12)
    case 'Monthly':
    default:
      return round2(amount)
  }
}

export function formatFileSize(bytes) {
  const size = Number(bytes) || 0
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}
