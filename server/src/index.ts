import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import authRoutes from './routes/auth.js'
import postsRoutes from './routes/posts.js'
import uploadRoutes from './routes/upload.js'
import friendsRoutes from './routes/friends.js'
import configRoutes, { readSiteConfig } from './routes/config.js'
import imagesRoutes from './routes/images.js'
import githubRoutes from './routes/github.js'
import projectsRoutes from './routes/projects.js'
import diaryRoutes from './routes/diary.js'
import notifications from './routes/notifications.js'

import comments from './routes/comments.js'
import insights from './routes/insights.js'
import archive from './routes/archive.js'
import { discovery } from './routes/discovery.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY)
const PORT = parseInt(process.env.PORT || '3456', 10)

// Middleware
app.use(cors())
app.use(cookieParser())
app.use('/api/archive', archive)
app.use(express.json({ limit: '6mb' }))

// Serve uploaded images
app.use('/images', express.static(path.resolve(__dirname, '..', '..', 'public', 'images'), {
  setHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox")
  },
}))

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/posts', postsRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/friends', friendsRoutes)
app.use('/api/config', configRoutes)
app.use('/api/images', imagesRoutes)
app.use('/api/github', githubRoutes)
app.use('/api/projects', projectsRoutes)
app.use('/api/diary', diaryRoutes)
app.use('/api/notifications', notifications)
app.use('/api/comments', comments)
app.use('/api/insights', insights)
// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Serve frontend static files (built into container)
const frontendPath = path.resolve(__dirname, '..', 'public')
app.use(discovery(path.join(frontendPath,'index.html')))
app.use(express.static(frontendPath))
// Preserve the SPA for admin routes and show the pixel error page with a real 404 elsewhere.
app.get('*', (req, res) => {
  const admin = readSiteConfig().admin?.path || '/admin'
  const known = req.path === admin || req.path.startsWith(admin + '/') ||
    ['/about','/friends','/guestbook','/gear','/projects','/posts'].includes(req.path)
  res.status(known ? 200 : 404).sendFile(path.join(frontendPath, 'index.html'))
})

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`)
  console.log(`📝 Posts directory: ${process.env.POSTS_DIR || '../posts'}`)
})
