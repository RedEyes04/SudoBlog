import { Router } from 'express'
import fs from 'node:fs'
import path from 'node:path'
import figlet from 'figlet'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

function dataPath(): string {
  return path.resolve(process.cwd(), '..', 'data', 'config.json')
}

interface SiteConfig {
  title: string
  username: string
  hostname: string
  avatar: string
  name: string
  bio: string
  bioEn?: string
  beian: string
  twikooEnvId?: string
}

export interface SmtpConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
  to: string
}

interface GearItem { category:string; link:string; name:string; specs:string; notes:string; image:string }
export function validGear(value: unknown): value is GearItem[] {
  return Array.isArray(value) && value.every(item => item &&
    ['electronics','sports','dev','other'].includes(item.category) &&
    ['name','specs','notes','image','link'].every(k => typeof item[k] === 'string') &&
    item.name.trim() && (!item.link || /^https?:\/\//i.test(item.link)) && (!item.image || /^(https?:\/\/|\/images\/)/i.test(item.image)))
}

interface ConfigData {
  gear?: GearItem[]
  site: SiteConfig
  asciiBanner: string
  admin?: { path?: string; command?: string }
  smtp?: SmtpConfig
}

export function readSiteConfig(): ConfigData {
  const filePath = dataPath()
  if (!fs.existsSync(filePath)) {
    return {
      site: {
        title: 'SudoBlog',
        username: 'visitor',
        hostname: 'sudoblog',
        avatar: '',
        name: '',
        bio: '',
        beian: '',
        twikooEnvId: '',
      },
      asciiBanner: '',
    }
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'))
}

function smtpPath() {
  return path.join(path.dirname(dataPath()), 'smtp.json')
}

export function readConfig(): ConfigData {
  const config = readSiteConfig()
  // Existing deployments may still have inline SMTP settings until the next save.
  if (fs.existsSync(smtpPath())) {
    config.smtp = JSON.parse(fs.readFileSync(smtpPath(), 'utf-8'))
  }
  return config
}

function writeConfig({ smtp, ...config }: ConfigData): void {
  const dir = path.dirname(dataPath())
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  if (smtp) {
    fs.writeFileSync(smtpPath(), JSON.stringify(smtp, null, 2), { mode: 0o600 })
  }
  fs.writeFileSync(dataPath(), JSON.stringify(config, null, 2), 'utf-8')
}

/** GET /api/config — Public: return site configuration */
router.get('/', (_req, res) => {
  try {
    const { site, asciiBanner, admin, gear = [] } = readSiteConfig()
    res.json({ site, asciiBanner, admin, gear })
  } catch (err) {
    console.error('Error reading config:', err)
    res.status(500).json({ error: 'Failed to read config' })
  }
})

function adminSettings(config: ConfigData) {
  return { ...config, smtp: config.smtp && { ...config.smtp, pass: '' } }
}

router.get('/admin', authMiddleware, (_req, res) => {
  res.set('Cache-Control', 'no-store').json(adminSettings(readConfig()))
})

/** PUT /api/config — Admin: update site configuration */
router.put('/', authMiddleware, (req, res) => {
  try {
    const config = readConfig()

    if (req.body.gear !== undefined) {
      if (!validGear(req.body.gear)) return res.status(400).json({error:'Invalid gear data'})
      config.gear = req.body.gear
    }
    // Merge site fields
    if (req.body.site) {
      config.site = { ...config.site, ...req.body.site }
    }

    // Update ASCII banner
    if (typeof req.body.asciiBanner === 'string') {
      config.asciiBanner = req.body.asciiBanner
    }

    // Merge admin fields
    if (req.body.admin) {
      config.admin = { ...config.admin, ...req.body.admin }
    }

    // Merge SMTP fields
    if (req.body.smtp) {
      const smtp = req.body.smtp
      config.smtp = { ...config.smtp, ...smtp, pass: smtp.pass || config.smtp?.pass || '' }
    }

    writeConfig(config)
    res.json(adminSettings(config))
  } catch (err) {
    console.error('Error updating config:', err)
    res.status(500).json({ error: 'Failed to update config' })
  }
})

/** POST /api/config/ascii — Admin: generate ASCII art from text */
router.post('/ascii', authMiddleware, (req, res) => {
  try {
    const { text, font = 'ANSI Shadow' } = req.body

    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Text is required' })
      return
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    figlet.text(text, { font } as any, (err, result) => {
      if (err) {
        res.status(400).json({ error: `Failed to generate: ${err.message}` })
        return
      }
      res.json({ ascii: result })
    })
  } catch (err) {
    console.error('Error generating ASCII:', err)
    res.status(500).json({ error: 'Failed to generate ASCII art' })
  }
})

export default router
