import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()
const file = path.resolve(process.cwd(), '../data/diary.json')

interface Entry {
  id: string
  date: string
  title?: string
  text: string
  carrier: 'auto' | 'bird' | 'plane' | 'star'
  published: boolean
  publishedAt?: string
}

function validEntry(entry: Entry) {
  if (!entry || typeof entry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) return false
  const date = new Date(entry.date)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === entry.date &&
    (entry.title === undefined || (typeof entry.title === 'string' && entry.title.length <= 80)) &&
    typeof entry.text === 'string' && entry.text.trim().length > 0 && entry.text.length <= 2000 &&
    ['auto', 'bird', 'plane', 'star'].includes(entry.carrier) && typeof entry.published === 'boolean'
}

export function parseDiary(value: unknown): Entry[] {
  if (!Array.isArray(value)) throw Error('Invalid diary')
  const ids = new Set<string>()
  return value.map(entry => {
    if (!validEntry(entry) || typeof entry.id !== 'string' || !/^[a-f0-9-]{36}$/.test(entry.id) || ids.has(entry.id)) {
      throw Error('Invalid diary entry')
    }
    const { id, date, title, text, carrier, published, publishedAt } = entry
    if (publishedAt !== undefined && (typeof publishedAt !== 'string' || !Number.isFinite(Date.parse(publishedAt)))) throw Error('Invalid publish time')
    ids.add(id)
    return { id, date, title, text, carrier, published, publishedAt }
  })
}

export function readDiary() {
  if (!fs.existsSync(file)) return []
  return parseDiary(JSON.parse(fs.readFileSync(file, 'utf8'))).sort((a, b) => b.date.localeCompare(a.date))
}

function saveDiary(entries: Entry[]) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = file + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(entries, null, 2), { mode: 0o600 })
  fs.renameSync(tmp, file)
}

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

router.get('/', (req, res) => {
  const entries = readDiary().filter(entry => entry.published).map(({ publishedAt, ...entry }) => entry)
  res.json(req.query.recent === '1' ? entries.slice(0, 8) : entries)
})

router.use(authMiddleware)
router.get('/admin', (_req, res) => res.json(readDiary()))
router.post('/', (req, res) => {
  if (!validEntry(req.body)) return res.status(400).json({ error: 'Invalid diary entry' })
  const { date, title, text, published, carrier } = req.body
  const entry = { id: randomUUID(), date, title: title?.trim(), text: text.trim(), published, carrier,
    publishedAt: published ? new Date().toISOString() : undefined }
  saveDiary([entry, ...readDiary()])
  res.status(201).json(entry)
})

router.put('/:id', (req, res) => {
  if (!validEntry(req.body)) return res.status(400).json({ error: 'Invalid diary entry' })
  const entries = readDiary()
  const index = entries.findIndex(entry => entry.id === req.params.id)
  if (index < 0) return res.status(404).json({ error: 'Diary entry not found' })
  const { date, title, text, published, carrier } = req.body
  const publishedAt = published && !entries[index].published ? new Date().toISOString() : entries[index].publishedAt
  entries[index] = { id: req.params.id, date, title: title?.trim(), text: text.trim(), published, carrier, publishedAt }
  saveDiary(entries)
  res.json(entries[index])
})

router.delete('/:id', (req, res) => {
  const entries = readDiary()
  const remaining = entries.filter(entry => entry.id !== req.params.id)
  if (remaining.length === entries.length) return res.status(404).json({ error: 'Diary entry not found' })
  saveDiary(remaining)
  res.sendStatus(204)
})

export default router
