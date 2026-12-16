import { Router } from 'express'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

const UPLOAD_DIR = path.resolve(process.cwd(), '..', 'public', 'images')
const POSTS_DIR = process.env.POSTS_DIR || path.resolve(process.cwd(), '..', 'posts')

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'])

interface PostUsage {
  slug: string
  title: string
  status: string
}

/** Scan site data and posts and build a map: filename → list of posts that use it */
function buildUsageMap(): Map<string, PostUsage[]> {
  const usage = new Map<string, PostUsage[]>()

  const imgRe = /\/images\/([\w.-]+\.(?:jpg|jpeg|png|gif|webp|svg))/gi
  function record(source: string, owner: PostUsage) {
    const filenames = new Set(Array.from(source.matchAll(imgRe), m => m[1].toLowerCase()))
    for (const filename of filenames) {
      if (!usage.has(filename)) usage.set(filename, [])
      usage.get(filename)!.push(owner)
    }
  }

  const dataDir = path.resolve(process.cwd(), '..', 'data')
  for (const [slug, title] of Object.entries({ config: 'Site settings', friends: 'Friends', projects: 'Projects' })) {
    const file = path.join(dataDir, slug + '.json')
    if (fs.existsSync(file)) {
      const data = JSON.parse(fs.readFileSync(file, 'utf-8'))
      record(JSON.stringify(data), { slug, title, status: 'site' })
    }
  }
  if (fs.existsSync(POSTS_DIR)) {
    for (const file of fs.readdirSync(POSTS_DIR).filter(f => f.endsWith('.md'))) {
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf-8')
      const { data } = matter(raw)
      const slug = file.slice(0, -3)
      record(raw, { slug, title: data.title || slug, status: data.status || 'draft' })
    }
  }
  return usage
}

// GET /api/images — list all uploaded images with usage info
router.get('/', authMiddleware, (_req, res) => {
  try {
    const usageMap = buildUsageMap()

    if (!fs.existsSync(UPLOAD_DIR)) {
      res.json([])
      return
    }

    const files = fs.readdirSync(UPLOAD_DIR)
    const images = files
      .filter((f) => IMAGE_EXTS.has(path.extname(f).toLowerCase()))
      .map((filename) => {
        const stat = fs.statSync(path.join(UPLOAD_DIR, filename))
        const usedBy = usageMap.get(filename.toLowerCase()) || []
        return {
          filename,
          url: `/images/${filename}`,
          size: stat.size,
          modifiedAt: stat.mtime.toISOString(),
          usedBy,
        }
      })
      .sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime())

    res.json(images)
  } catch (err) {
    res.status(500).json({ error: 'Failed to list images' })
  }
})

// DELETE /api/images/:filename — delete an uploaded image
router.delete('/:filename', authMiddleware, (req, res) => {
  const { filename } = req.params

  // Prevent path traversal
  if (!/^[\w.-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename' })
    return
  }

  const filepath = path.join(UPLOAD_DIR, filename)

  // Ensure resolved path is still within UPLOAD_DIR
  if (!filepath.startsWith(UPLOAD_DIR)) {
    res.status(400).json({ error: 'Invalid filename' })
    return
  }

  if (!fs.existsSync(filepath)) {
    res.status(404).json({ error: 'File not found' })
    return
  }

  try {
    fs.unlinkSync(filepath)
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete file' })
  }
})

// POST /api/images/batch-delete — delete multiple images
router.post('/batch-delete', authMiddleware, (req, res) => {
  const { filenames } = req.body

  if (!Array.isArray(filenames) || filenames.length === 0) {
    res.status(400).json({ error: 'filenames must be a non-empty array' })
    return
  }

  const deleted: string[] = []
  const failed: string[] = []

  for (const filename of filenames) {
    // Prevent path traversal
    if (!/^[\w.-]+$/.test(filename)) {
      failed.push(filename)
      continue
    }

    const filepath = path.join(UPLOAD_DIR, filename)

    if (!filepath.startsWith(UPLOAD_DIR)) {
      failed.push(filename)
      continue
    }

    try {
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath)
        deleted.push(filename)
      } else {
        failed.push(filename)
      }
    } catch {
      failed.push(filename)
    }
  }

  res.json({ deleted, failed, count: deleted.length })
})

// POST /api/images/cleanup-unused — delete all unused images
router.post('/cleanup-unused', authMiddleware, (_req, res) => {
  try {
    const usageMap = buildUsageMap()

    if (!fs.existsSync(UPLOAD_DIR)) {
      res.json({ deleted: [], count: 0 })
      return
    }

    const files = fs.readdirSync(UPLOAD_DIR)
    const deleted: string[] = []
    const failed: string[] = []

    for (const filename of files) {
      if (!IMAGE_EXTS.has(path.extname(filename).toLowerCase())) continue

      const usedBy = usageMap.get(filename.toLowerCase())
      if (usedBy && usedBy.length > 0) continue // Skip used images

      const filepath = path.join(UPLOAD_DIR, filename)
      if (!filepath.startsWith(UPLOAD_DIR)) continue

      try {
        fs.unlinkSync(filepath)
        deleted.push(filename)
      } catch {
        failed.push(filename)
      }
    }

    res.json({ deleted, failed, count: deleted.length })
  } catch (err) {
    console.error('Error cleaning up unused images:', err)
    res.status(500).json({ error: 'Failed to clean up unused images' })
  }
})

export default router
