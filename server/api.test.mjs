import { test, before, after, mock } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import express from 'express'
import bcrypt from 'bcryptjs'
import { parseContributions } from './src/routes/github.ts'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sudoblog-test-'))
const data = path.join(root, 'data')
const images = path.join(root, 'public', 'images')
let server, base, auth

function request(route, method = 'GET', body, headers = {}) {
  const form = body instanceof FormData
  return fetch(base + route, {
    method,
    headers: form ? headers : { 'Content-Type': 'application/json', ...headers },
    body: form ? body : JSON.stringify(body),
  })
}

before(async () => {
  for (const folder of ['server', 'data', 'public/images']) fs.mkdirSync(path.join(root, folder), { recursive: true })
  mock.method(process, 'cwd', () => path.join(root, 'server'))
  process.env.POSTS_DIR = path.join(root, 'posts')
  fs.writeFileSync(path.join(data, 'credentials.json'), JSON.stringify({
    username: 'test', passwordHash: bcrypt.hashSync('test-password', 4),
  }))
  fs.writeFileSync(path.join(data, 'config.json'), JSON.stringify({
    site: { title: 'Demo', avatar: '/images/avatar.jpg' }, smtp: { host: 'mail.local', pass: 'private' },
  }))
  const app = express()
  app.use('/archive', (await import('./src/routes/archive.ts')).default)
  app.use(express.json())
  app.use('/insights', (await import('./src/routes/insights.ts')).default)
  const index = path.join(root,'index.html')
  fs.writeFileSync(index,'<html><head><title>Blog</title></head><body></body></html>')
  app.use('/site',(await import('./src/routes/discovery.ts')).discovery(index))
  for (const route of ['auth', 'config', 'posts', 'images', 'projects']) {
    app.use('/' + route, (await import('./src/routes/' + route + '.ts')).default)
  }
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port
  const login = await request('/auth/login', 'POST', { username: 'test', password: 'test-password' })
  assert.equal(login.status, 200)
  auth = { Authorization: 'Bearer ' + (await login.json()).token }
})

after(() => {
  server?.close()
  mock.restoreAll()
  if (path.dirname(root) === os.tmpdir() && path.basename(root).startsWith('sudoblog-test-')) {
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 })
  }
})

test('public config omits SMTP and saving an empty password preserves the stored secret', async () => {
  assert.equal((await (await request('/config')).json()).smtp, undefined)
  assert.equal((await request('/config/admin')).status, 401)
  const admin = await (await request('/config/admin', 'GET', undefined, auth)).json()
  assert.equal(admin.smtp.host, 'mail.local')
  assert.equal(admin.smtp.pass, '')
  const saved = await request('/config', 'PUT', { smtp: { pass: '', port: 465 } }, auth)
  assert.equal((await saved.json()).smtp.pass, '')
  assert.equal(JSON.parse(fs.readFileSync(path.join(data, 'config.json'))).smtp, undefined)
  assert.equal(JSON.parse(fs.readFileSync(path.join(data, 'smtp.json'))).pass, 'private')
  const reloaded = await (await request('/config/admin', 'GET', undefined, auth)).json()
  assert.equal(reloaded.smtp.port, 465)
  assert.equal(reloaded.smtp.pass, '')
})

test('import honors draft override and preserves anchors, code and published metadata', async () => {
  const content = 'C# and [link](https://example.org/#part)\n\n## Title\n\n    echo "# #"\n'
  const upload = new FormData()
  upload.set('file', new Blob(['---\ntitle: Import\nstatus: publish\n---\n' + content]), 'import.md')
  upload.set('status', 'draft')
  const result = await request('/posts/import', 'POST', upload, auth)
  assert.equal(result.status, 201)
  assert.equal((await result.json()).status, 'draft')
  assert.equal((await request('/posts/import')).status, 404)
  assert.ok(!(await (await request('/posts')).json()).some(p => p.id === 'import'))
  assert.ok((await (await request('/posts', 'GET', undefined, auth)).json()).some(p => p.id === 'import'))
  const detail = await (await request('/posts/import', 'GET', undefined, auth)).json()
  assert.equal(detail.content, content)
  const saved = await request('/posts/import', 'PUT', { status: 'publish', pinned: true }, auth)
  assert.equal(saved.status, 200)
  assert.equal((await (await request('/posts/import')).json()).meta.pinned, true)
})

test('creation uses the editor date and pin', async () => {
  const created = await request('/posts', 'POST', { title: 'Date', date: '2021-01-01', pinned: true }, auth)
  assert.equal(created.status, 201)
  const post = await (await request('/posts/date', 'GET', undefined, auth)).json()
  assert.equal(post.meta.date, '2021-01-01')
  assert.equal(post.meta.pinned, true)
})

test('Chinese project names get unique IDs and cleanup protects site images', async () => {
  const ids = new Set()
  for (const name of ['项目一', '项目二']) {
    const res = await request('/projects', 'POST', {
      name, description: name, image: '/images/project.png', link: 'https://example.org',
    }, auth)
    const { id } = await res.json()
    assert.ok(id)
    ids.add(id)
  }
  assert.equal(ids.size, 2)
  fs.writeFileSync(path.join(data, 'friends.json'), '[{"avatar":"/images/friend.jpg"}]')
  for (const file of ['project.png', 'avatar.jpg', 'friend.jpg', 'unused.png']) fs.writeFileSync(path.join(images, file), '')
  const cleanup = await request('/images/cleanup-unused', 'POST', {}, auth)
  assert.deepEqual((await cleanup.json()).deleted, ['unused.png'])
  assert.equal(fs.readdirSync(images).length, 3)
})

test('calendar uses real activity levels and fails on unexpected markup', () => {
  const result = parseContributions('<h2 id="js-contribution-activity-description">1,234 contributions</h2>' +
    '<td data-date="2025-12-14" data-level="0"></td><td data-level="3" data-date="2025-12-15"></td>')
  assert.equal(result.totalContributions, 1234)
  assert.equal(result.contributions[1][0], 3)
  assert.throws(() => parseContributions('<html></html>'))
})

test('password-only change keeps the username', async () => {
  const changed = await request('/auth/credentials', 'PUT', { newPassword: 'new-test-password' }, auth)
  assert.equal(changed.status, 200)
  assert.equal((await request('/auth/login', 'POST', { username: 'test', password: 'new-test-password' })).status, 200)
})

test('full text, RSS, sitemap and canonical HTML only show published material', async () => {
  for(const status of ['draft','publish']) {
    await request('/posts','POST',{title:status,summary:'Hello & <world>',content:'UniquePhrase <script>alert(1)</script>',status},auth)
  }
  assert.deepEqual((await (await request('/posts?q=uniquephrase')).json()).map(p=>p.id),['publish'])
  for(const route of ['/rss.xml','/sitemap.xml','/']) {
    const text = await (await request('/site'+route)).text()
    assert.ok(text.includes('/posts/publish'))
    assert.ok(!text.includes('/posts/draft'))
    assert.ok(!text.includes('<script>'))
  }
  assert.match(await (await request('/site/rss.xml')).text(),/Hello &amp; &lt;world&gt;/)
  assert.equal((await request('/site/posts/draft')).status,404)
  const page = await (await request('/site/posts/publish')).text()
  assert.ok(page.includes('rel="canonical"'))
  assert.ok(page.includes('&lt;script&gt;'))
})

test('insights deduplicate daily visitors and reject hidden posts',async()=>{
  const visitor = 'a'.repeat(32)
  for(const slug of [undefined,'publish','publish']) assert.equal((await request('/insights','POST',{visitor,slug})).status,200)
  assert.equal((await request('/insights','POST',{visitor,slug:'draft'})).status,404)
  assert.equal((await request('/insights')).status,401)
  const stats = await (await request('/insights','GET',undefined,auth)).json()
  assert.equal(stats.days.length,14)
  assert.equal(stats.days.at(-1).visitors,1)
  assert.equal(stats.days.at(-1).views,3)
  assert.deepEqual(stats.popular,[{slug:'publish',views:2}])
  assert.ok(!fs.readFileSync(path.join(data,'analytics.json'),'utf8').includes(visitor))
})

test('archive roundtrip retains credentials, validates all paths and saves revisions', async()=>{
  fs.writeFileSync(path.join(data,'friends.json'),'[]')
  for (const name of fs.readdirSync(images)) fs.writeFileSync(path.join(images,name),'image bytes')
  assert.equal((await request('/archive')).status,401)
  assert.equal((await request('/archive','POST',{})).status,401)
  const backup = await (await request('/archive','GET',undefined,auth)).json()
  assert.ok(backup.posts.length && backup.images.length)
  assert.doesNotMatch(JSON.stringify(backup),/passwordHash|smtp|private/)
  const old = fs.readFileSync(path.join(data,'credentials.json'),'utf8')
  await request('/posts/publish','PUT',{content:'New copy'},auth)
  assert.equal((await request('/archive/versions/publish')).status,401)
  const versions = await (await request('/archive/versions/publish','GET',undefined,auth)).json()
  assert.match(versions[0].content,/UniquePhrase/)
  const invalid = {...backup,images:[...backup.images,{name:'../file.png',body:'eA=='}]}
  assert.equal((await request('/archive','POST',invalid,auth)).status,400)
  assert.match(fs.readFileSync(path.join(root,'posts/publish.md'),'utf8'),/New copy/)
  const untrusted = {...backup,friends:[{id:'x',name:'Bad link',url:'javascript:void(0)'}]}
  assert.equal((await request('/archive','POST',untrusted,auth)).status,400)
  const originalConfig = fs.readFileSync(path.join(data,'config.json'),'utf8')
  const write = fs.writeFileSync
  let failOnce = true
  const failure = mock.method(fs,'writeFileSync',(dest,...args)=>{
    if (failOnce && dest === path.join(root,'posts/publish.md')) {
      failOnce = false
      throw Error('Simulated write failure')
    }
    return write(dest,...args)
  })
  try {
    const changed = {...backup,site:{...backup.site,title:'Interrupted import'}}
    assert.equal((await request('/archive','POST',changed,auth)).status,500)
    assert.equal(fs.readFileSync(path.join(data,'config.json'),'utf8'),originalConfig)
    assert.match(fs.readFileSync(path.join(root,'posts/publish.md'),'utf8'),/New copy/)
  } finally { failure.mock.restore() }
  fs.unlinkSync(path.join(images,backup.images[0].name))
  assert.equal((await request('/archive','POST',backup,auth)).status,200)
  assert.match(fs.readFileSync(path.join(root,'posts/publish.md'),'utf8'),/UniquePhrase/)
  assert.equal(fs.readFileSync(path.join(images,backup.images[0].name),'utf8'),'image bytes')
  assert.equal(fs.readFileSync(path.join(data,'credentials.json'),'utf8'),old)
})

test('generated banner can be applied alone and cleared without modifying site fields', async () => {
  const before = await (await request('/config')).json()
  const preview = await request('/config/ascii','POST',{text:'HELLO'},auth)
  assert.equal(preview.status,200)
  const {ascii} = await preview.json()
  assert.ok(ascii.trim().length > 10)
  for (const asciiBanner of [ascii,'']) {
    assert.equal((await request('/config','PUT',{asciiBanner},auth)).status,200)
    const after = await (await request('/config')).json()
    assert.equal(after.asciiBanner,asciiBanner)
    assert.deepEqual(after.site,before.site)
  }
})

test('project pins sort first, survive edits and preserve original order when cleared', async () => {
  const list = async () => (await (await request('/projects')).json()).map(p => p.id)
  const {id} = await (await request('/projects','POST',{
    name:'Pin demo', description:'Example', link:'https://example.org', pinned:true
  },auth)).json()
  const route = '/projects/'+id
  assert.equal((await list())[0],id)
  assert.equal((await request(route,'PUT',{pinned:false})).status,401)
  const edited = await request(route,'PUT',{name:'Edited'},auth)
  assert.equal((await edited.json()).pinned,true)
  await request(route,'PUT',{pinned:false},auth)
  const order = await list()
  assert.equal(order.at(-1),id)
  await request(route,'PUT',{pinned:true},auth)
  assert.equal((await list())[0],id)
  await request(route,'PUT',{pinned:false},auth)
  assert.deepEqual(await list(),order)
})

test('gear is public, writable only by admin and restored with the content backup',async()=>{
  const gear = [{category:'sports',name:'Runner',specs:'Green',notes:'Lightweight',image:'https://example.org/image.webp',link:'https://example.org/product'}]
  assert.equal((await request('/config','PUT',{gear})).status,401)
  assert.equal((await request('/config','PUT',{gear},auth)).status,200)
  const backup = await (await request('/archive','GET',undefined,auth)).json()
  assert.deepEqual(backup.gear,gear)
  const invalid = [{...gear[0],link:'javascript:void(0)'}]
  assert.equal((await request('/config','PUT',{gear:invalid},auth)).status,400)
  assert.equal((await request('/archive','POST',{...backup,gear:invalid},auth)).status,400)
  await request('/config','PUT',{gear:[]},auth)
  assert.equal((await request('/archive','POST',backup,auth)).status,200)
  assert.deepEqual((await (await request('/config')).json()).gear,gear)
})
