import { Router } from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import matter from 'gray-matter'
import { postsDir } from './posts.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()
const file = path.resolve(process.cwd(), '../data/analytics.json')
interface Stats {
  days: Record<string, { views: number; visitors: number }>
  hashes: string[]
  today: string
  posts: Record<string, number>
}
function read(): Stats {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { days: {}, hashes: [], today: '', posts: {} }
}
function day(offset = 0) {
  return new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10)
}

// Count client navigations. Keep only today's salted-by-date visitor hashes, never IPs.
router.post('/', (req, res) => {
  const { slug, visitor } = req.body || {}
  if (!/^[a-f0-9-]{16,40}$/i.test(visitor) || typeof visitor !== 'string') return res.sendStatus(400)
  if (slug !== undefined) {
    if (typeof slug !== 'string' || !slug || /[\\/:?\0]|\.\./.test(slug)) return res.sendStatus(400)
    const post = path.join(postsDir(), slug + '.md')
    if (!fs.existsSync(post) || matter(fs.readFileSync(post, 'utf8')).data.status !== 'publish') return res.sendStatus(404)
  }
  const stats = read()
  const today = day()
  if (stats.today !== today) {
    stats.today = today
    stats.hashes = []
    for (const d of Object.keys(stats.days)) if (d < day(89)) delete stats.days[d]
  }
  const bucket = stats.days[today] ??= { visitors: 0, views: 0 }
  const hash = createHash('sha256').update(today + visitor).digest('hex').slice(0, 20)
  if (stats.hashes.length < 50000 && !stats.hashes.includes(hash)) stats.hashes.push(hash)
  bucket.visitors = stats.hashes.length
  bucket.views++
  const key = '/' + slug
  if (slug) stats.posts[key] = (stats.posts[key] || 0) + 1
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file + '.tmp', JSON.stringify(stats))
  fs.renameSync(file + '.tmp', file)
  res.json({ views: slug ? stats.posts[key] : bucket.views })
})

router.get('/', authMiddleware, (_req, res) => {
  const stats = read()
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = day(13 - i)
    return { date, ...(stats.days[date] || { visitors: 0, views: 0 }) }
  })
  const popular = Object.entries(stats.posts).sort((a,b) => b[1] - a[1])
    .map(([key, views]) => ({ slug: key.slice(1), views }))
  res.json({ days, popular })
})
export default router
