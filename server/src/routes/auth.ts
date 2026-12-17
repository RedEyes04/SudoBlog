import { Router } from 'express'
import { hashPassword, verifyPassword } from '../utils/password.js'
import jwt from 'jsonwebtoken'
import fs from 'node:fs'
import path from 'node:path'
import { authMiddleware, jwtSecret } from '../middleware/auth.js'

const router = Router()

// ── Credentials file ──────────────────────────────────────────────────

function credsPath(): string {
  return path.resolve(process.cwd(), '..', 'data', 'credentials.json')
}

interface Credentials {
  username: string
  passwordHash: string
}

function readCredentials(): Credentials | null {
  try {
    if (fs.existsSync(credsPath())) {
      return JSON.parse(fs.readFileSync(credsPath(), 'utf-8'))
    }
  } catch { /* ignore */ }
  return null
}

function writeCredentials(creds: Credentials): void {
  const dir = path.dirname(credsPath())
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(credsPath(), JSON.stringify(creds, null, 2), 'utf-8')
}

function getCredentials(): Credentials {
  // File-based credentials take precedence over env vars
  const fileCreds = readCredentials()
  if (fileCreds) return fileCreds

  // Fall back to environment variables
  return {
    username: process.env.ADMIN_USERNAME || 'admin',
    passwordHash: process.env.ADMIN_PASSWORD_HASH || '',
  }
}

function needsSetup() {
  return !fs.existsSync(credsPath()) && !process.env.ADMIN_PASSWORD_HASH
}

router.get('/setup', (_req, res) => {
  res.set('Cache-Control', 'no-store').json({ required: needsSetup() })
})

router.post('/setup', async (req, res) => {
  const conflict = () => res.status(409).json({ error: 'Administrator already configured' })
  if (!needsSetup()) return conflict()
  const { username, password } = req.body ?? {}
  try {
    const site = req.get('Sec-Fetch-Site')
    if (site && site !== 'same-origin' && site !== 'none') {
      return res.status(403).json({ error: 'Setup unavailable' })
    }
    if (typeof username !== 'string' || !username.trim() || username.trim().length > 64)
      return res.status(400).json({ error: 'Enter a username' })
    if (typeof password !== 'string' || !password)
      return res.status(400).json({ error: 'Enter a password' })

    const passwordHash = await hashPassword(password, 12)
    const name = username.trim()
    // Only one request may claim the account, even across workers.
    fs.mkdirSync(path.dirname(credsPath()), { recursive: true })
    fs.writeFileSync(credsPath(), JSON.stringify({ username: name, passwordHash }), { flag: 'wx', mode: 0o600 })
    const token = jwt.sign({ username: name }, jwtSecret, { expiresIn: '24h' })
    return res.status(201).json({ success: true, token })
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EEXIST' || !needsSetup()) return conflict()
    return res.status(500).json({ error: 'Setup unavailable' })
  }
})

// ── POST /login ───────────────────────────────────────────────────────

router.post('/login', async (req, res) => {
  const { username, password } = req.body

  if (typeof username !== 'string' || !username || typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Username and password are required' })
    return
  }

  const creds = getCredentials()

  if (!creds.passwordHash) {
    res.status(500).json({ error: 'Server not configured: no password hash set' })
    return
  }

  if (username !== creds.username) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const valid = await verifyPassword(password, creds.passwordHash)
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const token = jwt.sign({ username }, jwtSecret, { expiresIn: '24h' })

  res.json({ success: true, token })
})

// ── PUT /credentials — Admin: change username/password ────────────────

router.put('/credentials', authMiddleware, async (req, res) => {
  try {
    const { newPassword } = req.body
    const newUsername = typeof req.body.newUsername === 'string' && req.body.newUsername.trim()
      ? req.body.newUsername.trim()
      : getCredentials().username

    if (typeof newPassword !== 'string' || !newPassword) {
      res.status(400).json({ error: 'newPassword is required' })
      return
    }

    const passwordHash = await hashPassword(newPassword, 10)

    writeCredentials({
      username: newUsername,
      passwordHash,
    })

    res.json({ success: true, username: newUsername })
  } catch (err) {
    console.error('Error updating credentials:', err)
    res.status(500).json({ error: 'Failed to update credentials' })
  }
})

export default router
