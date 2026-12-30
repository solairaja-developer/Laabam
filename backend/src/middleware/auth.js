import jwt from 'jsonwebtoken'
import { config } from '../config.js'

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ')

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Authentication required. Please sign in.' })
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret)
    const id = Number(payload.sub)
    if (!Number.isInteger(id)) throw new Error('Invalid token subject')
    req.user = { id }
    return next()
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' })
  }
}
