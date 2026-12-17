import { Router, type Request } from 'express'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { postsDir, toDateStr } from './posts.js'
import { readSiteConfig } from './config.js'

const escape = (value: unknown) => String(value ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
  .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')

function catalog(req: Request) {
  const base = new URL(process.env.SITE_URL || req.protocol + '://' + req.get('host')).origin
  const { site } = readSiteConfig()
  const dir = postsDir()
  const posts = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(f => f.endsWith('.md')).flatMap(file => {
    const { data, content } = matter(fs.readFileSync(path.join(dir, file), 'utf8'))
    if (data.status !== 'publish') return []
    const slug = file.slice(0,-3)
    return [{ slug, url: base + '/posts/' + encodeURIComponent(slug), title: data.title || slug,
      description: data.summary || data.subtitle || content.replace(/<[^>]*>/g,'').slice(0,180),
      date: toDateStr(data.date), content, cover: data.cover }]
  }).sort((a,b) => b.date.localeCompare(a.date))
  return { site, base, title: site.title || 'SudoBlog', description: site.bioEn || site.bio || site.title, posts }
}

export function discovery(index: string) {
  const router = Router()
  router.get('/rss.xml', (req, res) => {
    const { base, title, description, posts } = catalog(req)
    res.type('application/rss+xml').send('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'
      + escape(title) + '</title><link>' + escape(base) + '/</link><description>' + escape(description) + '</description>'
      + posts.map(p => '<item><title>' + escape(p.title) + '</title><link>' + escape(p.url) + '</link><guid>'
        + escape(p.url) + '</guid><description>' + escape(p.description) + '</description>'
        + (Number.isFinite(Date.parse(p.date)) ? '<pubDate>' + new Date(p.date).toUTCString() + '</pubDate>' : '') + '</item>').join('')
      + '</channel></rss>')
  })
  router.get('/sitemap.xml', (req, res) => {
    const {base, posts} = catalog(req)
    res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
      + [base + '/', ...posts.map(p => p.url)].map(url => '<url><loc>' + escape(url) + '</loc></url>').join('') + '</urlset>')
  })
  router.get('/robots.txt', (req, res) => res.type('text').send('User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + catalog(req).base + '/sitemap.xml\n'))
  router.get(['/', '/posts/:slug'], (req, res, next) => {
    const dev = !fs.existsSync(index)
    if (dev && req.path === '/') return next()
    const { site, title, description, base, posts } = catalog(req)
    const post = posts.find(p => p.slug === req.params.slug)
    const missing = req.path !== '/' && !post
    const page = missing ? '404' : post?.title
    const name = escape(page ? (site.pageTitleTemplate?.trim() || '{page} · {site}')
      .replace(/\{(page|site)\}/g, (_, key) => key === 'page' ? page : title)
      : site.homeTitle?.trim() || title)
    const desc = escape(post?.description || description)
    const url = escape(post?.url || base + '/')
    let cover = ''
    if (post?.cover) {
      try {
        const image = new URL(post.cover,base)
        if (['http:','https:'].includes(image.protocol)) cover = escape(image.href)
      } catch { /* An invalid cover should not hide the article. */ }
    }
    const html = fs.readFileSync(dev ? path.resolve(process.cwd(),'../frontend/index.html') : index, 'utf8')
    const meta = '<title>' + name + '</title><meta name="description" content="' + desc + '"><link rel="canonical" href="' + url
      + '"><meta property="og:url" content="' + url + '"><meta property="og:title" content="' + name + '"><meta property="og:description" content="'
      + desc + '"><meta property="og:type" content="' + (post ? 'article' : 'website') + '">' + (cover ? '<meta property="og:image" content="' + cover + '">' : '')
    const fallback = post ? '<article><h1>' + escape(post.title) + '</h1><pre>' + escape(post.content) + '</pre></article>'
      : posts.map(p => '<a href="' + escape(p.url) + '">' + escape(p.title) + '</a>').join(' ')
    res.status(missing ? 404 : 200).send(html
      .replace(/<link rel="icon"[^>]*>/, tag => site.favicon ? '<link rel="icon" href="' + escape(site.favicon) + '">' : tag)
      .replace(/<title>.*?<\/title>/, () => meta)
      .replace('</body>', () => '<noscript>' + fallback + '</noscript></body>'))
  })
  return router
}
