/* ------------------------------------------------------------------ */
/* Lightweight client-side report export helpers (CSV, XLSX, print)    */
/* ------------------------------------------------------------------ */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function xmlEscape(value) {
  let out = ''
  for (const ch of String(value ?? '')) {
    const code = ch.codePointAt(0)
    if (code < 0x20 && ![0x09, 0x0a, 0x0d].includes(code)) continue
    if (ch === '&') out += '&amp;'
    else if (ch === '<') out += '&lt;'
    else if (ch === '>') out += '&gt;'
    else if (ch === '"') out += '&quot;'
    else if (ch === "'") out += '&apos;'
    else out += ch
  }
  return out
}

function downloadBlob(blob, filename) {
  if (typeof document === 'undefined') return
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  window.setTimeout(() => {
    link.remove()
    URL.revokeObjectURL(url)
  }, 2000)
}

function safeFilename(name) {
  return String(name || 'report')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
}

/* ------------------------------ CSV ------------------------------- */

function csvCell(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  const text = String(value ?? '')
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export function exportCsv(filename, rows) {
  const body = rows.map((row) => (row || []).map(csvCell).join(',')).join('\r\n')
  downloadBlob(
    new Blob([`\uFEFF${body}`], { type: 'text/csv;charset=utf-8' }),
    `${safeFilename(filename)}.csv`,
  )
}

/* ------------------------------ XLSX ------------------------------ */

let crcTable = null
function getCrcTable() {
  if (crcTable) return crcTable
  crcTable = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    crcTable[n] = c >>> 0
  }
  return crcTable
}

function crc32(bytes) {
  const table = getCrcTable()
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i += 1) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

const encoder = new TextEncoder()

function concatBytes(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.length
  }
  return out
}

function u16(value) {
  return new Uint8Array([value & 0xff, (value >>> 8) & 0xff])
}

function u32(value) {
  return new Uint8Array([
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff,
  ])
}

function buildZip(entries) {
  const localParts = []
  const centralParts = []
  let offset = 0

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name)
    const dataBytes =
      entry.data instanceof Uint8Array ? entry.data : encoder.encode(String(entry.data || ''))
    const crc = crc32(dataBytes)
    const localHeader = concatBytes([
      u32(0x04034b50),
      u16(20),
      u16(0x0800),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(dataBytes.length),
      u32(dataBytes.length),
      u16(nameBytes.length),
      u16(0),
      nameBytes,
    ])
    localParts.push(localHeader, dataBytes)

    const centralHeader = concatBytes([
      u32(0x02014b50),
      u16(20),
      u16(20),
      u16(0x0800),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(dataBytes.length),
      u32(dataBytes.length),
      u16(nameBytes.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
      nameBytes,
    ])
    centralParts.push(centralHeader)
    offset += localHeader.length + dataBytes.length
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0)
  const endRecord = concatBytes([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(entries.length),
    u16(entries.length),
    u32(centralSize),
    u32(offset),
    u16(0),
  ])
  return concatBytes([...localParts, ...centralParts, endRecord])
}

function columnName(index) {
  let n = index + 1
  let name = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    name = String.fromCharCode(65 + rem) + name
    n = Math.floor((n - 1) / 26)
  }
  return name
}

function sheetXml(rows) {
  const rowXml = (rows || [])
    .map((row, rowIndex) => {
      const cells = (row || [])
        .map((value, colIndex) => {
          const ref = `${columnName(colIndex)}${rowIndex + 1}`
          if (value === null || value === undefined || value === '') {
            return `<c r="${ref}"/>`
          }
          if (typeof value === 'number' && Number.isFinite(value)) {
            return `<c r="${ref}"><v>${value}</v></c>`
          }
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(
            value,
          )}</t></is></c>`
        })
        .join('')
      return `<row r="${rowIndex + 1}">${cells}</row>`
    })
    .join('')

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowXml}</sheetData></worksheet>`
}

export function exportXlsx(filename, rows, sheetName = 'Report') {
  const cleanSheet =
    String(sheetName || 'Report')
      .replace(/[\\/?*[\]:]/g, ' ')
      .slice(0, 31) || 'Report'
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="${xmlEscape(cleanSheet)}" sheetId="1" r:id="rId1"/></sheets>
</workbook>`
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`

  const zip = buildZip([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rootRels },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: workbookRels },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml(rows) },
  ])
  downloadBlob(
    new Blob([zip], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `${safeFilename(filename)}.xlsx`,
  )
}

/* --------------------------- Structured data ---------------------- */

/**
 * Build the flat rows used by CSV and XLSX exports from the structured
 * report payload `{ meta: [[label, value]], sections: [{ heading,
 * columns, rows }] }`.
 */
export function buildExportRows({ meta = [], sections = [] } = {}) {
  const rows = []
  if (meta.length > 0) {
    rows.push(['Report details'])
    for (const entry of meta) rows.push(entry)
  }
  for (const section of sections) {
    rows.push([section.heading || ''])
    if (section.columns?.length) rows.push(section.columns)
    for (const row of section.rows || []) rows.push(row)
  }
  return rows
}

/* --------------------------- Print / PDF -------------------------- */

export function exportPdfLandscape({
  title,
  subtitle,
  meta = [],
  sections = [],
  toast,
}) {
  const metaHtml = meta.length
    ? `<table class="meta">${meta
        .map(
          (entry) =>
            `<tr><th>${escapeHtml(entry[0] ?? '')}</th><td>${escapeHtml(entry[1] ?? '')}</td></tr>`,
        )
        .join('')}</table>`
    : ''

  const sectionsHtml = sections
    .map((section) => {
      const columns = section.columns || []
      const bodyRows = section.rows || []
      const table = columns.length
        ? `<table><thead><tr>${columns
            .map((col) => `<th>${escapeHtml(col)}</th>`)
            .join('')}</tr></thead><tbody>${
            bodyRows.length
              ? bodyRows
                  .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell ?? '')}</td>`).join('')}</tr>`)
                  .join('')
              : `<tr><td colspan="${columns.length}">No data</td></tr>`
          }</tbody></table>`
        : ''
      const lines = (section.lines || [])
        .map((line) => `<p class="line">${escapeHtml(line)}</p>`)
        .join('')
      return `<section class="block"><h2>${escapeHtml(section.heading || '')}</h2>${table}${lines}</section>`
    })
    .join('')

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(
    title || 'Report',
  )}</title><style>
@page { size: A4 landscape; margin: 10mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #0f172a; font-family: Segoe UI, Arial, sans-serif; font-size: 10px; }
h1 { margin: 0 0 4px; font-size: 18px; }
p.sub { margin: 0 0 12px; color: #64748b; font-size: 11px; }
h2 { margin: 14px 0 5px; font-size: 12px; }
section.block:first-of-type h2 { margin-top: 8px; }
table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
table.meta { width: auto; min-width: 280px; margin-bottom: 10px; }
td, th { padding: 4px 7px; border: 1px solid #cbd5e1; text-align: left; vertical-align: top; }
th { background: #e2e8f0; font-weight: 700; }
table.meta th { width: 130px; }
tbody tr:nth-child(even) td { background: #f8fafc; }
p.line { margin: 3px 0; }
@media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style></head><body><h1>${escapeHtml(title || 'Report')}</h1>${
    subtitle ? `<p class="sub">${escapeHtml(subtitle)}</p>` : ''
  }${metaHtml}${sectionsHtml}<script>window.onload=function(){window.focus();window.print();};</script></body></html>`

  const win = window.open('', '_blank', 'width=1200,height=800')
  if (!win) {
    toast?.('Allow pop-ups to export the PDF, or use your browser print dialog.')
    return false
  }
  win.document.open()
  win.document.write(html)
  win.document.close()
  return true
}

export function printReport() {
  window.print()
}

export function saveReportPreset(viewId, state) {
  try {
    const key = `lb_purchase_report_preset_${viewId}`
    window.localStorage.setItem(
      key,
      JSON.stringify({ ...state, savedAt: new Date().toISOString() }),
    )
    return true
  } catch {
    return false
  }
}
