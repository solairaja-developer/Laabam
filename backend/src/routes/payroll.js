import { Router } from 'express'
import sql from 'mssql'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

/*
 * Generic, company-scoped payroll document store. Every module entity shares the
 * same table so the whole HR/Payroll suite stays in one transaction-safe store,
 * while type-specific metadata drives numbering, bootstrap groups and validation.
 */
export const PAYROLL_TYPES = {
  employee: { key: 'employees', prefix: 'EMP', digits: 4, numberField: 'employeeCode' },
  department: { key: 'departments', prefix: 'DEPT', digits: 4 },
  designation: { key: 'designations', prefix: 'DESG', digits: 4 },
  shift: { key: 'shifts', prefix: 'SHF', digits: 4 },
  shift_request: { key: 'shiftRequests', prefix: 'SHR', digits: 4, numberField: 'requestNumber' },
  promotion: { key: 'promotions', prefix: 'PRO', digits: 4, numberField: 'promotionNumber' },
  transfer: { key: 'transfers', prefix: 'TRF', digits: 4, numberField: 'transferNumber' },
  salary_component: { key: 'salaryComponents', prefix: 'COMP', digits: 4 },
  salary_structure: { key: 'salaryStructures', prefix: 'STR', digits: 4 },
  salary_slip: { key: 'salarySlips', prefix: 'SLIP', digits: 4, numberField: 'slipNumber' },
  salary_payment: { key: 'salaryPayments', prefix: 'SPAY', digits: 4, numberField: 'paymentNumber' },
  salary_advance: { key: 'salaryAdvances', prefix: 'ADV', digits: 4, numberField: 'advanceNumber' },
  earnings_detail: { key: 'earningsDetails', prefix: 'EARN', digits: 4, numberField: 'earningNumber' },
  statutory_payment: { key: 'statutoryPayments', prefix: 'STP', digits: 4, numberField: 'paymentNumber' },
  leave_type: { key: 'leaveTypes', prefix: 'LVT', digits: 3 },
  leave_allocation: { key: 'leaveAllocations', prefix: 'LVA', digits: 4 },
  leave_application: { key: 'leaveApplications', prefix: 'LVR', digits: 4, numberField: 'applicationNumber' },
  holiday: { key: 'holidays', prefix: 'HOL', digits: 4 },
  attendance: { key: 'attendance', prefix: 'ATT', digits: 4 },
  biometric_device: { key: 'biometricDevices', prefix: 'BIO', digits: 3 },
  principal_employer: { key: 'principalEmployers', prefix: 'PE', digits: 3 },
  work_order: { key: 'workOrders', prefix: 'WO', digits: 4 },
  workers_comp_policy: { key: 'workersCompPolicies', prefix: 'WC', digits: 4 },
  tax_form: { key: 'taxForms', prefix: 'TAX', digits: 4, numberField: 'formNumber' },
  job_opening: { key: 'jobOpenings', prefix: 'JOB', digits: 4, numberField: 'jobCode' },
  applicant: { key: 'applicants', prefix: 'APP', digits: 5, numberField: 'applicantNumber' },
  application: { key: 'applications', prefix: 'JAPP', digits: 6, numberField: 'applicationNumber' },
  recruitment_stage: { key: 'recruitmentStages', prefix: 'STG', digits: 3 },
  interview: { key: 'interviews', prefix: 'INT', digits: 4, numberField: 'interviewNumber' },
  notification_preferences: { key: 'notificationPreferences', prefix: 'NP', digits: 1, singleton: true },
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
  req.payrollScope = { userId: req.user.id, companyId: parsed.companyId }
  return next()
})

function scopeOf(req) {
  return req.payrollScope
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
    status: row.status || payload.status || 'Active',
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

function clean(value) {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function isDateText(value) {
  const text = clean(value)
  if (!text) return false
  let d
  let m
  let y
  let match = text.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/)
  if (match) {
    d = Number(match[1])
    m = Number(match[2])
    y = Number(match[3])
  } else {
    match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
    if (!match) return false
    y = Number(match[1])
    m = Number(match[2])
    d = Number(match[3])
  }
  const date = new Date(Date.UTC(y, m - 1, d))
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  )
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(value))
}

function isIpv4(value) {
  const text = clean(value)
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return false
  return text.split('.').every((part) => Number(part) >= 0 && Number(part) <= 255)
}

const REQUIRED = {
  department: ['name'],
  designation: ['name', 'department'],
  employee: [
    'firstName',
    'lastName',
    'dateOfJoining',
    'department',
    'designation',
    'employmentType',
    'status',
    'salaryMode',
    'ctc',
    'effectiveFrom',
    'salaryExpenseAccount',
    'salaryPayableAccount',
  ],
  shift: ['name', 'startTime', 'endTime'],
  shift_request: ['employee', 'requestedShift', 'effectiveDate'],
  promotion: ['promotionDate', 'status'],
  transfer: ['transferDate', 'fromBranch', 'toBranch'],
  salary_component: ['name', 'type', 'displayOrder'],
  salary_structure: ['name', 'currency', 'payrollFrequency'],
  salary_slip: ['employee', 'periodStart', 'periodEnd', 'payDate'],
  salary_payment: ['employee', 'payMonth', 'paymentDate', 'status'],
  salary_advance: ['employee', 'advanceDate', 'amount', 'status', 'paymentMode'],
  earnings_detail: ['employee', 'earningsType', 'earningsRate', 'baseAmount', 'earningsDate'],
  statutory_payment: ['type', 'month', 'paymentDate', 'challanNumber', 'amount', 'status'],
  leave_type: ['name'],
  leave_allocation: ['employee', 'leaveType', 'fromDate', 'toDate'],
  leave_application: ['employee', 'leaveType', 'fromDate', 'toDate'],
  holiday: ['name', 'date', 'type'],
  attendance: ['employee', 'date', 'status'],
  biometric_device: ['name', 'deviceType', 'port', 'ipAddress'],
  principal_employer: ['name'],
  work_order: ['workOrderNumber'],
  workers_comp_policy: ['insuranceCarrier', 'policyNumber', 'ratePer100', 'startDate', 'endDate'],
  tax_form: ['country', 'formType', 'fiscalYear', 'periodStart', 'periodEnd'],
  job_opening: ['title', 'employmentType', 'workMode', 'description', 'openings', 'status'],
  applicant: ['firstName', 'lastName', 'email', 'phone'],
  application: ['applicant'],
  recruitment_stage: ['name'],
  interview: ['application', 'roundName', 'interviewType', 'scheduledAt'],
}

const DATE_FIELDS = {
  employee: ['dateOfJoining', 'dateOfBirth', 'effectiveFrom'],
  shift_request: ['effectiveDate', 'endDate'],
  promotion: ['promotionDate'],
  transfer: ['transferDate'],
  salary_slip: ['periodStart', 'periodEnd', 'payDate'],
  salary_payment: ['paymentDate'],
  salary_advance: ['advanceDate'],
  earnings_detail: ['earningsDate'],
  statutory_payment: ['paymentDate'],
  leave_allocation: ['fromDate', 'toDate'],
  leave_application: ['fromDate', 'toDate'],
  holiday: ['date'],
  attendance: ['date'],
  workers_comp_policy: ['startDate', 'endDate'],
  tax_form: ['periodStart', 'periodEnd'],
  applicant: ['dateOfBirth'],
  interview: ['scheduledAt'],
}

function validateBody(type, body, res) {
  const errors = {}
  for (const field of REQUIRED[type] || []) {
    const value = body[field]
    if (value === undefined || value === null || clean(value) === '') {
      errors[field] = 'This field is required.'
    }
  }

  for (const field of DATE_FIELDS[type] || []) {
    if (errors[field]) continue
    const value = body[field]
    if (value === undefined || value === null || clean(value) === '') continue
    if (type === 'interview' && field === 'scheduledAt') {
      const [datePart, timePart] = clean(value).split(/\s+/)
      if (!isDateText(datePart) || !/^\d{1,2}:\d{2}\s?(AM|PM)?$/i.test(timePart || '')) {
        errors[field] = 'Enter date and time as dd-mm-yyyy --:--.'
      }
      continue
    }
    if (!isDateText(value)) errors[field] = 'Enter a valid date as DD-MM-YYYY.'
  }

  if (type === 'employee') {
    const pan = clean(body.panNumber)
    if (pan && !/^[A-Z]{5}\d{4}[A-Z]$/i.test(pan)) errors.panNumber = 'PAN must be 10 characters (e.g. ABCDE1234F).'
    const uan = clean(body.uanNumber)
    if (uan && !/^\d{12}$/.test(uan)) errors.uanNumber = 'UAN must be exactly 12 digits.'
    const email = clean(body.email)
    if (email && !isEmail(email)) errors.email = 'Enter a valid email address.'
    const phone = clean(body.phoneNumber ?? body.phone)
    if (phone && !/^\d{7,15}$/.test(phone.replace(/\D/g, ''))) errors.phoneNumber = 'Enter a valid mobile number.'
    if (!errors.ctc && !(Number(body.ctc) > 0)) errors.ctc = 'CTC must be greater than 0.'
    if (!errors.employeeCode && clean(body.employeeCode) === '') {
      // assigned by server before validation
    }
  }

  if (type === 'biometric_device') {
    if (!errors.ipAddress && !isIpv4(body.ipAddress)) {
      errors.ipAddress = 'Enter a valid IPv4 address (e.g. 192.168.0.201).'
    }
    if (!errors.port) {
      const port = Number(body.port)
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        errors.port = 'Port must be between 1 and 65535.'
      }
    }
  }

  if (type === 'applicant' && !errors.email && !isEmail(body.email)) {
    errors.email = 'Enter a valid email address.'
  }
  if (type === 'applicant' && !errors.phone) {
    const digits = clean(body.phone).replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) errors.phone = 'Enter a valid phone number.'
  }

  if (type === 'work_order' && clean(body.workOrderNumber) && clean(body.workOrderNumber).length > 60) {
    errors.workOrderNumber = 'Work order number must be 60 characters or fewer.'
  }

  if (type === 'salary_advance' && !errors.amount && !(Number(body.amount) > 0)) {
    errors.amount = 'Amount must be greater than 0.'
  }

  if (type === 'earnings_detail') {
    if (!errors.earningsRate && !(Number(body.earningsRate) >= 0)) {
      errors.earningsRate = 'Earnings rate must be 0 or greater.'
    }
    if (!errors.baseAmount && !(Number(body.baseAmount) >= 0)) {
      errors.baseAmount = 'Base amount must be 0 or greater.'
    }
  }

  if (type === 'statutory_payment' && !errors.amount && !(Number(body.amount) > 0)) {
    errors.amount = 'Amount must be greater than 0.'
  }

  if (type === 'job_opening' && !errors.openings) {
    const openings = Number(body.openings)
    if (!Number.isInteger(openings) || openings < 1) errors.openings = 'Openings must be at least 1.'
  }

  if (errors && Object.keys(errors).length) {
    return res.status(400).json({ message: 'Please correct the highlighted fields.', errors })
  }
  return true
}

async function nextDocNumber(req, type, transaction = null) {
  const meta = PAYROLL_TYPES[type]
  const { userId, companyId } = scopeOf(req)
  const request = transaction ? new sql.Request(transaction) : pool.request()
  const result = await request
    .input('userId', sql.Int, userId)
    .input('companyId', sql.Int, companyId)
    .input('docType', sql.NVarChar(60), type)
    .query(
      `SELECT doc_number FROM dbo.PayrollDocuments WITH (UPDLOCK, HOLDLOCK)
       WHERE ${scopeWhere()} AND doc_type = @docType`,
    )
  let max = 0
  const rx = new RegExp(`^${meta.prefix}-(\\d+)$`, 'i')
  for (const row of result.recordset) {
    const match = String(row.doc_number || '').match(rx)
    if (match) max = Math.max(max, Number(match[1]) || 0)
  }
  return `${meta.prefix}-${String(max + 1).padStart(meta.digits, '0')}`
}

// GET /api/payroll/bootstrap
router.get('/bootstrap', async (req, res) => {
  const rows = await scopedReq(req).query(
    `SELECT * FROM dbo.PayrollDocuments
     WHERE ${scopeWhere()}
     ORDER BY updated_at DESC, id DESC`,
  )
  const result = {}
  for (const meta of Object.values(PAYROLL_TYPES)) result[meta.key] = []
  for (const row of rows.recordset) {
    const meta = PAYROLL_TYPES[row.doc_type]
    if (!meta) continue
    result[meta.key].push(mapRow(row))
  }
  res.json(result)
})

// POST /api/payroll/:type
router.post('/:type', async (req, res) => {
  const type = String(req.params.type || '').toLowerCase()
  const meta = PAYROLL_TYPES[type]
  if (!meta) return res.status(400).json({ message: 'Unknown payroll record type.' })

  const body = readObjectBody(req, res)
  if (!body) return undefined

  const transaction = new sql.Transaction(pool)
  let insertedRow = null
  try {
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE)
    const { userId, companyId } = scopeOf(req)

    if (meta.singleton) {
      const existing = await new sql.Request(transaction)
        .input('userId', sql.Int, userId)
        .input('companyId', sql.Int, companyId)
        .input('docType', sql.NVarChar(60), type)
        .query(
          `SELECT * FROM dbo.PayrollDocuments WITH (UPDLOCK, HOLDLOCK)
           WHERE doc_type = @docType AND ${scopeWhere()}`,
        )
      if (existing.recordset.length) {
        const prev = existing.recordset[0]
        const payload = {
          ...body,
          id: undefined,
          createdAt: undefined,
          updatedAt: undefined,
          docNumber: prev.doc_number,
        }
        const status = clean(body.status) || prev.status || 'Active'
        const updated = await new sql.Request(transaction)
          .input('userId', sql.Int, userId)
          .input('companyId', sql.Int, companyId)
          .input('id', sql.Int, prev.id)
          .input('status', sql.NVarChar(60), status)
          .input('payload', sql.NVarChar(sql.MAX), JSON.stringify(payload))
          .query(
            `UPDATE dbo.PayrollDocuments
             SET status = @status, payload_json = @payload, updated_at = SYSUTCDATETIME()
             OUTPUT INSERTED.*
             WHERE id = @id AND ${scopeWhere()}`,
          )
        insertedRow = updated.recordset[0]
        await transaction.commit()
        return res.status(200).json({ document: mapRow(insertedRow) })
      }
    }

    let docNumber = await nextDocNumber(req, type, transaction)
    // Custom employee code is allowed; generated numbers are provided automatically.
    const requestedCode =
      meta.numberField === 'employeeCode' ? clean(body.employeeCode) : ''
    if (requestedCode) {
      // Keep auto sequence independent while the employee's own code stays custom
      // and unique inside the company scope.
      const dup = await new sql.Request(transaction)
        .input('userId', sql.Int, userId)
        .input('companyId', sql.Int, companyId)
        .input('docType', sql.NVarChar(60), type)
        .input('code', sql.NVarChar(80), requestedCode)
        .query(
          `SELECT id FROM dbo.PayrollDocuments WITH (UPDLOCK, HOLDLOCK)
           WHERE doc_type = @docType AND ${scopeWhere()}
             AND ISJSON(payload_json) = 1
             AND UPPER(JSON_VALUE(payload_json, '$.employeeCode')) = UPPER(@code)`,
        )
      if (dup.recordset.length) {
        await transaction.rollback()
        return res.status(409).json({
          message: 'Employee code already exists.',
          errors: { employeeCode: 'Employee code already exists.' },
        })
      }
    }

    const payload = {
      ...body,
      id: undefined,
      createdAt: undefined,
      updatedAt: undefined,
      docNumber,
    }
    if (meta.numberField && clean(payload[meta.numberField]) === '') {
      payload[meta.numberField] = docNumber
      if (type === 'employee') payload.employeeCode = requestedCode || docNumber
    }
    if (type === 'employee' && requestedCode) payload.employeeCode = requestedCode

    const status = clean(body.status) || 'Active'

    // Employee code is auto-generated above when absent, so validate after assignment.
    const valid = validateBody(type, payload, res)
    if (valid !== true) {
      await transaction.rollback()
      return undefined
    }

    const inserted = await new sql.Request(transaction)
      .input('userId', sql.Int, userId)
      .input('companyId', sql.Int, companyId)
      .input('docType', sql.NVarChar(60), type)
      .input('docNumber', sql.NVarChar(80), docNumber)
      .input('status', sql.NVarChar(60), status)
      .input('payload', sql.NVarChar(sql.MAX), JSON.stringify(payload))
      .query(
        `INSERT INTO dbo.PayrollDocuments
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
      // already rolled back
    }
    throw err
  }

  res.status(201).json({ document: mapRow(insertedRow) })
})

// PUT /api/payroll/:type/:id
router.put('/:type/:id', async (req, res) => {
  const type = String(req.params.type || '').toLowerCase()
  const id = toId(req.params.id)
  const meta = PAYROLL_TYPES[type]
  if (!meta) return res.status(400).json({ message: 'Unknown payroll record type.' })
  if (!id) return res.status(400).json({ message: 'Invalid record id.' })

  const body = readObjectBody(req, res)
  if (!body) return undefined

  const existing = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('docType', sql.NVarChar(60), type)
    .query(
      `SELECT * FROM dbo.PayrollDocuments
       WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
    )
  if (!existing.recordset.length) {
    return res.status(404).json({ message: 'Payroll record not found.' })
  }

  const prev = existing.recordset[0]
  const prevPayload = parseJson(prev.payload_json, {})
  const merged = {
    ...prevPayload,
    ...body,
    id: undefined,
    createdAt: undefined,
    updatedAt: undefined,
    docNumber: prev.doc_number,
  }
  if (meta.numberField && clean(merged[meta.numberField]) === '') {
    merged[meta.numberField] =
      clean(prevPayload[meta.numberField]) ||
      (type === 'employee' ? prevPayload.employeeCode || prev.doc_number : prev.doc_number)
  }
  if (type === 'employee' && clean(merged.employeeCode) === '') merged.employeeCode = prev.doc_number

  if (type === 'employee') {
    const dup = await scopedReq(req)
      .input('id', sql.Int, id)
      .input('docType', sql.NVarChar(60), type)
      .input('code', sql.NVarChar(80), clean(merged.employeeCode))
      .query(
        `SELECT id FROM dbo.PayrollDocuments
         WHERE id <> @id AND doc_type = @docType AND ${scopeWhere()}
           AND ISJSON(payload_json) = 1
           AND UPPER(JSON_VALUE(payload_json, '$.employeeCode')) = UPPER(@code)`,
      )
    if (dup.recordset.length) {
      return res.status(409).json({
        message: 'Employee code already exists.',
        errors: { employeeCode: 'Employee code already exists.' },
      })
    }
  }

  const valid = validateBody(type, merged, res)
  if (valid !== true) return undefined

  const status = clean(body.status) || prev.status || 'Active'
  const updated = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('docType', sql.NVarChar(60), type)
    .input('status', sql.NVarChar(60), status)
    .input('payload', sql.NVarChar(sql.MAX), JSON.stringify(merged))
    .query(
      `UPDATE dbo.PayrollDocuments
       SET status = @status,
           payload_json = @payload,
           updated_at = SYSUTCDATETIME()
       OUTPUT INSERTED.*
       WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
    )
  if (!updated.recordset.length) return res.status(404).json({ message: 'Payroll record not found.' })
  res.json({ document: mapRow(updated.recordset[0]) })
})

// DELETE /api/payroll/:type/:id
router.delete('/:type/:id', async (req, res) => {
  const type = String(req.params.type || '').toLowerCase()
  const id = toId(req.params.id)
  if (!PAYROLL_TYPES[type]) return res.status(400).json({ message: 'Unknown payroll record type.' })
  if (!id) return res.status(400).json({ message: 'Invalid record id.' })

  const deleted = await scopedReq(req)
    .input('id', sql.Int, id)
    .input('docType', sql.NVarChar(60), type)
    .query(
      `DELETE FROM dbo.PayrollDocuments
       OUTPUT DELETED.id
       WHERE id = @id AND doc_type = @docType AND ${scopeWhere()}`,
    )
  if (!deleted.recordset.length) {
    return res.status(404).json({ message: 'Payroll record not found.' })
  }
  res.json({ ok: true })
})

export default router
