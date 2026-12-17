import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import type { Request, Response, NextFunction } from 'express'

// Without a deployment secret, sessions are valid for this process only.
const configuredSecret = process.env.JWT_SECRET
export const jwtSecret = configuredSecret && !['default-secret', 'change-me-to-a-random-string'].includes(configuredSecret)
  ? configuredSecret
  : randomBytes(32).toString('hex')

export interface AuthRequest extends Request {
  user?: { username: string }
}

export function authenticatedUser(req: Request): AuthRequest['user'] {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return
  try {
    const decoded = jwt.verify(header.slice(7), jwtSecret, { algorithms: ['HS256'] })
    if (typeof decoded !== 'string' && typeof decoded.username === 'string' && decoded.username) {
      return { username: decoded.username }
    }
  } catch { /* Optional authentication treats expired sessions as signed out. */ }
}

export function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No token provided' })
    return
  }

  const user = authenticatedUser(req)
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired token' })
    return
  }
  req.user = user
  next()
}
