import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import sql from 'mssql/msnodesqlv8.js'
import { config } from '../config.js'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { listCompaniesByUserId } from './company.js'

const router = Router()

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const NAME_PATTERN = /^[\p{L}\p{M}' .-]+$/u
const BCRYPT_ROUNDS = 12
// Used when no account matches, so a failed login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync('lb-dummy-password-1', BCRYPT_ROUNDS)

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function normalizeFullName(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
}

function validateFullName(name) {
  if (!name) return 'Full name is required.'
  if (name.length < 2) return 'Full name must be at least 2 characters.'
  if (name.length > 80) return 'Full name must be 80 characters or fewer.'
  if (!NAME_PATTERN.test(name)) {
    return 'Full name can contain only letters, spaces, apostrophes, periods and hyphens.'
  }
  return null
}

function validateEmail(email) {
  if (!email) return 'Email is required.'
  if (email.length > 255 || !EMAIL_PATTERN.test(email)) return 'Enter a valid email address.'
  return null
}

function validateNewPassword(password) {
  if (typeof password !== 'string' || password.length === 0) return 'Password is required.'
  if (password.length < 8) return 'Password must be at least 8 characters long.'
  if (password.length > 72) return 'Password must be 72 characters or fewer.'
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number.'
  }
  return null
}

function toPublicUser(row) {
  return { id: row.id, fullName: row.full_name, email: row.email, createdAt: row.created_at }
}

function createToken(user) {
  return jwt.sign({ sub: String(user.id), email: user.email }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  })
}

function duplicateEmailResponse(res) {
  return res.status(409).json({
    message: 'An account with this email already exists.',
    errors: { email: 'This email is already registered. Try signing in instead.' },
  })
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const fullName = normalizeFullName(req.body?.fullName)
  const email = normalizeEmail(req.body?.email)
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  const errors = {}
  const nameError = validateFullName(fullName)
  const emailError = validateEmail(email)
  const passwordError = validateNewPassword(password)
  if (nameError) errors.fullName = nameError
  if (emailError) errors.email = emailError
  if (passwordError) errors.password = passwordError

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Please fix the highlighted fields and try again.', errors })
  }

  const existing = await pool
    .request()
    .input('email', sql.NVarChar(255), email)
    .query('SELECT id FROM dbo.Users WHERE email = @email')

  if (existing.recordset.length > 0) {
    return duplicateEmailResponse(res)
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  try {
    await pool
      .request()
      .input('fullName', sql.NVarChar(100), fullName)
      .input('email', sql.NVarChar(255), email)
      .input('passwordHash', sql.NVarChar(255), passwordHash)
      .query(
        'INSERT INTO dbo.Users (full_name, email, password_hash) VALUES (@fullName, @email, @passwordHash)',
      )
  } catch (err) {
    // 2627 = unique constraint violation, 2601 = duplicate key index (race between two sign-ups)
    const number = err?.number ?? err?.originalError?.info?.number
    if (number === 2627 || number === 2601) {
      return duplicateEmailResponse(res)
    }
    throw err
  }

  return res.status(201).json({ message: 'Account created successfully. You can sign in now.' })
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const email = normalizeEmail(req.body?.email)
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  const errors = {}
  const emailError = validateEmail(email)
  if (emailError) errors.email = emailError
  if (!password) errors.password = 'Password is required.'

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Please enter your email and password.', errors })
  }

  const result = await pool
    .request()
    .input('email', sql.NVarChar(255), email)
    .query('SELECT id, full_name, email, password_hash, created_at FROM dbo.Users WHERE email = @email')

  const row = result.recordset[0]
  const passwordMatches = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH)

  if (!row || !passwordMatches) {
    return res.status(401).json({ message: 'Invalid email or password. Please try again.' })
  }

  const user = toPublicUser(row)
  const companies = await listCompaniesByUserId(row.id)
  return res.json({ message: 'Signed in successfully.', token: createToken(user), user, companies })
})

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const result = await pool
    .request()
    .input('id', sql.Int, req.user.id)
    .query('SELECT id, full_name, email, created_at FROM dbo.Users WHERE id = @id')

  const row = result.recordset[0]
  if (!row) {
    return res.status(401).json({ message: 'Account no longer exists. Please sign in again.' })
  }

  const companies = await listCompaniesByUserId(row.id)
  return res.json({ user: toPublicUser(row), companies })
})

export default router
