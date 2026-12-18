import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Router } from 'express'
import matter from 'gray-matter'
import { authMiddleware } from '../middleware/auth.js'
import { parseChannels, parseNotice, readNotices, saveNotices } from '../utils/notices.js'
import { postsDir } from './posts.js'
import { readDiary } from './diary.js'
import { repliesFor } from './comments.js'

const router = Router()
type Update = { page:string, title:string, created:string }
const cache = new Map<string, { version:string, entry?:Update }>()

function created(time: unknown) {
  const ms = time instanceof Date ? time.getTime() : typeof time === 'string' ? Date.parse(time) : NaN
  return new Date(Number.isFinite(ms) ? ms : 0).toISOString()
}
// Derive the feed from the live files. A draft, deletion or restore takes effect immediately.
function publishedPosts() {
  const dir = postsDir()
  const names = new Set(fs.existsSync(dir) ? fs.readdirSync(dir).filter(name => name.endsWith('.md')) : [])
  for (const name of cache.keys()) if (!names.has(name)) cache.delete(name)
  const updates:Update[] = []
  for (const name of names) {
    const file = path.join(dir,name)
    const stat = fs.statSync(file,{throwIfNoEntry:false})
    if (!stat?.isFile()) continue
    const version = [stat.mtimeMs,stat.ctimeMs,stat.size,stat.ino].join(':')
    let cached = cache.get(name)
    if (cached?.version !== version) {
      const {data} = matter(fs.readFileSync(file,'utf8'))
      const slug = name.slice(0,-3)
      cached = { version }
      if (data.status === 'publish') cached.entry = {
        page:'/posts/'+slug, title:String(data.title || slug), created:created(data.publishedAt || data.date),
      }
      cache.set(name,cached)
    }
    if (cached.entry) updates.push(cached.entry)
  }
  return updates
}

router.use((_req,res,next) => {
  res.set('Cache-Control','private, no-store')
  next()
})
router.get('/', (req,res) => {
  const {items,channels} = readNotices()
  const now = new Date().toISOString()
  const notices = items.filter(n => n.published && n.start <= now && (!n.end || n.end > now))
    .sort((a,b) => Number(b.pinned)-Number(a.pinned) || b.updated.localeCompare(a.updated))
  const updates = channels.posts ? publishedPosts() : []
  if (channels.diary) {
    for (const entry of readDiary()) {
      if (entry.published) updates.push({
        page:'/diary/'+entry.id, created:created(entry.publishedAt || entry.date),
        title:entry.title || Array.from(entry.text.trim().split('\n')[0]).slice(0,36).join('') || entry.date,
      })
    }
  }
  updates.sort((a,b) => b.created.localeCompare(a.created))
  const replies = channels.replies ? repliesFor(req.get('X-Sudo-Inbox')) : []
  res.json({ notices, updates:updates.slice(0,50), replies, now })
})

router.use('/admin', authMiddleware)
router.get('/admin', (_req,res) => res.json(readNotices()))
router.put('/admin/channels', (req,res) => {
  const settings = readNotices()
  try { settings.channels = parseChannels(req.body) }
  catch { return res.sendStatus(400) }
  saveNotices(settings)
  res.json(settings.channels)
})
router.post('/admin', (req,res) => {
  const settings = readNotices()
  const { id } = req.body || {}
  if (id && !settings.items.some(n => n.id === id)) return res.sendStatus(404)
  let notice
  try {
    notice = parseNotice({ ...req.body, id:id || randomUUID(), updated:new Date().toISOString() })
  } catch { return res.status(400).json({error:'Check the announcement, link and dates.'}) }
  settings.items = [notice,...settings.items.filter(item => item.id !== id)]
  saveNotices(settings)
  res.status(id ? 200 : 201).json(notice)
})
router.delete('/admin/:id', (req,res) => {
  const settings = readNotices()
  settings.items = settings.items.filter(item => item.id !== req.params.id)
  saveNotices(settings)
  res.sendStatus(204)
})
export default router
