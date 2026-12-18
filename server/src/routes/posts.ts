import { Router } from 'express'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import multer from 'multer'
import { authMiddleware, type AuthRequest } from '../middleware/auth.js'
import { slugify } from '../utils/slugify.js'

import { postsDir, remember } from './archive.js'
export { postsDir }

const router = Router()

/** Sanitize filename to prevent path traversal */
function safeSlug(id: string): string {
  if (id.includes('..') || id.includes('/') || id.includes('\\')) {
    throw new Error('Invalid post identifier')
  }
  return id.replace(/\.md$/, '')
}

/** Normalize gray-matter date (can be Date object or string) to YYYY-MM-DD */
export function toDateStr(v: unknown): string {
  if (v instanceof Date) return v.toISOString().split('T')[0]
  if (typeof v === 'string') return v
  return ''
}

interface PostMeta {
  publishedAt?: string
  title: string
  date: string
  subtitle?: string
  summary?: string
  tags?: string[]
  cover?: string
  status?: 'publish' | 'draft'
  pinned?: boolean
}

// Public reads only include published posts. Admin clients send a bearer token.
router.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next()
  res.vary('Authorization')
  res.set('Cache-Control', 'no-store')
  if (req.headers.authorization) return authMiddleware(req, res, next)
  next()
})

router.get('/', (req: AuthRequest, res) => {
  try {
    const dir = postsDir()
    if (!fs.existsSync(dir)) {
      res.json([])
      return
    }

    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'))
    const posts = files
      .map((file) => {
        const raw = fs.readFileSync(path.join(dir, file), 'utf-8')
        const { data, content } = matter(raw)
        const term = String(req.query.q || '').trim().toLowerCase()
        if (term && ![file, data.title, data.subtitle, data.summary, data.tags, content].some(v => String(v || '').toLowerCase().includes(term))) return null
        return {
          id: file.replace(/\.md$/, ''),
          title: data.title || 'Untitled',
          date: toDateStr(data.date),
          subtitle: data.subtitle || '',
          summary: data.summary || '',
          tags: data.tags || [],
          cover: data.cover || '',
          status: data.status || 'draft',
          pinned: data.pinned === true || data.pinned === 'true',
        }
      })
      .filter((post): post is NonNullable<typeof post> => !!post && (!!req.user || post.status === 'publish'))
      .sort((a, b) => {
        // Pinned posts first
        if (a.pinned && !b.pinned) return -1
        if (!a.pinned && b.pinned) return 1
        // Then by date descending
        return b.date.localeCompare(a.date)
      })

    res.json(posts)
  } catch (err) {
    console.error('Error listing posts:', err)
    res.status(500).json({ error: 'Failed to list posts' })
  }
})

/** GET /api/posts/:id — Get single post with full content */
router.get('/:id', (req: AuthRequest, res) => {
  try {
    const slug = safeSlug(req.params.id)
    const filePath = path.join(postsDir(), `${slug}.md`)

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Post not found' })
      return
    }

    const raw = fs.readFileSync(filePath, 'utf-8')
    const { data, content } = matter(raw)
    if (!req.user && data.status !== 'publish') {
      res.status(404).json({ error: 'Post not found' })
      return
    }

    res.json({
      id: slug,
      title: data.title || '',
      content,
      meta: {
        date: toDateStr(data.date),
        pinned: data.pinned === true || data.pinned === 'true',
        subtitle: data.subtitle || '',
        summary: data.summary || '',
        tags: data.tags || [],
        cover: data.cover || '',
        status: data.status || 'draft',
      },
    })
  } catch (err) {
    if (err instanceof Error && err.message === 'Invalid post identifier') {
      res.status(400).json({ error: err.message })
      return
    }
    console.error('Error getting post:', err)
    res.status(500).json({ error: 'Failed to get post' })
  }
})

/** POST /api/posts — Create a new post */
router.post('/', authMiddleware, (req, res) => {
  try {
    const { title, content = '', tags = [], cover = '', status = 'draft', subtitle = '', summary = '' } = req.body

    if (!title) {
      res.status(400).json({ error: 'Title is required' })
      return
    }

    const slug = slugify(title)
    const date = toDateStr(req.body.date) || new Date().toISOString().split('T')[0]

    const meta: PostMeta = {
      title,
      date,
      status,
      ...(status === 'publish' ? { publishedAt:new Date().toISOString() } : {}),
      pinned: req.body.pinned === true,
      tags,
    }
    if (subtitle) meta.subtitle = subtitle
    if (summary) meta.summary = summary
    if (cover) meta.cover = cover

    const fileContent = matter.stringify(content.trim(), meta)
    const filePath = path.join(postsDir(), `${slug}.md`)

    // Ensure posts directory exists
    const dir = postsDir()
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }

    if (fs.existsSync(filePath)) {
      res.status(409).json({ error: 'A post with this slug already exists. Try a different title.' })
      return
    }

    fs.writeFileSync(filePath, fileContent, 'utf-8')

    res.status(201).json({
      id: slug,
      title,
      date,
      status,
    })
  } catch (err) {
    console.error('Error creating post:', err)
    res.status(500).json({ error: 'Failed to create post' })
  }
})

/** PUT /api/posts/:id — Update a post */
router.put('/:id', authMiddleware, (req, res) => {
  try {
    const slug = safeSlug(req.params.id)
    const filePath = path.join(postsDir(), `${slug}.md`)

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Post not found' })
      return
    }

    const {
      title,
      content,
      tags,
      cover,
      status,
      date,
      subtitle,
      summary,
      pinned,
    } = req.body

    // Read existing file to merge frontmatter
    const raw = fs.readFileSync(filePath, 'utf-8')
    const existing = matter(raw)

    const meta: PostMeta = {
      ...existing.data,
      title: title ?? existing.data.title ?? 'Untitled',
      date: date ?? toDateStr(existing.data.date),
      subtitle: subtitle ?? existing.data.subtitle ?? '',
      summary: summary ?? existing.data.summary ?? '',
      tags: tags ?? existing.data.tags ?? [],
      cover: cover ?? existing.data.cover ?? '',
      status: status ?? existing.data.status ?? 'draft',
      pinned: pinned ?? existing.data.pinned ?? false,
    }

    if (meta.status === 'publish' && existing.data.status !== 'publish') meta.publishedAt = new Date().toISOString()
    const newContent = content !== undefined ? content.trim() : existing.content
    const fileContent = matter.stringify(newContent, meta)

    if (raw !== fileContent) remember(slug,raw)
    fs.writeFileSync(filePath, fileContent, 'utf-8')

    res.json({
      id: slug,
      title: meta.title,
      date: meta.date,
      status: meta.status,
    })
  } catch (err) {
    if (err instanceof Error && err.message === 'Invalid post identifier') {
      res.status(400).json({ error: err.message })
      return
    }
    console.error('Error updating post:', err)
    res.status(500).json({ error: 'Failed to update post' })
  }
})

/** DELETE /api/posts/:id — Delete a post */
router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const slug = safeSlug(req.params.id)
    const filePath = path.join(postsDir(), `${slug}.md`)

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Post not found' })
      return
    }

    fs.unlinkSync(filePath)

    res.json({ success: true })
  } catch (err) {
    if (err instanceof Error && err.message === 'Invalid post identifier') {
      res.status(400).json({ error: err.message })
      return
    }
    console.error('Error deleting post:', err)
    res.status(500).json({ error: 'Failed to delete post' })
  }
})

/** POST /api/posts/import — Import a Markdown file as a new post */
const importUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })

router.post('/import', authMiddleware, importUpload.single('file'), (req, res) => {
  try {
    const file = req.file
    if (!file) {
      res.status(400).json({ error: 'Choose a Markdown file to import.' })
      return
    }

    const raw = file.buffer.toString('utf-8')
    const parsed = matter(raw)

    // Keep Markdown, code, anchors and editor HTML intact on disk.
    const content = parsed.content
    const bodyStatus = req.body.status as string | undefined
    const forceSlug = req.body.slug as string | undefined

    // Normalize frontmatter
    const title = parsed.data.title?.trim()
      || file.originalname.replace(/\.md$/i, '').replace(/[-_]/g, ' ')
      || 'Untitled'

    const slug = forceSlug ? safeSlug(forceSlug) : slugify(title)
    const date = toDateStr(parsed.data.date) || new Date().toISOString().split('T')[0]
    const status: 'publish' | 'draft' =
      bodyStatus === 'draft' || bodyStatus === 'publish' ? bodyStatus
      : parsed.data.status === 'publish' ? 'publish'
      : 'draft'

    const meta: PostMeta = {
      ...parsed.data,
      title,
      date,
      status,
      subtitle: parsed.data.subtitle || '',
      summary: parsed.data.summary || '',
      tags: Array.isArray(parsed.data.tags) ? parsed.data.tags : (parsed.data.tags ? [parsed.data.tags] : []),
      cover: parsed.data.cover || '',
      pinned: parsed.data.pinned === true || parsed.data.pinned === 'true' || false,
    }
    if (status === 'publish') meta.publishedAt = new Date().toISOString()
    else delete meta.publishedAt

    const filePath = path.join(postsDir(), `${slug}.md`)

    // Check for slug conflict
    if (fs.existsSync(filePath)) {
      res.status(409).json({ error: `The slug "${slug}" is already in use. Choose a different title or slug.` })
      return
    }

    // Ensure posts directory exists
    const dir = postsDir()
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

    const fileContent = matter.stringify(content, meta)
    fs.writeFileSync(filePath, fileContent, 'utf-8')

    res.status(201).json({
      id: slug,
      title: meta.title,
      date: meta.date,
      status: meta.status,
      pinned: meta.pinned,
    })
  } catch (err) {
    if (err instanceof Error && err.message === 'Invalid post identifier') {
      res.status(400).json({ error: err.message })
      return
    }
    console.error('Error importing post:', err)
    res.status(500).json({ error: 'Unable to import the post.' })
  }
})

export default router
