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

  const token = authHeader.split(' ')[1]

  try {
    const decoded = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }) as { username: string }
    if (!decoded.username || typeof decoded.username !== 'string') throw new Error('Invalid user')
    req.user = { username: decoded.username }
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}
