import { Router } from 'express'
import sql from 'mssql'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { slugify } from '../slug.js'

const router = Router()

// Must match the country list in frontend/src/components/Onboarding.jsx
export const COUNTRY_CODES = new Set(['+91', '+1', '+44', '+971', '+65', '+61', '+94', '+60'])
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

const COMPANY_COLUMNS =
  'id, user_id, company_name, slug, mobile_country_code, mobile_number, has_gstin, gstin, created_at'

export function toPublicCompany(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.company_name,
    slug: row.slug || null,
    mobileCountryCode: row.mobile_country_code,
    mobileNumber: row.mobile_number,
    hasGstin: Boolean(row.has_gstin),
    gstin: row.gstin || null,
    createdAt: row.created_at,
  }
}

export async function listCompaniesByUserId(userId) {
  const result = await pool
    .request()
    .input('userId', sql.Int, userId)
    .query(
      `SELECT ${COMPANY_COLUMNS}
       FROM dbo.Companies
       WHERE user_id = @userId
       ORDER BY id ASC`,
    )
  return result.recordset.map(toPublicCompany)
}

async function makeUniqueSlug(companyName) {
  const base = slugify(companyName)
  let candidate = base
  let suffix = 1

  for (;;) {
    const existing = await pool
      .request()
      .input('slug', sql.NVarChar(80), candidate)
      .query('SELECT id FROM dbo.Companies WHERE slug = @slug')
    if (existing.recordset.length === 0) return candidate
    suffix += 1
    candidate = `${base}-${suffix}`.slice(0, 80)
  }
}

// GET /api/company — every company that belongs to the signed-in user
router.get('/', requireAuth, async (req, res) => {
  const companies = await listCompaniesByUserId(req.user.id)
  return res.json({ companies })
})

// PUT /api/company/:id — update the company profile (Company Profile → General / Contact)
router.put('/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: 'Invalid company id.' })

  const existingResult = await pool
    .request()
    .input('id', sql.Int, id)
    .input('userId', sql.Int, req.user.id)
    .query(`SELECT ${COMPANY_COLUMNS} FROM dbo.Companies WHERE id = @id AND user_id = @userId`)
  const existing = existingResult.recordset[0]
  if (!existing) return res.status(404).json({ message: 'Company not found.' })

  const companyName =
    typeof req.body?.companyName === 'string'
      ? req.body.companyName.trim().replace(/\s+/g, ' ')
      : ''
  const countryCode =
    typeof req.body?.mobileCountryCode === 'string' && req.body.mobileCountryCode.trim()
      ? req.body.mobileCountryCode.trim()
      : existing.mobile_country_code
  const mobileDigits =
    typeof req.body?.mobileNumber === 'string' ? req.body.mobileNumber.replace(/\D/g, '') : ''
  // Phone is optional in Company Profile — keep the saved number when the field is left blank.
  const keepExistingMobile = !mobileDigits
  const mobileNumber = keepExistingMobile ? existing.mobile_number : mobileDigits
  const hasGstin = req.body?.hasGstin === true
  const gstinRaw = typeof req.body?.gstin === 'string' ? req.body.gstin.trim().toUpperCase() : ''
  const gstin = hasGstin && gstinRaw ? gstinRaw : null

  const errors = {}

  if (!companyName) errors.companyName = 'Company name is required.'
  else if (companyName.length < 2) errors.companyName = 'Company name must be at least 2 characters.'
  else if (companyName.length > 150) errors.companyName = 'Company name must be 150 characters or fewer.'

  if (!COUNTRY_CODES.has(countryCode)) {
    errors.mobileCountryCode = 'Choose a valid country code.'
  } else if (!keepExistingMobile) {
    if (countryCode === '+91') {
      if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
        errors.mobileNumber = 'Enter a valid 10-digit Indian mobile number.'
      }
    } else if (mobileNumber.length < 6 || mobileNumber.length > 15) {
      errors.mobileNumber = 'Enter a valid mobile number (6–15 digits).'
    }
  }

  if (hasGstin && gstin && !GSTIN_PATTERN.test(gstin)) {
    errors.gstin = 'Enter a valid 15-character GSTIN, e.g. 22AAAAA0000A1Z5.'
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Please fix the highlighted fields and try again.', errors })
  }

  await pool
    .request()
    .input('id', sql.Int, id)
    .input('userId', sql.Int, req.user.id)
    .input('companyName', sql.NVarChar(150), companyName)
    .input('countryCode', sql.NVarChar(8), countryCode)
    .input('mobileNumber', sql.NVarChar(20), mobileNumber)
    .input('hasGstin', sql.Bit, hasGstin ? 1 : 0)
    .input('gstin', sql.NVarChar(15), gstin)
    .query(
      `UPDATE dbo.Companies
       SET company_name = @companyName,
           mobile_country_code = @countryCode,
           mobile_number = @mobileNumber,
           has_gstin = @hasGstin,
           gstin = @gstin
       WHERE id = @id AND user_id = @userId`,
    )

  const updated = await pool
    .request()
    .input('id', sql.Int, id)
    .input('userId', sql.Int, req.user.id)
    .query(`SELECT ${COMPANY_COLUMNS} FROM dbo.Companies WHERE id = @id AND user_id = @userId`)

  return res.json({ message: 'Company profile saved.', company: toPublicCompany(updated.recordset[0]) })
})

/* ---------- Per-company Settings module data ---------- */

const SETTING_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9]{0,63}$/
const MAX_SETTING_LENGTH = 5_000_000

function parseSettingsJson(raw) {
  try {
    const parsed = JSON.parse(String(raw || '{}'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

// Resolves :id to a company owned by the signed-in user, or answers 404/400 and returns null.
async function findOwnedCompany(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'Invalid company id.' })
    return null
  }
  const result = await pool
    .request()
    .input('id', sql.Int, id)
    .input('userId', sql.Int, req.user.id)
    .query(`SELECT ${COMPANY_COLUMNS} FROM dbo.Companies WHERE id = @id AND user_id = @userId`)
  const row = result.recordset[0]
  if (!row) {
    res.status(404).json({ message: 'Company not found.' })
    return null
  }
  return row
}

// GET /api/company/:id/settings — every saved settings section for one company
router.get('/:id/settings', requireAuth, async (req, res) => {
  const company = await findOwnedCompany(req, res)
  if (!company) return

  const result = await pool
    .request()
    .input('companyId', sql.Int, company.id)
    .query('SELECT settings, updated_at FROM dbo.CompanySettings WHERE company_id = @companyId')
  const row = result.recordset[0]

  return res.json({
    settings: parseSettingsJson(row?.settings),
    updatedAt: row?.updated_at || null,
  })
})

// PUT /api/company/:id/settings/:key — save one settings section (read-modify-write in a transaction)
router.put('/:id/settings/:key', requireAuth, async (req, res) => {
  const company = await findOwnedCompany(req, res)
  if (!company) return

  const key = String(req.params.key || '')
  if (!SETTING_KEY_PATTERN.test(key)) {
    return res.status(400).json({ message: 'Invalid setting key.' })
  }
  if (!req.body || !Object.prototype.hasOwnProperty.call(req.body, 'value') || req.body.value === undefined) {
    return res.status(400).json({ message: 'A value is required to save this setting.' })
  }

  const value = req.body.value
  let serializedValue
  try {
    serializedValue = JSON.stringify(value)
  } catch {
    serializedValue = undefined
  }
  if (serializedValue === undefined) {
    return res.status(400).json({ message: 'This setting cannot be saved.' })
  }
  if (serializedValue.length > MAX_SETTING_LENGTH) {
    return res.status(413).json({ message: 'This setting is too large to save.' })
  }

  const transaction = new sql.Transaction(pool)
  await transaction.begin()
  try {
    const existing = await new sql.Request(transaction)
      .input('companyId', sql.Int, company.id)
      .query('SELECT settings FROM dbo.CompanySettings WITH (UPDLOCK, HOLDLOCK) WHERE company_id = @companyId')

    const merged = parseSettingsJson(existing.recordset[0]?.settings)
    merged[key] = value
    const nextJson = JSON.stringify(merged)

    if (existing.recordset.length > 0) {
      await new sql.Request(transaction)
        .input('companyId', sql.Int, company.id)
        .input('settings', sql.NVarChar(sql.MAX), nextJson)
        .query(
          'UPDATE dbo.CompanySettings SET settings = @settings, updated_at = SYSUTCDATETIME() WHERE company_id = @companyId',
        )
    } else {
      await new sql.Request(transaction)
        .input('companyId', sql.Int, company.id)
        .input('settings', sql.NVarChar(sql.MAX), nextJson)
        .query('INSERT INTO dbo.CompanySettings (company_id, settings) VALUES (@companyId, @settings)')
    }
    await transaction.commit()
  } catch (err) {
    await transaction.rollback().catch(() => {})
    throw err
  }

  return res.json({ key, saved: true })
})

// DELETE /api/company/:id/settings — clears every saved settings section for one company
router.delete('/:id/settings', requireAuth, async (req, res) => {
  const company = await findOwnedCompany(req, res)
  if (!company) return

  await pool
    .request()
    .input('companyId', sql.Int, company.id)
    .query('DELETE FROM dbo.CompanySettings WHERE company_id = @companyId')

  return res.json({ cleared: true })
})

// POST /api/company — saves a company profile (onboarding or "Create New Company")
router.post('/', requireAuth, async (req, res) => {
  const companyName =
    typeof req.body?.companyName === 'string'
      ? req.body.companyName.trim().replace(/\s+/g, ' ')
      : ''
  const countryCode =
    typeof req.body?.mobileCountryCode === 'string' && req.body.mobileCountryCode.trim()
      ? req.body.mobileCountryCode.trim()
      : '+91'
  const mobileNumber =
    typeof req.body?.mobileNumber === 'string' ? req.body.mobileNumber.replace(/\D/g, '') : ''
  const hasGstin = req.body?.hasGstin === true
  const gstinRaw = typeof req.body?.gstin === 'string' ? req.body.gstin.trim().toUpperCase() : ''
  const gstin = hasGstin && gstinRaw ? gstinRaw : null

  const errors = {}

  if (!companyName) errors.companyName = 'Company name is required.'
  else if (companyName.length < 2) errors.companyName = 'Company name must be at least 2 characters.'
  else if (companyName.length > 150) errors.companyName = 'Company name must be 150 characters or fewer.'

  if (!COUNTRY_CODES.has(countryCode)) {
    errors.mobileCountryCode = 'Choose a valid country code.'
  } else if (!mobileNumber) {
    errors.mobileNumber = 'Mobile number is required.'
  } else if (countryCode === '+91') {
    if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
      errors.mobileNumber = 'Enter a valid 10-digit Indian mobile number.'
    }
  } else if (mobileNumber.length < 6 || mobileNumber.length > 15) {
    errors.mobileNumber = 'Enter a valid mobile number (6–15 digits).'
  }

  if (hasGstin && gstin && !GSTIN_PATTERN.test(gstin)) {
    errors.gstin = 'Enter a valid 15-character GSTIN, e.g. 22AAAAA0000A1Z5.'
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Please fix the highlighted fields and try again.', errors })
  }

  // A user can own several companies. Retry a couple of times if two requests race
  // for the same generated slug (unique index UX_Companies_Slug).
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const slug = await makeUniqueSlug(companyName)

    try {
      await pool
        .request()
        .input('userId', sql.Int, req.user.id)
        .input('companyName', sql.NVarChar(150), companyName)
        .input('slug', sql.NVarChar(80), slug)
        .input('countryCode', sql.NVarChar(8), countryCode)
        .input('mobileNumber', sql.NVarChar(20), mobileNumber)
        .input('hasGstin', sql.Bit, hasGstin ? 1 : 0)
        .input('gstin', sql.NVarChar(15), gstin)
        .query(
          `INSERT INTO dbo.Companies
             (user_id, company_name, slug, mobile_country_code, mobile_number, has_gstin, gstin)
           VALUES (@userId, @companyName, @slug, @countryCode, @mobileNumber, @hasGstin, @gstin)`,
        )

      const created = await pool
        .request()
        .input('userId', sql.Int, req.user.id)
        .input('slug', sql.NVarChar(80), slug)
        .query(`SELECT ${COMPANY_COLUMNS} FROM dbo.Companies WHERE user_id = @userId AND slug = @slug`)

      return res.status(201).json({ message: 'Company profile saved.', company: toPublicCompany(created.recordset[0]) })
    } catch (err) {
      // 2627 / 2601 = unique constraint / unique index violation (slug taken by a parallel request)
      const number = err?.number ?? err?.originalError?.info?.number
      if ((number === 2627 || number === 2601) && attempt < 3) continue
      throw err
    }
  }

  return res.status(409).json({ message: 'Could not save the company right now. Please try again.' })
})

export default router
