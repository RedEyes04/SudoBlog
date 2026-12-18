import { test, before, after, mock } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import express from 'express'
import nodemailer from 'nodemailer'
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
  for (const route of ['auth', 'config', 'posts', 'images', 'projects', 'comments', 'friends', 'diary', 'notifications']) {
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

test('diary drafts stay private through publishing, backup and restore', async () => {
  const draft = { date: '2026-03-01', carrier: 'bird', text: 'Private note', published: false }
  assert.equal((await request('/diary/admin')).status, 401)
  assert.equal((await request('/diary', 'POST', draft)).status, 401)
  assert.equal((await request('/diary', 'POST', { ...draft, date: '2026-02-29' }, auth)).status, 400)
  assert.equal((await request('/diary', 'POST', { ...draft, title: 'a'.repeat(81) }, auth)).status, 400)
  const { id } = await (await request('/diary', 'POST', draft, auth)).json()
  assert.equal((await (await request('/diary/admin','GET',undefined,auth)).json())[0].text, draft.text)
  const backup = await (await request('/archive', 'GET', undefined, auth)).json()
  assert.equal(backup.diary[0].id, id)
  const published = { ...draft, title: 'Sky mail', text: 'Hello\nworld', published: true }
  assert.equal((await request('/diary/' + id, 'PUT', published)).status, 401)
  assert.equal((await request('/diary/' + id, 'PUT', published, auth)).status, 200)
  const oldBackup = { ...backup }
  delete oldBackup.diary
  assert.equal((await request('/archive', 'POST', oldBackup, auth)).status, 200)
  assert.deepEqual(await (await request('/diary?recent=1')).json(), [{ id, ...published }])
  assert.equal((await (await request('/archive', 'GET', undefined, auth)).json()).diary[0].title, published.title)
  assert.equal((await request('/archive', 'POST', backup, auth)).status, 200)
  assert.deepEqual(await (await request('/diary')).json(), [])
  assert.deepEqual(await (await request('/diary?recent=1')).json(), [])
  assert.equal((await request('/diary/' + id, 'DELETE')).status, 401)
  assert.equal((await request('/diary/' + id, 'DELETE', undefined, auth)).status, 204)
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

test('ANSI Shadow preserves straight and typographic apostrophes', async () => {
  const render = async text => {
    const res = await request('/config/ascii','POST',{text},auth)
    assert.equal(res.status, 200)
    return (await res.json()).ascii
  }
  const banner = await render("REDEYES'TERMINAL")
  assert.notEqual(banner, await render('REDEYESTERMINAL'))
  assert.equal(banner, await render('REDEYES’TERMINAL'))
  assert.ok((await render("'")).trim())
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

test('first-run setup creates exactly one administrator without a setup code', async () => {
  const file = path.join(data, 'credentials.json')
  const old = fs.readFileSync(file)
  const hash = process.env.ADMIN_PASSWORD_HASH
  const status = async () => (await request('/auth/setup')).json()
  try {
    assert.deepEqual(await status(), {required:false})
    assert.equal((await request('/auth/setup','POST',{})).status,409)
    fs.unlinkSync(file)
    process.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync('original',4)
    assert.deepEqual(await status(), {required:false})
    delete process.env.ADMIN_PASSWORD_HASH
    assert.deepEqual(await status(), {required:true})
    const body = {username:'owner', password:'a'}
    const create = changes => request('/auth/setup','POST',{...body,...changes})
    assert.equal((await request('/auth/setup','POST',body,{'Sec-Fetch-Site':'cross-site'})).status,403)
    assert.equal((await create({password:''})).status,400)
    assert.equal((await create({username:' '})).status,400)
    const results = await Promise.all([create({}),create({})])
    assert.deepEqual(results.map(r=>r.status).sort(),[201,409])
    const { token } = await results.find(r=>r.status===201).json()
    assert.equal((await request('/config/admin','GET',undefined,{Authorization:'Bearer '+token})).status,200)
    assert.equal((await request('/auth/login','POST',body)).status,200)
    const change = newPassword => request('/auth/credentials','PUT',{newPassword},{Authorization:'Bearer '+token})
    const login = password => request('/auth/login','POST',{username:body.username,password})
    assert.equal((await change('')).status,400)
    assert.equal((await change('7')).status,200)
    assert.equal((await login('7')).status,200)
    const prefix = '长'.repeat(24)
    assert.equal((await change(prefix+'A')).status,200)
    assert.equal((await login(prefix+'A')).status,200)
    assert.equal((await login(prefix+'B')).status,401)
    assert.deepEqual(await status(), {required:false})
    assert.equal((await create({username:'other'})).status,409)
  } finally {
    fs.writeFileSync(file,old)
    if (hash === undefined) delete process.env.ADMIN_PASSWORD_HASH
    else process.env.ADMIN_PASSWORD_HASH = hash
  }
})

test('navigation and tab settings survive backup and render escaped titles', async () => {
  const site = {
    navMode:'fixed', navHint:false, navBrand:'REDEYES', favicon:'/photo.png', thumbnail:'/images/card.webp',
    navItems:[{mode:'gear',label:'Kit',visible:true},{mode:'diary',label:'Diary',visible:true}],
    homeTitle:'Hello <Terminal>', pageTitleTemplate:'{site} / {page}'
  }
  const save = site => request('/config','PUT',{site},auth)
  for (const invalid of [{navMode:'other'}, {navHint:'yes'}, {favicon:'javascript:x'}, {thumbnail:'javascript:x'}, {thumbnail:'//invalid'},
      {navItems:[...site.navItems,...site.navItems]}, {navItems:[{mode:'unknown',label:'',visible:true}]}]) {
    assert.equal((await save(invalid)).status,400)
  }
  assert.equal((await save(site)).status,200)
  const backup = await (await request('/archive','GET',undefined,auth)).json()
  await save({navMode:'hidden',thumbnail:''})
  assert.equal((await request('/archive','POST',backup,auth)).status,200)
  const saved = (await (await request('/config')).json()).site
  for (const key of Object.keys(site)) assert.deepEqual(saved[key],site[key])
  assert.match(await (await request('/site/')).text(), /<title>Hello &lt;Terminal&gt;<\/title>/)
  assert.match(await (await request('/site/posts/publish')).text(), /<title>Demo \/ publish<\/title>/)
})

test('private comment data, review, reply permissions, thread visibility and deletion', async () => {
  const sent = []
  mock.method(nodemailer,'createTransport',() => ({sendMail:async mail => {sent.push(mail)}}))
  const configure = smtp => request('/config','PUT',{smtp},auth)
  await configure({host:'smtp.example.org',from:'blog@example.org',to:''})
  const route = '/comments/admin'
  const note = {page:'/guestbook',name:'Guest',email:'12345678@qq.com',text:'Hello',owner:true}
  const send = body => request('/comments','POST',{...note,...body})
  const list = async (page = note.page) => (await (await request('/comments?page='+page)).json()).items
  const manage = (id,status) => request(route+'/'+id,'PUT',{status},auth)
  assert.equal((await request(route)).status,401)
  assert.equal((await request(route,'PUT',{mode:'closed'})).status,401)
  assert.equal((await send({website:'javascript:alert(1)'})).status,400)
  assert.equal((await send({page:'/posts/draft'})).status,400)
  assert.equal((await send({page:'/posts/publish',email:'test@example.org',website:'example.org/blog'})).status,201)
  assert.equal((await list('/posts/publish'))[0].qqAvatar,false)
  assert.equal((await list('/posts/publish'))[0].website,'https://example.org/blog')
  const identity = {id:'RedEyes',email:'Owner@example.org'}
  const setup = route+'/identity'
  assert.equal((await request(route,'PUT',{mode:'review'},auth)).status,409)
  assert.equal((await request(setup,'PUT',identity)).status,401)
  assert.equal((await request(setup,'PUT',{...identity,email:'bad'},auth)).status,400)
  assert.equal((await request(setup,'PUT',{...identity,id:' '},auth)).status,400)
  assert.equal((await request(setup,'PUT',identity,auth)).status,204)
  assert.equal((await send({name:'  ＲＥＤ\u200beyes '})).status,403)
  assert.equal((await send({email:' owner@EXAMPLE.org '})).status,403)
  assert.equal((await request(route,'PUT',{mode:'review'},auth)).status,200)
  assert.equal((await send({})).status,201)
  assert.deepEqual(await list(),[])
  assert.equal(sent.length,1)
  assert.equal(sent[0].to.address,identity.email)
  assert.match(sent[0].text,/待审核/)
  const admin = await (await request(route,'GET',undefined,auth)).json()
  assert.equal((await (await request(route+'/count','GET',undefined,auth)).json()).count,1)
  assert.deepEqual(admin.identity,identity)
  assert.equal(admin.commentMail.status,'Accepted by SMTP server')
  assert.equal((await (await request('/comments?page=/guestbook')).json()).commentMail,undefined)
  const ownerPost = { ...note, page:'/about', name:identity.id, email:identity.email }
  assert.equal((await request('/comments/owner','POST',ownerPost)).status,401)
  assert.equal((await request('/comments/owner','POST',{...ownerPost,email:note.email},auth)).status,403)
  assert.equal((await request('/comments/owner','POST',ownerPost,auth)).status,201)
  assert.equal((await list('/about'))[0].owner,true)
  assert.equal((await list('/about'))[0].email,undefined)
  const item = admin.items.at(-1)
  assert.equal(item.email,note.email)
  assert.equal(item.owner,false)
  assert.equal((await request('/comments/avatar/'+item.id)).status,404)
  assert.equal((await manage(item.id,'published')).status,200)
  const publicItems = await list()
  assert.equal(publicItems[0].qqAvatar,true)
  assert.ok(!JSON.stringify(publicItems).includes('12345678'))
  assert.ok(!JSON.stringify(await (await request('/archive','GET',undefined,auth)).json()).includes(note.email))
  assert.equal((await send({page:'/about',parent:item.id})).status,400)
  assert.equal((await request(route+'/'+item.id,'POST',{text:'Hi'},auth)).status,201)
  assert.equal(sent.length,2)
  assert.equal(sent[1].to.address,note.email)
  assert.match(sent[1].text,/Hello/)
  assert.match(sent[1].text,/Hi/)
  assert.ok(!sent[1].text.includes(identity.email))
  assert.equal((await list())[1].owner,true)
  assert.equal((await list())[1].name,identity.id)
  assert.ok(!JSON.stringify(await (await request('/comments?page=/guestbook')).json()).includes(identity.email))
  assert.equal((await send({name:identity.id,parent:item.id})).status,403)
  await configure({notifyReplies:false})
  assert.equal((await request(route+'/'+item.id,'POST',{text:'Muted'},auth)).status,201)
  assert.equal(sent.length,2)
  await manage(item.id,'hidden')
  assert.deepEqual(await list(),[])
  await manage(item.id,'published')
  assert.equal((await list()).length,3)
  await request(route,'PUT',{mode:'closed'},auth)
  assert.equal((await send({})).status,403)
  assert.equal((await request(route+'/'+item.id,'DELETE',undefined,auth)).status,204)
  assert.deepEqual(await list(),[])
})

test('owner ID and email alone identify an owner without granting dashboard access', async () => {
  const sent = []
  mock.method(nodemailer,'createTransport',() => ({sendMail:async mail => {sent.push(mail)}}))
  const identity = {id:'REDEYES',email:'owner@example.org'}
  await request('/comments/admin/identity','PUT',identity,auth)
  await request('/comments/admin','PUT',{mode:'review'},auth)
  await request('/config','PUT',{smtp:{host:'smtp.example.org',from:'blog@example.org',to:'inbox@example.org'}},auth)
  const post = (extra={},headers={}) => request('/comments','POST',{
    name:'redeyes',email:identity.email,text:'Owner note',page:'/projects', ...extra
  },headers)
  const list = async () => (await (await request('/comments?page=/projects')).json()).items
  assert.equal((await post({email:'wrong@example.org'})).status,403)
  assert.equal((await post({name:'Other'})).status,403)
  assert.equal((await post()).status,201)
  assert.equal((await post({name:' REDEYES ',email:' OWNER@example.org '})).status,201)
  assert.equal(sent.length,0)
  assert.equal((await request('/comments/admin')).status,401)
  const items = await list()
  assert.equal(items.length,2)
  assert.ok(items.every(i => i.owner && i.name === identity.id && !('email' in i)))
  await request('/comments/admin/identity','PUT',{...identity,email:'new@example.org'},auth)
  assert.equal((await post()).status,403)
})

test('link applications and manual tests use private notification settings and plain text', async () => {
  const sent = []
  mock.method(nodemailer,'createTransport',() => ({sendMail:async mail => {sent.push(mail)}}))
  const configure = smtp => request('/config','PUT',{smtp},auth)
  const route = '/comments/admin/test-mail'
  await request('/comments/admin/identity','PUT',{id:'Demo',email:'owner@example.org'},auth)
  await configure({host:'smtp.example.org',from:'blog@example.org',to:'inbox@example.org',notifyFriends:true})
  const apply = () => request('/friends/apply','POST',{name:'Example',url:'https://example.org'})
  assert.equal((await apply()).status,201)
  assert.equal(sent.length,1)
  assert.equal(sent[0].to.address,'inbox@example.org')
  assert.match(sent[0].text,/https:\/\/example.org/)
  assert.match(sent[0].text,/\/applications/)
  await configure({notifyFriends:false,to:''})
  assert.equal((await apply()).status,201)
  assert.equal((await request(route,'POST',{})).status,401)
  assert.equal(sent.length,1)
  assert.equal((await request(route,'POST',{},auth)).status,200)
  assert.equal(sent[1].to.address,'owner@example.org')
  assert.ok(sent.every(m => m.text && !m.html))
  mock.method(nodemailer,'createTransport',() => ({sendMail:async () => {
    throw Object.assign(new Error('Private transport details'),{code:'ESOCKET',command:'CONN'})
  }}))
  const failure = await request(route,'POST',{},auth)
  assert.equal(failure.status,502)
  assert.match((await failure.json()).error,/SMTP connection failed/)
})

test('diary discussion follows publication, isolates replies and links to the correct letter', async () => {
  const sent = []
  mock.method(nodemailer,'createTransport',() => ({sendMail:async mail => {sent.push(mail)}}))
  const admin = '/comments/admin'
  await request(admin+'/identity','PUT',{id:'Postmaster',email:'owner@example.org'},auth)
  await request(admin,'PUT',{mode:'review'},auth)
  await request('/config','PUT',{smtp:{host:'smtp.example.org',from:'blog@example.org',notifyReplies:true,notifyComments:true}},auth)
  const draft = {date:'2026-04-01',carrier:'auto',title:'Sky',text:'New day',published:false}
  const create = async body => '/diary/'+(await (await request('/diary','POST',body,auth)).json()).id
  const page = await create(draft)
  const other = await create({...draft,published:true})
  const get = key => request('/comments?page='+encodeURIComponent(key))
  const list = async key => (await (await get(key)).json()).items
  const post = extra => request('/comments','POST',{page,name:'Reader',text:'Hello',email:'reader@example.org',...extra})
  assert.equal((await get(page)).status,404)
  assert.equal((await post()).status,400)
  await request(page,'PUT',{...draft,published:true},auth)
  assert.equal((await post()).status,201)
  assert.deepEqual(await list(page),[])
  const board = await (await request(admin,'GET',undefined,auth)).json()
  const item = board.items.find(i=>i.page===page)
  assert.equal(board.diaryTitles[page],draft.title)
  assert.equal(item.status,'pending')
  assert.equal((await request(admin+'/'+item.id,'PUT',{status:'published'},auth)).status,200)
  assert.equal((await post({page:other,parent:item.id})).status,400)
  assert.equal((await request(admin+'/'+item.id,'POST',{text:'Welcome'},auth)).status,201)
  assert.deepEqual((await list(page)).map(i=>i.owner),[false,true])
  assert.deepEqual(await list(other),[])
  assert.equal(sent[0].to.address,'owner@example.org')
  assert.equal(sent[1].to.address,'reader@example.org')
  assert.ok(sent[1].text.includes('/#'+page))
  await request(page,'PUT',draft,auth)
  assert.equal((await get(page)).status,404)
  assert.equal((await post()).status,400)
  await request(page,'DELETE',undefined,auth)
  assert.equal((await get(page)).status,404)
})

const feed = async (headers={}) => (await request('/notifications','GET',undefined,headers)).json()
test('only active announcements are broadcast and backups validate links', async () => {
  const route = '/notifications/admin'
  const create = (extra={}) => request(route,'POST',{
    title:'Moving posts', text:'Almost ready', display:'cat', frequency:'once', pinned:false, published:true,
    start:'', end:'', progress:30, link:'#/posts', ...extra,
  },auth)
  assert.equal((await request(route)).status,401)
  assert.equal((await request(route,'POST',{})).status,401)
  for (const link of ['javascript:alert(1)','//example.com','/\\example.com']) assert.equal((await create({link})).status,400)
  assert.equal((await create({progress:101})).status,400)
  await create({title:'draft',published:false})
  await create({title:'past',end:new Date(Date.now()-1000).toISOString()})
  await create({title:'later',start:new Date(Date.now()+60000).toISOString()})
  const notice = await (await create()).json()
  assert.deepEqual((await feed()).notices,[notice])
  const backup = await (await request('/archive','GET',undefined,auth)).json()
  assert.equal(backup.notices.items.length,4)
  await request(route+'/'+notice.id,'DELETE',undefined,auth)
  assert.deepEqual((await feed()).notices,[])
  assert.equal((await request('/archive','POST',backup,auth)).status,200)
  backup.notices.items[0].link='data:text/html,hello'
  assert.equal((await request('/archive','POST',backup,auth)).status,400)
  assert.deepEqual((await feed()).notices,[notice])
})

test('publish events use publish time, survive edits and disappear on withdrawal', async () => {
  const draft={date:'2001-01-01',title:'Broadcast test',text:'not the title',published:false,carrier:'plane'}
  const post=await (await request('/posts','POST',draft,auth)).json()
  const letter=await (await request('/diary','POST',draft,auth)).json()
  const pages=['/posts/'+post.id,'/diary/'+letter.id]
  const events=async()=> (await feed()).updates.filter(u=>pages.includes(u.page)).sort((a,b)=>a.page.localeCompare(b.page))
  assert.deepEqual(await events(),[])
  const now=new Date().toISOString()
  await request(pages[0],'PUT',{status:'publish'},auth)
  await request(pages[1],'PUT',{...draft,published:true},auth)
  const updates=await events()
  assert.equal(updates.length,2)
  assert.ok(updates.every(u=>u.created>=now))
  await request(pages[0],'PUT',{pinned:true},auth)
  await request(pages[1],'PUT',{...draft,text:'edited',published:true},auth)
  assert.deepEqual(await events(),updates)
  const toggle=(posts,diary)=>request('/notifications/admin/channels','PUT',{posts,diary,replies:true},auth)
  await toggle(false,true)
  assert.deepEqual((await events()).map(u=>u.page),[pages[1]])
  await toggle(true,true)
  await request(pages[0],'PUT',{status:'draft'},auth)
  await request(pages[1],'DELETE',undefined,auth)
  assert.deepEqual(await events(),[])
})

test('inbox replies are per device, exclude self replies and respect moderation',async()=>{
  const route='/comments/admin'
  const key={'X-Sudo-Inbox':'a'.repeat(64)}
  const other={'X-Sudo-Inbox':'b'.repeat(64)}
  const page='/projects'
  const send=(headers,parent='')=>request('/comments','POST',{page,parent,text:'Signal!',name:'Jane',email:'jane@example.org'},headers)
  const list=async()=> (await (await request('/comments?page='+page)).json()).items
  await request(route,'PUT',{mode:'open'},auth)
  assert.equal((await send(key)).status,201)
  const root=(await list()).at(-1)
  assert.equal(root.inboxHash,undefined)
  assert.equal(root.unread,undefined)
  const count=async()=> (await (await request(route+'/count','GET',undefined,auth)).json()).unread
  const before=await count()
  assert.ok(before>=1)
  await request(route+'/seen','PUT',{ids:[root.id]},auth)
  assert.equal(await count(),before-1)
  await send(key,root.id)
  assert.deepEqual((await feed(key)).replies,[])
  await request(route,'PUT',{mode:'review'},auth)
  await send(other,root.id)
  assert.deepEqual((await feed(key)).replies,[])
  const reply=(await (await request(route,'GET',undefined,auth)).json()).items.at(-1)
  assert.equal(reply.inboxHash,undefined)
  await request(route+'/'+reply.id,'PUT',{status:'published'},auth)
  assert.deepEqual((await feed(key)).replies.map(r=>r.id),[reply.id])
  assert.ok(!JSON.stringify(await feed(key)).includes('jane@example.org'))
  assert.deepEqual((await feed()).replies,[])
  assert.deepEqual((await feed(other)).replies,[])
  await request(route+'/'+root.id,'POST',{text:'Thanks'},auth)
  assert.equal((await feed(key)).replies[0].owner,true)
  await request(route+'/'+root.id,'PUT',{status:'hidden'},auth)
  assert.deepEqual((await feed(key)).replies,[])
})
