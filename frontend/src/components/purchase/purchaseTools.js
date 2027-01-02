import { uid } from './purchaseData.js'

/* ------------------------------------------------------------------ */
/* Lightweight CSV / TXT helpers used by AI Scan and Import Excel      */
/* ------------------------------------------------------------------ */

export function parseCsvText(text) {
  const source = String(text || '').replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        cell += ch
      }
      continue
    }
    if (ch === '"') {
      quoted = true
    } else if (ch === ',' || ch === '\t') {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i += 1
      row.push(cell.trim())
      if (row.some((value) => value !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  row.push(cell.trim())
  if (row.some((value) => value !== '')) rows.push(row)
  return rows
}

const HEADER_ALIASES = {
  item: ['item', 'product', 'description', 'particular', 'name', 'item name', 'product name'],
  qty: ['qty', 'quantity', 'received', 'ordered'],
  unit: ['unit', 'uom', 'units'],
  price: ['price', 'rate', 'unit price', 'unitprice', 'cost', 'purchase price'],
  vendor: ['vendor', 'supplier', 'preferred vendor', 'preferredvendor'],
  tax: ['tax', 'gst', 'tax %', 'taxrate', 'tax rate'],
}

function aliasIndex(headers, aliases) {
  const lookup = headers.map((header) => String(header || '').trim().toLowerCase())
  for (const alias of aliases) {
    const index = lookup.indexOf(alias)
    if (index >= 0) return index
  }
  return -1
}

export function parseItemRows(text, { priceKey = 'price' } = {}) {
  const table = parseCsvText(text)
  if (!table.length) return []
  const header = table[0]
  const idx = {
    item: aliasIndex(header, HEADER_ALIASES.item),
    qty: aliasIndex(header, HEADER_ALIASES.qty),
    unit: aliasIndex(header, HEADER_ALIASES.unit),
    price: aliasIndex(header, HEADER_ALIASES.price),
    vendor: aliasIndex(header, HEADER_ALIASES.vendor),
    tax: aliasIndex(header, HEADER_ALIASES.tax),
  }
  const hasHeader = idx.item >= 0 || idx.qty >= 0 || idx.price >= 0
  const body = hasHeader ? table.slice(1) : table
  const rows = []
  for (const cols of body) {
    const item = hasHeader
      ? String(cols[Math.max(0, idx.item)] || '').trim()
      : String(cols[0] || '').trim()
    if (!item) continue
    const qty = hasHeader && idx.qty >= 0 ? cols[idx.qty] : cols[1]
    const price = hasHeader && idx.price >= 0 ? cols[idx.price] : cols[2]
    const unit = hasHeader && idx.unit >= 0 ? cols[idx.unit] : cols[3]
    const vendor = hasHeader && idx.vendor >= 0 ? cols[idx.vendor] : ''
    const tax = hasHeader && idx.tax >= 0 ? cols[idx.tax] : ''
    rows.push({
      id: uid('imp'),
      itemId: '',
      item,
      qty: String(qty || '1').replace(/[^0-9.]/g, '') || '1',
      unit: String(unit || 'pcs').trim().toLowerCase(),
      [priceKey]: String(price || '').replace(/[^0-9.-]/g, ''),
      preferredVendor: String(vendor || '').trim(),
      tax: String(tax || '0').replace(/[^0-9.]/g, '') || '0',
    })
  }
  return rows
}

export function readItemFile(file, options = {}) {
  return new Promise((resolve, reject) => {
    const name = String(file?.name || '').toLowerCase()
    const supported = /\.(csv|txt|tsv)$/.test(name)
    if (!supported) {
      reject(new Error('Please choose a CSV or TXT file for item import.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected file.'))
    reader.onload = () => {
      try {
        resolve(parseItemRows(String(reader.result || ''), options))
      } catch (err) {
        reject(err)
      }
    }
    reader.readAsText(file)
  })
}
