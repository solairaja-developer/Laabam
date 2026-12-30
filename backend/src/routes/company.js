import { Router } from 'express'
import sql from 'mssql/msnodesqlv8.js'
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
