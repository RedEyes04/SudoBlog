import { validGear, validDisplaySettings } from './config.js'
import { parseDiary, readDiary } from './diary.js'
import { noticeFile, parseNotices, readNotices } from '../utils/notices.js'
import express, { Router } from 'express'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { authMiddleware } from '../middleware/auth.js'
export function postsDir(): string {
  return process.env.POSTS_DIR || path.resolve(process.cwd(), '..', 'posts')
}

const router = Router()
const data = path.resolve(process.cwd(), '../data')
const images = path.resolve(process.cwd(), '../public/images')
const config = path.join(data, 'config.json')
const image = /\.(png|gif|jpe?g|webp|svg)$/i
const markdown = /\.md$/
const read = (file: string, fallback: unknown) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : fallback
const versions = (slug: string) => path.join(data, 'versions', createHash('sha256').update(slug).digest('hex') + '.json')
export function remember(slug: string, raw: string) {
  const file = versions(slug)
  const list = read(file, [])
  if (list[0]?.raw === raw) return
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify([{ time: Date.now(), raw }, ...list.slice(0, 14)]))
}

router.use(authMiddleware)
router.use((_req,res,next) => {
  res.set('Cache-Control','no-store')
  next()
})
router.get('/versions/:slug', (req, res) => {
  res.json(read(versions(req.params.slug), []).map(({ time, raw }: {time: number, raw: string}) => {
    const { content, data } = matter(raw)
    return { time, content, meta: data }
  }))
})

function entries(dir: string, ext: RegExp) {
  return (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : [])
    .filter(f => f.isFile() && ext.test(f.name))
    .map(f => ({ name: f.name, body: fs.readFileSync(path.join(dir, f.name), 'base64') }))
}
const keys = ['title','username','hostname','avatar','thumbnail','name','bio','bioEn','beian','twikooEnvId','githubUsername','navMode','navBrand','homeTitle','pageTitleTemplate','favicon']
const publicSite = (site: Record<string,unknown>) => ({
  ...Object.fromEntries(keys.filter(k => typeof site[k] === 'string').map(k => [k,site[k]])),
  navHint: site.navHint,
  navItems: Array.isArray(site.navItems) ? site.navItems.map(({ mode, label, visible }) => ({ mode, label, visible })) : undefined,
})
router.get('/', (_req,res) => {
  const settings = read(config, {})
  res.attachment('sudoblog-' + new Date().toISOString().slice(0,10) + '.json').json({
    format: 'sudoblog/1', gear: settings.gear || [], site: publicSite(settings.site || {title:'SudoBlog'}), asciiBanner: settings.asciiBanner || '',
    friends: read(path.join(data,'friends.json'), []), projects: read(path.join(data,'projects.json'), []),
    posts: entries(postsDir(), markdown), images: entries(images, image), diary: readDiary(), notices: readNotices(),
  })
})

// Merge files by name. Validate the entire archive before the first write.
router.post('/', express.json({limit:'100mb'}), (req,res) => {
  const changes = new Map<string, Buffer>()
  const originals = new Map<string, Buffer | null>()
  const b = req.body
  try {
    if (!validDisplaySettings(b.site) || b.format !== 'sudoblog/1' || typeof b.site?.title !== 'string' || typeof b.asciiBanner !== 'string') throw Error()
    const current = read(config, {})
    if (b.notices !== undefined) changes.set(noticeFile, Buffer.from(JSON.stringify(parseNotices(b.notices), null, 2)))
    if (b.diary !== undefined) {
      changes.set(path.join(data, 'diary.json'), Buffer.from(JSON.stringify(parseDiary(b.diary), null, 2)))
    }
    if (b.gear !== undefined) {
      if (!validGear(b.gear)) throw Error()
      current.gear = b.gear
    }
    changes.set(config, Buffer.from(JSON.stringify({ ...current, site: publicSite(b.site), asciiBanner:b.asciiBanner },null,2)))
    for (const key of ['friends','projects']) {
      const ids = new Set<string>()
      if (!Array.isArray(b[key])) throw Error()
      for (const item of b[key]) {
        if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) || typeof item.name !== 'string') throw Error()
        ids.add(item.id)
        const link = new URL(key === 'friends' ? item.url : item.link)
        if (!['https:', 'http:'].includes(link.protocol)) throw Error()
        if (key === 'projects' && !Array.isArray(item.tech)) throw Error()
      }
      changes.set(path.join(data,key+'.json'),Buffer.from(JSON.stringify(b[key],null,2)))
    }
    for (const [dir, files, ext] of [[postsDir(), b.posts, markdown],[images,b.images,image]] as const) {
      if (!Array.isArray(files)) throw Error()
      for (const {name, body} of files) {
        if (typeof name !== 'string' || !ext.test(name) || /[\\/:*?"<>|\x00-\x1f]|\.\.|^\./.test(name)
          || typeof body !== 'string' || !body) throw Error()
        const dest = path.join(dir,name)
        const bytes = Buffer.from(body,'base64')
        if (changes.has(dest) || bytes.toString('base64') !== body) throw Error()
        if (ext === markdown) {
          const raw = bytes.toString('utf8')
          if (!/^---\r?\n/.test(raw) || typeof matter(raw).data.title !== 'string') throw Error()
        }
        changes.set(dest, bytes)
      }
    }
    for (const dest of changes.keys()) {
      const stat = fs.lstatSync(dest,{throwIfNoEntry:false})
      if (stat && !stat.isFile()) throw Error()
      originals.set(dest,stat ? fs.readFileSync(dest) : null)
    }
  } catch {
    return res.status(400).json({error:'Invalid backup. No files changed.'})
  }
  const written: string[] = []
  try {
    for (const [dest, bytes] of changes) {
      fs.mkdirSync(path.dirname(dest), {recursive:true})
      const old = originals.get(dest)
      if (old?.equals(bytes)) continue
      if (old && markdown.test(dest)) remember(path.basename(dest,'.md'),old.toString('utf8'))
      written.push(dest)
      fs.writeFileSync(dest, bytes)
    }
    res.json({ files: written.length })
  } catch {
    for (const dest of written.reverse()) {
      const old = originals.get(dest)
      if (old) fs.writeFileSync(dest, old)
      else fs.rmSync(dest,{force:true})
    }
    res.status(500).json({error:'Unable to restore files.'})
  }
})
export default router
