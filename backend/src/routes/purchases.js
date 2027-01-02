import { Router } from 'express'
import sql from 'mssql'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

const DOC_TYPES = {
  requisition: { prefix: 'PR', key: 'requisitions' },
  rfq: { prefix: 'RFQ', key: 'rfqs' },
  quotation: { prefix: 'VQ', key: 'quotations' },
  purchase_order: { prefix: 'PO', key: 'purchaseOrders' },
  grn: { prefix: 'GRN', key: 'grns' },
  return: { prefix: 'PRN', key: 'returns' },
  bill: { prefix: 'BILL', key: 'bills' },
  debit_note: { prefix: 'DN', key: 'debitNotes' },
  payment: { prefix: 'PAY', key: 'payments' },
  recurring_bill: { prefix: 'RB', key: 'recurringBills' },
}

function parseCompanyHeader(req) {
  const raw = req.headers['x-company-id']
  if (raw === undefined || raw === null) return { provided: false, companyId: null }
  const text = String(raw).trim()
  if (!text) return { provided: false, companyId: null }
  if (!/^\d+$/.test(text)) return { error: 'Invalid company id.' }
  const parsed = Number(text)
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
    return { error: 'Invalid company id.' }
  }
  return { provided: true, companyId: parsed }
}

// Resolve + verify the active company once per request. A malformed or foreign
// company id must never silently widen the scope to every company of the user.
router.use(async (req, res, next) => {
  const parsed = parseCompanyHeader(req)
  if (parsed.error) return res.status(400).json({ message: parsed.error })

  if (parsed.provided) {
    const owned = await pool
      .request()
      .input('companyId', sql.Int, parsed.companyId)
      .input('userId', sql.Int, req.user.id)
      .query('SELECT id FROM dbo.Companies WHERE id = @companyId AND user_id = @userId')
    if (!owned.recordset.length) {
      return res.status(403).json({ message: 'Company not found or access denied.' })
    }
  }

  req.purchaseScope = { userId: req.user.id, companyId: parsed.companyId }
  return next()
})

function scopeOf(req) {
  return req.purchaseScope
}

function scopedReq(req) {
  const { userId, companyId } = scopeOf(req)
  return pool
    .request()
    .input('userId', sql.Int, userId)
    .input('companyId', sql.Int, companyId)
}

function scopeWhere(alias = '') {
  const p = alias ? `${alias}.` : ''
  return `${p}user_id = @userId AND (@companyId IS NULL OR ${p}company_id = @companyId)`
}

function parseJson(raw, fallback) {
  if (!raw) return fallback
  try {
    const value = JSON.parse(raw)
    return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback
  } catch {
    return fallback
  }
}

function toId(val) {
  const n = Number(val)
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null
}

function mapRow(row) {
  const payload = parseJson(row.payload_json, {})
  return {
    ...payload,
    id: String(row.id),
    docType: row.doc_type,
    docNumber: row.doc_number,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function readObjectBody(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ message: 'Request body must be a JSON object.' })
    return null
  }
  return body
}

function resolveStatus(rawStatus, fallback, res) {
  if (rawStatus === undefined || rawStatus === null || rawStatus === '') {
    return { status: fallback }
  }
  if (typeof rawStatus !== 'string') {
    res.status(400).json({ message: 'Status must be text.' })
    return null
  }
  const status = rawStatus.trim()
  if (!status) return { status: fallback }
  if (status.length > 40) {
    res.status(400).json({ message: 'Status must be 40 characters or fewer.' })
    return null
  }
  return { status }
}

async function nextDocNumber(req, type, transaction = null) {
  const meta = DOC_TYPES[type]
  const { userId, companyId } = scopeOf(req)
  const request = transaction ? new sql.Request(transaction) : pool.request()
  const result = await request
    .input('userId', sql.Int, userId)
    .input('companyId', sql.Int, companyId)
    .input('docType', sql.NVarChar(40), type)
    .query(
      `SELECT doc_number FROM dbo.PurchaseDocuments WITH (UPDLOCK, HOLDLOCK)
       WHERE ${scopeWhere()} AND doc_type = @docType`,
    )
  let max = 0
  for (const row of result.recordset) {
    const raw = String(row.doc_number || '')
    const match = raw.match(new RegExp(`^${meta.prefix}-(\\d+)$`, 'i'))
    if (match) max = Math.max(max, Number(match[1]) || 0)
  }
  return `${meta.prefix}-${String(max + 1).padStart(4, '0')}`
}

// GET /api/purchases/bootstrap — all purchase documents for the active company
router.get('/bootstrap', async (req, res) => {
  const rows = await scopedReq(req).query(
    `SELECT * FROM dbo.PurchaseDocuments
     WHERE ${scopeWhere()}
     ORDER BY updated_at DESC, id DESC`,
  )
  const result = {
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
  for (const row of rows.recordset) {
    const meta = DOC_TYPES[row.doc_type]
    if (!meta) continue
    result[meta.key].push(mapRow(row))
  }
  res.json(result)
})

// POST /api/purchases/:type — create a document
router.post('/:type', async (req, res) => {
  const type = String(req.params.type || '').toLowerCase()
  const meta = DOC_TYPES[type]
  if (!meta) return res.status(400).json({ message: 'Unknown purchase document type.' })

  const body = readObjectBody(req, res)
  if (!body) return undefined

  const resolved = resolveStatus(body.status, 'Draft', res)
  if (!resolved) return undefined
  const status = resolved.status

  const transaction = new sql.Transaction(pool)
  let insertedRow = null
  try {
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE)
    const docNumber = await nextDocNumber(req, type, transaction)
    const payload = {
      ...body,
      id: undefined,
      createdAt: undefined,
      updatedAt: undefined,
      docNumber,
      status,
    }
    const { userId, companyId } = scopeOf(req)
    const inserted = await new sql.Request(transaction)
      .input('userId', sql.Int, userId)
      .input('companyId', sql.Int, companyId)
      .input('docType', sql.NVarChar(40), type)
      .input('docNumber', sql.NVarChar(60), docNumber)
      .input('status', sql.NVarChar(40), status)
      .input('payload', sql.NVarChar(sql.MAX), JSON.stringify(payload))
      .query(
        `INSERT INTO dbo.PurchaseDocuments
           (user_id, company_id, doc_type, doc_number, status, payload_json)
         OUTPUT INSERTED.*
         VALUES (@userId, @companyId, @docType, @docNumber, @status, @payload)`,
      )
    insertedRow = inserted.recordset[0]
    await transaction.commit()
  } catch (err) {
    try {
      await transaction.rollback()
    } catch {
      // transaction already rolled back/closed by the driver
    }
    throw err
  }

  res.status(201).json({ document: mapRow(insertedRow) })
})

// PUT /api/purchases/:type/:id — update a document
router.put('/:type/:id', async (req, res) => {
  const type = String(req.params.type || '').toLowerCase()
  const id = toId(req.params.id)
  const meta = DOC_TYPES[type]
  if (!meta) return res.status(400).json({ message: 'Unknown purchase document type.' })
  if (!id) return res.status(400).json({ message: 'Invalid document id.' })

  const body = readObjectBody(req, res)
  if (!body) return undefined

  const existing = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('docType', sql.NVarChar(40), type)
    .query(
      `SELECT * FROM dbo.PurchaseDocuments
       WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
    )
  if (!existing.recordset.length) {
    return res.status(404).json({ message: 'Purchase document not found.' })
  }

  const prev = existing.recordset[0]
  const resolved = resolveStatus(body.status, prev.status || 'Draft', res)
  if (!resolved) return undefined
  const status = resolved.status
  const payload = {
    ...body,
    id: undefined,
    createdAt: undefined,
    updatedAt: undefined,
    docNumber: prev.doc_number,
    status,
  }

  const updated = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('docType', sql.NVarChar(40), type)
    .input('status', sql.NVarChar(40), status)
    .input('payload', sql.NVarChar(sql.MAX), JSON.stringify(payload))
    .query(
      `UPDATE dbo.PurchaseDocuments
       SET status = @status,
           payload_json = @payload,
           updated_at = SYSUTCDATETIME()
       OUTPUT INSERTED.*
       WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
    )
  if (!updated.recordset.length) {
    return res.status(404).json({ message: 'Purchase document not found.' })
  }
  res.json({ document: mapRow(updated.recordset[0]) })
})

// DELETE /api/purchases/:type/:id — delete a document
router.delete('/:type/:id', async (req, res) => {
  const type = String(req.params.type || '').toLowerCase()
  const id = toId(req.params.id)
  if (!DOC_TYPES[type]) return res.status(400).json({ message: 'Unknown purchase document type.' })
  if (!id) return res.status(400).json({ message: 'Invalid document id.' })

  const { userId, companyId } = scopeOf(req)

  if (type === 'bill' || type === 'payment') {
    const transaction = new sql.Transaction(pool)
    let updatedBillRow = null
    let found = true
    try {
      await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE)
      if (type === 'payment') {
        const existing = await new sql.Request(transaction)
          .input('userId', sql.Int, userId)
          .input('companyId', sql.Int, companyId)
          .input('id', sql.Int, id)
          .input('docType', sql.NVarChar(40), 'payment')
          .query(
            `SELECT * FROM dbo.PurchaseDocuments WITH (UPDLOCK, HOLDLOCK)
             WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
          )
        if (!existing.recordset.length) {
          found = false
        } else {
          const paymentPayload = parseJson(existing.recordset[0].payload_json, {})
          await new sql.Request(transaction)
            .input('userId', sql.Int, userId)
            .input('companyId', sql.Int, companyId)
            .input('id', sql.Int, id)
            .input('docType', sql.NVarChar(40), 'payment')
            .query(
              `DELETE FROM dbo.PurchaseDocuments
               WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
            )

          const billId = toId(paymentPayload.recordedBillId)
          if (billId) {
            const billResult = await new sql.Request(transaction)
              .input('userId', sql.Int, userId)
              .input('companyId', sql.Int, companyId)
              .input('billId', sql.Int, billId)
              .query(
                `SELECT * FROM dbo.PurchaseDocuments WITH (UPDLOCK, HOLDLOCK)
                 WHERE id = @billId AND doc_type = N'bill' AND ${scopeWhere()}`,
              )
            const billRow = billResult.recordset[0]
            const billPayload = billRow ? parseJson(billRow.payload_json, {}) : null
            if (billRow && billPayload?.fullyPaid) {
              const nextStatus = billRow.status === 'Draft' ? 'Draft' : 'Unpaid'
              const nextPayload = {
                ...billPayload,
                id: undefined,
                createdAt: undefined,
                updatedAt: undefined,
                docNumber: billRow.doc_number,
                status: nextStatus,
                fullyPaid: false,
              }
              const updated = await new sql.Request(transaction)
                .input('userId', sql.Int, userId)
                .input('companyId', sql.Int, companyId)
                .input('billId', sql.Int, billId)
                .input('status', sql.NVarChar(40), nextStatus)
                .input('payload', sql.NVarChar(sql.MAX), JSON.stringify(nextPayload))
                .query(
                  `UPDATE dbo.PurchaseDocuments
                   SET status = @status,
                       payload_json = @payload,
                       updated_at = SYSUTCDATETIME()
                   OUTPUT INSERTED.*
                   WHERE id = @billId AND doc_type = N'bill' AND ${scopeWhere()}`,
                )
              updatedBillRow = updated.recordset[0] || null
            }
          }
        }
      } else {
        const deletedBill = await new sql.Request(transaction)
          .input('userId', sql.Int, userId)
          .input('companyId', sql.Int, companyId)
          .input('id', sql.Int, id)
          .input('docType', sql.NVarChar(40), 'bill')
          .query(
            `DELETE FROM dbo.PurchaseDocuments
             OUTPUT DELETED.id
             WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
          )
        if (!deletedBill.recordset.length) {
          found = false
        } else {
          await new sql.Request(transaction)
            .input('userId', sql.Int, userId)
            .input('companyId', sql.Int, companyId)
            .input('billId', sql.NVarChar(40), String(id))
            .input('docType', sql.NVarChar(40), 'payment')
            .query(
              `DELETE FROM dbo.PurchaseDocuments
               WHERE doc_type = @docType AND ${scopeWhere()}
                 AND ISJSON(payload_json) = 1
                 AND JSON_VALUE(payload_json, '$.recordedBillId') = @billId`,
            )
        }
      }
      if (!found) {
        await transaction.rollback()
        return res.status(404).json({ message: 'Purchase document not found.' })
      }
      await transaction.commit()
    } catch (err) {
      try {
        await transaction.rollback()
      } catch {
        // transaction already rolled back/closed by the driver
      }
      throw err
    }
    const response = { ok: true }
    if (updatedBillRow) response.updatedBill = mapRow(updatedBillRow)
    return res.json(response)
  }

  const deleted = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('docType', sql.NVarChar(40), type)
    .query(
      `DELETE FROM dbo.PurchaseDocuments
       OUTPUT DELETED.id
       WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
    )
  if (!deleted.recordset.length) {
    return res.status(404).json({ message: 'Purchase document not found.' })
  }
  res.json({ ok: true })
})

export default router
