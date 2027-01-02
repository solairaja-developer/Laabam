import { useState } from 'react'
import { Card, InfoBanner } from '../settings/ui.jsx'
import { DownloadIcon } from '../icons.jsx'
import {
  CURRENCIES,
  dueDateFromTerm,
  formatDateDisplay,
  formatMoney,
  num,
  todayIso,
  uid,
} from './purchaseData.js'
import { PurchaseHeader } from './purchaseUi.jsx'
import { FileDropzone } from './purchaseList.jsx'

const TUTORIAL_STEPS = [
  'Download the CSV template or prepare a supplier data file with one item per row.',
  'Drag and drop the file into the Supplier Data File dropzone to preview the rows.',
  'Click Import to create draft bills from all valid rows — fix invalid rows and retry if needed.',
]

const MAX_FILE_SIZE = 2 * 1024 * 1024

const COLUMN_SYNONYMS = {
  vendor: ['vendor', 'supplier', 'vendorname', 'suppliername'],
  invoiceDate: ['invoicedate', 'billdate', 'date'],
  dueDate: ['duedate'],
  paymentTerm: ['paymentterm', 'terms'],
  reference: ['reference', 'ref', 'invoicenumber', 'invoiceno', 'billno', 'billnumber'],
  currency: ['currency'],
  item: ['item', 'product', 'itemname', 'productname', 'description'],
  qty: ['qty', 'quantity'],
  unit: ['unit', 'uom'],
  price: ['price', 'rate', 'unitprice', 'unitcost', 'cost'],
  tax: ['tax', 'taxrate', 'gst', 'gstrate'],
  notes: ['notes', 'note'],
}

function normalizeKey(key) {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function pickField(map, field) {
  for (const synonym of COLUMN_SYNONYMS[field]) {
    if (map[synonym] !== undefined && map[synonym] !== null) return map[synonym]
  }
  return ''
}

function normalizeDate(value) {
  const text = String(value || '').trim()
  if (!text) return ''
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (match) {
    return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`
  }
  match = text.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/)
  if (match) {
    return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
  }
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return ''
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false
  const source = String(text || '').replace(/^\uFEFF/, '')
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += char
      }
    } else if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i += 1
      row.push(cell)
      if (row.some((value) => String(value).trim() !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }
  row.push(cell)
  if (row.some((value) => String(value).trim() !== '')) rows.push(row)
  return rows
}

function parseDelimited(text) {
  const table = parseCsv(text)
  if (table.length < 2) return []
  const headers = table[0].map(normalizeKey)
  return table.slice(1).map((values) => {
    const map = {}
    headers.forEach((header, index) => {
      if (header) map[header] = values[index] ?? ''
    })
    return map
  })
}

function parseJson(text) {
  const parsed = JSON.parse(text)
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.rows)
      ? parsed.rows
      : Array.isArray(parsed?.bills)
        ? parsed.bills
        : Array.isArray(parsed?.items)
          ? parsed.items
          : null
  if (!list) throw new Error('JSON file must contain an array of rows or a "rows" array.')
  return list.map((entry) => {
    const map = {}
    if (entry && typeof entry === 'object') {
      for (const [key, value] of Object.entries(entry)) map[normalizeKey(key)] = value
    }
    return map
  })
}

function toImportRow(map) {
  const vendor = String(pickField(map, 'vendor') || '').trim()
  const item = String(pickField(map, 'item') || '').trim()
  const invoiceDate = normalizeDate(pickField(map, 'invoiceDate')) || todayIso()
  const paymentTerm = String(pickField(map, 'paymentTerm') || '').trim() || 'NET 30'
  const dueDate = normalizeDate(pickField(map, 'dueDate')) || dueDateFromTerm(invoiceDate, paymentTerm)
  const currencyRaw = String(pickField(map, 'currency') || 'INR').trim().toUpperCase()
  const currency = CURRENCIES.some((option) => option.value === currencyRaw) ? currencyRaw : 'INR'
  const qtyRaw = pickField(map, 'qty')
  const qty = qtyRaw !== '' && Number.isFinite(Number(qtyRaw)) ? String(num(qtyRaw)) : '1'
  const priceRaw = pickField(map, 'price')
  const price = priceRaw !== '' && Number.isFinite(Number(priceRaw)) ? String(num(priceRaw)) : ''
  const taxRaw = pickField(map, 'tax')
  const tax = taxRaw !== '' && Number.isFinite(Number(taxRaw)) ? num(taxRaw) : 18
  const unit = String(pickField(map, 'unit') || '').trim() || 'pcs'
  const errors = []
  if (!vendor) errors.push('Vendor is required')
  if (!item) errors.push('Item is required')
  if (!(num(qty) > 0)) errors.push('Qty must be greater than 0')
  if (price === '') errors.push('Price is required')
  return {
    vendor,
    invoiceDate,
    dueDate,
    paymentTerm,
    reference: String(pickField(map, 'reference') || '').trim(),
    currency,
    item,
    qty,
    unit,
    price,
    tax,
    notes: String(pickField(map, 'notes') || '').trim(),
    errors,
  }
}

function rowToBillPayload(row, catalog, file) {
  const product = (catalog || []).find(
    (entry) => normalizeKey(entry.name) === normalizeKey(row.item),
  )
  const taxRate =
    row.tax !== '' && Number.isFinite(Number(row.tax))
      ? Number(row.tax)
      : (product?.taxRate ?? 18)
  return {
    vendor: row.vendor,
    invoiceDate: row.invoiceDate,
    dueDate: row.dueDate,
    paymentTerm: row.paymentTerm,
    reference: row.reference,
    currency: row.currency,
    reverseCharge: 'No',
    ecommerceGstin: '',
    items: [
      {
        id: uid('billl'),
        itemId: product?.id || '',
        item: product?.name || row.item,
        qty: row.qty,
        unit: row.unit,
        price: row.price,
        taxRate,
      },
    ],
    notes: row.notes || `Imported from ${file?.name || 'supplier data file'}`,
    discount: '0',
    discountType: '%',
    charges: [],
    roundOff: false,
    attachments: file
      ? [
          {
            id: uid('att'),
            name: file.name,
            size: file.size,
            type: file.type || 'application/octet-stream',
          },
        ]
      : [],
    fullyPaid: false,
    status: 'Draft',
  }
}

export default function ImportDocumentView({ catalog = [], onSaveBill, onNavigate, toast }) {
  const [fileMeta, setFileMeta] = useState(null)
  const [rows, setRows] = useState([])
  const [parsing, setParsing] = useState(false)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')
  const [importResult, setImportResult] = useState(null)

  const clearFile = () => {
    setFileMeta(null)
    setRows([])
    setError('')
  }

  const handlePicked = async (rawFiles) => {
    const file = rawFiles?.[0]
    if (!file) return
    setImportResult(null)
    setError('')
    setRows([])
    const meta = {
      id: uid('imp'),
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
    }
    setFileMeta(meta)
    if (file.size > MAX_FILE_SIZE) {
      setError('File is too large. Please upload a supplier data file up to 2 MB.')
      return
    }
    setParsing(true)
    try {
      const text = await file.text()
      const trimmed = text.trim()
      const lower = file.name.toLowerCase()
      let maps
      if (lower.endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
        maps = parseJson(trimmed)
      } else {
        maps = parseDelimited(text)
      }
      if (!maps.length) {
        throw new Error('No data rows found. Check the file has a header row and at least one data row.')
      }
      const parsedRows = maps.map(toImportRow)
      setRows(parsedRows)
      if (!parsedRows.some((row) => row.errors.length === 0)) {
        setError('No valid rows found. Ensure each row has a vendor, item, quantity and price.')
      }
    } catch (err) {
      setError(err?.message || 'Could not read this file. Use a CSV or JSON supplier data file.')
    } finally {
      setParsing(false)
    }
  }

  const validRows = rows.filter((row) => row.errors.length === 0)
  const invalidRows = rows.filter((row) => row.errors.length > 0)

  const handleImport = async () => {
    if (!validRows.length) return
    setImporting(true)
    setError('')
    let imported = 0
    let failed = 0
    try {
      for (const row of validRows) {
        try {
          await onSaveBill(rowToBillPayload(row, catalog, fileMeta), null)
          imported += 1
        } catch {
          failed += 1
        }
      }
      setImportResult({ imported, failed })
      setFileMeta(null)
      setRows([])
      if (imported > 0) {
        toast?.(
          `${imported} ${imported === 1 ? 'bill' : 'bills'} imported as draft${
            failed ? ` (${failed} failed)` : ''
          }`,
        )
      } else {
        setError('Import failed. Please try again.')
        toast?.('Could not import bills')
      }
    } finally {
      setImporting(false)
    }
  }

  const downloadTemplate = () => {
    const headers = [
      'vendor',
      'invoiceDate',
      'dueDate',
      'paymentTerm',
      'reference',
      'currency',
      'item',
      'qty',
      'unit',
      'price',
      'tax',
      'notes',
    ]
    const blob = new Blob([`${headers.join(',')}\n`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'supplier-data-template.csv'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  const displayFiles = fileMeta
    ? [{ id: fileMeta.id, name: fileMeta.name, size: fileMeta.size, type: fileMeta.type }]
    : []

  return (
    <div className="set-page pur-view pur-import-view">
      <PurchaseHeader
        title="Import a Document"
        subtitle="Import supplier bills in bulk from a CSV or JSON supplier data file."
        tutorialSteps={TUTORIAL_STEPS}
        tutorialTip="Each row in the supplier data file creates one draft bill with a single line item."
      />

      <Card
        title="Import Document"
        subtitle="Upload a supplier data file to create draft bills automatically."
      >
        <FileDropzone
          files={displayFiles}
          onChange={(files) => {
            if (!files.length) clearFile()
          }}
          onPickRaw={handlePicked}
          accept=".csv,.json,text/csv,application/json"
          title="Drag & drop supplier data file here, or click to browse"
          hint="Accepted formats: CSV or JSON · Maximum size: 2 MB"
          ariaLabel="Supplier Data File"
          icon={<DownloadIcon size={22} />}
        />

        {parsing && <p className="pur-import-status">Reading file and validating rows...</p>}

        {error && (
          <div className="pur-import-message">
            <InfoBanner tone="warn" title="Check your import file">
              <p>{error}</p>
            </InfoBanner>
          </div>
        )}

        {importResult && (
          <div className="pur-import-message">
            <InfoBanner tone="success" title="Import complete">
              <p>
                {importResult.imported} draft{' '}
                {importResult.imported === 1 ? 'bill' : 'bills'} imported successfully
                {importResult.failed ? ` · ${importResult.failed} rows failed` : ''}.
              </p>
              <div className="pur-import-actions">
                {onNavigate && (
                  <button
                    type="button"
                    className="set-btn is-primary is-sm"
                    onClick={() => onNavigate('bills')}
                  >
                    Go to Bills
                  </button>
                )}
                <button
                  type="button"
                  className="set-btn is-soft is-sm"
                  onClick={() => setImportResult(null)}
                >
                  Import Another File
                </button>
              </div>
            </InfoBanner>
          </div>
        )}

        <div className="pur-import-format">
          <div>
            <h4>Expected columns</h4>
            <p>
              <strong>Required:</strong> vendor, item, qty, price
            </p>
            <p>
              <strong>Optional:</strong> invoiceDate, dueDate, paymentTerm, reference, currency,
              unit, tax, notes
            </p>
            <p className="pur-import-hint">
              One row creates one draft bill with a single line item. Dates accept YYYY-MM-DD or
              DD/MM/YYYY. Tax is GST percentage (default 18%).
            </p>
          </div>
          <button type="button" className="set-btn is-soft is-sm" onClick={downloadTemplate}>
            <DownloadIcon size={15} /> Download CSV Template
          </button>
        </div>
      </Card>

      {rows.length > 0 && (
        <Card
          title="Preview & Import"
          subtitle={`${validRows.length} valid ${
            validRows.length === 1 ? 'row' : 'rows'
          }${invalidRows.length ? ` · ${invalidRows.length} with errors` : ''}`}
          actions={
            <div className="pur-import-preview-actions">
              <button
                type="button"
                className="set-btn is-ghost is-sm"
                onClick={clearFile}
                disabled={importing}
              >
                Clear
              </button>
              <button
                type="button"
                className="set-btn is-primary is-sm"
                onClick={handleImport}
                disabled={importing || validRows.length === 0}
              >
                {importing
                  ? 'Importing...'
                  : `Import ${validRows.length} ${validRows.length === 1 ? 'Bill' : 'Bills'}`}
              </button>
            </div>
          }
          pad={false}
        >
          <div className="set-table-wrap pur-table-wrap">
            <table className="set-table pur-table pur-import-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Vendor</th>
                  <th>Invoice Date</th>
                  <th>Due Date</th>
                  <th>Item</th>
                  <th className="is-right">Qty</th>
                  <th className="is-right">Price</th>
                  <th className="is-right">Tax</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 50).map((row, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td>{row.vendor || <span className="pur-dash">—</span>}</td>
                    <td>{formatDateDisplay(row.invoiceDate)}</td>
                    <td>{formatDateDisplay(row.dueDate)}</td>
                    <td>{row.item || <span className="pur-dash">—</span>}</td>
                    <td className="is-right">{row.qty}</td>
                    <td className="is-right">
                      {row.price === ''
                        ? '—'
                        : formatMoney(row.price, row.currency)}
                    </td>
                    <td className="is-right">{num(row.tax)}%</td>
                    <td>
                      {row.errors.length === 0 ? (
                        <span className="set-badge is-green">Valid</span>
                      ) : (
                        <span className="set-badge is-red" title={row.errors.join(', ')}>
                          {row.errors.join(' · ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 50 && (
            <p className="pur-table-note">
              Showing the first 50 of {rows.length} rows. All valid rows will be imported.
            </p>
          )}
        </Card>
      )}
    </div>
  )
}
