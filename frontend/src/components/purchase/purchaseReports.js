import {
  billDisplayNumber,
  billSummary,
  billTotals,
  calcBillLine,
  calcPoLine,
  formatQty,
  num,
  paymentAdvanceAmount,
  paymentSettled,
  poTotals,
  round2,
  todayIso,
} from './purchaseData.js'

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export const PURCHASE_PERIOD_OPTIONS = [
  'This Month',
  'Last Month',
  'Last 3 Months',
  'Last 6 Months',
  'This Year',
  'All Time',
]

function normalizeName(value) {
  return String(value || '').trim().toLowerCase()
}

export function monthKeyOf(iso) {
  const text = String(iso || '').trim()
  if (!text) return ''
  return text.slice(0, 7)
}

export function lastSixMonths(today = todayIso()) {
  const base = new Date(`${String(today).slice(0, 10)}T00:00:00`)
  const valid = Number.isNaN(base.getTime()) ? new Date() : base
  const months = []
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(valid.getFullYear(), valid.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    months.push({
      key: `${year}-${month}`,
      label: `${date.toLocaleString('en-US', { month: 'short' })} ${String(year).slice(2)}`,
    })
  }
  return months
}

function isoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function periodRange(period, today = todayIso()) {
  const base = new Date(`${String(today).slice(0, 10)}T00:00:00`)
  const valid = Number.isNaN(base.getTime()) ? new Date() : base
  const year = valid.getFullYear()
  const month = valid.getMonth()
  let start = ''
  let end = isoDate(valid)
  switch (period) {
    case 'Last Month':
      start = isoDate(new Date(year, month - 1, 1))
      end = isoDate(new Date(year, month, 0))
      break
    case 'Last 3 Months':
      start = isoDate(new Date(year, month - 2, 1))
      break
    case 'Last 6 Months':
      start = isoDate(new Date(year, month - 5, 1))
      break
    case 'This Year':
      start = isoDate(new Date(year, 0, 1))
      break
    case 'All Time':
      start = ''
      end = ''
      break
    case 'This Month':
    default:
      start = isoDate(new Date(year, month, 1))
      break
  }
  return { start, end }
}

function inDateRange(date, start, end) {
  const value = String(date || '').trim()
  if (!value) return !start && !end
  if (start && value < start) return false
  if (end && value > end) return false
  return true
}

function billDate(bill) {
  return bill?.invoiceDate || String(bill?.createdAt || '').slice(0, 10)
}

function poDate(po) {
  return po?.orderDate || String(po?.createdAt || '').slice(0, 10)
}

function buildCategoryLookup(catalog = []) {
  const byId = new Map()
  const byName = new Map()
  for (const product of catalog || []) {
    const category = product?.category || 'Other'
    if (product?.id) byId.set(String(product.id), category)
    if (product?.name) byName.set(normalizeName(product.name), category)
  }
  return (itemId, itemName) => {
    if (itemId && byId.has(String(itemId))) return byId.get(String(itemId))
    const key = normalizeName(itemName)
    if (key && byName.has(key)) return byName.get(key)
    return 'Other'
  }
}

function lineCategory(categoryFor, line) {
  const fromCatalog = categoryFor(line?.itemId, line?.item || line?.product)
  if (fromCatalog && fromCatalog !== 'Other') return fromCatalog
  const own = String(line?.category || '').trim()
  return own || fromCatalog || 'Other'
}

function confirmedBills(bills = [], payments = [], today = todayIso()) {
  const rows = []
  for (const bill of bills || []) {
    const summary = billSummary(bill, payments, today)
    if (summary.status === 'Draft') continue
    rows.push({ bill, summary })
  }
  return rows
}

function statusBucket(status) {
  if (status === 'Paid') return 'Paid'
  if (status === 'Partial') return 'Partially paid'
  return 'Unpaid'
}

function aggregateProducts(rows, categoryFor) {
  const map = new Map()
  for (const { bill } of rows) {
    const date = billDate(bill)
    const totals = billTotals(bill)
    ;(bill.items || []).forEach((line, index) => {
      const calc = totals.lines[index] || calcBillLine(line)
      const name = String(line.item || '').trim() || 'Unnamed item'
      const key = `name:${normalizeName(name)}`
      const existing = map.get(key) || {
        key,
        item: name,
        itemId: line.itemId || '',
        category: lineCategory(categoryFor, line),
        qty: 0,
        taxable: 0,
        tax: 0,
        total: 0,
        bills: new Set(),
        lastDate: '',
      }
      existing.qty += calc.qty
      existing.taxable += calc.base
      existing.tax += calc.tax
      existing.total += calc.total
      if (bill.id) existing.bills.add(String(bill.id))
      if (date && date > existing.lastDate) existing.lastDate = date
      map.set(key, existing)
    })
  }
  return [...map.values()]
    .map((row) => ({
      ...row,
      qty: round2(row.qty),
      taxable: round2(row.taxable),
      tax: round2(row.tax),
      total: round2(row.total),
      billsCount: row.bills.size,
      avgPrice: row.qty > 0 ? round2(row.taxable / row.qty) : 0,
      bills: undefined,
    }))
    .sort((a, b) => b.total - a.total)
}

function buildMonthlyTrend(rows, getDate, getAmount, today) {
  const buckets = lastSixMonths(today).map((month) => ({
    ...month,
    total: 0,
    count: 0,
  }))
  const byKey = Object.fromEntries(buckets.map((bucket) => [bucket.key, bucket]))
  for (const row of rows) {
    const key = monthKeyOf(getDate(row))
    const bucket = byKey[key]
    if (!bucket) continue
    bucket.total = round2(bucket.total + num(getAmount(row)))
    bucket.count += 1
  }
  return buckets
}

/* ------------------------------------------------------------------ */
/* Expense line builders                                               */
/* ------------------------------------------------------------------ */

function allocateLineAmounts(lines, { totals, discountAmount, chargesAmount, roundOffAmount }) {
  const baseTotal = lines.reduce((sum, line) => sum + line.base, 0)
  const rawTaxTotal = lines.reduce((sum, line) => sum + line.tax, 0)
  const count = lines.length || 1
  const result = lines.map((line) => {
    const share = baseTotal > 0 ? line.base / baseTotal : 1 / count
    const amount = round2(
      line.base -
        num(discountAmount) * share +
        (num(chargesAmount) + num(roundOffAmount)) * share,
    )
    const tax =
      rawTaxTotal > 0
        ? round2(num(totals?.taxTotal) * (line.tax / rawTaxTotal))
        : round2(num(totals?.taxTotal) / count)
    return { amount, tax, total: round2(amount + tax) }
  })
  if (result.length > 0) {
    const sumTotal = round2(result.reduce((sum, row) => sum + row.total, 0))
    const residual = round2(num(totals?.total) - sumTotal)
    if (residual !== 0) {
      const last = result[result.length - 1]
      last.amount = round2(last.amount + residual)
      last.total = round2(last.amount + last.tax)
    }
  }
  return result
}

function billExpenseEntries(bill, categoryFor) {
  const totals = billTotals(bill)
  const vendor = String(bill?.vendor || '').trim() || 'Unassigned'
  const date = billDate(bill)
  const currency = bill?.currency || 'INR'
  const source = billDisplayNumber(bill)
  const lines = (bill?.items || []).filter(
    (line) => String(line?.item || '').trim() || num(line?.qty) > 0 || num(line?.price) > 0,
  )
  if (!lines.length) {
    if (totals.total > 0) {
      return [
        {
          id: `${bill.id || source}-amount`,
          billId: bill.id,
          vendor,
          date,
          category: 'Other',
          description: String(bill?.reference || '').trim() || 'Bill amount',
          amount: totals.total,
          tax: 0,
          total: totals.total,
          source,
          currency,
        },
      ]
    }
    return []
  }
  const calcs = lines.map((line) => calcBillLine(line))
  const amounts = allocateLineAmounts(calcs, {
    totals,
    discountAmount: totals.discount,
    chargesAmount: totals.charges,
    roundOffAmount: totals.roundOff,
  })
  return lines.map((line, index) => ({
    id: `${bill.id || source}-line-${index}`,
    billId: bill.id,
    vendor,
    date,
    category: lineCategory(categoryFor, line),
    description: String(line.item || '').trim() || 'Unnamed item',
    amount: amounts[index].amount,
    tax: amounts[index].tax,
    total: amounts[index].total,
    source,
    currency,
  }))
}

function poExpenseEntries(po, categoryFor) {
  if (!po || !po.status || po.status === 'Draft') return []
  const totals = poTotals(po)
  const vendor = String(po?.vendor || '').trim() || 'Unassigned'
  const date = poDate(po)
  const currency = po?.currency || 'INR'
  const source = po?.docNumber || '—'
  const employee = String(po?.salesperson || po?.employee || '').trim()
  const lines = (po?.items || []).filter(
    (line) => String(line?.item || '').trim() || num(line?.qty) > 0 || num(line?.price) > 0,
  )
  if (!lines.length) {
    if (totals.total > 0) {
      return [
        {
          id: `${po.id || source}-amount`,
          poId: po.id,
          vendor,
          employee,
          date,
          category: 'Other',
          description: String(po?.reference || '').trim() || 'Purchase order amount',
          amount: totals.total,
          tax: 0,
          total: totals.total,
          source,
          sourceType: 'Purchase Order',
          currency,
        },
      ]
    }
    return []
  }
  const calcs = lines.map((line) => calcPoLine(line))
  const amounts = allocateLineAmounts(
    calcs.map((line) => ({ base: line.net, tax: line.tax })),
    {
      totals,
      discountAmount: totals.orderDiscount,
      chargesAmount: totals.chargesTotal,
      roundOffAmount: 0,
    },
  )
  return lines.map((line, index) => ({
    id: `${po.id || source}-line-${index}`,
    poId: po.id,
    vendor,
    employee,
    date,
    category: lineCategory(categoryFor, line),
    description: String(line.item || '').trim() || 'Unnamed item',
    amount: amounts[index].amount,
    tax: amounts[index].tax,
    total: amounts[index].total,
    source,
    sourceType: 'Purchase Order',
    currency,
  }))
}

function sumEntries(entries, key) {
  return round2(entries.reduce((sum, entry) => sum + num(entry[key]), 0))
}

/* ------------------------------------------------------------------ */
/* M. Purchase Report                                                  */
/* ------------------------------------------------------------------ */

export function buildPurchaseReport({
  bills = [],
  payments = [],
  catalog = [],
  today = todayIso(),
  period = 'This Month',
  filters = {},
}) {
  const categoryFor = buildCategoryLookup(catalog)
  const allConfirmed = confirmedBills(bills, payments, today)
  const allVendors = [
    ...new Set(
      allConfirmed
        .map(({ bill }) => String(bill.vendor || '').trim())
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b))

  const statusFilter = filters.status || ''
  const vendorFilter = filters.vendor || ''
  const nonPeriodRows = allConfirmed.filter(({ bill, summary }) => {
    if (statusFilter && statusBucket(summary.status) !== statusFilter) return false
    if (vendorFilter && String(bill.vendor || '').trim() !== vendorFilter) return false
    return true
  })

  const range = periodRange(period, today)
  const rows = nonPeriodRows.filter(({ bill }) =>
    inDateRange(billDate(bill), range.start, range.end),
  )

  const totalPurchases = round2(rows.reduce((sum, row) => sum + row.summary.total, 0))
  const totalPaid = round2(rows.reduce((sum, row) => sum + row.summary.paid, 0))
  const totalDue = round2(rows.reduce((sum, row) => sum + row.summary.due, 0))
  const totalSubtotal = round2(
    rows.reduce((sum, row) => sum + billTotals(row.bill).subtotal, 0),
  )
  const totalTax = round2(rows.reduce((sum, row) => sum + billTotals(row.bill).taxTotal, 0))
  const vendors = new Set(rows.map((row) => String(row.bill.vendor || '').trim()).filter(Boolean))

  const monthlyTrend = buildMonthlyTrend(
    nonPeriodRows,
    (row) => billDate(row.bill),
    (row) => row.summary.total,
    today,
  )

  const statusMap = new Map(
    ['Paid', 'Partially paid', 'Unpaid'].map((status) => [
      status,
      { status, count: 0, total: 0, due: 0 },
    ]),
  )
  for (const { summary } of rows) {
    const bucket = statusBucket(summary.status)
    const entry = statusMap.get(bucket) || { status: bucket, count: 0, total: 0, due: 0 }
    entry.count += 1
    entry.total = round2(entry.total + summary.total)
    entry.due = round2(entry.due + summary.due)
    statusMap.set(bucket, entry)
  }
  const paymentStatus = [...statusMap.values()]

  const vendorMap = new Map()
  for (const { bill, summary } of rows) {
    const vendor = String(bill.vendor || '').trim() || 'Unassigned'
    const existing = vendorMap.get(vendor) || {
      vendor,
      count: 0,
      total: 0,
      due: 0,
      lastDate: '',
    }
    existing.count += 1
    existing.total = round2(existing.total + summary.total)
    existing.due = round2(existing.due + summary.due)
    const date = billDate(bill)
    if (date && date > existing.lastDate) existing.lastDate = date
    vendorMap.set(vendor, existing)
  }
  const topVendors = [...vendorMap.values()].sort((a, b) => b.total - a.total).slice(0, 10)

  const products = aggregateProducts(rows, categoryFor)
  const topProducts = products.slice(0, 20)

  const taxMap = new Map()
  for (const { bill } of rows) {
    const totals = billTotals(bill)
    ;(bill.items || []).forEach((line, index) => {
      const calc = totals.lines[index] || calcBillLine(line)
      const rate = num(calc.taxRate)
      const existing = taxMap.get(rate) || {
        rate,
        bills: new Set(),
        taxable: 0,
        tax: 0,
        total: 0,
      }
      if (bill.id) existing.bills.add(String(bill.id))
      existing.taxable = round2(existing.taxable + calc.base)
      existing.tax = round2(existing.tax + calc.tax)
      existing.total = round2(existing.total + calc.total)
      taxMap.set(rate, existing)
    })
  }
  const taxRates = [...taxMap.values()]
    .map((row) => ({
      rate: row.rate,
      billsCount: row.bills.size,
      taxable: row.taxable,
      tax: row.tax,
      total: row.total,
    }))
    .sort((a, b) => a.rate - b.rate)

  const modeMap = new Map()
  for (const payment of payments || []) {
    const date = payment?.paymentDate || String(payment?.createdAt || '').slice(0, 10)
    if (!inDateRange(date, range.start, range.end)) continue
    if (vendorFilter && String(payment?.vendor || '').trim() !== vendorFilter) continue
    const mode = String(payment?.paymentMode || '').trim() || 'Other'
    const existing = modeMap.get(mode) || { mode, count: 0, total: 0 }
    existing.count += 1
    existing.total = round2(existing.total + Math.max(0, num(payment.amountPaid)))
    modeMap.set(mode, existing)
  }
  const paymentByMode = [...modeMap.values()].sort((a, b) => b.total - a.total)

  const registerRows = [...rows]
    .map(({ bill, summary }) => {
      const totals = billTotals(bill)
      return {
        id: bill.id || billDisplayNumber(bill),
        number: billDisplayNumber(bill),
        docNumber: bill.docNumber || '',
        vendor: String(bill.vendor || '').trim() || 'Unassigned',
        invoiceDate: billDate(bill),
        dueDate: bill?.dueDate || '',
        status: summary.status,
        bucket: statusBucket(summary.status),
        subtotal: totals.subtotal,
        tax: totals.taxTotal,
        total: summary.total,
        paid: summary.paid,
        due: summary.due,
        currency: bill.currency || 'INR',
        reference: bill.reference || '',
      }
    })
    .sort((a, b) => String(b.invoiceDate || '').localeCompare(String(a.invoiceDate || '')))

  const billsCount = rows.length
  return {
    kpis: {
      billsCount,
      totalPurchases,
      totalPaid,
      totalDue,
      totalSubtotal,
      totalTax,
      paidBills: paymentStatus.find((row) => row.status === 'Paid')?.count || 0,
      partiallyPaidBills: paymentStatus.find((row) => row.status === 'Partially paid')?.count || 0,
      unpaidBills: paymentStatus.find((row) => row.status === 'Unpaid')?.count || 0,
      vendorsCount: vendors.size,
      draftCount: (bills || []).filter((bill) => (bill.status || 'Draft') === 'Draft').length,
    },
    monthlyTrend,
    paymentStatus,
    topVendors,
    topProducts,
    taxRates,
    paymentByMode,
    registerRows,
    filterOptions: { vendors: allVendors },
    period: { name: period, ...range },
  }
}

/* ------------------------------------------------------------------ */
/* N. Purchase by Product                                              */
/* ------------------------------------------------------------------ */

export function buildProductReport({ bills = [], payments = [], catalog = [], today = todayIso() }) {
  const categoryFor = buildCategoryLookup(catalog)
  const rows = confirmedBills(bills, payments, today)
  const products = aggregateProducts(rows, categoryFor)
  const totalValue = round2(products.reduce((sum, row) => sum + row.total, 0))
  const totalQty = round2(products.reduce((sum, row) => sum + row.qty, 0))

  const monthly = buildMonthlyTrend(
    rows,
    (row) => billDate(row.bill),
    (row) => row.summary.total,
    today,
  )
  const monthlyProduct = monthly.map((bucket) => {
    let qty = 0
    const productSet = new Set()
    for (const { bill } of rows) {
      if (monthKeyOf(billDate(bill)) !== bucket.key) continue
      for (const line of bill.items || []) {
        qty += num(line.qty)
        const name = String(line.item || '').trim() || 'Unnamed item'
        productSet.add(line.itemId ? `id:${line.itemId}` : normalizeName(name))
      }
    }
    return { ...bucket, qty: round2(qty), products: productSet.size }
  })

  const categoryMap = new Map()
  for (const product of products) {
    const existing = categoryMap.get(product.category) || {
      category: product.category,
      qty: 0,
      total: 0,
      products: 0,
    }
    existing.qty = round2(existing.qty + product.qty)
    existing.total = round2(existing.total + product.total)
    existing.products += 1
    categoryMap.set(product.category, existing)
  }
  const byCategory = [...categoryMap.values()].sort((a, b) => b.total - a.total)

  return {
    kpis: {
      productsCount: products.length,
      totalQty,
      totalValue,
      topCategory: byCategory[0]?.category || '—',
    },
    topProducts: products.slice(0, 5),
    monthlyProduct,
    byCategory,
    productDetails: products,
  }
}

/* ------------------------------------------------------------------ */
/* O. Purchase by Vendor                                               */
/* ------------------------------------------------------------------ */

export function buildVendorReport({ bills = [], payments = [], today = todayIso() }) {
  const rows = confirmedBills(bills, payments, today)
  const map = new Map()
  for (const { bill, summary } of rows) {
    const vendor = String(bill.vendor || '').trim() || 'Unassigned'
    const existing = map.get(vendor) || {
      vendor,
      bills: 0,
      total: 0,
      paid: 0,
      due: 0,
      lastDate: '',
      items: 0,
    }
    existing.bills += 1
    existing.total = round2(existing.total + summary.total)
    existing.paid = round2(existing.paid + summary.paid)
    existing.due = round2(existing.due + summary.due)
    existing.items += (bill.items || []).length
    const date = billDate(bill)
    if (date && date > existing.lastDate) existing.lastDate = date
    map.set(vendor, existing)
  }
  const vendorDetails = [...map.values()]
    .map((row) => ({
      ...row,
      avgBill: row.bills > 0 ? round2(row.total / row.bills) : 0,
    }))
    .sort((a, b) => b.total - a.total)
  const total = round2(vendorDetails.reduce((sum, row) => sum + row.total, 0))
  const due = round2(vendorDetails.reduce((sum, row) => sum + row.due, 0))
  return {
    kpis: {
      vendorsCount: vendorDetails.length,
      total,
      paid: round2(vendorDetails.reduce((sum, row) => sum + row.paid, 0)),
      due,
    },
    vendorDetails,
  }
}

/* ------------------------------------------------------------------ */
/* P. Purchase By Branch                                               */
/* ------------------------------------------------------------------ */

function matchPoItem(po, row) {
  const items = po?.items || []
  if (row.itemId) {
    const byId = items.find((item) => String(item.itemId || '') === String(row.itemId))
    if (byId) return byId
  }
  const key = normalizeName(row.product || row.item)
  return items.find(
    (item) => normalizeName(item.item) === key || normalizeName(item.product) === key,
  )
}

export function buildBranchReport({ grns = [], purchaseOrders = [] }) {
  const poMap = new Map((purchaseOrders || []).map((po) => [String(po.id), po]))
  const map = new Map()
  let grnCount = 0
  for (const grn of grns || []) {
    if (grn.status === 'Draft' || grn.status === 'Rejected') continue
    const branch = String(grn.warehouse || '').trim() || 'Main Warehouse'
    const po = poMap.get(String(grn.purchaseOrderId || ''))
    const existing = map.get(branch) || {
      branch,
      grns: new Set(),
      qty: 0,
      value: 0,
      items: 0,
    }
    existing.grns.add(String(grn.id))
    for (const row of grn.items || []) {
      const qty = num(row.received ?? row.accepted)
      if (qty <= 0) continue
      const poItem = matchPoItem(po, row)
      const price = num(poItem?.price)
      existing.qty = round2(existing.qty + qty)
      existing.value = round2(existing.value + qty * price)
      existing.items += 1
    }
    grnCount += 1
    map.set(branch, existing)
  }
  const branchDetails = [...map.values()]
    .map((row) => ({
      branch: row.branch,
      grns: row.grns.size,
      qty: row.qty,
      value: row.value,
      items: row.items,
    }))
    .sort((a, b) => b.value - a.value)
  return {
    kpis: {
      branchesCount: branchDetails.length,
      grnCount,
      qty: round2(branchDetails.reduce((sum, row) => sum + row.qty, 0)),
      value: round2(branchDetails.reduce((sum, row) => sum + row.value, 0)),
    },
    branchDetails,
  }
}

/* ------------------------------------------------------------------ */
/* Q. Expense By Vendor                                                */
/* ------------------------------------------------------------------ */

export function buildExpenseByVendorReport({
  bills = [],
  payments = [],
  catalog = [],
  today = todayIso(),
  filters = {},
}) {
  const categoryFor = buildCategoryLookup(catalog)
  const rows = confirmedBills(bills, payments, today)
  const allEntries = rows.flatMap(({ bill }) => billExpenseEntries(bill, categoryFor))
  const categories = [...new Set(allEntries.map((entry) => entry.category))].sort((a, b) =>
    a.localeCompare(b),
  )
  const startDate = filters.startDate || ''
  const endDate = filters.endDate || ''
  const categoryFilter = filters.category || ''

  const entries = allEntries.filter((entry) => {
    if (!inDateRange(entry.date, startDate, endDate)) return false
    if (categoryFilter && entry.category !== categoryFilter) return false
    return true
  })

  const vendorNames = new Set(entries.map((entry) => entry.vendor))
  const totalAmount = sumEntries(entries, 'amount')
  const totalTax = sumEntries(entries, 'tax')
  const totalInclTax = sumEntries(entries, 'total')

  const categoryMap = new Map()
  for (const entry of entries) {
    const existing = categoryMap.get(entry.category) || {
      category: entry.category,
      count: 0,
      amount: 0,
      tax: 0,
      total: 0,
    }
    existing.count += 1
    existing.amount = round2(existing.amount + entry.amount)
    existing.tax = round2(existing.tax + entry.tax)
    existing.total = round2(existing.total + entry.total)
    categoryMap.set(entry.category, existing)
  }
  const byCategory = [...categoryMap.values()].sort((a, b) => b.total - a.total)

  const vendorMap = new Map()
  for (const entry of entries) {
    const existing = vendorMap.get(entry.vendor) || {
      vendor: entry.vendor,
      expenses: 0,
      amount: 0,
      tax: 0,
      total: 0,
      firstDate: entry.date || '',
      lastDate: entry.date || '',
    }
    existing.expenses += 1
    existing.amount = round2(existing.amount + entry.amount)
    existing.tax = round2(existing.tax + entry.tax)
    existing.total = round2(existing.total + entry.total)
    if (entry.date && (!existing.firstDate || entry.date < existing.firstDate)) {
      existing.firstDate = entry.date
    }
    if (entry.date && entry.date > existing.lastDate) existing.lastDate = entry.date
    vendorMap.set(entry.vendor, existing)
  }
  const vendorDetails = [...vendorMap.values()].sort((a, b) => b.total - a.total)

  const monthlyTrend = buildMonthlyTrend(
    entries,
    (entry) => entry.date,
    (entry) => entry.total,
    today,
  )

  return {
    kpis: {
      vendorsCount: vendorNames.size,
      totalExpenses: entries.length,
      totalAmount,
      totalTax,
      totalInclTax,
      categoriesCount: byCategory.length,
    },
    filterOptions: { categories },
    byCategory,
    monthlyTrend,
    vendorDetails,
    entries,
    isEmpty: entries.length === 0,
  }
}

/* ------------------------------------------------------------------ */
/* R. Expense by Employee                                              */
/* ------------------------------------------------------------------ */

export function buildExpenseByEmployeeReport({
  bills = [],
  payments = [],
  purchaseOrders = [],
  catalog = [],
  today = todayIso(),
  filters = {},
}) {
  const categoryFor = buildCategoryLookup(catalog)
  const confirmed = confirmedBills(bills, payments, today)
  const poById = new Map((purchaseOrders || []).map((po) => [String(po.id), po]))
  const poByDoc = new Map(
    (purchaseOrders || [])
      .filter((po) => po?.docNumber)
      .map((po) => [String(po.docNumber).toLowerCase(), po]),
  )

  const linkedPoIds = new Set()
  const allEntries = []

  for (const { bill } of confirmed) {
    let linkedPo = bill.purchaseOrderId ? poById.get(String(bill.purchaseOrderId)) : null
    if (!linkedPo && bill.purchaseOrderNumber) {
      linkedPo = poByDoc.get(String(bill.purchaseOrderNumber).toLowerCase()) || null
    }
    if (!linkedPo && bill.reference) {
      const ref = String(bill.reference).toLowerCase()
      for (const po of purchaseOrders || []) {
        if (po?.docNumber && ref.includes(String(po.docNumber).toLowerCase())) {
          linkedPo = po
          break
        }
      }
    }
    if (linkedPo?.id) linkedPoIds.add(String(linkedPo.id))
    const employee = String(
      bill.salesperson || bill.employee || bill.requestedBy || linkedPo?.salesperson || linkedPo?.employee || '',
    ).trim()
    const entries = billExpenseEntries(bill, categoryFor)
    for (const entry of entries) {
      allEntries.push({
        ...entry,
        employee,
        sourceType: 'Bill',
      })
    }
  }

  for (const po of purchaseOrders || []) {
    if (po?.id && linkedPoIds.has(String(po.id))) continue
    const entries = poExpenseEntries(po, categoryFor)
    for (const entry of entries) {
      allEntries.push(entry)
    }
  }

  const categories = [...new Set(allEntries.map((entry) => entry.category))].sort((a, b) =>
    a.localeCompare(b),
  )
  const employees = [
    ...new Set(allEntries.map((entry) => entry.employee).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b))

  const from = filters.from || ''
  const to = filters.to || ''
  const categoryFilter = filters.category || ''
  const employeeFilter = filters.employee || ''
  const descriptionHas = String(filters.description || '').trim().toLowerCase()

  const entries = allEntries.filter((entry) => {
    if (!inDateRange(entry.date, from, to)) return false
    if (categoryFilter && entry.category !== categoryFilter) return false
    if (employeeFilter) {
      if (employeeFilter === '__unlinked__') {
        if (entry.employee) return false
      } else if (entry.employee !== employeeFilter) {
        return false
      }
    }
    if (descriptionHas && !String(entry.description || '').toLowerCase().includes(descriptionHas)) {
      return false
    }
    return true
  })

  const totalSpent = sumEntries(entries, 'total')
  const totalAmount = sumEntries(entries, 'amount')
  const totalTax = sumEntries(entries, 'tax')
  const linkedEntries = entries.filter((entry) => entry.employee)
  const unlinkedEntries = entries.filter((entry) => !entry.employee)
  const linkedEmployees = new Set(linkedEntries.map((entry) => entry.employee))

  const employeeMap = new Map()
  for (const entry of entries) {
    const key = entry.employee || 'Not linked to employee'
    const existing = employeeMap.get(key) || {
      id: key,
      employee: key,
      linked: Boolean(entry.employee),
      expenses: 0,
      amount: 0,
      tax: 0,
      total: 0,
      firstDate: entry.date || '',
      lastDate: entry.date || '',
    }
    existing.expenses += 1
    existing.amount = round2(existing.amount + entry.amount)
    existing.tax = round2(existing.tax + entry.tax)
    existing.total = round2(existing.total + entry.total)
    if (entry.date && (!existing.firstDate || entry.date < existing.firstDate)) {
      existing.firstDate = entry.date
    }
    if (entry.date && entry.date > existing.lastDate) existing.lastDate = entry.date
    employeeMap.set(key, existing)
  }
  const employeeDetails = [...employeeMap.values()].sort((a, b) => {
    if (a.linked !== b.linked) return a.linked ? -1 : 1
    return b.total - a.total
  })

  const categoryMap = new Map()
  for (const entry of entries) {
    const existing = categoryMap.get(entry.category) || {
      category: entry.category,
      count: 0,
      amount: 0,
      tax: 0,
      total: 0,
    }
    existing.count += 1
    existing.amount = round2(existing.amount + entry.amount)
    existing.tax = round2(existing.tax + entry.tax)
    existing.total = round2(existing.total + entry.total)
    categoryMap.set(entry.category, existing)
  }
  const byCategory = [...categoryMap.values()].sort((a, b) => b.total - a.total)

  return {
    kpis: {
      totalSpent,
      totalAmount,
      totalTax,
      expensesCount: entries.length,
      employeesCount: linkedEmployees.size,
      notLinkedAmount: sumEntries(unlinkedEntries, 'total'),
      notLinkedCount: unlinkedEntries.length,
    },
    filterOptions: { categories, employees },
    employeeDetails,
    byCategory,
    entries,
    isEmpty: entries.length === 0,
  }
}

/* ------------------------------------------------------------------ */
/* S. Vendor Outstanding                                               */
/* ------------------------------------------------------------------ */

export function buildVendorOutstandingReport({ bills = [], payments = [], today = todayIso() }) {
  const vendorMap = new Map()
  const billDetails = []
  for (const bill of bills || []) {
    const summary = billSummary(bill, payments, today)
    if (summary.status === 'Draft') continue
    if (summary.due <= 0.004) continue
    const vendor = String(bill.vendor || '').trim() || 'Unassigned'
    const overdue = Boolean(bill.dueDate && bill.dueDate < today && summary.due > 0.004)
    const existing = vendorMap.get(vendor) || {
      vendor,
      bills: 0,
      total: 0,
      paid: 0,
      due: 0,
      overdue: 0,
      oldestDue: '',
    }
    existing.bills += 1
    existing.total = round2(existing.total + summary.total)
    existing.paid = round2(existing.paid + summary.paid)
    existing.due = round2(existing.due + summary.due)
    if (overdue) existing.overdue = round2(existing.overdue + summary.due)
    if (bill.dueDate && (!existing.oldestDue || bill.dueDate < existing.oldestDue)) {
      existing.oldestDue = bill.dueDate
    }
    vendorMap.set(vendor, existing)
    billDetails.push({
      id: bill.id,
      number: billDisplayNumber(bill),
      vendor,
      invoiceDate: bill.invoiceDate || '',
      dueDate: bill.dueDate || '',
      total: summary.total,
      paid: summary.paid,
      due: summary.due,
      status: summary.status,
      currency: bill.currency || 'INR',
    })
  }
  const vendorDetails = [...vendorMap.values()].sort((a, b) => b.due - a.due)
  const isOverdueRow = (row) =>
    Boolean(row.dueDate && row.dueDate < today && row.due > 0.004)
  billDetails.sort((a, b) => {
    const overdueDiff = (isOverdueRow(b) ? 1 : 0) - (isOverdueRow(a) ? 1 : 0)
    if (overdueDiff) return overdueDiff
    return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'))
  })
  return {
    kpis: {
      totalOutstanding: round2(vendorDetails.reduce((sum, row) => sum + row.due, 0)),
      overdueAmount: round2(vendorDetails.reduce((sum, row) => sum + row.overdue, 0)),
      vendorsCount: vendorDetails.length,
      billsCount: billDetails.length,
    },
    vendorDetails,
    billDetails,
  }
}

/* ------------------------------------------------------------------ */
/* T. Vendor Advances                                                  */
/* ------------------------------------------------------------------ */

export function buildVendorAdvancesReport({ payments = [] }) {
  const vendorMap = new Map()
  const movements = []
  for (const payment of payments || []) {
    const advance = paymentAdvanceAmount(payment)
    if (advance <= 0.004) continue
    const vendor = String(payment.vendor || '').trim() || 'Unassigned'
    const date = payment.paymentDate || String(payment.createdAt || '').slice(0, 10)
    const type = payment.paymentFor === 'Advance' ? 'Advance' : 'Unallocated'
    const existing = vendorMap.get(vendor) || {
      vendor,
      count: 0,
      total: 0,
      lastDate: '',
      advance: 0,
      unallocated: 0,
    }
    existing.count += 1
    existing.total = round2(existing.total + advance)
    if (type === 'Advance') existing.advance = round2(existing.advance + advance)
    else existing.unallocated = round2(existing.unallocated + advance)
    if (date && date > existing.lastDate) existing.lastDate = date
    vendorMap.set(vendor, existing)
    movements.push({
      id: payment.id,
      number: payment.docNumber || '—',
      date,
      vendor,
      mode: payment.paymentMode || '—',
      paymentFor: payment.paymentFor || 'Bills',
      type,
      amountPaid: round2(Math.max(0, num(payment.amountPaid))),
      settled: paymentSettled(payment),
      advance,
      reference: payment.reference || '',
    })
  }
  const byVendor = [...vendorMap.values()].sort((a, b) => b.total - a.total)
  movements.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
  const totalAdvance = round2(byVendor.reduce((sum, row) => sum + row.total, 0))
  return {
    kpis: {
      totalAdvance,
      vendorsCount: byVendor.length,
      movementsCount: movements.length,
      latestDate: movements[0]?.date || '',
    },
    byVendor,
    movements,
  }
}

/* ------------------------------------------------------------------ */
/* Shared formatting for report display                                */
/* ------------------------------------------------------------------ */

export function formatShare(value, total) {
  const pct = num(total) > 0 ? (num(value) / num(total)) * 100 : 0
  return `${round2(pct)}%`
}

export function formatQtyLabel(value) {
  return formatQty(value)
}
