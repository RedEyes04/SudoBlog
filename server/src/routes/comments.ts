import { commentMailStatus, notify, singleEmail, testMail } from './mail.js'
import { Router, type RequestHandler } from 'express'
import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { authMiddleware } from '../middleware/auth.js'
import { postsDir } from './posts.js'
import { readDiary } from './diary.js'

type Entry = {
  id: string
  page: string
  parent: string
  name: string
  email: string
  website: string
  text: string
  created: string
  owner: boolean
  inboxHash?: string
  unread?: boolean
  status: 'pending' | 'published' | 'hidden'
}
type Board = { identity?: { id:string, email:string }, mode: 'open' | 'review' | 'closed', items: Entry[] }
const router = Router()
const file = () => path.resolve(process.cwd(), '../data/comments.json')
function read(): Board {
  return fs.existsSync(file()) ? JSON.parse(fs.readFileSync(file(), 'utf8')) : { mode: 'open', items: [] }
}
function save(board: Board) {
  const tmp = file() + '.tmp'
  fs.mkdirSync(path.dirname(file()), { recursive: true })
  fs.writeFileSync(tmp, JSON.stringify(board), { mode: 0o600 })
  fs.renameSync(tmp, file())
}

function validPage(page: unknown): page is string {
  if (typeof page !== 'string') return false
  if (['/guestbook','/about','/projects'].includes(page)) return true
  if (page.startsWith('/diary/')) {
    const id = page.slice('/diary/'.length)
    return readDiary().some(entry => entry.published && entry.id === id)
  }
  if (!/^\/posts\/[^/\\:\x00-\x1f]+$/.test(page)) return false
  const name = page.slice(7) + '.md'
  return fs.existsSync(postsDir()) && fs.readdirSync(postsDir()).includes(name) &&
    matter(fs.readFileSync(path.join(postsDir(), name), 'utf8')).data.status === 'publish'
}

// Entries are appended in order. A hidden ancestor hides its entire conversation.
function visible(board: Board, page: string) {
  const ids = new Set<string>()
  return board.items.filter(item => {
    if (item.page !== page || item.status !== 'published' || (item.parent && !ids.has(item.parent))) return false
    ids.add(item.id)
    return true
  })
}

// Only a browser holding the original random key can request its reply list.
function inboxHash(key: unknown) {
  if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) return undefined
  return createHash('sha256').update(key).digest('hex')
}
export function repliesFor(key: unknown) {
  const hash = inboxHash(key)
  if (!hash) return []
  const board = read()
  const parents = new Map<string, Entry>()
  const replies = []
  const pages = new Map<string,boolean>()
  for (const item of board.items) {
    const parent = parents.get(item.parent)
    if (item.status !== 'published' || (item.parent && parent?.page !== item.page)) continue
    parents.set(item.id, item)
    if (parent?.inboxHash !== hash || item.inboxHash === hash) continue
    if (!pages.has(item.page)) pages.set(item.page, validPage(item.page))
    if (pages.get(item.page)) replies.push({
      id:item.id, page:item.page, name:item.name, text:Array.from(item.text).slice(0,160).join(''),
      created:item.created, owner:item.owner,
    })
  }
  return replies.slice(-50).reverse()
}

const qq = (email: string) => /^([1-9]\d{4,11})@qq\.com$/i.exec(email)?.[1]
const clean = (s: unknown) => typeof s === 'string' ? s.trim() : ''
function identityKey(value: string) {
  return value.normalize('NFKC').replace(/[\s\p{Default_Ignorable_Code_Point}]/gu, '').toLowerCase()
}
export function ownerEmail() {
  return read().identity?.email || ''
}
function reserved(board: Board, entry: Entry) {
  if (!board.identity || entry.owner) return false
  const keys = [identityKey(board.identity.id), identityKey(board.identity.email)]
  return keys.includes(identityKey(entry.name)) || keys.includes(identityKey(entry.email))
}
function normalizeWebsite(value: string) {
  if (!value) return ''
  if (value.length > 500 || /[\s\\]/.test(value) || value.startsWith('/')) return null
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value)
    if (!url.hostname.includes('.') || url.username || url.password || !['http:', 'https:'].includes(url.protocol)) return null
    return url.href
  } catch { return null }
}

router.get('/', (req,res) => {
  const page = req.query.page
  if (!validPage(page)) return res.status(404).json({ error: 'Page unavailable' })
  const board = read()
  const items = visible(board,page).map(({email,inboxHash,unread,...entry}) => ({ ...entry, qqAvatar: !!qq(entry.owner ? board.identity?.email || '' : email) }))
  res.set('Cache-Control','no-store').json({ mode:board.mode, items })
})

// Proxy only published avatars so a visitor never receives the QQ number or email.
router.get('/avatar/:id', async (req,res) => {
  try {
    const board = read()
    const item = board.items.find(i => i.id === req.params.id)
    const number = item && qq(item.owner ? board.identity?.email || '' : item.email)
    if (!item || !number || !validPage(item.page) || !visible(board,item.page).includes(item)) return res.sendStatus(404)
    const image = await fetch('https://q1.qlogo.cn/g?b=qq&nk=' + number + '&s=100', {
      redirect:'error', signal:AbortSignal.timeout(4000),
    })
    const type = image.headers.get('content-type')?.split(';')[0] || ''
    if (!image.ok || !/^image\/(png|jpeg|gif|webp)$/.test(type)) return res.sendStatus(404)
    const bytes = Buffer.from(await image.arrayBuffer())
    if (!bytes.length || bytes.length > 512000) return res.sendStatus(404)
    res.set({'Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff'}).type(type).send(bytes)
  } catch { res.sendStatus(404) }
})

const attempts = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now()
  for (const [key,times] of attempts) if (times[times.length-1] <= now-60000) attempts.delete(key)
  const times = (attempts.get(ip) || []).filter(t => t > now-60000)
  if (times.length >= 10) return true
  attempts.set(ip,[...times,now])
  return false
}

const postComment = (ownerOnly: boolean): RequestHandler => (req,res) => {
  if (req.get('sec-fetch-site') === 'cross-site' || !req.is('application/json')) return res.sendStatus(403)
  const board = read()
  if (!ownerOnly && board.mode === 'closed') return res.status(403).json({error:'Comments are closed.'})
  const { page, name, email, website, text, parent } = req.body || {}
  const normalizedWebsite = normalizeWebsite(clean(website))
  const identity = board.identity
  const matchesOwner = identity && clean(name).toLowerCase() === identity.id.toLowerCase() &&
    clean(email).toLowerCase() === identity.email.toLowerCase()
  if (ownerOnly && !matchesOwner) {
    return res.status(403).json({ error:'Enter the owner ID and email configured in Comments.' })
  }
  const entry: Entry = {
    page, name:clean(name), email:clean(email), website:normalizedWebsite || '', text:clean(text), parent:clean(parent),
    id:randomUUID(), created:new Date().toISOString(), owner:false,
    status:board.mode === 'review' ? 'pending' : 'published',
    inboxHash:inboxHash(req.get('X-Sudo-Inbox')),
  }
  if (!validPage(page) || !entry.name || entry.name.length > 32 || !entry.text || entry.text.length > 2000 ||
      !singleEmail(entry.email) || normalizedWebsite === null)
    return res.status(400).json({error:'Check your name, email, website and message.'})
  if (!matchesOwner && reserved(board,entry))
    return res.status(403).json({error:'This nickname or email is reserved. Please use your own details.'})
  if (entry.parent && !visible(board,page).some(i => i.id === entry.parent))
    return res.status(400).json({error:'This comment is no longer available.'})
  if (limited(req.ip || 'unknown')) {
    return res.status(429).json({ error:'Please wait a minute before posting again.' })
  }
  if (identity && matchesOwner) {
    entry.name = identity.id
    entry.email = ''
    entry.owner = true
    entry.status = 'published'
  }
  if (!entry.owner) entry.unread = true
  board.items.push(entry)
  save(board)
  if (!entry.owner) notify('notifyComments', board.identity?.email || '', [
    entry.status === 'pending' ? '收到一条待审核评论' : '收到一条新评论',
    '页面 ' + entry.page, '访客 ' + entry.name, '', entry.text,
  ])
  if (entry.owner && entry.parent) {
    const parent = board.items.find(item => item.id === entry.parent)
    if (parent && !parent.owner && parent.email) {
      notify('notifyReplies', parent.email, [entry.name + ' 回复了你', entry.text], entry.page)
    }
  }
  res.status(201).json({ status:entry.status })
}
router.post('/', postComment(false))
router.post('/owner', authMiddleware, postComment(true))

router.use('/admin', authMiddleware)
router.get('/admin/count', (_req,res) => {
  const { items } = read()
  const count = items.filter(item => item.status === 'pending').length
  const unread = items.filter(item => item.unread && item.status === 'published').length
  res.set('Cache-Control','no-store').json({count,unread})
})
router.get('/admin', (_req,res) => {
  const board = read()
  const pages = new Set(board.items.map(item => item.page).filter(page => page.startsWith('/diary/')))
  const diaryTitles: Record<string,string> = {}
  if (pages.size) {
    for (const entry of readDiary()) {
      const page = '/diary/' + entry.id
      if (entry.published && pages.has(page)) {
        diaryTitles[page] = entry.title || Array.from(entry.text.split('\n')[0]).slice(0,36).join('') || entry.date
      }
    }
  }
  const items = board.items.map(({inboxHash,...item}) => item)
  res.set('Cache-Control','no-store').json({ ...board, items, diaryTitles, commentMail:commentMailStatus() })
})
router.put('/admin/identity', (req,res) => {
  const id = clean(req.body?.id)
  const email = clean(req.body?.email)
  if (!identityKey(id) || id.length > 32 || !singleEmail(email) || identityKey(id) === identityKey(email))
    return res.status(400).json({error:'Enter a public ID and a different valid email.'})
  const board = read()
  board.identity = {id,email}
  save(board)
  res.sendStatus(204)
})
router.use('/admin', (_req,res,next) => {
  const board = read()
  if (!board.identity) return res.status(409).json({error:'Set up your owner identity first.'})
  res.locals.board = board
  next()
})
router.put('/admin', (req,res) => {
  const board: Board = res.locals.board
  const mode = req.body?.mode
  if (!['review','open','closed'].includes(mode)) return res.sendStatus(400)
  board.mode = mode
  save(board)
  res.json({mode})
})
router.put('/admin/seen', (req,res) => {
  const board: Board = res.locals.board
  if (!Array.isArray(req.body?.ids)) return res.sendStatus(400)
  const seen = new Set(req.body.ids)
  for (const item of board.items) if (seen.has(item.id)) delete item.unread
  save(board)
  res.sendStatus(204)
})
router.put('/admin/:id', (req,res) => {
  const board: Board = res.locals.board
  const item = board.items.find(i => i.id === req.params.id)
  if (!item) return res.sendStatus(404)
  const status = req.body?.status
  if (!['published','hidden'].includes(status)) return res.sendStatus(400)
  if (status === 'published' && reserved(board,item))
    return res.status(409).json({error:'This guest used a reserved ID or email.'})
  if (status === 'published' && item.parent && !visible(board,item.page).some(i => i.id === item.parent))
    return res.status(409).json({error:'Publish the parent comment first.'})
  item.status = status
  delete item.unread
  save(board)
  res.json({status})
})
router.post('/admin/test-mail', testMail(ownerEmail))
router.post('/admin/:id', (req,res) => {
  const board: Board = res.locals.board
  const item = board.items.find(i => i.id === req.params.id)
  const text = clean(req.body?.text)
  if (!item || !text || text.length > 2000) return res.sendStatus(400)
  if (!validPage(item.page)) return res.status(404).json({error:'Page unavailable'})
  if (!visible(board,item.page).includes(item)) return res.status(409).json({error:'Publish the parent comment first.'})
  if (!board.identity) return res.status(409).json({error:'Set up your owner identity first.'})
  board.items.push({
    id:randomUUID(), page:item.page, parent:item.id, name:board.identity.id,
    email:'', website:'', text, created:new Date().toISOString(), owner:true, status:'published',
  })
  save(board)
  if (!item.owner && item.email) {
    notify('notifyReplies', item.email, [
      item.name + '，你好！', '', '你在 ' + item.page + ' 的评论', item.text,
      '', board.identity.id + ' 回复了你', text,
    ], item.page)
  }
  res.sendStatus(201)
})
router.delete('/admin/:id', (req,res) => {
  const board: Board = res.locals.board
  const remove = new Set([req.params.id])
  board.items = board.items.filter(i => {
    if (remove.has(i.parent)) remove.add(i.id)
    return !remove.has(i.id)
  })
  save(board)
  res.sendStatus(204)
})
export default router
