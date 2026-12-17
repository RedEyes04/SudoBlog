import nodemailer from 'nodemailer'
import type { RequestHandler } from 'express'
import { readConfig } from './config.js'

type Notification = 'notifyComments' | 'notifyReplies' | 'notifyFriends'
type Event = Notification | 'test'
const subjects = {
  notifyComments:'新的访客评论',
  notifyReplies:'站长回复了你的评论',
  notifyFriends:'新的友链申请',
  test:'测试邮件',
}

export function singleEmail(value:string) {
  return value.length <= 254 && /^[^\s@,;:<>()"\\]+@[^\s@,;:<>()"\\]+\.[^\s@,;:<>()"\\]+$/.test(value)
}

// Use the configured public origin, never a visitor-supplied Host header.
function siteLink(path:string) {
  try {
    const url = new URL(process.env.SITE_URL || '')
    if (['https:','http:'].includes(url.protocol)) return url.origin + path
  } catch { /* Local preview without a public URL */ }
  return path
}

function mailError(error: unknown) {
  const { code, command, message } = error as { code?:string, command?:string, message?:string }
  if (code === 'EAUTH') return 'SMTP login failed. Check your account and authorization code.'
  if (command === 'CONN' || ['ESOCKET','ECONNECTION','ETIMEDOUT','EDNS','ETLS'].includes(code || '') ||
      message === 'Connection closed') {
    return 'SMTP connection failed. Check the network, proxy, port and TLS settings.'
  }
  if (code === 'EENVELOPE') return 'SMTP rejected a sender or recipient address.'
  return 'Check the SMTP connection, credentials and email addresses.'
}

// Store only the latest comment notification outcome, never mail contents or addresses.
let lastCommentMail: { time: string, status: string } | undefined
export function commentMailStatus() {
  return lastCommentMail
}

async function send(event:Event, address:string | (() => string), lines:string[], page?:string) {
  const {smtp,site,admin} = readConfig()
  if (event !== 'test' && smtp?.[event] === false) return 'Notifications disabled'
  const recipient = typeof address === 'function' ? address() : address
  const to = event === 'notifyReplies' ? recipient : smtp?.to?.trim() || recipient
  const from = smtp?.from?.trim() || smtp?.user?.trim() || ''
  if (!smtp?.host?.trim() || !from || !singleEmail(to)) {
    if (event === 'test') throw Error('Incomplete SMTP settings')
    return 'Incomplete SMTP settings'
  }
  if (event === 'notifyComments' || event === 'notifyFriends') {
    lines.push('', '前往后台处理', siteLink((admin?.path || '/admin') + (event === 'notifyFriends' ? '/applications' : '/comments')))
  } else if (event === 'notifyReplies' && page) {
    lines.push('', '查看讨论', siteLink('/#' + encodeURI(page)))
  }
  const transport = nodemailer.createTransport({
    host:smtp.host.trim(), port:smtp.port, secure:smtp.secure,
    auth:smtp.user ? {user:smtp.user,pass:smtp.pass} : undefined,
    connectionTimeout:8000, greetingTimeout:8000, socketTimeout:15000,
    disableFileAccess:true, disableUrlAccess:true,
  })
  await transport.sendMail({
    from, to:{name:'',address:to},
    subject:'[' + (site.title || 'SudoBlog') + '] ' + subjects[event],
    text:lines.join('\n'),
  })
  return 'Accepted by SMTP server'
}

export function notify(event:Notification, address:string | (() => string), lines:string[], page?:string) {
  void send(event,address,lines,page).catch(error => {
    const status = mailError(error)
    console.error('Email delivery failed:', event, status)
    return status
  }).then(status => {
    if (event === 'notifyComments') lastCommentMail = { time:new Date().toISOString(), status }
  })
}

export function testMail(ownerEmail:()=>string): RequestHandler {
  return async (_req,res) => {
    try {
      await send('test',ownerEmail(),['这是一封来自 SudoBlog 的测试邮件。收到这封邮件表示 SMTP 配置可用。'])
      res.json({success:true})
    } catch (error) {
      res.status(502).json({error:mailError(error)})
    }
  }
}
